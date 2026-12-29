"use client";

import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1];

// Same heading sizes as the other dashboard pages.
const headingSize = {
  hero: { fontSize: "clamp(2.0625rem, 1.6rem + 2vw, 2.875rem)", lineHeight: 1.2 },
  popup: { fontSize: "clamp(1.375rem, 1.25rem + 0.6vw, 1.625rem)", lineHeight: 1.3 },
  panel: { fontSize: "clamp(1.1875rem, 1.1rem + 0.3vw, 1.3125rem)", lineHeight: 1.35 },
};

const controlClass =
  "block h-12 w-full min-w-0 rounded-xl border border-[var(--qd-border-strong)] bg-[var(--qd-surface)] px-4 text-sm text-[var(--qd-text-primary)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[var(--qd-text-muted)] focus:border-[var(--qd-accent)] focus:ring-[3px] focus:ring-[var(--qd-accent)]/10 disabled:cursor-not-allowed disabled:opacity-55";

const primaryClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--qd-primary)] px-5 py-3 text-sm font-semibold transition-[background-color,transform,box-shadow] duration-200 hover:bg-[var(--qd-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--qd-accent)] disabled:cursor-not-allowed disabled:opacity-60";

function Spinner() {
  return <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />;
}

function FormField({ label, htmlFor, help, children, required = false }) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="mb-2.5 block text-sm font-semibold text-[var(--qd-text-primary)]">
        {label}{required && <span className="ml-1 text-red-500" aria-hidden="true">*</span>}
      </label>
      {children}
      {help && <p id={`${htmlFor}-help`} className="mt-2 text-sm leading-5 text-[var(--qd-text-muted)]">{help}</p>}
    </div>
  );
}

function SettingsHero({ reducedMotion }) {
  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.55, ease: EASE }}
      className="relative isolate overflow-hidden rounded-[22px] border border-[var(--qd-border)] bg-[var(--qd-surface)] shadow-sm"
    >
      <div className="grid min-w-0 grid-cols-1 items-center gap-7 px-5 py-8 sm:px-9 sm:py-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(220px,.75fr)] lg:px-11">
        <div className="relative z-10 min-w-0">
          <div className="mb-5 inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--qd-background-soft)] text-[var(--qd-accent)]"><UserRound size={16} /></span>
            <span className="text-[11px] font-semibold uppercase tracking-[.13em] text-[var(--qd-text-secondary)]">Account workspace</span>
          </div>
          <h1 style={headingSize.hero} className="max-w-[630px] font-semibold tracking-[-0.035em] text-[var(--qd-text-primary)]">
            Your account, <span className="text-[var(--qd-accent)]">your control.</span>
          </h1>
          <p className="mt-4 max-w-[510px] text-[14px] leading-[1.85] text-[var(--qd-text-secondary)]">
            Keep your sign-in details up to date and manage access to your QORLIQ CV workspace, securely and confidently.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--qd-border)] bg-[var(--qd-background-soft)] px-3.5 text-xs font-medium text-[var(--qd-text-secondary)]">
              <ShieldCheck size={16} className="text-[var(--qd-accent)]" /> Secure account settings
            </span>
            <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[var(--qd-text-primary)] hover:text-[var(--qd-accent)] focus-visible:outline-2 focus-visible:outline-[var(--qd-accent)]">
              Back to dashboard <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div aria-hidden="true" className="relative mx-auto hidden h-[225px] w-full max-w-[300px] lg:block">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 30, rotate: -8 }}
            animate={{ opacity: 1, y: 0, rotate: -7 }}
            transition={{ duration: reducedMotion ? 0 : .7, ease: EASE }}
            className="absolute left-[9%] top-[17%] h-[166px] w-[150px] rounded-2xl border border-[var(--qd-border)] bg-[var(--qd-background-soft)] shadow-md"
          >
            <div className="p-5"><div className="h-3 w-20 rounded bg-[var(--qd-border-strong)]" /><div className="mt-4 h-2 w-full rounded bg-[var(--qd-border)]" /><div className="mt-2 h-2 w-3/4 rounded bg-[var(--qd-border)]" /></div>
          </motion.div>
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 28, rotate: 7 }}
            animate={{ opacity: 1, y: 0, rotate: 6 }}
            transition={{ duration: reducedMotion ? 0 : .75, delay: reducedMotion ? 0 : .12, ease: EASE }}
            className="absolute right-[9%] top-[5%] flex h-[190px] w-[154px] flex-col items-center justify-center rounded-2xl border border-[var(--qd-border)] bg-[var(--qd-surface)] shadow-[0_16px_40px_rgba(5,18,42,.12)]"
          >
            <motion.div animate={reducedMotion ? undefined : { y: [0, -5, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="flex flex-col items-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--qd-background-soft)] text-[var(--qd-accent)]"><LockKeyhole size={30} strokeWidth={1.6} /></div>
              <div className="mt-4 h-2.5 w-20 rounded bg-[var(--qd-text-primary)]/20" /><div className="mt-2 h-2 w-12 rounded bg-[var(--qd-border-strong)]" />
            </motion.div>
          </motion.div>
          <motion.div initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reducedMotion ? 0 : .65, duration: .4 }} className="absolute bottom-1 left-[2%] flex items-center gap-2 rounded-xl border border-[var(--qd-border)] bg-[var(--qd-surface)] px-3 py-2.5 shadow-lg">
            <CheckCircle2 size={17} className="text-emerald-500" /><span className="text-[11px] font-semibold text-[var(--qd-text-primary)]">Your account, protected</span>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}

export default function AccountSettingsPage() {
  const reducedMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [redirectError, setRedirectError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [message, setMessage] = useState(null);
  const submittingRef = useRef(false);

  function showError(text) { setMessage({ type: "error", text }); }

  // A successful update does NOT log the user out immediately.
  // The user first acknowledges the success popup, then we sign out.
  async function handleSuccessOkay() {
    if (redirecting) return;
    setRedirecting(true);
    setRedirectError("");

    try {
      await signOut({ redirect: false });
      window.location.assign("/login");
    } catch {
      setRedirecting(false);
      setRedirectError("We couldn't complete sign-out. Please check your connection and tap OK to try again.");
    }
  }


  async function handleLogout() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoggingOut(true);
    setMessage(null);
    try {
      await signOut({ redirect: false });
      window.location.assign("/login");
    } catch {
      showError("Unable to log out. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setLoggingOut(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current || saved) return;
    setMessage(null);
    if (!email.trim() && !password) { showError("Enter an email or new password to update."); return; }
    if (!currentPassword) { showError("Enter your current password."); return; }
    if (password && password.length < 8) { showError("Your new password must contain at least 8 characters."); return; }
    if (password && !/[A-Z]/.test(password)) { showError("Your new password must contain at least one uppercase letter."); return; }
    if (password && !/[0-9]/.test(password)) { showError("Your new password must contain at least one number."); return; }
    if (password && new TextEncoder().encode(password).length > 72) { showError("Your new password must not exceed 72 bytes."); return; }
    if (password !== confirmPassword) { showError("Passwords do not match."); return; }
    if (!navigator.onLine) { showError("You are offline. Connect to the internet and try again."); return; }

    submittingRef.current = true;
    setSaving(true);
    try {
      const response = await fetch("/api/user/access", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), currentPassword, password, confirmPassword }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        showError(data?.message || (response.status === 401 ? "Your session has expired. Please sign in again." : "Unable to update your account. Please try again."));
        return;
      }
      setSaved(true);
      setEmail("");
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      // Keep the account page visible until the success popup is acknowledged.
      setRedirectError("");

    } catch {
      showError("Unable to confirm the update. Check your connection before trying again.");
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <main className="w-full min-w-0 pb-10 text-[var(--qd-text-primary)]">
      <div className="mx-auto w-full max-w-[1480px] space-y-7 lg:space-y-8">
        <SettingsHero reducedMotion={reducedMotion} />
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : .5, delay: reducedMotion ? 0 : .12, ease: EASE }} className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_285px] xl:items-start">
          <section aria-labelledby="account-details-title" className="min-w-0 overflow-hidden rounded-[18px] border border-[var(--qd-border)] bg-[var(--qd-surface)] shadow-sm">
            <div className="flex items-center gap-3 border-b border-[var(--qd-border)] px-5 py-5 sm:px-7">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--qd-background-soft)] text-[var(--qd-accent)]"><UserRound size={20} /></span>
              <div className="min-w-0"><h2 id="account-details-title" style={headingSize.panel} className="font-semibold tracking-[-.025em] text-[var(--qd-text-primary)]">Account details</h2><p className="mt-1 text-sm leading-5 text-[var(--qd-text-secondary)]">Update your login details securely.</p></div>
            </div>
            <form onSubmit={handleSubmit} aria-busy={saving} className="p-5 sm:p-7">
              <fieldset disabled={saving || loggingOut || saved} className="min-w-0 space-y-7">
                <legend className="sr-only">Update your login details</legend>
                <div>
                  <div className="mb-5 flex items-center gap-2.5"><Mail size={17} className="text-[var(--qd-accent)]" /><h3 className="text-base font-semibold text-[var(--qd-text-primary)]">Email address</h3></div>
                  <FormField label="New email address" htmlFor="email" help="Leave blank to keep your existing email address.">
                    <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="Enter your new email address" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} aria-describedby="email-help" className={controlClass} />
                  </FormField>
                </div>
                <div className="border-t border-[var(--qd-border)] pt-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5"><KeyRound size={17} className="text-[var(--qd-accent)]" /><h3 className="text-base font-semibold text-[var(--qd-text-primary)]">Password settings</h3></div>
                    <button type="button" onClick={() => setShowPassword((previous) => !previous)} aria-pressed={showPassword} className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold text-[var(--qd-accent)] transition-colors hover:bg-[var(--qd-background-soft)] focus-visible:outline-2 focus-visible:outline-[var(--qd-accent)] disabled:opacity-50">
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}{showPassword ? "Hide passwords" : "Show passwords"}
                    </button>
                  </div>
                  <FormField label="Current password" htmlFor="current-password" required help="Required when changing your email or password.">
                    <input id="current-password" name="currentPassword" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your current password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required aria-describedby="current-password-help" className={controlClass} />
                  </FormField>
                  <div className="mt-5 grid min-w-0 gap-5 sm:grid-cols-2">
                    <FormField label="New password" htmlFor="password">
                      <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Minimum 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required={Boolean(confirmPassword)} aria-describedby="password-help" className={controlClass} />
                    </FormField>
                    <FormField label="Confirm new password" htmlFor="confirm-password">
                      <input id="confirm-password" name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} required={Boolean(password)} aria-describedby="password-help" className={controlClass} />
                    </FormField>
                  </div>
                  <p id="password-help" className="mt-3 text-sm leading-5 text-[var(--qd-text-muted)]">Use at least 8 characters with one uppercase letter and one number. Leave both new password fields blank to keep your existing password.</p>
                </div>
              </fieldset>
              <AnimatePresence mode="wait">
                {message && (
                  <motion.div key={`${message.type}:${message.text}`} initial={reducedMotion ? false : { opacity: 0, y: -7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: reducedMotion ? 0 : .2 }} role={message.type === "error" ? "alert" : "status"} className={`mt-6 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm leading-6 ${message.type === "success" ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400"}`}>
                    {message.type === "success" ? <CheckCircle2 className="mt-0.5 shrink-0" size={17} /> : <CircleAlert className="mt-0.5 shrink-0" size={17} />}
                    <span className="min-w-0 break-words">{message.text}</span>
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="mt-7 flex flex-col gap-4 border-t border-[var(--qd-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 text-sm leading-5 text-[var(--qd-text-muted)]"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-[var(--qd-accent)]" /><span>You will need to sign in again after saving changes.</span></div>
                <motion.button whileTap={reducedMotion ? undefined : { scale: .98 }} type="submit" disabled={saving || loggingOut || saved} className={`${primaryClass} w-full sm:w-auto`} style={{ color: "var(--qd-background)" }}>
                  {saving ? <><Spinner />Saving...</> : saved ? <><CheckCircle2 size={17} />Changes saved</> : <><ShieldCheck size={17} />Save changes</>}
                </motion.button>
              </div>
            </form>
            <div className="flex flex-col gap-4 border-t border-[var(--qd-border)] bg-[var(--qd-background-soft)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div className="flex min-w-0 items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--qd-border)] bg-[var(--qd-surface)] text-[var(--qd-text-secondary)]"><LogOut size={18} /></span><div><h3 className="text-base font-semibold text-[var(--qd-text-primary)]">Log out</h3><p className="mt-1 text-sm leading-5 text-[var(--qd-text-secondary)]">Sign out of your account on this device.</p></div></div>
              <button type="button" onClick={handleLogout} disabled={saving || loggingOut} aria-busy={loggingOut} className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--qd-border-strong)] bg-[var(--qd-surface)] px-5 text-base font-semibold text-[var(--qd-text-primary)] transition-colors hover:bg-[var(--qd-surface-hover,var(--qd-background-muted))] focus-visible:outline-2 focus-visible:outline-[var(--qd-accent)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                {loggingOut ? <Spinner /> : <LogOut size={16} />}{loggingOut ? "Logging out..." : "Log out"}
              </button>
            </div>
          </section>
          <aside aria-label="Account security information" className="min-w-0 space-y-4 xl:sticky xl:top-6">
            <div className="rounded-[18px] border border-[var(--qd-border)] bg-[var(--qd-surface)] p-5 shadow-sm sm:p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--qd-background-soft)] text-[var(--qd-accent)]"><ShieldCheck size={21} /></div>
              <h2 style={headingSize.panel} className="mt-5 font-semibold tracking-[-.025em] text-[var(--qd-text-primary)]">Security first</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--qd-text-secondary)]">Your current password is required to authorize updates to your account details.</p>
              <div className="mt-5 space-y-3 border-t border-[var(--qd-border)] pt-5 text-sm text-[var(--qd-text-secondary)]">
                <div className="flex items-center gap-2.5"><CheckCircle2 size={16} className="shrink-0 text-[var(--qd-accent)]" />Current password verification</div>
                <div className="flex items-center gap-2.5"><CheckCircle2 size={16} className="shrink-0 text-[var(--qd-accent)]" />Strong password rules</div>
                <div className="flex items-center gap-2.5"><CheckCircle2 size={16} className="shrink-0 text-[var(--qd-accent)]" />Sign in again after updates</div>
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--qd-border)] bg-[var(--qd-background-soft)] p-5 sm:p-6"><div className="flex items-center gap-2.5"><FileText size={17} className="text-[var(--qd-accent)]" /><h3 className="text-base font-semibold text-[var(--qd-text-primary)]">Your CV workspace</h3></div><p className="mt-2.5 text-sm leading-6 text-[var(--qd-text-secondary)]">Your CVs and download history remain accessible from the dashboard.</p><Link href="/dashboard/cvs" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--qd-accent)] hover:underline">Manage My CVs <ArrowRight size={15} /></Link></div>
          </aside>
        </motion.div>
      </div>
      <AnimatePresence>
        {saved && (
          <AccountUpdatedPopup
            reducedMotion={reducedMotion}
            redirecting={redirecting}
            redirectError={redirectError}
            onOkay={handleSuccessOkay}
          />
        )}
      </AnimatePresence>
    </main>
  );
}


/* ============================================================
   ACCOUNT UPDATED SUCCESS POPUP
   Desktop: centered, softly scaled modal
   Mobile: smooth bottom-to-top sheet
   Inherits the dashboard's existing --qd-* theme variables.
============================================================ */
function AccountUpdatedPopup({ reducedMotion, redirecting, redirectError, onOkay }) {
  const okayRef = useRef(null);

  useEffect(() => {
    const before = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    okayRef.current?.focus();

    const keepFocusInside = (event) => {
      // This dialog has one focusable action: OK.
      if (event.key === "Tab") {
        event.preventDefault();
        okayRef.current?.focus();
      }
    };
    document.addEventListener("keydown", keepFocusInside);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keepFocusInside);
      before?.focus?.();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.25 }}
      className="fixed inset-0 z-[250] flex items-end justify-center bg-[#06132c]/65 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-success-title"
        aria-describedby="account-success-description"
        initial={reducedMotion ? false : { opacity: 0, y: 90, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 40, scale: 0.98 }}
        transition={{ duration: reducedMotion ? 0 : 0.42, ease: EASE }}
        className="relative w-full max-w-[450px] overflow-hidden rounded-t-[24px] border border-[var(--qd-border)] bg-[var(--qd-surface)] px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-9 shadow-[0_26px_80px_rgba(0,0,0,.24)] sm:rounded-[20px] sm:px-8 sm:py-8"
      >
        <div aria-hidden="true" className="absolute left-1/2 top-3 h-1 w-10 -translate-x-1/2 rounded-full bg-[var(--qd-border-strong)] sm:hidden" />
        <motion.div
          initial={reducedMotion ? false : { scale: 0.75, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: reducedMotion ? 0 : 0.14, duration: reducedMotion ? 0 : 0.35, ease: EASE }}
          className="flex h-14 w-14 items-center justify-center rounded-[16px] border border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
        >
          <CheckCircle2 size={30} strokeWidth={1.8} aria-hidden="true" />
        </motion.div>

        <h2 id="account-success-title" style={headingSize.popup} className="mt-5 font-semibold tracking-[-0.03em] text-[var(--qd-text-primary)]">
          Account updated successfully!
        </h2>
        <p id="account-success-description" className="mt-3 text-[13px] leading-[1.8] text-[var(--qd-text-secondary)]">
          Your account details have been saved. Click <strong className="font-semibold text-[var(--qd-text-primary)]">OK</strong> to securely sign out and go to the login page.
        </p>

        <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-[var(--qd-border)] bg-[var(--qd-background-soft)] px-3.5 py-3">
          <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--qd-accent)]" aria-hidden="true" />
          <span className="text-xs leading-5 text-[var(--qd-text-secondary)]">For your security, please sign in again using your updated credentials.</span>
        </div>

        {redirectError && (
          <div role="alert" className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-3 text-xs leading-5 text-red-500">
            {redirectError}
          </div>
        )}

        <motion.button
          ref={okayRef}
          type="button"
          onClick={onOkay}
          disabled={redirecting}
          whileTap={reducedMotion || redirecting ? undefined : { scale: 0.98 }}
          className={`${primaryClass} mt-7 w-full`}
          style={{ color: "var(--qd-background)" }}
        >
          {redirecting ? (
            <><Spinner /> Redirecting...</>
          ) : (
            <>OK <ArrowRight size={17} strokeWidth={1.9} /></>
          )}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}
