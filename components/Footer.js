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
  Mail,
} from "lucide-react";

/* =========================================================
   FOOTER CONFIGURATION
========================================================= */

const SUPPORT_EMAIL = "support@qorliqcv.com";

const COMPANY_NAME = "QORLIQ CV";

const ease = [0.22, 1, 0.36, 1];

/* =========================================================
   FOOTER NAVIGATION
========================================================= */

const footerLinks = [
  {
    title: "Product",
    links: [
      {
        label: "CV Builder",
        href: "/cv-builder",
      },
      {
        label: "CV Templates",
        href: "/#layouts",
      },
      {
        label: "Cover Letter Builder",
        href: "/cover-letter",
      },
      {
        label: "Cover Letter Templates",
        href: "/cover-letter#cover-letter-templates",
      },
      {
        label: "ATS Checker",
        href: "/ats-checker",
      },
      {
        label: "Pricing & Plans",
        href: "/pricing",
      },
    ],
  },

  {
    title: "Resources",
    links: [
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
   FOOTER COLUMN
========================================================= */

function FooterColumn({ title, links, activeLink, pathname }) {
  return (
    <div className="min-w-0">
      <h3
        className="
          mb-4
          !text-[12px]
          font-semibold
          uppercase
          tracking-[0.12em]
          text-text-primary
          sm:mb-5
          sm:!text-[13px]
        "
      >
        {title}
      </h3>

      <ul className="space-y-1.5 sm:space-y-2">
        {links.map((link) => {
          const isActive = activeLink === link.href;

          const isHashLink = link.href.includes("#");

          const linkPath = link.href.split("#")[0];

          const LinkComponent =
            isHashLink && pathname === linkPath
              ? "a"
              : Link;

          return (
         <li key={`${title}-${link.label}-${link.href}`}>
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
                  min-h-9
                  items-center
                  gap-1.5
                  rounded-sm
                  text-[13px]
                  font-normal
                  leading-relaxed
                  transition-colors
                  duration-200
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
                <span
                  className={`
                    relative
                    after:absolute
                    after:-bottom-0.5
                    after:left-0
                    after:h-px
                    after:rounded-full
                    after:bg-accent
                    after:transition-all
                    after:duration-300
                    group-hover:after:w-full

                    ${
                      isActive
                        ? "after:w-full"
                        : "after:w-0"
                    }
                  `}
                >
                  {link.label}
                </span>

                <ArrowUpRight
                  size={13}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  className={`
                    shrink-0
                    transition-all
                    duration-200
                    group-hover:translate-x-0
                    group-hover:opacity-100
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
   BRAND ACTION LINK
========================================================= */

function BrandActionLink({ href, children }) {
  return (
    <Link
      href={href}
      className="
        group
        inline-flex
        min-h-9
        items-center
        gap-2
        rounded-sm
        text-[13px]
        font-semibold
        text-text-primary
        transition-colors
        duration-200
        hover:text-accent
        focus-visible:outline-2
        focus-visible:outline-offset-4
        focus-visible:outline-accent
        sm:text-[14px]
      "
    >
      <span>{children}</span>

      <ArrowRight
        size={15}
        strokeWidth={1.9}
        aria-hidden="true"
        className="
          transition-transform
          duration-200
          motion-safe:group-hover:translate-x-1
        "
      />
    </Link>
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

  const activeLink = `${pathname}${currentHash}`;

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
      y: reduceMotion ? 0 : 16,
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
        font-sans
        text-text-primary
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
        {/* ===============================================
            MAIN FOOTER CONTENT
        =============================================== */}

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
            gap-9
            pb-9
            pt-10
            sm:gap-10
            sm:pb-10
            sm:pt-12
            lg:grid-cols-[1fr_1.4fr]
            lg:gap-14
            lg:pb-12
            lg:pt-14
            xl:gap-20
          "
        >
          {/* =============================================
              BRAND SECTION
          ============================================= */}

          <motion.div
            variants={fadeUp}
            transition={{
              duration: reduceMotion ? 0 : 0.6,
              ease,
            }}
            className="
              flex
              max-w-[460px]
              flex-col
              items-start
            "
          >
            {/* BRAND LOGO */}

            <HeaderLogo />

            {/* BRAND DESCRIPTION */}

            <p
              className="
                mt-4
                max-w-[440px]
                text-[14px]
                font-normal
                leading-[1.75]
                tracking-[-0.01em]
                text-text-secondary
                sm:text-[15px]
              "
            >
              QORLIQ CV helps job seekers stand out in
              today's competitive job market. Create
              professional CVs and personalized cover
              letters that showcase your experience,
              highlight your strengths, and support
              your next career opportunity.
            </p>

            {/* SUBSCRIPTION INFORMATION */}

            <p
              className="
                mt-3
                max-w-[440px]
                text-[12px]
                font-normal
                leading-[1.8]
                text-text-muted
                sm:text-[13px]
              "
            >
              QORLIQ CV offers one-time access and
              subscription-based services. Recurring
              subscription plans renew automatically
              unless cancelled. One-time access plans
              do not renew automatically. Applicable
              prices, billing intervals, and access
              conditions are displayed before payment.
              You can manage or cancel your subscription
              through your account settings or by
              contacting our support team.
            </p>

            {/* SUBSCRIPTION TERMS LINK */}

            <Link
              href="/subscription-terms"
              className="
                mt-2
                text-[12px]
                font-medium
                text-text-secondary
                underline
                decoration-border
                underline-offset-4
                transition-colors
                hover:text-accent
                sm:text-[13px]
              "
            >
              Learn more about our subscription terms.
            </Link>
            {/* STRIPE & PAYMENT METHODS */}

<div className="mt-6 w-full max-w-[440px]">
  {/* STRIPE LOGO */}

  <div className="flex items-center gap-2">
    <span className="text-[12px] font-medium text-text-secondary">
      Payments powered by
    </span>

    <img
      src="https://cdn.simpleicons.org/stripe/635BFF"
      alt="Stripe"
      width={48}
      height={24}
      loading="lazy"
      className="h-6 w-auto object-contain"
    />
  </div>

  {/* ACCEPTED CARDS */}

  <div className="mt-3 flex flex-wrap items-center gap-2">
    {[
      { name: "Visa", icon: "visa" },
      { name: "Mastercard", icon: "mastercard" },
      { name: "American Express", icon: "amex" },
      { name: "Discover", icon: "discover" },
      { name: "Diners Club", icon: "diners" },
      { name: "JCB", icon: "jcb" },
      { name: "UnionPay", icon: "unionpay" },
    ].map((card) => (
      <div
        key={card.name}
        title={card.name}
        className="
          flex
          h-[26px]
          w-[40px]
          items-center
          justify-center
          overflow-hidden
          rounded-[5px]
          border
          border-black/10
          bg-white
          shadow-sm
          transition-transform
          duration-200
          hover:-translate-y-0.5
          sm:h-[29px]
          sm:w-[45px]
          dark:border-white/15
        "
      >
        <img
          src={`https://cdn.jsdelivr.net/gh/aaronfagan/svg-credit-card-payment-icons/flat/${card.icon}.svg`}
          alt={card.name}
          width={45}
          height={29}
          loading="lazy"
          className="h-full w-full object-contain"
        />
      </div>
    ))}
  </div>
</div>

            {/* BRAND ACTIONS */}

            <div
              className="
                mt-4
                flex
                flex-wrap
                items-center
                gap-x-6
                gap-y-1
              "
            >
              <BrandActionLink href="/cv-builder">
                Build Your CV
              </BrandActionLink>

              <BrandActionLink href="/cover-letter">
                Create Cover Letter
              </BrandActionLink>
            </div>
          </motion.div>

          {/* =============================================
              NAVIGATION COLUMNS
          ============================================= */}

          <motion.nav
            aria-label="Footer navigation"
            variants={fadeUp}
            transition={{
              duration: reduceMotion ? 0 : 0.6,
              delay: reduceMotion ? 0 : 0.1,
              ease,
            }}
            className="
              grid
              grid-cols-2
              content-start
              gap-x-5
              gap-y-7
              sm:grid-cols-3
              sm:gap-x-7
              xl:gap-x-10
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

        {/* ===============================================
            CONTACT SUPPORT SECTION
        =============================================== */}

        <motion.section
          aria-labelledby="footer-contact-heading"
          initial={{
            opacity: reduceMotion ? 1 : 0,
            y: reduceMotion ? 0 : 12,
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
            duration: reduceMotion ? 0 : 0.55,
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
            py-5
            sm:px-7
            sm:py-6
            lg:px-8
          "
        >
          {/* BACKGROUND GLOW */}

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
              gap-5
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
                gap-3.5
                sm:items-center
                sm:gap-4
              "
            >
              <div
                className="
                  flex
                  h-11
                  w-11
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-border
                  bg-surface
                  text-text-primary
                  shadow-sm
                  sm:h-12
                  sm:w-12
                "
              >
                <MessageCircle
                  size={22}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
              </div>

              <div>
                <h2
                  id="footer-contact-heading"
                  className="
                    !text-[16px]
                    font-semibold
                    leading-tight
                    tracking-[-0.025em]
                    text-text-primary
                    sm:!text-[19px]
                  "
                >
                  How can we help you?
                </h2>

                <p
                  className="
                    mt-1.5
                    max-w-[560px]
                    text-[12px]
                    leading-relaxed
                    text-text-secondary
                    sm:text-[13px]
                  "
                >
                  Need assistance with your CV, cover
                  letter, account, payment or subscription?
                  Our support team is here to help.
                </p>
              </div>
            </div>

            {/* CONTACT BUTTON */}

            <Link
              href="/contact"
              className="
                group
                inline-flex
                h-11
                w-full
                shrink-0
                items-center
                justify-center
                gap-2
                whitespace-nowrap
                rounded-xl
                bg-[#07183f]
                px-5
                text-[13px]
                font-semibold
                text-white
                shadow-sm
                transition-all
                duration-200
                hover:bg-[#102b66]
                hover:shadow-md
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-accent
                sm:w-auto
                dark:bg-accent
                dark:text-[#061747]
                dark:hover:bg-accent-hover
              "
            >
              <span>Contact Support</span>

              <ArrowUpRight
                size={16}
                strokeWidth={1.9}
                aria-hidden="true"
                className="
                  transition-transform
                  duration-200
                  motion-safe:group-hover:translate-x-0.5
                  motion-safe:group-hover:-translate-y-0.5
                "
              />
            </Link>
          </div>
        </motion.section>

        {/* ===============================================
            COPYRIGHT & CONTACT DETAILS
        =============================================== */}

        <div
          className="
            mt-7
            border-t
            border-border
            sm:mt-9
          "
        >
          <div
            className="
              flex
              flex-col
              items-start
              justify-between
              gap-5
              py-5
              sm:flex-row
              sm:items-center
              sm:gap-6
              sm:py-6
            "
          >
            {/* COPYRIGHT INFORMATION */}

            <div className="flex flex-col gap-2">
              <p
                className="
                  text-[12px]
                  font-medium
                  leading-relaxed
                  text-text-secondary
                  sm:text-[13px]
                "
              >
                © {new Date().getFullYear()}. {COMPANY_NAME}.
                All Rights Reserved.
              </p>

              {/* SUPPORT EMAIL */}

              <div
                className="
                  flex
                  flex-wrap
                  items-center
                  gap-1.5
                  text-[12px]
                  leading-relaxed
                  text-text-muted
                  sm:text-[13px]
                "
              >
                <Mail
                  size={14}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  className="shrink-0"
                />

                <span>Email:</span>

                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="
                    break-all
                    font-medium
                    text-text-secondary
                    transition-colors
                    duration-200
                    hover:text-accent
                    hover:underline
                    underline-offset-4
                  "
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>

            {/* BACK TO TOP BUTTON */}

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="
                group
                inline-flex
                shrink-0
                cursor-pointer
                items-center
                gap-2.5
                rounded-xl
                text-[12px]
                font-medium
                text-text-secondary
                transition-colors
                duration-200
                hover:text-text-primary
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-accent
                sm:text-[13px]
              "
            >
              <span>Back to top</span>

              <span
                className="
                  flex
                  h-10
                  w-10
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-border
                  bg-surface
                  text-text-primary
                  transition-all
                  duration-200
                  group-hover:border-accent
                  group-hover:bg-accent
                  group-hover:text-[#061747]
                "
              >
                <ArrowUp
                  size={17}
                  strokeWidth={1.9}
                  aria-hidden="true"
                  className="
                    transition-transform
                    duration-200
                    motion-safe:group-hover:-translate-y-0.5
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