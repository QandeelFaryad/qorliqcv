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
  Trash2,
  X,
  XCircle
} from "lucide-react";

// ============================================
// API ROUTES
// ============================================

const ACCESS_API = "/api/user/access?renewal=1";

const BILLING_API = "/api/user/billing";

const CANCEL_API =
  "/api/user/cancel-subscription";

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// HEADING SIZES (same as other dashboard pages)
// ============================================

const headingSize = {
  hero: { fontSize: "clamp(2.0625rem, 1.6rem + 2vw, 2.875rem)", lineHeight: 1.2 },
  section: { fontSize: "clamp(1.3125rem, 1.15rem + 0.7vw, 1.625rem)", lineHeight: 1.3 },
  panel: { fontSize: "clamp(1.1875rem, 1.1rem + 0.3vw, 1.3125rem)", lineHeight: 1.35 },
};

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
    ? user.lastAccessEndedAt || null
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
    ? user.lastAccessEndedAt ? "expired" : "inactive"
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

  const canManageRenewal = !isOneTime && !isFree && !expired &&
    Boolean(user.stripeSubscriptionId) && Number.isFinite(endTime) &&
    ["active", "trialing"].includes(finalStatus);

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

    canManageRenewal,
    subscriptionId: user.stripeSubscriptionId,
    version: user.renewalVersion || 0,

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

    cancelAtPeriodEnd: canManageRenewal && cancelAtPeriodEnd,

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
// PORTAL ROOT
// ============================================

function usePortalRoot() {
  // The billing dialogs mount in response to a client interaction.
  return typeof document === "undefined"
    ? null
    : document.querySelector(".q-dashboard") || document.body;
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

  useEffect(() => {
    closeRef.current = onClose;
    busyRef.current = busy;
  }, [onClose, busy]);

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
              data-qd-title=""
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
            data-qd-action="icon"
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

// ============================================
// ERROR NOTIFICATION
// ============================================

function ErrorToast({
  message,
  onClose,
}) {
  const root = usePortalRoot();

  const reducedMotion = useReducedMotion();

  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const timer = setTimeout(() => {
      closeRef.current?.();
    }, 3500);

    return () => clearTimeout(timer);
  }, [message]);

  if (!root || !message) return null;

  return createPortal(
    <div
      className="
        pointer-events-none
        fixed
        inset-x-4
        top-[calc(16px+env(safe-area-inset-top,0px))]
        z-[99999]

        flex
        justify-center

        sm:inset-x-8
        sm:top-6
        sm:justify-end
      "
    >
      <motion.div
        role="alert" data-qd-notice="error"
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: -50,
                scale: 0.96,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        exit={{
          opacity: 0,
          y: -40,
          scale: 0.96,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.35,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="
          pointer-events-auto
          relative

          flex
          w-full
          max-w-[360px]
          items-start
          gap-3

          overflow-hidden
          rounded-2xl

          border
          border-red-200

          bg-red-50
          text-red-700

          px-4
          py-4

          shadow-[0_12px_40px_rgba(0,0,0,0.12)]

          sm:max-w-[390px]

          [.q-dashboard[data-theme=dark]_&]:border-red-500/25
          [.q-dashboard[data-theme=dark]_&]:bg-[#321b22]
          [.q-dashboard[data-theme=dark]_&]:text-red-300
        "
      >
        {/* ERROR ICON */}

        <AlertCircle
          size={20}
          strokeWidth={2}
          className="mt-0.5 shrink-0"
        />

        {/* ERROR MESSAGE */}

        <div className="min-w-0 flex-1">
          <p data-qd-title="">
            Something went wrong
          </p>

          <p className="mt-0.5 text-[13px] leading-relaxed">
            {message}
          </p>
        </div>

        {/* CLOSE BUTTON */}

        <button
          data-qd-action="icon"
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="
            flex
            h-7
            w-7
            shrink-0
            items-center
            justify-center

            rounded-lg

            transition-colors
            duration-200

            hover:bg-red-500/10
          "
        >
          <X size={17} strokeWidth={2} />
        </button>

        {/* PROGRESS BAR */}

        {!reducedMotion && (
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{
              duration: 3.5,
              ease: "linear",
            }}
            className="
              absolute
              bottom-0
              left-0
              h-[3px]
              w-full
              origin-left
              bg-red-500
            "
          />
        )}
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
// INVOICE DELETE STATES
// ==========================================

const [deleteInvoice, setDeleteInvoice] =
  useState(null);

const [deletingId, setDeletingId] =
  useState("");

const [deleteError, setDeleteError] =
  useState("");

const [deleteSuccess, setDeleteSuccess] =
  useState("");

const deleteLock = useRef(false);
  const downloadLock = useRef(false);
  const [downloadingId, setDownloadingId] = useState("");

  async function downloadInvoice(invoice) {
    if (downloadLock.current) return;
    downloadLock.current = true;
    setDownloadingId(invoice.id);
    setError("");
    try {
      const response = await fetch("/api/user/invoices?id=" + encodeURIComponent(invoice.id), {
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== "application/pdf") {
        throw new Error("Invoice unavailable");
      }
      const pdf = await response.blob();
      if (!pdf.size) throw new Error("Empty invoice");
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = invoice.number.replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf";
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch {
      setError("Unable to download the invoice PDF. Please try again.");
    } finally {
      downloadLock.current = false;
      setDownloadingId("");
    }
  }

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
  // ==========================================
// DELETE INVOICE
// ==========================================

const handleDeleteInvoice = async () => {
  if (
    !deleteInvoice?.id ||
    deleteLock.current ||
    loading
  ) {
    return;
  }

  const invoiceId = deleteInvoice.id;

  deleteLock.current = true;

  setDeletingId(invoiceId);
  setDeleteError("");
  setDeleteSuccess("");

  try {
     
    const response = await fetch(
      "/api/user/invoices?id=" +
        encodeURIComponent(invoiceId),
      {
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
      }
    );

    const data = await response
      .json()
      .catch(() => null);

    if (!response.ok || !data?.success) {
      throw new Error(
        data?.error ||
          "Unable to remove invoice."
      );
    }

    // Remove invoice from frontend

    setRows((previous) =>
      previous.filter(
        (invoice) => invoice.id !== invoiceId
      )
    );

    setDeleteInvoice(null);

    setDeleteSuccess(
      "Invoice removed successfully."
    );
  } catch (error) {
    setDeleteError(
      error.message ||
        "Unable to remove invoice. Please try again."
    );
  } finally {
    deleteLock.current = false;

    setDeletingId("");
  }
};

// ==========================================
// AUTO HIDE SUCCESS MESSAGE
// ==========================================

useEffect(() => {
  if (!deleteSuccess) return;

  const timer = setTimeout(() => {
    setDeleteSuccess("");
  }, 3500);

  return () => clearTimeout(timer);
}, [deleteSuccess]);
// ==========================================
// AUTO HIDE ERROR NOTIFICATION
// ==========================================

useEffect(() => {
  if (!deleteError) return;

  const timer = setTimeout(() => {
    setDeleteError("");
  }, 4700);

  return () => clearTimeout(timer);
}, [deleteError]);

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
          <h2 style={headingSize.panel} className="font-semibold">
            Invoice history
          </h2>

          <p
            className="
              mt-1
              text-sm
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
      disabled={loading || Boolean(deletingId)}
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
            text-base text-red-500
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
              text-base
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

            <h3 className="text-base font-semibold">
              {next
                ? "Check earlier payments"
                : "No invoices yet"}
            </h3>

            <p
              className="
                mt-2
                max-w-[320px]
                text-sm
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
                    text-base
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
                    text-sm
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
                    text-[13px]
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

         {/* ==========================================
    DOWNLOAD AND DELETE ACTIONS
========================================== */}

<div
  className="
    flex
    shrink-0
    items-center
    gap-2
  "
>
  {/* DOWNLOAD BUTTON */}

  {invoice.action ? (
    <button
      type="button"
      onClick={() => downloadInvoice(invoice)}
      disabled={Boolean(downloadingId)}
      aria-busy={downloadingId === invoice.id}
      className={secondary}
      aria-label={invoice.action + " " + invoice.number}
    >
      {downloadingId === invoice.id ? (
        <LoaderCircle size={16} strokeWidth={1.8} className="animate-spin" />
      ) : (
        <Download size={16} strokeWidth={1.8} />
      )}
      {invoice.action}
    </button>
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

  {/* DELETE BUTTON */}

  <button
    type="button"
    disabled={loading || Boolean(deletingId)}
    onClick={() => {
      setDeleteError("");
      setDeleteSuccess("");
      setDeleteInvoice(invoice);
    }}
    title="Remove invoice"
    aria-label={`Remove invoice ${invoice.number}`}
    className="
      group
      inline-flex
      h-11
      w-11
      shrink-0
      items-center
      justify-center

      rounded-xl

      border
      border-red-500/20

      bg-red-500/[0.06]
      text-red-600

      transition-all
      duration-200

      hover:border-red-500/40
      hover:bg-red-500/10

      active:scale-95

      disabled:cursor-not-allowed
      disabled:opacity-50

      [.q-dashboard[data-theme=dark]_&]:text-red-400

      focus-visible:outline-2
      focus-visible:outline-offset-2
      focus-visible:outline-red-500
    "
  >
    {deletingId === invoice.id ? (
      <LoaderCircle
        size={18}
        className="animate-spin"
      />
    ) : (
      <Trash2
        size={18}
        strokeWidth={1.8}
        className="
          transition-transform
          duration-200
          group-hover:scale-110
        "
      />
    )}
  </button>
</div>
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
      {/* ==========================================
    DELETE SUCCESS MESSAGE
========================================== */}

{/* ==========================================
    DELETE SUCCESS NOTIFICATION
========================================== */}

<AnimatePresence>
  {deleteSuccess && (
    <div
      className="
        pointer-events-none
        fixed
        inset-x-4
        top-[calc(16px+env(safe-area-inset-top,0px))]
        z-[99999]

        flex
        justify-center

        sm:inset-x-8
        sm:top-6
        sm:justify-end
      "
    >
      <motion.div
        key="invoice-delete-success"
        role="status"
        aria-live="polite"
        initial={{
          opacity: 0,
          y: -55,
          scale: 0.96,
        }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        exit={{
          opacity: 0,
          y: -40,
          scale: 0.96,
        }}
        transition={{
          duration: 0.35,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="
          pointer-events-auto
          relative

          flex
          w-full
          max-w-[350px]
          items-center
          gap-3

          overflow-hidden
          rounded-[16px]

          border
          border-emerald-500/20

          bg-[var(--qd-surface)]

          px-4
          py-3.5

          shadow-[0_12px_40px_rgba(7,24,63,0.15)]

          sm:max-w-[370px]
          sm:px-5
          sm:py-4
        "
      >
        {/* SUCCESS ICON */}

        <div
          className="
            flex
            h-10
            w-10
            shrink-0
            items-center
            justify-center

            rounded-xl

            bg-emerald-500/10
            text-emerald-600

            [.q-dashboard[data-theme=dark]_&]:text-emerald-400
          "
        >
          <CheckCircle2
            size={22}
            strokeWidth={1.9}
          />
        </div>

        {/* MESSAGE */}

        <div className="min-w-0 flex-1">
          <p
            data-qd-title=""
            className="
              text-[12px]
              font-semibold
              tracking-[-0.015em]
              text-[var(--qd-text-primary)]

              sm:text-[13px]
            "
          >
            Success
          </p>

          <p
            className="
              mt-0.5
              text-[12px]
              leading-[1.5]
              text-[var(--qd-text-secondary)]

              sm:text-[13px]
            "
          >
            {deleteSuccess}
          </p>
        </div>

        {/* CLOSE BUTTON */}

        <button
          data-qd-action="icon"
          type="button"
          aria-label="Close notification"
          onClick={() => setDeleteSuccess("")}
          className="
            flex
            h-8
            w-8
            shrink-0
            items-center
            justify-center

            rounded-lg

            text-[var(--qd-text-muted)]

            transition-colors
            duration-200

            hover:bg-[var(--qd-background-soft)]
            hover:text-[var(--qd-text-primary)]
          "
        >
          <X size={17} strokeWidth={1.8} />
        </button>

        {/* AUTO DISMISS PROGRESS BAR */}

        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{
            duration: 3.5,
            ease: "linear",
          }}
          className="
            absolute
            bottom-0
            left-0

            h-[3px]
            w-full

            origin-left

            bg-emerald-500
          "
        />
      </motion.div>
    </div>
  )}
</AnimatePresence>
{/* DELETE ERROR NOTIFICATION */}
{/* DELETE ERROR NOTIFICATION */}

{/* ==========================================
    DELETE ERROR NOTIFICATION
========================================== */}

<AnimatePresence>
  {deleteError && (
    <motion.div
      key="invoice-delete-error"
      role="alert"
      aria-atomic="true"
      initial={{
        opacity: 0,
        y: -16,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      exit={{
        opacity: 0,
        y: -16,
      }}
      transition={{
        duration: 0.3,
        ease: "easeOut",
      }}
      className="
        pointer-events-none
        fixed inset-x-0 top-3
        z-[100000]
        flex justify-center px-3
        sm:top-5 sm:justify-end sm:px-6
      "
    >
      <div
        data-qd-notice="error"
        className="
          qorliq-notice-enter
          pointer-events-auto
          flex w-full max-w-[410px]
          items-start gap-3
          rounded-2xl border
          px-4 py-3.5
          shadow-[0_20px_55px_rgba(15,23,42,0.18)]
          transition-all duration-300 ease-out
          motion-reduce:transition-none
          border-red-200 bg-red-50 text-red-900
        "
      >
        {/* NOTIFICATION ICON */}

        <XCircle
          size={21}
          className="mt-0.5 shrink-0 text-red-600"
        />

        {/* NOTIFICATION CONTENT */}

        <div className="min-w-0 flex-1">
          <p
            data-qd-title=""
          >
            Something went wrong
          </p>

          <p
            className="mt-0.5 text-[13px] leading-relaxed"
          >
            {deleteError}
          </p>
        </div>

        {/* DISMISS BUTTON */}

        <button
          data-qd-action="icon"
          type="button"
          aria-label="Dismiss notification"
          onClick={() => setDeleteError("")}
          className="
            flex h-7 w-7 shrink-0
            cursor-pointer items-center justify-center
            rounded-lg
            transition-colors
            hover:bg-black/5
            focus-visible:outline-2
            focus-visible:outline-current
          "
        >
          <X
            size={16}
          />
        </button>
      </div>
    </motion.div>
  )}
</AnimatePresence>

{/* ==========================================
    DELETE INVOICE CONFIRMATION
========================================== */}

<AnimatePresence>
  {deleteInvoice && (
    <Modal
      key="delete-invoice"
  title={
  <span className="block font-semibold leading-tight tracking-[-0.02em]">
    Remove invoice?
  </span>
}
      description="This invoice will be removed from your billing history."
      icon={Trash2}
      danger
      busy={Boolean(deletingId)}
      onClose={() => {
        if (deleteLock.current) return;

        setDeleteInvoice(null);
        setDeleteError("");
      }}
    >
      <div className="p-5 sm:p-6">
        {/* INVOICE INFORMATION */}

        <div
          className="
            rounded-2xl

            border
            border-[var(--qd-border)]

            bg-[var(--qd-background-soft)]

            p-4
          "
        >
          {/* PACKAGE NAME */}

          <div
            className="
              flex
              items-center
              justify-between
              gap-4
            "
          >
            <span
              className="
                shrink-0
                text-[12px]
                text-[var(--qd-text-secondary)]
              "
            >
              Package
            </span>

            <span
              className="
                min-w-0
                break-words
                text-right

                text-[13px]
                font-semibold

                text-[var(--qd-text-primary)]
              "
            >
              {deleteInvoice.item}
            </span>
          </div>

          {/* INVOICE NUMBER */}

          <div
            className="
              mt-4
              flex
              items-center
              justify-between
              gap-4
            "
          >
            <span
              className="
                shrink-0
                text-[12px]
                text-[var(--qd-text-secondary)]
              "
            >
              Invoice number
            </span>

            <span
              className="
                min-w-0
                break-all
                text-right

                text-[12px]
                font-medium

                text-[var(--qd-text-primary)]
              "
            >
              {deleteInvoice.number}
            </span>
          </div>

          {/* PAYMENT DATE */}

          <div
            className="
              mt-4
              flex
              items-center
              justify-between
              gap-4
            "
          >
            <span
              className="
                text-[12px]
                text-[var(--qd-text-secondary)]
              "
            >
              Payment date
            </span>

            <span
              className="
                text-[12px]
                font-medium
                text-[var(--qd-text-primary)]
              "
            >
              {formatDate(
                deleteInvoice.paid * 1000
              )}
            </span>
          </div>

          {/* AMOUNT */}

          <div
            className="
              mt-4
              flex
              items-center
              justify-between

              border-t
              border-[var(--qd-border)]

              pt-4
            "
          >
            <span
              className="
                text-[13px]
                font-medium
                text-[var(--qd-text-secondary)]
              "
            >
              Amount paid
            </span>

            <span
              className="
                text-[16px]
                font-semibold
                tabular-nums

                text-[var(--qd-text-primary)]
              "
            >
              {deleteInvoice.amount}
            </span>
          </div>
        </div>

        {/* WARNING MESSAGE */}

        <div
          className="
            mt-4

            flex
            items-start
            gap-3

            rounded-xl

            border
            border-red-500/15

            bg-red-500/[0.06]

            p-4
          "
        >
          <AlertTriangle
            size={18}
            className="
              mt-0.5
              shrink-0
              text-red-500
            "
          />

          <p
            className="
              text-[12px]
              leading-[1.7]

              text-[var(--qd-text-secondary)]
            "
          >
            You will no longer be able to view
            or download this invoice from your
            dashboard. Your payment, subscription
            and download access will remain
            unchanged.
          </p>
        </div>

        {/* ERROR MESSAGE */}

        {deleteError && (
          <div
            role="alert"
            className="
              mt-4

              rounded-xl
              bg-red-500/10

              px-4
              py-3

              text-[12px]
              font-medium
              text-red-500
            "
          >
            {deleteError}
          </div>
        )}

        {/* ACTION BUTTONS */}

        <div
          className="
            mt-6
            grid
            grid-cols-2
            gap-3
          "
        >
          {/* CANCEL */}

          <button
            data-qd-action="secondary"
            type="button"
            disabled={Boolean(deletingId)}
            onClick={() => {
              setDeleteInvoice(null);
              setDeleteError("");
            }}
            className={secondary}
          >
            Cancel
          </button>

          {/* CONFIRM DELETE */}

          <button
            data-qd-action="danger"
            type="button"
            onClick={handleDeleteInvoice}
            disabled={
              Boolean(deletingId) || loading
            }
            className="
              inline-flex
              min-h-[46px]
              w-full
              items-center
              justify-center
              gap-2

              rounded-xl

              bg-red-600
              px-3

              text-[13px]
              font-semibold

              transition-all
              duration-200

              hover:bg-red-700

              active:scale-[0.98]

              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            {deletingId ? (
              <>
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />

                Removing...
              </>
            ) : (
              <>
                <Trash2
                  size={17}
                  strokeWidth={1.8}
                />

                Remove
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  )}
</AnimatePresence>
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
  const reactivating = Boolean(billing?.cancelAtPeriodEnd);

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

  // Refresh an open billing page at the paid-period boundary.
  useEffect(() => {
    if (!billing?.endDate || billing.status === "expired") return;
    const end = Date.parse(billing.endDate);
    if (!Number.isFinite(end)) return;
    let timer;
    function refreshAtExpiry() {
      const remaining = end - Date.now();
      if (remaining <= 0) {
        setShowCancelModal(false);
        void loadBilling();
        return;
      }
      timer = setTimeout(refreshAtExpiry, Math.min(remaining, 2147483647));
    }
    timer = setTimeout(refreshAtExpiry, Math.max(0, Math.min(end - Date.now(), 2147483647)));
    return () => clearTimeout(timer);
  }, [billing?.endDate, billing?.status, loadBilling]);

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

  async function handleRenewalChange() {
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

          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: reactivating ? "reactivate" : "cancel",
            subscriptionId: billing.subscriptionId,
            version: billing.version,
          }),
        }
      );

      const data =
        await readResponse(
          response,
          "Unable to update automatic renewal."
        );

      // Keep the paid plan active until expiry.

      setBilling((previous) => {
        if (!previous) return previous;

        return {
          ...previous,

          cancelAtPeriodEnd: data.cancelAtPeriodEnd,
          cancellationDate: data.cancellationDate,
          endDate: data.accessEndsAt,
          version: data.renewalVersion,
        };
      });

      setShowCancelModal(false);

      setSuccessPopup({
        title: reactivating ? "Automatic renewal reactivated" : "Cancellation scheduled!",
        description: reactivating
          ? "Your subscription will renew on " + formatDate(data.accessEndsAt) + "."
          : "Automatic renewal is disabled. You can continue downloading CVs until your subscription expires, subject to your remaining download quota.",
      });
    } catch (error) {
      showError(
        error.message ||
          "Unable to update automatic renewal."
      );
    } finally {
      mutationRef.current = false;

      setCancellingSubscription(false);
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
                  text-[13px]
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
                style={headingSize.hero}
                className="mt-5 max-w-[650px] font-semibold tracking-[-0.035em]"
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
                  text-[14px]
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
            <h2 style={headingSize.section} className="font-semibold">
              Your billing workspace
            </h2>

            <p className="mt-1 text-sm text-[var(--qd-text-secondary)]">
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
              text-sm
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
            <p className="text-base text-[var(--qd-text-secondary)]">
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
                  <p className="text-[13px] font-semibold uppercase tracking-[.14em] text-[var(--qd-text-muted)]">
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
                          text-[13px]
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

                  <p className="mt-3 text-sm text-[var(--qd-text-muted)]">
                    {billing.cancelAtPeriodEnd
                      ? `Cancellation scheduled for ${formatDate(
                          billing.cancellationDate ||
                          billing.endDate
                        )}`
                      : billing.canManageRenewal ? `Auto-renews on ${formatDate(billing.endDate)}`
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
                      <p className="text-sm text-[var(--qd-text-secondary)]">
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
                  <h2 style={headingSize.panel} className="font-semibold">
                    Billing details
                  </h2>

                  <p className="mt-1 text-sm text-[var(--qd-text-secondary)]">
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
                      <dt className="text-sm text-[var(--qd-text-muted)]">
                        {label}
                      </dt>

                      <dd className="mt-2 break-words text-base font-medium">
                        {display(value)}
                      </dd>
                    </div>
                  )
                )}
              </dl>
            </section>

           {/* INVOICE HISTORY */}

<InvoiceHistory />

            {/* MANAGE SUBSCRIPTION */}

            <section
              className={`${panel} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}
            >
              <div className="min-w-0">
                <h2 style={headingSize.panel} className="font-semibold">
                  Manage your subscription
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--qd-text-secondary)]">
                  {billing.isOneTime
                    ? "Your one-time plan does not renew automatically."
                    : billing.isFree
                      ? "You do not currently have an active paid subscription."
                      : billing.cancelAtPeriodEnd
                        ? `Auto-renewal is disabled. Your CV downloads remain available until ${formatDate(
                            billing.endDate
                          )}, subject to your remaining quota.`
                        : billing.canManageRenewal
                          ? "Cancel automatic renewal without losing access to your current paid period."
                          : "There is no active subscription available to cancel."}
                </p>
              </div>

            <button
  type="button"
  disabled={
    !billing.canManageRenewal ||
    busy ||
    loading ||
    !online
  }
  onClick={() => setShowCancelModal(true)}
  className={`
    inline-flex
    min-h-11
    items-center
    justify-center
    gap-2
    rounded-[10px]
    border
    px-4
    text-[13px]
    font-semibold
    transition-colors
    duration-200
    disabled:opacity-40
    disabled:cursor-not-allowed

    !text-white
    dark:!text-black

    ${
      reactivating
        ? `
          border-transparent
          bg-[#07183f]
          hover:bg-[#102b61]
          dark:bg-accent
          dark:hover:bg-accent/90
        `
        : `
          border-transparent
          bg-red-600
          hover:bg-red-700
          dark:bg-red-400
          dark:hover:bg-red-300
        `
    }
  `}
>
  {reactivating ? (
    <RefreshCw size={16} />
  ) : (
    <AlertTriangle size={16} />
  )}

  {reactivating
    ? "Reactivate subscription"
    : "Cancel subscription"}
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
                  data-qd-action="secondary"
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
                  data-qd-action="primary"
                  type="submit"
                  disabled={
                    savingBilling || !online
                  }
                  className={primary}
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
            title={reactivating ? "Reactivate automatic renewal?" : "Cancel automatic renewal?"}
            description={reactivating ? "Resume automatic billing for your current plan." : "Your existing paid access will remain available until expiry."}
            icon={reactivating ? RefreshCw : AlertTriangle}
            danger={!reactivating}
            busy={cancellingSubscription}
            onClose={() =>
              setShowCancelModal(false)
            }
          >
            <div className="p-5 sm:p-6">
              {reactivating ? (
                <p className="text-sm leading-6">
                  Your plan will renew automatically on {formatDate(billing.endDate)}.
                  You will not be charged today.
                </p>
              ) : (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                <h3 data-qd-title="" className="text-sm font-semibold text-red-500">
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
              )}
              <p className="mt-4 text-xs leading-6 text-[var(--qd-text-secondary)]">
                Your existing CVs, billing
                details and invoice history
                will remain in your account.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[var(--qd-border)] p-5 sm:flex-row sm:justify-end">
              <button
                data-qd-action="secondary"
                type="button"
                disabled={
                  cancellingSubscription
                }
                onClick={() =>
                  setShowCancelModal(false)
                }
                className={secondary}
              >
                {reactivating ? "Go back" : "Keep subscription"}
              </button>

              <button
                data-qd-action={reactivating ? "primary" : "danger"}
                type="button"
                disabled={cancellingSubscription || !online}
                onClick={handleRenewalChange}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed"
              >
                {cancellingSubscription ? (
                  <Spinner />
                ) : reactivating ? (
                  <RefreshCw size={16} />
                ) : (
                  <AlertTriangle size={16} />
                )}

                {cancellingSubscription
                  ? "Scheduling..."
                  : reactivating
                    ? "Confirm reactivation"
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
                data-qd-action="primary"
                type="button"
                onClick={() =>
                  setSuccessPopup(null)
                }
                className={`${primary} mt-6 w-full`}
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
