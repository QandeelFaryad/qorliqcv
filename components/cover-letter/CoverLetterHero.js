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
} from "lucide-react";
import CreateCoverLetterButton from "@/components/cover-letter/CreateCoverLetterButton";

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
  h-11
  items-center
  justify-center
  gap-2.5
  rounded-xl
  whitespace-nowrap
  bg-[#07183F]
  px-6
  text-[13px]
  font-semibold
  text-white
  transition-all
  duration-200
  shadow-sm
  hover:-translate-y-0.5
  hover:bg-[#102b66]
  hover:shadow-[0_8px_20px_rgba(7,24,63,0.15)]
  active:translate-y-0
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-accent
  dark:bg-accent
  dark:text-[#061747]
  dark:hover:bg-accent-hover
`;

const secondaryButton = `
  group
  inline-flex
  h-11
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
  whitespace-nowrap
  shadow-sm
  transition-all
  duration-200
  hover:-translate-y-0.5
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

        <div className="px-6 pb-20 pt-8 sm:px-9 sm:pb-20 sm:pt-10">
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
                <span
                  style={{
                    backgroundImage:
                      "linear-gradient(to top, #17d4d0 35%, transparent 35%)",
                  }}
                >
                  Alex Morgan
                </span>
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
          rounded-[11px]
          border
          border-white/10
          bg-[#0b0b0b]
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
            bg-accent/15
            text-accent
          "
        >
          <CheckCircle2 size={21} />
        </div>

        <div>
          <p className="text-[12px] font-semibold text-white">
            Professional layout
          </p>

          <p className="mt-1 text-[10px] text-white/55">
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
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="cover-letter-hero-title"
      className="
        relative
        isolate
        overflow-hidden
        bg-background
      "
    >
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

        <div className="relative z-10 min-w-0 [container-type:inline-size]">
          {/* BADGE */}

          <Reveal>
            <span className="inline-flex items-center gap-3 rounded-full border border-border-strong bg-surface py-1.5 pl-1.5 pr-4">
              <span className="rounded-full bg-accent px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#061747]">
                New
              </span>

              <span className="text-[11px] font-medium text-text-primary">
                QORLIQ Cover Letter Builder
              </span>
            </span>
          </Reveal>

          {/* HERO HEADING */}

          <Reveal delay={0.08}>
            <h1
              id="cover-letter-hero-title"
              // cqw = left column ki width ke hisab se size, taake 3 lines hi banen
              style={{ fontSize: "min(4.125rem, 10.2cqw)" }}
              className="
                mt-7
                font-semibold
                leading-[1.08]
                tracking-[-0.055em]
                text-text-primary
              "
            >
              <span className="block whitespace-nowrap">Your next</span>
              <span className="block whitespace-nowrap">opportunity starts</span>
              <span className="block whitespace-nowrap">
                with{" "}
                <span className="relative inline-block">
                  <span className="relative z-10 font-editorial font-normal italic tracking-[-0.045em] text-text-primary">
                    the right words.
                  </span>

                  {/* Animated cyan underline (same as home) */}
                  <motion.span
                    aria-hidden="true"
                    initial={reduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.85, delay: 1, ease: EASE }}
                    style={{ transformOrigin: "left center" }}
                    className="absolute bottom-[0.07em] left-0 z-0 h-[0.22em] w-full bg-accent"
                  />
                </span>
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
                <CreateCoverLetterButton/>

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
                    text-[11px]
                    text-text-secondary
                  "
                >
                  <CheckCircle2
                    size={13}
                    className="fill-accent text-[#061747]"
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