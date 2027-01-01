"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createPortal, preconnect } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2,
  CreditCard, LoaderCircle, LockKeyhole, ShieldCheck, X,
} from "lucide-react";
import { letterCheckout, letterPlan } from "@/lib/letterPlan";
import { pricingPlans } from "@/lib/pricingPlans";
import PricingHeader from "@/components/pricing/PricingHeader";
import CVBuilderFooter from "@/components/CVBuilderFooter";

// Create the Stripe.js promise only once, outside of React render.
const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;
// Keep the same Elements instance during resize, theme and billing updates.
const TAB_OPTIONS = { layout: { type: "tabs" } };
const MOBILE_OPTIONS = { layout: { type: "accordion", defaultCollapsed: false, spacedAccordionItems: true } };

function useCheckoutDisplay() {
  const [display, setDisplay] = useState(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const sync = () => {
      const dark = Boolean(document.querySelector("html.dark, body.dark, html[data-theme=dark], body[data-theme=dark]"));
      setDisplay(old => old?.dark === dark && old.mobile === media.matches ? old : {dark, mobile:media.matches});
    };
    sync();
    const observer = new MutationObserver(sync);
    for (const node of [document.documentElement, document.body]) {
      observer.observe(node, {attributes:true, attributeFilter:["class","data-theme"]});
    }
    media.addEventListener("change",sync);
    return () => { observer.disconnect(); media.removeEventListener("change",sync); };
  }, []);
  return display;
}

const COUNTRY_OPTIONS = [
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", dialCode: "+44" },
  { code: "US", name: "United States", flag: "🇺🇸", dialCode: "+1" },
  { code: "PK", name: "Pakistan", flag: "🇵🇰", dialCode: "+92" },
  { code: "IN", name: "India", flag: "🇮🇳", dialCode: "+91" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", dialCode: "+971" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", dialCode: "+966" },
  { code: "CA", name: "Canada", flag: "🇨🇦", dialCode: "+1" },
  { code: "AU", name: "Australia", flag: "🇦🇺", dialCode: "+61" },
  { code: "DE", name: "Germany", flag: "🇩🇪", dialCode: "+49" },
  { code: "FR", name: "France", flag: "🇫🇷", dialCode: "+33" },
  { code: "IT", name: "Italy", flag: "🇮🇹", dialCode: "+39" },
  { code: "ES", name: "Spain", flag: "🇪🇸", dialCode: "+34" },
  { code: "IE", name: "Ireland", flag: "🇮🇪", dialCode: "+353" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", dialCode: "+31" },
];

const INITIAL_BILLING = {
  firstName: "", lastName: "", email: "",
  mobileCountryCode: "+44", mobileCountryFlag: "🇬🇧", mobileNumber: "",
  country: "GB", countryName: "United Kingdom", countryFlag: "🇬🇧",
  postalCode: "", addressLine1: "", addressLine2: "", city: "",
};

const REQUIRED_BILLING_KEYS = [
  "firstName", "lastName", "email", "mobileNumber", "country",
  "postalCode", "addressLine1", "city",
];

function hasCompleteBilling(form) {
  return REQUIRED_BILLING_KEYS.every((key) => String(form[key] || "").trim());
}

function getPlanAmountPence(plan) {
  if (!plan) return 0;
  if (typeof plan.amount === "number") return Math.round(plan.amount);
  if (typeof plan.amountPence === "number") return Math.round(plan.amountPence);
  if (typeof plan.priceInPence === "number") return Math.round(plan.priceInPence);
  const amount = Number(String(plan.price || "").replace(/[^\d.]/g, ""));
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

function paymentSuccessUrl({ cvId, template, planId, intentId }) {
  const params = new URLSearchParams();
  if (cvId) params.set("cvId", cvId);
  if (template) params.set("template", template);
  if (planId) params.set("plan", planId);
  if (intentId) params.set("payment_intent", intentId);
  return `/cv-builder/success?${params.toString()}`;
}

function InlineSpinner({ className = "" }) {
  return <LoaderCircle size={18} className={`animate-spin ${className}`} aria-hidden="true" />;
}

function TopNotification({ notice, onDismiss }) {
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDismiss, 5800);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);
  if (!notice) return null;
  const isSuccess = notice.tone === "success";
  return (
    <div className="pointer-events-none fixed inset-x-3 top-4 z-[200] flex justify-center sm:top-6" role="status" aria-live="polite">
      <motion.div initial={{ opacity: 0, y: reduceMotion ? 0 : -14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.3 }} className={`pointer-events-auto flex w-full max-w-[480px] items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-[0_20px_55px_rgba(15,23,42,0.18)] ${isSuccess ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
        {isSuccess ? <CheckCircle2 size={21} className="mt-0.5 shrink-0 text-emerald-600" /> : <AlertCircle size={21} className="mt-0.5 shrink-0 text-red-600" />}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold">{isSuccess ? "Notice" : "Something went wrong"}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed">{notice.message}</p>
        </div>
        <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"><X size={16} /></button>
      </motion.div>
    </div>
  );
}

function PaymentSuccessDialog({ onContinue, isLetter }) {
  const reduceMotion = useReducedMotion();
  // The dialog is only mounted after verified payment, so this responsive
  // initial state does not cause an SSR hydration mismatch.
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches
  );
  const continueRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);

    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    continueRef.current?.focus();
    return () => {
      media.removeEventListener("change", update);
      document.body.style.overflow = oldOverflow;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[210] flex items-end justify-center overflow-hidden sm:items-center sm:px-4 sm:py-8 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-success-title"
      aria-describedby="payment-success-description"
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-[#061747]/60 backdrop-blur-[3px]"
        initial={{ opacity: reduceMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.3 }}
      />

      <motion.div
        initial={
          reduceMotion
            ? { opacity: 1, y: 0, scale: 1 }
            : isMobile
              ? { opacity: 1, y: "100%", scale: 1 }
              : { opacity: 0, y: 14, scale: 0.94 }
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : isMobile
              ? { type: "spring", stiffness: 270, damping: 30, mass: 0.95 }
              : { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 w-full max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[28px] border border-b-0 border-border bg-surface px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-5 text-center shadow-[0_-14px_65px_rgba(7,24,63,0.22)] sm:max-w-[440px] sm:rounded-[26px] sm:border sm:px-9 sm:py-10 sm:shadow-[0_24px_75px_rgba(7,24,63,0.28)]"
      >
        <div aria-hidden="true" className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-border-strong sm:hidden" />
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 ring-[9px] ring-emerald-500/10 dark:bg-emerald-500/10">
          <CheckCircle2 size={39} strokeWidth={1.7} className="text-emerald-600 dark:text-emerald-400" />
        </div>
        <h2 id="payment-success-title" className="mt-5 text-[23px] leading-tight font-semibold tracking-[-0.025em] sm:text-[26px] text-text-primary">
          Payment Successful!
        </h2>
        <p id="payment-success-description" className="mt-3 text-[14px] leading-7 text-text-secondary">
          {isLetter ? "Your cover letter is ready for one download." : "Your purchase is complete. You're all set to create your professional CV."}
        </p>
        <button
          ref={continueRef}
          type="button"
          onClick={onContinue}
          className="mt-8 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#061747] px-5 text-sm font-semibold text-white transition-colors  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:bg-accent dark:text-[#061747]"
        >
          Continue <ArrowRight size={17} />
        </button>
        <p className="mt-4 text-[11px] text-text-muted">
          Payment verified. {isLetter ? "Continue to your cover letter preview." : "Your CV access has been confirmed."}
        </p>
      </motion.div>
    </div>
  );
}

function BillingInput({ label, value, onChange, type = "text", placeholder = "", required = false, autoComplete }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[13px] font-medium text-text-primary">{label}{required && <span className="ml-0.5 text-red-500">*</span>}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} autoComplete={autoComplete}
        className="h-12 sm:h-11 w-full min-w-0 rounded-[9px] border border-border-strong bg-background px-3 text-[16px] sm:text-[15px] text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-accent focus:ring-2 focus:ring-accent/15" />
    </label>
  );
}

function BillingFields({ form, updateField, updateCountry }) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
      <BillingInput label="First name" value={form.firstName} onChange={(value) => updateField("firstName", value)} required autoComplete="given-name" />
      <BillingInput label="Last name" value={form.lastName} onChange={(value) => updateField("lastName", value)} required autoComplete="family-name" />
      <div className="sm:col-span-2"><BillingInput label="Email address" value={form.email} onChange={(value) => updateField("email", value)} type="email" required autoComplete="email" placeholder="you@example.com" /></div>
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[13px] font-medium text-text-primary">Mobile number<span className="ml-0.5 text-red-500">*</span></span>
        <div className="flex h-12 sm:h-11 min-w-0 overflow-hidden rounded-[9px] border border-border-strong bg-background focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
          <span className="flex shrink-0 items-center gap-1.5 border-r border-border px-2.5 text-[13px] text-text-secondary">{form.mobileCountryFlag} {form.mobileCountryCode}</span>
          <input type="tel" value={form.mobileNumber} onChange={(e) => updateField("mobileNumber", e.target.value.replace(/[^\d\s-]/g, ""))} required autoComplete="tel-national" placeholder="Mobile number" className="min-w-0 flex-1 bg-transparent px-3 text-[16px] sm:text-[15px] text-text-primary outline-none placeholder:text-text-muted" />
        </div>
      </label>
      <label className="block min-w-0">
        <span className="mb-1.5 block text-[13px] font-medium text-text-primary">Country<span className="ml-0.5 text-red-500">*</span></span>
        <select value={form.country} onChange={(e) => updateCountry(e.target.value)} className="h-12 sm:h-11 w-full min-w-0 rounded-[9px] border border-border-strong bg-background px-3 text-[16px] sm:text-[15px] text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent/15" required>
          {COUNTRY_OPTIONS.map((country) => <option key={country.code} value={country.code}>{country.flag} {country.name}</option>)}
        </select>
      </label>
      <BillingInput label="Postal code" value={form.postalCode} onChange={(value) => updateField("postalCode", value)} autoComplete="postal-code" required />
      <BillingInput label="City / town" value={form.city} onChange={(value) => updateField("city", value)} autoComplete="address-level2" required />
      <div className="sm:col-span-2"><BillingInput label="Address line 1" value={form.addressLine1} onChange={(value) => updateField("addressLine1", value)} autoComplete="address-line1" required placeholder="Street address" /></div>
      <div className="sm:col-span-2"><BillingInput label="Address line 2 (optional)" value={form.addressLine2} onChange={(value) => updateField("addressLine2", value)} autoComplete="address-line2" /></div>
    </div>
  );
}

function OrderSummary({ plan, isSubscription }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.aside initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.48, delay: reduceMotion ? 0 : 0.1, ease: [0.22, 1, 0.36, 1] }} className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:row-span-2">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-text-muted">Order summary</p>
      <h2 className="mt-2 break-words text-[18px] font-semibold leading-snug tracking-[-0.02em] sm:text-[20px] text-text-primary">{plan.name}</h2>
      <p className="mt-1 text-[13px] leading-6 text-text-secondary">{plan.smallText || (isSubscription ? "Recurring subscription" : "One-time payment")}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-border py-3">
        <span className="text-[13px] font-semibold text-text-secondary">Total</span>
        <strong className="text-[24px] font-semibold tracking-[-0.035em] sm:text-[27px] text-text-primary">{plan.price}</strong>
      </div>
      <p className="mt-4 text-[12px] font-semibold text-text-primary">{isSubscription ? "Subscription plan" : "One-time access"}</p>
      <div className="mt-4 space-y-3">
        {(plan.features || []).map((feature) => (
          <div key={feature} className="flex items-start gap-2.5 text-[12px] leading-5 text-text-secondary">
            <Check size={15} strokeWidth={2.3} className="mt-0.5 shrink-0 text-emerald-600" /><span>{feature}</span>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-2 rounded-xl bg-background-soft px-3 py-3 text-[12px] text-text-secondary"><ShieldCheck size={17} className="shrink-0 text-accent" /> Secure checkout powered by Stripe</div>
      {plan.serviceId !== "cover-letter" && <Link href="/pricing" className="mt-5 inline-flex items-center gap-2 text-[12px] font-semibold text-text-secondary hover:text-text-primary"><ArrowLeft size={15} /> Change plan</Link>}
    </motion.aside>
  );
}

async function letterPayment(letterId, order, action, signal) {
  const response = await fetch("/api/cover-letters/" + encodeURIComponent(letterId) + "/payment", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order, action }), signal,
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.error || "Unable to verify the payment.");
  return result;
}

export default function CheckoutContent() {
  const params = useSearchParams();
  return <Checkout key={params.has("letterId") || params.has("order") ? params.toString() : "cv"} />;
}

function Checkout() {
  preconnect("https://js.stripe.com");
  preconnect("https://api.stripe.com", { crossOrigin: "anonymous" });
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, data: session } = useSession();
  const letterId = searchParams.get("letterId") || "";
  const order = searchParams.get("order") || "";
  const isLetter = searchParams.has("letterId") || searchParams.has("order");
  const planId = isLetter ? letterPlan.id : searchParams.get("plan") || "";
  const cvId = searchParams.get("cvId") || "";
  const template = searchParams.get("template") || "";
  const selectedPlan = useMemo(() => isLetter ? letterPlan : pricingPlans.find((plan) => plan.id === planId && (plan.serviceId || "cv-builder") === "cv-builder"), [planId, isLetter]);
  const isSubscription = selectedPlan?.type === "subscription";
  const userEmail = session?.user?.email || "";

  const [customerForm, setCustomerForm] = useState(INITIAL_BILLING);
  const [notice, setNotice] = useState(null);
  const [successUrl, setSuccessUrl] = useState("");
  const [verified, setVerified] = useState(false);
  const userEditedFieldsRef = useRef(new Set());
  const noticeIdRef = useRef(0);

  const notify = useCallback((message, tone = "error") => {
    const id = ++noticeIdRef.current;
    setNotice({ id, message, tone });
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const updateField = useCallback((field, value) => {
    userEditedFieldsRef.current.add(field);
    setCustomerForm((previous) => ({ ...previous, [field]: value }));
  }, []);
  const updateCountry = useCallback((code) => {
    const country = COUNTRY_OPTIONS.find((item) => item.code === code);
    if (!country) return;
    ["country", "countryName", "countryFlag", "mobileCountryCode", "mobileCountryFlag"].forEach((key) => userEditedFieldsRef.current.add(key));
    setCustomerForm((previous) => ({ ...previous, country: country.code, countryName: country.name, countryFlag: country.flag, mobileCountryCode: country.dialCode, mobileCountryFlag: country.flag }));
  }, []);

  const backToLogin = useMemo(() => {
    if (isLetter) return "/login?callbackUrl=" + encodeURIComponent(letterCheckout(letterId, order));
    const callback = new URLSearchParams();
    callback.set("plan", planId);
    if (cvId) callback.set("cvId", cvId);
    if (template) callback.set("template", template);
    return `/login?callbackUrl=${encodeURIComponent(`/checkout?${callback}`)}`;
  }, [planId, cvId, template, isLetter, letterId, order]);

  useEffect(() => {
    if (status === "unauthenticated" && selectedPlan) router.replace(backToLogin);
  }, [status, selectedPlan, router, backToLogin]);

  // Optional saved billing details are loaded in parallel, and never gate Stripe Elements.
  useEffect(() => {
    if (status !== "authenticated" || !userEmail) return;
    const controller = new AbortController();
    setCustomerForm((previous) => userEditedFieldsRef.current.has("email") || previous.email ? previous : { ...previous, email: userEmail });
    const loadBilling = async () => {
      try {
        const response = await fetch("/api/user/access", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json();
        if (!data?.success || !data.billingDetails) return;
        setCustomerForm((previous) => {
          const next = { ...previous };
          for (const key of Object.keys(INITIAL_BILLING)) {
            if (!userEditedFieldsRef.current.has(key) && !previous[key] && data.billingDetails[key]) next[key] = data.billingDetails[key];
          }
          return next;
        });
      } catch (error) {
        if (error.name !== "AbortError") console.warn("Billing details could not be prefetched", error);
      }
    };
    if (!isLetter) loadBilling();
    return () => controller.abort();
  }, [status, userEmail, isLetter]);

  // Next dev compiles each API on first request. OPTIONS runs no payment POST.
  useEffect(() => {
    if (isLetter || process.env.NODE_ENV !== "development" || status !== "authenticated" || !selectedPlan) return;
    const timer = setTimeout(() => {
      for (const path of ["/api/checkout/create-intent", isSubscription
        ? "/api/stripe/sync-subscription" : "/api/stripe/verify-one-time"]) {
        void fetch(path, { method: "OPTIONS", cache: "no-store" }).catch(() => {});
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [status, selectedPlan, isSubscription, isLetter]);

  // Deferred Stripe Elements: render payment methods immediately, without
  // creating a PaymentIntent or subscription before the billing form is ready.
  const display = useCheckoutDisplay();
  const [submitHost, setSubmitHost] = useState(null);
  const stripeAppearance = useMemo(() => {
    const amount = getPlanAmountPence(selectedPlan);
    if (!display || !selectedPlan || amount < 50) return null;
    const {dark, mobile} = display;
    const brand = dark ? "#00d5df" : "#061747";
    return {
      mode: isSubscription ? "subscription" : "payment",
      amount,
      currency: "gbp",
      appearance: {
        theme: dark ? "night" : "stripe",
        variables: {
          colorPrimary: brand, colorBackground: dark ? "#111b2c" : "#ffffff",
          colorText: dark ? "#F1F5F9" : "#061747",
          colorTextSecondary: dark ? "#B9C6D8" : "#475569",
          colorDanger: dark ? "#FDA4AF" : "#B42332",
          borderRadius: "9px", fontFamily: "system-ui, sans-serif",
          fontSizeBase: mobile ? "16px" : "15px", spacingUnit: mobile ? "3px" : "4px",
        },
        rules: {
          ".Label": { fontWeight: "500", fontSize: "13px", marginBottom: "6px" },
          ".Input": {
            border: dark ? "1px solid #40506a" : "1px solid #D4DCE6",
            fontSize: mobile ? "16px" : "15px", padding: mobile ? "11px 10px" : "10px 12px",
            boxShadow: "none"
          },
          ".Input:focus": {
            borderColor: brand,
            boxShadow: dark ? "0 0 0 3px rgba(0,213,223,.14)" : "0 0 0 3px rgba(6,23,71,.10)"
          },
          ".AccordionItem": {
            backgroundColor: dark ? "#111b2c" : "#ffffff",
            border: dark ? "1px solid #40506a" : "1px solid #d4dce6",
            borderRadius: "10px", boxShadow: "none",
          },
          ".AccordionItem--selected": { borderColor: brand, boxShadow: "none" },
          ".Tab": { boxShadow: "none", padding: "10px" },
          ".Tab--selected": { borderColor: brand, boxShadow: "none" },
        },
      },
    };
  }, [selectedPlan, isSubscription, display]);

  const markSuccess = useCallback((intentId) => {
    if (verified) return;
    setVerified(true);
    setSuccessUrl(isLetter ? "/cover-letter/preview/" + encodeURIComponent(letterId) : paymentSuccessUrl({ cvId, template, planId, intentId }));
  }, [verified, cvId, template, planId, isLetter, letterId]);

  const [checkingLetter, setCheckingLetter] = useState(isLetter);
  const [confirmation, setConfirmation] = useState(0);
  // Also verify on Stripe redirect, reload and recovery from an interrupted checkout.
  useEffect(() => {
    if (!isLetter || verified || status !== "authenticated") return;
    const controller = new AbortController();
    let timer;
    let attempts = 0;
    async function verify() {
      try {
        const result = await letterPayment(letterId, order, "verify", controller.signal);
        if (controller.signal.aborted) return;
        if (result.paid) return markSuccess();
        if (result.pending || confirmation) {
          if (++attempts < 20) timer = setTimeout(verify, 3000);
          else notify("Payment is still pending. Refresh to check again before paying.");
          return;
        }
        setCheckingLetter(false);
      } catch (error) {
        if (!controller.signal.aborted) notify(error.message || "Unable to check payment. Please refresh.");
      }
    }
    verify();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [confirmation, isLetter, letterId, order, status, verified, markSuccess, notify]);

  const continueAfterPayment = useCallback(() => {
    if (successUrl) router.replace(successUrl);
  }, [router, successUrl]);

  return (
    <>
    <PricingHeader isLetter={isLetter} verified={verified} />
    <main id="qorliq-checkout-v4" className="min-h-screen bg-background text-text-primary">
      <style>{`
        #qorliq-checkout-v4 {
          --title-size: 25px;
          --popup-size: 23px;
          --section-size: 18px;
          --plan-size: 18px;
          --price-size: 22px;
        }
        #qorliq-checkout-v4 h1,
        #qorliq-checkout-v4 h2 {
          font-size: var(--section-size) !important;
          line-height: 1.3 !important;
          font-weight: 600 !important;
          letter-spacing: -0.015em !important;
        }
        #qorliq-checkout-v4 h1 { font-size: var(--title-size) !important; }
        #qorliq-checkout-v4 #payment-success-title {
          font-size: var(--popup-size) !important;
          text-wrap: balance;
        }
        #qorliq-checkout-v4 aside h2 { font-size: var(--plan-size) !important; }
        #qorliq-checkout-v4 aside strong { font-size: var(--price-size) !important; }
        /* Keep the Stripe mount chain on a single full-width track.
           Stripe still controls the frame height, validation and authentication. */
        #qorliq-checkout-v4 #payment-section,
        #qorliq-checkout-v4 .payment-slot,
        #qorliq-checkout-v4 #qorliq-payment-form,
        #qorliq-checkout-v4 #qorliq-payment-form > .payment-host,
        #qorliq-checkout-v4 .qorliq-stripe,
        #qorliq-checkout-v4 .qorliq-stripe > div {
          box-sizing: border-box;
          display: block !important;
          width: 100% !important;
          max-width: 100% !important;
          min-width: 0 !important;
          align-self: stretch;
          justify-self: stretch;
        }
        #qorliq-checkout-v4 #qorliq-payment-form,
        #qorliq-checkout-v4 .payment-host,
        #qorliq-checkout-v4 .qorliq-stripe {
          padding: 0 !important;
          margin: 0 !important;
          border: 0 !important;
        }
        #qorliq-checkout-v4 .qorliq-stripe > div > iframe:not([aria-hidden="true"]),
        #qorliq-checkout-v4 .qorliq-stripe > iframe:not([aria-hidden="true"]) {
          box-sizing: border-box;
          width: 100% !important;
          min-width: 100% !important;
          max-width: 100% !important;
        }
        @media (min-width: 640px) {
          #qorliq-checkout-v4 {
            --title-size: 30px;
            --popup-size: 26px;
            --section-size: 20px;
            --plan-size: 20px;
            --price-size: 24px;
          }
        }
     @media (max-width: 639px) {
  #qorliq-checkout-v4 #payment-section {
    padding: 14px 0 16px;
    border: 0;
    box-shadow: none;
    border-radius: 0;
    background: transparent;
  }
}
          #qorliq-checkout-v4 #payment-heading { margin: 0; }
        }
      `}</style>
      <TopNotification key={notice?.id || "empty"} notice={notice} onDismiss={dismissNotice} />
      {verified && successUrl && <PaymentSuccessDialog isLetter={isLetter} onContinue={continueAfterPayment} />}
      <div className="mx-auto w-full max-w-[1140px] px-3 pb-8 pt-5 sm:px-6 sm:pb-12 sm:pt-7 lg:px-8 lg:pt-8">
        {!selectedPlan ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-8 text-center">
            <AlertCircle size={32} className="mx-auto text-red-500" />
            <h1 className="mt-4 text-[18px] sm:text-[20px] font-semibold">CV plan not found</h1>
            <p className="mt-2 text-sm text-text-secondary">Please choose one of the available CV Builder plans.</p>
            <Link href="/pricing" className="mt-5 inline-flex h-11 items-center rounded-xl bg-[#061747] px-5 text-sm font-semibold text-white">Back to pricing</Link>
          </div>
        ) : (
          <>
            <motion.div initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.46, ease: [0.22, 1, 0.36, 1] }} className="mb-5 sm:mb-6">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-text-muted"><LockKeyhole size={14} className="text-[#061747] dark:text-accent" /> Secure checkout</span>
              <h1 className="mt-1.5 text-[25px] font-semibold leading-tight tracking-[-0.015em] sm:text-[30px]">Complete your purchase</h1>
              <p className="mt-1.5 text-[13px] leading-5 sm:text-[14px] text-text-secondary">Review your details and pay securely to unlock your {isLetter ? "cover letter" : "CV"}.</p>
            </motion.div>
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-6 lg:gap-y-4">
              <div className="min-w-0 space-y-4">
                <motion.section initial={false} id="payment-section" aria-labelledby="payment-heading" className="scroll-mt-6 min-w-0 rounded-2xl border border-border bg-surface p-3 shadow-sm min-[375px]:p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <h2 id="payment-heading" className="flex items-center gap-2 text-[18px] font-semibold leading-snug tracking-[-0.015em] sm:text-[20px]"><CreditCard size={18} className="text-[#061747] dark:text-accent" /> Payment details</h2>
                      <p className="mt-1 text-[12px] text-text-secondary">Secure payment via Stripe</p>
                    </div>
                    <span className="hidden min-[375px]:inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"><ShieldCheck size={13} /> Secure</span>
                  </div>
                  <div className="payment-slot mt-4 w-full min-w-0">
                    {status === "unauthenticated" ? (
                      <div className="flex min-h-[96px] flex-col items-center justify-center text-center">
                        <InlineSpinner className="text-accent" />
                        <p className="mt-3 text-[13px] text-text-secondary">Redirecting to login…</p>
                      </div>
                    ) : !stripePromise ? (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-[13px] text-red-800">Stripe is not configured. Add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.</div>
                    ) : stripeAppearance ? (
                      <Elements key={JSON.stringify([planId, cvId, template])} stripe={stripePromise} options={stripeAppearance}>
                        <StripePaymentForm
                          submitHost={submitHost} mobile={display.mobile}
                          planId={planId} cvId={cvId} template={template}
                          letterId={letterId} order={order} isLetter={isLetter}
                          onLetterConfirmed={() => { setCheckingLetter(true); setConfirmation(n => n + 1); }}
                          isSubscription={isSubscription} customerForm={customerForm}
                          onError={notify} onVerified={markSuccess} checkingAccount={status !== "authenticated" || !userEmail} disabled={verified || checkingLetter}
                        />
                      </Elements>
                    ) : (
                      <div role="status" className="flex min-h-[96px] items-center justify-center gap-3 rounded-xl border border-border bg-background-soft text-[13px] text-text-secondary"><InlineSpinner className="text-accent" /> Initializing secure payment…</div>
                    )}
                  </div>
                </motion.section>
                <motion.section initial={false} aria-labelledby="billing-heading" className="min-w-0 rounded-2xl border border-border bg-surface p-3 shadow-sm min-[375px]:p-4 sm:p-5">
                  <div className="mb-4 border-b border-border pb-3">
                    <h2 id="billing-heading" className="text-[18px] font-semibold leading-snug tracking-[-0.015em] sm:text-[20px]">Billing information</h2>
                    <p className="mt-1 text-[12px] text-text-secondary">Complete these details before confirming your payment.</p>
                  </div>
                  <BillingFields form={customerForm} updateField={updateField} updateCountry={updateCountry} />
                </motion.section>
              </div>
              <OrderSummary plan={selectedPlan} isSubscription={isSubscription} />
              <div ref={setSubmitHost} className="min-w-0 empty:hidden lg:col-start-1 lg:row-start-2" />
            </div>
          </>
        )}
      </div>
    </main>
    <CVBuilderFooter/>
    </>
  );
}

function StripePaymentForm({ submitHost, mobile, letterId, order, isLetter, onLetterConfirmed, planId, cvId, template, isSubscription, customerForm, onError, onVerified, checkingAccount, disabled }) {
  const reduceMotion = useReducedMotion();
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const processingRef = useRef(false);
  const confirmedRef = useRef(false);
  const intentRef = useRef(null);
  const attemptRef = useRef(null);
  const [stage, setStage] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const mountedAt = useRef(null);
  useEffect(() => { mountedAt.current = performance.now(); }, []);
  const report = (label, since) => {
    if (process.env.NODE_ENV === "development" && since !== null)
      console.info("[Checkout]", label, Math.round(performance.now() - since), "ms");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (processingRef.current || confirmedRef.current || checkingAccount || disabled) return;
    if (!stripe || !elements || !ready) { onError("Payment options are still loading. Please try again shortly."); return; }
    if (!hasCompleteBilling(customerForm)) { onError("Please complete all required billing information before paying."); document.getElementById("billing-heading")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerForm.email.trim())) { onError("Please enter a valid billing email address."); return; }

    processingRef.current = true;
    setProcessing(true);
    setStage("Checking payment details…");
    let started = performance.now();
    try {
      const { error: elementsError } = await elements.submit();
      report("Validate form", started);
      if (elementsError) { onError(elementsError.message || "Please check your payment details."); return; }

      // Server creates the actual intent ONLY after the customer's billing
      // details and Stripe payment inputs have passed validation.
      const payload = { planId, cvId, template, customerForm };
      const snapshot = JSON.stringify(payload);
      if (attemptRef.current?.snapshot !== snapshot) {
        attemptRef.current = { snapshot, id: window.crypto.randomUUID?.() };
        intentRef.current = null;
      }
      let intentData = isLetter ? null : intentRef.current;
      if (!intentData) {
        setStage("Preparing payment…");
        started = performance.now();
        if (isLetter) {
          try {
            intentData = await letterPayment(letterId, order, "create", AbortSignal.timeout(30000));
          } catch (error) {
            onError(error.message);
            return;
          }
          if (intentData.paid) return onVerified();
          if (intentData.pending) return onLetterConfirmed();
          if (!intentData.clientSecret) return onError("Could not start payment. Please refresh.");
        } else {
          const response = await fetch("/api/checkout/create-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, attemptId: attemptRef.current.id }),
          });
          intentData = await response.json().catch(() => ({}));
          report("Create intent", started);
          if (!response.ok || !intentData.success || !intentData.clientSecret) {
            onError(intentData.error || "Could not start payment. Check your billing details and try again.");
            return;
          }
          // Reuse the same intent on retries to prevent duplicate subscriptions.
          intentRef.current = intentData;
        }
      }
      const subscriptionId = intentData.subscriptionId || "";
      const successPath = isLetter ? letterCheckout(letterId, order) : paymentSuccessUrl({ cvId, template, planId });
      setStage("Confirming with Stripe…");
      started = performance.now();
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret: intentData.clientSecret,
        redirect: "if_required",
        confirmParams: {
          payment_method_data: {
            billing_details: {
              name: `${customerForm.firstName.trim()} ${customerForm.lastName.trim()}`,
              email: customerForm.email.trim(),
              phone: `${customerForm.mobileCountryCode}${customerForm.mobileNumber.trim()}`,
              address: {
                line1: customerForm.addressLine1.trim(),
                line2: customerForm.addressLine2?.trim() || "",
                city: customerForm.city.trim(), postal_code: customerForm.postalCode.trim(), country: customerForm.country,
              },
            },
          },
          // Redirect-based payment methods may navigate away. The existing
          // success route must independently validate payment on return.
          return_url: `${window.location.origin}${successPath}`,
        },
      });
      report("Stripe confirmation", started);
      if (stripeError) { onError(stripeError.message || "Payment could not be completed. Please try again."); return; }
      if (isLetter && ["processing", "succeeded"].includes(paymentIntent?.status)) {
        confirmedRef.current = true;
        setLocked(true);
        setStage("Verifying payment...");
        onLetterConfirmed();
        return;
      }
      if (!paymentIntent || paymentIntent.status === "processing") {
        confirmedRef.current = true;
        setLocked(true);
        setStage("Payment pending · Check dashboard");
        onError("Payment is pending. Check your dashboard before trying again.");
        return;
      }
      if (paymentIntent.status !== "succeeded") { onError("Payment has not been completed. Please check your payment method."); return; }

      // Prevent a second charge even if server verification subsequently fails.
      confirmedRef.current = true;
      setLocked(true);
      setStage("Verifying access…");
      started = performance.now();
      // Successful Stripe status alone isn't enough: preserve backend verification.
      if (isSubscription) {
        if (!subscriptionId) { onError("Payment received, but subscription details are missing. Please contact support; do not pay again."); return; }
        const response = await fetch("/api/stripe/sync-subscription", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscriptionId, planId, customerForm }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success || data.hasActiveSubscription !== true) {
          onError(data.error || "Payment received, but subscription verification is pending. Please contact support; do not pay again.");
          return;
        }
      } else {
        const response = await fetch("/api/stripe/verify-one-time", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentIntentId: paymentIntent.id, planId, cvId, customerForm }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success || data.hasAccess !== true) {
          onError(data.error || "Payment received, but CV access verification is pending. Please contact support; do not pay again.");
          return;
        }
      }
      report("Server verification", started);
      onVerified(paymentIntent.id);
    } catch (error) {
      console.error("Checkout confirmation error:", error);
      onError("Unable to confirm payment status. If you were charged, please contact support instead of paying again.");
    } finally {
      setStage(last => last === "Verifying access…" ? "Payment received · Check dashboard" : last);
      processingRef.current = false;
      setProcessing(false);
    }
  };

  return (
    <form id="qorliq-payment-form" className="w-full min-w-0" onSubmit={handleSubmit} noValidate>
      <div className={`payment-host relative w-full min-w-0 ${!ready && !loadFailed ? "min-h-[156px]" : ""}`}>
        {loadFailed && <button type="button" onClick={() => window.location.reload()} className="rounded-xl border px-4 py-3 text-sm text-text-primary">Reload payment form</button>}
        {!ready && !loadFailed && (
          <div
            role="status"
            aria-label="Loading secure payment methods"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 space-y-3 rounded-lg bg-surface p-1"
          >
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-slate-100" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-slate-100" />
            <p className="text-xs text-slate-500">Loading secure payment methods…</p>
          </div>
        )}
        <PaymentElement
          className="qorliq-stripe"
          onReady={() => { setReady(true); setLoadFailed(false); report("Payment form ready", mountedAt.current); }}
          onLoadError={(event) => { setLoadFailed(true); setReady(false); onError(event.error?.message || "Payment options failed to load."); }}
          options={mobile ? MOBILE_OPTIONS : TAB_OPTIONS}
        />
      </div>
      {submitHost && createPortal(
        <div className="w-full min-w-0 pb-[env(safe-area-inset-bottom)]">
      <motion.button type="submit" form="qorliq-payment-form" disabled={checkingAccount || !ready || !stripe || !elements || processing || disabled || confirmedRef.current}
        whileHover={reduceMotion ? undefined : { scale: 1.01 }} whileTap={reduceMotion ? undefined : { scale: 0.985 }} transition={{ duration: reduceMotion ? 0 : 0.18 }}
        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#061747] px-3 py-3 text-[14px] leading-5 sm:text-[15px] font-semibold text-white transition-colors  disabled:cursor-not-allowed disabled:opacity-60 dark:bg-accent dark:text-[#061747]">
        {processing ? <><InlineSpinner /> {stage}</> : locked ? stage : isLetter && disabled ? "Verifying payment..." : checkingAccount ? "Checking your account…" : <><LockKeyhole size={16} /> {isSubscription ? "Start subscription" : "Confirm payment"} <ArrowRight size={16} /></>}
      </motion.button>
        </div>, submitHost
      )}
    </form>
  );
}
