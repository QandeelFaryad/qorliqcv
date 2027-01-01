import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { COVER_LETTER_TEMPLATES, CoverLetterDocument } from "./cover-letter/CoverLetterDocument";

export default function CoverLetterSection() {
  return (
    <section
      aria-labelledby="cover-letter-heading"
      className="overflow-hidden bg-background-soft py-24 sm:py-28 lg:py-36"
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16 lg:px-12 xl:px-16">
        <div className="min-w-0">
          <div className="mb-7 flex items-center gap-3 sm:mb-9">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-text-muted">
              Cover Letter
            </span>
            <span aria-hidden="true" className="h-px w-9 bg-accent" />
          </div>
          <h2
            id="cover-letter-heading"
            className="text-[clamp(3rem,6vw,6.5rem)] font-semibold leading-[1.03] tracking-[-0.075em] text-text-primary"
          >
            Write a letter that shows{" "}
            <span className="relative inline-block">
              <span className="relative z-10 font-editorial font-normal italic tracking-[-0.08em]">
                why you fit.
              </span>
              <span aria-hidden="true" className="absolute bottom-[0.07em] left-0 h-[0.27em] w-full bg-accent" />
            </span>
          </h2>
          <p className="mt-7 max-w-[440px] text-[15px] leading-[1.85] tracking-[-0.01em] text-text-secondary sm:text-[16px]">
            Pick a template and tailor your cover letter to the role. Start with
            your own words or use AI to draft a first version.
          </p>
          <Link
            href="/cover-letter/create"
            className="group mt-7 inline-flex h-11 items-center justify-center gap-2.5 rounded-xl bg-[#07183f] px-6 text-[13px] font-semibold tracking-[-0.01em] text-white shadow-sm transition-all duration-300 hover:bg-[#102b66] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent motion-safe:hover:-translate-y-0.5 dark:bg-accent dark:text-[#061747] dark:hover:bg-accent-hover"
          >
            Create Cover Letter
            <ArrowUpRight
              aria-hidden="true"
              size={16}
              strokeWidth={1.9}
              className="transition-transform duration-300 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
            />
          </Link>
        </div>
        <div
          aria-hidden="true"
          className="relative mx-auto w-[82%] max-w-[330px] rounded-lg bg-accent/30 rotate-6"
        >
          <div className="-rotate-6 overflow-hidden rounded-lg bg-white shadow-[0_12px_45px_rgba(7,24,63,0.12)] dark:shadow-[0_12px_45px_rgba(0,0,0,0.25)]">
            <CoverLetterDocument template={COVER_LETTER_TEMPLATES[0]} />
          </div>
        </div>
      </div>
    </section>
  );
}
