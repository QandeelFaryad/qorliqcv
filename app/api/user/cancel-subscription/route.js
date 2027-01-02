import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import Stripe from "stripe";

import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { periodEnd, renewalFields } from "@/lib/billingAccess";
import { scheduleAccess, syncRenewal } from "@/lib/billingQueue";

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

    const body = request.body ? await request.json().catch(() => null) : {};
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        !["cancel", "reactivate"].includes(body.action === undefined ? "cancel" : body.action)) {
      return jsonError("Invalid renewal action.", 400);
    }
    const cancel = body.action !== "reactivate";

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
          "renewalVersion",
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

    if (body.subscriptionId && body.subscriptionId !== user.stripeSubscriptionId) {
      return jsonError("The subscription has changed. Refresh billing.", 409);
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

    const end = periodEnd(subscription);
    if (!Number.isFinite(end) || end <= Date.now() ||
        end !== user.subscriptionEndDate?.getTime()) {
      return jsonError("Your paid period has changed. Refresh billing.", 409);
    }

    const changing = renewalFields(subscription).cancelAtPeriodEnd !== cancel;
    if (changing) {
      if (body.version !== undefined && body.version !== (user.renewalVersion || 0)) {
        return jsonError("Renewal settings changed. Refresh billing.", 409);
      }
      const result = await stripe.subscriptions.update(
        subscription.id,
        { cancel_at_period_end: cancel },
        { idempotencyKey: ["renewal", subscription.id, end, user.renewalVersion || 0, cancel].join(":") }
      );
      subscription = result;
    }
    if (renewalFields(subscription).cancelAtPeriodEnd !== cancel || periodEnd(subscription) !== end) {
      return jsonError("Unable to confirm renewal settings. Refresh billing.", 409);
    }

    const updated = await syncRenewal(user, subscription, changing || user.cancelAtPeriodEnd !== cancel);
    if (!updated) return jsonError("Subscription changed. Refresh billing.", 409);
    await scheduleAccess(updated);
    return NextResponse.json({
      success: true,
      message: cancel ? "Automatic renewal disabled." : "Automatic renewal enabled.",
      cancelAtPeriodEnd: cancel,
      cancellationDate: updated.cancellationDate,
      renewalVersion: updated.renewalVersion,
      accessEndsAt: updated.subscriptionEndDate,
      subscriptionStatus: updated.subscriptionStatus,
      hasAccess: updated.hasActiveSubscription && end > Date.now(),
      downloadLimit: updated.downloadLimit,
      downloadUsed: updated.downloadUsed,
    });
  } catch (error) {
    console.error("Subscription renewal update failed:", error.name);
    return jsonError("Unable to update renewal. Please refresh billing and retry.", 502);
  }
}
