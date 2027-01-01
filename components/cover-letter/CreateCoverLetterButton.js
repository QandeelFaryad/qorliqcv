"use client";

import { useState } from "react";
import { ArrowUpRight, FileText } from "lucide-react";

import LetterStart from "./LetterStart";

import {
  COVER_LETTER_TEMPLATES,
} from "./CoverLetterDocument";

export default function CreateCoverLetterButton({
  className = "",
  label = "Create Cover Letter",
  template = null,
  showIcon = true,
  showArrow = true,
  variant = "primary",
}) {
  const [selected, setSelected] = useState(null);

  const currentTemplate =
    template || COVER_LETTER_TEMPLATES[0];

  function handleClick() {
    if (!currentTemplate || selected) return;

    setSelected(currentTemplate);
  }

  const variants = {
    primary: `
      h-11 gap-2.5 whitespace-nowrap rounded-xl bg-[#07183f] px-6
      text-[13px] tracking-[-0.01em] text-white shadow-sm
      hover:bg-[#102b66] hover:shadow-[0_8px_20px_rgba(7,24,63,0.15)]
      dark:bg-accent dark:text-[#061747] dark:hover:bg-accent-hover
    `,

    outline: `
      min-h-[46px] gap-2.5 rounded-lg px-5 text-[13px] motion-safe:hover:-translate-y-0.5
      border
      border-border-strong
      bg-transparent
      text-text-primary
      hover:border-accent
      hover:bg-accent/10
    `,

    link: `
      gap-3 border-b border-border-strong bg-transparent pb-2
      text-[14px] text-text-primary hover:gap-5 hover:border-accent
    `,
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={!currentTemplate}
        aria-haspopup="dialog"
        aria-expanded={Boolean(selected)}
        className={`
          group
          inline-flex
          shrink-0
          cursor-pointer
          items-center
          justify-center

          font-semibold

          transition-all
          duration-300

          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-accent

          disabled:cursor-not-allowed
          disabled:opacity-50

          ${variants[variant] || variants.primary}

          ${className}
        `}
      >
        {showIcon && (
          <FileText
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}

        <span>{label}</span>

        {showArrow && (
          <ArrowUpRight
            size={16}
            strokeWidth={1.9}
            className="
              transition-transform
              duration-300
              motion-safe:group-hover:translate-x-0.5
              motion-safe:group-hover:-translate-y-0.5
            "
            aria-hidden="true"
          />
        )}
      </button>

      {/* Existing start popup */}

      {selected && (
        <LetterStart
          template={selected}
          close={() => setSelected(null)}
        />
      )}
    </>
  );
}