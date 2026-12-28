"use client";

import Link from "next/link";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  ArrowUpRight,
  FileText,
  Sparkles,
  Plus,
  X,
} from "lucide-react";

/* =========================================================
   QORLIQ CV — FINAL CTA

   DESIGN:
   - Reference-inspired centered CTA banner
   - Existing QORLIQ navy + teal colors
   - Light / dark mode compatible
   - Responsive layout
   - Floating document decorations
   - Smooth entrance animations
========================================================= */

const ease = [0.22, 1, 0.36, 1];

/* =========================================================
   FLOATING DOCUMENT DECORATION
========================================================= */

function FloatingDocument({
  className = "",
  rotate = 0,
  delay = 0,
  color = "#16D4CF",
  reduceMotion = false,
}) {
  return (
    <motion.div
      aria-hidden="true"
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              scale: 0.7,
              rotate: rotate - 15,
            }
      }
      whileInView={{
        opacity: 1,
        scale: 1,
        rotate,
      }}
      viewport={{
        once: true,
      }}
      animate={
        reduceMotion
          ? undefined
          : {
              y: [0, -10, 0],
            }
      }
      transition={{
        duration: 0.8,
        delay,
        ease,
      }}
      className={`
        pointer-events-none
        absolute
        z-0
        ${className}
      `}
    >
      <div
        className="
          flex
          h-12
          w-10
          items-center
          justify-center
          rounded-[5px]
          shadow-[0_8px_20px_rgba(0,0,0,0.10)]
          sm:h-14
          sm:w-12
        "
        style={{
          backgroundColor: color,
        }}
      >
        <FileText
          size={24}
          strokeWidth={1.5}
          className="text-[#07183F]/70"
        />
      </div>
    </motion.div>
  );
}

/* =========================================================
   DECORATIVE SYMBOL
========================================================= */

function DecorativeSymbol({
  className = "",
  type = "plus",
  color = "#16D4CF",
  reduceMotion = false,
}) {
  const Icon = type === "x" ? X : Plus;

  return (
    <motion.div
      aria-hidden="true"
      animate={
        reduceMotion
          ? undefined
          : {
              rotate: [0, 90, 0],
              opacity: [0.4, 0.9, 0.4],
            }
      }
      transition={{
        duration: 8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`
        pointer-events-none
        absolute
        z-0
        ${className}
      `}
      style={{
        color,
      }}
    >
      <Icon
        size={18}
        strokeWidth={2}
      />
    </motion.div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function FinalCTA() {
  const reduceMotion = useReducedMotion();

  const entrance = (delay = 0) => ({
    initial: reduceMotion
      ? false
      : {
          opacity: 0,
          y: 20,
        },

    whileInView: {
      opacity: 1,
      y: 0,
    },

    viewport: {
      once: true,
      amount: 0.3,
    },

    transition: {
      duration: reduceMotion ? 0 : 0.7,
      delay,
      ease,
    },
  });

  return (
    <section
      id="get-started"
      aria-labelledby="final-cta-heading"
      className="
        relative
        w-full
        bg-background
        px-5
        py-12
        font-sans
        sm:px-8
        sm:py-14
        lg:px-12
        lg:py-16
        xl:px-16
      "
    >
      {/* ===============================================
          CENTERED CTA BANNER
      =============================================== */}

      <motion.div
        {...entrance(0)}
        className="
          relative
          isolate
          mx-auto
          flex
          min-h-[310px]
          w-full
          max-w-[1440px]
          items-center
          justify-center
          overflow-hidden
          rounded-[20px]
          bg-[#07183F]
          px-6
          py-14
          text-center
          text-white
          sm:min-h-[350px]
          sm:rounded-[26px]
          sm:px-10
          sm:py-16
          lg:min-h-[410px]
          lg:rounded-[30px]
          lg:px-16
          lg:py-20
        "
      >
        {/* =============================================
            BACKGROUND GLOW
        ============================================= */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute
            inset-0
            -z-10
            bg-[radial-gradient(ellipse_at_50%_100%,rgba(22,212,207,0.22)_0%,rgba(16,75,104,0.36)_32%,rgba(7,24,63,0)_75%)]
          "
        />

        {/* =============================================
            DECORATIVE DOCUMENTS
        ============================================= */}

        <FloatingDocument
          className="left-[12%] top-[15%] hidden sm:block"
          rotate={22}
          delay={0.2}
          color="#16D4CF"
          reduceMotion={reduceMotion}
        />

        <FloatingDocument
          className="right-[13%] top-[42%] hidden sm:block"
          rotate={-20}
          delay={0.4}
          color="#65BDF5"
          reduceMotion={reduceMotion}
        />

        <FloatingDocument
          className="bottom-[13%] left-[7%] hidden lg:block"
          rotate={-15}
          delay={0.5}
          color="#65BDF5"
          reduceMotion={reduceMotion}
        />

        <FloatingDocument
          className="bottom-[14%] right-[8%] hidden lg:block"
          rotate={18}
          delay={0.6}
          color="#16D4CF"
          reduceMotion={reduceMotion}
        />

        {/* =============================================
            DECORATIVE SHAPES
        ============================================= */}

        <DecorativeSymbol
          className="left-[21%] top-[55%] hidden sm:block"
          type="x"
          color="#16D4CF"
          reduceMotion={reduceMotion}
        />

        <DecorativeSymbol
          className="right-[19%] top-[20%] hidden sm:block"
          type="plus"
          color="#65BDF5"
          reduceMotion={reduceMotion}
        />

        <DecorativeSymbol
          className="bottom-[18%] right-[25%] hidden lg:block"
          type="x"
          color="#16D4CF"
          reduceMotion={reduceMotion}
        />

        {/* =============================================
            CENTER CONTENT
        ============================================= */}

        <div
          className="
            relative
            z-10
            mx-auto
            flex
            w-full
            max-w-[900px]
            flex-col
            items-center
            justify-center
          "
        >
          {/* SMALL LABEL */}

          <motion.p
            {...entrance(0.05)}
            className="
              mb-5
              font-mono
              text-[10px]
              font-medium
              uppercase
              tracking-[0.22em]
              text-white/65
              sm:mb-6
            "
          >
            READY WHEN YOU ARE
          </motion.p>

          {/* MAIN HEADING */}

          <motion.h2
            {...entrance(0.1)}
            id="final-cta-heading"
            className="
              max-w-[880px]
              text-[clamp(32px,4.7vw,62px)]
              font-semibold
              leading-[1.12]
              tracking-[-0.055em]
              text-white
            "
          >
            Your next role starts on{" "}
            <span
              className="
                font-editorial
                font-normal
                italic
                text-[#16D4CF]
              "
            >
              one clean page.
            </span>
          </motion.h2>

          {/* DESCRIPTION */}

          <motion.p
            {...entrance(0.2)}
            className="
              mx-auto
              mt-5
              max-w-[650px]
              text-[13px]
              leading-[1.75]
              text-white/80
              sm:text-[15px]
            "
          >
            Create a professional CV that highlights
            your experience, communicates your strengths,
            and helps you take the next step in your career.
          </motion.p>

          {/* CTA BUTTON */}

          <motion.div
            {...entrance(0.3)}
            className="mt-8 sm:mt-9"
          >
            <Link
              href="/cv-builder"
              className="
                group
                inline-flex
                min-h-[48px]
                items-center
                justify-center
                gap-3
                rounded-[8px]
                bg-[#16D4CF]
                px-7
                text-[13px]
                font-semibold
                text-[#07183F]
                shadow-[0_10px_28px_rgba(22,212,207,0.14)]
                transition-all
                duration-300
                hover:-translate-y-0.5
                hover:bg-[#35E5DF]
                hover:shadow-[0_14px_32px_rgba(22,212,207,0.24)]
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-white
              "
            >
              Build Your CV

              <ArrowUpRight
                size={17}
                strokeWidth={2}
                className="
                  transition-transform
                  duration-300
                  group-hover:translate-x-1
                  group-hover:-translate-y-0.5
                "
                aria-hidden="true"
              />
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}