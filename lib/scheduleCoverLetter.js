import { start } from "workflow/api";
import { coverLetterWorkflow } from "@/workflows/coverLetter";
import CoverLetter from "@/models/CoverLetter";

export async function scheduleCoverLetter(letter) {
  if (letter.notificationScheduledAt) return;
  // Pass only the identifier and original timestamp to the durable timers.
  await start(coverLetterWorkflow, [String(letter._id), letter.createdAt.getTime()]);
  await CoverLetter.updateOne(
    { _id: letter._id, notificationScheduledAt: null },
    { $set: { notificationScheduledAt: new Date() } },
    { timestamps: false }
  );
}
