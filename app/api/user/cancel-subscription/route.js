import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import Stripe from "stripe";

import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message, status = 400) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status }
  );
}

function getSubscriptionEndDate(subscription) {
  const periods = [
    subscription?.current_period_end,

    ...(subscription?.items?.data || []).map(
      (item) => item.current_period_end
    ),
  ].filter(
    (value) =>
      Number.isFinite(Number(value)) &&
      Number(value) > 0
  );

  if (!periods.length) {
    return null;
  }

  const endTimestamp = Math.min(
    ...periods.map(Number)
  );

  return new Date(endTimestamp * 1000);
}

export async function POST(request) {
  try {
    // ==========================================
    // 1. VERIFY REQUEST ORIGIN
    // ==========================================

    const origin = request.headers.get("origin");

    const allowedOrigin = new URL(
      process.env.NEXTAUTH_URL || request.url
    ).origin;

    if (origin && origin !== allowedOrigin) {
      return jsonError(
        "Invalid request origin.",
        403
      );
    }

    // ==========================================
    // 2. VERIFY AUTHENTICATION
    // ==========================================

    const session = await getServerSession(
      authOptions
    );

    const userId = session?.user?.id;

    if (
      typeof userId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(userId)
    ) {
      return jsonError(
        "Please log in first.",
        401
      );
    }

    // ==========================================
    // 3. CONNECT DATABASE
    // ==========================================

    await connectDB();

    const user = await User.findById(userId)
      .select(
        [
          "plan",
          "planType",
          "accessType",
          "stripeSubscriptionId",
          "stripeCustomerId",
          "subscriptionStatus",
          "hasActiveSubscription",
          "subscriptionEndDate",
          "accessExpiresAt",
          "cancelAtPeriodEnd",
          "cancellationDate",
          "downloadLimit",
          "downloadUsed",
        ].join(" ")
      )
      .lean();

    if (!user) {
      return jsonError(
        "User not found.",
        404
      );
    }

    // ==========================================
    // 4. CHECK SUBSCRIPTION TYPE
    // ==========================================

    const isOneTime = [
      user.plan,
      user.planType,
      user.accessType,
    ].some((value) =>
      [
        "one-time",
        "one_time",
        "onetime",
      ].includes(
        String(value || "")
          .trim()
          .toLowerCase()
      )
    );

    if (isOneTime) {
      return jsonError(
        "One-time purchases do not renew automatically.",
        409
      );
    }

    if (!user.stripeSubscriptionId) {
      return jsonError(
        "No recurring subscription found.",
        409
      );
    }

    if (!user.stripeCustomerId) {
      return jsonError(
        "Stripe customer information is missing.",
        409
      );
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return jsonError(
        "Subscription cancellation is currently unavailable.",
        503
      );
    }

    // ==========================================
    // 5. RETRIEVE STRIPE SUBSCRIPTION
    // ==========================================

    const stripe = new Stripe(
      process.env.STRIPE_SECRET_KEY
    );

    let subscription;

    try {
      subscription =
        await stripe.subscriptions.retrieve(
          user.stripeSubscriptionId
        );
    } catch (error) {
      console.error(
        "Stripe subscription retrieval failed:",
        error?.type || error?.name
      );

      return jsonError(
        "Unable to verify your subscription. Please retry.",
        502
      );
    }

    // ==========================================
    // 6. VERIFY SUBSCRIPTION OWNERSHIP
    // ==========================================

    const customerId =
      typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer?.id;

    if (customerId !== user.stripeCustomerId) {
      return jsonError(
        "Subscription ownership could not be verified.",
        403
      );
    }

    // ==========================================
    // 7. CHECK SUBSCRIPTION STATUS
    // ==========================================

    if (
      !["active", "trialing"].includes(
        subscription.status
      )
    ) {
      return jsonError(
        "This subscription is not active. Refresh your billing page.",
        409
      );
    }

    const endDate =
      getSubscriptionEndDate(subscription);

    if (
      !endDate ||
      endDate.getTime() <= Date.now()
    ) {
      return jsonError(
        "A valid future subscription expiry date could not be verified.",
        409
      );
    }

    // ==========================================
    // 8. CANCEL AUTO-RENEWAL ONLY
    // ==========================================

    if (!subscription.cancel_at_period_end) {
      try {
        subscription =
          await stripe.subscriptions.update(
            subscription.id,
            {
              cancel_at_period_end: true,
            }
          );
      } catch (error) {
        console.error(
          "Stripe cancellation scheduling failed:",
          error?.type || error?.name
        );

        return jsonError(
          "Unable to schedule subscription cancellation. Please retry.",
          502
        );
      }
    }

    // ==========================================
    // 9. UPDATE USER MODEL
    // ==========================================

    /*
      IMPORTANT:

      Do not change:

      - plan
      - planType
      - accessType
      - subscriptionStatus
      - hasActiveSubscription
      - stripeSubscriptionId
      - subscriptionStartDate
      - subscriptionEndDate
      - accessExpiresAt
      - paymentStatus
      - downloadLimit
      - downloadUsed

      The user must retain access until expiry.
    */

    const updatedUser =
      await User.findOneAndUpdate(
        {
          _id: userId,
          stripeSubscriptionId: subscription.id,
        },
        {
          $set: {
            cancelAtPeriodEnd: true,
            cancellationDate: endDate,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      )
        .select(
          [
            "plan",
            "subscriptionStatus",
            "hasActiveSubscription",
            "subscriptionEndDate",
            "accessExpiresAt",
            "downloadLimit",
            "downloadUsed",
            "cancelAtPeriodEnd",
            "cancellationDate",
          ].join(" ")
        )
        .lean();

    if (!updatedUser) {
      return jsonError(
        "Cancellation was scheduled on Stripe, but your account changed. Please refresh billing.",
        409
      );
    }

    // ==========================================
    // 10. SUCCESS RESPONSE
    // ==========================================

    return NextResponse.json({
      success: true,

      message:
        "Automatic renewal has been cancelled. You can continue downloading CVs until your current paid period ends, subject to your remaining download limit.",

      cancelAtPeriodEnd: true,

      cancellationDate: endDate,

      accessEndsAt: endDate,

      subscriptionStatus:
        updatedUser.subscriptionStatus,

      hasAccess:
        updatedUser.hasActiveSubscription === true &&
        endDate.getTime() > Date.now(),

      downloadLimit:
        updatedUser.downloadLimit,

      downloadUsed:
        updatedUser.downloadUsed,

      user: updatedUser,
    });
  } catch (error) {
    console.error(
      "Subscription cancellation error:",
      error?.name
    );

    return jsonError(
      "Unable to schedule subscription cancellation.",
      500
    );
  }
}