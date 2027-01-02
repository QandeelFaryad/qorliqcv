import { start } from "workflow/api";

import User from "@/models/User";

import {
  accessWorkflow,
  invoiceWorkflow,
  noticeWorkflow,
} from "@/workflows/billing";

import { plans, resetAccess, renewalFields, periodEnd } from "./billingAccess";

// ==========================================
// PREVENT DUPLICATE WORKFLOW STARTS
// ==========================================

async function schedule(key, workflow, args) {
  const jobs = User.db.collection("billing_jobs");
  // Webhook deliveries and checkout verification can race. Reserve the key
  // before starting a workflow, and let a later retry reclaim a stalled start.
  const now = new Date();
  const claimUntil = new Date(now.getTime() + 60000);
  try {
    await jobs.updateOne(
      { _id: key, runId: { $exists: false }, $or: [
        { claimUntil: { $exists: false } }, { claimUntil: { $lte: now } },
      ] },
      { $set: { claimUntil }, $setOnInsert: { createdAt: now } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code === 11000) return;
    throw error;
  }

  const claim = { _id: key, claimUntil };
  try {
    const run = await start(workflow, args);
    await jobs.updateOne(claim, { $set: { runId: run.runId }, $unset: { claimUntil: 1 } });
  } catch (error) {
    await jobs.deleteOne(claim);
    throw error;
  }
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

function queueNotice(user, id, end, type, version = 0) {
  const key = `notice/${id}/${end}/${type}/${version}`;
  return schedule(key, noticeWorkflow, [{
    key, userId: String(user._id), plan: user.plan, end, type,
  }]);
}

// A webhook and the dashboard can observe the same Stripe change together.
// Only a transition increments the version, including a second cancellation
// after reactivation in the same period.
export async function syncRenewal(user, subscription, notify = false) {
  const fields = renewalFields(subscription);
  const end = periodEnd(subscription);
  if (!Number.isFinite(end) || end <= Date.now()) return null;
  const filter = {
    _id: user._id, stripeSubscriptionId: subscription.id,
    stripeCustomerId: user.stripeCustomerId, subscriptionEndDate: new Date(end),
  };
  const updated = await User.findOneAndUpdate(
    { ...filter, cancelAtPeriodEnd: { $ne: fields.cancelAtPeriodEnd },
      renewalVersion: user.renewalVersion || { $in: [0, null] } },
    { $set: fields, $inc: { renewalVersion: 1 } },
    { new: true }
  );
  const current = updated || await User.findOne({ ...filter, cancelAtPeriodEnd: fields.cancelAtPeriodEnd });
  if (current && notify && current.paymentStatus === "paid") {
    await queueNotice(current, subscription.id, end,
      fields.cancelAtPeriodEnd ? "cancelled" : "reactivated", current.renewalVersion);
  }
  return current;
}

export async function expireAccess(user, id, end, oneTime = false) {
  const timestamp = new Date(end).getTime();
  if (!Number.isFinite(timestamp) || timestamp <= 0 || timestamp > Date.now()) return null;
  if (user.paymentStatus === "paid") {
    await queueNotice(user, id, timestamp, "expired");
  }
  return resetAccess(user, id, end, oneTime);
}

// ==========================================
// SCHEDULE PAYMENT INVOICE
// ==========================================

export function queueInvoice(kind, id) {
  if (!id) return;
  return schedule(
    `invoice/${id}`,

    invoiceWorkflow,

    [kind, id]
  );
}

// Checkout can finish before Stripe delivers its webhook. The webhook retries
// scheduling independently if the queue is temporarily unavailable.
export async function queueVerifiedInvoice(kind, payment) {
  const paid = kind === "invoice"
    ? payment?.status === "paid" && payment.amount_paid > 0
    : payment?.status === "succeeded" && payment.amount_received > 0 && !payment.invoice;
  if (!paid) return;
  try {
    await queueInvoice(kind, payment.id);
  } catch (error) {
    console.error("Invoice scheduling failed", payment.id, error.name);
  }
}
