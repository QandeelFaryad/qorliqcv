"use client";

import {
  FaGoogle,
  FaMeta,
  FaMicrosoft,
  FaAmazon,
  FaApple,
  FaSpotify,
  FaAirbnb,
} from "react-icons/fa6";

import { SiNetflix } from "react-icons/si";

/* =========================================================
   LEADING COMPANIES
========================================================= */

const companies = [
  {
    name: "Google",
    icon: FaGoogle,
    color: "#4285F4",
  },
  {
    name: "Meta",
    icon: FaMeta,
    color: "#0081FB",
  },
  {
    name: "Microsoft",
    icon: FaMicrosoft,
    color: "#00A4EF",
  },
  {
    name: "Amazon",
    icon: FaAmazon,
    color: "#FF9900",
  },
  {
    name: "Apple",
    icon: FaApple,
    color: "#FFFFFF",
  },
  {
    name: "Netflix",
    icon: SiNetflix,
    color: "#E50914",
  },
  {
    name: "Spotify",
    icon: FaSpotify,
    color: "#1DB954",
  },
  {
    name: "Airbnb",
    icon: FaAirbnb,
    color: "#FF5A5F",
  },
];

/* =========================================================
   COMPANY LOGO
========================================================= */

function CompanyLogo({ company }) {
  const Icon = company.icon;

  return (
    <div
      className="
        group
        flex
        h-[70px]
        w-[170px]
        shrink-0
        cursor-default
        items-center
        justify-center
        gap-3
        px-4
        transition-all
        duration-300
        hover:scale-105
        sm:w-[200px]
        lg:w-[220px]
      "
    >
      <Icon
        aria-hidden="true"
        style={{ "--brand-color": company.color }}
        className="
          shrink-0
          text-[30px]
          text-white/70
          transition-colors
          duration-300
          group-hover:text-[var(--brand-color)]
          sm:text-[34px]
          lg:text-[38px]
        "
      />

      <span
        className="
          whitespace-nowrap
          text-[19px]
          font-semibold
          tracking-[-0.04em]
          text-white/70
          transition-colors
          duration-300
          group-hover:text-white
          sm:text-[22px]
          lg:text-[24px]
        "
      >
        {company.name}
      </span>
    </div>
  );
}

/* =========================================================
   COMPANIES SECTION
========================================================= */

export default function PartnerSection() {
  return (
    <section
      aria-label="Companies hiring our candidates"
      className="
        relative
        w-full
        overflow-hidden
        border-y
        border-white/10
        bg-[#07112b]
        py-6
        text-white
        sm:py-7
      "
    >
      <div
        className="
          mx-auto
          flex
          w-full
          max-w-[1440px]
          flex-col
          gap-5
          px-5
          sm:px-8
          lg:flex-row
          lg:items-center
          lg:gap-10
          lg:px-12
          xl:px-16
        "
      >
        {/* LEFT HEADING */}

        <div
          className="
            relative
            z-10
            flex
            shrink-0
            items-center
            justify-center
            gap-4
            text-center
            lg:w-[250px]
            lg:justify-start
            lg:text-left
          "
        >
          <span
            aria-hidden="true"
            className="
              hidden
              h-14
              w-[3px]
              shrink-0
              rounded-full
              bg-accent
              lg:block
            "
          />

          <h2
            className="
              text-[19px]
              font-semibold
              leading-[1.4]
              tracking-[-0.03em]
              text-white
              sm:text-[22px]
              lg:text-[20px]
            "
          >
            Our Candidates Get
            <br />
            Hired by{" "}
            <span className="text-accent">
              Leading Companies
            </span>
          </h2>
        </div>

        {/* ANIMATED COMPANY LOGOS */}

        <div
          className="
            partner-marquee
            relative
            w-full
            min-w-0
            overflow-hidden
            lg:flex-1
          "
        >
          <div className="partner-marquee-track">
            {/* Original logos */}

            <div className="partner-marquee-group">
              {companies.map((company) => (
                <CompanyLogo
                  key={company.name}
                  company={company}
                />
              ))}
            </div>

            {/* Duplicate for seamless scrolling */}

            <div
              aria-hidden="true"
              className="partner-marquee-group"
            >
              {companies.map((company) => (
                <CompanyLogo
                  key={`duplicate-${company.name}`}
                  company={company}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}