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
  FileType2,
  FolderOpen,
  HardDriveDownload,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Search,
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
   QORLIQ CV — DOWNLOAD HISTORY

   Premium SaaS dashboard design
   Responsive document management
   Light / dark mode
   Motion animations

   Existing API architecture preserved.
============================================================ */

const DOWNLOADS_API = "/api/downloads";

const EASE = [0.22, 1, 0.36, 1];

/* ============================================================
   THEME — SHARED DASHBOARD TOKENS

   Matches Dashboard Home and the updated My CVs page.
   The .q-dashboard layout supplies --qd-* values for both modes.
   No page-local palette, theme observer, or duplicate theme state.
============================================================ */

/* ============================================================
   SHARED UI STYLES
============================================================ */

/* Same heading sizes as the other dashboard pages. */
const headingSize = {
  hero: { fontSize: "clamp(2.0625rem, 1.6rem + 2vw, 2.875rem)", lineHeight: 1.2 },
  section: { fontSize: "clamp(1.3125rem, 1.15rem + 0.7vw, 1.625rem)", lineHeight: 1.3 },
  item: { fontSize: "1rem", lineHeight: 1.4 },
};

const UI = {
  primary: `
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
    text-[var(--qd-background)]
    transition-colors
    duration-200
    hover:bg-[var(--qd-primary-hover)]
    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-[var(--qd-accent)]
  `,

  secondary: `
    inline-flex
    min-h-[44px]
    items-center
    justify-center
    gap-2
    rounded-[10px]
    border
    border-[var(--qd-border-strong)]
    bg-[var(--qd-surface)]
    px-4
    text-[13px]
    font-medium
    text-[var(--qd-text-primary)]
    transition-colors
    duration-200
    hover:bg-[var(--qd-background-soft)]
    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-[var(--qd-accent)]
  `,
};

/* ============================================================
   ORIGINAL HELPERS
============================================================ */

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function normalizeDownload(item) {
  if (
    !item ||
    typeof item !== "object" ||
    !(item.id || item._id)
  ) {
    throw new Error(
      "Invalid download record."
    );
  }

  return {
    id: String(item.id || item._id),

    cvId:
      typeof item.cvId === "string"
        ? item.cvId
        : item.cvId?._id
          ? String(item.cvId._id)
          : null,

    cvTitle:
      typeof item.cvTitle === "string"
        ? item.cvTitle
        : "Untitled CV",

    template:
      typeof item.template === "string"
        ? item.template
        : "—",

    format:
      typeof item.format === "string"
        ? item.format.toUpperCase()
        : "—",

    fileSize:
      typeof item.fileSize === "string" &&
      item.fileSize
        ? item.fileSize
        : "—",

    status:
      typeof item.status === "string"
        ? item.status.toLowerCase()
        : "unknown",

    downloadedAt: item.downloadedAt || null,

    createdAt: item.createdAt || null,
  };
}

/* ============================================================
   MAIN PAGE
============================================================ */

export default function DownloadsPage() {
  const reducedMotion = useReducedMotion();

  const [downloads, setDownloads] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] = useState(null);

  const [deleteError, setDeleteError] =
    useState("");

  const [searchTerm, setSearchTerm] =
    useState("");

  const [formatFilter, setFormatFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [deletingId, setDeletingId] =
    useState(null);

  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [notice, setNotice] = useState(null);

  const activeRequest = useRef(null);

  const deleteInProgress = useRef(false);

  /* ========================================================
     NOTIFICATION
  ======================================================== */

  const showNotice = useCallback(
    (message, tone = "success") => {
      setNotice({
        id: Date.now(),
        message,
        tone,
      });
    },
    []
  );

  /* ========================================================
     FETCH DOWNLOADS — ORIGINAL API
  ======================================================== */

  const fetchDownloads = useCallback(
    async () => {
      if (deleteInProgress.current) return;

      activeRequest.current?.abort();

      const controller =
        new AbortController();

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
          response = await fetch(
            DOWNLOADS_API,
            {
              method: "GET",
              credentials: "same-origin",
              cache: "no-store",
              signal: controller.signal,
            }
          );
        } catch (fetchError) {
          if (controller.signal.aborted) {
            throw fetchError;
          }

          if (
            activeRequest.current !==
            controller
          ) {
            return;
          }

          setError({
            type: "network",
            message:
              "Could not reach the server. Check your internet connection and try again.",
          });

          return;
        }

        if (
          activeRequest.current !==
          controller
        ) {
          return;
        }

        if (response.status === 401) {
          setDownloads([]);

          setError({
            type: "auth",
            message:
              "Please log in to view your download history.",
          });

          return;
        }

        if (!response.ok) {
          setError({
            type: "server",
            message:
              "Could not load your downloads. Please try again.",
          });

          return;
        }

        const data = await response.json();

        if (
          activeRequest.current !==
          controller
        ) {
          return;
        }

        if (
          data.success !== true ||
          !Array.isArray(data.downloads)
        ) {
          throw new Error(
            "Invalid downloads response."
          );
        }

        setDownloads(
          data.downloads.map(
            normalizeDownload
          )
        );
      } catch {
        if (
          activeRequest.current !==
          controller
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
            : "Could not load your downloads. Please try again.",
        });
      } finally {
        clearTimeout(timeout);

        if (
          activeRequest.current ===
          controller
        ) {
          activeRequest.current = null;
          setLoading(false);
        }
      }
    },
    []
  );

  /* ========================================================
     OPEN DELETE CONFIRMATION
  ======================================================== */

  const handleDeleteDownload = (item) => {
    if (deleteInProgress.current) return;

    setDeleteTarget(item);
  };

  /* ========================================================
     CONFIRM DELETE — ORIGINAL API CONTRACT
  ======================================================== */

  const confirmDeleteDownload = async () => {
    if (
      !deleteTarget ||
      deleteInProgress.current
    ) {
      return;
    }

    const item = deleteTarget;

    deleteInProgress.current = true;

    setDeletingId(item.id);
    setDeleteError("");

    activeRequest.current?.abort();
    activeRequest.current = null;
    setLoading(false);

    const controller =
      new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      15000
    );

    try {
      const response = await fetch(
        DOWNLOADS_API,
        {
          method: "DELETE",
          credentials: "same-origin",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            downloadId: item.id,
          }),

          signal: controller.signal,
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (
        !response.ok ||
        data?.success !== true
      ) {
        throw new Error(
          data?.message ||
            "Unable to delete download record."
        );
      }

      setDownloads((previous) =>
        previous.filter(
          (record) =>
            record.id !== item.id
        )
      );

      setDeleteTarget(null);

      showNotice(
        "Download record deleted successfully."
      );
    } catch (error) {
      const message =
        error.name === "AbortError"
          ? "The delete request timed out. Refresh the history to check whether the record was deleted."
          : error.message ||
            "Unable to delete download record.";

      setDeleteError(message);

      showNotice(message, "error");
    } finally {
      clearTimeout(timeout);

      deleteInProgress.current = false;
      setDeletingId(null);
    }
  };

  /* ========================================================
     NETWORK STATUS
  ======================================================== */

  useEffect(() => {
    const handleOnline = () => {
      void fetchDownloads();
    };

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

    void fetchDownloads();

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
  }, [fetchDownloads]);

  /* ========================================================
     FILTER DOWNLOADS
  ======================================================== */

  const filteredDownloads = useMemo(
    () => {
      const query = searchTerm
        .trim()
        .toLowerCase();

      return downloads.filter(
        (item) => {
          const matchesSearch =
            item.cvTitle
              .toLowerCase()
              .includes(query) ||
            item.template
              .toLowerCase()
              .includes(query);

          const matchesFormat =
            formatFilter === "all" ||
            item.format.toLowerCase() ===
              formatFilter;

          const matchesStatus =
            statusFilter === "all" ||
            item.status === statusFilter;

          return (
            matchesSearch &&
            matchesFormat &&
            matchesStatus
          );
        }
      );
    },
    [
      downloads,
      searchTerm,
      formatFilter,
      statusFilter,
    ]
  );

  /* ========================================================
     STATISTICS
  ======================================================== */

  const totalDownloads = downloads.length;

  const completedDownloads =
    downloads.filter(
      (item) =>
        item.status === "completed"
    ).length;

  const successPercentage =
    totalDownloads > 0
      ? Math.round(
          (completedDownloads /
            totalDownloads) *
            100
        )
      : 0;

  const hasFilters =
    searchTerm.trim() !== "" ||
    formatFilter !== "all" ||
    statusFilter !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setFormatFilter("all");
    setStatusFilter("all");
  };

  /* ========================================================
     PAGE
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
        {/* ============================================
            PAGE HEADER
        ============================================ */}

        <DownloadsHeader
          totalDownloads={totalDownloads}
          loading={loading}
          error={error}
        />

        {/* ============================================
            STATISTICS
        ============================================ */}

        {!loading && !error && (
          <DownloadsOverview
            total={totalDownloads}
            completed={completedDownloads}
            percentage={successPercentage}
          />
        )}

        {/* ============================================
            DOWNLOAD WORKSPACE
        ============================================ */}

        <section
          aria-labelledby="downloads-workspace-title"
          className="
            @container
            relative
            min-w-0
            rounded-[18px]
            border
            border-[var(--qd-border)]
            bg-[var(--qd-surface)]
            shadow-sm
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
                id="downloads-workspace-title"
                style={headingSize.section}
                className="
                  font-semibold
                  tracking-[-0.03em]
                  text-[var(--qd-text-primary)]
                "
              >
                Download history
              </h2>

              <p
                className="
                  mt-1.5
                  text-[14px]
                  leading-5
                  text-[var(--qd-text-secondary)]
                "
              >
                Review your previously generated CV files.
              </p>
            </div>

            {/* SEARCH & FILTERS */}

            <div
              className="
                flex
                w-full
                min-w-0
                flex-col
                gap-3
                sm:flex-row
                sm:flex-wrap
                @min-[1000px]:w-auto
              "
            >
              <div
                className="
                  relative
                  w-full
                  min-w-0
                  sm:flex-1
                  @min-[1000px]:w-[240px]
                  @min-[1000px]:flex-none
                "
              >
                <Search
                  size={17}
                  aria-hidden="true"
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
                  aria-label="Search download history"
                  value={searchTerm}
                  onChange={(event) =>
                    setSearchTerm(
                      event.target.value
                    )
                  }
                  placeholder="Search CV or template..."
                  disabled={loading || Boolean(error)}
                  className="
                    h-11
                    w-full
                    min-w-0
                    rounded-[10px]
                    border
                    border-[var(--qd-border-strong)]
                    bg-[var(--qd-surface)]
                    pl-10
                    pr-3
                    text-[12px]
                    text-[var(--qd-text-primary)]
                    outline-none
                    transition-colors
                    placeholder:text-[var(--qd-text-muted)]
                    focus:border-[var(--qd-accent)]
                    focus-visible:ring-2
                    focus-visible:ring-[var(--qd-accent)]
                    disabled:opacity-50
                  "
                />
              </div>

              <FilterSelect
                label="Filter by format"
                value={formatFilter}
                onChange={setFormatFilter}
                options={[
                  {
                    value: "all",
                    label: "All formats",
                  },
                  {
                    value: "pdf",
                    label: "PDF",
                  },
                  {
                    value: "docx",
                    label: "Word",
                  },
                  {
                    value: "jpeg",
                    label: "JPEG",
                  },
                ]}
              />

              <FilterSelect
                label="Filter by status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  {
                    value: "all",
                    label: "All statuses",
                  },
                  {
                    value: "pending",
                    label: "Pending",
                  },
                  {
                    value: "completed",
                    label: "Completed",
                  },
                  {
                    value: "expired",
                    label: "Expired",
                  },
                  {
                    value: "failed",
                    label: "Failed",
                  },
                ]}
              />

              <button
                type="button"
                onClick={() =>
                  void fetchDownloads()
                }
                disabled={deletingId !== null || loading}
                title="Refresh download history"
                aria-label="Refresh download history"
                className="
                  inline-flex
                  h-11
                  min-w-11
                  items-center
                  justify-center
                  gap-2
                  rounded-[10px]
                  border
                  border-[var(--qd-border-strong)]
                  bg-[var(--qd-surface)]
                  px-3
                  text-[var(--qd-text-secondary)]
                  transition-colors
                  hover:bg-[var(--qd-background-soft)]
                  hover:text-[var(--qd-text-primary)]
                  focus-visible:outline-2
                  focus-visible:outline-[var(--qd-accent)]
                  disabled:opacity-50
                "
              >
                <RefreshCw
                  size={17}
                  aria-hidden="true"
                />

                <span className="text-xs font-medium sm:hidden">
                  Refresh
                </span>
              </button>
            </div>
          </div>

          {/* ERROR MESSAGE */}

          {deleteError && (
            <div
              role="alert"
              className="
                mx-5
                mt-5
                flex
                items-start
                gap-2
                rounded-[10px]
                border
                border-red-500/20
                bg-red-500/10
                px-4
                py-3
                text-xs
                leading-5
                text-red-500
              "
            >
              <AlertCircle
                size={16}
                className="shrink-0"
                aria-hidden="true"
              />

              {deleteError}
            </div>
          )}

          {/* DOWNLOAD CONTENT */}

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <DownloadsSkeleton />
              </motion.div>
            ) : error ? (
              <motion.div
                key="error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <DownloadsError
                  error={error}
                  onRetry={fetchDownloads}
                  retryDisabled={
                    deletingId !== null
                  }
                />
              </motion.div>
            ) : filteredDownloads.length ? (
              <motion.div
                key="records"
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
                    : 0.3,
                  ease: EASE,
                }}
              >
                <div
                  className="
                    divide-y
                    divide-[var(--qd-border)]
                  "
                >
                  <AnimatePresence initial={false}>
                    {filteredDownloads.map(
                      (item, index) => (
                        <DownloadRow
                          key={item.id}
                          item={item}
                          index={index}
                          onDelete={
                            handleDeleteDownload
                          }
                          deleting={
                            deletingId === item.id
                          }
                          deleteDisabled={
                            deletingId !== null
                          }
                        />
                      )
                    )}
                  </AnimatePresence>
                </div>

                <div
                  className="
                    flex
                    flex-wrap
                    items-center
                    justify-between
                    gap-2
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
                    Showing {filteredDownloads.length} of{" "}
                    {totalDownloads} records
                  </span>

                  <span className="hidden sm:inline">
                    QORLIQ CV Workspace
                  </span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={
                  reducedMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 10,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
              >
                <EmptyDownloads
                  isFiltered={hasFilters}
                  onReset={resetFilters}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* ============================================
          DELETE CONFIRMATION
      ============================================ */}

      <AnimatePresence>
        {deleteTarget && (
          <DeleteDownloadModal
            key={deleteTarget.id}
            item={deleteTarget}
            deleting={
              deletingId === deleteTarget.id
            }
            onCancel={() => {
              if (!deleteInProgress.current) {
                setDeleteTarget(null);
              }
            }}
            onConfirm={confirmDeleteDownload}
          />
        )}
      </AnimatePresence>

      {/* ============================================
          NOTIFICATIONS
      ============================================ */}

      <AnimatePresence mode="wait">
        {notice && (
          <DownloadsToast
            key={notice.id}
            notice={notice}
            onDismiss={() => setNotice(null)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

/* ============================================================
   PREMIUM DOWNLOADS HEADER
============================================================ */

function DownloadsHeader({
  totalDownloads,
  loading,
  error,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 16,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.6,
        ease: EASE,
      }}
      className="
        relative
        isolate
        overflow-hidden
        rounded-[22px]
        border
        border-[var(--qd-border)]
        bg-[var(--qd-surface)]
        shadow-sm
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
          lg:grid-cols-[minmax(0,1.12fr)_minmax(220px,0.88fr)]
          lg:gap-8
          lg:px-11
        "
      >
        {/* LEFT */}

        <div className="relative z-10 min-w-0">
          <div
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
              <HardDriveDownload size={15} />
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
              Download Centre
            </span>
          </div>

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
              duration: reducedMotion ? 0 : 0.55,
              delay: reducedMotion ? 0 : 0.12,
              ease: EASE,
            }}
            className="
              max-w-[620px]
              font-semibold
              tracking-[-0.035em]
              text-[var(--qd-text-primary)]
            "
          >
            Your downloads,{" "}
            <span className="text-[var(--qd-accent)]">
              always organized.
            </span>
          </motion.h1>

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
              duration: reducedMotion ? 0 : 0.55,
              delay: reducedMotion ? 0 : 0.2,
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
            Keep track of your generated CV files,
            review download statuses, and manage
            your document history in one place.
          </motion.p>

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
              duration: reducedMotion ? 0 : 0.5,
              delay: reducedMotion ? 0 : 0.28,
            }}
            className="
              mt-7
              flex
              flex-wrap
              items-center
              gap-3
            "
          >
            <Link
              href="/dashboard/cvs"
              className={UI.primary}
              style={{
                color:
                  "var(--qd-background)",
              }}
            >
              <FileText size={17} />

              My CVs

              <ArrowUpRight size={16} />
            </Link>

            <Link
              href="/cv-builder"
              className={UI.secondary}
            >
              <Plus size={17} />

              Create New CV
            </Link>
          </motion.div>

          <p
            className="
              mt-5
              text-[11px]
              text-[var(--qd-text-muted)]
            "
          >
            {loading
              ? "Loading download history..."
              : error
                ? "Download information unavailable"
                : `${totalDownloads} download ${
                    totalDownloads === 1
                      ? "record"
                      : "records"
                  } in your workspace`}
          </p>
        </div>

        {/* RIGHT */}

        <AnimatedDownloadVisual />
      </div>
    </motion.section>
  );
}

/* ============================================================
   HEADER ANIMATED DOCUMENT VISUAL
============================================================ */

function AnimatedDownloadVisual() {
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
          rotate: -10,
          y: 0,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.7,
          delay: reducedMotion ? 0 : 0.15,
          ease: EASE,
        }}
        className="
          absolute
          left-[12%]
          top-[9%]
          h-[210px]
          w-[155px]
          rounded-[10px]
          border
          border-[var(--qd-border)]
          bg-[var(--qd-background-muted)]
          shadow-sm
        "
      >
        <div className="space-y-3 p-4 opacity-60">
          <div className="h-3 w-20 rounded bg-[var(--qd-border-strong)]" />
          <div className="h-2 w-12 rounded bg-[var(--qd-border)]" />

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
                y: 40,
                rotate: 0,
                scale: 0.95,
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
          delay: reducedMotion ? 0 : 0.3,
          ease: EASE,
        }}
        className="absolute right-[12%] top-[3%]"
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
            relative
            h-[235px]
            w-[175px]
            overflow-hidden
            rounded-[10px]
            border
            border-[var(--qd-border)]
            bg-[var(--qd-surface)]
            shadow-xl
          "
        >
          <div className="h-[4px] bg-[var(--qd-primary)]" />

          <div className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="h-3 w-20 rounded bg-[var(--qd-text-primary)]" />

                <div className="mt-2 h-1.5 w-14 rounded bg-[var(--qd-border-strong)]" />
              </div>

              <div
                className="
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-[9px]
                  bg-red-500/10
                  text-red-500
                "
              >
                <FileText size={18} />
              </div>
            </div>

            <div className="mt-5 h-px bg-[var(--qd-border)]" />

            <div className="mt-4 h-2 w-20 rounded bg-[var(--qd-text-primary)]" />

            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full rounded bg-[var(--qd-border)]" />
              <div className="h-1.5 w-[90%] rounded bg-[var(--qd-border)]" />
              <div className="h-1.5 w-[75%] rounded bg-[var(--qd-border)]" />
            </div>

            <div className="mt-5 h-2 w-16 rounded bg-[var(--qd-text-primary)]" />

            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full rounded bg-[var(--qd-border)]" />
              <div className="h-1.5 w-[85%] rounded bg-[var(--qd-border)]" />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* FLOATING BADGE */}

      <motion.div
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: 15,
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
          delay: reducedMotion ? 0 : 0.85,
          ease: EASE,
        }}
        className="
          absolute
          bottom-[6%]
          left-[2%]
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
            shadow-xl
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
            Download history
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ============================================================
   COMPACT OVERVIEW
============================================================ */

function DownloadsOverview({
  total,
  completed,
  percentage,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      aria-label="Download statistics"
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
        duration: reducedMotion ? 0 : 0.5,
        ease: EASE,
      }}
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
        value={total}
        label="Total records"
      />

      <span className="hidden h-5 w-px bg-[var(--qd-border)] sm:block" />

      <SummaryItem
        value={completed}
        label="Completed"
      />

      <span className="hidden h-5 w-px bg-[var(--qd-border)] sm:block" />

      <SummaryItem
        value={`${percentage}%`}
        label="Success rate"
      />
    </motion.section>
  );
}

function SummaryItem({ value, label }) {
  return (
    <div className="inline-flex items-baseline gap-2">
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
   FILTER SELECT
============================================================ */

function FilterSelect({
  label,
  value,
  onChange,
  options,
}) {
  return (
    <div
      className="
        relative
        min-w-0
        flex-1
        sm:flex-none
      "
    >
      <select
        aria-label={label}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="
          h-11
          w-full
          min-w-0
          appearance-none
          rounded-[10px]
          border
          border-[var(--qd-border-strong)]
          bg-[var(--qd-surface)]
          pl-3
          pr-9
          text-[12px]
          font-medium
          text-[var(--qd-text-primary)]
          outline-none
          transition-colors
          focus:border-[var(--qd-accent)]
          focus-visible:ring-2
          focus-visible:ring-[var(--qd-accent)]
          sm:w-[140px]
        "
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={15}
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          right-3
          top-1/2
          -translate-y-1/2
          text-[var(--qd-text-muted)]
        "
      />
    </div>
  );
}

/* ============================================================
   DOWNLOAD ROW

   Flexible layout avoids fixed-column overlap.
   Container-query breakpoint depends on actual
   workspace width rather than viewport width.
============================================================ */

function DownloadRow({
  item,
  index,
  onDelete,
  deleting,
  deleteDisabled,
}) {
  const reducedMotion = useReducedMotion();

  const date = formatDate(
    item.downloadedAt ||
      item.createdAt
  );

  return (
    <motion.article
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 10,
            }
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
          : Math.min(index * 0.04, 0.24),
        ease: EASE,
      }}
      className="
        group
        relative
        min-w-0
        bg-[var(--qd-surface)]
        transition-colors
        duration-200
        hover:bg-[var(--qd-background-soft)]
      "
    >
      <div
        className="
          flex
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
        {/* FORMAT ICON */}

        <FormatIcon format={item.format} />

        {/* DOCUMENT INFORMATION */}

        <div
          className="
            min-w-0
            flex-1
          "
        >
          <h3
            style={headingSize.item}
            title={item.cvTitle}
            className="
              truncate
              text-[16px]
              font-semibold
              tracking-[-0.02em]
              text-[var(--qd-text-primary)]
            "
          >
            {item.cvTitle}
          </h3>

          <p
            title={item.template}
            className="
              mt-1.5
              truncate
              text-[13px]
              text-[var(--qd-text-secondary)]
            "
          >
            {item.template}
          </p>

          {/* METADATA */}

          <div
            className="
              mt-3
              flex
              min-w-0
              flex-wrap
              items-center
              gap-x-3
              gap-y-2
            "
          >
            <span
              className="
                inline-flex
                items-center
                rounded-[6px]
                border
                border-[var(--qd-border)]
                bg-[var(--qd-background-muted)]
                px-2
                py-1
                text-[12px]
                font-semibold
                text-[var(--qd-text-secondary)]
              "
            >
              {item.format}
            </span>

            <StatusBadge status={item.status} />

            <span
              className="
                text-[13px]
                text-[var(--qd-text-muted)]
              "
            >
              {item.fileSize}
            </span>
          </div>

          {/* DOWNLOAD DATE */}

          <p
            className="
              mt-3
              flex
              min-w-0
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

            <span className="min-w-0 break-words">
              {item.downloadedAt
                ? "Downloaded"
                : "Requested"}
              : {date}
            </span>
          </p>
        </div>

        {/* ACTIONS */}

        <div
          className="
            flex
            shrink-0
            flex-col
            items-end
            gap-2
            @min-[850px]:flex-row
            @min-[850px]:items-center
          "
        >
          {item.cvId && (
            <Link
              href={`/cv-builder/preview/${encodeURIComponent(
                item.cvId
              )}`}
              title="View CV"
              aria-label={`View ${item.cvTitle}`}
              className="
                inline-flex
                h-10
                w-10
                items-center
                justify-center
                rounded-[9px]
                border
                border-[var(--qd-border)]
                bg-[var(--qd-surface)]
                text-[var(--qd-text-secondary)]
                transition-colors
                hover:bg-[var(--qd-background-soft)]
                hover:text-[var(--qd-text-primary)]
                focus-visible:outline-2
                focus-visible:outline-[var(--qd-accent)]
              "
            >
              <Eye size={17} />
            </Link>
          )}

          <button
            type="button"
            onClick={() => onDelete(item)}
            disabled={deleteDisabled}
            aria-label={
              deleting
                ? "Deleting download record"
                : `Delete download record for ${item.cvTitle}`
            }
            aria-busy={deleting}
            title="Delete download record"
            className="
              inline-flex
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
              focus-visible:outline-2
              focus-visible:outline-red-500
              disabled:cursor-not-allowed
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
      </div>
    </motion.article>
  );
}

/* ============================================================
   FORMAT ICON
============================================================ */

function FormatIcon({ format }) {
  const formats = {
    PDF: {
      icon: FileText,
      color: "text-red-500",
      background: "bg-red-500/10",
    },

    DOCX: {
      icon: FileType2,
      color: "text-blue-500",
      background: "bg-blue-500/10",
    },

    JPEG: {
      icon: ImageIcon,
      color: "text-purple-500",
      background: "bg-purple-500/10",
    },
  };

  const config =
    formats[format] || {
      icon: FileText,
      color: "text-[var(--qd-text-primary)]",
      background:
        "bg-[var(--qd-background-muted)]",
    };

  const Icon = config.icon;

  return (
    <div
      className={`
        flex
        h-11
        w-11
        shrink-0
        items-center
        justify-center
        rounded-[10px]
        border
        border-[var(--qd-border)]
        ${config.background}
        ${config.color}
      `}
    >
      <Icon size={20} strokeWidth={1.7} />
    </div>
  );
}

/* ============================================================
   DOWNLOAD STATUS
============================================================ */

function getDownloadStatus(status) {
  const statuses = {
    pending: {
      label: "Pending",
      icon: Clock3,
      className:
        "bg-blue-500/10 text-blue-500",
    },

    completed: {
      label: "Completed",
      icon: CheckCircle2,
      className:
        "bg-emerald-500/10 text-emerald-600",
    },

    expired: {
      label: "Expired",
      icon: Clock3,
      className:
        "bg-amber-500/10 text-amber-600",
    },

    failed: {
      label: "Failed",
      icon: AlertCircle,
      className:
        "bg-red-500/10 text-red-500",
    },
  };

  return (
    statuses[status] || {
      label: "Unknown",
      icon: AlertCircle,
      className:
        "bg-[var(--qd-background-muted)] text-[var(--qd-text-secondary)]",
    }
  );
}

function StatusBadge({ status }) {
  const config = getDownloadStatus(status);

  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex
        min-h-[25px]
        items-center
        gap-1.5
        rounded-[6px]
        px-2
        py-1
        text-[12px]
        font-medium
        ${config.className}
      `}
    >
      <Icon size={12} aria-hidden="true" />

      {config.label}
    </span>
  );
}

/* ============================================================
   DELETE CONFIRMATION MODAL
============================================================ */

function DeleteDownloadModal({
  item,
  deleting,
  onCancel,
  onConfirm,
}) {
  const reducedMotion = useReducedMotion();

  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const previousFocus = useRef(null);

  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    previousFocus.current =
      document.activeElement;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    cancelRef.current?.focus();

    return () => {
      document.body.style.overflow =
        previousOverflow;

      previousFocus.current?.focus?.();
    };
  }, []);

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

      if (event.key !== "Tab") return;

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
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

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
  }, [deleting, onCancel]);

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.24,
      }}
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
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
          y: 45,
          scale: 0.98,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.35,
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
          shadow-xl
          outline-none
          sm:rounded-[20px]
          sm:p-8
        "
      >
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

        <div className="flex items-start justify-between gap-4">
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
            <AlertTriangle size={23} />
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

        <h2
          data-qd-title=""
          id={titleId}
          className="mt-6 font-semibold tracking-[-0.03em] text-[var(--qd-text-primary)]"
        >
          Delete download record?
        </h2>

        <p
          id={descriptionId}
          className="
            mt-3
            text-[13px]
            leading-[1.8]
            text-[var(--qd-text-secondary)]
          "
        >
          This download record will be permanently
          removed from your history. Your original
          CV will remain saved.
        </p>

        {/* RECORD */}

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
          <FormatIcon format={item.format} />

          <div className="min-w-0">
            <p
              title={item.cvTitle}
              className="
                truncate
                text-[13px]
                font-semibold
                text-[var(--qd-text-primary)]
              "
            >
              {item.cvTitle}
            </p>

            <p
              className="
                mt-1
                text-[11px]
                text-[var(--qd-text-muted)]
              "
            >
              {item.format} download record
            </p>
          </div>
        </div>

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
            className="mt-0.5 shrink-0 text-red-500"
          />

          <p
            className="
              text-[12px]
              leading-[1.65]
              text-red-500
            "
          >
            This action cannot be undone.
            Only the download record will be deleted.
          </p>
        </div>

        <div
          className="
            mt-7
            grid
            grid-cols-1
            gap-3
            sm:grid-cols-2
          "
        >
          <button
            data-qd-action="secondary"
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className={UI.secondary}
          >
            Cancel
          </button>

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
              disabled:opacity-60
            "
            style={{ color: "#ffffff" }}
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

                Delete record
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.querySelector(".q-dashboard") || document.body
  );
}

/* ============================================================
   NOTIFICATION
============================================================ */

function DownloadsToast({
  notice,
  onDismiss,
}) {
  const reducedMotion = useReducedMotion();

  const success =
    notice.tone === "success";

  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
      dismissRef.current?.();
    }, 4500);

    return () => clearTimeout(timer);
  }, [notice.id, success]);

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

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
      "
    >
      <motion.div
        role={success ? "status" : "alert"}
        aria-live={
          success ? "polite" : "assertive"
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
          duration: reducedMotion ? 0 : 0.28,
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
          shadow-xl
        "
      >
        <div className="flex items-start gap-3 p-4">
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
            <Icon size={20} />
          </div>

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
              {notice.message}
            </p>
          </div>

          <button
            data-qd-action="icon"
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="
              flex
              h-8
              w-8
              shrink-0
              items-center
              justify-center
              rounded-[8px]
              text-[var(--qd-text-muted)]
              hover:bg-[var(--qd-background-soft)]
              hover:text-[var(--qd-text-primary)]
            "
          >
            <X size={17} />
          </button>
        </div>

        {success && !reducedMotion && (
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{
              duration: 4.5,
              ease: "linear",
            }}
            style={{
              transformOrigin: "left",
            }}
            className="h-[2px] bg-emerald-500"
          />
        )}
      </motion.div>
    </div>,
    document.querySelector(".q-dashboard") || document.body
  );
}

/* ============================================================
   LOADING SKELETON
============================================================ */

function DownloadsSkeleton() {
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading download history"
      className="
        divide-y
        divide-[var(--qd-border)]
      "
    >
      <span className="sr-only">
        Loading your download history...
      </span>

      {Array.from(
        { length: 5 },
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
                h-11
                w-11
                shrink-0
                rounded-[10px]
                bg-[var(--qd-background-muted)]
                motion-safe:animate-pulse
              "
            />

            <div className="min-w-0 flex-1 space-y-3">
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
                h-10
                w-20
                rounded-md
                bg-[var(--qd-background-muted)]
                motion-safe:animate-pulse
                sm:block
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

function DownloadsError({
  error,
  onRetry,
  retryDisabled = false,
}) {
  const isNetwork =
    error.type === "network";

  const isAuth =
    error.type === "auth";

  const Icon = isNetwork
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
        <Icon size={23} />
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
        {isNetwork
          ? "Connection unavailable"
          : isAuth
            ? "Please log in"
            : "Could not load downloads"}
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

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {isAuth && (
          <Link
            href="/login"
            className={UI.primary}
            style={{
              color:
                "var(--qd-background)",
            }}
          >
            Log in
          </Link>
        )}

        {!isAuth && (
          <button
            type="button"
            onClick={() =>
              void onRetry()
            }
            disabled={retryDisabled}
            className={UI.secondary}
          >
            <RefreshCw size={16} />

            Try again
          </button>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   EMPTY STATE
============================================================ */

function EmptyDownloads({
  isFiltered,
  onReset,
}) {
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
          <Search size={25} />
        ) : (
          <FolderOpen size={25} />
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
          ? "No matching downloads"
          : "No downloads yet"}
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
          ? "Try changing your search or filters."
          : "Your CV download history will appear here after you generate your first document."}
      </p>

      {isFiltered ? (
        <button
          type="button"
          onClick={onReset}
          className={`${UI.secondary} mt-6`}
        >
          Reset filters

          <ArrowRight size={16} />
        </button>
      ) : (
        <Link
          href="/dashboard/cvs"
          className={`${UI.primary} mt-6`}
          style={{
            color:
              "var(--qd-background)",
          }}
        >
          <FileText size={17} />

          View My CVs
        </Link>
      )}
    </section>
  );
}
