"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  ArrowUpRight,
  CheckCircle2,
  FileText,
} from "lucide-react";
import CreateCoverLetterButton from "@/components/cover-letter/CreateCoverLetterButton";

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 28,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const staggerContainer = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.13,
      delayChildren: 0.1,
    },
  },
};

const previewEntrance = {
  hidden: {
    opacity: 0,
    x: 55,
    y: 25,
    rotate: 2,
    scale: 0.96,
  },

  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    rotate: 0,
    scale: 1,

    transition: {
      duration: 1.05,
      delay: 0.25,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

function AnimatedLine({
  children,
  delay = 0,
  className = "",
}) {
  const reduceMotion = useReducedMotion();

  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        className="block"
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                y: 55,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.8,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function CoverLetterPreview() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={previewEntrance}
      initial={reduceMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className="relative mx-auto w-full max-w-[440px] lg:mx-0 lg:max-w-none"
    >
      <motion.div
        animate={reduceMotion ? undefined : { y: [0, -9, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="relative ml-auto min-h-[490px] w-[82%] overflow-hidden border border-[#e5e5e5] bg-white shadow-[0_12px_45px_rgba(0,0,0,0.055)] sm:min-h-[530px] lg:min-h-[540px] lg:w-[84%]"
      >

        <div className="h-[5px] bg-[#07183F]" />

        <div className="px-6 pb-20 pt-8 sm:px-9 sm:pb-20 sm:pt-10">
          {/* DOCUMENT HEADER */}

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                className="text-[19px] font-bold tracking-[-0.04em] text-[#07183F] sm:text-[23px]"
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
                className="mt-1 text-[10px] font-medium text-slate-500 sm:text-[11px]"
              >
                Marketing Professional
              </p>
            </div>

            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#07183F] text-white"
            >
              <FileText size={20} />
            </div>
          </div>

          {/* CONTACT INFORMATION */}

          <div
            className="mt-5 flex flex-wrap gap-x-3 gap-y-1 border-b border-slate-200 pb-5 text-[9px] text-slate-500 sm:text-[10px]"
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
              className="text-[10px] leading-[1.9] text-slate-600 sm:text-[11px]"
            >
              I am excited to apply for the
              Marketing Specialist position
              at Horizon Digital. With a
              strong background in digital
              campaigns and brand strategy,
              I believe my experience aligns
              well with your team&apos;s goals.
            </p>

            <p
              className="text-[10px] leading-[1.9] text-slate-600 sm:text-[11px]"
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
              className="text-[10px] leading-[1.9] text-slate-600 sm:text-[11px]"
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
                className="mt-2 text-[12px] font-semibold text-[#07183F]"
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
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute -bottom-5 left-0 z-10 flex items-center gap-3 rounded-[11px] border border-white/10 bg-[#0b0b0b] px-4 py-3 shadow-[0_15px_45px_rgba(7,24,63,0.12)] sm:left-0"
      >
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"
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
    </motion.div>
  );
}

export default function CoverLetterHero() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="cover-letter-hero-title"
      className="relative w-full overflow-hidden bg-background"
    >

      <div
        className="mx-auto grid min-h-0 sm:min-h-[650px] w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-5 pb-16 pt-4 sm:pt-10 sm:px-8 lg:min-h-[690px] lg:grid-cols-[1fr_0.9fr] lg:gap-10 lg:px-12 lg:pb-0 lg:pt-8 xl:px-16"
      >

        <div className="relative z-10">
          {/* BADGE */}

          <motion.div
            initial={reduceMotion ? false : {
              opacity: 0,
              y: 15,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{ once: true }}
            transition={{
              duration: 0.65,
            }}
            className="mb-8 inline-flex items-center gap-3 rounded-full border border-border-strong bg-surface py-1.5 pl-1.5 pr-4"
          >
            <span className="rounded-full bg-accent px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#061747]">
              New
            </span>

            <span className="text-[11px] font-medium text-text-primary">
              QORLIQ Cover Letter Builder
            </span>
          </motion.div>

<h1 id="cover-letter-hero-title"
  className="relative max-w-[850px] font-sans text-[clamp(2.6rem,5.2vw,5.5rem)] font-semibold leading-[1.12] tracking-[-0.055em] text-text-primary sm:text-[clamp(3.2rem,5.5vw,5.8rem)] lg:leading-[1.1]"
>
  {/* LINE 1 */}

  <AnimatedLine delay={0.1}>
    <span className="block">
      <span className="font-bold">Your next</span>{" "}opportunity starts
    </span>
  </AnimatedLine>

  {/* LINE 2 */}

  <AnimatedLine delay={0.25}>
    <span className="block">
      with{" "}

      <span className="relative inline-block">
        <span
          className="relative z-10 font-editorial font-normal italic tracking-[-0.045em] text-text-primary"
        >
          the right words.
        </span>

        {/* Animated Cyan Underline */}

        <motion.span
          aria-hidden="true"
          initial={reduceMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{
            duration: 0.85,
            delay: 1,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            transformOrigin: "left center",
          }}
          className="absolute bottom-[0.07em] left-0 z-0 h-[0.22em] w-full bg-accent"
        />
      </span>
    </span>
  </AnimatedLine>
</h1>

          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-14 max-w-[440px] lg:mt-20"
          >
            <motion.p
              variants={fadeUp}
              className="text-[15px] leading-[1.85] tracking-[-0.01em] text-text-secondary sm:text-[16px]"
            >
              Create a professional, personalized cover letter that introduces your strengths, highlights your experience, and helps you make a confident first impression.
            </motion.p>

<motion.div
  variants={fadeUp}
  className="mt-7 flex flex-wrap items-center gap-3"
>

  <motion.div
    whileHover={reduceMotion ? undefined : { y: -3 }}
    whileTap={{ scale: 0.98 }}
  >
    <CreateCoverLetterButton showIcon={false} />
  </motion.div>

  <motion.div
    whileHover={reduceMotion ? undefined : { y: -3 }}
    whileTap={{ scale: 0.98 }}
  >
    <a href="#how-it-works"
      className="group inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-5 text-[13px] font-semibold tracking-[-0.01em] text-text-primary shadow-sm transition-all duration-300 hover:border-accent hover:bg-background-soft hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <ArrowUpRight
        size={17}
        strokeWidth={1.9}
        aria-hidden="true"
        className="transition-transform duration-300 group-hover:scale-110"
      />

      <span>How it works</span>
    </a>
  </motion.div>

</motion.div>

            <motion.div
              variants={fadeUp}
              className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3"
            >
              {[
                "Professional layouts",
                "Easy personalization",
                "One-Time Plan access",
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-text-secondary"
                >
                  <CheckCircle2
                    size={13}
                    className="fill-accent text-[#061747]"
                  />

                  {item}
                </span>
              ))}
            </motion.div>
          </motion.div>
        </div>

        <div
          className="relative flex min-w-0 items-center justify-center lg:justify-end"
        >
          <CoverLetterPreview />
        </div>
      </div>
    </section>
  );
}
