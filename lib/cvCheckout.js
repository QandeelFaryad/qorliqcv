import { randomUUID } from "node:crypto";
import User from "@/models/User";

function conflict(message) {
  throw Object.assign(new Error(message), { statusCode: 409 });
}

const customerOf = payment => payment.customer?.id || payment.customer;

export function getDownloadLimitForPlan(planId) {
  switch (String(planId).trim().toLowerCase()) {
    case "one-time": return 1;
    case "3-month":
    case "3-months": return 20;
    case "6-month":
    case "6-months": return 60;
    case "annual":
    case "yearly":
    case "1-year": return 120;
    default: return 0;
  }
}

// Each account has one pending CV checkout. Tabs share the Stripe object and
// idempotency key. A confirmed payment stays reserved until account sync.
export async function reserveCvCheckout(stripe, user, planId) {
  if (user.stripeSubscriptionId) {
    const live = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
    if (!user.stripeCustomerId || customerOf(live) !== user.stripeCustomerId) {
      conflict("Unable to verify the current subscription.");
    }
    const exhausted = user.downloadLimit > 0 && user.downloadUsed >= user.downloadLimit;
    const cancelled = live.cancel_at_period_end || live.cancel_at ||
      ["canceled", "incomplete_expired"].includes(live.status);
    if (!cancelled && !exhausted) {
      conflict("You already have a subscription. Manage renewal from your billing page.");
    }
  }
  if (planId === "one-time" && user.stripePaymentIntentId && user.accessExpiresAt > new Date() &&
      user.paymentStatus === "paid" && !user.downloadUsed) {
    conflict("Your one-time download is already available.");
  }
  const orders = User.db.collection("cv_checkout_orders");
  const _id = String(user._id);
  const previous = await orders.findOne({ _id });
  if (previous?.stripeId && previous.stripeId !== user.stripeSubscriptionId) {
    const recurring = previous.stripeId.startsWith("sub_");
    const payment = recurring
      ? await stripe.subscriptions.retrieve(previous.stripeId, {
          expand: ["latest_invoice.confirmation_secret", "latest_invoice.payments", "pending_setup_intent"],
        })
      : await stripe.paymentIntents.retrieve(previous.stripeId);
    const pending = recurring ? payment.status === "incomplete"
      : ["requires_payment_method", "requires_confirmation", "requires_action"].includes(payment.status);
    if ((payment.customer?.id || payment.customer) !== user.stripeCustomerId) {
      conflict("Your billing account has changed. Please refresh billing.");
    }
    if (pending && previous.planId === planId) return { ...previous, payment };
    if (pending) {
      // Retire only an unconfirmed checkout before switching plans.
      if (recurring) {
        const invoicePayment = payment.latest_invoice?.payments?.data?.find(item => item.is_default);
        const intentId = invoicePayment?.payment?.payment_intent;
        if (!intentId) conflict("Your previous payment is still pending.");
        const intent = await stripe.paymentIntents.retrieve(intentId);
        if (intent.status !== "requires_payment_method") conflict("Your previous payment is still pending.");
        await stripe.subscriptions.cancel(payment.id);
      } else {
        await stripe.paymentIntents.cancel(payment.id);
      }
    } else if (!["canceled", "incomplete_expired"].includes(payment.status)) {
      const settled = !recurring && payment.status === "succeeded" &&
        (user.stripePaymentIntentId === payment.id || user.lastAccessEndedAt >= previous.createdAt);
      if (!settled) conflict("Your payment is already in progress. Please refresh billing.");
    }
  } else if (previous && !previous.stripeId && Date.now() - previous.createdAt.getTime() < 60000) {
    if (previous.planId === planId) return previous;
    conflict("Another checkout is being prepared. Please retry shortly.");
  }

  const order = {
    key: randomUUID(), planId, createdAt: new Date(),
    replaces: user.stripeSubscriptionId || user.stripePaymentIntentId || "",
  };
  try {
    await orders.updateOne(
      { _id, key: previous?.key ?? null, stripeId: previous?.stripeId ?? null },
      { $set: order, $unset: { stripeId: 1 } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code === 11000) conflict("Checkout is already in progress. Please retry shortly.");
    throw error;
  }
  return order;
}

export async function bindCvCheckout(user, order, stripeId) {
  const result = await User.db.collection("cv_checkout_orders").updateOne(
    { _id: String(user._id), key: order.key, stripeId: { $in: [null, stripeId] } },
    { $set: { stripeId } }
  );
  if (!result.matchedCount) conflict("Checkout changed. Please reopen your selected plan.");
}

// Both the signed webhook and the checkout callback can arrive first.
// Only the bound, paid order can retire a different subscription.
export async function confirmCvPurchase(stripe, user, payment) {
  const current = user.stripeSubscriptionId || user.stripePaymentIntentId;
  if (current === payment.id) return true;
  const meta = payment.metadata || {};
  const recurring = payment.id.startsWith("sub_");
  const invoice = payment.latest_invoice;
  const charge = payment.latest_charge;
  const paid = recurring
    ? payment.status === "active" && invoice?.status === "paid" && invoice.amount_paid > 0 &&
      customerOf(invoice) === user.stripeCustomerId
    : payment.status === "succeeded" && payment.amount_received > 0 && !payment.invoice &&
      charge?.paid && charge.captured && !charge.refunded && !charge.disputed;
  if (!paid || !user.stripeCustomerId || customerOf(payment) !== user.stripeCustomerId ||
      meta.userId !== String(user._id) || !getDownloadLimitForPlan(meta.planId) ||
      recurring === (meta.planId === "one-time")) return false;

  const order = await User.db.collection("cv_checkout_orders").findOne({ _id: String(user._id) });
  if (meta.cvCheckoutKey) {
    if (order?.key !== meta.cvCheckoutKey || order.stripeId !== payment.id ||
        order.planId !== meta.planId || (current && order.replaces !== current)) return false;
  } else if (user.stripeSubscriptionId || (order?.stripeId && order.stripeId !== payment.id)) {
    // Legacy payments may finish their own checkout, never replace another subscription.
    return false;
  }
  if (!user.stripeSubscriptionId) return true;
  const id = user.stripeSubscriptionId;
  const old = await stripe.subscriptions.retrieve(id);
  if (customerOf(old) !== user.stripeCustomerId) return false;
  if (["canceled", "incomplete_expired"].includes(old.status)) return true;
  try {
    const retired = await stripe.subscriptions.cancel(id, { prorate: false, invoice_now: false });
    if (retired.status !== "canceled") throw new Error("Previous subscription still active");
  } catch (error) {
    // A simultaneous webhook may already have completed the cancellation.
    if ((await stripe.subscriptions.retrieve(id)).status !== "canceled") throw error;
  }
  return true;
}
