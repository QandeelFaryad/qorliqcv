"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, FileText } from "lucide-react";

import HeaderLogo from "@/components/HeaderLogo";

/* =========================================================
   QORLIQ CV — COVER LETTER HEADER

   FEATURES:
   - Logo on left
   - Generate Cover Letter button on right
   - Light / Dark mode
   - Mobile responsive
   - Sticky navigation
   - QORLIQ brand hierarchy
========================================================= */

export default function CoverLetterHeader() {
  const pathname = usePathname();

  const isCreatePage =
    pathname === "/cover-letter/create" ||
    pathname.startsWith("/cover-letter/create/");

  return (
    <header
      className="
    
    
        z-50
        w-full
        border-b
        border-border
        bg-background/95
        font-sans
        backdrop-blur-xl
      "
    >
      <div
        className="
          mx-auto
          flex
          h-[68px]
          w-full
          max-w-[1440px]
          items-center
          justify-between
          gap-4
          px-5
          sm:h-[76px]
          sm:px-8
          lg:px-12
          xl:px-16
        "
      >
        {/* ===============================================
            LEFT — QORLIQ CV LOGO
        =============================================== */}

        <div className="flex min-w-0 items-center">
          <HeaderLogo />
        </div>

        {/* ===============================================
            RIGHT — GENERATE COVER LETTER
        =============================================== */}

        {!isCreatePage && (
          <Link
            href="/cover-letter/create"
            className="
              group
              inline-flex
              min-h-[42px]
              shrink-0
              items-center
              justify-center
              gap-2
              rounded-lg
              bg-[#07183F]
              px-3.5
              text-[11px]
              font-semibold
              text-white
              shadow-[0_4px_12px_rgba(7,24,63,0.10)]
              transition-all
              duration-200
              hover:-translate-y-0.5
              hover:bg-[#12305B]
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#16D4CF]

              sm:min-h-[46px]
              sm:gap-2.5
              sm:px-5
              sm:text-[13px]

              dark:bg-[#16D4CF]
              dark:text-[#07183F]
              dark:hover:bg-[#35E5DF]
            "
          >
            <FileText
              size={16}
              strokeWidth={1.8}
              className="hidden sm:block"
              aria-hidden="true"
            />

            <span className="sm:hidden">
              Generate Letter
            </span>

            <span className="hidden sm:inline">
              Generate Cover Letter
            </span>

            <ArrowUpRight
              size={16}
              strokeWidth={2}
              className="
                transition-transform
                duration-200
                group-hover:translate-x-0.5
                group-hover:-translate-y-0.5
              "
              aria-hidden="true"
            />
          </Link>
        )}
      </div>
    </header>
  );
}