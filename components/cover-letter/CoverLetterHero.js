"use client";

import Link from "next/link";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Sparkles,
} from "lucide-react";

/* =========================================================
   CONFIGURATION
========================================================= */

const CREATE_URL = "/cover-letter/create";

const EASE = [0.22, 1, 0.36, 1];

/* =========================================================
   ANIMATION WRAPPER
========================================================= */

function Reveal({
  children,
  delay = 0,
  className = "",
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: 22,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        delay: reduceMotion ? 0 : delay,
        ease: EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================
   BUTTON STYLES
========================================================= */

const primaryButton = `
  group
  inline-flex
  min-h-[52px]
  items-center
  justify-center
  gap-2.5
  rounded-xl
  bg-[#07183F]
  px-6
  text-[13px]
  font-semibold
  text-white
  transition-all
  duration-200
  hover:-translate-y-0.5
  hover:shadow-[0_12px_28px_rgba(7,24,63,0.18)]
  active:translate-y-0
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-accent
  dark:bg-accent
  dark:text-[#07183F]
`;

const secondaryButton = `
  group
  inline-flex
  min-h-[52px]
  items-center
  justify-center
  gap-2.5
  rounded-xl
  border
  border-border-strong
  bg-surface
  px-6
  text-[13px]
  font-semibold
  text-text-primary
  transition-all
  duration-200
  hover:border-accent
  hover:bg-background-soft
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-accent
`;

/* =========================================================
   COVER LETTER DOCUMENT PREVIEW
========================================================= */

function CoverLetterPreview() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="
        relative
        mx-auto
        w-full
        max-w-[530px]
      "
    >
      {/* BACKGROUND GLOW */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          -inset-5
          rounded-[36px]
          bg-gradient-to-br
          from-accent/10
          via-transparent
          to-blue-500/10
          blur-2xl
        "
      />

      {/* DOCUMENT */}

      <motion.div
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                y: 30,
                rotate: 2,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          rotate: 0,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.8,
          ease: EASE,
        }}
        className="
          relative
          mx-auto
          w-full
          max-w-[440px]
          overflow-hidden
          rounded-[17px]
          border
          border-border
          bg-white
          shadow-[0_35px_95px_rgba(7,24,63,0.14)]
        "
      >
        {/* TOP ACCENT LINE */}

        <div className="h-[5px] bg-[#07183F]" />

        <div className="px-6 pb-8 pt-8 sm:px-9 sm:pb-10 sm:pt-10">
          {/* DOCUMENT HEADER */}

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                className="
                  text-[19px]
                  font-bold
                  tracking-[-0.04em]
                  text-[#07183F]
                  sm:text-[23px]
                "
              >
                Alex Morgan
              </h3>

              <p
                className="
                  mt-1
                  text-[10px]
                  font-medium
                  text-slate-500
                  sm:text-[11px]
                "
              >
                Marketing Professional
              </p>
            </div>

            <div
              className="
                flex
                h-10
                w-10
                shrink-0
                items-center
                justify-center
                rounded-xl
                bg-[#07183F]
                text-white
              "
            >
              <FileText size={20} />
            </div>
          </div>

          {/* CONTACT INFORMATION */}

          <div
            className="
              mt-5
              flex
              flex-wrap
              gap-x-3
              gap-y-1
              border-b
              border-slate-200
              pb-5
              text-[9px]
              text-slate-500
              sm:text-[10px]
            "
          >
            <span>alex@example.com</span>

            <span>London, UK</span>
          </div>

          {/* LETTER BODY */}

          <div className="mt-6 space-y-4">
            <p className="text-[10px] text-slate-500">
              28 December 2026
            </p>

            <div>
              <p className="text-[11px] font-semibold text-[#07183F]">
                Hiring Manager
              </p>

              <p className="mt-1 text-[10px] text-slate-500">
                Horizon Digital
              </p>
            </div>

            <p className="text-[11px] font-medium text-[#07183F]">
              Dear Hiring Manager,
            </p>

            <p
              className="
                text-[10px]
                leading-[1.9]
                text-slate-600
                sm:text-[11px]
              "
            >
              I am excited to apply for the
              Marketing Specialist position
              at Horizon Digital. With a
              strong background in digital
              campaigns and brand strategy,
              I believe my experience aligns
              well with your team's goals.
            </p>

            <p
              className="
                text-[10px]
                leading-[1.9]
                text-slate-600
                sm:text-[11px]
              "
            >
              Throughout my career, I have
              developed successful marketing
              initiatives, collaborated with
              cross-functional teams, and
              delivered measurable results.
              I enjoy transforming creative
              ideas into meaningful business
              outcomes.
            </p>

            <p
              className="
                text-[10px]
                leading-[1.9]
                text-slate-600
                sm:text-[11px]
              "
            >
              I would welcome the opportunity
              to contribute my skills and
              enthusiasm to your organization.
              Thank you for considering my
              application.
            </p>

            {/* SIGNATURE */}

            <div className="pt-2">
              <p className="text-[10px] text-slate-600">
                Sincerely,
              </p>

              <p
                className="
                  mt-2
                  text-[12px]
                  font-semibold
                  text-[#07183F]
                "
              >
                Alex Morgan
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* FLOATING STATUS BADGE */}

      <motion.div
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                y: 20,
                scale: 0.9,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.6,
          delay: reduceMotion ? 0 : 0.6,
          ease: EASE,
        }}
        className="
          absolute
          -bottom-5
          left-0
          z-10
          flex
          items-center
          gap-3
          rounded-xl
          border
          border-border
          bg-surface
          px-4
          py-3
          shadow-[0_15px_45px_rgba(7,24,63,0.12)]
          sm:-left-7
        "
      >
        <div
          className="
            flex
            h-10
            w-10
            items-center
            justify-center
            rounded-xl
            bg-emerald-500/10
            text-emerald-600
          "
        >
          <CheckCircle2 size={21} />
        </div>

        <div>
          <p className="text-[12px] font-semibold text-text-primary">
            Professional layout
          </p>

          <p className="mt-1 text-[10px] text-text-muted">
            Ready to personalize
          </p>
        </div>
      </motion.div>
    </div>
  );
}

/* =========================================================
   COVER LETTER HERO
========================================================= */

export default function CoverLetterHero() {
  return (
    <section
      aria-labelledby="cover-letter-hero-title"
      className="
        relative
        isolate
        overflow-hidden
        border-b
        border-border
        bg-background
      "
    >
      {/* BACKGROUND DECORATION */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          -right-32
          -top-40
          h-[470px]
          w-[470px]
          rounded-full
          bg-accent/5
          blur-[100px]
        "
      />

      {/* MAIN HERO CONTAINER */}

      <div
        className="
          relative
          mx-auto
          grid
          w-full
          max-w-[1320px]
          items-center
          gap-14
          px-5
          pb-24
          pt-16
          sm:px-8
          sm:pt-20
          lg:grid-cols-2
          lg:gap-16
          lg:px-12
          lg:pb-28
          lg:pt-24
        "
      >
        {/* LEFT CONTENT */}

        <div className="relative z-10 min-w-0">
          {/* BADGE */}

          <Reveal>
            <span
              className="
                inline-flex
                items-center
                gap-2
                rounded-full
                border
                border-accent/25
                bg-accent/10
                px-4
                py-2
                text-[11px]
                font-semibold
                uppercase
                tracking-[0.12em]
                text-text-primary
              "
            >
              <Sparkles
                size={15}
                className="text-accent"
              />

              QORLIQ Cover Letter Builder
            </span>
          </Reveal>

          {/* HERO HEADING */}

          <Reveal delay={0.08}>
            <h1
              id="cover-letter-hero-title"
              className="
                mt-7
                max-w-[680px]
                text-[clamp(38px,5.1vw,66px)]
                font-semibold
                leading-[1.08]
                tracking-[-0.065em]
                text-text-primary
              "
            >
              Your next opportunity
              starts with{" "}
              <span
                className="
                  font-editorial
                  font-normal
                  italic
                  text-accent
                "
              >
                the right words.
              </span>
            </h1>
          </Reveal>

          {/* DESCRIPTION */}

          <Reveal delay={0.16}>
            <p
              className="
                mt-7
                max-w-[540px]
                text-[15px]
                leading-[1.95]
                text-text-secondary
                sm:text-[16px]
              "
            >
              Create a professional,
              personalized cover letter
              that introduces your strengths,
              highlights your experience,
              and helps you make a confident
              first impression.
            </p>
          </Reveal>

          {/* ACTION BUTTONS */}

          <Reveal delay={0.23}>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href={CREATE_URL}
                className={primaryButton}
              >
                Create My Cover Letter

                <ArrowRight
                  size={18}
                  className="
                    transition-transform
                    group-hover:translate-x-1
                  "
                  aria-hidden="true"
                />
              </Link>

              <a
                href="#how-it-works"
                className={secondaryButton}
              >
                How it works

                <ArrowUpRight
                  size={17}
                  aria-hidden="true"
                />
              </a>
            </div>
          </Reveal>

          {/* TRUST POINTS */}

          <Reveal delay={0.3}>
            <div
              className="
                mt-9
                flex
                flex-wrap
                items-center
                gap-x-6
                gap-y-3
                border-t
                border-border
                pt-6
              "
            >
              {[
                "Professional layouts",
                "Easy personalization",
                "One-Time Plan access",
              ].map((item) => (
                <span
                  key={item}
                  className="
                    inline-flex
                    items-center
                    gap-2
                    text-[12px]
                    font-medium
                    text-text-secondary
                  "
                >
                  <CheckCircle2
                    size={15}
                    className="text-accent"
                    aria-hidden="true"
                  />

                  {item}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        {/* RIGHT COVER LETTER PREVIEW */}

        <div className="relative min-w-0">
          <CoverLetterPreview />
        </div>
      </div>
    </section>
  );
}