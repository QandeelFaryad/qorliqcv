import { connectDB } from "@/lib/mongodb";
import CoverLetter, { ensureLetterIndexes } from "@/models/CoverLetter";
import { deleteIfUndownloaded, undownloaded } from "@/lib/coverLetterNotifications";
import { scheduleCoverLetter } from "@/lib/scheduleCoverLetter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Hobby's daily cron recovers missed starts and overdue records.
// Each letter's workflow handles the actual 15-minute and 24-hour deadlines.
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response("Unauthorized", { status: 401 });

  await connectDB();
  await ensureLetterIndexes();
  const cutoff = new Date(Date.now() - 86400000);
  const expired = await CoverLetter.find({ ...undownloaded, createdAt: { $lte: cutoff } })
    .sort({ createdAt: 1 }).select("_id").limit(500).lean();
  const pending = await CoverLetter.find({
    ...undownloaded, createdAt: { $gt: cutoff }, notificationScheduledAt: null,
  }).sort({ createdAt: 1 }).select("_id createdAt").limit(100).lean();

  let failures = 0;
  for (const letter of expired) {
    try {
      await deleteIfUndownloaded(letter._id);
    } catch (error) {
      failures++;
      console.error("Cover Letter cleanup retry failed", String(letter._id), error.name);
    }
  }
  for (const letter of pending) {
    try {
      await scheduleCoverLetter(letter);
    } catch (error) {
      failures++;
      console.error("Cover Letter scheduling retry failed", String(letter._id), error.name);
    }
  }
  return Response.json({ failures }, {
    status: failures ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
