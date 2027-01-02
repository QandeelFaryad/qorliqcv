"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { createPortal } from "react-dom";

import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Eye,
  FileText,
  FolderOpen,
  LayoutTemplate,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

/* ============================================================
   CONFIGURATION
============================================================ */

const cvWorkspace = {
  singular: "CV",
  plural: "CVs",
  api: "/api/cv",
  createHref: "/cv-builder",
  previewHref: id => "/cv-builder/preview/" + encodeURIComponent(id),
  editHref: getEditHref,
  records: data => data.cvs,
  deleteOptions: id => ({
    url: "/api/cv",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cvId: id }),
  }),
};

const EASE = [0.22, 1, 0.36, 1];

/* ============================================================
   THEME: INHERIT FROM THE CUSTOMER DASHBOARD

   Match Dashboard Home exactly. All UI colors come from the
   existing --qd-* design tokens on .q-dashboard.
   Do not define a second light/dark palette or observer.
============================================================ */

/* ============================================================
   REUSABLE UI STYLES
============================================================ */

/* Same heading sizes as the dashboard home page. */
const headingSize = {
  hero: { fontSize: "clamp(2.0625rem, 1.6rem + 2vw, 2.875rem)", lineHeight: 1.2 },
  section: { fontSize: "clamp(1.3125rem, 1.15rem + 0.7vw, 1.625rem)", lineHeight: 1.3 },
  item: { fontSize: "1rem", lineHeight: 1.4 },
};

const UI = {
  primaryButton: `
    inline-flex
    min-h-[44px]
    items-center
    justify-center
    gap-2
    rounded-[10px]
    bg-[var(--qd-primary)]
    px-4
    text-[13px]
    font-semibold
    tracking-[-0.01em]
    text-[var(--qd-background)]
    transition-[background-color,transform,box-shadow]
    duration-200
    hover:bg-[var(--qd-primary-hover)]
    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-[var(--qd-accent)]
    disabled:cursor-not-allowed
    disabled:opacity-50
  `,

  secondaryButton: `
    inline-flex
    min-h-[40px]
    items-center
    justify-center
    gap-2
    rounded-[9px]
    border
    border-[var(--qd-border-strong)]
    bg-[var(--qd-surface)]
    px-3
    text-[12px]
    font-semibold
    text-[var(--qd-text-primary)]
    transition-colors
    duration-200
    hover:bg-[var(--qd-background-soft)]
    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-[var(--qd-accent)]
    disabled:opacity-50
  `,

  iconButton: `
    inline-flex
    h-10
    w-10
    shrink-0
    items-center
    justify-center
    rounded-[9px]
    border
    border-[var(--qd-border)]
    bg-[var(--qd-surface)]
    text-[var(--qd-text-secondary)]
    transition-colors
    duration-200
    hover:border-[var(--qd-border-strong)]
    hover:bg-[var(--qd-background-soft)]
    hover:text-[var(--qd-text-primary)]
    focus-visible:outline-2
    focus-visible:outline-[var(--qd-accent)]
    disabled:opacity-50
  `,
};

/* ============================================================
   HELPERS — ORIGINAL LOGIC
============================================================ */

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function firstText(...values) {
  return (
    values.find(
      (value) =>
        typeof value === "string" &&
        value.trim()
    ) || ""
  );
}

function normalizeCV(cv) {
  if (
    !cv ||
    typeof cv !== "object" ||
    !(cv._id || cv.id)
  ) {
    throw new Error("Invalid CV record");
  }

  return {
    ...cv,

    id: String(cv._id || cv.id),

    title:
      firstText(
        cv.title,
        cv.jobTitle,
        cv.personalInfo?.jobTitle
      ) || "Untitled CV",

    template:
      firstText(
        cv.templateName,
        cv.template?.name,
        typeof cv.template === "string"
          ? cv.template
          : ""
      ) || "Not selected",

    status: (
      firstText(cv.status) || "draft"
    ).toLowerCase(),

    completion:
      typeof cv.completion === "number" &&
      Number.isFinite(cv.completion)
        ? Math.min(
            100,
            Math.max(0, cv.completion)
          )
        : null,

    downloads:
      typeof cv.downloads === "number"
        ? cv.downloads
        : "—",

    createdAt: formatDate(cv.createdAt),

    updatedAt: formatDate(cv.updatedAt),
  };
}

/* ============================================================
   EDIT URL

   Preserves:
   /cv-builder/create?edit=...&template=...&color=...
============================================================ */

function getEditHref(cv) {
  const params = new URLSearchParams();

  params.set("edit", cv.id);

  const templateId = firstText(
    cv.templateId,
    cv.template?.id,
    cv.template?.templateId
  );

  const accent = firstText(
    cv.accent,
    cv.accentColor,
    cv.color
  );

  if (templateId) {
    params.set("template", templateId);
  }

  if (accent) {
    params.set("color", accent);
  }

  return `/cv-builder/create?${params.toString()}`;
}

/* ============================================================
   PAGE WITH EXISTING DOWNLOAD PROVIDER
============================================================ */

/* ============================================================
   MAIN CONTENT
============================================================ */

export default function DocumentWorkspace({ workspace = cvWorkspace, DownloadPDF }) {
  const { singular, plural, api, records: getRecords } = workspace;
  const reducedMotion = useReducedMotion();


  const [cvs, setCVs] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [deletingId, setDeletingId] =
    useState(null);

  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [notification, setNotification] =
    useState(null);

  const activeRequest = useRef(null);

  const deleteInProgress = useRef(false);

  const deletedIds = useRef(new Set());

  /* ========================================================
     NOTIFICATION
  ======================================================== */

  const showNotification = useCallback(
    (message, tone = "success") => {
      setNotification({
        id: Date.now() + Math.random(),
        message,
        tone,
      });
    },
    []
  );

  /* ========================================================
     FETCH DOCUMENTS
  ======================================================== */

  const fetchCVs = useCallback(async () => {
    activeRequest.current?.abort();

    const controller = new AbortController();

    activeRequest.current = controller;

    setLoading(true);
    setError(null);

    let timedOut = false;

    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    try {
      if (!navigator.onLine) {
        setError({
          type: "network",

          message:
            "Could not reach internet. Check your connection and reload.",
        });

        return;
      }

      let response;

      try {
        response = await fetch(api, {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
      } catch (fetchError) {
        if (controller.signal.aborted) {
          throw fetchError;
        }

        if (
          activeRequest.current !== controller
        ) {
          return;
        }

        setError({
          type: "network",

          message:
            "Could not reach internet or the server. Check your connection and reload.",
        });

        return;
      }

      if (
        activeRequest.current !== controller
      ) {
        return;
      }

      if (!response.ok) {
        setError({
          type:
            response.status === 401
              ? "auth"
              : "server",

          message:
            response.status === 401
              ? `Please log in to view your ${plural}.`
              : `Could not load your ${plural}. Please try again.`,
        });

        return;
      }

      const data = await response.json();

      if (
        activeRequest.current !== controller
      ) {
        return;
      }

      const records = getRecords(data);
      if (data.success === false || !Array.isArray(records)) {
        throw new Error(
          "Invalid " + singular + " response"
        );
      }

      const normalizedCVs = records
        .map(normalizeCV)
        .filter(
          (cv) =>
            !deletedIds.current.has(cv.id)
        );

      setCVs(normalizedCVs);
    } catch {
      if (
        activeRequest.current !== controller
      ) {
        return;
      }

      if (
        controller.signal.aborted &&
        !timedOut
      ) {
        return;
      }

      setError({
        type: "server",

        message: timedOut
          ? "The request took too long. Check your connection and try again."
          : `Could not load your ${plural}. Please try again.`,
      });
    } finally {
      clearTimeout(timeout);

      if (
        activeRequest.current === controller
      ) {
        activeRequest.current = null;

        setLoading(false);
      }
    }
  }, [api, getRecords, plural, singular]);

  /* ========================================================
     NETWORK STATUS
  ======================================================== */

  useEffect(() => {
    const handleOffline = () => {
      activeRequest.current?.abort();

      activeRequest.current = null;

      setLoading(false);

      setError({
        type: "network",

        message:
          "Could not reach internet. Check your connection and reload.",
      });
    };

    const handleOnline = () => {
      void fetchCVs();
    };

    void fetchCVs();

    window.addEventListener(
      "online",
      handleOnline
    );

    window.addEventListener(
      "offline",
      handleOffline
    );

    return () => {
      window.removeEventListener(
        "online",
        handleOnline
      );

      window.removeEventListener(
        "offline",
        handleOffline
      );

      activeRequest.current?.abort();

      activeRequest.current = null;
    };
  }, [fetchCVs]);

  /* ========================================================
     DELETE CONFIRMATION
  ======================================================== */

  const handleDeleteCV = (cv) => {
    if (deleteInProgress.current) {
      return;
    }

    setDeleteTarget(cv);
  };

  /* ========================================================
     DELETE DOCUMENT
  ======================================================== */

  const confirmDeleteCV = async () => {
    if (
      !deleteTarget ||
      deleteInProgress.current
    ) {
      return;
    }

    const cv = deleteTarget;

    deleteInProgress.current = true;

    setDeletingId(cv.id);

    try {
      const { url, ...options } = workspace.deleteOptions(cv.id);
      const response = await fetch(url, {
        method: "DELETE",
        credentials: "same-origin",
        ...options,
      });

      const data = await response
        .json()
        .catch(() => null);

      if (
        !response.ok ||
        data?.success !== true
      ) {
        throw new Error(
          data?.message || data?.error || "Unable to delete " + singular + "."
        );
      }

      // Prevent stale GET responses from
      // restoring the deleted CV.

      deletedIds.current.add(cv.id);

      activeRequest.current?.abort();

      activeRequest.current = null;

      setLoading(false);

      setCVs((previous) =>
        previous.filter(
          (item) => item.id !== cv.id
        )
      );

      setDeleteTarget(null);

      showNotification(
        `Your ${singular} has been deleted successfully.`,
        "success"
      );
    } catch (error) {
      showNotification(
        error.message ||
          "Unable to delete " + singular + ".",
        "error"
      );
    } finally {
      deleteInProgress.current = false;

      setDeletingId(null);
    }
  };

  /* ========================================================
     FILTER CVS
  ======================================================== */

  const filteredCVs = useMemo(() => {
    const search = searchTerm
      .trim()
      .toLowerCase();

    return cvs.filter((cv) => {
      const matchesSearch =
        cv.title
          .toLowerCase()
          .includes(search) ||
        cv.template
          .toLowerCase()
          .includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        cv.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [
    cvs,
    searchTerm,
    statusFilter,
  ]);

  /* ========================================================
     STATISTICS
  ======================================================== */

  const completedCount = cvs.filter(
    (cv) => cv.status === "completed"
  ).length;

  const draftCount = cvs.filter(
    (cv) => cv.status === "draft"
  ).length;

  /* ========================================================
     PAGE UI
  ======================================================== */

  return (
    <main
      className="
        w-full
        min-w-0

        pb-10

        text-[var(--qd-text-primary)]

        transition-colors
        duration-300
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
        {/* ===============================================
            PREMIUM ANIMATED HEADER
        =============================================== */}

        <MyCVsHeader
          workspace={workspace}
          totalCVs={cvs.length}
          completedCount={completedCount}
          loading={loading}
        />

        {/* ===============================================
            WORKSPACE STATISTICS
        =============================================== */}

        {!loading && !error && (
          <motion.section
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 12,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.5,
              ease: EASE,
            }}
            aria-label={singular + " workspace summary"}
            className="
              flex
              flex-wrap
              items-center

              gap-x-6
              gap-y-3

              border-b
              border-[var(--qd-border)]

              pb-6
            "
          >
            <SummaryItem
              value={cvs.length}
              label={"Total " + plural}
            />

            <span
              className="
                hidden
                h-5
                w-px
                bg-[var(--qd-border)]
                sm:block
              "
            />

            <SummaryItem
              value={completedCount}
              label="Completed"
            />

            <span
              className="
                hidden
                h-5
                w-px
                bg-[var(--qd-border)]
                sm:block
              "
            />

            <SummaryItem
              value={draftCount}
              label="Drafts"
            />
          </motion.section>
        )}

        {/* ===============================================
            CV WORKSPACE
        =============================================== */}

        <section
          aria-labelledby="cv-workspace-heading"
          className="
            @container

            relative
            min-w-0

            rounded-[18px]

            border
            border-[var(--qd-border)]

            bg-[var(--qd-surface)]

            shadow-[0_4px_22px_rgba(0,0,0,0.045)]

            transition-colors
            duration-300
          "
        >
          {/* WORKSPACE HEADER */}

          <div
            className="
              flex
              min-w-0
              flex-col
              gap-5

              border-b
              border-[var(--qd-border)]

              px-5
              py-6

              sm:px-7

              @min-[1000px]:flex-row
              @min-[1000px]:items-center
              @min-[1000px]:justify-between
            "
          >
            <div className="min-w-0">
              <h2
                id="cv-workspace-heading"
                style={headingSize.section}
                className="
                  font-semibold
                  tracking-[-0.03em]

                  text-[var(--qd-text-primary)]
                "
              >
                Your documents
              </h2>

              <p
                className="
                  mt-1.5
                  text-[14px]
                  text-[var(--qd-text-secondary)]
                "
              >
                Browse and manage your saved {plural}.
              </p>
            </div>

            {/* SEARCH AND FILTER */}

            <div
              className="
                flex
                w-full
                min-w-0
                flex-col
                gap-3

                sm:flex-row

                @min-[1000px]:w-auto
              "
            >
              {/* SEARCH */}

              <div
                className="
                  relative
                  w-full
                  min-w-0

                  @min-[1000px]:w-[290px]
                  @min-[1200px]:w-[340px]
                "
              >
                <Search
                  size={17}
                  strokeWidth={1.8}
                  className="
                    pointer-events-none

                    absolute
                    left-3.5
                    top-1/2

                    -translate-y-1/2

                    text-[var(--qd-text-muted)]
                  "
                />

                <input
                  type="search"
                  aria-label={"Search your " + plural}
                  value={searchTerm}
                  onChange={(event) =>
                    setSearchTerm(
                      event.target.value
                    )
                  }
                  placeholder={"Search " + plural + " or templates..."}
                  disabled={
                    loading ||
                    Boolean(error)
                  }
                  className="
                    h-[44px]
                    w-full
                    min-w-0

                    rounded-[10px]

                    border
                    border-[var(--qd-border-strong)]

                    bg-[var(--qd-surface)]

                    pl-10
                    pr-4

                    text-[13px]
                    text-[var(--qd-text-primary)]

                    outline-none

                    transition-colors
                    duration-200

                    placeholder:text-[var(--qd-text-muted)]

                    focus:border-[var(--qd-accent)]
                    focus:ring-2
                    focus:ring-[var(--qd-accent)]/10

                    disabled:opacity-50
                  "
                />
              </div>

              {/* STATUS FILTER */}

              <div
                className="
                  relative
                  w-full
                  sm:w-auto
                "
              >
                <SlidersHorizontal
                  size={16}
                  strokeWidth={1.8}
                  className="
                    pointer-events-none

                    absolute
                    left-3.5
                    top-1/2

                    -translate-y-1/2

                    text-[var(--qd-text-muted)]
                  "
                />

                <select
                  aria-label={"Filter " + plural + " by status"}
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value
                    )
                  }
                  disabled={
                    loading ||
                    Boolean(error)
                  }
                  className="
                    h-[44px]
                    w-full

                    appearance-none

                    rounded-[10px]

                    border
                    border-[var(--qd-border-strong)]

                    bg-[var(--qd-surface)]

                    pl-10
                    pr-10

                    text-[13px]
                    font-medium
                    text-[var(--qd-text-primary)]

                    outline-none

                    transition-colors
                    duration-200

                    focus:border-[var(--qd-accent)]
                    focus:ring-2
                    focus:ring-[var(--qd-accent)]/10

                    disabled:opacity-50

                    sm:min-w-[170px]
                  "
                >
                  <option value="all">
                    All {plural}
                  </option>

                  <option value="completed">
                    Completed
                  </option>

                  <option value="draft">
                    Draft
                  </option>

                  <option value="incomplete">
                    Incomplete
                  </option>
                </select>

                <ChevronDown
                  size={16}
                  className="
                    pointer-events-none

                    absolute
                    right-3.5
                    top-1/2

                    -translate-y-1/2

                    text-[var(--qd-text-muted)]
                  "
                />
              </div>
            </div>
          </div>

          {/* DOCUMENT CONTENT */}

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <CVSkeleton plural={plural} />
              </motion.div>
            ) : error ? (
              <motion.div
                key="error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <CVError
                  plural={plural}
                  error={error}
                  onRetry={fetchCVs}
                />
              </motion.div>
            ) : filteredCVs.length > 0 ? (
              <motion.div
                key="cv-list"
                initial={
                  reducedMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 8,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                }}
                transition={{
                  duration: reducedMotion
                    ? 0
                    : 0.35,
                  ease: EASE,
                }}
                className="min-w-0"
              >
                {/* CV ROWS */}

                <div
                  className="
                    min-w-0
                    divide-y
                    divide-[var(--qd-border)]
                  "
                >
                  <AnimatePresence initial={false}>
                    {filteredCVs.map(
                      (cv, index) => (
                        <CVRow
                          workspace={workspace}
                          DownloadPDF={DownloadPDF}
                          key={cv.id}
                          cv={cv}
                          index={index}
                          onDelete={handleDeleteCV}
                          deleting={
                            deletingId === cv.id
                          }
                          deleteDisabled={
                            deletingId !== null
                          }
                        />
                      )
                    )}
                  </AnimatePresence>
                </div>

                {/* FOOTER */}

                <div
                  className="
                    flex
                    items-center
                    justify-between
                    gap-3

                    border-t
                    border-[var(--qd-border)]

                    bg-[var(--qd-background-muted)]

                    px-5
                    py-4

                    text-[11px]
                    text-[var(--qd-text-muted)]
                  "
                >
                  <span>
                    Showing {filteredCVs.length} of{" "}
                    {cvs.length} {plural}
                  </span>

                  <span className="hidden sm:inline">
                    QORLIQ {singular} Workspace
                  </span>
                </div>
              </motion.div>
            ) : (
              <EmptyState
                workspace={workspace}
                key="empty"
                searchTerm={searchTerm}
                statusFilter={statusFilter}
                onReset={() => {
                  setSearchTerm("");

                  setStatusFilter("all");
                }}
              />
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* ===============================================
          DELETE CONFIRMATION
      =============================================== */}

      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirmationModal
            singular={singular}
            key={deleteTarget.id}
            cv={deleteTarget}
            deleting={
              deletingId === deleteTarget.id
            }
            onCancel={() => {
              if (!deleteInProgress.current) {
                setDeleteTarget(null);
              }
            }}
            onConfirm={confirmDeleteCV}
          />
        )}
      </AnimatePresence>

      {/* ===============================================
          NOTIFICATIONS
      =============================================== */}

      <AnimatePresence mode="wait">
        {notification && (
          <CVNotification
            key={notification.id}
            notification={notification}
            onDismiss={() => {
              setNotification(null);
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

/* ============================================================
   PREMIUM ANIMATED HEADER
============================================================ */

function MyCVsHeader({
  workspace,
  totalCVs,
  completedCount,
  loading,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 18,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reducedMotion
          ? 0
          : 0.65,
        ease: EASE,
      }}
      className="
        relative
        isolate
        min-w-0

        overflow-hidden

        rounded-[22px]

        border
        border-[var(--qd-border)]

        bg-[var(--qd-surface)]

        shadow-[0_4px_22px_rgba(0,0,0,0.045)]

        transition-colors
        duration-300
      "
    >
      <div
        className="
          grid
          min-w-0
          grid-cols-1
          items-center

          gap-6

          px-6
          py-8

          sm:px-9
          sm:py-10

          lg:grid-cols-[minmax(0,1.15fr)_minmax(220px,0.85fr)]
          lg:gap-8
          lg:px-11
          lg:py-10
        "
      >
        {/* LEFT CONTENT */}

        <div className="relative z-10 min-w-0">
          {/* EYEBROW */}

          <motion.div
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    x: -12,
                  }
            }
            animate={{
              opacity: 1,
              x: 0,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.5,
              delay: reducedMotion
                ? 0
                : 0.1,
              ease: EASE,
            }}
            className="
              mb-5

              inline-flex
              items-center
              gap-2.5
            "
          >
            <span
              className="
                flex
                h-7
                w-7
                items-center
                justify-center

                rounded-[8px]

                bg-[var(--qd-background-soft)]
                text-[var(--qd-accent)]
              "
            >
              <FileText size={15} />
            </span>

            <span
              className="
                text-[11px]
                font-semibold
                uppercase
                tracking-[0.12em]

                text-[var(--qd-text-secondary)]
              "
            >
              Your {workspace.singular} Workspace
            </span>
          </motion.div>

          {/* HEADING */}

          <motion.h1
            style={headingSize.hero}
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 12,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.6,
              delay: reducedMotion
                ? 0
                : 0.17,
              ease: EASE,
            }}
            className="
              max-w-[600px]

              font-semibold
              tracking-[-0.035em]

              text-[var(--qd-text-primary)]
            "
          >
            Your {workspace.plural},{" "}
            <span className="text-[var(--qd-accent)]">
              beautifully organized.
            </span>
          </motion.h1>

          {/* DESCRIPTION */}

          <motion.p
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 12,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.6,
              delay: reducedMotion
                ? 0
                : 0.25,
              ease: EASE,
            }}
            className="
              mt-4
              max-w-[520px]

              text-[13px]
              leading-[1.85]

              text-[var(--qd-text-secondary)]

              sm:text-[14px]
            "
          >
            {workspace.description || "Keep your professional documents organized. Edit existing CVs, review your progress, and download your latest resume whenever you need it."}
          </motion.p>

          {/* ACTIONS */}

          <motion.div
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 12,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.55,
              delay: reducedMotion
                ? 0
                : 0.33,
            }}
            className="
              mt-7

              flex
              flex-wrap
              items-center
              gap-3
            "
          >
            {/* CREATE CV */}

            <motion.div
              whileHover={
                reducedMotion
                  ? undefined
                  : {
                      y: -2,
                    }
              }
              whileTap={
                reducedMotion
                  ? undefined
                  : {
                      scale: 0.98,
                    }
              }
            >
              <Link
                href={workspace.createHref}
                className={UI.primaryButton}
                style={{
                  color: "var(--qd-background)",
                }}
              >
                <Plus
                  size={18}
                  strokeWidth={2}
                  style={{
                    color: "inherit",
                  }}
                />

                <span
                  style={{
                    color: "inherit",
                  }}
                >
                  Create New {workspace.singular}
                </span>

                <ArrowUpRight
                  size={16}
                  strokeWidth={1.8}
                  style={{
                    color: "inherit",
                  }}
                />
              </Link>
            </motion.div>

            {/* CV COUNT */}

            <div
              className="
                inline-flex
                min-h-[44px]
                items-center
                gap-2

                rounded-[10px]

                border
                border-[var(--qd-border)]

                bg-[var(--qd-background-muted)]

                px-4

                text-[12px]
                font-medium

                text-[var(--qd-text-secondary)]
              "
            >
              <FileText size={15} />

              {loading ? (
                "Loading documents..."
              ) : (
                <>
                  <strong
                    className="
                      font-semibold
                      text-[var(--qd-text-primary)]
                    "
                  >
                    {totalCVs}
                  </strong>

                  {totalCVs === 1
                    ? "Saved " + workspace.singular
                    : "Saved " + workspace.plural}
                </>
              )}
            </div>
          </motion.div>
        </div>

        {/* RIGHT SIDE VISUAL */}

        <AnimatedDocumentVisual
          completedCount={completedCount}
        />
      </div>
    </motion.section>
  );
}

/* ============================================================
   ANIMATED HEADER DOCUMENT VISUAL
============================================================ */

function AnimatedDocumentVisual() {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="
        relative

        mx-auto

        hidden

        h-[255px]
        w-full
        max-w-[340px]

        items-center
        justify-center

        lg:flex
      "
    >
      {/* BACK DOCUMENT */}

      <motion.div
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                rotate: 0,
                y: 25,
              }
        }
        animate={{
          opacity: 1,
          rotate: -11,
          y: 0,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.75,
          delay: reducedMotion ? 0 : 0.2,
          ease: EASE,
        }}
        className="
          absolute

          left-[12%]
          top-[8%]

          h-[215px]
          w-[155px]

          rounded-[10px]

          border
          border-[var(--qd-border)]

          bg-[var(--qd-background-muted)]

          shadow-[0_4px_22px_rgba(0,0,0,0.045)]
        "
      >
        <div className="space-y-3 p-4 opacity-60">
          <div
            className="
              h-3
              w-20
              rounded
              bg-[var(--qd-border-strong)]
            "
          />

          <div
            className="
              h-2
              w-12
              rounded
              bg-[var(--qd-border)]
            "
          />

          <div className="mt-6 space-y-2">
            <div className="h-1.5 w-full rounded bg-[var(--qd-border)]" />

            <div className="h-1.5 w-4/5 rounded bg-[var(--qd-border)]" />

            <div className="h-1.5 w-3/5 rounded bg-[var(--qd-border)]" />
          </div>
        </div>
      </motion.div>

      {/* MAIN DOCUMENT */}

      <motion.div
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: 45,
                rotate: 0,
                scale: 0.94,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          rotate: 5,
          scale: 1,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.85,
          delay: reducedMotion ? 0 : 0.32,
          ease: EASE,
        }}
        className="
          absolute
          right-[12%]
          top-[3%]
        "
      >
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [0, -7, 0],
                }
          }
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="
            h-[235px]
            w-[175px]

            overflow-hidden

            rounded-[10px]

            border
            border-[var(--qd-border)]

            bg-[var(--qd-surface)]

            shadow-[0_20px_60px_rgba(0,0,0,0.14)]
          "
        >
          {/* DOCUMENT TOP */}

          <div
            className="
              h-[4px]
              bg-[var(--qd-primary)]
            "
          />

          <div className="p-4">
            {/* PROFILE */}

            <div className="flex items-center justify-between gap-2">
              <div>
                <div
                  className="
                    h-3
                    w-20
                    rounded
                    bg-[var(--qd-text-primary)]
                  "
                />

                <div
                  className="
                    mt-2
                    h-1.5
                    w-14
                    rounded
                    bg-[var(--qd-border-strong)]
                  "
                />
              </div>

              <div
                className="
                  h-8
                  w-8
                  rounded-full
                  bg-[var(--qd-background-soft)]
                "
              />
            </div>

            <div
              className="
                mt-5
                h-px
                bg-[var(--qd-border)]
              "
            />

            {/* PROFILE SECTION */}

            <div
              className="
                mt-4
                h-2
                w-20
                rounded
                bg-[var(--qd-text-primary)]
              "
            />

            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full rounded bg-[var(--qd-border)]" />

              <div className="h-1.5 w-[90%] rounded bg-[var(--qd-border)]" />

              <div className="h-1.5 w-[75%] rounded bg-[var(--qd-border)]" />
            </div>

            {/* EXPERIENCE */}

            <div
              className="
                mt-5
                h-2
                w-16
                rounded
                bg-[var(--qd-text-primary)]
              "
            />

            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full rounded bg-[var(--qd-border)]" />

              <div className="h-1.5 w-[85%] rounded bg-[var(--qd-border)]" />

              <div className="h-1.5 w-[65%] rounded bg-[var(--qd-border)]" />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* FLOATING STATUS */}

      <motion.div
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: 14,
                scale: 0.9,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.55,
          delay: reducedMotion ? 0 : 0.9,
          ease: EASE,
        }}
        className="
          absolute

          bottom-[6%]
          left-[4%]

          z-20
        "
      >
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  y: [0, -4, 0],
                }
          }
          transition={{
            duration: 4.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="
            flex
            items-center
            gap-2

            rounded-[10px]

            border
            border-[var(--qd-border)]

            bg-[var(--qd-surface)]

            px-3
            py-2.5

            shadow-[0_20px_60px_rgba(0,0,0,0.14)]
          "
        >
          <CheckCircle2
            size={17}
            className="text-emerald-500"
          />

          <span
            className="
              text-[11px]
              font-semibold
              text-[var(--qd-text-primary)]
            "
          >
            Professionally organized
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ============================================================
   SUMMARY ITEM
============================================================ */

function SummaryItem({
  value,
  label,
}) {
  return (
    <div
      className="
        inline-flex
        items-baseline
        gap-2
      "
    >
      <span
        className="
          text-[17px]
          font-semibold
          tracking-[-0.035em]
          text-[var(--qd-text-primary)]
        "
      >
        {value}
      </span>

      <span
        className="
          text-[12px]
          text-[var(--qd-text-muted)]
        "
      >
        {label}
      </span>
    </div>
  );
}

/* ============================================================
   STATUS CONFIGURATION
============================================================ */

function getStatusConfig(status) {
  const statusMap = {
    completed: {
      label: "Completed",
      icon: CheckCircle2,

      className:
        "bg-emerald-500/10 text-emerald-600",
    },

    draft: {
      label: "Draft",
      icon: Clock3,

      className:
        "bg-amber-500/10 text-amber-600",
    },

    incomplete: {
      label: "Incomplete",
      icon: AlertCircle,

      className:
        "bg-red-500/10 text-red-500",
    },
  };

  return (
    statusMap[status] ||
    statusMap.draft
  );
}

/* ============================================================
   CV STATUS
============================================================ */

function CVStatus({
  status,
}) {
  const config = getStatusConfig(status);

  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex
        min-h-[27px]
        max-w-full
        items-center
        gap-1.5

        rounded-[7px]

        px-2.5
        py-1

        text-[11px]
        font-medium

        ${config.className}
      `}
    >
      <Icon
        size={13}
        strokeWidth={1.8}
        className="shrink-0"
        aria-hidden="true"
      />

      <span className="truncate">
        {config.label}
      </span>
    </span>
  );
}

/* ============================================================
   MOBILE ACTION MENU
============================================================ */

function MobileActionMenu({
  workspace,
  DownloadPDF,
  cv,
  onDelete,
  deleting,
  deleteDisabled,
}) {
  const reducedMotion = useReducedMotion();

  const [open, setOpen] = useState(false);

  const menuRef = useRef(null);

  const triggerRef = useRef(null);

  const firstItemRef = useRef(null);

  const menuId = useId();

  const editHref = workspace.editHref(cv);
  const previewHref = workspace.previewHref(cv.id);

  /* ========================================================
     ESCAPE + OUTSIDE CLICK
  ======================================================== */

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);

        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handleOutside
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    firstItemRef.current?.focus();

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutside
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [open]);

  return (
    <div
      ref={menuRef}
      className="
        relative
        z-20
        shrink-0

      @min-[850px]:hidden
      "
    >
      {/* MENU TRIGGER */}

      <button
        ref={triggerRef}
        type="button"
        aria-label={`Actions for ${cv.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={
          open ? menuId : undefined
        }
        disabled={
          deleting ||
          deleteDisabled
        }
        onClick={() =>
          setOpen(
            (previous) => !previous
          )
        }
        className={`
          inline-flex
          h-11
          w-11
          items-center
          justify-center

          rounded-[10px]

          border
          border-[var(--qd-border)]

          bg-[var(--qd-surface)]

          text-[var(--qd-text-secondary)]

          transition-colors
          duration-200

          hover:bg-[var(--qd-background-soft)]
          hover:text-[var(--qd-text-primary)]

          focus-visible:outline-2
          focus-visible:outline-[var(--qd-accent)]

          disabled:opacity-50

          ${
            open
              ? "border-[var(--qd-border-strong)] bg-[var(--qd-background-muted)]"
              : ""
          }
        `}
      >
        <MoreVertical
          size={20}
          strokeWidth={1.8}
        />
      </button>

      {/* DROPDOWN */}

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={`Actions for ${cv.title}`}
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: -7,
                    scale: 0.97,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: -5,
              scale: 0.98,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.18,
              ease: EASE,
            }}
            onKeyDown={(event) => {
              if (
                event.key !== "ArrowDown" &&
                event.key !== "ArrowUp"
              ) {
                return;
              }

              event.preventDefault();

              const items = [
                ...event.currentTarget.querySelectorAll(
                  '[role="menuitem"]:not([disabled])'
                ),
              ];

              if (!items.length) return;

              const currentIndex =
                items.indexOf(
                  document.activeElement
                );

              const direction =
                event.key === "ArrowDown"
                  ? 1
                  : -1;

              const nextIndex =
                (currentIndex +
                  direction +
                  items.length) %
                items.length;

              items[nextIndex]?.focus();
            }}
            className="
              absolute
              right-0
              top-[calc(100%+8px)]

              z-50

              w-[210px]
              max-w-[calc(100vw-32px)]

              rounded-[13px]

              border
              border-[var(--qd-border)]

              bg-[var(--qd-surface)]

              p-1.5

              shadow-[0_20px_60px_rgba(0,0,0,0.14)]
            "
          >
            {/* EDIT */}

            <Link
              data-qd-action="item"
              ref={firstItemRef}
              href={editHref}
              role="menuitem"
              onClick={() =>
                setOpen(false)
              }
              className="
                flex
                min-h-[44px]
                w-full
                items-center
                gap-3

                rounded-[9px]

                px-3

                text-[13px]
                font-medium
                text-[var(--qd-text-primary)]

                transition-colors

                hover:bg-[var(--qd-background-soft)]

                focus-visible:outline-2
                focus-visible:outline-[var(--qd-accent)]
              "
            >
              <Pencil size={17} />

              Edit {workspace.singular}
            </Link>

            {/* SECONDARY ACTION */}

            {DownloadPDF && (
              <DownloadPDF
                data-qd-action="item"
                cvId={cv.id}
                role="menuitem"
                title="Download PDF"
                aria-label={`Download ${cv.title} as PDF`}
                className="
                  flex
                  min-h-[44px]
                  w-full
                  items-center
                  gap-3

                  rounded-[9px]

                  px-3

                  text-left
                  text-[13px]
                  font-medium
                  text-[var(--qd-text-primary)]

                  transition-colors

                  hover:bg-[var(--qd-background-soft)]

                  focus-visible:outline-2
                  focus-visible:outline-[var(--qd-accent)]

                  disabled:opacity-50
                "
              >
                <Download size={17} />

                Download PDF
              </DownloadPDF>
            )}

            {workspace !== cvWorkspace && (
              <Link
                data-qd-action="item"
                href={previewHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-[9px] px-3 text-[13px] font-medium text-[var(--qd-text-primary)] hover:bg-[var(--qd-background-soft)]"
              >
                <Eye size={17} />
                Preview {workspace.singular}
              </Link>
            )}

            {/* DIVIDER */}

            <div
              className="
                my-1.5
                h-px
                bg-[var(--qd-border)]
              "
            />

            {/* DELETE */}

            <button
              data-qd-action="remove"
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);

                onDelete(cv);
              }}
              disabled={
                deleting ||
                deleteDisabled
              }
              className="
                flex
                min-h-[44px]
                w-full
                items-center
                gap-3

                rounded-[9px]

                px-3

                text-left
                text-[13px]
                font-medium

                text-red-500

                transition-colors

                hover:bg-red-500/10

                focus-visible:outline-2
                focus-visible:outline-red-500

                disabled:opacity-50
              "
            >
              <Trash2 size={17} />

              Delete {workspace.singular}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   CV ROW — RESPONSIVE, NO OVERLAPPING

   Uses container queries instead of viewport breakpoints.
   This prevents overlap when the dashboard sidebar expands.
============================================================ */

function CVRow({
  workspace,
  DownloadPDF,
  cv,
  index,
  onDelete,
  deleting,
  deleteDisabled,
}) {
  const reducedMotion = useReducedMotion();

  const editHref = workspace.editHref(cv);
  const previewHref = workspace.previewHref(cv.id);

  return (
    <motion.article
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 10 }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      exit={{
        opacity: 0,
        y: -8,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.35,
        delay: reducedMotion
          ? 0
          : Math.min(index * 0.04, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="
        group
        relative
        w-full
        min-w-0
        bg-[var(--qd-surface)]
        transition-colors
        duration-200
        hover:bg-[var(--qd-background-soft)]
        focus-within:z-30
      "
    >
      <div
        className="
          flex
          w-full
          min-w-0
          items-start
          gap-3
          px-4
          py-5

          sm:px-5

          @min-[850px]:items-center
          @min-[850px]:gap-5
        "
      >
        {/* DOCUMENT ICON */}

        <div
          className="
            flex
            h-11
            w-11
            shrink-0
            items-center
            justify-center
            rounded-[10px]
            border
            border-[var(--qd-border)]
            bg-[var(--qd-background-muted)]
            text-[var(--qd-text-primary)]
          "
        >
          <FileText
            size={20}
            strokeWidth={1.7}
          />
        </div>

        {/* DOCUMENT INFORMATION */}

        <div
          className="
            flex
            min-w-0
            flex-1
            flex-col
            gap-2
          "
        >
          {/* TITLE */}

          <h2
            style={headingSize.item}
            title={cv.title}
            className="
              block
              w-full
              min-w-0
              truncate
              text-[16px]
              font-semibold
              tracking-[-0.02em]
              text-[var(--qd-text-primary)]
            "
          >
            {cv.title}
          </h2>

          {/* METADATA */}

          <div
            className="
              flex
              min-w-0
              flex-wrap
              items-center
              gap-x-4
              gap-y-2
            "
          >
            {/* TEMPLATE */}

            <span
              className="
                inline-flex
                min-w-0
                max-w-full
                items-center
                gap-1.5
                text-[13px]
                text-[var(--qd-text-secondary)]
              "
            >
              <LayoutTemplate
                size={13}
                className="shrink-0"
              />

              <span className="min-w-0 truncate">
                {cv.template}
              </span>
            </span>

            {/* DATE */}

            <span
              className="
                inline-flex
                shrink-0
                items-center
                gap-1.5
                text-[13px]
                text-[var(--qd-text-muted)]
              "
            >
              <CalendarDays
                size={13}
                className="shrink-0"
              />

              {cv.updatedAt}
            </span>
          </div>

          {/* STATUS + COMPLETION */}

          <div
            className="
              flex
              min-w-0
              flex-wrap
              items-center
              gap-3
            "
          >
            <CVStatus status={cv.status} />

            {cv.completion !== null && (
              <div
                className="
                  flex
                  min-w-0
                  max-w-[160px]
                  flex-1
                  items-center
                  gap-2
                "
              >
                <div
                  role="progressbar"
                  aria-label={`${cv.title} completion`}
                  aria-valuenow={cv.completion}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="
                    h-1
                    min-w-0
                    flex-1
                    overflow-hidden
                    rounded-full
                    bg-[var(--qd-border)]
                  "
                >
                  <motion.div
                    initial={
                      reducedMotion
                        ? false
                        : { width: 0 }
                    }
                    animate={{
                      width: `${cv.completion}%`,
                    }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.6,
                    }}
                    className="
                      h-full
                      rounded-full
                      bg-[var(--qd-accent)]
                    "
                  />
                </div>

                <span
                  className="
                    shrink-0
                    text-[10px]
                    font-medium
                    text-[var(--qd-text-secondary)]
                  "
                >
                  {cv.completion}%
                </span>
              </div>
            )}
          </div>
        </div>

        {/* DESKTOP ACTIONS */}

        <div
          className="
            hidden
            shrink-0
            items-center
            justify-end
            gap-2
            @min-[850px]:flex
          "
        >
          {/* PREVIEW */}

          <Link
            href={previewHref}
            title={"Preview " + workspace.singular}
            aria-label={`Preview ${cv.title}`}
            className={UI.iconButton}
          >
            <Eye size={17} />
          </Link>

          {/* EDIT */}

          <Link
            href={editHref}
            aria-label={`Edit ${cv.title}`}
            className={UI.secondaryButton}
          >
            <Pencil size={15} />

            Edit
          </Link>

          {/* DOWNLOAD */}

          {DownloadPDF && (
            <DownloadPDF
              cvId={cv.id}
              title="Download PDF"
              aria-label={`Download ${cv.title} as PDF`}
              className="
                inline-flex
                min-h-10
                items-center
                justify-center
                gap-2
                rounded-[9px]
                bg-[var(--qd-primary)]
                px-3
                text-[12px]
                font-semibold
                text-[var(--qd-background)]
                transition-colors
                hover:bg-[var(--qd-primary-hover)]
                disabled:opacity-50
              "
            >
              <Download size={15} />

              PDF
            </DownloadPDF>
          )}

          {/* DELETE */}

          <button
            type="button"
            title={"Delete " + workspace.singular}
            aria-label={`Delete ${cv.title}`}
            onClick={() => onDelete(cv)}
            disabled={deleting || deleteDisabled}
            className="
              flex
              h-10
              w-10
              shrink-0
              items-center
              justify-center
              rounded-[9px]
              text-[var(--qd-text-muted)]
              transition-colors
              hover:bg-red-500/10
              hover:text-red-500
              disabled:opacity-50
            "
          >
            {deleting ? (
              <Loader2
                size={17}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={17} />
            )}
          </button>
        </div>

        {/* MOBILE ACTIONS */}

        <div
          className="
            relative
            z-10
            shrink-0
            @min-[850px]:hidden
          "
        >
          <MobileActionMenu
            workspace={workspace}
            DownloadPDF={DownloadPDF}
            cv={cv}
            onDelete={onDelete}
            deleting={deleting}
            deleteDisabled={deleteDisabled}
          />
        </div>
      </div>
    </motion.article>
  );
}
/* ============================================================
   DELETE CONFIRMATION MODAL

   Desktop: Centered dialog
   Mobile: Bottom sheet
   Both modes: Solid dashboard surface inherited from --qd-surface

   Portal inherits --qd-* variables from .q-dashboard.
============================================================ */

function DeleteConfirmationModal({
  singular,
  cv,
  deleting,
  onCancel,
  onConfirm,
}) {
  const reducedMotion = useReducedMotion();

  const dialogRef = useRef(null);

  const cancelRef = useRef(null);

  const previousFocusRef = useRef(null);

  const titleId = useId();

  const descriptionId = useId();

  /* ========================================================
     FOCUS + SCROLL LOCK
  ======================================================== */

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    cancelRef.current?.focus();

    return () => {
      document.body.style.overflow =
        previousOverflow;

      previousFocusRef.current?.focus?.();
    };
  }, []);

  /* ========================================================
     KEYBOARD HANDLING
  ======================================================== */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.key === "Escape" &&
        !deleting
      ) {
        event.preventDefault();

        onCancel();

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = [
        ...(dialogRef.current?.querySelectorAll(
          'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
        ) || []),
      ];

      if (!focusable.length) {
        event.preventDefault();

        dialogRef.current?.focus();

        return;
      }

      const first = focusable[0];

      const last =
        focusable[focusable.length - 1];

      const active =
        document.activeElement;

      if (
        event.shiftKey &&
        (active === first ||
          !dialogRef.current?.contains(active))
      ) {
        event.preventDefault();

        last.focus();
      } else if (
        !event.shiftKey &&
        (active === last ||
          !dialogRef.current?.contains(active))
      ) {
        event.preventDefault();

        first.focus();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    deleting,
    onCancel,
  ]);

  /* ========================================================
     MODAL
  ======================================================== */

  const modal = (
    <motion.div
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
      }}
      transition={{
        duration: reducedMotion
          ? 0
          : 0.24,
      }}
      onMouseDown={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !deleting
        ) {
          onCancel();
        }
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
        text-[var(--qd-text-primary)]

        sm:items-center
        sm:p-5
      "
    >
      <motion.div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: 55,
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
          y: 45,
          scale: 0.98,
        }}
        transition={{
          duration: reducedMotion
            ? 0
            : 0.35,
          ease: EASE,
        }}
        className="
          relative

          w-full
          max-w-[460px]
          max-h-[90dvh]

          overflow-y-auto

          rounded-t-[24px]

          border
          border-[var(--qd-border)]

          bg-[var(--qd-surface)]

          px-6

          pb-[max(28px,env(safe-area-inset-bottom))]
          pt-8

          shadow-[0_20px_60px_rgba(0,0,0,0.14)]

          outline-none

          sm:rounded-[20px]
          sm:p-8
        "
      >
        {/* MOBILE SHEET INDICATOR */}

        <div
          aria-hidden="true"
          className="
            absolute
            left-1/2
            top-3

            h-1
            w-10

            -translate-x-1/2

            rounded-full

            bg-[var(--qd-border-strong)]

            sm:hidden
          "
        />

        {/* TOP */}

        <div
          className="
            flex
            items-start
            justify-between
            gap-4
          "
        >
          <div
            className="
              flex
              h-12
              w-12

              items-center
              justify-center

              rounded-[13px]

              border
              border-red-500/20

              bg-red-500/10
              text-red-500
            "
          >
            <AlertTriangle
              size={23}
              strokeWidth={1.8}
            />
          </div>

          <button
            data-qd-action="icon"
            type="button"
            onClick={onCancel}
            disabled={deleting}
            aria-label="Close confirmation"
            className="
              flex
              h-10
              w-10
              shrink-0

              items-center
              justify-center

              rounded-[9px]

              text-[var(--qd-text-muted)]

              transition-colors

              hover:bg-[var(--qd-background-soft)]
              hover:text-[var(--qd-text-primary)]

              focus-visible:outline-2
              focus-visible:outline-[var(--qd-accent)]

              disabled:opacity-50
            "
          >
            <X size={19} />
          </button>
        </div>

        {/* TITLE */}

        <h2
          data-qd-title=""
          id={titleId}
          className="mt-6 font-semibold tracking-[-0.03em] text-[var(--qd-text-primary)]"
        >
          Delete this {singular}?
        </h2>

        {/* DESCRIPTION */}

        <p
          id={descriptionId}
          className="
            mt-3

            text-[13px]
            leading-[1.85]

            text-[var(--qd-text-secondary)]
          "
        >
          You&apos;re about to permanently delete this
          {singular} from your workspace.
        </p>

        {/* DOCUMENT PREVIEW */}

        <div
          className="
            mt-5

            flex
            min-w-0
            items-center
            gap-3

            rounded-[12px]

            border
            border-[var(--qd-border)]

            bg-[var(--qd-background-muted)]

            p-3.5
          "
        >
          <div
            className="
              flex
              h-11
              w-11
              shrink-0

              items-center
              justify-center

              rounded-[9px]

              border
              border-[var(--qd-border)]

              bg-[var(--qd-surface)]

              text-[var(--qd-text-primary)]
            "
          >
            <FileText
              size={20}
              strokeWidth={1.8}
            />
          </div>

          <div className="min-w-0">
            <p
              title={cv.title}
              className="
                truncate

                text-[13px]
                font-semibold

                text-[var(--qd-text-primary)]
              "
            >
              {cv.title}
            </p>

            <p
              className="
                mt-1

                text-[11px]
                text-[var(--qd-text-muted)]
              "
            >
              {singular} document
            </p>
          </div>
        </div>

        {/* WARNING */}

        <div
          className="
            mt-4

            flex
            items-start
            gap-2

            rounded-[10px]

            bg-red-500/10

            px-3.5
            py-3
          "
        >
          <AlertCircle
            size={16}
            className="
              mt-0.5
              shrink-0
              text-red-500
            "
          />

          <p
            className="
              text-[12px]
              leading-[1.65]
              text-red-500
            "
          >
            This action cannot be undone.
            Your {singular} will be permanently removed.
          </p>
        </div>

        {/* ACTION BUTTONS */}

        <div
          className="
            mt-7

            grid
            grid-cols-1
            gap-3

            sm:grid-cols-2
          "
        >
          {/* CANCEL */}

          <button
            data-qd-action="secondary"
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="
              inline-flex
              min-h-[47px]
              items-center
              justify-center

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

              focus-visible:outline-2
              focus-visible:outline-[var(--qd-accent)]

              disabled:opacity-50
            "
          >
            Cancel
          </button>

          {/* CONFIRM DELETE */}

          <button
            data-qd-action="danger"
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="
              inline-flex
              min-h-[47px]

              items-center
              justify-center
              gap-2

              rounded-[10px]

              bg-red-600

              px-4

              text-[13px]
              font-semibold
              text-white

              transition-colors

              hover:bg-red-700

              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-red-500

              disabled:cursor-not-allowed
              disabled:opacity-60
            "
            style={{
              color: "#ffffff",
            }}
          >
            {deleting ? (
              <>
                <Loader2
                  size={17}
                  className="animate-spin"
                />

                Deleting...
              </>
            ) : (
              <>
                <Trash2 size={17} />

                Delete {singular}
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );

  // Render inside the dashboard so portal content inherits --qd-*.
  return createPortal(
    modal,
    document.querySelector(".q-dashboard") || document.body
  );
}

/* ============================================================
   ANIMATED NOTIFICATION

   Toast portal inherits --qd-* from the dashboard container.
============================================================ */

function CVNotification({
  notification,
  onDismiss,
}) {
  const reducedMotion = useReducedMotion();

  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  const success =
    notification.tone === "success";

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
      dismissRef.current?.();
    }, 4500);

    return () => clearTimeout(timer);
  }, [
    notification.id,
    success,
  ]);

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  const toast = (
    <motion.div
      role={
        success
          ? "status"
          : "alert"
      }
      aria-live={
        success
          ? "polite"
          : "assertive"
      }
      aria-atomic="true"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: -24,
              scale: 0.97,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      exit={{
        opacity: 0,
        y: -18,
        scale: 0.98,
      }}
      transition={{
        duration: reducedMotion
          ? 0
          : 0.28,
        ease: EASE,
      }}
      className="
        pointer-events-auto

        w-full
        max-w-[420px]

        overflow-hidden

        rounded-[14px]

        border
        border-[var(--qd-border)]

        bg-[var(--qd-surface)]

        shadow-[0_20px_60px_rgba(0,0,0,0.14)]
      "
    >
      <div
        className="
          flex
          items-start
          gap-3
          p-4
        "
      >
        {/* ICON */}

        <div
          className={`
            flex
            h-10
            w-10
            shrink-0

            items-center
            justify-center

            rounded-[10px]

            ${
              success
                ? "bg-emerald-500/10 text-emerald-500"
                : "bg-red-500/10 text-red-500"
            }
          `}
        >
          <Icon
            size={20}
            strokeWidth={1.8}
          />
        </div>

        {/* MESSAGE */}

        <div className="min-w-0 flex-1">
          <h3
            data-qd-title=""
            className="font-semibold text-[var(--qd-text-primary)]"
          >
            {success
              ? "Success"
              : "Something went wrong"}
          </h3>

          <p
            className="
              mt-1

              break-words

              text-[12px]
              leading-[1.7]

              text-[var(--qd-text-secondary)]
            "
          >
            {notification.message}
          </p>
        </div>

        {/* CLOSE */}

        <button
          data-qd-action="icon"
          type="button"
          aria-label="Dismiss notification"
          onClick={onDismiss}
          className="
            flex
            h-8
            w-8
            shrink-0

            items-center
            justify-center

            rounded-[8px]

            text-[var(--qd-text-muted)]

            transition-colors

            hover:bg-[var(--qd-background-soft)]
            hover:text-[var(--qd-text-primary)]
          "
        >
          <X size={17} />
        </button>
      </div>

      {/* AUTO-DISMISS PROGRESS */}

      {success && !reducedMotion && (
        <motion.div
          initial={{
            scaleX: 1,
          }}
          animate={{
            scaleX: 0,
          }}
          transition={{
            duration: 4.5,
            ease: "linear",
          }}
          style={{
            transformOrigin: "left",
          }}
          className="
            h-[2px]
            w-full
            bg-emerald-500
          "
        />
      )}
    </motion.div>
  );

  return createPortal(
    <div
      className="
        pointer-events-none

        fixed
        inset-x-3
        top-4

        z-[250]

        flex
        justify-center

        sm:inset-x-6
        sm:top-6
        sm:justify-end
        text-[var(--qd-text-primary)]
      "
    >
      {toast}
    </div>,
    document.querySelector(".q-dashboard") || document.body
  );
}

/* ============================================================
   LOADING SKELETON
============================================================ */

function CVSkeleton({ plural }) {
  return (
    <section
      role="status"
      aria-label={"Loading your " + plural}
      aria-busy="true"
      className="
        divide-y
        divide-[var(--qd-border)]
      "
    >
      <span className="sr-only">
        Loading your {plural}...
      </span>

      {Array.from(
        {
          length: 5,
        },
        (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="
              flex
              items-center
              gap-4

              px-5
              py-5
            "
          >
            <div
              className="
                h-12
                w-12
                shrink-0

                rounded-[10px]

                bg-[var(--qd-background-muted)]

                motion-safe:animate-pulse
              "
            />

            <div
              className="
                min-w-0
                flex-1
                space-y-3
              "
            >
              <div
                className="
                  h-4
                  w-[55%]

                  rounded-md

                  bg-[var(--qd-background-muted)]

                  motion-safe:animate-pulse
                "
              />

              <div
                className="
                  h-3
                  w-[35%]

                  rounded-md

                  bg-[var(--qd-background-muted)]

                  motion-safe:animate-pulse
                "
              />
            </div>

            <div
              className="
                hidden

                h-9
                w-24

                rounded-md

                bg-[var(--qd-background-muted)]

                motion-safe:animate-pulse

                @min-[850px]:block
              "
            />
          </div>
        )
      )}
    </section>
  );
}

/* ============================================================
   ERROR STATE
============================================================ */

function CVError({
  plural,
  error,
  onRetry,
}) {
  const isNetworkError =
    error.type === "network";

  const isAuthError =
    error.type === "auth";

  const Icon = isNetworkError
    ? WifiOff
    : AlertCircle;

  return (
    <section
      role="alert"
      className="
        flex
        min-h-[350px]

        flex-col
        items-center
        justify-center

        bg-[var(--qd-surface)]

        px-6
        py-12

        text-center
      "
    >
      <div
        className="
          flex
          h-12
          w-12
          items-center
          justify-center

          rounded-xl

          bg-red-500/10
          text-red-500
        "
      >
        <Icon
          size={23}
          strokeWidth={1.8}
        />
      </div>

      <h2
        className="
          mt-5

          text-[19px]
          font-semibold
          tracking-[-0.03em]

          text-[var(--qd-text-primary)]
        "
      >
        {isNetworkError
          ? "Connection unavailable"
          : isAuthError
            ? "Please log in"
            : "Could not load " + plural}
      </h2>

      <p
        className="
          mt-2
          max-w-[370px]

          text-[13px]
          leading-6

          text-[var(--qd-text-secondary)]
        "
      >
        {error.message}
      </p>

      {isAuthError ? (
        <Link
          href="/login"
          className={`
            ${UI.primaryButton}
            mt-6
          `}
          style={{
            color: "var(--qd-background)",
          }}
        >
          Log in

          <ArrowRight size={16} />
        </Link>
      ) : (
        <button
          type="button"
          onClick={onRetry}
          className={`
            ${UI.secondaryButton}
            mt-6
          `}
        >
          <RefreshCw size={16} />

          Try again
        </button>
      )}
    </section>
  );
}

/* ============================================================
   EMPTY STATE
============================================================ */

function EmptyState({
  workspace,
  searchTerm,
  statusFilter,
  onReset,
}) {
  const isFiltered =
    searchTerm.trim() !== "" ||
    statusFilter !== "all";

  return (
    <section
      className="
        flex
        min-h-[350px]

        flex-col
        items-center
        justify-center

        bg-[var(--qd-surface)]

        px-6
        py-12

        text-center
      "
    >
      <div
        className="
          flex
          h-14
          w-14

          items-center
          justify-center

          rounded-[13px]

          bg-[var(--qd-background-muted)]

          text-[var(--qd-text-secondary)]
        "
      >
        {isFiltered ? (
          <Search
            size={25}
            strokeWidth={1.7}
          />
        ) : (
          <FolderOpen
            size={25}
            strokeWidth={1.7}
          />
        )}
      </div>

      <h2
        className={`
          mt-5

          ${isFiltered ? "text-[19px]" : "text-[16px]!"}
          font-semibold
          tracking-[-0.035em]

          text-[var(--qd-text-primary)]
        `}
      >
        {isFiltered
          ? "No matching " + workspace.plural
          : "Your workspace is ready"}
      </h2>

      <p
        className="
          mt-2
          max-w-[360px]

          text-[13px]
          leading-6

          text-[var(--qd-text-secondary)]
        "
      >
        {isFiltered
          ? "Try a different search term or change the status filter."
          : "Create your first professional " + workspace.singular + " and manage all your documents from one place."}
      </p>

      {isFiltered ? (
        <button
          type="button"
          onClick={onReset}
          className={`
            ${UI.secondaryButton}
            mt-6
          `}
        >
          Reset filters

          <ArrowRight size={16} />
        </button>
      ) : (
        <Link
          href={workspace.createHref}
          className={`
            ${UI.primaryButton}
            mt-6
          `}
          style={{
            color: "var(--qd-background)",
          }}
        >
          <Plus size={17} />

          Create your first {workspace.singular}
        </Link>
      )}
    </section>
  );
}
