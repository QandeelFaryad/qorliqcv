"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import { createPortal, flushSync } from "react-dom";

import DownloadNotification from "./DownloadNotification";

import {
  FileDown,
  FileText,
  LoaderCircle,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

/* =========================================================
   DOWNLOAD CONTEXT
========================================================= */

const DownloadContext = createContext(null);

/* =========================================================
   API FORMAT MAPPING
========================================================= */

const DOWNLOAD_FORMATS = {
  pdf: "PDF",
  word: "DOCX",
  docx: "DOCX",
  jpeg: "JPEG",
  jpg: "JPEG",
};

/* =========================================================
   VERIFY USER ACCESS
========================================================= */

async function verifyDownloadAccess() {
  const response = await fetch(
    "/api/user/access?service=cv-builder",
    {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success) {
    throw new Error(
      data.error ||
        data.message ||
        "Unable to verify your account access."
    );
  }

  // Same access verification as Success page.

  const active =
    data.hasAccess === true ||
    data.hasActiveSubscription === true ||
    data.subscriptionStatus === "active" ||
    data.databaseStatus === "active";

  const notExpired =
    !data.accessExpiresAt ||
    new Date(data.accessExpiresAt).getTime() > Date.now();

  if (!active || !notExpired) {
    throw new Error(
      "Your subscription is inactive or expired. Please renew your plan."
    );
  }

  return true;
}

/* =========================================================
   DOWNLOAD API
========================================================= */

async function downloadRequest(method, body) {
  const payload = { ...body };

  // Convert frontend format to backend format.

  if (payload.format) {
    const formatKey = String(payload.format)
      .trim()
      .toLowerCase();

    payload.format = DOWNLOAD_FORMATS[formatKey];

    if (!payload.format) {
      throw new Error(
        "Unsupported download format."
      );
    }
  }

  const response = await fetch("/api/downloads", {
    method,
    credentials: "same-origin",
    cache: "no-store",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(payload),
  });

  const data = await response
    .json()
    .catch(() => ({}));

  if (
    !response.ok ||
    data.success === false ||
    data.code === "DOWNLOAD_LIMIT_REACHED" ||
    (method === "PUT" && !data.success)
  ) {
    const error = new Error(
      data.message ||
        data.error ||
        (
          method === "PUT"
            ? "Unable to authorize download."
            : "Unable to save download history."
        )
    );

    error.code = data.code;
    error.status = response.status;

    throw error;
  }

  return data;
}

/* =========================================================
   FETCH COMPLETE CV FROM DATABASE
========================================================= */

async function fetchCV(cvId) {
  const response = await fetch(
    `/api/cv/${encodeURIComponent(cvId)}`,
    {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
    }
  );

  const data = await response
    .json()
    .catch(() => ({}));

  if (!response.ok || !data.success) {
    throw new Error(
      data.error ||
        data.message ||
        "Unable to load your CV."
    );
  }

  const cv = data.cv || data.data;

  if (!cv) {
    throw new Error(
      "CV data not found."
    );
  }

  return cv;
}

/* =========================================================
   NORMALIZE LIST
========================================================= */

function normalizeList(value) {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") {
          return item.trim();
        }

        return item;
      })
      .filter(Boolean);
  }

  return String(value)
    .split(/,|\n|;|·/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/* =========================================================
   NORMALIZE CV DATA
========================================================= */

function normalizeCV(cv) {
  return {
    ...cv,

    template:
      cv.template || "clean-ats",

    selectedColor:
      cv.selectedColor ||
      cv.color ||
      "",

    skills:
      normalizeList(cv.skills),

    skillLevels:
      normalizeList(cv.skillLevels),

    languages:
      normalizeList(cv.languages),

    languageLevels:
      normalizeList(cv.languageLevels),

    certifications:
      normalizeList(cv.certifications),

    strengths:
      normalizeList(cv.strengths),

    achievements:
      normalizeList(cv.achievements),

    hobbies:
      normalizeList(cv.hobbies),

    experiences:
      Array.isArray(cv.experiences)
        ? cv.experiences
        : [],

    educations:
      Array.isArray(cv.educations)
        ? cv.educations
        : [],

    projectsList:
      Array.isArray(cv.projectsList)
        ? cv.projectsList
        : [],

    certificationsList:
      Array.isArray(cv.certificationsList)
        ? cv.certificationsList
        : [],

    additionalSections:
      Array.isArray(cv.additionalSections)
        ? cv.additionalSections
        : [],
  };
}

/* =========================================================
   WAIT FOR CV PREVIEW ASSETS
========================================================= */

async function waitForPreview(element) {
  if (!element) {
    throw new Error(
      "CV preview not found."
    );
  }

  /* LOAD FONTS */

  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  /* LOAD IMAGES */

  const images = Array.from(
    element.querySelectorAll("img")
  );

  await Promise.all(
    images.map((img) => {
      if (typeof img.decode === "function") {
        return Promise.race([
          img.decode().catch(() => {}),
          new Promise((resolve) =>
            setTimeout(resolve, 5000)
          ),
        ]);
      }

      if (img.complete) {
        return Promise.resolve();
      }

      return new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer);

          img.removeEventListener(
            "load",
            finish
          );

          img.removeEventListener(
            "error",
            finish
          );

          resolve();
        };

        const timer = setTimeout(
          finish,
          5000
        );

        img.addEventListener(
          "load",
          finish
        );

        img.addEventListener(
          "error",
          finish
        );
      });
    })
  );

  /* WAIT FOR DOM RENDERING */

  await new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(resolve);
    });
  });
}

/* =========================================================
   DOWNLOAD PROVIDER

   Supports:
   - Success page
   - My CVs dashboard
   - Multiple saved CVs
   - PDF downloads
   - MS Word downloads
========================================================= */

export function DownloadProvider({
  cv,
  cvRef,
  hasAccess,
  renderPreview,
  children,
}) {
  const lock = useRef(false);

  const mounted = useRef(true);

  const hiddenPreviewRef = useRef(null);

  const [operation, setOperation] =
    useState(null);

  const [notice, setNotice] =
    useState(null);

  const [exportCV, setExportCV] =
    useState(null);

  /* =======================================================
     COMPONENT LIFECYCLE
  ======================================================= */

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  /* =======================================================
     DISMISS NOTIFICATION
  ======================================================= */

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  /* =======================================================
     MAIN DOWNLOAD FUNCTION
  ======================================================= */

  const download = async (
    format,
    requestedCVId
  ) => {
    if (lock.current) return;

    lock.current = true;

    let started = false;

    let currentCVId = null;

    const label =
      format === "pdf"
        ? "PDF"
        : "Word";

    const notify = (message, tone) => {
      if (mounted.current) {
        setNotice({
          id: Date.now(),
          message,
          tone,
        });
      }
    };

    const stage = (phase) => {
      if (mounted.current) {
        setOperation({
          format,
          phase,
          cvId: currentCVId,
        });
      }
    };

    try {
      /* ===================================================
         VALIDATE DOWNLOAD FORMAT
      =================================================== */

      if (
        format !== "pdf" &&
        format !== "word"
      ) {
        throw new Error(
          "Unsupported download format."
        );
      }

      const apiFormat =
        DOWNLOAD_FORMATS[format];

      /* ===================================================
         CHECK INTERNET CONNECTION
      =================================================== */

      if (navigator.onLine === false) {
        throw new Error(
          "You are offline. Reconnect and try again."
        );
      }

      /* ===================================================
         RESOLVE CV ID
      =================================================== */

      const providerCVId =
        cv?._id || cv?.id;

      const queryCVId =
        new URLSearchParams(
          window.location.search
        ).get("cvId");

      currentCVId = String(
        requestedCVId ||
          providerCVId ||
          queryCVId ||
          ""
      );

      if (
        !/^[a-fA-F0-9]{24}$/.test(
          currentCVId
        )
      ) {
        throw new Error(
          "CV ID missing or invalid. Please reload your CV."
        );
      }

      /* ===================================================
         VERIFY SUBSCRIPTION
      =================================================== */

      stage("authorizing");

      const useExistingPreview =
        Boolean(cvRef?.current) &&
        Boolean(cv) &&
        String(
          providerCVId || queryCVId
        ) === currentCVId;

      /*
        Success page already verifies access.

        My CVs dashboard verifies access
        before preparing the document.
      */

      if (
        !useExistingPreview ||
        hasAccess !== true
      ) {
        await verifyDownloadAccess();
      }

      /* ===================================================
         PREPARE CV DATA
      =================================================== */

      stage("preparing");

      let selectedCV;

      let previewElement = null;

      if (useExistingPreview) {
        /* ===============================================
           SUCCESS PAGE
        =============================================== */

        selectedCV = cv;

        previewElement = cvRef.current;
      } else {
        /* ===============================================
           MY CVS DASHBOARD
        =============================================== */

        if (
          format === "pdf" &&
          typeof renderPreview !== "function"
        ) {
          throw new Error(
            "CV template renderer is unavailable."
          );
        }

        const fetchedCV = await fetchCV(
          currentCVId
        );

        selectedCV = normalizeCV(
          fetchedCV
        );

        if (
          typeof renderPreview === "function"
        ) {
          if (!mounted.current) {
            throw new Error(
              "Download page is no longer available."
            );
          }

          /*
            Render the original CV template
            outside the visible workspace.
          */

          flushSync(() => {
            setExportCV(selectedCV);
          });

          previewElement =
            hiddenPreviewRef.current;
        }
      }

      /* ===================================================
         VALIDATE CV DATA
      =================================================== */

      if (!selectedCV) {
        throw new Error(
          "Unable to prepare your CV."
        );
      }

      /* ===================================================
         WAIT FOR ORIGINAL CV PREVIEW
      =================================================== */

      if (previewElement) {
        await waitForPreview(
          previewElement
        );
      }

      if (
        format === "pdf" &&
        !previewElement
      ) {
        throw new Error(
          "CV preview could not be prepared."
        );
      }

      /* ===================================================
         IMPORT EXISTING DOWNLOAD ENGINE
      =================================================== */

      const engine = await import(
        "./cvExport"
      );

      const generate =
        format === "pdf"
          ? engine.generatePDF
          : engine.generateWord;

      if (typeof generate !== "function") {
        throw new Error(
          `${label} generation is unavailable.`
        );
      }

      /* ===================================================
         CHECK COMPONENT IS STILL AVAILABLE
      =================================================== */

      if (!mounted.current) {
        throw new Error(
          "Download page is no longer available."
        );
      }

      /* ===================================================
         AUTHORIZE DOWNLOAD

         Backend format:
         PDF  -> PDF
         Word -> DOCX

         Server-side download limit is preserved.
      =================================================== */

      stage("authorizing");

      await downloadRequest("PUT", {
        cvId: currentCVId,
        format: apiFormat,
      });

      /* ===================================================
         GENERATE FILE
      =================================================== */

      stage("generating");

      const result = await generate({
        cv: selectedCV,
        previewElement,
      });

      if (!result?.success) {
        throw new Error(
          `Unable to generate ${label}. Please try again.`
        );
      }

      started = true;

      /* ===================================================
         SAVE DOWNLOAD HISTORY

         Backend accepts PDF, DOCX or JPEG.
         Never send "word" as the API format.
      =================================================== */

      stage("history");

      await downloadRequest("POST", {
        cvId: currentCVId,
        format: apiFormat,
        fileSize: result.fileSize,
      });

      /* ===================================================
         SUCCESS NOTIFICATION
      =================================================== */

      notify(
        `${label} download started.`,
        "success"
      );
    } catch (error) {
      /* ===================================================
         ERROR NOTIFICATION
      =================================================== */

      if (started) {
        notify(
          `${label} download started, but history could not be saved. ${
            error.message ||
            "Please try again later."
          }`,
          "warning"
        );
      } else if (
        error.code === "DOWNLOAD_LIMIT_REACHED"
      ) {
        notify(
          error.message ||
            "You have reached your download limit.",
          "warning"
        );
      } else {
        notify(
          error.message ||
            `Unable to download ${label}. Please try again.`,
          "error"
        );
      }
    } finally {
      /* ===================================================
         CLEANUP
      =================================================== */

      lock.current = false;

      if (mounted.current) {
        setOperation(null);
        setExportCV(null);
      }
    }
  };

  /* =======================================================
     PROVIDER UI
  ======================================================= */

  return (
    <DownloadContext.Provider
      value={{
        operation,
        download,
      }}
    >
      {children}

      {/* ===============================================
          OFF-SCREEN ORIGINAL CV PREVIEW

          Used by My CVs dashboard.
          Does not affect visible page layout.
      =============================================== */}

      {exportCV &&
        typeof renderPreview === "function" &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              left: "-10000px",
              top: "0",
              width: "794px",
              pointerEvents: "none",
              background: "#ffffff",
            }}
          >
            <div
              ref={hiddenPreviewRef}
              id="qorliq-cv-pdf"
              style={{
                width: "794px",
                minWidth: "794px",
                maxWidth: "794px",
                minHeight: "1123px",
                background: "#ffffff",
                color: "#0f172a",
                margin: 0,
                padding: 0,
              }}
            >
              {renderPreview(exportCV)}
            </div>
          </div>,

          document.body
        )}

      {/* ===============================================
          PROFESSIONAL DOWNLOAD NOTIFICATION
      =============================================== */}

      <DownloadNotification
        notice={notice}
        onDismiss={dismissNotice}
      />
    </DownloadContext.Provider>
  );
}

/* =========================================================
   REUSABLE DOWNLOAD BUTTON
========================================================= */

function DownloadButton({
  format,
  cvId,
  className,
  children,
  disabled = false,
  title,
  ...props
}) {
  const reduceMotion =
    useReducedMotion();

  const context = useContext(
    DownloadContext
  );

  if (!context) {
    throw new Error(
      "Download buttons must be inside DownloadProvider."
    );
  }

  const {
    operation,
    download,
  } = context;

  const busy =
    Boolean(operation);

  const active =
    operation?.format === format &&
    (
      !cvId ||
      String(operation?.cvId) ===
        String(cvId)
    );

  const Icon =
    format === "pdf"
      ? FileDown
      : FileText;

  const label =
    format === "pdf"
      ? "PDF"
      : "MS Word";

  /* =======================================================
     BUTTON STATUS TEXT
  ======================================================= */

  const text = !active
    ? `Download ${label}`
    : operation.phase === "authorizing"
      ? "Checking access..."
      : operation.phase === "preparing"
        ? "Preparing CV..."
        : operation.phase === "history"
          ? "Saving history..."
          : `Preparing ${label}...`;

  /* =======================================================
     DEFAULT SUCCESS PAGE DESIGN
  ======================================================= */

  const defaultClassName = `
    inline-flex
    min-h-12
    min-w-0
    flex-1

    cursor-pointer

    items-center
    justify-center

    gap-2

    rounded-xl

    px-3
    py-3

    text-[12px]
    font-semibold

    transition-colors

    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-accent

    disabled:cursor-not-allowed
    disabled:opacity-60

    md:w-auto
    md:flex-none
    md:px-4

    ${
      format === "pdf"
        ? `
          bg-[#07183F]
          text-white

          dark:bg-accent
          dark:text-[#07183F]
        `
        : `
          border
          border-border-strong

          bg-background

          text-text-primary

          hover:border-accent
        `
    }
  `;

  /* =======================================================
     BUTTON UI
  ======================================================= */

  return (
    <motion.button
      {...props}

      type="button"

      title={title || text}

      onClick={() =>
        download(format, cvId)
      }

      disabled={busy || disabled}

      aria-busy={active}

      whileHover={
        reduceMotion ||
        busy ||
        disabled
          ? undefined
          : { y: -2 }
      }

      whileTap={
        reduceMotion ||
        busy ||
        disabled
          ? undefined
          : { scale: 0.985 }
      }

      transition={{
        duration: 0.18,
      }}

      className={
        className ||
        defaultClassName
      }
    >
      {active ? (
        <>
          <LoaderCircle
            size={17}
            className="
              shrink-0
              animate-spin
            "
            aria-hidden="true"
          />

          <span className="truncate">
            {text}
          </span>
        </>
      ) : children ? (
        children
      ) : (
        <>
          <Icon
            size={17}
            className="shrink-0"
            aria-hidden="true"
          />

          <span className="truncate">
            {text}
          </span>
        </>
      )}
    </motion.button>
  );
}

/* =========================================================
   PDF DOWNLOAD BUTTON
========================================================= */

export default function DownloadPDF(props) {
  return (
    <DownloadButton
      {...props}
      format="pdf"
    />
  );
}

/* =========================================================
   MS WORD DOWNLOAD BUTTON
========================================================= */

export function DownloadWord(props) {
  return (
    <DownloadButton
      {...props}
      format="word"
    />
  );
}