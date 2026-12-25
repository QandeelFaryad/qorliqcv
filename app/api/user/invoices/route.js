import Stripe from "stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { directInvoice } from "@/lib/directInvoice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ==========================================
// RESPONSE HELPERS
// ==========================================

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers,
  });
}

function fail(error, status) {
  return json(
    {
      error,
      success: false,
    },
    status
  );
}

// ==========================================
// STRIPE ID HELPER
// ==========================================

function idOf(value) {
  return typeof value === "string"
    ? value
    : value?.id;
}

// ==========================================
// CURRENCY FORMATTING
// ==========================================

function money(value, currency) {
  const formatter = new Intl.NumberFormat(
    "en-GB",
    {
      style: "currency",
      currency: currency.toUpperCase(),
      currencyDisplay: "code",
    }
  );

  const decimals =
    formatter.resolvedOptions()
      .maximumFractionDigits;

  return formatter
    .format(value / 10 ** decimals)
    .replace(/\s/g, " ");
}

// ==========================================
// VALIDATE STRIPE IDS
// ==========================================

function valid(id, kind) {
  if (!id || id === "end") return true;

  if (id.length > 128) return false;

  return kind === "in"
    ? /^in_[A-Za-z0-9_]+$/.test(id)
    : /^pi_[A-Za-z0-9_]+$/.test(id);
}

// ==========================================
// ONE-TIME PAYMENT INVOICE
// ==========================================

function directRow(paymentIntent, user) {
  const metadata =
    paymentIntent.metadata || {};

  // Only show successful payments
  // belonging to the logged-in account.

  if (
    idOf(paymentIntent.customer) !==
      user.stripeCustomerId ||

    paymentIntent.status !== "succeeded" ||

    !paymentIntent.amount_received ||

    paymentIntent.invoice ||

    metadata.planType === "subscription" ||

    !metadata.planId ||

    !metadata.serviceId ||

    metadata.userId !== String(user._id)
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

// ==========================================
// SUBSCRIPTION INVOICE
// ==========================================

async function stripeRow(
  invoice,
  user,
  stripe,
  cache
) {
  if (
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
  // for invoices without user metadata.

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

    owner = subscription.metadata?.userId;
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
      invoice.lines?.data?.[0]?.description ||
      "QORLIQ CV subscription",

    paid:
      invoice.status_transitions?.paid_at ||
      invoice.created,

    amount: money(
      invoice.amount_paid,
      invoice.currency
    ),

    action: invoice.invoice_pdf
      ? "Download PDF"
      : invoice.hosted_invoice_url
        ? "View invoice"
        : null,
  };
}

// ==========================================
// GET USER INVOICES
// ==========================================

export async function GET(request) {
  try {
    const session =
      await getServerSession(authOptions);

    const userId = session?.user?.id;

    if (
      !userId ||
      !/^[a-f\d]{24}$/i.test(userId)
    ) {
      return fail(
        "Please sign in again.",
        401
      );
    }

    await connectDB();

    const user = await User.findById(
      userId
    )
      .select("_id stripeCustomerId")
      .lean();

    if (!user) {
      return fail(
        "User not found.",
        404
      );
    }

    const customer =
      user.stripeCustomerId;

    const params = new URL(
      request.url
    ).searchParams;

    const id = params.get("id");

    const missing = () =>
      fail("Invoice unavailable.", 404);

    // No previous payments.

    if (!customer) {
      return id
        ? missing()
        : json({
            success: true,
            rows: [],
            next: null,
          });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return fail(
        "Billing is temporarily unavailable.",
        503
      );
    }

    const stripe = new Stripe(
      process.env.STRIPE_SECRET_KEY
    );

    const cache = new Map();

    // ==========================================
    // DOWNLOAD INDIVIDUAL INVOICE
    // ==========================================

    if (id !== null) {
      if (!id || id === "end") {
        return missing();
      }

      // ==========================================
      // STRIPE SUBSCRIPTION PDF
      // ==========================================

      if (valid(id, "in")) {
        const invoice =
          await stripe.invoices.retrieve(id);

        const authorized =
          await stripeRow(
            invoice,
            user,
            stripe,
            cache
          );

        if (!authorized) {
          return missing();
        }

        const link =
          invoice.invoice_pdf ||
          invoice.hosted_invoice_url;

        if (!link) {
          return missing();
        }

        const url = new URL(link);

        if (
          url.protocol !== "https:" ||
          !url.hostname.endsWith(".stripe.com")
        ) {
          return missing();
        }

        return new Response(null, {
          status: 303,

          headers: {
            ...headers,
            Location: url.href,
          },
        });
      }

      // ==========================================
      // ONE-TIME PAYMENT PDF
      // ==========================================

      if (!valid(id, "pi")) {
        return missing();
      }

      const paymentIntent =
        await stripe.paymentIntents.retrieve(
          id,
          {
            expand: ["latest_charge"],
          }
        );

      const row = directRow(
        paymentIntent,
        user
      );

      if (!row) {
        return missing();
      }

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

    // ==========================================
    // FETCH ALL PAID INVOICES
    // ==========================================

    const invoiceCursor =
      params.get("a");

    const paymentCursor =
      params.get("b");

    if (
      !valid(invoiceCursor, "in") ||
      !valid(paymentCursor, "pi")
    ) {
      return fail(
        "Invalid page.",
        400
      );
    }

    const args = (cursor) => ({
      customer,

      limit: 20,

      ...(cursor
        ? { starting_after: cursor }
        : {}),
    });

    const empty = {
      data: [],
      has_more: false,
    };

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

    // ==========================================
    // ONE-TIME INVOICES
    // ==========================================

    const rows = payments.data.map(
      (paymentIntent) =>
        directRow(paymentIntent, user)
    );

    // ==========================================
    // SUBSCRIPTION INVOICES
    // ==========================================

    for (const invoice of invoices.data) {
      const row = await stripeRow(
        invoice,
        user,
        stripe,
        cache
      );

      rows.push(row);
    }

    // ==========================================
    // PAGINATION
    // ==========================================

    const cursor = (page) =>
      page.has_more
        ? page.data.at(-1).id
        : "end";

    const next =
      invoices.has_more ||
      payments.has_more
        ? {
            a: cursor(invoices),
            b: cursor(payments),
          }
        : null;

    return json({
      success: true,

      rows: rows
        .filter(Boolean)
        .sort((a, b) => b.paid - a.paid),

      next,
    });
  } catch (error) {
    console.error(
      "Invoice history error:",
      error?.code || error?.name
    );

    if (
      error?.code === "resource_missing" &&
      new URL(request.url).searchParams.has("id")
    ) {
      return fail(
        "Invoice unavailable.",
        404
      );
    }

    return fail(
      "Could not load invoices. Please try again.",
      502
    );
  }
}