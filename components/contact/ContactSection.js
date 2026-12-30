"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  Headphones,
  Mail,
} from "lucide-react";

const EMAIL = "support@qorliqcv.com";
const EASE = [0.22, 1, 0.36, 1];
const channels = [
  {
    id: "billing",
    heading: "Billing & subscriptions",
    detail: "Questions about a payment, invoice, subscription or access to a paid plan.",
    Icon: CreditCard,
    subject: "Billing enquiry — QORLIQ CV",
  },
  {
    id: "product",
    heading: "CV & account support",
    detail: "Help with your account, editing your CV, templates and PDF or Word downloads.",
    Icon: Headphones,
    subject: "CV or account support — QORLIQ CV",
  },
];

function SupportCard({ channel, index, copied, onCopy, reduced }) {
  const { Icon } = channel;
  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduced ? 0 : 0.56, delay: reduced ? 0 : index * 0.07, ease: EASE }}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-5 transition-[border-color,box-shadow] duration-300 hover:border-accent/35 hover:shadow-[0_16px_42px_rgba(7,24,63,0.075)] sm:p-6"
    >
      <div className="flex flex-1 items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#089D98]/10 text-[#078C88] dark:text-accent">
          <Icon size={21} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 style={{ fontSize: "1.0625rem", lineHeight: 1.4 }} className="font-semibold tracking-[-0.01em] text-text-primary">{channel.heading}</h3>
          <p className="mt-1.5 text-[14px] leading-6 text-text-secondary">{channel.detail}</p>
        </div>
      </div>
      <div className="mt-5 border-t border-border pt-4">
        <p className="text-[12px] font-medium text-text-muted">Contact by email</p>
        <div className="mt-2 flex min-w-0 items-center gap-2">
          <span className="min-w-0 flex-1 break-all text-[14px] font-semibold text-text-primary">{EMAIL}</span>
          <button
            type="button"
            onClick={() => onCopy(channel.id)}
            aria-label={copied ? "Email address copied" : "Copy support email address"}
            title={copied ? "Copied" : "Copy email"}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background-soft text-text-secondary transition-colors hover:border-accent/40 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {copied ? <Check size={16} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          </button>
        </div>
        <a
          href={`mailto:${EMAIL}?subject=${encodeURIComponent(channel.subject)}`}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-[#07183F] px-5 text-[13px] font-semibold text-white transition-all duration-200  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:bg-accent dark:text-[#07183F] dark:hover:opacity-90 sm:w-auto"
        >
          <Mail size={16} strokeWidth={1.9} aria-hidden="true" />
          Email support
          <ArrowUpRight size={16} strokeWidth={1.9} aria-hidden="true" />
        </a>
        <span role="status" className="sr-only" aria-live="polite">{copied ? "Copied" : ""}</span>
      </div>
    </motion.article>
  );
}

export default function ContactSection() {
  const reduced = useReducedMotion();
  const [copied, setCopied] = useState("");
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyEmail(id) {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(id);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(""), 2200);
    } catch {
      // The mailto link remains available if clipboard permission is denied.
    }
  }

  return (
    <section id="contact-options" aria-labelledby="contact-heading" className="scroll-mt-28">
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: reduced ? 0 : 0.5, ease: EASE }}
        className="mb-5 sm:mb-6"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#078C88] dark:text-accent">Contact our team</p>
        <h2 style={{ fontSize: "clamp(1.3125rem, 1.2rem + 0.5vw, 1.5rem)", lineHeight: 1.4 }} id="contact-heading" className="mt-2 font-semibold tracking-[-0.015em] text-text-primary">How can we help?</h2>
        <p className="mt-2 max-w-[590px] text-[14px] leading-[1.8] text-text-secondary">Choose the topic that fits and email our team directly.</p>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 md:gap-5">
        {channels.map((channel, index) => (
          <SupportCard key={channel.id} channel={channel} index={index} copied={copied === channel.id} onCopy={copyEmail} reduced={reduced} />
        ))}
      </div>
    </section>
  );
}
