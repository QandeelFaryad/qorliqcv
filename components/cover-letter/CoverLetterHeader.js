"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import HeaderLogo from "@/components/HeaderLogo";

import CreateCoverLetterButton from "@/components/cover-letter/CreateCoverLetterButton";

export default function CoverLetterHeader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let previous = window.scrollY;
    let frame;
    function updateHeader() {
      const current = Math.max(0, window.scrollY);
      const delta = current - previous;
      setScrolled(current > 16);
      if (current < 80 || delta < -5) setVisible(true);
      else if (delta > 5) setVisible(false);
      previous = current;
      frame = undefined;
    }
    function onScroll() {
      frame ??= window.requestAnimationFrame(updateHeader);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    updateHeader();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const isCreatePage =
    pathname === "/cover-letter/create" ||
    pathname?.startsWith("/cover-letter/create/");

  return (
    <header className={`
      sticky top-0 z-50 w-full border-b transition-[transform,background-color,border-color,box-shadow]
      duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none
      ${visible ? "translate-y-0" : "-translate-y-full focus-within:translate-y-0"}
      ${scrolled
        ? "border-border bg-background/95 shadow-[0_8px_30px_rgba(0,0,0,0.035)] backdrop-blur-xl dark:shadow-[0_8px_30px_rgba(0,0,0,0.16)]"
        : "border-transparent bg-background"}
    `}>
      <div className="mx-auto flex h-[76px] w-full max-w-[1440px] items-center justify-center gap-3 px-3 sm:px-8 md:justify-between lg:h-[84px] lg:gap-6 lg:px-12 xl:px-16">
        {/* LOGO */}

        <div className="flex min-w-0 items-center">
          <HeaderLogo />
        </div>

        {/* DESKTOP BUTTON */}

        {!isCreatePage && (
          <div className="hidden md:block">
            <CreateCoverLetterButton showIcon={false} className="motion-safe:hover:-translate-y-0.5" />
          </div>
        )}
      </div>
    </header>
  );
}