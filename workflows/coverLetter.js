import { sleep } from "workflow";
import { warnIfUndownloaded, deleteIfUndownloaded } from "@/lib/coverLetterNotifications";

export async function coverLetterWorkflow(letterId, createdAt) {
  "use workflow";

  const deadline = createdAt + 24 * 60 * 60 * 1000;
  const warningAt = createdAt + 15 * 60 * 1000;
  if (Date.now() < warningAt) await sleep(new Date(warningAt));
  if (Date.now() < deadline) {
    try {
      await sendWarning(letterId);
    } catch {
      // An unavailable email provider must not block the 24-hour check.
      console.error("Cover Letter warning retries exhausted", letterId);
    }
  }

  if (Date.now() < deadline) await sleep(new Date(deadline));
  await removeExpiredLetter(letterId);
}

async function sendWarning(letterId) {
  "use step";
  await warnIfUndownloaded(letterId);
}

async function removeExpiredLetter(letterId) {
  "use step";
  await deleteIfUndownloaded(letterId);
}
