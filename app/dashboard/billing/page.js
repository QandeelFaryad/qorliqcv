"use client";

import Link from "next/link";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Download,
  LoaderCircle,
  Pencil,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";

// ============================================
// API ROUTES
// ============================================

const ACCESS_API = "/api/user/access";

const BILLING_API = "/api/user/billing";

const CANCEL_API =
  "/api/user/cancel-subscription";

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// SHARED DESIGN CLASSES
// ============================================

const primary = `
  inline-flex
  min-h-11
  items-center
  justify-center
  gap-2
  rounded-[10px]
  bg-[var(--qd-primary)]
  px-5
  text-[13px]
  font-semibold
  transition-colors
  hover:bg-[var(--qd-primary-hover)]
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

const secondary = `
  inline-flex
  min-h-11
  items-center
  justify-center
  gap-2
  rounded-[10px]
  border
  border-[var(--qd-border-strong)]
  bg-[var(--qd-surface)]
  px-4
  text-[13px]
  font-semibold
  text-[var(--qd-text-primary)]
  transition-colors
  hover:bg-[var(--qd-background-soft)]
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

const inputClass = `
  h-11
  w-full
  min-w-0
  rounded-[10px]
  border
  border-[var(--qd-border-strong)]
  bg-[var(--qd-surface)]
  px-3.5
  text-[13px]
  text-[var(--qd-text-primary)]
  outline-none
  placeholder:text-[var(--qd-text-muted)]
  focus:border-[var(--qd-accent)]
  disabled:opacity-50
`;

const panel = `
  min-w-0
  rounded-[16px]
  border
  border-[var(--qd-border)]
  bg-[var(--qd-surface)]
`;

const primaryText = {
  color: "var(--qd-background)",
};

// ============================================
// HELPERS
// ============================================

function Spinner() {
  return (
    <LoaderCircle
      size={17}
      className="animate-spin"
    />
  );
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatStatus(value) {
  return String(value || "inactive")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

function display(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not provided";
  }

  return String(value);
}

function Status({ value }) {
  const active = [
    "active",
    "paid",
    "trialing",
  ].includes(String(value || "").toLowerCase());

  return (
    <span
      className={`
        inline-flex
        min-h-[27px]
        items-center
        gap-2
        rounded-md
        border
        px-2.5
        text-[11px]
        font-medium
        ${
          active
            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
            : "border-[var(--qd-border)] bg-[var(--qd-background-soft)] text-[var(--qd-text-secondary)]"
        }
      `}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-[var(--qd-text-muted)]"
        }`}
      />

      {formatStatus(value)}
    </span>
  );
}

// ============================================
// NORMALIZE BILLING DATA
// ============================================

function normalizeBilling(data) {
  const user = data.user || data;

  const billing = data.billing || {};

  const source = user.billingDetails || {};

  const existing = billing.details || {};

  if (
    !user.id &&
    !user._id &&
    !data.billing
  ) {
    throw new Error(
      "User details are missing from the response."
    );
  }

  const plan = String(
    user.plan || user.planType || ""
  ).toLowerCase();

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
      String(value || "").toLowerCase()
    )
  );

  const isFree =
    plan === "free" ||
    (
      !plan &&
      !billing.planName &&
      !user.hasActiveSubscription
    );

  const planLabels = {
    free: "Free",
    "one-time": "One-Time",
    one_time: "One-Time",
    onetime: "One-Time",
    "3-months": "3 Months",
    "6-months": "6 Months",
    annual: "Annual",
  };

  const endDate = isFree
    ? null
    : billing.endDate ||
      user.accessExpiresAt ||
      user.subscriptionEndDate ||
      user.expiresAt ||
      null;

  const endTime = endDate
    ? new Date(endDate).getTime()
    : NaN;

  const expired =
    user.isExpired === true ||
    (
      Number.isFinite(endTime) &&
      endTime <= Date.now()
    );

  const status = isFree
    ? "inactive"
    : expired
      ? "expired"
      : billing.status ||
        (
          isOneTime
            ? user.oneTimeAccessStatus ||
              (
                data.hasAccess || user.hasAccess
                  ? "active"
                  : "inactive"
              )
            : user.subscriptionStatus ||
              "inactive"
        );

  const countryValue = String(
    source.country ??
    existing.country ??
    ""
  ).trim();

  const countryCode =
    /^[a-z]{2}$/i.test(countryValue)
      ? countryValue.toUpperCase()
      : "";

  const details = {
    firstName: source.firstName || "",

    lastName: source.lastName || "",

    name:
      [
        source.firstName,
        source.lastName,
      ]
        .filter(Boolean)
        .join(" ") ||
      existing.name ||
      user.name ||
      "",

    email:
      source.email ??
      existing.email ??
      user.email ??
      "",

    phone:
      source.phone ||
      [
        source.mobileCountryCode,
        source.mobileNumber,
      ]
        .filter(Boolean)
        .join(" ") ||
      existing.phone ||
      "",

    line1:
      source.addressLine1 ??
      existing.line1 ??
      "",

    line2:
      source.addressLine2 ??
      existing.line2 ??
      "",

    city:
      source.city ??
      existing.city ??
      "",

    postalCode:
      source.postalCode ??
      existing.postal_code ??
      "",

    country: countryCode,

    countryName:
      source.countryName ||
      (
        countryCode
          ? ""
          : countryValue
      ),
  };

  const cancelAtPeriodEnd = Boolean(
    billing.cancelAtPeriodEnd ??
    user.cancelAtPeriodEnd
  );

  const finalStatus =
    String(status).toLowerCase();

  const canCancel =
    !cancelAtPeriodEnd &&
    !isOneTime &&
    !isFree &&
    ![
      "inactive",
      "canceled",
      "cancelled",
      "expired",
      "incomplete_expired",
    ].includes(finalStatus) &&
    Boolean(
      user.stripeSubscriptionId ||
      user.hasActiveSubscription ||
      [
        "active",
        "trialing",
        "past_due",
        "unpaid",
        "paused",
      ].includes(finalStatus)
    );

  const rawInvoices =
    billing.invoices ??
    user.invoices ??
    data.invoices;

  return {
    planName: isFree
      ? "Free"
      : billing.planName ||
        user.planName ||
        planLabels[plan] ||
        user.plan ||
        "No plan",

    status: finalStatus,

    isOneTime,

    isFree,

    canCancel,

    cycle: isFree
      ? "No paid subscription"
      : isOneTime
        ? "One-time payment"
        : billing.cycle ||
          user.billingCycle ||
          "Subscription",

    endDate,

    paymentStatus:
      user.lastPaymentStatus ||
      user.paymentStatus ||
      billing.paymentStatus ||
      "Not available",

    cancelAtPeriodEnd,

    cancellationDate:
      billing.cancellationDate ||
      user.cancellationDate ||
      null,

    details,

    history: Array.isArray(rawInvoices)
      ? rawInvoices
      : [],

    historyAvailable:
      Array.isArray(rawInvoices),
  };
}

// ============================================
// API RESPONSE
// ============================================

async function readResponse(
  response,
  fallback
) {
  const data = await response
    .json()
    .catch(() => null);

  if (
    !response.ok ||
    !data?.success
  ) {
    throw new Error(
      data?.message || fallback
    );
  }

  return data;
}

// ============================================
// INVOICE DOWNLOAD
// ============================================

function createInvoicePDF(
  invoice,
  details
) {
  const clean = (value) =>
    String(value ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\x20-\x7E]/g, "?")
      .slice(0, 105);

  const escapeText = (value) =>
    clean(value)
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

  const lines = [
    "QORLIQ CV - Invoice information",
    "",
    `Invoice: ${display(
      invoice.number ||
      invoice.invoiceNumber ||
      invoice.id
    )}`,
    `Date: ${formatDate(
      invoice.date ||
      invoice.createdAt
    )}`,
    `Description: ${display(
      invoice.description ||
      invoice.planName
    )}`,
    `Status: ${formatStatus(
      invoice.status
    )}`,
    "",
    "Billing details",
    `Name: ${display(details.name)}`,
    `Email: ${display(details.email)}`,
    `Phone: ${display(details.phone)}`,
    `Address: ${
      [
        details.line1,
        details.line2,
        details.city,
        details.postalCode,
        details.countryName ||
          details.country,
      ]
        .filter(Boolean)
        .join(", ") ||
      "Not provided"
    }`,
    "",
    "Generated from account information.",
  ];

  let stream =
    "BT\n/F1 12 Tf\n50 780 Td\n16 TL\n";

  lines.forEach((line) => {
    stream += `(${escapeText(line)}) Tj\nT*\n`;
  });

  stream += "ET";

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";

  const offsets = [0];

  objects.forEach((object, index) => {
    offsets.push(pdf.length);

    pdf += `${
      index + 1
    } 0 obj\n${object}\nendobj\n`;
  });

  const xref = pdf.length;

  pdf += `xref\n0 ${
    objects.length + 1
  }\n0000000000 65535 f \n`;

  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(
      10,
      "0"
    )} 00000 n \n`;
  });

  pdf += `trailer\n<< /Size ${
    objects.length + 1
  } /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  return new Blob([pdf], {
    type: "application/pdf",
  });
}

function downloadInvoice(
  invoice,
  billing
) {
  const hosted =
    invoice.invoicePdf ||
    invoice.invoice_pdf ||
    invoice.pdfUrl ||
    invoice.pdf_url ||
    invoice.downloadUrl;

  const fileName = `QORLIQ-invoice-${String(
    invoice.number ||
    invoice.id ||
    "record"
  ).replace(
    /[^a-zA-Z0-9_-]/g,
    "-"
  )}.pdf`;

  if (hosted) {
    const url = new URL(
      hosted,
      window.location.origin
    );

    if (
      !["http:", "https:"].includes(
        url.protocol
      )
    ) {
      throw new Error(
        "Invalid invoice URL."
      );
    }

    const link =
      document.createElement("a");

    link.href = url.href;
    link.download = fileName;
    link.rel = "noopener noreferrer";

    document.body.appendChild(link);
    link.click();
    link.remove();

    return;
  }

  const blob = createInvoicePDF(
    invoice,
    billing.details
  );

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5000);
}

// ============================================
// PORTAL ROOT
// ============================================

function usePortalRoot() {
  const [root, setRoot] = useState(null);

  useEffect(() => {
    setRoot(
      document.querySelector(
        ".q-dashboard"
      ) || document.body
    );
  }, []);

  return root;
}

// ============================================
// ANIMATED MODAL
// ============================================

function Modal({
  title,
  description,
  icon: Icon,
  busy = false,
  onClose,
  children,
  danger = false,
}) {
  const root = usePortalRoot();

  const reducedMotion =
    useReducedMotion();

  const dialogRef = useRef(null);

  const titleId = useId();

  const descriptionId = useId();

  const closeRef = useRef(onClose);

  const busyRef = useRef(busy);

  closeRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement;

    document.body.style.overflow =
      "hidden";

    const timer =
      requestAnimationFrame(() => {
        dialogRef.current
          ?.querySelector(
            "button:not(:disabled)"
          )
          ?.focus();
      });

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        if (!busyRef.current) {
          closeRef.current();
        }

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const elements =
        Array.from(
          dialogRef.current?.querySelectorAll(
            "button:not(:disabled),input:not(:disabled),a[href]"
          ) || []
        );

      if (!elements.length) {
        event.preventDefault();

        dialogRef.current?.focus();

        return;
      }

      const first = elements[0];
      const last =
        elements[elements.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      cancelAnimationFrame(timer);

      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      previousFocus?.focus?.();
    };
  }, []);

  if (!root) return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: reducedMotion
          ? 0
          : 0.2,
      }}
      className="
        fixed
        inset-0
        z-[200]
        flex
        items-end
        justify-center
        bg-[#06132c]/65
        backdrop-blur-[3px]
        sm:items-center
        sm:p-5
      "
      onMouseDown={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <motion.section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={busy}
        tabIndex={-1}
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: 65,
                scale: 0.98,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        exit={{
          opacity: 0,
          y: 65,
          scale: 0.98,
        }}
        transition={{
          duration: reducedMotion
            ? 0
            : 0.35,
          ease: EASE,
        }}
        className="
          flex
          max-h-[92dvh]
          w-full
          max-w-[540px]
          flex-col
          overflow-hidden
          rounded-t-[22px]
          border
          border-[var(--qd-border)]
          bg-[var(--qd-surface)]
          text-[var(--qd-text-primary)]
          shadow-2xl
          outline-none
          sm:rounded-[18px]
        "
      >
        <div
          className="
            mx-auto
            mt-3
            h-1
            w-10
            rounded-full
            bg-[var(--qd-border-strong)]
            sm:hidden
          "
        />

        <div
          className="
            flex
            items-start
            gap-3
            border-b
            border-[var(--qd-border)]
            p-5
            sm:p-6
          "
        >
          <span
            className={`
              flex
              h-11
              w-11
              shrink-0
              items-center
              justify-center
              rounded-xl
              ${
                danger
                  ? "bg-red-500/10 text-red-500"
                  : "bg-[var(--qd-background-soft)] text-[var(--qd-accent)]"
              }
            `}
          >
            <Icon size={21} />
          </span>

          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-lg font-semibold"
            >
              {title}
            </h2>

            <p
              id={descriptionId}
              className="
                mt-2
                text-xs
                leading-5
                text-[var(--qd-text-secondary)]
              "
            >
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close popup"
            className="
              flex
              h-9
              w-9
              items-center
              justify-center
              rounded-lg
              text-[var(--qd-text-muted)]
              hover:bg-[var(--qd-background-soft)]
            "
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </motion.section>
    </motion.div>,
    root
  );
}

// ============================================
// ERROR NOTIFICATION
// ============================================

function ErrorToast({
  message,
  onClose,
}) {
  const root = usePortalRoot();

  const reducedMotion =
    useReducedMotion();

  if (!root) return null;

  return createPortal(
    <div
      className="
        pointer-events-none
        fixed
        inset-x-3
        top-3
        z-[250]
        flex
        justify-center
        sm:inset-x-6
        sm:top-5
        sm:justify-end
      "
    >
      <motion.div
        role="alert"
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: -30,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        exit={{
          opacity: 0,
          y: -20,
        }}
        transition={{
          duration: reducedMotion
            ? 0
            : 0.3,
          ease: EASE,
        }}
        className="
          pointer-events-auto
          w-full
          max-w-[420px]
          rounded-[14px]
          border
          border-[var(--qd-border)]
          bg-[var(--qd-surface)]
          p-4
          shadow-xl
        "
      >
        <div className="flex items-start gap-3">
          <span
            className="
              flex
              h-10
              w-10
              shrink-0
              items-center
              justify-center
              rounded-xl
              bg-red-500/10
              text-red-500
            "
          >
            <AlertCircle size={20} />
          </span>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold">
              Something went wrong
            </h3>

            <p
              className="
                mt-1
                text-xs
                leading-5
                text-[var(--qd-text-secondary)]
              "
            >
              {message}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      </motion.div>
    </div>,
    root
  );
}

// ============================================
// BILLING FORM FIELDS
// ============================================

const fields = [
  {
    key: "firstName",
    label: "First name",
    type: "text",
  },
  {
    key: "lastName",
    label: "Last name",
    type: "text",
  },
  {
    key: "email",
    label: "Billing email",
    type: "email",
  },
  {
    key: "phone",
    label: "Phone number",
    type: "tel",
  },
  {
    key: "country",
    label: "Country code",
    type: "text",
  },
  {
    key: "countryName",
    label: "Country name",
    type: "text",
  },
  {
    key: "line1",
    label: "Address line 1",
    type: "text",
  },
  {
    key: "line2",
    label: "Address line 2",
    type: "text",
  },
  {
    key: "city",
    label: "City",
    type: "text",
  },
  {
    key: "postalCode",
    label: "Postal code",
    type: "text",
  },
];

// ==========================================
// INVOICE HISTORY
// ==========================================

function InvoiceHistory() {
  const [rows, setRows] =
    useState([]);

  const [next, setNext] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const active = useRef(null);

  // ==========================================
  // LOAD INVOICES
  // ==========================================

  const load = useCallback(
    async (cursor = null) => {
      active.current?.abort();

      const controller =
        new AbortController();

      active.current = controller;

      setLoading(true);
      setError("");

      try {
        const query = cursor
          ? "?" + new URLSearchParams(cursor)
          : "";

        const response = await fetch(
          "/api/user/invoices" + query,
          {
            method: "GET",

            credentials: "same-origin",

            cache: "no-store",

            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (
          !response.ok ||
          !Array.isArray(data.rows)
        ) {
          throw new Error(
            data.error ||
              "Unable to load invoices."
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        setRows((previous) => {
          const all = cursor
            ? [...previous, ...data.rows]
            : data.rows;

          return [
            ...new Map(
              all.map((row) => [
                row.id,
                row,
              ])
            ).values(),
          ].sort(
            (a, b) => b.paid - a.paid
          );
        });

        setNext(data.next);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error.message ||
              "Could not load invoices. Please refresh."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  // ==========================================
  // AUTOMATIC LOAD
  // ==========================================

  useEffect(() => {
    load();

    return () => {
      active.current?.abort();
    };
  }, [load]);

  return (
    <section
      className={panel}
      aria-busy={loading}
    >
      {/* HEADER */}

      <div
        className="
          flex flex-wrap
          items-center
          justify-between
          gap-3
          border-b
          border-[var(--qd-border)]
          p-5 sm:p-6
        "
      >
        <div>
          <h2 className="text-base font-semibold">
            Invoice history
          </h2>

          <p
            className="
              mt-1
              text-xs
              text-[var(--qd-text-secondary)]
            "
          >
            View and download your payment invoices.
          </p>
        </div>

        {/* REFRESH BUTTON */}

        <button
          type="button"
          className={secondary}
          disabled={loading}
          onClick={() => load()}
        >
          <RefreshCw
            size={16}
            className={
              loading
                ? "animate-spin"
                : ""
            }
          />

          Refresh
        </button>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="
            mx-5 my-4
            flex items-center gap-3
            rounded-xl
            border border-red-500/20
            bg-red-500/10
            p-4
            text-sm text-red-500
          "
        >
          <AlertCircle
            size={18}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      {/* LOADING */}

      {loading && rows.length === 0 && (
        <div
          className="
            flex flex-col
            items-center
            justify-center
            gap-3
            px-5 py-12
          "
        >
          <LoaderCircle
            size={26}
            className="
              animate-spin
              text-[var(--qd-accent)]
            "
          />

          <p
            className="
              text-sm
              text-[var(--qd-text-secondary)]
            "
          >
            Loading your invoices...
          </p>
        </div>
      )}

      {/* EMPTY STATE */}

      {!loading &&
        !error &&
        rows.length === 0 && (
          <div
            className="
              flex flex-col
              items-center
              justify-center
              px-5 py-12
              text-center
            "
          >
            <div
              className="
                mb-4
                flex h-14 w-14
                items-center justify-center
                rounded-2xl
                bg-[var(--qd-background-soft)]
              "
            >
              <ReceiptText
                size={25}
                className="
                  text-[var(--qd-accent)]
                "
              />
            </div>

            <h3 className="text-sm font-semibold">
              {next
                ? "Check earlier payments"
                : "No invoices yet"}
            </h3>

            <p
              className="
                mt-2
                max-w-[320px]
                text-xs
                leading-6
                text-[var(--qd-text-secondary)]
              "
            >
              {next
                ? "Load earlier payments to find more invoices."
                : "Your invoices will appear here after a successful payment."}
            </p>
          </div>
        )}

      {/* INVOICE LIST */}

      <div className="divide-y divide-[var(--qd-border)]">
        {rows.map((invoice) => (
          <div
            key={invoice.id}
            className="
              flex flex-col
              gap-4
              p-5
              transition-colors
              hover:bg-[var(--qd-background-soft)]
              sm:p-6
              lg:flex-row
              lg:items-center
              lg:justify-between
            "
          >
            {/* INVOICE DETAILS */}

            <div
              className="
                flex min-w-0
                items-start gap-3
              "
            >
              <span
                className="
                  flex h-11 w-11
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-[var(--qd-border)]
                  bg-[var(--qd-background-soft)]
                "
              >
                <ReceiptText
                  size={21}
                  className="
                    text-[var(--qd-accent)]
                  "
                />
              </span>

              <div className="min-w-0">
                {/* PACKAGE NAME */}

                <p
                  className="
                    break-words
                    text-sm
                    font-semibold
                    text-[var(--qd-text-primary)]
                  "
                >
                  {invoice.item}
                </p>

                {/* PAYMENT DATE */}

                <p
                  className="
                    mt-1.5
                    flex items-center
                    gap-1.5
                    text-xs
                    text-[var(--qd-text-muted)]
                  "
                >
                  <CalendarDays size={13} />

                  {formatDate(
                    invoice.paid * 1000
                  )}
                </p>

                {/* INVOICE NUMBER */}

                <p
                  className="
                    mt-1.5
                    break-all
                    text-[11px]
                    text-[var(--qd-text-muted)]
                  "
                >
                  {invoice.number}
                </p>
              </div>
            </div>

            {/* PAYMENT AMOUNT AND DOWNLOAD */}

            <div
              className="
                flex flex-wrap
                items-center
                justify-between
                gap-3
                lg:justify-end
              "
            >
              {/* AMOUNT */}

              <div
                className="
                  flex items-center
                  gap-3
                "
              >
                <span
                  className="
                    text-[15px]
                    font-semibold
                    tabular-nums
                    text-[var(--qd-text-primary)]
                  "
                >
                  {invoice.amount}
                </span>

                {/* PAID STATUS */}

                <Status value="paid" />
              </div>

              {/* DOWNLOAD BUTTON */}

              {invoice.action ? (
                <a
                  href={
                    "/api/user/invoices?id=" +
                    encodeURIComponent(
                      invoice.id
                    )
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className={secondary}
                  aria-label={
                    invoice.action +
                    " " +
                    invoice.number
                  }
                >
                  <Download size={16} />

                  {invoice.action}
                </a>
              ) : (
                <span
                  className="
                    text-xs
                    text-[var(--qd-text-muted)]
                  "
                >
                  PDF unavailable
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* LOAD MORE */}

      {next && (
        <div
          className="
            border-t
            border-[var(--qd-border)]
            p-5
            text-center
          "
        >
          <button
            type="button"
            className={secondary}
            disabled={loading}
            onClick={() => load(next)}
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />

                Loading...
              </>
            ) : (
              "Load more invoices"
            )}
          </button>
        </div>
      )}
    </section>
  );
}

// ============================================
// BILLING PAGE
// ============================================

export default function BillingPage() {
  const reducedMotion =
    useReducedMotion();

  const [billing, setBilling] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [online, setOnline] =
    useState(true);

  const [errorNotice, setErrorNotice] =
    useState(null);

  const [successPopup, setSuccessPopup] =
    useState(null);

  const [showEditModal, setShowEditModal] =
    useState(false);

  const [showCancelModal, setShowCancelModal] =
    useState(false);

  const [draftDetails, setDraftDetails] =
    useState({});

  const [savingBilling, setSavingBilling] =
    useState(false);

  const [
    cancellingSubscription,
    setCancellingSubscription,
  ] = useState(false);

  const mutationRef = useRef(false);

  const loadControllerRef =
    useRef(null);

  const busy =
    savingBilling ||
    cancellingSubscription;

  // ==========================================
  // ERROR HANDLING
  // ==========================================

  const showError = useCallback(
    (message) => {
      setErrorNotice({
        id: Date.now(),
        message,
      });
    },
    []
  );

  // ==========================================
  // LOAD BILLING INFORMATION
  // ==========================================

  const loadBilling =
    useCallback(async () => {
      if (mutationRef.current) {
        return;
      }

      loadControllerRef.current?.abort();

      const controller =
        new AbortController();

      loadControllerRef.current =
        controller;

      setLoading(true);

      try {
        const response = await fetch(
          ACCESS_API,
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data =
          await readResponse(
            response,
            "Unable to load billing information."
          );

        if (data.loggedIn === false) {
          throw new Error(
            "Please sign in to view billing information."
          );
        }

        if (
          !controller.signal.aborted
        ) {
          setBilling(
            normalizeBilling(data)
          );
        }
      } catch (error) {
        if (
          error.name !== "AbortError"
        ) {
          showError(
            error.message ||
              "Unable to load billing information."
          );
        }
      } finally {
        if (
          loadControllerRef.current ===
          controller
        ) {
          loadControllerRef.current =
            null;

          setLoading(false);
        }
      }
    }, [showError]);

  // ==========================================
  // NETWORK LISTENERS
  // ==========================================

  useEffect(() => {
    setOnline(navigator.onLine);

    void loadBilling();

    const handleOnline = () => {
      setOnline(true);
      void loadBilling();
    };

    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      handleOffline
    );

    return () => {
      loadControllerRef.current?.abort();

      window.removeEventListener(
        "online",
        handleOnline
      );

      window.removeEventListener(
        "offline",
        handleOffline
      );
    };
  }, [loadBilling]);

  // ==========================================
  // EDIT BILLING
  // ==========================================

  function openEditModal() {
    if (!billing || busy) return;

    setDraftDetails({
      ...billing.details,
    });

    setShowEditModal(true);
  }

  async function handleSaveBilling(event) {
    event.preventDefault();

    if (mutationRef.current) {
      return;
    }

    if (!navigator.onLine) {
      showError(
        "You are offline. Reconnect and try again."
      );

      return;
    }

    mutationRef.current = true;

    loadControllerRef.current?.abort();

    setSavingBilling(true);

    try {
      const response = await fetch(
        BILLING_API,
        {
          method: "PUT",
          credentials: "same-origin",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            billingDetails: {
              firstName:
                draftDetails.firstName || "",

              lastName:
                draftDetails.lastName || "",

              email:
                draftDetails.email || "",

              phone:
                draftDetails.phone || "",

              country:
                (
                  draftDetails.country ||
                  ""
                ).toUpperCase(),

              countryName:
                draftDetails.countryName ||
                "",

              addressLine1:
                draftDetails.line1 || "",

              addressLine2:
                draftDetails.line2 || "",

              city:
                draftDetails.city || "",

              postalCode:
                draftDetails.postalCode ||
                "",
            },
          }),
        }
      );

      const data =
        await readResponse(
          response,
          "Unable to update billing details."
        );

      setBilling((previous) => {
        if (!previous) {
          return previous;
        }

        const saved =
          data.billingDetails || {};

        const details = {
          ...previous.details,

          firstName:
            saved.firstName ??
            draftDetails.firstName,

          lastName:
            saved.lastName ??
            draftDetails.lastName,

          email:
            saved.email ??
            draftDetails.email,

          phone:
            saved.phone ??
            draftDetails.phone,

          country:
            saved.country ??
            draftDetails.country,

          countryName:
            saved.countryName ??
            draftDetails.countryName,

          line1:
            saved.addressLine1 ??
            draftDetails.line1,

          line2:
            saved.addressLine2 ??
            draftDetails.line2,

          city:
            saved.city ??
            draftDetails.city,

          postalCode:
            saved.postalCode ??
            draftDetails.postalCode,
        };

        details.name = [
          details.firstName,
          details.lastName,
        ]
          .filter(Boolean)
          .join(" ");

        return {
          ...previous,
          details,
        };
      });

      setShowEditModal(false);

      setSuccessPopup({
        title:
          "Billing details updated!",

        description:
          "Your billing information has been saved successfully.",
      });
    } catch (error) {
      showError(
        error.message ||
          "Unable to update billing details."
      );
    } finally {
      mutationRef.current = false;

      setSavingBilling(false);
    }
  }

  // ==========================================
  // CANCEL SUBSCRIPTION
  // ==========================================

  async function handleCancelSubscription() {
    if (mutationRef.current) {
      return;
    }

    if (!navigator.onLine) {
      showError(
        "You are offline. Reconnect and try again."
      );

      return;
    }

    mutationRef.current = true;

    loadControllerRef.current?.abort();

    setCancellingSubscription(true);

    try {
      const response = await fetch(
        CANCEL_API,
        {
          method: "POST",
          credentials: "same-origin",

          headers: {
            Accept: "application/json",
          },
        }
      );

      const data =
        await readResponse(
          response,
          "Unable to cancel subscription."
        );

      // Keep the paid plan active until expiry.

      setBilling((previous) => {
        if (!previous) return previous;

        return {
          ...previous,

          cancelAtPeriodEnd: true,

          cancellationDate:
            data.cancellationDate ||
            data.accessEndsAt ||
            previous.endDate,

          endDate:
            data.accessEndsAt ||
            previous.endDate,

          canCancel: false,
        };
      });

      setShowCancelModal(false);

      setSuccessPopup({
        title:
          "Cancellation scheduled!",

        description:
          "Automatic renewal is disabled. You can continue downloading CVs until your subscription expires, subject to your remaining download quota.",
      });
    } catch (error) {
      showError(
        error.message ||
          "Unable to schedule cancellation."
      );
    } finally {
      mutationRef.current = false;

      setCancellingSubscription(false);
    }
  }

  // ==========================================
  // INVOICE
  // ==========================================

function handleInvoice(invoice) {
  try {
    downloadInvoice(
      invoice,
      billing
    );
  } catch (error) {
    showError(
      error.message ||
        "Unable to download invoice."
    );
  }
}

  // ==========================================
  // BILLING INFORMATION ROWS
  // ==========================================

  const billingRows = useMemo(
    () =>
      billing
        ? [
            [
              "Full name",
              billing.details.name,
            ],

            [
              "Billing email",
              billing.details.email,
            ],

            [
              "Phone number",
              billing.details.phone,
            ],

            [
              "Billing address",
              [
                billing.details.line1,
                billing.details.line2,
                billing.details.city,
                billing.details.postalCode,
                billing.details.countryName ||
                  billing.details.country,
              ]
                .filter(Boolean)
                .join(", "),
            ],
          ]
        : [],
    [billing]
  );

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <main
      className="
        w-full
        min-w-0
        pb-10
        text-[var(--qd-text-primary)]
      "
    >
      <div
        className="
          mx-auto
          w-full
          max-w-[1480px]
          space-y-7
          lg:space-y-8
        "
      >
        {/* HEADER */}

        <motion.section
          initial={
            reducedMotion
              ? false
              : {
                  opacity: 0,
                  y: 14,
                }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.5,
            ease: EASE,
          }}
          className={`${panel} overflow-hidden rounded-[20px]`}
        >
          <div
            className="
              grid
              min-w-0
              items-center
              gap-6
              px-6
              py-8
              sm:px-9
              sm:py-10
              lg:grid-cols-[1.2fr_.8fr]
              lg:px-11
            "
          >
            <div className="min-w-0">
              <p
                className="
                  inline-flex
                  items-center
                  gap-2
                  text-[11px]
                  font-semibold
                  uppercase
                  tracking-[.12em]
                  text-[var(--qd-text-secondary)]
                "
              >
                <CreditCard
                  size={16}
                  className="text-[var(--qd-accent)]"
                />

                Subscription & Billing
              </p>

              <h1
                className="
                  mt-5
                  max-w-[650px]
                  text-[clamp(28px,3vw,42px)]
                  font-semibold
                  leading-[1.16]
                  tracking-[-.055em]
                "
              >
                Your plan,{" "}
                <span className="text-[var(--qd-accent)]">
                  clearly managed.
                </span>
              </h1>

              <p
                className="
                  mt-4
                  max-w-[500px]
                  text-[13px]
                  leading-[1.85]
                  text-[var(--qd-text-secondary)]
                "
              >
                Review your subscription,
                manage billing details, and
                access your invoice history
                in one secure workspace.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/pricing"
                  className={primary}
                  style={primaryText}
                >
                  View plans

                  <ArrowUpRight size={16} />
                </Link>

                <Link
                  href="/dashboard/cvs"
                  className={secondary}
                >
                  My CVs

                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* ANIMATED ILLUSTRATION */}

            <div
              aria-hidden="true"
              className="
                relative
                mx-auto
                hidden
                h-[240px]
                w-full
                max-w-[320px]
                lg:block
              "
            >
              <motion.div
                initial={{
                  opacity: 0,
                  rotate: -9,
                  y: 18,
                }}
                animate={{
                  opacity: 1,
                  rotate: -9,
                  y: 0,
                }}
                className="
                  absolute
                  left-[12%]
                  top-[8%]
                  h-[190px]
                  w-[150px]
                  rounded-xl
                  border
                  border-[var(--qd-border)]
                  bg-[var(--qd-background-soft)]
                "
              />

              <motion.div
                initial={{
                  opacity: 0,
                  y: 30,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="
                  absolute
                  right-[14%]
                  top-[6%]
                  flex
                  h-[215px]
                  w-[160px]
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-[var(--qd-border)]
                  bg-[var(--qd-surface)]
                  shadow-xl
                "
              >
                <motion.div
                  animate={
                    reducedMotion
                      ? undefined
                      : {
                          y: [0, -5, 0],
                        }
                  }
                  transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <ReceiptText
                    size={64}
                    strokeWidth={1.3}
                    className="text-[var(--qd-accent)]"
                  />
                </motion.div>
              </motion.div>
            </div>
          </div>
        </motion.section>

        {/* REFRESH */}

        <div
          className="
            flex
            flex-wrap
            items-center
            justify-between
            gap-4
          "
        >
          <div>
            <h2 className="text-lg font-semibold">
              Your billing workspace
            </h2>

            <p className="mt-1 text-xs text-[var(--qd-text-secondary)]">
              Subscription information,
              payment records and invoices.
            </p>
          </div>

          <button
            type="button"
            disabled={loading || busy || !online}
            onClick={() => loadBilling()}
            className={secondary}
          >
            {loading
              ? <Spinner />
              : <RefreshCw size={16} />}

            Refresh
          </button>
        </div>

        {!online && (
          <div
            role="status"
            className="
              rounded-xl
              border
              border-amber-500/20
              bg-amber-500/10
              p-4
              text-xs
              text-amber-600
            "
          >
            You are offline. Reconnect
            to manage your subscription.
          </div>
        )}

        {/* LOADING */}

        {loading && !billing ? (
          <div className="space-y-5 animate-pulse">
            <div className="h-44 rounded-xl bg-[var(--qd-background-muted)]" />

            <div className="grid gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-28 rounded-xl bg-[var(--qd-background-muted)]"
                />
              ))}
            </div>
          </div>
        ) : !billing ? (
          <section className={`${panel} p-6`}>
            <p className="text-sm text-[var(--qd-text-secondary)]">
              Billing information could not
              be loaded. Please refresh.
            </p>
          </section>
        ) : (
          <>
            {/* CURRENT PLAN */}

            <section
              className={`${panel} p-5 sm:p-7`}
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-[var(--qd-text-muted)]">
                    Current plan
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <h2 className="text-[25px] font-semibold sm:text-[31px]">
                      {billing.planName}
                    </h2>

                    <Status value={billing.status} />

                    {billing.cancelAtPeriodEnd && (
                      <span
                        className="
                          rounded-md
                          border
                          border-amber-500/25
                          bg-amber-500/10
                          px-2.5
                          py-1
                          text-[11px]
                          font-medium
                          text-amber-600
                        "
                      >
                        Renewal cancelled
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-[13px] text-[var(--qd-text-secondary)]">
                    {billing.cycle}
                  </p>

                  <p className="mt-3 text-xs text-[var(--qd-text-muted)]">
                    {billing.cancelAtPeriodEnd
                      ? `Cancellation scheduled for ${formatDate(
                          billing.cancellationDate ||
                          billing.endDate
                        )}`
                      : `Access / period ends: ${formatDate(
                          billing.endDate
                        )}`}
                  </p>
                </div>

                <Link
                  href="/pricing"
                  className={secondary}
                >
                  Explore plans

                  <ChevronRight size={16} />
                </Link>
              </div>
            </section>

            {/* BILLING OVERVIEW */}

            <section
              className={`${panel} grid grid-cols-1 divide-y divide-[var(--qd-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0`}
            >
              {[
                {
                  label: "Billing cycle",
                  value: billing.cycle,
                  icon: RefreshCw,
                },
                {
                  label: "Access / period end",
                  value: formatDate(
                    billing.endDate
                  ),
                  icon: CalendarDays,
                },
                {
                  label: "Last payment",
                  value: formatStatus(
                    billing.paymentStatus
                  ),
                  icon: CreditCard,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-[var(--qd-text-secondary)]">
                        {item.label}
                      </p>

                      <Icon
                        size={17}
                        className="text-[var(--qd-accent)]"
                      />
                    </div>

                    <p className="mt-4 break-words text-lg font-semibold">
                      {item.value}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* BILLING DETAILS */}

            <section className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--qd-border)] p-5 sm:p-6">
                <div>
                  <h2 className="text-base font-semibold">
                    Billing details
                  </h2>

                  <p className="mt-1 text-xs text-[var(--qd-text-secondary)]">
                    Your billing contact and
                    address information.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy || loading || !online}
                  onClick={openEditModal}
                  className={secondary}
                >
                  <Pencil size={16} />

                  Edit details
                </button>
              </div>

              <dl className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
                {billingRows.map(
                  ([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-[var(--qd-text-muted)]">
                        {label}
                      </dt>

                      <dd className="mt-2 break-words text-sm font-medium">
                        {display(value)}
                      </dd>
                    </div>
                  )
                )}
              </dl>
            </section>

           {/* INVOICE HISTORY */}

<InvoiceHistory />

            <section className={panel}>
              <div className="border-b border-[var(--qd-border)] p-5 sm:p-6">
                <h2 className="text-base font-semibold">
                  Invoice history
                </h2>

                <p className="mt-1 text-xs text-[var(--qd-text-secondary)]">
                  Download available invoices
                  from your account.
                </p>
              </div>

              {billing.history.length ? (
                <div className="divide-y divide-[var(--qd-border)]">
                  {billing.history.map(
                    (invoice, index) => (
                      <div
                        key={
                          invoice.id ||
                          invoice._id ||
                          index
                        }
                        className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--qd-background-soft)]">
                            <ReceiptText
                              size={20}
                              className="text-[var(--qd-accent)]"
                            />
                          </span>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {invoice.description ||
                                "Invoice"}
                            </p>

                            <p className="mt-1 text-xs text-[var(--qd-text-muted)]">
                              {formatDate(
                                invoice.date ||
                                invoice.createdAt
                              )}
                            </p>

                            <p className="mt-1 text-xs text-[var(--qd-text-muted)]">
                              {invoice.number ||
                                "No invoice number"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Status
                            value={invoice.status}
                          />

                          <button
                            type="button"
                            onClick={() =>
                              handleInvoice(invoice)
                            }
                            className={secondary}
                          >
                            <Download size={16} />

                            Invoice PDF
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <p className="p-6 text-sm text-[var(--qd-text-secondary)]">
                  {billing.historyAvailable
                    ? "No invoices found."
                    : "Invoice history is not available yet."}
                </p>
              )}
            </section>

            {/* MANAGE SUBSCRIPTION */}

            <section
              className={`${panel} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}
            >
              <div className="min-w-0">
                <h2 className="text-base font-semibold">
                  Manage your subscription
                </h2>

                <p className="mt-2 max-w-xl text-xs leading-6 text-[var(--qd-text-secondary)]">
                  {billing.isOneTime
                    ? "Your one-time plan does not renew automatically."
                    : billing.isFree
                      ? "You do not currently have an active paid subscription."
                      : billing.cancelAtPeriodEnd
                        ? `Auto-renewal is disabled. Your CV downloads remain available until ${formatDate(
                            billing.endDate
                          )}, subject to your remaining quota.`
                        : billing.canCancel
                          ? "Cancel automatic renewal without losing access to your current paid period."
                          : "There is no active subscription available to cancel."}
                </p>
              </div>

              <button
                type="button"
                disabled={
                  !billing.canCancel ||
                  busy ||
                  loading ||
                  !online
                }
                onClick={() =>
                  setShowCancelModal(true)
                }
                className="
                  inline-flex
                  min-h-11
                  items-center
                  justify-center
                  gap-2
                  rounded-[10px]
                  border
                  border-red-500/25
                  bg-[var(--qd-surface)]
                  px-4
                  text-[13px]
                  font-semibold
                  text-red-500
                  hover:bg-red-500/10
                  disabled:opacity-40
                "
              >
                <AlertTriangle size={16} />

                Cancel subscription
              </button>
            </section>
          </>
        )}
      </div>

      {/* EDIT BILLING MODAL */}

      <AnimatePresence>
        {showEditModal && (
          <Modal
            key="edit"
            title="Edit billing details"
            description="Update your billing contact and address."
            icon={Pencil}
            busy={savingBilling}
            onClose={() =>
              setShowEditModal(false)
            }
          >
            <form
              onSubmit={handleSaveBilling}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`billing-${field.key}`}
                        className="mb-2 block text-xs font-semibold"
                      >
                        {field.label}
                      </label>

                      <input
                        id={`billing-${field.key}`}
                        type={field.type}
                        value={
                          draftDetails[
                            field.key
                          ] || ""
                        }
                        disabled={savingBilling}
                        onChange={(event) =>
                          setDraftDetails(
                            (previous) => ({
                              ...previous,

                              [field.key]:
                                field.key ===
                                "country"
                                  ? event.target.value.toUpperCase()
                                  : event.target.value,
                            })
                          )
                        }
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[var(--qd-border)] p-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={savingBilling}
                  onClick={() =>
                    setShowEditModal(false)
                  }
                  className={secondary}
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={
                    savingBilling || !online
                  }
                  className={primary}
                  style={primaryText}
                >
                  {savingBilling ? (
                    <Spinner />
                  ) : (
                    <CheckCircle2
                      size={16}
                    />
                  )}

                  {savingBilling
                    ? "Saving..."
                    : "Save changes"}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* CANCEL CONFIRMATION */}

        {showCancelModal && (
          <Modal
            key="cancel"
            title="Cancel automatic renewal?"
            description="Your existing paid access will remain available until expiry."
            icon={AlertTriangle}
            danger
            busy={cancellingSubscription}
            onClose={() =>
              setShowCancelModal(false)
            }
          >
            <div className="p-5 sm:p-6">
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                <h3 className="text-sm font-semibold text-red-500">
                  Your plan will not renew
                  automatically.
                </h3>

                <p className="mt-3 text-xs leading-6 text-[var(--qd-text-secondary)]">
                  You can continue downloading
                  CVs until{" "}
                  <strong>
                    {formatDate(
                      billing?.endDate
                    )}
                  </strong>
                  , subject to your remaining
                  download quota.
                </p>
              </div>

              <p className="mt-4 text-xs leading-6 text-[var(--qd-text-secondary)]">
                Your existing CVs, billing
                details and invoice history
                will remain in your account.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[var(--qd-border)] p-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={
                  cancellingSubscription
                }
                onClick={() =>
                  setShowCancelModal(false)
                }
                className={secondary}
              >
                Keep subscription
              </button>

              <button
                type="button"
                disabled={
                  cancellingSubscription ||
                  !online
                }
                onClick={
                  handleCancelSubscription
                }
                className="
                  inline-flex
                  min-h-11
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-red-600
                  px-5
                  text-sm
                  font-semibold
                  text-white
                  hover:bg-red-700
                  disabled:opacity-50
                "
              >
                {cancellingSubscription ? (
                  <Spinner />
                ) : (
                  <AlertTriangle
                    size={16}
                  />
                )}

                {cancellingSubscription
                  ? "Scheduling..."
                  : "Confirm cancellation"}
              </button>
            </div>
          </Modal>
        )}

        {/* SUCCESS POPUP */}

        {successPopup && (
          <Modal
            key="success"
            title={successPopup.title}
            description={
              successPopup.description
            }
            icon={CheckCircle2}
            onClose={() =>
              setSuccessPopup(null)
            }
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <CheckCircle2
                  size={20}
                  className="shrink-0 text-emerald-500"
                />

                <p className="text-xs leading-6 text-[var(--qd-text-secondary)]">
                  {successPopup.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSuccessPopup(null)
                }
                className={`${primary} mt-6 w-full`}
                style={primaryText}
              >
                OK

                <ArrowRight size={16} />
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* ERROR NOTIFICATION */}

      <AnimatePresence>
        {errorNotice && (
          <ErrorToast
            key={errorNotice.id}
            message={
              errorNotice.message
            }
            onClose={() =>
              setErrorNotice(null)
            }
          />
        )}
      </AnimatePresence>
    </main>
  );
}