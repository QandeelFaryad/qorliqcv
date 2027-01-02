import Stripe from "stripe";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import CoverLetterPayment from "@/models/CoverLetterPayment";
import { directInvoice, subscriptionInvoiceDetails } from "./directInvoice";
import { expireAccess } from "./billingQueue";
import { plans, periodEnd, ended } from "./billingAccess";

const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;");
const money = (n, c) => {
  const fmt = new Intl.NumberFormat("en-GB",{style:"currency",currency:c.toUpperCase(),currencyDisplay:"code"});
  return fmt.format(n / (10 ** fmt.resolvedOptions().maximumFractionDigits)).replace(/\s/g," ");
};
const objectId = o => typeof o === "string" ? o : o?.id;

async function mail(key, to, subject, lines, link, attachment) {
  const records = User.db.collection("billing_mail");
  if (await records.findOne({ _id: key, acceptedAt: { $exists: true } })) return;
  const api = process.env.RESEND_API?.trim();
  const sender = process.env.RESEND_EMAIL?.trim();
  if (!sender || !api || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to || ""))
    throw Error("Billing mail configuration or recipient missing");
  const html = `<div style="max-width:560px;margin:auto;font:15px/1.6 Arial;color:#061747;border:1px solid #dae4ef">
    <div style="padding:24px;background:#061747;color:white;font-size:23px"><b>QORLIQ <span style="color:#62e8cf">CV</span></b></div>
    <div style="padding:28px"><h2>${esc(subject)}</h2>${lines.map(l=>"<p>"+esc(l)+"</p>").join("")}
    ${link ? '<a style="display:inline-block;padding:12px 20px;background:#62e8cf;color:#061747;border-radius:9px;text-decoration:none" href="'+esc(link.url)+'">'+esc(link.label)+'</a>' : ""}
    <p>Best regards,<br>The QORLIQ CV Team</p></div></div>`;
  // Serialize overlapping workflow runs. The provider key also covers a retry
  // after Resend accepts a message but before MongoDB stores its receipt.
  const sendingUntil = new Date(Date.now() + 30000);
  try {
    await records.updateOne({
      _id: key, acceptedAt: { $exists: false },
      $or: [{ sendingUntil: { $exists: false } }, { sendingUntil: { $lte: new Date() } }],
    }, { $set: { sendingUntil } }, { upsert: true });
  } catch (error) {
    if (error.code === 11000) return;
    throw error;
  }
  const claim = { _id: key, sendingUntil };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + api, "Idempotency-Key": key },
      body: JSON.stringify({
        from: sender.includes("<") ? sender : "QORLIQ CV <" + sender + ">",
        to: [to], subject, html,
        text: [subject, ...lines, link?.url, "The QORLIQ CV Team"].filter(Boolean).join("\n\n"),
        attachments: attachment ? [attachment] : undefined,
      }),
    });
    if (!response.ok) throw Error("Billing email rejected: "+response.status);
    const {id} = await response.json();
    if (!id) throw Error("No email ID returned");
    await records.updateOne(claim, {
      $set: { resendId: id, acceptedAt: new Date() }, $unset: { sendingUntil: 1 },
    });
  } catch (error) {
    await records.deleteOne(claim);
    throw error;
  }
}

export async function sendInvoice(kind,id) {
  await connectDB();
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let number, name, email, date, item, amount, tax;
  if (kind === "invoice") {
    const inv = await stripe.invoices.retrieve(id);
    if (inv.status !== "paid" || !(inv.amount_paid > 0)) return;
    ({ number, name, email, date, item, amount, tax } = subscriptionInvoiceDetails(inv, money));
    if (!email && inv.customer) email = (await stripe.customers.retrieve(objectId(inv.customer))).email;
  } else {
    const pi = await stripe.paymentIntents.retrieve(id,{expand:["latest_charge"]});
    const charge = pi.latest_charge;
    if (pi.status !== "succeeded" || !(pi.amount_received > 0) || pi.invoice ||
        pi.metadata?.planType === "subscription" || charge?.refunded || charge?.disputed) return;
    const m = pi.metadata || {};
    if (m.serviceId === "cover-letter") {
      // Cover Letter checkout stores the account on the verified receipt.
      // The applicant email in the document may belong to someone else.
      const receipt = await CoverLetterPayment.findOne({
        _id: id, status: "paid", amount: pi.amount_received,
      }).lean();
      if (!receipt || String(receipt.userId) !== m.userId || String(receipt.letterId) !== m.letterId) return;
      const owner = await User.findById(receipt.userId).select("email name").lean();
      if (!owner) return;
      email = owner.email;
      name = owner.name || "Customer";
    } else {
      email = pi.receipt_email || m.email || m.billingEmail;
      name = [m.billingFirstName,m.billingLastName].filter(Boolean).join(" ") || "Customer";
    }
    number = "QCV-"+id.slice(3);
    date = new Date((pi.latest_charge?.created || pi.created)*1000).toISOString().slice(0,10);
    item = m.planName || pi.description || m.serviceId || "QORLIQ CV";
    amount = money(pi.amount_received,pi.currency);
    if (Number(m.taxAmount)>0) tax=money(Number(m.taxAmount),pi.currency);
  }
  const pdf = directInvoice({ number, name, email, item, amount, date, reference: id, tax });
  const attachment = { filename: number + ".pdf", content: pdf.toString("base64") };
  await mail("invoice/"+id,email,"Payment received – Invoice "+number,[
    "Hi "+name+",","Thank you for your payment.","Paid on "+date+" UTC",item,
    "Amount paid: "+amount, tax && "Tax: "+tax,
    "Your paid invoice is attached as a PDF."
  ].filter(Boolean), null, attachment);
}

export async function sendBillingNotice({ key, userId, plan, end, type }) {
  await connectDB();
  const user = await User.findById(userId).select("name email").lean();
  if (!user?.email) return;
  const date = new Date(end).toUTCString();
  const name = plans.get(plan) || "One-Time";
  const messages = {
    cancelled: [
      "Automatic renewal cancelled",
      "Your paid access continues until " + date + ". You can reactivate automatic renewal before then.",
    ],
    reactivated: [
      "Automatic renewal reactivated",
      "Your subscription will renew automatically on " + date + ".",
    ],
    expired: [
      "Your QORLIQ CV access has expired",
      "Your paid access ended on " + date + ". Your saved documents remain in your account.",
    ],
  };
  const [subject, message] = messages[type];
  await mail(key, user.email, subject,
    ["Hi " + (user.name || "there") + ",", "Plan: " + name, message],
    { label: "Manage subscription", url: billingUrl() });
}

function billingUrl() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || "https://qorliqcv.com";
  const url = new URL("/dashboard/billing", base);
  return url.protocol === "https:" ? url.href : "https://qorliqcv.com/dashboard/billing";
}

export async function checkAccess(userId,id,end,once,remind) {
  await connectDB();
  const remaining = end - Date.now();
  if (remind && (!Number.isSafeInteger(end) || remaining <= 0 || remaining > 3 * 86400000)) return;
  const filter = once
    ? {_id:userId,accessType:"one-time",stripePaymentIntentId:id,accessExpiresAt:new Date(end)}
    : {_id:userId,stripeSubscriptionId:id,subscriptionEndDate:new Date(end)};
  if (remind) {
    Object.assign(filter, {
      paymentStatus: "paid",
      subscriptionStatus: "active",
      plan: { $in: [...plans.keys()] },
    });
  }
  const user = await User.findOne(filter).lean();
  if (!user) return;
  const now = Date.now();
  if (once) {
    if (!remind && now >= end) await expireAccess(user,id,end,true);
    return;
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const sub = await stripe.subscriptions.retrieve(id,{expand:["latest_invoice"]});
  if (user.stripeCustomerId !== objectId(sub.customer)) return;
  const liveEnd = periodEnd(sub);
  if (!remind) {
    if (now < end) return;
    if (ended(sub,liveEnd) || ["past_due","paused"].includes(sub.status)) {
      await expireAccess(user,id,end);
    } else if (!liveEnd) throw Error("Stripe period unavailable");
    // Stripe can roll the period forward before the renewal webhook arrives.
    // A newer active period must never be reset by this job.
    return;
  }
  const invoice = sub.latest_invoice;
  if (!plans.has(user.plan) || liveEnd !== end || sub.status !== "active" ||
      invoice?.status !== "paid" || !(invoice.amount_paid > 0) ||
      objectId(invoice.customer) !== user.stripeCustomerId || end <= Date.now()) return;
  const ending = sub.cancel_at_period_end || (sub.cancel_at && sub.cancel_at*1000 <= end);
  const date = new Date(end).toUTCString();
  const plan = plans.get(user.plan);
  if (!await User.exists({ ...filter, plan: user.plan, stripeCustomerId: user.stripeCustomerId,
    email: user.email }) || end <= Date.now()) return;
  await mail("reminder/"+id+"/"+end,user.email,
    ending ? "Your QORLIQ CV subscription is ending" : "Your QORLIQ CV subscription renews soon",
    ["Hi "+(user.name || "there")+",","Plan: "+plan,
      ending ? "Your access ends on "+date+". Your subscription will not renew automatically."
      : "Your next renewal is scheduled for "+date+". You can review your payment and subscription settings in your dashboard."],
    {label:"Manage subscription",url:billingUrl()});
}
