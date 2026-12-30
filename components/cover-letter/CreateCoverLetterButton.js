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
      bg-[#07183F]
      text-white
      hover:bg-[#102b61]
      dark:bg-accent
      dark:text-[#07183F]
      dark:hover:bg-accent/90
    `,

    outline: `
      border
      border-border-strong
      bg-transparent
      text-text-primary
      hover:border-accent
      hover:bg-accent/10
    `,

    link: `
      border-b
      border-border-strong
      bg-transparent
      text-text-primary
      hover:border-accent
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
          gap-2.5

          text-[13px]
          font-semibold

          transition-all
          duration-200

          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-accent

          disabled:cursor-not-allowed
          disabled:opacity-50

          ${
            variant !== "link"
              ? "min-h-[46px] rounded-lg px-5 motion-safe:hover:-translate-y-0.5"
              : "pb-2 hover:gap-4"
          }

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
            strokeWidth={2}
            className="
              transition-transform
              duration-200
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