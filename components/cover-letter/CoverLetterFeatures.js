"use client";

import Link from "next/link";

import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  PenLine,
  Sparkles,
  WandSparkles,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

/* =========================================================
   QORLIQ CV — COVER LETTER FEATURES

   DESIGN HIERARCHY
   ---------------------------------------------------------
   Font: Rubik (inherited from website)

   Primary: #07183F
   Accent: #16D4CF

   Background:
   - bg-background
   - bg-surface

   Typography:
   - text-text-primary
   - text-text-secondary

   Layout:
   - Reference-inspired four-column design
   - Large illustrated square panels
   - Heading and description below illustrations
   - Centered primary CTA

   Responsive:
   - Desktop: 4 columns
   - Tablet: 2 columns
   - Mobile: 1 column
========================================================= */

const CREATE_URL = "/cover-letter/create";

const EASE = [0.22, 1, 0.36, 1];

/* =========================================================
   FEATURE CONTENT
========================================================= */

const FEATURES = [
  {
    id: "templates",

    title: "Professional Cover Letter Templates",

    description:
      "Choose from 15 distinctive cover letter designs to present your experience with confidence.",

    illustration: "templates",
  },

  {
    id: "personalization",

    title: "Personalize Every Application",

    description:
      "Tailor your cover letter to the job, company and professional strengths you want to highlight.",

    illustration: "personalization",
  },

  {
    id: "ai",

    title: "AI-Powered Writing Assistance",

    description:
      "Get intelligent writing suggestions to communicate your experience clearly and professionally.",

    illustration: "ai",
  },

  {
    id: "download",

    title: "Review & Download Your Letter",

    description:
      "Review the final layout, refine your content and prepare a polished letter for your next application.",

    illustration: "download",
  },
];

/* =========================================================
   SHARED ILLUSTRATION FRAME

   Reference-style:
   - Equal square panels
   - Soft QORLIQ teal background
   - Large centered illustrations
   - No heavy borders
   - Subtle bottom fade
========================================================= */

function IllustrationFrame({ children }) {
  return (
    <div
      className="
        relative
        isolate
        aspect-square
        w-full
        overflow-hidden
        rounded-[24px]
        bg-[#EAF9F8]
        dark:bg-[#102F3D]
      "
    >
      {/* BACKGROUND DEPTH */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-0
          -z-10
          bg-[radial-gradient(ellipse_at_50%_80%,rgba(22,212,207,0.09),transparent_70%)]
        "
      />

      {children}

      {/* SOFT LOWER FADE */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-x-0
          bottom-0
          z-20
          h-[23%]
          bg-gradient-to-t
          from-[#EAF9F8]
          via-[#EAF9F8]/65
          to-transparent
          dark:from-[#102F3D]
          dark:via-[#102F3D]/65
        "
      />
    </div>
  );
}

/* =========================================================
   DOCUMENT PLACEHOLDER LINES
========================================================= */

function DocumentLines({
  count = 5,
  color = "bg-[#DCE8EB]",
}) {
  const widths = [
    "100%",
    "95%",
    "98%",
    "84%",
    "100%",
    "74%",
    "92%",
  ];

  return (
    <div className="space-y-[5px]">
      {Array.from({
        length: count,
      }).map((_, index) => (
        <div
          key={index}
          className={`
            h-[3px]
            rounded-full
            ${color}
          `}
          style={{
            width: widths[index % widths.length],
          }}
        />
      ))}
    </div>
  );
}

/* =========================================================
   ILLUSTRATION 01

   COVER LETTER TEMPLATES

   Reference-inspired:
   - Large white letter
   - Positioned slightly lower
   - Visible document content
   - Subtle stacked paper effect
========================================================= */

function TemplatesIllustration() {
  return (
    <IllustrationFrame>
      <div
        className="
          absolute
          inset-0
          flex
          items-end
          justify-center
          overflow-hidden
        "
      >
        {/* BACK DOCUMENT */}

        <div
          className="
            absolute
            bottom-[-19%]
            left-[19%]
            h-[96%]
            w-[66%]
            rotate-[-5deg]
            rounded-t-[8px]
            bg-white/65
            shadow-[0_10px_30px_rgba(7,24,63,0.04)]
          "
        />

        {/* MAIN DOCUMENT */}

        <div
          className="
            relative
            bottom-[-8%]
            h-[92%]
            w-[65%]
            overflow-hidden
            rounded-t-[8px]
            bg-white
            px-[6%]
            py-[7%]
            shadow-[0_16px_40px_rgba(7,24,63,0.10)]
          "
        >
          {/* NAME */}

          <h4
            className="
              text-[clamp(15px,1.6vw,22px)]
              font-bold
              leading-[0.98]
              tracking-[-0.06em]
              text-[#07183F]
            "
          >
            OLIVER
            <br />
            BENNETT
          </h4>

          {/* PROFESSION */}

          <p
            className="
              mt-2
              text-[7px]
              font-semibold
              uppercase
              tracking-[0.08em]
              text-[#54707A]
            "
          >
            Operations Director
          </p>

          {/* DIVIDER */}

          <div className="my-4 h-px bg-[#A9C5C8]" />

          {/* RECIPIENT */}

          <div className="space-y-1">
            <p className="text-[7px] font-medium text-[#526B77]">
              28 December 2026
            </p>

            <p className="text-[7px] text-[#526B77]">
              Recruitment Manager
            </p>

            <p className="text-[7px] text-[#526B77]">
              Westbridge Group
            </p>
          </div>

          {/* GREETING */}

          <p
            className="
              mt-5
              text-[8px]
              font-semibold
              text-[#263E4B]
            "
          >
            Dear Hiring Manager,
          </p>

          {/* PARAGRAPHS */}

          <div className="mt-3">
            <DocumentLines count={6} />
          </div>

          <div className="mt-5">
            <DocumentLines count={6} />
          </div>

          <div className="mt-5">
            <DocumentLines count={5} />
          </div>

          <div className="mt-5">
            <DocumentLines count={4} />
          </div>

          {/* SIGNATURE */}

          <p className="mt-5 text-[7px] text-[#526B77]">
            Yours sincerely,
          </p>

          <p
            className="
              mt-2
              text-[9px]
              font-semibold
              text-[#07183F]
            "
          >
            Oliver Bennett
          </p>
        </div>

        {/* SMALL REFERENCE-STYLE DECORATION */}

        <div
          aria-hidden="true"
          className="
            absolute
            right-[11%]
            top-[11%]
            rotate-[25deg]
          "
        >
          <div className="h-px w-7 bg-[#537B83]" />

          <div className="ml-4 mt-2 h-px w-4 bg-[#537B83]" />
        </div>
      </div>
    </IllustrationFrame>
  );
}

/* =========================================================
   ILLUSTRATION 02

   PERSONALIZATION

   Reference-inspired:
   - Large floating professional form
   - Centralized composition
   - Subtle stacked background panels
   - Minimal QORLIQ styling
========================================================= */

function PersonalizationIllustration() {
  return (
    <IllustrationFrame>
      <div
        className="
          absolute
          inset-0
          flex
          items-center
          justify-center
          px-5
        "
      >
        {/* BACKGROUND PANEL */}

        <div
          className="
            absolute
            left-[19%]
            top-[20%]
            h-[70%]
            w-[63%]
            rotate-[5deg]
            rounded-[13px]
            bg-white/55
          "
        />

        {/* MAIN FORM CARD */}

        <div
          className="
            relative
            z-10
            w-[78%]
            max-w-[285px]
            overflow-hidden
            rounded-[13px]
            bg-white
            shadow-[0_18px_42px_rgba(7,24,63,0.10)]
          "
        >
          {/* CARD HEADER */}

          <div
            className="
              flex
              items-center
              gap-3
              border-b
              border-[#E7EFF0]
              px-4
              py-4
            "
          >
            <div
              className="
                flex
                h-10
                w-10
                shrink-0
                items-center
                justify-center
                rounded-[10px]
                bg-[#E3F9F7]
                text-[#0D9994]
              "
            >
              <BriefcaseBusiness
                size={20}
                strokeWidth={1.8}
              />
            </div>

            <div className="min-w-0">
              <h4
                className="
                  text-[12px]
                  font-semibold
                  text-[#07183F]
                "
              >
                Job Details
              </h4>

              <p
                className="
                  mt-1
                  text-[9px]
                  text-[#81959D]
                "
              >
                Personalize your cover letter
              </p>
            </div>
          </div>

          {/* INPUT PREVIEWS */}

          <div className="space-y-3.5 px-4 py-4">
            {/* POSITION */}

            <div>
              <p
                className="
                  mb-1.5
                  text-[9px]
                  font-semibold
                  text-[#657C85]
                "
              >
                Position
              </p>

              <div
                className="
                  flex
                  h-9
                  items-center
                  gap-2
                  rounded-[7px]
                  border
                  border-[#E0EAEC]
                  bg-[#FBFDFD]
                  px-3
                "
              >
                <BriefcaseBusiness
                  size={13}
                  className="text-[#0FA5A0]"
                />

                <span
                  className="
                    truncate
                    text-[10px]
                    font-medium
                    text-[#29434C]
                  "
                >
                  Marketing Manager
                </span>
              </div>
            </div>

            {/* COMPANY */}

            <div>
              <p
                className="
                  mb-1.5
                  text-[9px]
                  font-semibold
                  text-[#657C85]
                "
              >
                Company
              </p>

              <div
                className="
                  flex
                  h-9
                  items-center
                  gap-2
                  rounded-[7px]
                  border
                  border-[#E0EAEC]
                  bg-[#FBFDFD]
                  px-3
                "
              >
                <Building2
                  size={13}
                  className="text-[#0FA5A0]"
                />

                <span
                  className="
                    truncate
                    text-[10px]
                    font-medium
                    text-[#29434C]
                  "
                >
                  Horizon Digital
                </span>
              </div>
            </div>

            {/* SKILLS */}

            <div>
              <p
                className="
                  mb-1.5
                  text-[9px]
                  font-semibold
                  text-[#657C85]
                "
              >
                Key Strengths
              </p>

              <div
                className="
                  flex
                  min-h-[43px]
                  flex-wrap
                  items-center
                  gap-1.5
                  rounded-[7px]
                  border
                  border-[#E0EAEC]
                  bg-[#FBFDFD]
                  p-2
                "
              >
                {[
                  "Leadership",
                  "Strategy",
                  "Marketing",
                ].map((item) => (
                  <span
                    key={item}
                    className="
                      rounded-[5px]
                      bg-[#E3F9F7]
                      px-2
                      py-1
                      text-[8px]
                      font-semibold
                      text-[#0C817D]
                    "
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* BOTTOM STATUS */}

          <div
            className="
              flex
              items-center
              gap-2
              border-t
              border-[#E7EFF0]
              px-4
              py-3
            "
          >
            <CheckCircle2
              size={15}
              className="text-[#0FAF9D]"
            />

            <span
              className="
                text-[10px]
                font-medium
                text-[#0C817D]
              "
            >
              Ready to personalize
            </span>
          </div>
        </div>

        {/* DECORATIVE CURVE */}

        <div
          aria-hidden="true"
          className="
            absolute
            right-[9%]
            top-[16%]
            h-10
            w-10
            rotate-[-25deg]
            rounded-full
            border
            border-[#80BAB8]
            border-b-transparent
            border-l-transparent
          "
        />
      </div>
    </IllustrationFrame>
  );
}

/* =========================================================
   ILLUSTRATION 03

   AI WRITING

   Reference-inspired:
   - Top white status bar
   - Center AI network
   - Small surrounding icons
   - Bottom white action bar
========================================================= */

function AIWritingIllustration() {
  return (
    <IllustrationFrame>
      <div
        className="
          absolute
          inset-0
          flex
          flex-col
          items-center
          justify-center
          gap-2
        "
      >
        {/* TOP STATUS */}

        <div
          className="
            relative
            z-10
            flex
            h-[48px]
            w-[80%]
            max-w-[310px]
            items-center
            justify-center
            gap-2
            rounded-[9px]
            bg-white/95
            shadow-[0_8px_24px_rgba(7,24,63,0.07)]
          "
        >
          <Check
            size={18}
            strokeWidth={2.5}
            className="text-[#0CACAA]"
          />

          <span
            className="
              text-[12px]
              font-medium
              text-[#263D48]
            "
          >
            Professional draft ready
          </span>
        </div>

        {/* CENTER NETWORK */}

        <div
          className="
            relative
            flex
            h-[52%]
            w-full
            items-center
            justify-center
          "
        >
          {/* NETWORK RING */}

          <div
            aria-hidden="true"
            className="
              absolute
              h-[63%]
              w-[65%]
              rounded-[50%]
              border
              border-dashed
              border-[#A8D9D7]
            "
          />

          {/* CENTER ICON */}

          <div
            className="
              relative
              z-10
              flex
              h-[78px]
              w-[78px]
              items-center
              justify-center
              rounded-[22px]
              bg-white
              shadow-[0_14px_38px_rgba(7,24,63,0.09)]
            "
          >
            <WandSparkles
              size={35}
              strokeWidth={1.7}
              className="text-[#0EA9A5]"
            />
          </div>

          {/* TOP LEFT */}

          <div
            className="
              absolute
              left-[16%]
              top-[13%]
              flex
              h-11
              w-11
              items-center
              justify-center
              rounded-full
              bg-white
              shadow-[0_7px_22px_rgba(7,24,63,0.06)]
            "
          >
            <FileText
              size={19}
              className="text-[#0E9894]"
            />
          </div>

          {/* TOP RIGHT */}

          <div
            className="
              absolute
              right-[16%]
              top-[18%]
              flex
              h-11
              w-11
              items-center
              justify-center
              rounded-full
              bg-white
              shadow-[0_7px_22px_rgba(7,24,63,0.06)]
            "
          >
            <PenLine
              size={19}
              className="text-[#0E9894]"
            />
          </div>

          {/* BOTTOM LEFT */}

          <div
            className="
              absolute
              bottom-[9%]
              left-[22%]
              flex
              h-10
              w-10
              items-center
              justify-center
              rounded-full
              bg-white
              shadow-[0_7px_22px_rgba(7,24,63,0.06)]
            "
          >
            <Sparkles
              size={18}
              className="text-[#0E9894]"
            />
          </div>

          {/* BOTTOM RIGHT */}

          <div
            className="
              absolute
              bottom-[9%]
              right-[22%]
              flex
              h-10
              w-10
              items-center
              justify-center
              rounded-full
              bg-white
              shadow-[0_7px_22px_rgba(7,24,63,0.06)]
            "
          >
            <CheckCircle2
              size={19}
              className="text-[#11BFAF]"
            />
          </div>
        </div>

        {/* BOTTOM STATUS */}

        <div
          className="
            relative
            z-10
            flex
            h-[46px]
            w-[80%]
            max-w-[310px]
            items-center
            justify-center
            gap-2
            rounded-[9px]
            bg-white/95
            shadow-[0_8px_24px_rgba(7,24,63,0.07)]
          "
        >
          <Sparkles
            size={16}
            className="text-[#0EA9A5]"
          />

          <span
            className="
              text-[12px]
              font-medium
              text-[#0C817D]
            "
          >
            Improve your writing
          </span>
        </div>
      </div>
    </IllustrationFrame>
  );
}

/* =========================================================
   ILLUSTRATION 04

   REVIEW & DOWNLOAD

   Reference-inspired:
   - Soft background bars
   - Main letter preview
   - Floating completion status
   - Minimal decorative elements
========================================================= */

function DownloadIllustration() {
  return (
    <IllustrationFrame>
      <div
        className="
          absolute
          inset-0
          flex
          items-center
          justify-center
        "
      >
        {/* BACKGROUND BARS */}

        <div
          aria-hidden="true"
          className="
            absolute
            inset-x-[13%]
            bottom-[21%]
            flex
            h-[48%]
            items-end
            justify-between
            gap-3
          "
        >
          {[35, 52, 70, 88].map(
            (height, index) => (
              <div
                key={index}
                className="
                  w-[18%]
                  rounded-t-[5px]
                  bg-[#BCEBE7]
                  opacity-75
                "
                style={{
                  height: `${height}%`,
                }}
              />
            )
          )}
        </div>

        {/* MAIN DOCUMENT */}

        <div
          className="
            absolute
            bottom-[17%]
            left-[13%]
            z-10
            flex
            h-[60%]
            w-[45%]
            flex-col
            overflow-hidden
            rounded-[9px]
            bg-white
            p-4
            shadow-[0_15px_35px_rgba(7,24,63,0.11)]
          "
        >
          {/* DOCUMENT HEADING */}

          <div
            className="
              h-[7px]
              w-[73%]
              rounded-full
              bg-[#07183F]
            "
          />

          <div
            className="
              mt-2
              h-[4px]
              w-[52%]
              rounded-full
              bg-[#9CB8BF]
            "
          />

          <div className="my-4 h-px bg-[#D9E8E9]" />

          {/* DOCUMENT CONTENT */}

          <DocumentLines count={5} />

          <div className="mt-4">
            <DocumentLines count={5} />
          </div>

          <div className="mt-4">
            <DocumentLines count={4} />
          </div>

          {/* SIGNATURE */}

          <div
            className="
              mt-5
              h-[6px]
              w-[45%]
              rounded-full
              bg-[#07183F]
            "
          />
        </div>

        {/* FLOATING COMPLETION CARD */}

        <div
          className="
            absolute
            bottom-[27%]
            right-[7%]
            z-10
            flex
            items-center
            gap-2.5
            rounded-[12px]
            bg-white
            px-3
            py-3
            shadow-[0_12px_32px_rgba(7,24,63,0.12)]
          "
        >
          <div
            className="
              flex
              h-9
              w-9
              shrink-0
              items-center
              justify-center
              rounded-full
              bg-[#DFF8EF]
              text-[#10A981]
            "
          >
            <Check
              size={19}
              strokeWidth={2.5}
            />
          </div>

          <div>
            <p
              className="
                text-[11px]
                font-semibold
                text-[#07183F]
              "
            >
              Letter ready
            </p>

            <p
              className="
                mt-1
                text-[9px]
                text-[#789098]
              "
            >
              Final version
            </p>
          </div>
        </div>

        {/* TOP ICON */}

        <div
          className="
            absolute
            right-[14%]
            top-[17%]
            flex
            h-11
            w-11
            items-center
            justify-center
            rounded-full
            bg-white
            text-[#0DA8A2]
            shadow-[0_8px_22px_rgba(7,24,63,0.07)]
          "
        >
          <FileCheck2 size={21} />
        </div>

        {/* BOTTOM ICON */}

        <div
          className="
            absolute
            bottom-[12%]
            right-[22%]
            flex
            h-10
            w-10
            items-center
            justify-center
            rounded-full
            bg-white
            text-[#0DA8A2]
            shadow-[0_8px_22px_rgba(7,24,63,0.07)]
          "
        >
          <Download size={19} />
        </div>
      </div>
    </IllustrationFrame>
  );
}

/* =========================================================
   ILLUSTRATION REGISTRY
========================================================= */

const ILLUSTRATIONS = {
  templates: TemplatesIllustration,

  personalization: PersonalizationIllustration,

  ai: AIWritingIllustration,

  download: DownloadIllustration,
};

/* =========================================================
   FEATURE CARD

   No outer card border.
   Illustration above.
   Heading and description below.
   Matches the reference image structure.
========================================================= */

function FeatureCard({ feature, index }) {
  const reduceMotion = useReducedMotion();

  const Illustration =
    ILLUSTRATIONS[feature.illustration];

  return (
    <motion.article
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
        amount: 0.15,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.55,

        delay: reduceMotion
          ? 0
          : index * 0.07,

        ease: EASE,
      }}
      className="
        group
        flex
        min-w-0
        flex-col
      "
    >
      {/* ILLUSTRATION */}

      <div
        className="
          overflow-hidden
          rounded-[24px]
          transition-transform
          duration-300
          group-hover:-translate-y-1
          motion-reduce:transform-none
        "
      >
        <Illustration />
      </div>

      {/* FEATURE INFORMATION */}

      <div
        className="
          flex
          flex-1
          flex-col
          px-1
          pt-6
          text-center
        "
      >
        {/* TITLE */}

        <h3
          className="
            text-[17px]
            font-semibold
            leading-[1.4]
            tracking-[-0.035em]
            text-text-primary
            sm:text-[18px]
          "
        >
          {feature.title}
        </h3>

        {/* DESCRIPTION */}

        <p
          className="
            mx-auto
            mt-3
            max-w-[340px]
            text-[13px]
            leading-[1.85]
            text-text-secondary
            sm:text-[14px]
          "
        >
          {feature.description}
        </p>
      </div>
    </motion.article>
  );
}

/* =========================================================
   MAIN COMPONENT

   HEADING:
   Same hierarchy as existing QORLIQ CV components.

   - Rubik
   - font-semibold
   - clamp(30px, 4.5vw, 49px)
   - tracking -0.055em
   - text-text-primary
   - text-accent
========================================================= */

export default function CoverLetterFeatures() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="cover-letter-features"
      aria-labelledby="cover-letter-features-title"
      className="
        relative
        w-full
        overflow-hidden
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
      <div
        className="
          mx-auto
          w-full
          max-w-[1440px]
        "
      >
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
            amount: 0.25,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.55,
            ease: EASE,
          }}
          className="
            mx-auto
            max-w-[950px]
            text-center
          "
        >
          {/* SMALL LABEL */}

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
            <Sparkles
              size={14}
              className="text-accent"
              aria-hidden="true"
            />

            Everything You Need
          </span>

          {/* MAIN HEADING */}

          <h2
            id="cover-letter-features-title"
            className="
              mx-auto
              mt-6
              max-w-[900px]
              text-[clamp(30px,4.5vw,49px)]
              font-semibold
              leading-[1.15]
              tracking-[-0.055em]
              text-text-primary
            "
          >
            Everything you need to create{" "}
            <span className="text-accent">
              a standout cover letter.
            </span>
          </h2>

          {/* DESCRIPTION */}

          <p
            className="
              mx-auto
              mt-5
              max-w-[650px]
              text-[14px]
              leading-[1.9]
              text-text-secondary
              sm:text-[15px]
            "
          >
            Discover the tools designed to make
            professional cover letter writing
            simpler, clearer and more personal.
          </p>
        </motion.div>

        {/* =========================================
            FOUR ILLUSTRATION CARDS
        ========================================= */}

        <div
          className="
            mt-14
            grid
            grid-cols-1
            items-start
            gap-x-6
            gap-y-12
            sm:mt-16
            sm:grid-cols-2
            lg:grid-cols-4
            lg:gap-x-7
          "
        >
          {FEATURES.map((feature, index) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              index={index}
            />
          ))}
        </div>

        {/* =========================================
            BOTTOM CENTER CTA
        ========================================= */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : {
                  opacity: 0,
                  y: 15,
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
            duration: reduceMotion ? 0 : 0.5,
            ease: EASE,
          }}
          className="
            mt-14
            flex
            justify-center
            sm:mt-16
          "
        >
          <Link
            href={CREATE_URL}
            className="
              group
              inline-flex
              min-h-[52px]
              w-full
              items-center
              justify-center
              gap-2.5
              rounded-xl
              bg-[#07183F]
              px-8
              text-[13px]
              font-semibold
              text-white
              shadow-[0_10px_25px_rgba(7,24,63,0.12)]
              transition-all
              duration-200
              hover:-translate-y-0.5
              hover:bg-[#10285D]
              hover:shadow-[0_14px_30px_rgba(7,24,63,0.16)]
              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-accent
              sm:w-auto
              dark:bg-accent
              dark:text-[#07183F]
              dark:hover:bg-accent/90
              motion-reduce:transform-none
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