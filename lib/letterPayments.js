import { createCipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import Stripe from "stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import CoverLetter, { ensureLetterIndexes } from "@/models/CoverLetter";
import CoverLetterPayment from "@/models/CoverLetterPayment";
import { queueVerifiedInvoice } from "@/lib/billingQueue";
import { letterAccessDeadline, letterPlan } from "@/lib/letterPlan";

export function paymentError(status, message, code) {
  return Object.assign(new Error(message), { paymentStatus: status, paymentCode: code });
}

export function paymentResponse(error) {
  const status = error.paymentStatus || 503;
  return Response.json({ code: error.paymentCode, error: error.paymentStatus ? error.message :
    "Could not verify this purchase. Please retry before making another payment." },
    { status, headers: { "Cache-Control": "no-store" } });
}

export async function ownedLetter(req, id) {
  if (req.headers.get("sec-fetch-site") === "cross-site" ||
      !req.headers.get("content-type")?.startsWith("application/json"))
    throw paymentError(403, "Invalid request.");
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw paymentError(401, "Please sign in again.");
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id))
    throw paymentError(404, "Letter unavailable.");
  await connectDB();
  await ensureLetterIndexes();
  const letter = await CoverLetter.findOne({ _id: id, userId: session.user.id }).lean();
  if (!letter) throw paymentError(404, "Letter unavailable.");
  return letter;
}

function owner(letter) {
  return { _id: letter._id, userId: letter.userId };
}

function current(letter) {
  return { ...owner(letter), "letterOrder.key": letter.letterOrder.key };
}

function metadata(letter) {
  return {
    serviceId: letterPlan.serviceId, planId: letterPlan.id,
    userId: String(letter.userId), letterId: String(letter._id),
    order: letter.letterOrder.key,
  };
}

function stripeClient() {
  return new Stripe(process.env.STRIPE_SECRET_KEY?.trim(), { timeout: 12000, maxNetworkRetries: 1 });
}

// Every tab gets the same order until a file has been issued.
async function reserveOrder(letter) {
  if (letter.letterOrder) return letter;
  const updated = await CoverLetter.findOneAndUpdate(
    { ...owner(letter), letterOrder: null },
    { $set: { letterOrder: { key: randomUUID(), amount: letterPlan.amountPence } } },
    { new: true, runValidators: true }
  ).lean();
  const result = updated || await CoverLetter.findOne(owner(letter)).lean();
  if (!result?.letterOrder) throw paymentError(409, "Please retry from your preview.");
  return result;
}

function assertOrder(letter, key) {
  if (!letter.letterOrder || key !== letter.letterOrder.key)
    throw paymentError(409, "This checkout is no longer current. Return to your cover letter.");
}

async function createIntent(letter) {
  const order = letter.letterOrder;
  if (order.intentId) return;
  if (order.amount !== letterPlan.amountPence) throw paymentError(409, "The price has changed.");
  const intent = await stripeClient().paymentIntents.create({
    amount: order.amount, currency: "gbp", automatic_payment_methods: { enabled: true },
    description: "Cover Letter - One download", metadata: metadata(letter),
  }, { idempotencyKey: "cover-letter:" + order.key });
  // Never expose a secret until the order is durably bound to this exact intent.
  const stored = await CoverLetter.updateOne(
    { ...current(letter), "letterOrder.intentId": { $in: [null, intent.id] } },
    { $set: { "letterOrder.intentId": intent.id }, $unset: { expiresAt: 1 } }
  );
  if (!stored.matchedCount) throw paymentError(409, "Checkout changed. Please reopen your preview.");
  order.intentId = intent.id;
}

async function inspect(letter, { succeededAt, checkout = false } = {}) {
  const order = letter.letterOrder;
  if (!order?.intentId) return { paid: false };
  const intent = await stripeClient().paymentIntents.retrieve(order.intentId, { expand: ["latest_charge"] });
  if (intent.id !== order.intentId || intent.currency !== "gbp" ||
      intent.amount !== order.amount || intent.invoice ||
      Object.entries(metadata(letter)).some(([k, v]) => intent.metadata?.[k] !== v))
    throw paymentError(403, "This payment does not match the cover letter.");

  const charge = intent.latest_charge;
  if (intent.status === "canceled" || charge?.refunded || charge?.amount_refunded > 0 || charge?.disputed)
    return { paid: false, inactive: true };
  if (intent.status !== "succeeded") {
    return { paid: false, pending: ["processing", "requires_capture"].includes(intent.status),
      clientSecret: intent.client_secret };
  }
  if (intent.amount_received !== order.amount || !charge?.paid || !charge.captured ||
      charge.payment_intent !== intent.id || charge.amount_captured !== order.amount ||
      charge.currency !== "gbp" || charge.status !== "succeeded")
    throw paymentError(403, "Payment has not been fully captured.");
  // A signed success event can arrive after checkout verification. Use its
  // original timestamp for delayed confirmations, never the webhook arrival time.
  const paidAt = new Date((succeededAt ?? charge.created) * 1000);
  const receipt = await CoverLetterPayment.findOneAndUpdate(
    { _id: intent.id, userId: letter.userId, letterId: letter._id },
    {
      $setOnInsert: { amount: intent.amount_received, status: "paid" },
      $max: { paidAt },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  if (receipt.status !== "paid") return { paid: false, inactive: true };
  if (checkout) await queueVerifiedInvoice("direct", intent);
  const paidUntil = letterAccessDeadline(receipt.paidAt);
  if (!Number.isFinite(paidUntil.getTime())) throw paymentError(403, "Invalid payment date.");
  if (letter.paidUntil?.getTime() !== paidUntil.getTime()) {
    const result = await CoverLetter.updateOne({
      ...current(letter), "letterOrder.intentId": intent.id,
      "letterDownloads.intentId": { $ne: intent.id },
    }, { $max: { paidUntil } }, { timestamps: false });
    if (!result.matchedCount) return { paid: false, inactive: true };
    letter.paidUntil = paidUntil;
  }
  if (paidUntil.getTime() <= Date.now()) return { paid: false, inactive: true };
  return { paid: true };
}

// Resolve older orders and delayed webhooks before the 24-hour cleanup.
export async function canRemoveUnpaidLetter(letter) {
  if (!letter.letterOrder?.intentId) return true;
  const state = await inspect(letter);
  if (letter.paidUntil || state.paid || state.pending) return false;
  if (!state.inactive) {
    // Close an open checkout first. A concurrent payment prevents cancellation.
    const intent = await stripeClient().paymentIntents.cancel(letter.letterOrder.intentId);
    return intent.status === "canceled";
  }
  return true;
}

// A redirect can close before the checkout page verifies the payment.
export async function recordLetterPayment(intent, succeededAt) {
  const { userId, letterId, order } = intent.metadata || {};
  if (![userId, letterId].every(id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id)) ||
      !order || !intent.id) return;
  const letter = await CoverLetter.findOne({
    _id: letterId, userId, "letterOrder.intentId": intent.id, "letterOrder.key": order,
  }).select("_id userId letterOrder.key letterOrder.amount letterOrder.intentId").lean();
  if (letter) await inspect(letter, { succeededAt });
}

export async function checkPurchase(letter, { action, order }) {
  if (action === "check") letter = await reserveOrder(letter);
  else {
    assertOrder(letter, order);
    if (action === "create") await createIntent(letter);
    else if (action !== "verify") throw paymentError(400, "Invalid payment action.");
  }

  const state = await inspect(letter, { checkout: action === "verify" || action === "create" });
  if (state.paid && letter.letterDownloads?.some(item => item.intentId === letter.letterOrder.intentId))
    throw paymentError(409, "This payment has already been used.");
  if (state.paid && (letter.isDownloaded || letter.isdownload || letter.downloadUsed > 0)) {
    if (!letter.letterDownloads?.length) throw paymentError(409, "This payment has already been used.");
    // A new verified purchase starts unused. Keep previous receipts intact.
    const reset = await CoverLetter.updateOne({
      ...current(letter), "letterOrder.intentId": letter.letterOrder.intentId,
      paidUntil: { $gt: new Date() },
      "letterDownloads.intentId": { $ne: letter.letterOrder.intentId },
    }, {
      $set: { isDownloaded: false, isdownload: false, downloadedAt: null, downloadUsed: 0 },
    });
    if (!reset.matchedCount) throw paymentError(409, "This payment has already been used.");
    letter.downloadUsed = 0;
  }
  if (state.inactive) {
    await CoverLetter.updateOne(current(letter), { $unset: { letterOrder: 1 } });
    if (action !== "check") throw paymentError(409, "Please start a new checkout from your preview.");
    letter = await reserveOrder({ ...letter, letterOrder: undefined });
  }
  return {
    success: true, paid: state.paid, downloadUsed: letter.downloadUsed ?? 0, pending: Boolean(state.pending),
    order: letter.letterOrder.key,
    ...(state.paid && letter.letterOrder.delivery?.issued
      ? { pendingFormat: letter.letterOrder.delivery.format } : {}),
    ...(action === "create" && !state.pending ? { clientSecret: state.clientSecret } : {}),
  };
}

export async function authorizeDownload(letter, order) {
  assertOrder(letter, order);
  if ((letter.downloadUsed ?? 0) !== 0 || letter.isDownloaded || letter.isdownload)
    throw paymentError(409, "This payment has already been used.");
  if (!(await inspect(letter)).paid) throw paymentError(402, "One-time payment required.");
}

// The first response is sealed. Interrupting it cannot give the caller a usable
// file, so an abandoned transfer can expire without granting a second download.
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export async function prepareDelivery(letter, format, id, file) {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const bytes = Buffer.concat([iv, cipher.update(file), cipher.final(), cipher.getAuthTag()]);
  const delivery = {
    id, format, revision: letter.revision,
    key: key.toString("base64"), digest: digest(bytes), proof: digest(file),
    issued: false, expires: new Date(Date.now() + 90000),
  };
  const stored = await CoverLetter.findOneAndUpdate({
    ...current(letter), revision: letter.revision, downloadUsed: { $in: [0, null] },
    paidUntil: { $gt: new Date() },
    "letterOrder.intentId": letter.letterOrder.intentId,
    "letterDownloads.intentId": { $ne: letter.letterOrder.intentId },
    "letterDownloads.deliveryId": { $ne: id },
    $or: [
      { "letterOrder.delivery": null },
      { "letterOrder.delivery.issued": false, "letterOrder.delivery.expires": { $lte: new Date() } },
    ],
  }, { $set: { "letterOrder.delivery": delivery } }, {
    new: true, strict: "throw", runValidators: true, projection: { "letterOrder.delivery.id": 1 },
  }).lean();
  if (!stored) throw paymentError(409, "This download is already in progress or the letter changed.");
  if (stored.letterOrder?.delivery?.id !== id)
    throw paymentError(503, "Could not prepare the transfer. Your payment was not used.");
  return bytes;
}

export async function deliveryAction(letter, body) {
  const { action, order, deliveryId } = body;
  if (action === "complete" && letter.letterDownloads?.some(d => d.deliveryId === deliveryId))
    return { success: true };
  const active = letter.letterOrder;
  if (!active || active.key !== order || !active.intentId || active.delivery?.id !== deliveryId) {
    if (action === "cancel") return { success: true };
    throw paymentError(409, "This transfer is no longer active.", "TRANSFER_INACTIVE");
  }
  const { intentId, amount, delivery } = active;

  const filter = { ...current(letter), "letterOrder.intentId": intentId, downloadUsed: { $in: [0, null] },
    "letterOrder.delivery.id": deliveryId, "letterDownloads.intentId": { $ne: intentId } };

  if (action === "cancel") {
    // An issued key cannot be revoked. Never accept a client-side cancellation after release.
    await CoverLetter.updateOne({ ...filter, "letterOrder.delivery.issued": false },
      { $unset: { "letterOrder.delivery": 1 } });
    return { success: true };
  }

  if (action === "unlock") {
    if (body.digest !== delivery.digest) throw paymentError(400, "Incomplete transfer.");
    await authorizeDownload(letter, order);
    const result = await CoverLetter.updateOne({
      ...filter, "letterOrder.delivery.digest": delivery.digest,
      paidUntil: { $gt: new Date() },
      $or: [
        { "letterOrder.delivery.issued": true },
        { revision: delivery.revision, "letterOrder.delivery.expires": { $gt: new Date() } },
      ],
    }, { $set: { "letterOrder.delivery.issued": true } });
    if (!result.matchedCount) throw paymentError(409, "Transfer expired. Please try again.");
    return { key: delivery.key };
  }

  if (action !== "complete" || !delivery.issued || body.proof !== delivery.proof)
    throw paymentError(409, "The download could not be confirmed.");

  const downloadedAt = new Date();
  const result = await CoverLetter.updateOne(
    { ...filter, "letterOrder.delivery.issued": true, "letterOrder.delivery.proof": delivery.proof },
    {
      $push: { letterDownloads: { intentId, amount, format: delivery.format,
        revision: delivery.revision, deliveryId, downloadedAt } },
      $unset: { letterOrder: 1, expiresAt: 1 },
      // Mirror the original field for existing records and the partial TTL index.
      $set: { isDownloaded: true, isdownload: true, downloadedAt, downloadUsed: 1 },
    }, { runValidators: true }
  );
  if (!result.modifiedCount) throw paymentError(409, "Download already confirmed or payment changed.");
  return { success: true };
}
