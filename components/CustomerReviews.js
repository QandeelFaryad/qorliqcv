"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Quote,
  Star,
} from "lucide-react";

/* =========================================================
   CUSTOMER REVIEWS

   DEMONSTRATION CONTENT
   Replace with genuine customer reviews before publishing.
========================================================= */

const reviews = [
  {
    id: 1,
    name: "Customer Review 01",
    role: "Software Developer",
    location: "United Kingdom",
    rating: 5,
    review:
      "The CV and cover letter templates are clean, modern, and professional. I especially like the live preview, which makes it easy to customize documents and see changes instantly.",
    template: "Tech Minimal",
    initials: "01",
  },
  {
    id: 2,
    name: "Customer Review 02",
    role: "Operations Manager",
    location: "Saudi Arabia",
    rating: 5,
    review:
      "QORLIQ CV makes preparing job applications much easier. I can organize my professional experience into a well-structured CV and create a matching cover letter for different opportunities.",
    template: "London Executive",
    initials: "02",
  },
  {
    id: 3,
    name: "Customer Review 03",
    role: "Recent Graduate",
    location: "Canada",
    rating: 5,
    review:
      "The step-by-step process is simple and easy to follow. Having professional CV designs and cover letter writing tools in one place makes preparing job applications more convenient.",
    template: "Graduate Fresh",
    initials: "03",
  },
  {
    id: 4,
    name: "Customer Review 04",
    role: "Business Administrator",
    location: "United Kingdom",
    rating: 5,
    review:
      "I appreciate the clean interface and professional document layouts. Creating a CV and personalizing a cover letter feels straightforward without having to worry about complicated formatting.",
    template: "Clean ATS",
    initials: "04",
  },
  {
    id: 5,
    name: "Customer Review 05",
    role: "Project Coordinator",
    location: "Germany",
    rating: 5,
    review:
      "The professional templates are well organized and easy to read. I particularly like being able to tailor my CV and cover letter to different positions while maintaining a consistent presentation.",
    template: "EU Photo Document",
    initials: "05",
  },
];

/* =========================================================
   ANIMATION
========================================================= */

const ease = [0.22, 1, 0.36, 1];

/* =========================================================
   STAR RATING
========================================================= */

function StarRating({ rating }) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          size={15}
          strokeWidth={1.5}
          className={
            index < rating
              ? "fill-accent text-accent"
              : "text-border-strong"
          }
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

/* =========================================================
   REVIEW CARD
========================================================= */

function ReviewCard({ review, featured = false }) {
  return (
    <article
      className={`
        relative
        flex
        h-full
        min-w-0
        flex-col
        overflow-hidden
        rounded-[18px]
        border
        p-6
        transition-colors
        duration-300
        sm:p-8

        ${
          featured
            ? `
              border-[#07183f]
              bg-[#07183f]
              text-white
              dark:border-accent/30
              dark:bg-[#102044]
            `
            : `
              border-border
              bg-surface
              text-text-primary
            `
        }
      `}
    >
      {/* TOP */}

      <div className="flex items-start justify-between gap-4">
        <StarRating rating={review.rating} />

        <Quote
          size={26}
          strokeWidth={1.3}
          className={
            featured
              ? "text-accent/70"
              : "text-accent"
          }
        />
      </div>

      {/* REVIEW */}

      <blockquote
        className={`
          mt-8
          flex-1
          text-[18px]
          font-medium
          leading-[1.65]
          tracking-[-0.025em]
          sm:text-[20px]

          ${
            featured
              ? "text-white"
              : "text-text-primary"
          }
        `}
      >
        “{review.review}”
      </blockquote>

      {/* DIVIDER */}

      <div
        className={`
          my-8
          h-px
          w-full

          ${
            featured
              ? "bg-white/20"
              : "bg-border"
          }
        `}
      />

      {/* CUSTOMER */}

      <div className="flex items-center gap-3">
        <div
          className={`
            flex
            h-11
            w-11
            shrink-0
            items-center
            justify-center
            rounded-full
            text-[12px]
            font-bold

            ${
              featured
                ? "bg-accent text-[#061747]"
                : "bg-background-muted text-text-primary"
            }
          `}
        >
          {review.initials}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`
              text-[13px]
              font-semibold

              ${
                featured
                  ? "text-white"
                  : "text-text-primary"
              }
            `}
          >
            {review.name}
          </p>

          <p
            className={`
              mt-1
              text-[11px]
              leading-relaxed

              ${
                featured
                  ? "text-white/70"
                  : "text-text-secondary"
              }
            `}
          >
            {review.role} · {review.location}
          </p>
        </div>
      </div>

      {/* TEMPLATE */}

      <div
        className={`
          mt-6
          flex
          items-center
          justify-between
          gap-3
          border-t
          pt-4

          ${
            featured
              ? "border-white/15"
              : "border-border"
          }
        `}
      >
        <span
          className={`
            font-mono
            text-[10px]
            uppercase
            tracking-[0.1em]

            ${
              featured
                ? "text-white/60"
                : "text-text-muted"
            }
          `}
        >
          Template used
        </span>

        <span
          className={`
            text-[11px]
            font-semibold

            ${
              featured
                ? "text-accent"
                : "text-text-primary"
            }
          `}
        >
          {review.template}
        </span>
      </div>
    </article>
  );
}

/* =========================================================
   MAIN SECTION
========================================================= */

export default function CustomerReviews() {
  const reduceMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);

  const total = reviews.length;

  // Keep the current review available to native wheel listeners without
  // reattaching listeners after every state change.
  const carouselRef = useRef(null);
  const activeIndexRef = useRef(0);
  const wheelLockedUntilRef = useRef(0);
  const touchStartRef = useRef(null);
  const [slideDirection, setSlideDirection] = useState(1);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const changeReview = useCallback((direction) => {
    setSlideDirection(direction >= 0 ? 1 : -1);
    setActiveIndex((previous) => {
      const next = (previous + direction + total) % total;
      activeIndexRef.current = next;
      return next;
    });
  }, [total]);

  // When the pointer is over the reviews, mouse-wheel and trackpad gestures
  // advance one card at a time. Outside this area, page scrolling is normal.
  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const handleWheel = (event) => {
      if (event.ctrlKey) return; // Preserve browser pinch-to-zoom.
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.deltaY;
      if (Math.abs(delta) < 8) return;

      const direction = delta > 0 ? 1 : -1;
      const current = activeIndexRef.current;
      const atBoundary = direction > 0
        ? current === total - 1
        : current === 0;

      // Let the page continue scrolling at either end of the reviews.
      if (atBoundary) return;

      event.preventDefault();
      const now = performance.now();
      if (now < wheelLockedUntilRef.current) return;
      wheelLockedUntilRef.current = now + 480;

      setSlideDirection(direction);
      activeIndexRef.current = current + direction;
      setActiveIndex(current + direction);
    };

    carousel.addEventListener('wheel', handleWheel, { passive: false });
    return () => carousel.removeEventListener('wheel', handleWheel);
  }, [total]);

  const handleTouchStart = (event) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    // Only horizontal thumb swipes change reviews. Vertical swipes scroll
    // the page normally without triggering a carousel transition.
    if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
    changeReview(dx < 0 ? 1 : -1);
  };

  const visibleReviews = [
    reviews[activeIndex],
    reviews[(activeIndex + 1) % total],
    reviews[(activeIndex + 2) % total],
  ];

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="
        relative
        w-full
        overflow-hidden
        bg-background-soft
        py-24
        sm:py-28
        lg:py-36
      "
    >
      <div
        className="
          mx-auto
          w-full
          max-w-[1440px]
          px-5
          sm:px-8
          lg:px-12
          xl:px-16
        "
      >
        {/* ============================================
            SECTION INTRODUCTION
        ============================================ */}

        <div
          className="
            grid
            grid-cols-1
            items-end
            gap-8
            lg:grid-cols-[1.2fr_0.8fr]
            lg:gap-16
          "
        >
          {/* LEFT */}

          <div>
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
              viewport={{ once: true }}
              transition={{
                duration: 0.6,
                ease,
              }}
              className="mb-8 flex items-center gap-3"
            >
              <span
                className="
                  font-mono
                  text-[10px]
                  font-medium
                  uppercase
                  tracking-[0.19em]
                  text-text-muted
                "
              >
                Customer Experiences
              </span>

              <span
                aria-hidden="true"
                className="h-px w-9 bg-accent"
              />
            </motion.div>

            {/* HEADING */}

            <h2
              id="reviews-heading"
              className="
                max-w-[850px]
                text-[clamp(3rem,6vw,6.2rem)]
                font-semibold
                leading-[1.04]
                tracking-[-0.075em]
                text-text-primary
              "
            >
              <motion.span
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 35,
                      }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.8,
                  ease,
                }}
                className="block"
              >
                Built for people.
              </motion.span>

              <motion.span
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 35,
                      }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.8,
                  delay: 0.12,
                  ease,
                }}
                className="block"
              >
                <span className="relative inline-block">
                  <span
                    className="
                      relative
                      z-10
                      font-editorial
                      font-normal
                      italic
                      tracking-[-0.07em]
                    "
                  >
                    Going places.
                  </span>

                  {/* CYAN HIGHLIGHT */}

                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.8,
                      delay: 0.65,
                      ease,
                    }}
                    style={{
                      transformOrigin: "left",
                    }}
                    className="
                      absolute
                      bottom-[0.06em]
                      left-0
                      z-0
                      h-[0.27em]
                      w-full
                      bg-accent
                    "
                  />
                </span>
              </motion.span>
            </h2>
          </div>

          {/* RIGHT */}

          <motion.p
            initial={
              reduceMotion
                ? false
                : {
                    opacity: 0,
                    y: 25,
                  }
            }
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{ once: true }}
            transition={{
              duration: 0.8,
              delay: 0.2,
              ease,
            }}
            className="
              max-w-[400px]
              text-[16px]
              leading-[1.85]
              text-text-secondary
              lg:ml-auto
              lg:pb-3
            "
          >
            A professional CV should make the process
            feel simpler. Explore how different
            professionals might use QORLIQ CV to
            present their experience with confidence.
          </motion.p>
        </div>

        {/* ============================================
            DEMO LABEL
        ============================================ */}

        <div
          className="
            mt-14
            flex
            flex-wrap
            items-center
            justify-between
            gap-4
            sm:mt-16
          "
        >
          <p
            className="
              text-[11px]
              font-medium
              text-text-muted
            "
          >
            Sample testimonials — demonstration content
          </p>

          {/* CONTROLS */}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeReview(-1)}
              aria-label="Previous review"
              className="
                flex
                h-11
                w-11
                items-center
                justify-center
                rounded-full
                border
                border-border-strong
                bg-surface
                text-text-primary
                transition-all
                duration-200
                hover:border-accent
                hover:bg-background-muted
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-accent
              "
            >
              <ArrowLeft size={18} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => changeReview(1)}
              aria-label="Next review"
              className="
                flex
                h-11
                w-11
                items-center
                justify-center
                rounded-full
                bg-[#07183f]
                text-white
                transition-all
                duration-200
                hover:bg-[#102b66]
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-accent

                dark:bg-accent
                dark:text-[#061747]
                dark:hover:bg-accent-hover
              "
            >
              <ArrowRight size={18} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* ============================================
            REVIEW CAROUSEL
        ============================================ */}

        <div
          ref={carouselRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => { touchStartRef.current = null; }}
          className="
            relative
            mt-6
            min-h-[390px]
            select-none
            [touch-action:pan-y]
          "
          aria-label="Customer reviews — swipe left or right to browse"
          aria-live="polite"
          aria-atomic="false"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeIndex}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      x: slideDirection * 35,
                    }
              }
              animate={{
                opacity: 1,
                x: 0,
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      x: -35,
                    }
              }
              transition={{
                duration: 0.4,
                ease,
              }}
              className="
                grid
                grid-cols-1
                gap-4
                md:grid-cols-2
                xl:grid-cols-3
              "
            >
              {visibleReviews.map((review, index) => (
                <div
                  key={review.id}
                  className={`
                    min-w-0

                    ${
                      index === 2
                        ? "hidden xl:block"
                        : index === 1
                          ? "hidden md:block"
                          : ""
                    }
                  `}
                >
                  <ReviewCard
                    review={review}
                    featured={index === 0}
                  />
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ============================================
            PAGINATION
        ============================================ */}

        <div
          className="
            mt-9
            flex
            items-center
            justify-between
            gap-5
          "
        >
          <div
            className="
              flex
              items-center
              gap-2
            "
            aria-label="Choose review"
          >
            {reviews.map((review, index) => (
              <button
                key={review.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Go to review ${index + 1}`}
                aria-current={
                  activeIndex === index
                    ? "true"
                    : undefined
                }
                className={`
                  h-[6px]
                  rounded-full
                  transition-all
                  duration-300
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-accent

                  ${
                    activeIndex === index
                      ? "w-9 bg-accent"
                      : "w-3 bg-border-strong hover:bg-text-muted"
                  }
                `}
              />
            ))}
          </div>

          <span
            className="
              font-mono
              text-[11px]
              text-text-muted
            "
          >
            {String(activeIndex + 1).padStart(2, "0")}
            <span className="mx-2">/</span>
            {String(total).padStart(2, "0")}
          </span>
        </div>

        {/* ============================================
            BOTTOM LINK
        ============================================ */}

        <div
          className="
            mt-14
            flex
            justify-center
            border-t
            border-border
            pt-10
          "
        >
          <a
            href="/cv-builder"
            className="
              group
              inline-flex
              min-h-12
              items-center
              gap-3
              rounded-xl
              bg-[#07183f]
              px-7
              text-[13px]
              font-semibold
              text-white
              transition-all
              duration-300
              hover:-translate-y-0.5
              hover:bg-[#102b66]

              dark:bg-accent
              dark:text-[#061747]
              dark:hover:bg-accent-hover
            "
          >
            Create Your Professional CV

            <ArrowUpRight
              size={17}
              className="
                transition-transform
                duration-300
                group-hover:translate-x-0.5
                group-hover:-translate-y-0.5
              "
            />
          </a>
        </div>
      </div>
    </section>
  );
}