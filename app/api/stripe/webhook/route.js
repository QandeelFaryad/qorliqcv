import { confirmCvPurchase, getDownloadLimitForPlan } from "@/lib/cvCheckout";
import { scheduleAccess, queueInvoice, expireAccess, syncRenewal } from "@/lib/billingQueue";
import { renewalFields, ended, periodEnd } from "@/lib/billingAccess";
import { NextResponse } from "next/server";
import Stripe from "stripe";

import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import ServiceOrder from "@/models/ServiceOrder";
import CoverLetterPayment from "@/models/CoverLetterPayment";
import { recordLetterPayment } from "@/lib/letterPayments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* =========================================================
   BASIC HELPERS
========================================================= */

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function getStripeClient() {
  const secretKey = cleanText(process.env.STRIPE_SECRET_KEY);

  if (!secretKey) {
    return null;
  }

  return new Stripe(secretKey);
}

function makePhone(countryCode, number) {
  const code = cleanText(countryCode);
  const mobile = cleanText(number);

  if (!code && !mobile) {
    return "";
  }

  return `${code}${mobile}`.replace(/\s+/g, "");
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function getServiceName(serviceId, metadata = {}) {
  const metadataName = cleanText(metadata.serviceName);

  if (metadataName) {
    return metadataName;
  }

  if (serviceId === "logo-design") {
    return "Logo Design";
  }

  if (serviceId === "ads") {
    return "Ads Service";
  }

  return "CV Builder";
}

function getCustomerIdFromStripeObject(stripeObject) {
  if (!stripeObject) {
    return "";
  }

  return typeof stripeObject.customer === "string"
    ? stripeObject.customer
    : stripeObject.customer?.id || "";
}

function getInvoiceSubscriptionId(invoice) {
  if (!invoice) {
    return "";
  }

  if (typeof invoice.subscription === "string") {
    return invoice.subscription;
  }

  if (invoice.subscription?.id) {
    return invoice.subscription.id;
  }

  const parentSubscription =
    invoice.parent?.subscription_details?.subscription;

  if (typeof parentSubscription === "string") {
    return parentSubscription;
  }

  return parentSubscription?.id || "";
}

function getPaymentIntentInvoiceId(paymentIntent) {
  if (!paymentIntent?.invoice) {
    return "";
  }

  return typeof paymentIntent.invoice === "string"
    ? paymentIntent.invoice
    : paymentIntent.invoice?.id || "";
}

function getPaymentAmounts(paymentIntent) {
  const metadata = paymentIntent.metadata || {};

  const totalAmount = Number(paymentIntent.amount || 0);
  const taxAmountValue = Number(metadata.taxAmount);
  const baseAmountValue = Number(metadata.baseAmount);

  const taxAmount = Number.isFinite(taxAmountValue)
    ? taxAmountValue
    : 0;

  const calculatedBaseAmount = Math.max(
    totalAmount - taxAmount,
    0
  );

  const baseAmount = Number.isFinite(baseAmountValue)
    ? baseAmountValue
    : calculatedBaseAmount;

  return {
    baseAmount,
    taxAmount,
    totalAmount,
  };
}

/* =========================================================
   CUSTOMER DETAILS
========================================================= */

function buildCustomerDetails(metadata = {}, email = "") {
  const firstName = cleanText(metadata.billingFirstName);
  const lastName = cleanText(metadata.billingLastName);

  return {
    firstName,
    lastName,

    fullName: `${firstName} ${lastName}`
      .trim()
      .replace(/\s+/g, " "),

    email: cleanText(
      email || metadata.billingEmail
    ).toLowerCase(),

    mobileCountryCode: cleanText(
      metadata.billingMobileCountryCode
    ),

    mobileCountryFlag: cleanText(
      metadata.billingMobileCountryFlag
    ),

    mobileNumber: cleanText(
      metadata.billingMobileNumber
    ),

    phone: makePhone(
      metadata.billingMobileCountryCode,
      metadata.billingMobileNumber
    ),

    country:
      cleanText(metadata.billingCountry).toUpperCase() ||
      "GB",

    countryName: cleanText(
      metadata.billingCountryName
    ),

    countryFlag: cleanText(
      metadata.billingCountryFlag
    ),

    postalCode: cleanText(
      metadata.billingPostalCode
    ),

    addressLine1: cleanText(
      metadata.billingAddressLine1
    ),

    addressLine2: cleanText(
      metadata.billingAddressLine2
    ),

    city: cleanText(metadata.billingCity),
  };
}

function buildBillingDetails(metadata = {}, fallbackEmail = "") {
  return {
    firstName: cleanText(metadata.billingFirstName),
    lastName: cleanText(metadata.billingLastName),

    email: cleanText(
      metadata.billingEmail || fallbackEmail
    ).toLowerCase(),

    mobileCountryCode: cleanText(
      metadata.billingMobileCountryCode
    ),

    mobileCountryFlag: cleanText(
      metadata.billingMobileCountryFlag
    ),

    mobileNumber: cleanText(
      metadata.billingMobileNumber
    ),

    phone: makePhone(
      metadata.billingMobileCountryCode,
      metadata.billingMobileNumber
    ),

    country: cleanText(
      metadata.billingCountry
    ).toUpperCase(),

    countryName: cleanText(
      metadata.billingCountryName
    ),

    countryFlag: cleanText(
      metadata.billingCountryFlag
    ),

    postalCode: cleanText(
      metadata.billingPostalCode
    ),

    addressLine1: cleanText(
      metadata.billingAddressLine1
    ),

    addressLine2: cleanText(
      metadata.billingAddressLine2
    ),

    city: cleanText(metadata.billingCity),
  };
}

/* =========================================================
   USER LOOKUP AND UPDATE HELPERS
========================================================= */

async function findUserByIdentifiers({
  userId = "",
  customerId = "",
  email = "",
}) {
  let user = null;

  if (userId) {
    try {
      user = await User.findById(userId);
    } catch (error) {
      console.warn(
        "User lookup by ID skipped:",
        error?.message
      );
    }
  }

  if (!user && customerId) {
    user = await User.findOne({
      stripeCustomerId: customerId,
    });
  }

  if (!user && email) {
    user = await User.findOne({
      email: email.toLowerCase().trim(),
    });
  }

  return user;
}

async function updateUserByIdentifiers({
  userId = "",
  customerId = "",
  email = "",
  update,
}) {
  const options = {
    new: true,
    runValidators: true,
  };

  let updatedUser = null;

  if (userId) {
    try {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        update,
        options
      );
    } catch (error) {
      console.warn(
        "User update by ID skipped:",
        error?.message
      );
    }
  }

  if (!updatedUser && customerId) {
    updatedUser = await User.findOneAndUpdate(
      {
        stripeCustomerId: customerId,
      },
      update,
      options
    );
  }

  if (!updatedUser && email) {
    updatedUser = await User.findOneAndUpdate(
      {
        email: email.toLowerCase().trim(),
      },
      update,
      options
    );
  }

  return updatedUser;
}

async function updateUserServiceOrderArray(
  paymentIntent,
  status
) {
  const metadata = paymentIntent.metadata || {};

  const userId = cleanText(metadata.userId);
  const email = cleanText(metadata.email);
  const customerId =
    getCustomerIdFromStripeObject(paymentIntent);

  const update = {
    $set: {
      "serviceOrders.$[order].paymentStatus": status,
      "serviceOrders.$[order].updatedAt": new Date(),
    },
  };

  const options = {
    new: true,

    arrayFilters: [
      {
        "order.stripePaymentIntentId":
          paymentIntent.id,
      },
    ],
  };

  let updatedUser = null;

  try {
    if (userId) {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        update,
        options
      );
    }

    if (!updatedUser && customerId) {
      updatedUser = await User.findOneAndUpdate(
        {
          stripeCustomerId: customerId,
        },
        update,
        options
      );
    }

    if (!updatedUser && email) {
      updatedUser = await User.findOneAndUpdate(
        {
          email: email.toLowerCase().trim(),
        },
        update,
        options
      );
    }
  } catch (error) {
    console.log(
      "User serviceOrders array update skipped:",
      error?.message
    );
  }

  return updatedUser;
}

/* =========================================================
   SUBSCRIPTION HELPERS
========================================================= */

async function getSubscriptionDates(
  stripe,
  subscription
) {
  let subscriptionStartDate = null;
  let subscriptionEndDate = null;

  if (subscription.current_period_start) {
    subscriptionStartDate = new Date(
      subscription.current_period_start * 1000
    );
  }

  if (subscription.current_period_end) {
    subscriptionEndDate = new Date(
      subscription.current_period_end * 1000
    );
  }

  const subscriptionItem =
    subscription.items?.data?.[0];

  if (
    !subscriptionStartDate &&
    subscriptionItem?.current_period_start
  ) {
    subscriptionStartDate = new Date(
      subscriptionItem.current_period_start * 1000
    );
  }

  if (
    !subscriptionEndDate &&
    subscriptionItem?.current_period_end
  ) {
    subscriptionEndDate = new Date(
      subscriptionItem.current_period_end * 1000
    );
  }

  if (
    (!subscriptionStartDate ||
      !subscriptionEndDate) &&
    subscription.latest_invoice
  ) {
    let invoice = subscription.latest_invoice;

    if (typeof invoice === "string") {
      invoice = await stripe.invoices.retrieve(invoice);
    }

    const invoiceLine = invoice?.lines?.data?.[0];

    if (
      !subscriptionStartDate &&
      invoiceLine?.period?.start
    ) {
      subscriptionStartDate = new Date(
        invoiceLine.period.start * 1000
      );
    }

    if (
      !subscriptionEndDate &&
      invoiceLine?.period?.end
    ) {
      subscriptionEndDate = new Date(
        invoiceLine.period.end * 1000
      );
    }
  }

  if (
    !subscriptionStartDate &&
    (subscription.status === "active" ||
      subscription.status === "trialing")
  ) {
    subscriptionStartDate = new Date();
  }

  return {
    subscriptionStartDate,
    subscriptionEndDate,
  };
}

async function syncSubscriptionObject(
  stripe,
  subscription,
  notifyRenewal
) {
  const metadata = subscription.metadata || {};

  const userId = cleanText(metadata.userId);
  const email = cleanText(metadata.email);

  const customerId =
    getCustomerIdFromStripeObject(subscription);

  const metadataPlan = cleanText(metadata.planId) || cleanText(metadata.plan);

  const {
    subscriptionStartDate,
    subscriptionEndDate,
  } = await getSubscriptionDates(
    stripe,
    subscription
  );

  const liveEnd = periodEnd(subscription);
  if (liveEnd && subscriptionEndDate) subscriptionEndDate.setTime(liveEnd);

  const now = new Date();

  const stripeActive =
    subscription.status === "active" ||
    subscription.status === "trialing";

  const isExpired = Boolean(
    subscriptionEndDate &&
      subscriptionEndDate <= now
  );

  const isActive = stripeActive && Boolean(subscriptionEndDate) && !isExpired;

  const failedStatuses = [
    "past_due",
    "unpaid",
    "incomplete_expired",
    "canceled",
  ];

  const lastPaymentStatus = isActive
    ? "paid"
    : failedStatuses.includes(subscription.status)
      ? "failed"
      : "";

  // Replayed invoices and renewal settings must preserve the current quota.
  const existingUser = await findUserByIdentifiers({
    userId,
    customerId,
    email,
  });

  if (!existingUser) return null;
  const same = existingUser.stripeSubscriptionId === subscription.id;
  const plan = metadataPlan || (same ? existingUser.plan : "paid");
  if (existingUser.stripeCustomerId && existingUser.stripeCustomerId !== customerId) return null;
  if (same && liveEnd && +existingUser.subscriptionEndDate > liveEnd &&
      subscription.status === "active" && !subscription.cancel_at) return null;
  if (ended(subscription, liveEnd || subscriptionEndDate?.getTime())) {
    if (same) await expireAccess(existingUser, subscription.id, existingUser.subscriptionEndDate);
    return null;
  }
  if (!isActive) {
    // Incomplete checkouts must not overwrite paid access.
    if (same && ["past_due","paused"].includes(subscription.status)) {
      if (existingUser.subscriptionEndDate && existingUser.subscriptionEndDate <= now) {
        await expireAccess(existingUser, subscription.id, existingUser.subscriptionEndDate);
      } else {
        await User.updateOne({ _id: existingUser._id, stripeSubscriptionId: subscription.id },
          { $set: { lastPaymentStatus: "failed" } });
      }
    }
    return null;
  }
  // Stripe can advance the billing period before the renewal charge clears.
  if (subscription.status === "active" && subscription.latest_invoice?.status !== "paid" &&
      (!same || +subscriptionEndDate > +existingUser.subscriptionEndDate)) return null;
  if (!same && existingUser.subscriptionStartDate &&
      subscription.created * 1000 < +existingUser.subscriptionStartDate) return null;

  if (!same && !await confirmCvPurchase(stripe, existingUser, subscription)) return null;

  const updateSet = {
    ...(!same ? { ...renewalFields(subscription), renewalVersion: 0 } : {}),
    plan: isActive ? plan : "free",

    planType: isActive
      ? "subscription"
      : "",

    accessType: isActive
      ? "subscription"
      : "",

    subscriptionStatus: isActive
      ? "active"
      : isExpired
        ? "inactive"
        : subscription.status || "inactive",

    stripeCustomerId: customerId,
    stripeSubscriptionId:
      subscription.id || "",

    stripePaymentIntentId: "",

    subscriptionStartDate:
      subscriptionStartDate || null,

    subscriptionEndDate:
      subscriptionEndDate || null,

    hasActiveSubscription: isActive,

    paymentStatus: isActive ? "paid" : "",
    lastPaymentStatus,

    oneTimeAccessStatus: "",
    accessExpiresAt: null,

    ...(!same ? { downloadLimit: getDownloadLimitForPlan(plan), downloadUsed: 0 } : {}),

    updatedAt: now,
  };

  if (!same && metadata.billingEmail) {
    updateSet.billingDetails =
      buildBillingDetails(metadata, email);
  }

  let updatedUser = await User.findOneAndUpdate(
    { _id: existingUser._id, stripeSubscriptionId: existingUser.stripeSubscriptionId || { $in: ["",null] },
      stripePaymentIntentId: existingUser.stripePaymentIntentId || { $in: ["",null] } },
    { $set: updateSet, $unset: {
      cvBuilderOfferStartedAt: "",
      ...(!same ? { dashboardCVDownload: "" } : {}),
    } },
    { new: true, runValidators: true }
  );
  if (!same && !updatedUser) {
    updatedUser = await User.findOne({ _id: existingUser._id, stripeSubscriptionId: subscription.id });
    if (!updatedUser) throw new Error("Subscription changed during payment. Retry synchronization.");
  }
  if (updatedUser) {
    if (same) await syncRenewal(updatedUser, subscription,
      notifyRenewal === Boolean(subscription.cancel_at_period_end));
    await scheduleAccess(updatedUser);
  }

  console.log(
    "Stripe subscription synchronized:",
    {
      foundUser: Boolean(updatedUser),

      email:
        updatedUser?.email ||
        email ||
        "",

      customerId,
      subscriptionId:
        subscription.id,

      plan:
        updatedUser?.plan ||
        updateSet.plan,

      subscriptionStatus:
        updatedUser?.subscriptionStatus ||
        updateSet.subscriptionStatus,

      subscriptionStartDate:
        updateSet.subscriptionStartDate,

      subscriptionEndDate:
        updateSet.subscriptionEndDate,

      hasActiveSubscription:
        updateSet.hasActiveSubscription,
    }
  );

  return updatedUser;
}

async function syncSubscriptionById(
  stripe,
  subscriptionId,
  notifyRenewal
) {
  if (!subscriptionId) {
    return null;
  }

  const subscription =
    await stripe.subscriptions.retrieve(
      subscriptionId,
      {
        expand: [
          "items.data.price",
          "latest_invoice",
        ],
      }
    );

  return syncSubscriptionObject(stripe, subscription, notifyRenewal);
}

/* =========================================================
   ONE-TIME PAYMENT SUCCESS
========================================================= */

async function updateOneTimePayment(
  stripe,
  paymentIntent
) {
  const metadata = paymentIntent.metadata || {};

  const userId = cleanText(metadata.userId);
  const email = cleanText(metadata.email);

  const customerId =
    getCustomerIdFromStripeObject(paymentIntent);

  const serviceId =
    cleanText(metadata.serviceId) ||
    "cv-builder";

  const serviceName =
    getServiceName(serviceId, metadata);

  const planId =
    cleanText(metadata.planId) ||
    cleanText(metadata.plan) ||
    (serviceId === "cv-builder"
      ? "one-time"
      : "");

  const planName = cleanText(metadata.planName);

  const planType =
    cleanText(metadata.planType) ||
    "payment";

  const serviceOrderId =
    cleanText(metadata.serviceOrderId);

  const now = new Date();

  const timestamp = paymentIntent.latest_charge?.created || paymentIntent.created;
  const paidAt = timestamp
    ? new Date(timestamp * 1000)
    : now;

  let updatedUser = null;

  /* =====================================================
     CV BUILDER ONE-TIME ACCESS
  ===================================================== */

  if (serviceId === "cv-builder") {
    const existingUser =
      await findUserByIdentifiers({
        userId,
        customerId,
        email,
      });

    if (!existingUser || String(existingUser._id) !== userId ||
        (existingUser.stripeCustomerId && existingUser.stripeCustomerId !== customerId) ||
        +addDays(paidAt, 3) <= Date.now() ||
        (existingUser.subscriptionStartDate && +existingUser.subscriptionStartDate > +paidAt)) return existingUser;
    if (existingUser.stripePaymentIntentId === paymentIntent.id) {
      await scheduleAccess(existingUser);
      return existingUser;
    }

    if (!await confirmCvPurchase(stripe, existingUser, paymentIntent)) return existingUser;

    const accessExpiresAt =
      addDays(paidAt, 3);

    const billingDetails =
      buildBillingDetails(metadata, email);

    updatedUser = await User.findOneAndUpdate(
      {
        _id: existingUser._id,
        stripeSubscriptionId: existingUser.stripeSubscriptionId || { $in: ["", null] },
        stripePaymentIntentId: existingUser.stripePaymentIntentId || { $in: ["", null] },
      },
      {
          $set: {
            stripeCustomerId: customerId,
            cancelAtPeriodEnd: false, cancellationDate: null, renewalVersion: 0,
            plan: "one-time",
            planType: "one-time",
            accessType: "one-time",

            paymentStatus: "paid",
            lastPaymentStatus: "paid",
            oneTimeAccessStatus: "active",
            downloadLimit: 1,
            downloadUsed: 0,

            /*
              Kept active for compatibility with current
              access checks in the application.
            */
            subscriptionStatus: "active",
            hasActiveSubscription: true,

            subscriptionStartDate: paidAt,
            subscriptionEndDate:
              accessExpiresAt,

            accessExpiresAt,

            stripePaymentIntentId:
              paymentIntent.id,

            stripeSubscriptionId: "",

            billingDetails,

            updatedAt: now,
          },

          $unset: {
            cvBuilderOfferStartedAt: "",
            dashboardCVDownload: "",
          },
      },
      { new: true, runValidators: true }
    );
    updatedUser ??= await User.findOne({ _id: existingUser._id, stripePaymentIntentId: paymentIntent.id });
    if (!updatedUser) throw new Error("Payment changed during activation. Retry synchronization.");
    await scheduleAccess(updatedUser);
    await updateUserServiceOrderArray(
      paymentIntent,
      "paid"
    );
  }

  /* =====================================================
     LOGO DESIGN / ADS USER FLAGS
  ===================================================== */

  if (
    serviceId === "logo-design" ||
    serviceId === "ads"
  ) {
    const serviceUpdate = {
      stripeCustomerId: customerId,
      lastPaymentStatus: "paid",
      updatedAt: now,
    };

    if (serviceId === "logo-design") {
      serviceUpdate.logoDesignStatus = "paid";
      serviceUpdate.logoDesignPlan = planId;

      serviceUpdate.logoDesignPaymentIntentId =
        paymentIntent.id;

      serviceUpdate.logoDesignPurchasedAt = paidAt;
    }

    if (serviceId === "ads") {
      serviceUpdate.adsServiceStatus = "paid";
      serviceUpdate.adsServicePlan = planId;

      serviceUpdate.adsServicePaymentIntentId =
        paymentIntent.id;

      serviceUpdate.adsServicePurchasedAt = paidAt;
    }

    updatedUser =
      await updateUserByIdentifiers({
        userId,
        customerId,
        email,

        update: {
          $set: serviceUpdate,

          $unset: {
            cvBuilderOfferStartedAt: "",
          },
        },
      });
  }

  /* =====================================================
     SERVICE ORDER
  ===================================================== */

  try {
    const {
      baseAmount,
      taxAmount,
      totalAmount,
    } = getPaymentAmounts(paymentIntent);

    const customerDetails =
      buildCustomerDetails(metadata, email);

    const orderUpdate = {
      serviceId,
      serviceName,

      planId,
      planName,
      planType,

      customer: customerDetails,

      stripeCustomerId: customerId,

      stripePaymentIntentId:
        paymentIntent.id,

      paymentStatus: "paid",

      baseAmount,
      taxAmount,
      totalAmount,

      currency:
        paymentIntent.currency ||
        "gbp",

      orderStatus: "new",
      source: "checkout",

      metadata: {
        serviceId,
        serviceName,

        planId,
        planName,
        planType,

        stripeStatus:
          paymentIntent.status,

        guestCheckout:
          updatedUser ? false : true,

        paidAt:
          paidAt.toISOString(),

        paymentIntentMetadata:
          metadata,
      },
    };

    if (serviceOrderId) {
      await ServiceOrder.findByIdAndUpdate(
        serviceOrderId,
        {
          $set: orderUpdate,
        },
        {
          new: true,
          runValidators: true,
        }
      );
    } else if (
      serviceId === "logo-design" ||
      serviceId === "ads"
    ) {
      await ServiceOrder.findOneAndUpdate(
        {
          stripePaymentIntentId:
            paymentIntent.id,
        },
        {
          $set: orderUpdate,

          $setOnInsert: {
            createdAt: now,
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );
    }
  } catch (error) {
    console.error(
      "ServiceOrder webhook update failed:",
      error
    );
  }

  console.log(
    "Stripe one-time payment synchronized:",
    {
      foundUser: Boolean(updatedUser),

      email:
        updatedUser?.email ||
        email ||
        "",

      userId,
      customerId,

      serviceId,
      serviceName,

      planId,
      planName,

      paymentIntentId:
        paymentIntent.id,
    }
  );

  return updatedUser;
}

/* =========================================================
   ONE-TIME PAYMENT FAILED
========================================================= */

async function markOneTimePaymentFailed(
  paymentIntent
) {
  const metadata = paymentIntent.metadata || {};

  const userId = cleanText(metadata.userId);
  const email = cleanText(metadata.email);

  const customerId =
    getCustomerIdFromStripeObject(paymentIntent);

  const serviceId =
    cleanText(metadata.serviceId) ||
    "cv-builder";

  const planId =
    cleanText(metadata.planId) ||
    cleanText(metadata.plan) ||
    "";

  const serviceOrderId =
    cleanText(metadata.serviceOrderId);

  const now = new Date();

  const updateSet = {
    lastPaymentStatus: "failed",
    updatedAt: now,
  };

  /*
    Do not revoke existing CV access because a new
    payment attempt failed.
  */
  if (serviceId === "logo-design") {
    updateSet.logoDesignStatus = "failed";
    updateSet.logoDesignPlan = planId;
  }

  if (serviceId === "ads") {
    updateSet.adsServiceStatus = "failed";
    updateSet.adsServicePlan = planId;
  }

  const updatedUser =
    await updateUserByIdentifiers({
      userId,
      customerId,
      email,

      update: {
        $set: updateSet,

        $unset: {
          cvBuilderOfferStartedAt: "",
        },
      },
    });

  await updateUserServiceOrderArray(
    paymentIntent,
    "failed"
  );

  try {
    const serviceOrderUpdate = {
      paymentStatus: "failed",
      updatedAt: now,
    };

    if (serviceOrderId) {
      await ServiceOrder.findByIdAndUpdate(
        serviceOrderId,
        {
          $set: serviceOrderUpdate,
        }
      );
    } else {
      await ServiceOrder.findOneAndUpdate(
        {
          stripePaymentIntentId:
            paymentIntent.id,
        },
        {
          $set: serviceOrderUpdate,
        }
      );
    }
  } catch (error) {
    console.error(
      "ServiceOrder failed-payment update failed:",
      error
    );
  }

  return updatedUser;
}

/* =========================================================
   PAYMENT INTENT EVENT ROUTING
========================================================= */

async function getSubscriptionIdFromPaymentIntent(
  stripe,
  paymentIntent
) {
  const invoiceId =
    getPaymentIntentInvoiceId(paymentIntent);

  if (!invoiceId) {
    return "";
  }

  try {
    const invoice =
      await stripe.invoices.retrieve(invoiceId);

    return getInvoiceSubscriptionId(invoice);
  } catch (error) {
    console.error(
      "Unable to inspect PaymentIntent invoice:",
      error?.message
    );

    return "";
  }
}

async function handleSuccessfulPaymentIntent(
  stripe,
  paymentIntent
) {
  /*
    Subscription invoice PaymentIntents must never
    be treated as one-time CV payments.
  */
  const subscriptionId =
    await getSubscriptionIdFromPaymentIntent(
      stripe,
      paymentIntent
    );

  if (subscriptionId) {
    await syncSubscriptionById(
      stripe,
      subscriptionId
    );

    return;
  }

  await updateOneTimePayment(
    stripe,
    paymentIntent
  );
}

async function handleFailedPaymentIntent(
  stripe,
  paymentIntent
) {
  const subscriptionId =
    await getSubscriptionIdFromPaymentIntent(
      stripe,
      paymentIntent
    );

  if (subscriptionId) {
    await syncSubscriptionById(
      stripe,
      subscriptionId
    );

    return;
  }

  await markOneTimePaymentFailed(
    paymentIntent
  );
}

/* =========================================================
   WEBHOOK ROUTE
========================================================= */

export async function POST(req) {
  const stripe = getStripeClient();

  if (!stripe) {
    return NextResponse.json(
      {
        success: false,
        error: "Stripe secret key is missing.",
      },
      { status: 500 }
    );
  }

  const webhookSecret = cleanText(
    process.env.STRIPE_WEBHOOK_SECRET
  );

  if (!webhookSecret) {
    return NextResponse.json(
      {
        success: false,
        error: "Stripe webhook secret is missing.",
      },
      { status: 500 }
    );
  }

  const rawBody = await req.text();

  const signature =
    req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      {
        success: false,
        error: "Stripe signature is missing.",
      },
      { status: 400 }
    );
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error(
      "Stripe webhook signature error:",
      error?.message
    );

    return NextResponse.json(
      {
        success: false,
        error: "Invalid webhook signature.",
      },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    console.log(
      "Stripe webhook received:",
      {
        id: event.id,
        type: event.type,
      }
    );

    // Record Cover Letter receipts independently of CV plans and service orders.
    if (event.type === "charge.refunded" || event.type === "charge.dispute.created") {
      const intentId = event.data.object.payment_intent;
      if (typeof intentId === "string") {
        await CoverLetterPayment.updateOne({ _id: intentId },
          { $set: { status: event.type === "charge.refunded" ? "refunded" : "disputed" } });
      }
    }
    if (event.type.startsWith("payment_intent.") &&
        event.data.object.metadata?.serviceId === "cover-letter") {
      if (event.type === "payment_intent.succeeded") {
        const intent = event.data.object;
        await recordLetterPayment(intent, event.created);
        if (intent.status === "succeeded" && intent.amount_received > 0 && !intent.invoice) {
          await queueInvoice("direct", intent.id);
        }
      }
      return Response.json({ received: true });
    }

    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const previous = event.data.previous_attributes || {};
        const renewalChanged = Object.hasOwn(previous, "cancel_at_period_end") &&
          previous.cancel_at_period_end !== event.data.object.cancel_at_period_end;
        await syncSubscriptionById(stripe, event.data.object.id,
          renewalChanged ? event.data.object.cancel_at_period_end : undefined);
        break;
      }

      case "customer.subscription.deleted": {
        const id = event.data.object.id;
        const owner = await User.findOne({stripeSubscriptionId:id});
        if (owner) await expireAccess(owner,id,owner.subscriptionEndDate);
        break;
      }

      case "invoice.payment_succeeded":
      case "invoice.paid": {
        const invoice =
          event.data.object;

        const subscriptionId =
          getInvoiceSubscriptionId(invoice);

        if (invoice.status === "paid" && invoice.amount_paid > 0) {
          await queueInvoice("invoice", invoice.id);
        }

        if (subscriptionId) {
          await syncSubscriptionById(
            stripe,
            subscriptionId
          );
        }

        break;
      }

      case "invoice.payment_failed": {
        const invoice =
          event.data.object;

        const subscriptionId =
          getInvoiceSubscriptionId(invoice);

        if (subscriptionId) {
          await syncSubscriptionById(
            stripe,
            subscriptionId
          );
        }

        break;
      }

      case "payment_intent.succeeded": {
        let paymentIntent = event.data.object;

        // Direct payments created by this app carry serviceId and planId.
        // Stripe-generated invoice payments must never become one-time CV passes.
        if (getPaymentIntentInvoiceId(paymentIntent) ||
            !paymentIntent.metadata?.serviceId || paymentIntent.metadata?.planType === "subscription" || !paymentIntent.metadata?.planId) break;
        if (paymentIntent.metadata.serviceId === "cv-builder") {
          paymentIntent = await stripe.paymentIntents.retrieve(paymentIntent.id, { expand: ["latest_charge"] });
          const charge = paymentIntent.latest_charge;
          if (paymentIntent.status !== "succeeded" || !charge?.paid || !charge.captured ||
              charge.refunded || charge.disputed || !charge.created || !(paymentIntent.amount_received > 0)) break;
        }
        if (paymentIntent.amount_received > 0) await queueInvoice("direct", paymentIntent.id);

        await handleSuccessfulPaymentIntent(
          stripe,
          paymentIntent
        );

        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent =
          event.data.object;

        if (!paymentIntent.metadata?.serviceId || paymentIntent.metadata?.planType === "subscription" || getPaymentIntentInvoiceId(paymentIntent)) break;
        if (paymentIntent.metadata.serviceId === "cv-builder") {
          const live = await stripe.paymentIntents.retrieve(paymentIntent.id);
          if (live.status !== "requires_payment_method") break;
        }
        await handleFailedPaymentIntent(
          stripe,
          paymentIntent
        );

        break;
      }

      default: {
        console.log(
          "Stripe webhook event ignored:",
          event.type
        );
      }
    }

    return NextResponse.json({
      success: true,
      received: true,
      eventId: event.id,
      eventType: event.type,
    });
  } catch (error) {
    console.error(
      "Stripe webhook handler error:",
      {
        name: error?.name,
        type: error?.type,
        message: error?.message,

        rawMessage:
          error?.raw?.message,

        code:
          error?.raw?.code ||
          error?.code,

        requestId:
          error?.requestId,

        stack: error?.stack,
      }
    );

    return NextResponse.json(
      {
        success: false,
        error: "Webhook handler failed.",
        message:
          error?.raw?.message ||
          error?.message ||
          "Unknown webhook error.",
      },
      { status: 500 }
    );
  }
}
