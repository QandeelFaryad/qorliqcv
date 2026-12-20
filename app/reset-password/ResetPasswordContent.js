"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  X,
  XCircle,
} from "lucide-react";

import PasswordResetShell from "@/components/login/PasswordResetShell";

import {
  getPasswordValidationError,
} from "@/lib/passwordResetValidation";

/* =========================================================
   INPUT STYLE — ORIGINAL DESIGN
========================================================= */

const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-border bg-background px-4 text-[14px] text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60";

/* =========================================================
   NOTIFICATION COMPONENT

   EXACT SAME DESIGN AS LOGIN PAGE

   MOBILE: TOP CENTER
   DESKTOP: TOP RIGHT

   - Smooth entrance
   - Smooth exit
   - Auto-dismiss
   - Manual close
   - Same colors and typography
========================================================= */

function Notice({
  notice,
  onClose,
}) {
  const [visible, setVisible] =
    useState(false);

  useEffect(() => {
    if (!notice) return;

    setVisible(false);

    const enter = requestAnimationFrame(
      () => setVisible(true)
    );

    const leave = setTimeout(
      () => setVisible(false),
      4700
    );

    const remove = setTimeout(
      onClose,
      5000
    );

    return () => {
      cancelAnimationFrame(enter);
      clearTimeout(leave);
      clearTimeout(remove);
    };
  }, [notice, onClose]);

  if (!notice) return null;

  const success =
    notice.type === "success";

  return (
    <div
      role={success ? "status" : "alert"}
      aria-live={success ? "polite" : "assertive"}
      aria-atomic="true"
      className="
        pointer-events-none
        fixed inset-x-0 top-3 z-[100]
        flex justify-center px-3
        sm:top-5 sm:justify-end sm:px-6
      "
    >
      <div
        className={`
          qorliq-notice-enter

          pointer-events-auto

          flex
          w-full
          max-w-[410px]

          items-start
          gap-3

          rounded-2xl
          border

          px-4
          py-3.5

          shadow-[0_20px_55px_rgba(15,23,42,0.18)]

          transition-all
          duration-300
          ease-out

          motion-reduce:transition-none

          ${
            visible
              ? "translate-y-0 opacity-100"
              : "-translate-y-4 opacity-0"
          }

          ${
            success
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }
        `}
      >
        {/* NOTIFICATION ICON */}

        {success ? (
          <CheckCircle2
            size={21}
            className="
              mt-0.5
              shrink-0
              text-emerald-600
            "
            aria-hidden="true"
          />
        ) : (
          <XCircle
            size={21}
            className="
              mt-0.5
              shrink-0
              text-red-600
            "
            aria-hidden="true"
          />
        )}

        {/* NOTIFICATION CONTENT */}

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold">
            {success
              ? "Success"
              : "Something went wrong"}
          </p>

          <p
            className="
              mt-0.5
              break-words
              text-[13px]
              leading-relaxed
            "
          >
            {notice.message}
          </p>
        </div>

        {/* DISMISS BUTTON */}

        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={onClose}
          className="
            flex
            h-7
            w-7
            shrink-0

            cursor-pointer

            items-center
            justify-center

            rounded-lg

            transition-colors

            hover:bg-black/5

            focus-visible:outline-2
            focus-visible:outline-current
          "
        >
          <X
            size={16}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   RESET PASSWORD CONTENT
========================================================= */

export default function ResetPasswordContent() {
  /* =====================================================
     REFS
  ===================================================== */

  const tokenCaptured = useRef(false);

  const noticeIdRef = useRef(0);

  const submissionLockRef = useRef(false);

  /* =====================================================
     STATES
  ===================================================== */

  const [token, setToken] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    message,
    setMessage,
  ] = useState(null);

  const [
    notice,
    setNotice,
  ] = useState(null);

  /* =====================================================
     NOTIFICATION FUNCTIONS
  ===================================================== */

  const notify = useCallback(
    (message, type = "error") => {
      noticeIdRef.current += 1;

      setNotice({
        id: noticeIdRef.current,
        message,
        type,
      });
    },
    []
  );

  const dismissNotice = useCallback(
    () => setNotice(null),
    []
  );

  /* =====================================================
     CAPTURE RESET TOKEN

     SECURITY:
     Remove token from browser URL after capturing.
  ===================================================== */

  useEffect(() => {
    if (tokenCaptured.current) return;

    tokenCaptured.current = true;

    const resetToken =
      new URLSearchParams(
        window.location.hash.slice(1)
      ).get("token") || "";

    setToken(resetToken);

    if (resetToken) {
      window.history.replaceState(
        null,
        "",
        "/reset-password"
      );
    }
  }, []);

  /* =====================================================
     RESET PASSWORD SUBMISSION
  ===================================================== */

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      submitting ||
      submissionLockRef.current
    ) {
      return;
    }

    /* ===============================================
       PASSWORD VALIDATION
    =============================================== */

    const passwordError =
      getPasswordValidationError(password);

    if (passwordError) {
      notify(passwordError);
      return;
    }

    /* ===============================================
       CONFIRM PASSWORD
    =============================================== */

    if (password !== confirmPassword) {
      notify(
        "Your passwords do not match."
      );

      return;
    }

    /* ===============================================
       RESET TOKEN
    =============================================== */

    if (!token) {
      notify(
        "This reset link is invalid or has expired. Request a new one."
      );

      return;
    }

    /* ===============================================
       START SUBMISSION
    =============================================== */

    submissionLockRef.current = true;

    setSubmitting(true);

    setMessage(null);

    dismissNotice();

    try {
      const response = await fetch(
        "/api/auth/reset-password",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            token,
            password,
            confirmPassword,
          }),
        }
      );

      const result = await response
        .json()
        .catch(() => ({}));

      /* =============================================
         API ERROR
      ============================================= */

      if (
        !response.ok ||
        result.success === false
      ) {
        throw new Error(
          result.error ||
            result.message ||
            "Unable to reset your password."
        );
      }

      /* =============================================
         SUCCESS
      ============================================= */

      setMessage({
        type: "success",

        text:
          result.message ||
          "Your password has been updated successfully.",
      });

      setPassword("");

      setConfirmPassword("");

      setToken("");

      dismissNotice();
    } catch (error) {
      console.error(
        "Reset password error:",
        error
      );

      notify(
        error instanceof Error
          ? error.message
          : "Unable to reset your password. Please try again."
      );
    } finally {
      submissionLockRef.current = false;

      setSubmitting(false);
    }
  }

  /* =====================================================
     FORM STATUS
  ===================================================== */

  const completed =
    message?.type === "success";

  const formDisabled =
    submitting || completed;

  /* =====================================================
     PAGE RENDER
  ===================================================== */

  return (
    <>
      {/* ===============================================
          SAME LOGIN PAGE NOTIFICATION
      =============================================== */}

      <Notice
        key={notice?.id ?? "empty"}
        notice={notice}
        onClose={dismissNotice}
      />

      {/* ===============================================
          PASSWORD RESET PAGE
      =============================================== */}

      <PasswordResetShell
        title={
          completed
            ? "Password updated"
            : "Choose a new password"
        }
        description={
          completed
            ? "Your password has been changed securely. Sign in with your new password."
            : "Create a strong password for your QORLIQ CV account."
        }
      >
        {completed ? (
          /* =============================================
             SUCCESS STATE
          ============================================= */

          <div className="mt-7">
            <div
              role="status"
              className="
                flex
                items-start
                gap-3

                rounded-xl

                border
                border-emerald-200

                bg-emerald-50

                px-4
                py-3

                text-[13px]
                leading-relaxed
                text-emerald-900
              "
            >
              <CheckCircle2
                size={19}
                className="
                  mt-0.5
                  shrink-0
                  text-emerald-600
                "
                aria-hidden="true"
              />

              {message.text}
            </div>

            {/* CONTINUE TO LOGIN */}

            <Link
              href="/login"
              className="
                group
                mt-5

                flex
                h-12
                w-full

                items-center
                justify-center
                gap-2

                rounded-xl

                bg-[#07183F]

                px-4

                text-[13px]
                font-semibold
                text-white

                transition-all

                hover:opacity-90

                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-accent

                dark:bg-accent
                dark:text-[#07183F]
              "
            >
              Continue to sign in

              <ArrowRight
                size={16}
                className="
                  transition-transform
                  group-hover:translate-x-1
                "
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : (
          /* =============================================
             RESET PASSWORD FORM
          ============================================= */

          <form
            className="mt-7 space-y-5"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* ===========================================
                NEW PASSWORD
            =========================================== */}

            <div>
              <label
                htmlFor="new-password"
                className="
                  text-[12px]
                  font-semibold
                  text-text-primary
                "
              >
                New password
              </label>

              <div className="relative">
                <input
                  id="new-password"
                  name="new-password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  disabled={formDisabled}
                  value={password}
                  onChange={(event) =>
                    setPassword(
                      event.target.value
                    )
                  }
                  className={`
                    ${inputClass}
                    pr-12
                  `}
                  placeholder="At least 8 characters"
                />

                {/* PASSWORD VISIBILITY */}

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  disabled={formDisabled}
                  onClick={() =>
                    setShowPassword(
                      (value) => !value
                    )
                  }
                  className="
                    absolute
                    right-2
                    top-[16px]

                    flex
                    h-10
                    w-10

                    items-center
                    justify-center

                    rounded-lg

                    text-text-secondary

                    transition-colors

                    hover:text-text-primary

                    focus-visible:outline-2
                    focus-visible:outline-accent

                    disabled:opacity-60
                  "
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              {/* PASSWORD REQUIREMENTS */}

              <p
                className="
                  mt-2
                  text-[12px]
                  leading-relaxed
                  text-text-muted
                "
              >
                Include an uppercase letter,
                a lowercase letter, and a number.
              </p>
            </div>

            {/* ===========================================
                CONFIRM PASSWORD
            =========================================== */}

            <div>
              <label
                htmlFor="confirm-password"
                className="
                  text-[12px]
                  font-semibold
                  text-text-primary
                "
              >
                Confirm new password
              </label>

              <div className="relative">
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  disabled={formDisabled}
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(
                      event.target.value
                    )
                  }
                  className={`
                    ${inputClass}
                    pr-12
                  `}
                  placeholder="Re-enter your new password"
                />

                {/* CONFIRM PASSWORD VISIBILITY */}

                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirmation password"
                      : "Show confirmation password"
                  }
                  aria-pressed={showConfirmPassword}
                  disabled={formDisabled}
                  onClick={() =>
                    setShowConfirmPassword(
                      (value) => !value
                    )
                  }
                  className="
                    absolute
                    right-2
                    top-[16px]

                    flex
                    h-10
                    w-10

                    items-center
                    justify-center

                    rounded-lg

                    text-text-secondary

                    transition-colors

                    hover:text-text-primary

                    focus-visible:outline-2
                    focus-visible:outline-accent

                    disabled:opacity-60
                  "
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* ===========================================
                UPDATE PASSWORD BUTTON
            =========================================== */}

            <button
              type="submit"
              disabled={formDisabled}
              className="
                group

                flex
                h-12
                w-full

                cursor-pointer

                items-center
                justify-center
                gap-2

                rounded-xl

                bg-[#07183F]

                px-4

                text-[13px]
                font-semibold
                text-white

                transition-all

                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-accent

                disabled:cursor-not-allowed
                disabled:opacity-65

                dark:bg-accent
                dark:text-[#07183F]
              "
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                  Updating password...
                </>
              ) : (
                <>
                  Update password

                  <ArrowRight
                    size={16}
                    className="
                      transition-transform
                      group-hover:translate-x-1
                    "
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </form>
        )}

        {/* ===============================================
            BACK TO LOGIN
        =============================================== */}

        <Link
          href="/login"
          className="
            mt-6

            inline-flex
            min-h-10

            items-center
            gap-2

            text-[13px]
            font-semibold
            text-text-secondary

            transition-colors

            hover:text-accent

            focus-visible:outline-2
            focus-visible:outline-accent
          "
        >
          <ArrowLeft
            size={16}
            aria-hidden="true"
          />

          Back to sign in
        </Link>
      </PasswordResetShell>
    </>
  );
}