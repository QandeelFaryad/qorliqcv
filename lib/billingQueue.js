import { start } from "workflow/api";

import User from "@/models/User";

import {
  accessWorkflow,
  invoiceWorkflow,
} from "@/workflows/billing";

import { plans } from "./billingAccess";

// ==========================================
// PREVENT DUPLICATE WORKFLOW STARTS
// ==========================================

async function schedule(
  key,
  workflow,
  args
) {
  const jobs = User.db.collection(
    "billing_jobs"
  );

  const existingJob = await jobs.findOne({
    _id: key,
  });

  if (existingJob) return;

  const run = await start(
    workflow,
    args
  );

  await jobs.updateOne(
    {
      _id: key,
    },

    {
      $setOnInsert: {
        runId: run.runId,
        createdAt: new Date(),
      },
    },

    {
      upsert: true,
    }
  );
}

// ==========================================
// SCHEDULE SUBSCRIPTION EXPIRY
// ==========================================

export async function scheduleAccess(user) {
  if (!user) return;

  const oneTime =
    user.accessType === "one-time";

  const id = oneTime
    ? user.stripePaymentIntentId
    : user.stripeSubscriptionId;

  const end = new Date(
    oneTime
      ? user.accessExpiresAt
      : user.subscriptionEndDate
  ).getTime();

  if (
    !id ||
    !Number.isFinite(end) ||
    end <= Date.now()
  ) {
    return;
  }

  // Restrict subscription reminders to
  // 3 Months, 6 Months and Annual.

  if (
    !oneTime &&
    !plans.has(user.plan)
  ) {
    return;
  }

  await schedule(
    `access/${id}/${end}`,

    accessWorkflow,

    [
      user._id.toString(),
      id,
      end,
      oneTime,
    ]
  );
}

// ==========================================
// SCHEDULE PAYMENT INVOICE
// ==========================================

export function queueInvoice(kind, id) {
  return schedule(
    `invoice/${id}`,

    invoiceWorkflow,

    [kind, id]
  );
}