"use client";

import { usePathname } from "next/navigation";

import HeaderLogo from "@/components/HeaderLogo";

import CreateCoverLetterButton from "@/components/cover-letter/CreateCoverLetterButton";

export default function CoverLetterHeader() {
  const pathname = usePathname();

  const isCreatePage =
    pathname === "/cover-letter/create" ||
    pathname?.startsWith("/cover-letter/create/");

  return (
    <header
      className="
        relative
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
          justify-center
          gap-4
          px-5
          sm:h-[76px]
          sm:px-8
          md:justify-between
          lg:px-12
          xl:px-16
        "
      >
        {/* LOGO */}

        <div className="flex min-w-0 items-center">
          <HeaderLogo />
        </div>

        {/* DESKTOP BUTTON */}

        {!isCreatePage && (
          <div className="hidden md:block">
            <CreateCoverLetterButton />
          </div>
        )}
      </div>
    </header>
  );
}