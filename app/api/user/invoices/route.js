import Stripe from "stripe";
import { validInvoiceLink } from "@/lib/invoiceLink";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";

import User from "@/models/User";

import { directInvoice, subscriptionInvoiceDetails } from "@/lib/directInvoice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

// =========================================================
// RESPONSE HEADERS
// =========================================================

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

// =========================================================
// RESPONSE HELPERS
// =========================================================

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers,
  });
}

function fail(error, status = 400) {
  return json(
    {
      success: false,
      error,
    },
    status
  );
}

function missingInvoice() {
  return fail(
    "Invoice unavailable.",
    404
  );
}

// =========================================================
// STRIPE CONFIGURATION
// =========================================================

function getStripe() {
  const secretKey =
    process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    return null;
  }

  return new Stripe(secretKey, {
    maxNetworkRetries: 2,
    timeout: 15000,
  });
}

// =========================================================
// STRIPE ID HELPER
// =========================================================

function idOf(value) {
  return typeof value === "string"
    ? value
    : value?.id;
}

// =========================================================
// VALIDATE INVOICE ID
// =========================================================

function isValidInvoiceId(id) {
  return (
    typeof id === "string" &&
    id.length <= 128 &&
    /^(in|pi)_[A-Za-z0-9_]+$/.test(id)
  );
}

// =========================================================
// VALIDATE PAGINATION CURSOR
// =========================================================

function validCursor(id, kind) {
  if (!id || id === "end") {
    return true;
  }

  if (
    typeof id !== "string" ||
    id.length > 128
  ) {
    return false;
  }

  return kind === "in"
    ? /^in_[A-Za-z0-9_]+$/.test(id)
    : /^pi_[A-Za-z0-9_]+$/.test(id);
}

// =========================================================
// CURRENCY FORMATTING
// =========================================================

function money(value, currency) {
  const formatter = new Intl.NumberFormat(
    "en-GB",
    {
      style: "currency",

      currency: String(
        currency
      ).toUpperCase(),

      currencyDisplay: "code",
    }
  );

  const decimals =
    formatter.resolvedOptions()
      .maximumFractionDigits;

  return formatter
    .format(
      Number(value) / 10 ** decimals
    )
    .replace(/\s/g, " ");
}

// =========================================================
// AUTHENTICATED USER
// =========================================================

async function getAuthenticatedUser() {
  const session = await getServerSession(
    authOptions
  );

  const userId = session?.user?.id;

  if (
    typeof userId !== "string" ||
    !/^[a-f\d]{24}$/i.test(userId)
  ) {
    return {
      error: fail(
        "Please sign in again.",
        401
      ),
    };
  }

  await connectDB();

  const user = await User.findById(userId)
    .select(
      "_id stripeCustomerId +deletedInvoiceIds"
    )
    .lean();

  if (!user) {
    return {
      error: fail(
        "User not found.",
        404
      ),
    };
  }

  return {
    user,
    error: null,
  };
}

// =========================================================
// GET DELETED INVOICE IDS
// =========================================================

function getDeletedInvoiceIds(user) {
  return new Set(
    Array.isArray(user.deletedInvoiceIds)
      ? user.deletedInvoiceIds
      : []
  );
}

// =========================================================
// VALIDATE DELETE REQUEST ORIGIN
// =========================================================

function isValidOrigin(request) {
  try {
    const origin =
      request.headers.get("origin");

    if (!origin) {
      return false;
    }

    const expectedOrigin = new URL(
      process.env.NEXTAUTH_URL ||
        request.url
    ).origin;

    return origin === expectedOrigin;
  } catch {
    return false;
  }
}

// =========================================================
// ONE-TIME PAYMENT INVOICE
// =========================================================

function directRow(paymentIntent, user) {
  if (!user.stripeCustomerId || idOf(paymentIntent?.customer) !== user.stripeCustomerId ||
      paymentIntent?.metadata?.userId !== String(user._id)) {
    return null;
  }
  return paidPaymentRow(paymentIntent);
}

function paidPaymentRow(paymentIntent) {
  const metadata =
    paymentIntent.metadata || {};

  if (
    paymentIntent.status !== "succeeded" ||

    !(paymentIntent.amount_received > 0) ||

    paymentIntent.invoice ||

    metadata.planType === "subscription" ||

    !metadata.planId ||

    !metadata.serviceId
  ) {
    return null;
  }

  return {
    id: paymentIntent.id,

    number:
      "QCV-" + paymentIntent.id.slice(3),

    item:
      metadata.planName ||
      paymentIntent.description ||
      metadata.serviceId,

    paid:
      paymentIntent.latest_charge?.created ||
      paymentIntent.created,

    amount: money(
      paymentIntent.amount_received,
      paymentIntent.currency
    ),

    action: "Download PDF",
  };
}

// =========================================================
// SUBSCRIPTION INVOICE
// =========================================================

async function stripeRow(
  invoice,
  user,
  stripe,
  cache
) {
  if (!invoice) {
    return null;
  }

  // Verify customer and successful payment

  if (
    !user.stripeCustomerId ||

    idOf(invoice.customer) !==
      user.stripeCustomerId ||

    invoice.status !== "paid" ||

    !(invoice.amount_paid > 0)
  ) {
    return null;
  }

  const details =
    invoice.parent?.subscription_details ||
    invoice.subscription_details;

  const subscriptionId = idOf(
    details?.subscription ||
      invoice.subscription
  );

  let owner =
    details?.metadata?.userId ||
    invoice.metadata?.userId;

  // Verify subscription ownership
  // when invoice metadata is unavailable.

  if (!owner && subscriptionId) {
    if (!cache.has(subscriptionId)) {
      cache.set(
        subscriptionId,
        stripe.subscriptions.retrieve(
          subscriptionId
        )
      );
    }

    const subscription =
      await cache.get(subscriptionId);

    if (
      idOf(subscription.customer) !==
      user.stripeCustomerId
    ) {
      return null;
    }

    owner =
      subscription.metadata?.userId;
  }

  if (
    !owner ||
    owner !== String(user._id)
  ) {
    return null;
  }

  const metadata =
    details?.metadata || {};

  return {
    id: invoice.id,

    number:
      invoice.number || invoice.id,

    item:
      metadata.planName ||
      invoice.lines?.data?.[0]
        ?.description ||
      "QORLIQ CV subscription",

    paid:
      invoice.status_transitions?.paid_at ||
      invoice.created,

    amount: money(
      invoice.amount_paid,
      invoice.currency
    ),

    action: "Download PDF",
  };
}

// =========================================================
// VERIFY INDIVIDUAL INVOICE OWNERSHIP
// =========================================================

async function getAuthorizedInvoice(
  invoiceId,
  user,
  stripe
) {
  if (
    !isValidInvoiceId(invoiceId) ||
    !user.stripeCustomerId
  ) {
    return null;
  }

  // Subscription invoice

  if (invoiceId.startsWith("in_")) {
    const invoice =
      await stripe.invoices.retrieve(
        invoiceId
      );

    const row = await stripeRow(
      invoice,
      user,
      stripe,
      new Map()
    );

    if (!row) {
      return null;
    }

    return {
      type: "subscription",
      row,
      invoice,
    };
  }

  // One-time payment invoice

  if (invoiceId.startsWith("pi_")) {
    const paymentIntent =
      await stripe.paymentIntents.retrieve(
        invoiceId,
        {
          expand: ["latest_charge"],
        }
      );

    const row = directRow(
      paymentIntent,
      user
    );

    if (!row) {
      return null;
    }

    return {
      type: "one_time",
      row,
      paymentIntent,
    };
  }

  return null;
}

// =========================================================
// STRIPE SUBSCRIPTION INVOICE DOWNLOAD
// =========================================================

async function downloadStripeInvoice(invoice) {
  if (invoice.status !== "paid" || !(invoice.amount_paid > 0)) return missingInvoice();

  // A hosted invoice can expire, redirect to a sign-in page or be unavailable.
  // Use the paid invoice snapshot, never the customer's current plan or balance.
  const original = invoice.invoice_pdf && await fetchStripePdf(invoice);
  const pdf = original || directInvoice(subscriptionInvoiceDetails(invoice, money));
  const number = (invoice.number || invoice.id).replace(/[^a-zA-Z0-9_-]/g, "_");
  return new Response(new Uint8Array(pdf), {
    headers: {
      ...headers,
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="' + number + '.pdf"',
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

async function fetchStripePdf(invoice) {
  try {
    let url = new URL(invoice.invoice_pdf);
    const signal = AbortSignal.timeout(6000);
    // Keep Stripe's temporary URLs server-side and validate every redirect.
    for (let hop = 0; hop <= 3; hop++) {
      if (url.protocol !== "https:" || !url.hostname.endsWith(".stripe.com") ||
          url.port || url.username || url.password) return null;

      const response = await fetch(url, { redirect: "manual", cache: "no-store", signal });
      const location = response.headers.get("location");
      if (location && [301, 302, 303, 307, 308].includes(response.status)) {
        await response.body?.cancel();
        url = new URL(location, url);
        continue;
      }
      if (response.status !== 200) break;
      const data = Buffer.from(await response.arrayBuffer());
      if (!data.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
          !data.subarray(-1024).includes("%%EOF")) break;

      return data;
    }
  } catch {
    return null;
  }
  return null;
}

// =========================================================
// ONE-TIME PAYMENT PDF DOWNLOAD
// =========================================================

function downloadDirectInvoice(
  paymentIntent,
  row
) {
  const metadata =
    paymentIntent.metadata || {};

  const pdf = directInvoice({
    number: row.number,

    name:
      [
        metadata.billingFirstName,
        metadata.billingLastName,
      ]
        .filter(Boolean)
        .join(" ") || "Customer",

    email:
      paymentIntent.receipt_email ||
      metadata.email ||
      metadata.billingEmail ||
      "",

    item: row.item,

    amount: row.amount,

    date: new Date(row.paid * 1000)
      .toISOString()
      .slice(0, 10),

    reference: paymentIntent.id,

    tax:
      Number(metadata.taxAmount) > 0
        ? money(
            Number(metadata.taxAmount),
            paymentIntent.currency
          )
        : undefined,
  });

  return new Response(
    new Uint8Array(pdf),
    {
      status: 200,

      headers: {
        ...headers,

        "Content-Type":
          "application/pdf",

        "Content-Disposition":
          `attachment; filename="${row.number}.pdf"`,
      },
    }
  );
}

// =========================================================
// GET API
// GET /api/user/invoices
// GET /api/user/invoices?id=INVOICE_ID
// =========================================================

export async function GET(request) {
  try {
    const query = new URL(request.url).searchParams;
    // An email link authorizes only its signed, paid Stripe invoice.
    if (query.has("signature")) {
      if (!validInvoiceLink(query)) return fail("Invalid or expired invoice link.", 403);
      const stripe = getStripe();
      if (!stripe) return fail("Billing is temporarily unavailable.", 503);
      const id = query.get("id");
      if (id.startsWith("pi_")) {
        const payment = await stripe.paymentIntents.retrieve(id, { expand: ["latest_charge"] });
        if (payment.metadata?.serviceId !== "cv-builder" ||
            payment.latest_charge?.refunded || payment.latest_charge?.disputed) return missingInvoice();
        const row = paidPaymentRow(payment);
        return row ? downloadDirectInvoice(payment, row) : missingInvoice();
      }
      const invoice = await stripe.invoices.retrieve(id);
      return await downloadStripeInvoice(invoice);
    }

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    const {
      user,
      error,
    } = await getAuthenticatedUser();

    if (error) {
      return error;
    }

    // =====================================================
    // CUSTOMER INFORMATION
    // =====================================================

    const customer =
      user.stripeCustomerId;

    const params = new URL(
      request.url
    ).searchParams;

    const id = params.get("id");

    // =====================================================
    // DELETED INVOICE IDS
    // =====================================================

    const deletedInvoiceIds =
      getDeletedInvoiceIds(user);

    // =====================================================
    // NO PREVIOUS PAYMENTS
    // =====================================================

    if (!customer) {
      if (id !== null) {
        return missingInvoice();
      }

      return json({
        success: true,
        rows: [],
        next: null,
      });
    }

    // =====================================================
    // VALIDATE INDIVIDUAL INVOICE
    // =====================================================

    if (id !== null) {
      if (!isValidInvoiceId(id)) {
        return missingInvoice();
      }

      // Block deleted invoice downloads

      if (deletedInvoiceIds.has(id)) {
        return missingInvoice();
      }
    }

    // =====================================================
    // STRIPE CLIENT
    // =====================================================

    const stripe = getStripe();

    if (!stripe) {
      return fail(
        "Billing is temporarily unavailable.",
        503
      );
    }

    // =====================================================
    // INDIVIDUAL INVOICE DOWNLOAD
    // =====================================================

    if (id !== null) {
      const authorized =
        await getAuthorizedInvoice(
          id,
          user,
          stripe
        );

      if (!authorized) {
        return missingInvoice();
      }

      // Subscription PDF

      if (
        authorized.type === "subscription"
      ) {
        return downloadStripeInvoice(
          authorized.invoice
        );
      }

      // One-time payment PDF

      if (
        authorized.type === "one_time"
      ) {
        return downloadDirectInvoice(
          authorized.paymentIntent,
          authorized.row
        );
      }

      return missingInvoice();
    }

    // =====================================================
    // PAGINATION PARAMETERS
    // =====================================================

    const invoiceCursor =
      params.get("a");

    const paymentCursor =
      params.get("b");

    if (
      !validCursor(invoiceCursor, "in") ||
      !validCursor(paymentCursor, "pi")
    ) {
      return fail(
        "Invalid page.",
        400
      );
    }

    // =====================================================
    // STRIPE LIST CONFIGURATION
    // =====================================================

    const args = (cursor) => ({
      customer,

      limit: 20,

      ...(cursor
        ? {
            starting_after: cursor,
          }
        : {}),
    });

    const empty = {
      data: [],
      has_more: false,
    };

    // =====================================================
    // FETCH SUBSCRIPTIONS AND ONE-TIME PAYMENTS
    // =====================================================

    const [invoices, payments] =
      await Promise.all([
        invoiceCursor === "end"
          ? empty
          : stripe.invoices.list({
              ...args(invoiceCursor),

              status: "paid",
            }),

        paymentCursor === "end"
          ? empty
          : stripe.paymentIntents.list({
              ...args(paymentCursor),

              expand: [
                "data.latest_charge",
              ],
            }),
      ]);

    const rows = [];

    const cache = new Map();

    // =====================================================
    // PROCESS ONE-TIME PAYMENT INVOICES
    // =====================================================

    for (
      const paymentIntent of payments.data
    ) {
      // Skip removed invoices

      if (
        deletedInvoiceIds.has(
          paymentIntent.id
        )
      ) {
        continue;
      }

      const row = directRow(
        paymentIntent,
        user
      );

      if (row) {
        rows.push(row);
      }
    }

    // =====================================================
    // PROCESS SUBSCRIPTION INVOICES
    // =====================================================

    const subscriptionRows =
      await Promise.all(
        invoices.data
          .filter(
            (invoice) =>
              !deletedInvoiceIds.has(
                invoice.id
              )
          )
          .map((invoice) =>
            stripeRow(
              invoice,
              user,
              stripe,
              cache
            )
          )
      );

    for (const row of subscriptionRows) {
      if (row) {
        rows.push(row);
      }
    }

    // =====================================================
    // REMOVE DUPLICATES
    // =====================================================

    const uniqueRows = Array.from(
      new Map(
        rows.map((row) => [
          row.id,
          row,
        ])
      ).values()
    );

    // =====================================================
    // SORT LATEST INVOICES FIRST
    // =====================================================

    uniqueRows.sort(
      (a, b) => b.paid - a.paid
    );

    // =====================================================
    // NEXT PAGE CURSOR
    // =====================================================

    const cursor = (page) => {
      if (
        !page.has_more ||
        !page.data.length
      ) {
        return "end";
      }

      return page.data.at(-1).id;
    };

    const next =
      invoices.has_more ||
      payments.has_more
        ? {
            a: cursor(invoices),
            b: cursor(payments),
          }
        : null;

    // =====================================================
    // SUCCESS RESPONSE
    // =====================================================

    return json({
      success: true,

      rows: uniqueRows,

      next,
    });
  } catch (error) {
    console.error(
      "Invoice history error:",
      error?.code || error?.name
    );

    if (
      error?.code === "resource_missing" &&
      new URL(request.url)
        .searchParams.has("id")
    ) {
      return missingInvoice();
    }

    if (
      error?.type ===
      "StripeRateLimitError"
    ) {
      return fail(
        "Too many requests. Please try again shortly.",
        429
      );
    }

    if (
      error?.type ===
      "StripeConnectionError"
    ) {
      return fail(
        "Billing service is temporarily unavailable.",
        503
      );
    }

    return fail(
      "Could not load invoices. Please try again.",
      502
    );
  }
}

// =========================================================
// DELETE API
// DELETE /api/user/invoices?id=INVOICE_ID
// =========================================================

export async function DELETE(request) {
  try {
    // =====================================================
    // VERIFY REQUEST ORIGIN
    // =====================================================

    if (!isValidOrigin(request)) {
      return fail(
        "Invalid request origin.",
        403
      );
    }

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    const {
      user,
      error,
    } = await getAuthenticatedUser();

    if (error) {
      return error;
    }

    // =====================================================
    // GET INVOICE ID
    // =====================================================

    const params = new URL(
      request.url
    ).searchParams;

    const invoiceId =
      params.get("id")?.trim();

    // =====================================================
    // VALIDATE INVOICE ID
    // =====================================================

    if (
      !isValidInvoiceId(invoiceId)
    ) {
      return fail(
        "Invalid invoice ID.",
        400
      );
    }

    // =====================================================
    // VERIFY STRIPE CUSTOMER
    // =====================================================

    if (!user.stripeCustomerId) {
      return missingInvoice();
    }

    // =====================================================
    // CHECK ALREADY DELETED INVOICE
    // =====================================================

    const deletedInvoiceIds =
      getDeletedInvoiceIds(user);

    if (
      deletedInvoiceIds.has(invoiceId)
    ) {
      return json({
        success: true,

        deleted: true,

        alreadyDeleted: true,

        invoiceId,

        message:
          "Invoice already removed.",
      });
    }

    // =====================================================
    // STRIPE CLIENT
    // =====================================================

    const stripe = getStripe();

    if (!stripe) {
      return fail(
        "Billing is temporarily unavailable.",
        503
      );
    }

    // =====================================================
    // VERIFY INVOICE OWNERSHIP
    // =====================================================

    const authorized =
      await getAuthorizedInvoice(
        invoiceId,
        user,
        stripe
      );

    if (!authorized) {
      return missingInvoice();
    }

    // =====================================================
    // SAVE DELETED INVOICE ID IN MONGODB
    // =====================================================

    const result = await User.updateOne(
      {
        _id: user._id,

        stripeCustomerId:
          user.stripeCustomerId,
      },

      {
        $addToSet: {
          deletedInvoiceIds: invoiceId,
        },
      },

      {
        runValidators: true,
      }
    );

    // =====================================================
    // VERIFY DATABASE UPDATE
    // =====================================================

    if (!result.acknowledged) {
      return fail(
        "Database update failed.",
        500
      );
    }

    if (result.matchedCount !== 1) {
      return fail(
        "Unable to update invoice history.",
        409
      );
    }

    // =====================================================
    // SUCCESS RESPONSE
    // =====================================================

    return json({
      success: true,

      deleted: true,

      alreadyDeleted:
        result.modifiedCount === 0,

      invoiceId,

      message:
        "Invoice removed successfully.",
    });
  } catch (error) {
    console.error(
      "Invoice delete error:",
      error?.code || error?.name
    );

    if (
      error?.code === "resource_missing"
    ) {
      return missingInvoice();
    }

    if (
      error?.type ===
      "StripeRateLimitError"
    ) {
      return fail(
        "Too many requests. Please try again shortly.",
        429
      );
    }

    if (
      error?.type ===
      "StripeConnectionError"
    ) {
      return fail(
        "Billing service is temporarily unavailable.",
        503
      );
    }

    return fail(
      "Unable to remove invoice. Please try again.",
      500
    );
  }
}
