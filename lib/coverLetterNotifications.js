import { RetryableError } from "workflow";
import { connectDB } from "@/lib/mongodb";
import CoverLetter from "@/models/CoverLetter";
import User from "@/models/User";
import { sendCoverLetterEmail } from "./cvReminderEmail";

const minute = 60_000;
const day = 24 * 60 * minute;

// Older records use isdownload. A second purchase can reset both flags,
// so a previous completed download also protects the letter.
export const undownloaded = {
  $or: [{ isDownloaded: false }, { isDownloaded: null, isdownload: false }],
  isdownload: { $ne: true },
  downloadedAt: null,
  "letterDownloads.0": { $exists: false },
};

export async function warnIfUndownloaded(letterId) {
  await connectDB();
  const now = Date.now();
  const pending = {
    _id: letterId,
    ...undownloaded,
    reminderSentAt: null,
    createdAt: { $lte: new Date(now - 15 * minute), $gt: new Date(now - day) },
  };
  const retryAt = new Date(now + minute);
  const letter = await CoverLetter.findOneAndUpdate({
    ...pending,
    $or: [
      { notificationRetryAt: null },
      { notificationRetryAt: { $lte: new Date(now) } },
    ],
  }, {
    $set: { notificationRetryAt: retryAt },
  }, {
    new: true, timestamps: false, projection: { userId: 1, createdAt: 1 },
  }).lean();
  if (!letter) return;

  const claim = { _id: letterId, userId: letter.userId, notificationRetryAt: retryAt };
  try {
    const user = await User.findById(letter.userId).select("email").lean();
    if (!user?.email) return;
    const deadline = new Date(letter.createdAt.getTime() + day);
    if (Date.now() >= deadline.getTime() || !await CoverLetter.exists({ ...pending, ...claim })) return;

    await sendCoverLetterEmail({ email: user.email, letterId, deadline });
    await CoverLetter.updateOne(claim, {
      $set: { reminderSentAt: new Date() },
      $unset: { notificationRetryAt: 1 },
    }, { timestamps: false });
  } catch {
    // Wait for the claim to expire. A lost response reuses the same Resend key.
    throw new RetryableError("Cover Letter warning failed", { retryAfter: "1m" });
  }
}

export async function deleteIfUndownloaded(letterId) {
  await connectDB();
  // The status check and deletion must be one atomic operation.
  await CoverLetter.deleteOne({
    _id: letterId,
    ...undownloaded,
    createdAt: { $lte: new Date(Date.now() - day) },
  });
}
