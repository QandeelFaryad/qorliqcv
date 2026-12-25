import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { scheduleAccess } from "@/lib/billingQueue";
import { checkAccess } from "@/lib/billingMail";
import { plans } from "@/lib/billingAccess";

export const runtime = "nodejs";
export const maxDuration = 60;

// Optional, manual migration. Do not expose the bearer token to client code.
export async function POST(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({error:"Unauthorized"},{status:401});
  }
  const params = new URL(req.url).searchParams;
  const after = params.get("after");
  if (after && !/^[a-f0-9]{24}$/i.test(after)) {
    return NextResponse.json({error:"Invalid cursor"},{status:400});
  }
  await connectDB();
  const rows = await User.find({
    ...(after ? {_id:{$gt:after}} : {}),
    $or:[
      {plan:{$in:[...plans.keys()]},stripeSubscriptionId:/^sub_/,subscriptionEndDate:{$type:"date"}},
      {accessType:"one-time",stripePaymentIntentId:/^pi_/,accessExpiresAt:{$type:"date"}}
    ]
  }).select("plan stripeSubscriptionId stripePaymentIntentId subscriptionEndDate accessExpiresAt accessType")
    .sort({_id:1}).limit(10).lean();
  const preview = params.get("apply") !== "yes";
  if (!preview) {
    for (const u of rows) {
      const once = u.accessType === "one-time";
      const id = once ? u.stripePaymentIntentId : u.stripeSubscriptionId;
      const end = +(once ? u.accessExpiresAt : u.subscriptionEndDate);
      if (end > Date.now()) await scheduleAccess(u);
      else await checkAccess(String(u._id),id,end,once,false);
    }
  }
  return NextResponse.json({preview,matched:rows.length,next:rows.length===10 ? String(rows.at(-1)._id):null});
}
