"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck } from "lucide-react";

import PasswordResetShell from "@/components/login/PasswordResetShell";
import { isValidEmail } from "@/lib/passwordResetValidation";

const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-border bg-background px-4 text-[14px] text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      setMessage({ type: "error", text: "Enter a valid email address." });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to process your request.");
      }

      setMessage({
        type: "success",
        text: result.message,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to process your request. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PasswordResetShell
      title="Forgot your password?"
      description="Enter the email address linked to your account. If it exists, we’ll send you a secure reset link."
    >
      <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
        <div>
          <label
            htmlFor="reset-email"
            className="text-[12px] font-semibold text-text-primary"
          >
            Email address
          </label>
          <input
            id="reset-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            disabled={submitting || message?.type === "success"}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
            placeholder="you@example.com"
          />
        </div>

        {message && (
          <div
            role={message.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${
              message.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            {message.type === "success" && (
              <MailCheck size={18} className="mb-1" aria-hidden="true" />
            )}
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || message?.type === "success"}
          className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#07183F] px-4 text-[13px] font-semibold text-white transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-65 dark:bg-accent dark:text-[#07183F]"
        >
          {submitting ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <span>Send reset link</span>
          )}
          {submitting ? (
            <span>Sending...</span>
          ) : (
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          )}
        </button>
      </form>

      <Link
        href="/login"
        className="mt-6 inline-flex min-h-10 items-center gap-2 text-[13px] font-semibold text-text-secondary transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to sign in
      </Link>
    </PasswordResetShell>
  );
}
