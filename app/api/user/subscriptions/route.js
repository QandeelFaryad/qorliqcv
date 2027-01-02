import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import { dashboardSubscriptions } from "@/lib/dashboardSubscriptions";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return Response.json({ success: false }, { status: 401 });
  await connectDB();
  const user = await User.findById(session.user.id)
    .select("plan cancelAtPeriodEnd subscriptionStatus oneTimeAccessStatus accessExpiresAt subscriptionEndDate paymentStatus lastPaymentStatus stripeSubscriptionId stripePaymentIntentId")
    .lean();
  if (!user) return Response.json({ success: false }, { status: 404 });
  const subscriptions = await dashboardSubscriptions(user);
  return Response.json({ success: true, subscriptions }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
