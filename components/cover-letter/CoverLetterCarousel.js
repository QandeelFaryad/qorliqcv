"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import LetterStart from "./LetterStart";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  COVER_LETTER_TEMPLATES,
  CoverLetterDocument,
} from "./CoverLetterDocument";
import { motion, useReducedMotion } from "motion/react";
import CreateCoverLetterButton from "@/components/cover-letter/CreateCoverLetterButton";

/* =========================================================
   QORLIQ CV — COVER LETTER CAROUSEL

   FEATURES
   ---------------------------------------------------------
   - Single centered template on mobile
   - Equal left and right spacing
   - Multiple templates on desktop
   - Automatic sliding every 2 seconds
   - Infinite carousel
   - Previous / Next navigation
   - Mobile swipe support
   - Responsive resize correction
   - Light / Dark mode
   - Original template designs preserved
   - Reduced-motion support
========================================================= */

const AUTO_SLIDE_INTERVAL = 2000;

const INTERACTION_PAUSE = 3500;



const TOTAL = COVER_LETTER_TEMPLATES.length;

/* =========================================================
   SHARED BUTTON DESIGN
========================================================= */

const PRIMARY_BUTTON = `
  bg-[#07183F]
  text-white
  hover:bg-[#12305B]

  dark:bg-[#16D4CF]
  dark:text-[#07183F]
  dark:hover:bg-[#35E5DF]

  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-[#16D4CF]

  transition-colors
  duration-200
`;

/* =========================================================
   TEMPLATE CARD
========================================================= */

function CoverLetterCard({ template, onChoose }) {
  return (
    <article
      className="
        group
        relative
        mx-auto
        flex
        w-full
        max-w-[330px]
        shrink-0
        flex-col

        sm:w-[300px]
        sm:max-w-none

        lg:w-[325px]
      "
    >
      {/* ===============================================
          ORIGINAL DOCUMENT PREVIEW
      =============================================== */}

      <div
        className="
          relative
          w-full
          overflow-hidden
          rounded-[8px]
          bg-white

          shadow-[0_10px_30px_rgba(7,24,63,0.08)]

          transition-shadow
          duration-300

          group-hover:shadow-[0_15px_40px_rgba(7,24,63,0.12)]

          dark:shadow-[0_10px_30px_rgba(0,0,0,0.25)]

          motion-reduce:transition-none
        "
      >
        <CoverLetterDocument template={template} />

        {/* =============================================
            DESKTOP HOVER OVERLAY
        ============================================= */}

        <div
          className="
            pointer-events-none
            absolute
            inset-0
            z-10

            hidden
            items-center
            justify-center

            bg-[#07183F]/0
            opacity-0

            transition-all
            duration-300

            group-hover:pointer-events-auto
            group-hover:bg-[#07183F]/10
            group-hover:opacity-100

            group-focus-within:pointer-events-auto
            group-focus-within:bg-[#07183F]/10
            group-focus-within:opacity-100

            [@media(hover:hover)]:sm:flex
          "
        >
          <button type="button" aria-haspopup="dialog"
            onClick={() => onChoose(template)}
            aria-label={`Use ${template.name} template`}
            className={`
              inline-flex
              min-h-[46px]
              translate-y-2

              items-center
              justify-center
              gap-2

              rounded-xl
              px-6

              text-[13px]
              font-semibold

              shadow-[0_10px_28px_rgba(7,24,63,0.18)]

              transition-all
              duration-300

              group-hover:translate-y-0
              group-focus-within:translate-y-0

              ${PRIMARY_BUTTON}
            `}
          >
            Use Template

            <ArrowRight
              size={16}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* ===============================================
          TEMPLATE INFORMATION
      =============================================== */}

      <div
        className="
          flex
          flex-col
          items-center
          justify-center

          px-3
          pb-2
          pt-3

          text-center
        "
      >
        <h3
          className="
            text-[15px]
            font-semibold
            tracking-[-0.025em]

            text-text-primary
          "
        >
          {template.name}
        </h3>

        <p
          className="
            mt-1.5
            text-[12px]
            font-medium

            text-text-secondary
          "
        >
          {template.category}
        </p>
      </div>

      {/* ===============================================
          MOBILE / TOUCH CTA
      =============================================== */}

      <button type="button" aria-haspopup="dialog"
        onClick={() => onChoose(template)}
        aria-label={`Use ${template.name} template`}
        className={`
          mx-auto
          mt-2.5

          inline-flex
          min-h-[44px]
          w-full

          items-center
          justify-center
          gap-2

          rounded-xl
          px-5

          text-[12px]
          font-semibold

          [@media(hover:hover)]:sm:hidden

          ${PRIMARY_BUTTON}
        `}
      >
        Use Template

        <ArrowRight
          size={16}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}

/* =========================================================
   CAROUSEL NAVIGATION BUTTON
========================================================= */

function NavigationButton({ direction, onClick }) {
  const isPrevious = direction === "previous";

  const Icon = isPrevious
    ? ChevronLeft
    : ChevronRight;

  return (
    <button
      type="button"
      aria-label={
        isPrevious
          ? "Previous cover letter template"
          : "Next cover letter template"
      }
      onClick={onClick}
      className={`
        absolute
        top-[39%]
        z-20

        flex
        h-9
        w-9

        -translate-y-1/2

        cursor-pointer
        items-center
        justify-center

        rounded-xl
        border
        border-white/15

        shadow-[0_8px_22px_rgba(7,24,63,0.14)]

        sm:h-11
        sm:w-11

        dark:border-transparent

        ${
          isPrevious
            ? "left-2 sm:left-4 lg:left-6"
            : "right-2 sm:right-4 lg:right-6"
        }

        ${PRIMARY_BUTTON}
      `}
    >
      <Icon
        size={21}
        strokeWidth={2}
        aria-hidden="true"
      />
    </button>
  );
}

/* =========================================================
   MAIN CAROUSEL
========================================================= */

export default function CoverLetterCarousel() {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState(null);
  const scrollRef = useRef(null);

  const initializedRef = useRef(false);

  const pointerInsideRef = useRef(false);

  const focusInsideRef = useRef(false);

  const touchActiveRef = useRef(false);

  const interactionTimeoutRef = useRef(null);

  const scrollEndTimeoutRef = useRef(null);

  const resizeFrameRef = useRef(null);

  const activeIndexRef = useRef(0);

  const targetIndexRef = useRef(null);

  const [isPaused, setIsPaused] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);

  const [isReady, setIsReady] = useState(false);

  /* =====================================================
     THREE COPIES FOR INFINITE CAROUSEL
  ===================================================== */

  const slides = useMemo(
    () => [
      ...COVER_LETTER_TEMPLATES,
      ...COVER_LETTER_TEMPLATES,
      ...COVER_LETTER_TEMPLATES,
    ],
    []
  );

  /* =====================================================
     MOBILE BREAKPOINT

     Matches Tailwind's default sm breakpoint.
  ===================================================== */

  const isMobileView = useCallback(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia(
      "(max-width: 639px)"
    ).matches;
  }, []);

  /* =====================================================
     GET ALL SLIDE ELEMENTS
  ===================================================== */

  const getSlides = useCallback(() => {
    const container = scrollRef.current;

    if (!container) {
      return [];
    }

    return Array.from(
      container.querySelectorAll(
        "[data-cover-letter-slide]"
      )
    );
  }, []);

  /* =====================================================
     GET ACCURATE SLIDE POSITION

     MOBILE:
     Align complete slide in the center.

     DESKTOP:
     Preserve original left alignment.
  ===================================================== */

  const getSlideLeft = useCallback(
    (slide) => {
      const container = scrollRef.current;

      if (!container || !slide) {
        return 0;
      }

      const containerRect =
        container.getBoundingClientRect();

      const slideRect =
        slide.getBoundingClientRect();

      const slideLeft =
        container.scrollLeft +
        slideRect.left -
        containerRect.left -
        container.clientLeft;

      if (isMobileView()) {
        return (
          slideLeft -
          (container.clientWidth - slideRect.width) / 2
        );
      }

      return slideLeft;
    },
    [isMobileView]
  );

  /* =====================================================
     FIND NEAREST SLIDE
  ===================================================== */

  const getNearestSlideIndex = useCallback(() => {
    const container = scrollRef.current;

    if (!container || !TOTAL) {
      return TOTAL;
    }

    const cards = getSlides();

    if (!cards.length) {
      return TOTAL;
    }

    const currentLeft = container.scrollLeft;

    let closestIndex = TOTAL;

    let minimumDistance = Infinity;

    cards.forEach((card, index) => {
      const distance = Math.abs(
        getSlideLeft(card) - currentLeft
      );

      if (distance < minimumDistance) {
        minimumDistance = distance;

        closestIndex = index;
      }
    });

    return closestIndex;
  }, [getSlides, getSlideLeft]);

  /* =====================================================
     UPDATE ACTIVE TEMPLATE
  ===================================================== */

  const updateActiveIndex = useCallback((index) => {
    if (!TOTAL) {
      return;
    }

    const normalizedIndex =
      ((index % TOTAL) + TOTAL) % TOTAL;

    activeIndexRef.current = normalizedIndex;

    setActiveIndex(normalizedIndex);
  }, []);

  /* =====================================================
     SCROLL TO SPECIFIC SLIDE
  ===================================================== */

  const scrollToSlide = useCallback(
    (index, smooth = true) => {
      const container = scrollRef.current;

      if (!container) {
        return;
      }

      const cards = getSlides();

      const target = cards[index];

      if (!target) {
        return;
      }

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const left = getSlideLeft(target);

      const shouldAnimate =
        smooth && !reducedMotion;

      targetIndexRef.current =
        shouldAnimate ? index : null;

      if (shouldAnimate) {
        container.scrollTo({
          left,
          behavior: "smooth",
        });
      } else {
        container.scrollTo({
          left,
          behavior: "instant",
        });
      }

      if (!shouldAnimate) {
        updateActiveIndex(index);
      }
    },
    [
      getSlides,
      getSlideLeft,
      updateActiveIndex,
    ]
  );

  /* =====================================================
     INITIAL POSITION

     First template is centered before displaying
     the carousel to the user.
  ===================================================== */

  useLayoutEffect(() => {
    if (!TOTAL || initializedRef.current) {
      return;
    }

    const container = scrollRef.current;

    if (!container) {
      return;
    }

    const cards = getSlides();

    if (!cards[TOTAL]) {
      return;
    }

    initializedRef.current = true;

    scrollToSlide(TOTAL, false);

    updateActiveIndex(0);

    setIsReady(true);
  }, [
    getSlides,
    scrollToSlide,
    updateActiveIndex,
  ]);

  /* =====================================================
     INFINITE LOOP CORRECTION
  ===================================================== */

  const correctLoopPosition = useCallback(() => {
    if (!TOTAL) {
      return;
    }

    const current = getNearestSlideIndex();

    targetIndexRef.current = null;

    if (current < TOTAL) {
      scrollToSlide(
        current + TOTAL,
        false
      );
    } else if (current >= TOTAL * 2) {
      scrollToSlide(
        current - TOTAL,
        false
      );
    }

    updateActiveIndex(current);
  }, [
    getNearestSlideIndex,
    scrollToSlide,
    updateActiveIndex,
  ]);

  /* =====================================================
     SCROLL SETTLE

     Keeps the active mobile template perfectly aligned.
  ===================================================== */

  const settleScroll = useCallback(() => {
    if (touchActiveRef.current) {
      return;
    }

    const container = scrollRef.current;

    if (!container || !TOTAL) {
      return;
    }

    const cards = getSlides();

    const nearestIndex = getNearestSlideIndex();

    const nearestCard = cards[nearestIndex];

    if (!nearestCard) {
      return;
    }

    const expectedLeft = getSlideLeft(nearestCard);

    const distance = Math.abs(
      container.scrollLeft - expectedLeft
    );

    targetIndexRef.current = null;

    if (isMobileView() && distance > 2) {
      scrollToSlide(nearestIndex, false);
    }

    correctLoopPosition();
  }, [
    getSlides,
    getNearestSlideIndex,
    getSlideLeft,
    isMobileView,
    scrollToSlide,
    correctLoopPosition,
  ]);

  /* =====================================================
     HANDLE SCROLL
  ===================================================== */

  const handleScroll = useCallback(() => {
    if (!TOTAL) {
      return;
    }

    const current = getNearestSlideIndex();

    updateActiveIndex(current);

    if (scrollEndTimeoutRef.current) {
      window.clearTimeout(
        scrollEndTimeoutRef.current
      );
    }

    scrollEndTimeoutRef.current =
      window.setTimeout(() => {
        settleScroll();
      }, 180);
  }, [
    getNearestSlideIndex,
    updateActiveIndex,
    settleScroll,
  ]);

  /* =====================================================
     MOVE LEFT / RIGHT
  ===================================================== */

  const move = useCallback(
    (direction) => {
      if (!TOTAL) {
        return;
      }

      const current =
        targetIndexRef.current ??
        getNearestSlideIndex();

      let normalized = current;

      if (current < TOTAL) {
        normalized = current + TOTAL;

        scrollToSlide(normalized, false);
      } else if (current >= TOTAL * 2) {
        normalized = current - TOTAL;

        scrollToSlide(normalized, false);
      }

      scrollToSlide(
        normalized + direction,
        true
      );
    },
    [
      getNearestSlideIndex,
      scrollToSlide,
    ]
  );

  /* =====================================================
     AUTOMATIC SLIDING — EVERY 2 SECONDS
  ===================================================== */

  useEffect(() => {
    if (!isReady || selected || isPaused || TOTAL <= 1) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (reducedMotion.matches) {
      return;
    }

    const interval = window.setInterval(() => {
      if (
        document.visibilityState !== "visible" ||
        reducedMotion.matches ||
        touchActiveRef.current ||
        pointerInsideRef.current ||
        focusInsideRef.current ||
        targetIndexRef.current !== null
      ) {
        return;
      }

      move(1);
    }, AUTO_SLIDE_INTERVAL);

    return () => {
      window.clearInterval(interval);
    };
  }, [
    isReady,
    isPaused,
    selected,
    move,
  ]);

  /* =====================================================
     NATIVE SCROLL END
  ===================================================== */

  useEffect(() => {
    const container = scrollRef.current;

    if (!container) {
      return;
    }

    const handleScrollEnd = () => {
      if (scrollEndTimeoutRef.current) {
        window.clearTimeout(
          scrollEndTimeoutRef.current
        );
      }

      settleScroll();
    };

    container.addEventListener(
      "scrollend",
      handleScrollEnd
    );

    return () => {
      container.removeEventListener(
        "scrollend",
        handleScrollEnd
      );
    };
  }, [settleScroll]);

  /* =====================================================
     RESPONSIVE RESIZE CORRECTION

     Maintains the current template when changing
     screen size or mobile orientation.
  ===================================================== */

  useEffect(() => {
    const container = scrollRef.current;

    if (!container || !TOTAL) {
      return;
    }

    let previousWidth = container.clientWidth;

    const handleResize = () => {
      const currentWidth = container.clientWidth;

      if (currentWidth === previousWidth) {
        return;
      }

      previousWidth = currentWidth;

      if (resizeFrameRef.current) {
        window.cancelAnimationFrame(
          resizeFrameRef.current
        );
      }

      const currentIndex = activeIndexRef.current;

      resizeFrameRef.current =
        window.requestAnimationFrame(() => {
          scrollToSlide(
            TOTAL + currentIndex,
            false
          );
        });
    };

    const observer = new ResizeObserver(
      handleResize
    );

    observer.observe(container);

    return () => {
      observer.disconnect();

      if (resizeFrameRef.current) {
        window.cancelAnimationFrame(
          resizeFrameRef.current
        );
      }
    };
  }, [scrollToSlide]);

  /* =====================================================
     PAUSE
  ===================================================== */

  const pause = useCallback(() => {
    setIsPaused(true);
  }, []);

  /* =====================================================
     RESUME
  ===================================================== */

  const resume = useCallback(() => {
    if (
      pointerInsideRef.current ||
      focusInsideRef.current ||
      touchActiveRef.current ||
      interactionTimeoutRef.current
    ) {
      return;
    }

    setIsPaused(false);
  }, []);

  /* =====================================================
     TEMPORARY PAUSE AFTER INTERACTION
  ===================================================== */

  const pauseTemporarily = useCallback(() => {
    setIsPaused(true);

    if (interactionTimeoutRef.current) {
      window.clearTimeout(
        interactionTimeoutRef.current
      );
    }

    interactionTimeoutRef.current =
      window.setTimeout(() => {
        interactionTimeoutRef.current = null;

        if (
          !pointerInsideRef.current &&
          !focusInsideRef.current &&
          !touchActiveRef.current
        ) {
          setIsPaused(false);
        }
      }, INTERACTION_PAUSE);
  }, []);

  /* =====================================================
     CLEANUP
  ===================================================== */

  useEffect(() => {
    return () => {
      if (interactionTimeoutRef.current) {
        window.clearTimeout(
          interactionTimeoutRef.current
        );
      }

      if (scrollEndTimeoutRef.current) {
        window.clearTimeout(
          scrollEndTimeoutRef.current
        );
      }

      if (resizeFrameRef.current) {
        window.cancelAnimationFrame(
          resizeFrameRef.current
        );
      }
    };
  }, []);

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section
      id="cover-letter-templates"
      aria-labelledby="cover-letter-carousel-title"
      className="
        relative
        w-full
        scroll-mt-8
        overflow-hidden

        bg-background

        py-14

        font-sans

        sm:py-16
        lg:py-20
      "
    >
      {/* ===============================================
          SECTION HEADER
      =============================================== */}
      <div
        className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 xl:px-16"
      >
        <div
          className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:gap-10"
        >
          {/* LEFT HEADING */}

          <div>
            <motion.p
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 15 }
              }
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{ once: true }}
              transition={{
                duration: reduceMotion ? 0 : 0.6,
              }}
              className="mb-5 font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted lg:mb-6"
            >
              {TOTAL} Designs &mdash; Cover Letter Collection
            </motion.p>

            <h2
              id="cover-letter-carousel-title"
              className="max-w-[850px] text-[clamp(3rem,6vw,6.5rem)] font-semibold leading-[1.03] tracking-[-0.075em] text-text-primary"
            >
              <motion.span
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 25 }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true }}
                transition={{
                  duration: reduceMotion ? 0 : 0.7,
                }}
                className="block"
              >
                Your cover letter,
              </motion.span>

              <motion.span
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 25 }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true }}
                transition={{
                  duration: reduceMotion ? 0 : 0.7,
                  delay: 0.1,
                }}
                className="block"
              >
                ready in{" "}
                <span className="relative inline-block">
                  <span
                    className="relative z-10 font-editorial font-normal italic"
                  >
                    minutes.
                  </span>

                  <motion.span
                    aria-hidden="true"
                    initial={
                      reduceMotion
                        ? false
                        : { scaleX: 0 }
                    }
                    whileInView={{
                      scaleX: 1,
                    }}
                    viewport={{ once: true }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.7,
                      delay: 0.4,
                    }}
                    style={{
                      transformOrigin: "left",
                    }}
                    className="absolute bottom-[0.06em] left-0 h-[0.27em] w-full bg-accent"
                  />
                </span>
              </motion.span>
            </h2>
          </div>

          {/* RIGHT DESCRIPTION */}

          <div className="lg:ml-auto">
            <motion.p
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{ once: true }}
              transition={{
                duration: reduceMotion ? 0 : 0.65,
                delay: 0.1,
              }}
              className="max-w-[390px] text-[14px] leading-[1.8] text-text-secondary sm:text-[16px] lg:ml-auto lg:pb-2"
            >
              Pick a design, add your details with ready-made sections, and make it yours.
            </motion.p>
            <CreateCoverLetterButton className="mt-5" showIcon={false} />
          </div>
        </div>
      </div>

      {/* ===============================================
          RESPONSIVE CAROUSEL
      =============================================== */}

      <div
        className="
          relative
          mx-auto

          mt-8
          w-full

          sm:mt-10
          lg:mt-7
        "
      >
        {/* =============================================
            CAROUSEL TRACK

            MOBILE:
            - No gap between slide wrappers
            - Each wrapper occupies 100% width
            - Exactly one centered template

            DESKTOP:
            - Original multiple-card layout
            - Original gap between cards
        ============================================= */}

        <div
          ref={scrollRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Cover letter templates"
          tabIndex={0}
          onScroll={handleScroll}

          onMouseEnter={() => {
            if (
              window.matchMedia(
                "(hover: hover)"
              ).matches
            ) {
              pointerInsideRef.current = true;

              pause();
            }
          }}

          onMouseLeave={() => {
            pointerInsideRef.current = false;

            resume();
          }}

          onFocusCapture={() => {
            focusInsideRef.current = true;

            pause();
          }}

          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              focusInsideRef.current = false;

              resume();
            }
          }}

          onTouchStart={() => {
            touchActiveRef.current = true;

            targetIndexRef.current = null;

            pause();
          }}

          onTouchEnd={() => {
            touchActiveRef.current = false;

            pauseTemporarily();
          }}

          onTouchCancel={() => {
            touchActiveRef.current = false;

            pauseTemporarily();
          }}

          onKeyDown={(event) => {
            if (
              event.target !== event.currentTarget
            ) {
              return;
            }

            if (event.key === "ArrowRight") {
              event.preventDefault();

              pauseTemporarily();

              move(1);
            }

            if (event.key === "ArrowLeft") {
              event.preventDefault();

              pauseTemporarily();

              move(-1);
            }
          }}

          className={`
            relative

            flex
            w-full
            min-w-0

            items-start

            gap-0

            overflow-x-auto
            overscroll-x-contain

            snap-x
            snap-mandatory

            px-0
            pb-3
            pt-2

            sm:gap-5
            lg:gap-5

            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden

            focus-visible:outline-2
            focus-visible:outline-accent

            ${isReady ? "visible" : "invisible"}
          `}
        >
          {slides.map((template, index) => (
            <div
              key={`${template.id}-${index}`}
              data-cover-letter-slide
              className="
                relative

                flex
                w-full
                min-w-0
                shrink-0

                items-start
                justify-center

                snap-center
                snap-always

                px-[clamp(38px,12vw,60px)]

                sm:w-auto
                sm:min-w-fit
                sm:snap-start
                sm:snap-normal
                sm:px-0
              "
            >
              <CoverLetterCard
                onChoose={setSelected}
                template={template}
              />
            </div>
          ))}
        </div>

        {/* =============================================
            LEFT ARROW
        ============================================= */}

        <NavigationButton
          direction="previous"
          onClick={() => {
            pauseTemporarily();

            move(-1);
          }}
        />

        {/* =============================================
            RIGHT ARROW
        ============================================= */}

        <NavigationButton
          direction="next"
          onClick={() => {
            pauseTemporarily();

            move(1);
          }}
        />
      </div>

      {/* ===============================================
          CAROUSEL COUNTER
      =============================================== */}

      <div
        className="
          mt-3

          flex
          items-center
          justify-center

          gap-3
        "
      >
        <span
          className="
            text-[12px]
            font-semibold
            tabular-nums

            text-text-primary
          "
        >
          {String(
            TOTAL ? activeIndex + 1 : 0
          ).padStart(2, "0")}

          {" / "}

          {String(TOTAL).padStart(2, "0")}
        </span>

        {/* PROGRESS BAR */}

        <div
          className="
            h-[3px]
            w-[100px]

            overflow-hidden
            rounded-full

            bg-border
          "
        >
          <div
            className="
              h-full
              rounded-full

              bg-[#16D4CF]

              transition-[width]
              duration-300

              motion-reduce:transition-none
            "
            style={{
              width: TOTAL
                ? `${((activeIndex + 1) / TOTAL) * 100}%`
                : "0%",
            }}
          />
        </div>
      </div>

      {/* ===============================================
          MOBILE SWIPE INSTRUCTION
      =============================================== */}

      <p
        className="
          mt-2

          text-center

          text-[11px]
          font-medium

          text-text-secondary

          sm:hidden
        "
      >
        Swipe to explore cover letter designs
      </p>
      {selected && <LetterStart template={selected} close={() => setSelected(null)} />}
    </section>
  );
}