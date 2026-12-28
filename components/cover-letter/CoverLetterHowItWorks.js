"use client";

import Link from "next/link";

import {
  ArrowRight,
  Check,
  ChevronRight,
  Download,
  FileText,
  PenLine,
  Sparkles,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

/* =========================================================
   QORLIQ CV — HOW IT WORKS

   DESIGN:
   - Clean white/light background
   - QORLIQ navy #07183F
   - QORLIQ teal #16D4CF
   - Four-step workflow
   - Four cards per desktop row
   - Responsive tablet/mobile layout
   - Smooth scroll animations
========================================================= */

const EASE = [0.22, 1, 0.36, 1];

const CREATE_URL = "/cover-letter/create";

/* =========================================================
   STEPS DATA
========================================================= */

const STEPS = [
  {
    number: "01",
    title: "Choose Your Template",
    description:
      "Explore 15 professional cover letter designs and choose the one that best reflects your career.",
    icon: FileText,
    detail: "15 professional designs",
  },
  {
    number: "02",
    title: "Enter Your Details",
    description:
      "Add your experience, skills, target job title and company details to personalize your letter.",
    icon: PenLine,
    detail: "Simple guided editor",
  },
  {
    number: "03",
    title: "Personalize with AI",
    description:
      "Generate a tailored draft and refine the wording to highlight your strengths and experience.",
    icon: Sparkles,
    detail: "AI writing assistance",
  },
  {
    number: "04",
    title: "Review & Download",
    description:
      "Check the final layout, make any changes and download your professional cover letter.",
    icon: Download,
    detail: "PDF & Word formats",
  },
];

/* =========================================================
   STEP CARD
========================================================= */

function StepCard({ step, index }) {
  const reduceMotion = useReducedMotion();

  const Icon = step.icon;

  return (
    <motion.article
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: 24,
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.55,
        delay: reduceMotion ? 0 : index * 0.08,
        ease: EASE,
      }}
      className="
        group
        relative
        flex
        h-full
        min-w-0
        flex-col
        rounded-[20px]
        border
        border-border
        bg-surface
        p-6
        transition-all
        duration-300
        hover:-translate-y-1
        hover:border-accent/40
        hover:shadow-[0_18px_45px_rgba(7,24,63,0.07)]
        sm:p-7
        motion-reduce:transform-none
      "
    >
      {/* TOP ROW */}

      <div className="flex items-start justify-between gap-4">
        {/* ICON */}

        <div
          className="
            flex
            h-[54px]
            w-[54px]
            shrink-0
            items-center
            justify-center
            rounded-[15px]
            border
            border-accent/15
            bg-accent/10
            text-accent
            transition-all
            duration-300
            group-hover:border-accent/25
            group-hover:bg-accent/15
          "
        >
          <Icon
            size={24}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </div>

        {/* STEP NUMBER */}

        <span
          className="
            select-none
            text-[37px]
            font-semibold
            leading-none
            tracking-[-0.075em]
            text-text-primary/10
            transition-colors
            duration-300
            group-hover:text-accent/25
          "
        >
          {step.number}
        </span>
      </div>

      {/* CONTENT */}

      <div className="mt-8">
        <h3
          className="
            text-[18px]
            font-semibold
            leading-[1.35]
            tracking-[-0.035em]
            text-text-primary
          "
        >
          {step.title}
        </h3>

        <p
          className="
            mt-3
            text-[13px]
            leading-[1.85]
            text-text-secondary
          "
        >
          {step.description}
        </p>
      </div>

      {/* BOTTOM DETAIL */}

      <div
        className="
          mt-auto
          flex
          items-center
          gap-2
          border-t
          border-border
          pt-5
          text-[11px]
          font-medium
          text-text-secondary
        "
        style={{
          marginTop: "auto",
        }}
      >
        <span
          className="
            flex
            h-5
            w-5
            shrink-0
            items-center
            justify-center
            rounded-full
            bg-accent/10
            text-accent
          "
        >
          <Check
            size={12}
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </span>

        {step.detail}
      </div>
    </motion.article>
  );
}

/* =========================================================
   CONNECTOR

   Displayed between cards on wide screens.
========================================================= */

function StepConnector() {
  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none
        absolute
        left-[12.5%]
        right-[12.5%]
        top-[54px]
        hidden
        items-center
        justify-between
        lg:flex
      "
    >
      <div className="h-px flex-1 border-t border-dashed border-accent/25" />

      <ChevronRight
        size={15}
        className="text-accent/50"
      />

      <div className="h-px flex-1 border-t border-dashed border-accent/25" />

      <ChevronRight
        size={15}
        className="text-accent/50"
      />

      <div className="h-px flex-1 border-t border-dashed border-accent/25" />

      <ChevronRight
        size={15}
        className="text-accent/50"
      />

      <div className="h-px flex-1 border-t border-dashed border-accent/25" />
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function CoverLetterHowItWorks() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="how-it-works"
      aria-labelledby="cover-letter-how-it-works-title"
      className="
        relative
        overflow-hidden
        border-t
        border-border
        bg-background
        px-5
        py-20
        font-sans
        sm:px-8
        sm:py-24
        lg:px-12
        lg:py-28
      "
    >
      <div className="mx-auto w-full max-w-[1280px]">

        {/* =========================================
            SECTION HEADER
        ========================================= */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : {
                  opacity: 0,
                  y: 18,
                }
          }
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.3,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.6,
            ease: EASE,
          }}
          className="
            mx-auto
            max-w-[760px]
            text-center
          "
        >
          {/* EYEBROW */}

          <span
            className="
              inline-flex
              items-center
              gap-2
              rounded-full
              border
              border-accent/20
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
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />

            Simple & Professional
          </span>

          {/* HEADING */}

          <h2
            id="cover-letter-how-it-works-title"
            className="
              mt-6
              text-[clamp(30px,4.5vw,49px)]
              font-semibold
              leading-[1.15]
              tracking-[-0.055em]
              text-text-primary
            "
          >
            A standout cover letter
            in{" "}
            <span className="text-accent">
              four simple steps.
            </span>
          </h2>

          {/* DESCRIPTION */}

          <p
            className="
              mx-auto
              mt-5
              max-w-[620px]
              text-[14px]
              leading-[1.9]
              text-text-secondary
              sm:text-[15px]
            "
          >
            From choosing your design to downloading
            your finished document, QORLIQ CV makes
            creating a personalized cover letter
            simple and straightforward.
          </p>
        </motion.div>

        {/* =========================================
            STEP GRID
        ========================================= */}

        <div className="relative mt-14 sm:mt-16">

          {/* STEPS */}

          <div
            className="
              relative
              z-10
              grid
              grid-cols-1
              items-stretch
              gap-5
              sm:grid-cols-2
              lg:grid-cols-4
              lg:gap-5
            "
          >
            {STEPS.map((step, index) => (
              <StepCard
                key={step.number}
                step={step}
                index={index}
              />
            ))}
          </div>
        </div>

        {/* =========================================
            BOTTOM CTA
        ========================================= */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : {
                  opacity: 0,
                  y: 20,
                }
          }
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.2,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.55,
            ease: EASE,
          }}
          className="
            mt-12
            flex
            flex-col
            items-center
            justify-between
            gap-6
            rounded-[20px]
            border
            border-border
            bg-background-soft
            px-6
            py-7
            text-center
            sm:flex-row
            sm:px-8
            sm:py-8
            sm:text-left
          "
        >
          {/* CTA CONTENT */}

          <div className="max-w-[630px]">
            <h3
              className="
                text-[18px]
                font-semibold
                tracking-[-0.035em]
                text-text-primary
                sm:text-[20px]
              "
            >
              Ready to make a stronger first impression?
            </h3>

            <p
              className="
                mt-2
                text-[13px]
                leading-[1.8]
                text-text-secondary
              "
            >
              Choose your favorite template and start
              building a professional cover letter.
            </p>
          </div>

          {/* CTA BUTTON */}

          <Link
            href={CREATE_URL}
            className="
              group
              inline-flex
              min-h-[50px]
              w-full
              shrink-0
              items-center
              justify-center
              gap-2.5
              rounded-xl
              bg-[#07183F]
              px-6
              text-[13px]
              font-semibold
              text-white
              shadow-[0_10px_25px_rgba(7,24,63,0.12)]
              transition-all
              duration-200
              hover:-translate-y-0.5
              hover:bg-[#10285D]
              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-accent
              sm:w-auto
              dark:bg-accent
              dark:text-[#07183F]
            "
          >
            Create My Cover Letter

            <ArrowRight
              size={17}
              className="
                transition-transform
                duration-200
                group-hover:translate-x-1
              "
              aria-hidden="true"
            />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}