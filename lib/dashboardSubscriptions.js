import CoverLetter from "@/models/CoverLetter";
import CoverLetterPayment from "@/models/CoverLetterPayment";
import { cvPaymentAccess } from "./cvPaymentAccess";
import { pricingPlans } from "./pricingPlans";
import { letterAccessDeadline, letterPlan } from "./letterPlan";

function cvSubscription(user) {
  const plan = pricingPlans.find(item =>
    item.serviceId === "cv-builder" && item.id === user.plan
  );
  // The two services share a plan ID for one-time purchases. A paid CV
  // requires its own payment reference and the CV-specific account fields.
  if (!plan || user.paymentStatus !== "paid") return null;
  const { isOneTime, subscriptionStatus, oneTimeAccessStatus, expiresAt, isExpired } = cvPaymentAccess(user);
  if (isOneTime ? !user.stripePaymentIntentId : !user.stripeSubscriptionId) return null;
  const status = isOneTime ? oneTimeAccessStatus : subscriptionStatus;
  if (["refunded", "revoked", "disputed"].includes(status)) return null;
  const failedRenewal = !isOneTime && user.lastPaymentStatus === "failed" &&
    ["past_due", "unpaid", "paused"].includes(subscriptionStatus);
  return {
    serviceId: "cv-builder",
    name: "CV Builder",
    packageName: plan.name,
    paymentStatus: failedRenewal ? user.lastPaymentStatus : user.paymentStatus,
    status: isExpired ? "expired" : !isOneTime && user.cancelAtPeriodEnd ? "renewal_cancelled" : status || "inactive",
    expiresAt,
  };
}

async function coverLetterSubscription(userId) {
  // A saved letter, open checkout, or intent ID by itself is not a receipt.
  const [purchase, history] = await Promise.all([
    CoverLetterPayment.findOne({ userId, status: "paid" })
      .sort({ paidAt: -1 }).select("_id paidAt status").lean(),
    CoverLetter.find({ userId, "letterDownloads.0": { $exists: true } })
      .select("-_id letterDownloads.intentId letterDownloads.downloadedAt").lean(),
  ]);

  const receipts = history.flatMap(row => row.letterDownloads)
    .filter(receipt => receipt.intentId && receipt.downloadedAt);
  const used = purchase && receipts.some(item => item.intentId === purchase._id);

  // Older purchases were recorded only upon a confirmed download. A later
  // refund or dispute in the payment collection takes precedence over that receipt.
  if (!purchase) {
    const ids = receipts.map(item => item.intentId);
    const recorded = ids.length ? await CoverLetterPayment.find({ userId, _id: { $in: ids } })
      .distinct("_id") : [];
    const known = new Set(recorded);
    if (!receipts.some(item => !known.has(item.intentId))) return null;
  }
  const expired = purchase && letterAccessDeadline(purchase.paidAt) <= new Date();
  return {
    serviceId: letterPlan.serviceId,
    name: "Cover Letter",
    packageName: letterPlan.name,
    paymentStatus: purchase?.status || "paid",
    status: !purchase || used ? "downloaded" : expired ? "expired" : "available",
  };
}

export async function dashboardSubscriptions(user) {
  const cv = cvSubscription(user);
  const letter = await coverLetterSubscription(user._id);
  return [cv, letter].filter(Boolean);
}
