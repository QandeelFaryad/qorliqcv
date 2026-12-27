"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import HeaderLogo from "./HeaderLogo";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  ArrowUpRight,
  ArrowRight,
  ArrowUp,
  MessageCircle,
  FileSearch,
} from "lucide-react";

/* =========================================================
   FOOTER NAVIGATION
========================================================= */

const footerLinks = [
  {
    title: "Product",
    links: [
      {
        label: "CV Templates",
        href: "/#layouts",
      },
      {
        label: "ATS Checker",
        href: "/ats-checker",
    
      },
      {
        label: "Features",
        href: "/#features",
      },
      {
        label: "How It Works",
        href: "/#how-it-works",
      },
      {
        label: "FAQs",
        href: "/#faq",
      },
    ],
  },

  {
    title: "Company",
    links: [
    
      {
        label: "Contact Us",
        href: "/contact",
      },
      {
        label: "Help & Support",
        href: "/support",
      },
    ],
  },

  {
    title: "Legal",
    links: [
      {
        label: "Terms & Conditions",
        href: "/terms",
      },
      {
        label: "Subscription Terms",
        href: "/subscription-terms",
      },
      {
        label: "Privacy Policy",
        href: "/privacy",
      },
      {
        label: "Cookie Policy",
        href: "/cookie-policy",
      },
    ],
  },
];

/* =========================================================
   ANIMATION SETTINGS
========================================================= */

const ease = [0.22, 1, 0.36, 1];

/* =========================================================
   FOOTER COLUMN
========================================================= */

function FooterColumn({
  title,
  links,
  activeLink,
  pathname,
}) {
  return (
    <div className="min-w-0">
      {/* COLUMN HEADING */}

      <h3
        className="
          mb-5
          text-[11px]
          font-bold
          uppercase
          tracking-[0.16em]
          text-text-primary
          sm:mb-6
          sm:text-[12px]
        "
      >
        {title}
      </h3>

      {/* NAVIGATION LINKS */}

      <ul className="space-y-2 sm:space-y-3">
        {links.map((link) => {
          const isActive = activeLink === link.href;
          const Icon = link.icon;

          const isHashLink = link.href.includes("#");

          const LinkComponent =
            isHashLink && pathname === "/"
              ? "a"
              : Link;

          return (
            <li key={link.href}>
              <LinkComponent
                href={link.href}
                aria-current={
                  isActive
                    ? isHashLink
                      ? "location"
                      : "page"
                    : undefined
                }
                className={`
                  group
                  inline-flex
                  min-h-10
                  items-center
                  gap-1.5
                  rounded-sm

                  text-[13px]
                  font-medium
                  leading-relaxed

                  transition-colors
                  duration-300

                  active:text-accent

                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-accent

                  sm:min-h-8
                  sm:text-[14px]

                ${
  isActive
    ? "text-accent"
    : "text-text-secondary hover:text-accent"
}
                `}
              >
                {/* OPTIONAL ICON */}

                {Icon && (
                  <Icon
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="
                      shrink-0
                      transition-transform
                      duration-300
                      group-hover:scale-110
                    "
                  />
                )}

                {/* LINK LABEL */}

                <span
                  className={`
                    relative

                    after:absolute
                    after:-bottom-1
                    after:left-0
                    after:h-[2px]
                    after:rounded-full
                    after:bg-accent

                    after:transition-all
                    after:duration-300

                    group-hover:after:w-full
                    group-focus-visible:after:w-full

                    ${
                      isActive
                        ? "after:w-full"
                        : "after:w-0"
                    }
                  `}
                >
                  {link.label}
                </span>

                {/* ARROW ICON */}

                <ArrowUpRight
                  size={14}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  className={`
                    shrink-0
                    transition-all
                    duration-300

                    group-hover:translate-x-0
                    group-hover:opacity-100

                    group-focus-visible:translate-x-0
                    group-focus-visible:opacity-100

                    ${
                      isActive
                        ? "translate-x-0 opacity-100"
                        : "-translate-x-1 opacity-0"
                    }
                  `}
                />
              </LinkComponent>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* =========================================================
   MAIN FOOTER
========================================================= */

export default function Footer() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  const [currentHash, setCurrentHash] = useState("");

  /* =======================================================
     ACTIVE LINK DETECTION
  ======================================================= */

  useEffect(() => {
    const updateHash = () => {
      setCurrentHash(window.location.hash);
    };

    updateHash();

    window.addEventListener("hashchange", updateHash);
    window.addEventListener("popstate", updateHash);
    window.addEventListener("pageshow", updateHash);

    return () => {
      window.removeEventListener("hashchange", updateHash);
      window.removeEventListener("popstate", updateHash);
      window.removeEventListener("pageshow", updateHash);
    };
  }, [pathname]);

  const activeLink =
    pathname === "/"
      ? `/${currentHash}`
      : pathname;

  /* =======================================================
     BACK TO TOP
  ======================================================= */

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "instant" : "smooth",
    });

    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search
      );

      setCurrentHash("");
    }
  };

  /* =======================================================
     ANIMATION VARIANTS
  ======================================================= */

  const fadeUp = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 20,
    },

    visible: {
      opacity: 1,
      y: 0,
    },
  };

  return (
    <footer
      className="
        relative
        w-full
        overflow-hidden
        border-t
        border-border
        bg-background
        text-text-primary
      "
    >
      {/* ===================================================
          MAIN CONTAINER
      =================================================== */}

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
        {/* =================================================
            MAIN FOOTER CONTENT
        ================================================= */}

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{
            once: true,
            amount: 0.1,
          }}
          className="
            grid
            grid-cols-1
            gap-12
            pb-12
            pt-14

            sm:gap-14
            sm:pb-14
            sm:pt-20

            lg:grid-cols-[0.9fr_1.2fr]
            lg:gap-16
            lg:pb-16
            lg:pt-24

            xl:gap-24
          "
        >
          {/* ===============================================
              BRAND SECTION
          =============================================== */}

          <motion.div
            variants={fadeUp}
            transition={{
              duration: reduceMotion ? 0 : 0.7,
              ease,
            }}
            className="
              flex
              max-w-[440px]
              flex-col
              items-start
            "
          >
            {/* BRAND LOGO */}

            <HeaderLogo />

            {/* BRAND DESCRIPTION */}

            <p
              className="
                mt-5
                max-w-[410px]

                text-[14px]
                font-normal
                leading-[1.85]
                tracking-[-0.01em]
                text-text-secondary

                sm:mt-6
                sm:text-[15px]
              "
            >
              Build a CV that makes a lasting impression.
              Create professional, ATS-friendly CVs with
              modern templates and easy-to-use editing tools.
            </p>

            {/* CREATE CV LINK */}

            <Link
              href="/cv-builder"
              aria-current={
                pathname === "/cv-builder"
                  ? "page"
                  : undefined
              }
              className={`
                group
                mt-6
                inline-flex
                min-h-10
                items-center
                gap-2
                rounded-sm

                text-[14px]
                font-semibold

                transition-colors
                duration-300

           

                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-accent
${
  pathname === "/cv-builder"
    ? "text-accent"
    : "text-text-primary"
}
              `}
            >
              <span
                className={`
                  relative

                  after:absolute
                  after:-bottom-1
                  after:left-0
                  after:h-[2px]
                  after:rounded-full
                  after:bg-accent

                  after:transition-all
                  after:duration-300

                  group-hover:after:w-full

                  ${
                    pathname === "/cv-builder"
                      ? "after:w-full"
                      : "after:w-0"
                  }
                `}
              >
                Start Building Your CV
              </span>

              <ArrowRight
                size={17}
                strokeWidth={1.9}
                aria-hidden="true"
                className="
                  transition-transform
                  duration-300
                  group-hover:translate-x-1
                "
              />
            </Link>
          </motion.div>

          {/* ===============================================
              NAVIGATION COLUMNS
          =============================================== */}

          <motion.nav
            aria-label="Footer navigation"
            variants={fadeUp}
            transition={{
              duration: reduceMotion ? 0 : 0.7,
              delay: reduceMotion ? 0 : 0.1,
              ease,
            }}
            className="
              grid
              grid-cols-2
              gap-x-5
              gap-y-10

              sm:grid-cols-3
              sm:gap-x-8

              xl:gap-x-12
            "
          >
            {footerLinks.map((group) => (
              <FooterColumn
                key={group.title}
                title={group.title}
                links={group.links}
                activeLink={activeLink}
                pathname={pathname}
              />
            ))}
          </motion.nav>
        </motion.div>

        {/* =================================================
            GET IN TOUCH SECTION
        ================================================= */}

        <motion.section
          aria-labelledby="footer-contact-heading"
          initial={{
            opacity: reduceMotion ? 1 : 0,
            y: reduceMotion ? 0 : 16,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
            amount: 0.15,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.65,
            ease,
          }}
          className="
            relative
            isolate
            overflow-hidden
            rounded-2xl
            border
            border-border
            bg-background-soft

            px-5
            py-6

            sm:rounded-3xl
            sm:px-8
            sm:py-7

            lg:px-10
            lg:py-8
          "
        >
          {/* SOFT BACKGROUND GLOW */}

          <div
            aria-hidden="true"
            className="
              pointer-events-none
              absolute
              -right-16
              -top-24
              -z-10
              h-64
              w-64
              rounded-full
              bg-accent/10
              blur-3xl
            "
          />

          <div
            className="
              flex
              flex-col
              items-start
              justify-between
              gap-6

              sm:flex-row
              sm:items-center
              sm:gap-8
            "
          >
            {/* CONTACT INFORMATION */}

            <div
              className="
                flex
                items-start
                gap-4

                sm:items-center
                sm:gap-5
              "
            >
              {/* CONTACT ICON */}

              <div
                className="
                  flex
                  h-11
                  w-11
                  shrink-0
                  items-center
                  justify-center

                  rounded-2xl
                  border
                  border-border
                  bg-surface
                  text-text-primary
                  shadow-sm

                  sm:h-14
                  sm:w-14
                "
              >
                <MessageCircle
                  size={24}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
              </div>

              {/* CONTACT TEXT */}

              <div>
                <h2
                  id="footer-contact-heading"
                  className="
                    text-[18px]
                    font-semibold
                    leading-tight
                    tracking-[-0.035em]
                    text-text-primary

                    sm:text-[21px]
                  "
                >
                  Get in touch
                </h2>

                <p
                  className="
                    mt-2
                    max-w-[460px]
                    text-[13px]
                    leading-relaxed
                    text-text-secondary

                    sm:text-[14px]
                  "
                >
                  Have a question about your CV, account
                  or subscription? Our team is here to help.
                </p>
              </div>
            </div>

            {/* CONTACT BUTTON */}

            <Link
              href="/contact"
              aria-current={
                pathname === "/contact"
                  ? "page"
                  : undefined
              }
              className={`
                group
                inline-flex
                h-12
                w-full
                shrink-0
                items-center
                justify-center
                gap-2.5

                whitespace-nowrap
                rounded-xl
                px-6

                text-[13px]
                font-semibold
                tracking-[-0.01em]

                shadow-sm
                transition-all
                duration-300

                hover:shadow-md
                motion-safe:hover:-translate-y-0.5

                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-accent

                sm:w-auto
                sm:text-[14px]

                ${
                  pathname === "/contact"
                    ? `
                      bg-[#08775c]
                      text-white
                      dark:bg-accent
                      dark:text-[#061747]
                      ring-2
                      ring-accent/30
                    `
                    : `
                      bg-[#07183f]
                      text-white
                      hover:bg-[#102b66]

                      dark:bg-accent
                      dark:text-[#061747]
                      dark:hover:bg-accent-hover
                    `
                }
              `}
            >
              <span>Contact our team</span>

              <ArrowUpRight
                size={17}
                strokeWidth={1.9}
                aria-hidden="true"
                className="
                  transition-transform
                  duration-300

                  motion-safe:group-hover:translate-x-0.5
                  motion-safe:group-hover:-translate-y-0.5
                "
              />
            </Link>
          </div>
        </motion.section>

        {/* =================================================
            COPYRIGHT SECTION
        ================================================= */}

        <div
          className="
            mt-10
            border-t
            border-border

            sm:mt-14
          "
        >
          <div
            className="
              flex
              flex-col
              items-start
              justify-between
              gap-5
              py-6

              sm:flex-row
              sm:items-center
              sm:gap-6
              sm:py-7
            "
          >
            {/* COPYRIGHT */}

            <div
              className="
                flex
                flex-col
                gap-1.5
              "
            >
              <p
                className="
                  text-[12px]
                  font-medium
                  leading-relaxed
                  text-text-secondary

                  sm:text-[13px]
                "
              >
                © {new Date().getFullYear()} QORLIQ CV.
                All rights reserved.
              </p>

              <p
                className="
                  text-[12px]
                  leading-relaxed
                  text-text-muted
                "
              >
                Built for ambition. Designed for opportunity.
              </p>
            </div>

            {/* BACK TO TOP BUTTON */}

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="
                group
                inline-flex
                cursor-pointer
                items-center
                gap-3
                rounded-xl

                text-[13px]
                font-medium
                text-text-secondary

                transition-colors
                duration-300

                hover:text-text-primary

                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-accent
              "
            >
              <span>Back to top</span>

              <span
                className="
                  flex
                  h-11
                  w-11
                  items-center
                  justify-center

                  rounded-xl
                  border
                  border-border
                  bg-surface
                  text-text-primary

                  transition-all
                  duration-300

                  group-hover:border-accent
                  group-hover:bg-accent
                  group-hover:text-[#061747]
                "
              >
                <ArrowUp
                  size={18}
                  strokeWidth={1.9}
                  aria-hidden="true"
                  className="
                    transition-transform
                    duration-300
                    motion-safe:group-hover:-translate-y-1
                  "
                />
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}