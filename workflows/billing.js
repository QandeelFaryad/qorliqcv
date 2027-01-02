import { sleep } from "workflow";

import {
  invoiceStep,
  reminderStep,
  expiryStep,
  noticeStep,
} from "./billingSteps";

export async function noticeWorkflow(notice) {
  "use workflow";
  await noticeStep(notice);
}

// ==========================================
// PAYMENT SUCCESS INVOICE
// ==========================================

export async function invoiceWorkflow(
  kind,
  id
) {
  "use workflow";

  await invoiceStep(kind, id);
}

// ==========================================
// SUBSCRIPTION REMINDER AND EXPIRY
// ==========================================

export async function accessWorkflow(
  userId,
  id,
  end,
  oneTime
) {
  "use workflow";

  // Three days before expiry

  const notifyAt =
    end - 3 * 24 * 60 * 60 * 1000;

  // Only recurring subscriptions get reminders.

  if (
    !oneTime &&
    notifyAt >= Date.now()
  ) {
    await sleep(new Date(notifyAt));

    try {
      await reminderStep(
        userId,
        id,
        end
      );
    } catch {
      console.error(
        "Subscription reminder failed:",
        id
      );
    }
  }

  // Wait until subscription expiry.
  // Additional 30 seconds for renewal processing.

  await sleep(
    new Date(end + 30000)
  );

  // Check live Stripe status before resetting.

  await expiryStep(
    userId,
    id,
    end,
    oneTime
  );
}
