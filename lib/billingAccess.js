import User from "@/models/User";

// ==========================================
// SUBSCRIPTION PLANS
// ==========================================

export const plans = new Map([
  ["3-months", "3 Months"],
  ["3-month", "3 Months"],
  ["6-months", "6 Months"],
  ["6-month", "6 Months"],
  ["annual", "Annual"],
  ["yearly", "Annual"],
  ["1-year", "Annual"],
]);

// ==========================================
// RESET EXPIRED USER ACCESS
// ==========================================

export async function resetAccess(
  user,
  id,
  end,
  oneTime = false
) {
  if (!user || !id) return null;

  const filter = {
    _id: user._id,
  };

  // One-time access

  if (oneTime) {
    filter.stripePaymentIntentId = id;

    filter.accessType = "one-time";

    filter.accessExpiresAt = new Date(end);

    if (
      filter.accessExpiresAt.getTime() > Date.now()
    ) {
      return null;
    }
  } else {
    // Recurring subscription

    filter.stripeSubscriptionId = id;

    if (end) {
      filter.subscriptionEndDate = new Date(end);
    }
  }

  // Reset only subscription-related fields.

  return User.findOneAndUpdate(
    filter,

    {
      $set: {
        lastAccessEndedAt: new Date(end || Date.now()),
        renewalVersion: 0,
        plan:
          user.provider === "credentials"
            ? ""
            : "free",

        planType: "",

        accessType: "",

        subscriptionStatus: "inactive",

        hasActiveSubscription: false,

        stripeSubscriptionId: "",

        stripePaymentIntentId: "",

        subscriptionStartDate: null,

        subscriptionEndDate: null,

        accessExpiresAt: null,

        paymentStatus: "",

        lastPaymentStatus: "",

        oneTimeAccessStatus: "",

        downloadLimit: 0,

        downloadUsed: 0,
      },

      $unset: {
        cancelAtPeriodEnd: 1,
        cancellationDate: 1,
      },
    },

    {
      new: true,
      runValidators: true,
    }
  );
}

// ==========================================
// GET STRIPE SUBSCRIPTION END DATE
// ==========================================

export function periodEnd(subscription) {
  const end =
    subscription.current_period_end ||

    subscription.items?.data?.[0]
      ?.current_period_end ||

    subscription.latest_invoice?.lines
      ?.data?.[0]?.period?.end;

  if (!end) return 0;

  return (
    Math.min(
      end,
      subscription.cancel_at || end
    ) * 1000
  );
}

export function renewalFields(subscription) {
  const cancelAtPeriodEnd = Boolean(subscription.cancel_at_period_end || subscription.cancel_at);
  return {
    cancelAtPeriodEnd,
    cancellationDate: cancelAtPeriodEnd ? new Date(periodEnd(subscription)) : null,
  };
}

// ==========================================
// CHECK SUBSCRIPTION EXPIRY
// ==========================================

export function ended(subscription, end) {
  return (
    [
      "canceled",
      "incomplete_expired",
      "unpaid",
    ].includes(subscription.status) ||

    // An active renewal can still show the old period while Stripe finalizes its invoice.
    (end > 0 && end <= Date.now() && renewalFields(subscription).cancelAtPeriodEnd)
  );
}
