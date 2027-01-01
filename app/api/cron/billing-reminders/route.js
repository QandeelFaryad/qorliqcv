import { connectDB } from "@/lib/mongodb";
import { plans } from "@/lib/billingAccess";
import { scheduleAccess } from "@/lib/billingQueue";
import User from "@/models/User";

export const runtime = "nodejs";
export const maxDuration = 60;

// Recover missing timers ahead of the three-day deadline. The workflow owns
// the precise wake-up time and rechecks the current Stripe and account state.
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response("Unauthorized", { status: 401 });

  await connectDB();
  const now = Date.now();
  const day = 86400000;
  const users = User.find({
    plan: { $in: [...plans.keys()] },
    paymentStatus: "paid",
    subscriptionStatus: "active",
    stripeSubscriptionId: /^sub_/,
    subscriptionEndDate: {
      $gt: new Date(now + 3 * day),
      $lte: new Date(now + 6 * day),
    },
  }).select("plan stripeSubscriptionId subscriptionEndDate").sort({ subscriptionEndDate: 1 }).lean().cursor();

  let failures = 0;
  await users.eachAsync(async user => {
    try {
      await scheduleAccess(user);
    } catch (error) {
      failures++;
      console.error("Subscription timer recovery failed", user.stripeSubscriptionId, error.name);
    }
  }, { parallel: 5 });
  return Response.json({ failures }, { status: failures ? 503 : 200 });
}
