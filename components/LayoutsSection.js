"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
  Check,
} from "lucide-react";

/* =========================================================
   QORLIQ CV — COMPLETE LAYOUTS SECTION

   FEATURES
   - 10 professional CV templates
   - All templates in one horizontal row
   - Full A4 document preview
   - Template-specific layouts
   - Individual template colors
   - Left and right navigation
   - Mobile swipe support
   - Live color customization
   - Original template IDs preserved
   - QORLIQ navy/teal design hierarchy
========================================================= */

/* =========================================================
   TEMPLATE DATA
========================================================= */

const templates = [
  {
    id: "clean-ats",
    name: "Clean ATS",
    category: "ATS",
    description:
      "A refined, single-column layout built around clarity.",
    colors: [
      "#2563EB",
      "#1D4ED8",
      "#0F172A",
      "#60A5FA",
      "#DBEAFE",
    ],
    nameText: "Oliver Smith",
    role: "Operations Manager",
    layout: "clean",
    photo: false,
  },
  {
    id: "london-executive",
    name: "London Executive",
    category: "Executive",
    description:
      "A confident executive design with a premium header.",
    colors: [
      "#B88A2C",
      "#A16207",
      "#111827",
      "#FACC15",
      "#FEF3C7",
    ],
    nameText: "James Carter",
    role: "Head of Operations",
    layout: "executive",
    photo: false,
  },
  {
    id: "berlin-side-photo",
    name: "Berlin Side Photo",
    category: "Photo",
    description:
      "A structured European CV with a full-height sidebar.",
    colors: [
      "#111827",
      "#020617",
      "#374151",
      "#94A3B8",
      "#F1F5F9",
    ],
    nameText: "Daniel Carter",
    role: "Product Designer",
    layout: "sidebar",
    photo: "male",
  },
  {
    id: "eu-photo-document",
    name: "EU Photo Document",
    category: "European",
    description:
      "A balanced European document with a professional photo.",
    colors: [
      "#2563EB",
      "#1D4ED8",
      "#0F172A",
      "#60A5FA",
      "#DBEAFE",
    ],
    nameText: "Marta Rossi",
    role: "EU Project Coordinator",
    layout: "european",
    photo: "female",
  },
  {
    id: "corporate-circle-photo",
    name: "Corporate Circle Photo",
    category: "Corporate",
    description:
      "A contemporary corporate CV with a circular portrait.",
    colors: [
      "#2563EB",
      "#1D4ED8",
      "#0F172A",
      "#60A5FA",
      "#DBEAFE",
    ],
    nameText: "James Brown",
    role: "Corporate Manager",
    layout: "corporate",
    photo: "male2",
  },
  {
    id: "classic-pro",
    name: "Classic Pro",
    category: "Classic",
    description:
      "Traditional typography with a timeless professional feel.",
    colors: [
      "#475569",
      "#334155",
      "#0F172A",
      "#CBD5E1",
      "#F8FAFC",
    ],
    nameText: "George Wilson",
    role: "Business Administrator",
    layout: "classic",
    photo: false,
  },
  {
    id: "tech-minimal",
    name: "Tech Minimal",
    category: "Technology",
    description:
      "A focused developer resume with modern visual details.",
    colors: [
      "#0891B2",
      "#0E7490",
      "#164E63",
      "#67E8F9",
      "#CFFAFE",
    ],
    nameText: "Noah Edwards",
    role: "Full Stack Developer",
    layout: "tech",
    photo: false,
  },
  {
    id: "luxury-oval-photo",
    name: "Luxury Oval Photo",
    category: "Premium",
    description:
      "An elegant editorial layout with understated luxury.",
    colors: [
      "#B88A2C",
      "#A16207",
      "#111827",
      "#FACC15",
      "#FEF3C7",
    ],
    nameText: "Amelia Grant",
    role: "Client Relationship Manager",
    layout: "luxury",
    photo: "female2",
  },
  {
    id: "dubai-corporate",
    name: "Dubai Corporate",
    category: "International",
    description:
      "A bold, professional CV for international careers.",
    colors: [
      "#0F766E",
      "#115E59",
      "#134E4A",
      "#5EEAD4",
      "#CCFBF1",
    ],
    nameText: "Omar Hassan",
    role: "Business Development Manager",
    layout: "dubai",
    photo: false,
  },
  {
    id: "graduate-fresh",
    name: "Graduate Fresh",
    category: "Graduate",
    description:
      "A fresh, approachable layout for emerging professionals.",
    colors: [
      "#059669",
      "#047857",
      "#064E3B",
      "#34D399",
      "#D1FAE5",
    ],
    nameText: "Adam Khan",
    role: "Computer Science Graduate",
    layout: "graduate",
    photo: false,
  },
];

/* =========================================================
   SAMPLE CV DATA
========================================================= */

const cvData = {
  email: "candidate@email.com",
  phone: "+44 7700 123456",
  location: "London, United Kingdom",

  summary:
    "Results-driven professional with over seven years of experience in business operations, project delivery and cross-functional collaboration. Skilled in improving workflows, managing stakeholder relationships and delivering measurable business outcomes.",

  experience: [
    {
      title: "Senior Operations Manager",
      company: "Brightline Services",
      date: "2021 — Present",
      points: [
        "Improved operational efficiency by 38% through redesigned processes and reporting systems.",
        "Managed cross-functional teams and coordinated business operations across multiple departments.",
        "Introduced performance dashboards that improved leadership visibility and decision-making.",
      ],
    },
    {
      title: "Operations Coordinator",
      company: "Apex Group",
      date: "2018 — 2021",
      points: [
        "Coordinated operational planning, reporting and stakeholder communications.",
        "Reduced administrative processing time by 22% through workflow improvements.",
      ],
    },
    {
      title: "Administrative Officer",
      company: "Northfield Business Support",
      date: "2015 — 2018",
      points: [
        "Maintained business documentation and supported executive operations.",
        "Improved internal reporting accuracy and document control procedures.",
      ],
    },
  ],

  education: [
    {
      degree: "BA Business Management",
      school: "University of Manchester",
      date: "2012 — 2015",
    },
  ],

  skills: [
    "Operations Management",
    "Project Coordination",
    "Strategic Planning",
    "Business Administration",
    "Stakeholder Relations",
    "Process Improvement",
    "Data Analysis",
    "Team Leadership",
  ],

  certifications: [
    "PRINCE2 Project Management",
    "Advanced Microsoft Excel",
    "Business Administration",
  ],

  languages: [
    "English — Fluent",
    "Arabic — Professional",
  ],
};

/* =========================================================
   PROFILE PHOTOS
========================================================= */

const photos = {
  male:
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=85",

  male2:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=85",

  female:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=85",

  female2:
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=85",
};

/* =========================================================
   FULL A4 SCALE HOOK
========================================================= */

function useA4Scale() {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) return;

    const updateScale = () => {
      const width = element.clientWidth;

      if (!width) return;

      setScale(Math.min(width / 794, 1));
    };

    updateScale();

    const observer = new ResizeObserver(updateScale);

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return {
    containerRef,
    scale,
  };
}

/* =========================================================
   DOCUMENT SECTION HEADING
========================================================= */

function CVTitle({ children, color }) {
  return (
    <h4
      className="
        mb-3
        border-b
        pb-2
        text-[12px]
        font-extrabold
        uppercase
        tracking-[0.13em]
      "
      style={{
        color,
        borderColor: `${color}40`,
      }}
    >
      {children}
    </h4>
  );
}

/* =========================================================
   EXPERIENCE
========================================================= */

function Experience({ color, compact = false }) {
  return (
    <div className={compact ? "space-y-4" : "space-y-5"}>
      {cvData.experience.map((job) => (
        <div key={job.title}>
          <div className="flex items-start justify-between gap-4">
            <h5 className="text-[12px] font-bold text-slate-900">
              {job.title}
            </h5>

            <span className="shrink-0 text-[10px] text-slate-500">
              {job.date}
            </span>
          </div>

          <p
            className="mt-1 text-[11px] font-semibold"
            style={{ color }}
          >
            {job.company}
          </p>

          <ul className="mt-2 space-y-1.5">
            {job.points.map((point, index) => (
              <li
                key={index}
                className="flex gap-2 text-[10.5px] leading-[1.6] text-slate-600"
              >
                <span style={{ color }}>•</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   SKILLS
========================================================= */

function Skills({ color, dark = false }) {
  return (
    <div className="flex flex-wrap gap-2">
      {cvData.skills.map((skill) => (
        <span
          key={skill}
          className={`
            rounded
            px-2.5
            py-1.5
            text-[10px]
            font-medium

            ${
              dark
                ? "bg-white/10 text-white"
                : "bg-slate-100 text-slate-700"
            }
          `}
          style={
            dark
              ? undefined
              : {
                  borderLeft: `2px solid ${color}`,
                }
          }
        >
          {skill}
        </span>
      ))}
    </div>
  );
}

/* =========================================================
   PHOTO
========================================================= */

function CVPhoto({
  type,
  shape = "circle",
  size = 100,
}) {
  if (!type) return null;

  return (
    <div
      className={`
        shrink-0
        overflow-hidden
        bg-slate-100

        ${
          shape === "oval"
            ? "rounded-[45%]"
            : shape === "square"
              ? "rounded-xl"
              : "rounded-full"
        }
      `}
      style={{
        width: size,
        height: size,
      }}
    >
      <img
        src={photos[type]}
        alt="Sample CV profile"
        className="h-full w-full object-cover"
      />
    </div>
  );
}

/* =========================================================
   CONTACT DETAILS
========================================================= */

function ContactDetails({
  dark = false,
  vertical = false,
}) {
  return (
    <div
      className={`
        text-[10px]
        leading-[1.8]

        ${dark ? "text-white/75" : "text-slate-500"}

        ${
          vertical
            ? "space-y-1"
            : "flex flex-wrap gap-x-3"
        }
      `}
    >
      <span>{cvData.email}</span>
      <span>{cvData.phone}</span>
      <span>{cvData.location}</span>
    </div>
  );
}

/* =========================================================
   STANDARD CV CONTENT
========================================================= */

function StandardContent({
  color,
  compact = false,
}) {
  return (
    <div className={compact ? "space-y-6" : "space-y-8"}>
      <section>
        <CVTitle color={color}>
          Professional Summary
        </CVTitle>

        <p className="text-[11px] leading-[1.75] text-slate-600">
          {cvData.summary}
        </p>
      </section>

      <section>
        <CVTitle color={color}>
          Professional Experience
        </CVTitle>

        <Experience color={color} compact={compact} />
      </section>

      <section>
        <CVTitle color={color}>
          Education
        </CVTitle>

        {cvData.education.map((item) => (
          <div
            key={item.degree}
            className="flex justify-between gap-4"
          >
            <div>
              <p className="text-[12px] font-bold text-slate-900">
                {item.degree}
              </p>

              <p className="mt-1 text-[10px] text-slate-500">
                {item.school}
              </p>
            </div>

            <span className="text-[10px] text-slate-500">
              {item.date}
            </span>
          </div>
        ))}
      </section>

      <section>
        <CVTitle color={color}>
          Core Competencies
        </CVTitle>

        <Skills color={color} />
      </section>
    </div>
  );
}

/* =========================================================
   FULL CV TEMPLATE ENGINE

   All 10 existing layout variants are supported.
========================================================= */

function FullCVTemplate({ template, color }) {
  const layout = template.layout;

  /* =====================================================
     BERLIN SIDE PHOTO
  ===================================================== */

  if (layout === "sidebar") {
    return (
      <div className="grid h-full grid-cols-[32%_68%] bg-white">
        <aside
          className="flex h-full flex-col gap-8 p-7 text-white"
          style={{
            backgroundColor: color,
          }}
        >
          <CVPhoto
            type={template.photo}
            shape="square"
            size={135}
          />

          <div>
            <h2 className="text-[24px] font-bold leading-tight">
              {template.nameText}
            </h2>

            <p className="mt-2 text-[12px] text-white/75">
              {template.role}
            </p>
          </div>

          <section>
            <h4 className="mb-3 border-b border-white/25 pb-2 text-xs font-bold uppercase tracking-widest">
              Contact
            </h4>

            <ContactDetails dark vertical />
          </section>

          <section>
            <h4 className="mb-3 border-b border-white/25 pb-2 text-xs font-bold uppercase tracking-widest">
              Expertise
            </h4>

            <Skills color={color} dark />
          </section>

          <section>
            <h4 className="mb-3 border-b border-white/25 pb-2 text-xs font-bold uppercase tracking-widest">
              Certifications
            </h4>

            {cvData.certifications.map((item) => (
              <p
                key={item}
                className="mb-2 text-[10px] leading-relaxed text-white/80"
              >
                {item}
              </p>
            ))}
          </section>
        </aside>

        <main className="p-9">
          <StandardContent color={color} compact />
        </main>
      </div>
    );
  }

  /* =====================================================
     EU PHOTO DOCUMENT
  ===================================================== */

  if (layout === "european") {
    return (
      <div className="h-full bg-white p-10">
        <header
          className="flex items-center gap-7 border-b pb-7"
          style={{
            borderColor: color,
          }}
        >
          <CVPhoto
            type={template.photo}
            shape="square"
            size={110}
          />

          <div>
            <p
              className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em]"
              style={{ color }}
            >
              European CV
            </p>

            <h2 className="text-[32px] font-bold tracking-tight text-slate-950">
              {template.nameText}
            </h2>

            <p
              className="mt-1 text-sm"
              style={{ color }}
            >
              {template.role}
            </p>
          </div>
        </header>

        <div className="mt-9 grid grid-cols-[28%_72%] gap-6">
          <aside className="space-y-8">
            <section>
              <CVTitle color={color}>
                Contact
              </CVTitle>

              <ContactDetails vertical />
            </section>

            <section>
              <CVTitle color={color}>
                Skills
              </CVTitle>

              <Skills color={color} />
            </section>

            <section>
              <CVTitle color={color}>
                Languages
              </CVTitle>

              {cvData.languages.map((item) => (
                <p
                  key={item}
                  className="mb-2 text-[10px] text-slate-600"
                >
                  {item}
                </p>
              ))}
            </section>
          </aside>

          <main>
            <StandardContent color={color} compact />
          </main>
        </div>
      </div>
    );
  }

  /* =====================================================
     CORPORATE CIRCLE PHOTO
  ===================================================== */

  if (layout === "corporate") {
    return (
      <div className="h-full bg-white p-10">
        <header className="flex items-center gap-7 border-b border-slate-200 pb-8">
          <CVPhoto
            type={template.photo}
            size={125}
          />

          <div>
            <h2 className="text-[34px] font-bold text-slate-950">
              {template.nameText}
            </h2>

            <p
              className="mt-1 text-sm"
              style={{ color }}
            >
              {template.role}
            </p>

            <div className="mt-4">
              <ContactDetails />
            </div>
          </div>
        </header>

        <div className="mt-9 grid grid-cols-[64%_36%] gap-6">
          <main>
            <StandardContent color={color} compact />
          </main>

          <aside
            className="h-fit space-y-8 rounded-xl p-6"
            style={{
              backgroundColor: `${color}10`,
            }}
          >
            <section>
              <CVTitle color={color}>
                Expertise
              </CVTitle>

              <Skills color={color} />
            </section>

            <section>
              <CVTitle color={color}>
                Languages
              </CVTitle>

              {cvData.languages.map((item) => (
                <p
                  key={item}
                  className="mb-2 text-[10px] text-slate-600"
                >
                  {item}
                </p>
              ))}
            </section>
          </aside>
        </div>
      </div>
    );
  }

  /* =====================================================
     LUXURY OVAL PHOTO
  ===================================================== */

  if (layout === "luxury") {
    return (
      <div className="h-full bg-[#FBF7EF] p-11">
        <header className="text-center">
          <div className="flex justify-center">
            <CVPhoto
              type={template.photo}
              shape="oval"
              size={125}
            />
          </div>

          <h2 className="mt-5 font-serif text-[35px] font-bold text-slate-950">
            {template.nameText}
          </h2>

          <p
            className="mt-2 text-[12px] uppercase tracking-[0.2em]"
            style={{ color }}
          >
            {template.role}
          </p>

          <div
            className="mx-auto mt-5 h-px w-24"
            style={{
              backgroundColor: color,
            }}
          />
        </header>

        <div className="mt-10 grid grid-cols-[30%_70%] gap-7">
          <aside className="space-y-8">
            <section>
              <CVTitle color={color}>
                Contact
              </CVTitle>

              <ContactDetails vertical />
            </section>

            <section>
              <CVTitle color={color}>
                Skills
              </CVTitle>

              <Skills color={color} />
            </section>
          </aside>

          <main>
            <StandardContent color={color} compact />
          </main>
        </div>
      </div>
    );
  }

  /* =====================================================
     LONDON EXECUTIVE / DUBAI CORPORATE
  ===================================================== */

  if (
    layout === "executive" ||
    layout === "dubai"
  ) {
    const isDubai = layout === "dubai";

    return (
      <div className="h-full bg-white">
        <header
          className={`
            px-11
            py-11
            text-white

            ${isDubai ? "text-right" : ""}
          `}
          style={{
            backgroundColor: color,
          }}
        >
          <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-white/60">
            Professional Curriculum Vitae
          </p>

          <h2 className="text-[36px] font-bold tracking-tight">
            {template.nameText}
          </h2>

          <p className="mt-2 text-sm text-white/80">
            {template.role}
          </p>

          <div
            className={`
              mt-5

              ${isDubai ? "flex justify-end" : ""}
            `}
          >
            <ContactDetails dark />
          </div>
        </header>

        <div className="grid grid-cols-[29%_71%] gap-8 p-10">
          <aside className="space-y-9">
            <section>
              <CVTitle color={color}>
                Core Skills
              </CVTitle>

              <Skills color={color} />
            </section>

            <section>
              <CVTitle color={color}>
                Languages
              </CVTitle>

              {cvData.languages.map((item) => (
                <p
                  key={item}
                  className="mb-2 text-[10px] text-slate-600"
                >
                  {item}
                </p>
              ))}
            </section>
          </aside>

          <main>
            <StandardContent color={color} compact />
          </main>
        </div>
      </div>
    );
  }

  /* =====================================================
     TECH MINIMAL
  ===================================================== */

  if (layout === "tech") {
    return (
      <div className="h-full bg-white p-10">
        <header className="rounded-xl bg-[#0F172A] p-8 text-white">
          <p className="font-mono text-[11px] text-cyan-400">
            {"const candidate = () => {"}
          </p>

          <h2 className="mt-3 font-mono text-[30px] font-bold">
            {template.nameText}
          </h2>

          <p className="mt-2 font-mono text-[12px] text-cyan-300">
            {template.role}
          </p>

          <p className="mt-3 font-mono text-[10px] text-slate-400">
            {"}"}
          </p>
        </header>

        <div className="mt-9 grid grid-cols-[65%_35%] gap-7">
          <main>
            <StandardContent color={color} compact />
          </main>

          <aside className="space-y-8">
            <section>
              <CVTitle color={color}>
                Tech Stack
              </CVTitle>

              <Skills color={color} />
            </section>

            <section>
              <CVTitle color={color}>
                Contact
              </CVTitle>

              <ContactDetails vertical />
            </section>
          </aside>
        </div>
      </div>
    );
  }

  /* =====================================================
     CLEAN ATS / CLASSIC PRO / GRADUATE FRESH
  ===================================================== */

  const isClassic = layout === "classic";
  const isGraduate = layout === "graduate";

  return (
    <div className="h-full bg-white p-11">
      <header
        className={`
          pb-7

          ${isClassic ? "text-center" : "text-left"}

          ${
            isGraduate
              ? "rounded-xl bg-emerald-50 p-7"
              : "border-b border-slate-200"
          }
        `}
      >
        <h2
          className={`
            text-[36px]
            font-bold
            tracking-tight
            text-slate-950

            ${isClassic ? "font-serif" : ""}
          `}
        >
          {template.nameText}
        </h2>

        <p
          className="mt-2 text-[13px] font-semibold"
          style={{ color }}
        >
          {template.role}
        </p>

        <div className="mt-4">
          <ContactDetails />
        </div>
      </header>

      <main className="mt-9">
        <StandardContent color={color} />
      </main>
    </div>
  );
}

/* =========================================================
   FULL A4 PREVIEW

   Original document dimensions:
   794 × 1123

   The document is visually scaled according to
   available container width.
========================================================= */

function A4Preview({ template, color }) {
  const { containerRef, scale } = useA4Scale();

  return (
    <div
      ref={containerRef}
      className="relative w-full min-w-0 overflow-hidden"
    >
      <div
        className="relative mx-auto"
        style={{
          width: 794 * scale,
          height: 1123 * scale,
        }}
      >
        <div
          className="
            absolute
            left-0
            top-0
            origin-top-left
            overflow-hidden
            bg-white
            shadow-[0_20px_65px_rgba(0,0,0,0.11)]
          "
          style={{
            width: 794,
            height: 1123,
            transform: `scale(${scale})`,
          }}
        >
          <FullCVTemplate
            template={template}
            color={color}
          />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   COLOR SELECTOR
========================================================= */

function ColorSelector({
  template,
  selectedColor,
  onChange,
}) {
  if (!template?.colors?.length) {
    return null;
  }

  const lightColors = new Set([
    "#DBEAFE",
    "#FEF3C7",
    "#F8FAFC",
    "#CFFAFE",
    "#CCFBF1",
    "#D1FAE5",
    "#CBD5E1",
    "#F1F5F9",
    "#94A3B8",
    "#60A5FA",
    "#67E8F9",
    "#5EEAD4",
    "#34D399",
    "#FACC15",
  ]);

  return (
    <div
      role="group"
      aria-label={`Choose a colour for ${template.name}`}
      className="flex flex-wrap items-center gap-2.5"
    >
      {template.colors.map((color, index) => {
        const isSelected = selectedColor === color;

        return (
          <button
            key={`${template.id}-${color}-${index}`}
            type="button"
            onClick={() => onChange(color)}
            aria-label={`Select colour ${index + 1} for ${template.name}`}
            aria-pressed={isSelected}
            title={color}
            className={`
              relative
              flex
              h-8
              w-8
              shrink-0
              items-center
              justify-center
              rounded-full
              border-2
              transition-all
              duration-200
              hover:scale-110
              focus-visible:outline-2
              focus-visible:outline-offset-3
              focus-visible:outline-accent

              ${
                isSelected
                  ? "scale-110 border-text-primary ring-2 ring-accent/40 ring-offset-2 ring-offset-background"
                  : "border-border hover:border-accent/60"
              }
            `}
            style={{
              backgroundColor: color,
            }}
          >
            {isSelected && (
              <Check
                size={14}
                strokeWidth={3}
                className={
                  lightColors.has(color.toUpperCase())
                    ? "text-[#07183F]"
                    : "text-white"
                }
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/* =========================================================
   MAIN HORIZONTAL LAYOUTS SECTION
========================================================= */

/* =========================================================
   QORLIQ CV — HORIZONTAL CV CAROUSEL

   SAME INTERACTION AS COVER LETTER CAROUSEL

   - Full A4 template previews
   - Single horizontal row
   - Auto-slide every 2 seconds
   - Infinite loop
   - Desktop hover CTA
   - Mobile visible CTA
   - Touch swipe
   - Individual template colors
   - Edge-to-edge layout
========================================================= */

const AUTO_SLIDE_INTERVAL = 2000;

const TOTAL = templates.length;

const EASE = [0.22, 1, 0.36, 1];

/* =========================================================
   CV TEMPLATE CARD
========================================================= */

function CVCarouselCard({
  mobile = false,
  template,
  selectedColor,
  onColorChange,
}) {
  const templateURL =
    `/cv-builder/create?template=${encodeURIComponent(
      template.id
    )}&color=${encodeURIComponent(selectedColor)}`;

  return (
 <article
  className="group relative mx-auto flex min-w-0 shrink-0 flex-col"
  style={{ width: "100%", maxWidth: 330 }}
>

    
      {/* ===============================================
          FULL A4 CV DOCUMENT
      =============================================== */}

      <div
        className="
          relative
          overflow-hidden
          rounded-[8px]
          bg-white

          shadow-[0_14px_42px_rgba(7,24,63,0.10)]

          transition-all
          duration-300

          group-hover:shadow-[0_20px_52px_rgba(7,24,63,0.15)]

          group-focus-within:shadow-[0_20px_52px_rgba(7,24,63,0.15)]

          motion-reduce:transition-none
        "
      >
        {/* ORIGINAL CV DESIGN */}

        <A4Preview
          template={template}
          color={selectedColor}
        />

        {/* =============================================
            DESKTOP HOVER OVERLAY
        ============================================= */}

        <div
          className={`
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

            ${mobile ? "!hidden" : "[@media(hover:hover)]:flex"}
          `}
        >
          <Link
            href={templateURL}
            aria-label={`Use ${template.name} CV template`}
            className="
              inline-flex
              min-h-[48px]
              translate-y-3
              items-center
              justify-center
              gap-2.5

              rounded-xl
              bg-[#07183F] dark:bg-[#16D4CF] dark:text-[#07183F] dark:hover:bg-[#35E5DF]
              px-6

              text-[13px]
              font-semibold
              text-white

              shadow-[0_10px_28px_rgba(7,24,63,0.20)]

              transition-all
              duration-300

              hover:bg-[#12305B]

              group-hover:translate-y-0
              group-focus-within:translate-y-0

              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-[#16D4CF]
            "
          >
            Use Template

            <ArrowRight
              size={16}
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {/* ===============================================
          TEMPLATE NAME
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
          TEMPLATE COLOR OPTIONS
      =============================================== */}

      <div
        role="group"
        aria-label={`${template.name} colour options`}
        className="
          mt-3
          flex
          flex-wrap
          items-center
          justify-center
          gap-2
        "
      >
        {template.colors.map((color, index) => {
          const active = selectedColor === color;

          return (
            <button
              key={`${template.id}-${color}-${index}`}
              type="button"
              onClick={() => onColorChange(template.id, color)}
              aria-label={`Select colour ${index + 1} for ${template.name}`}
              aria-pressed={active}
              title={color}
              className={`
                relative
                flex
                h-6
                w-6
                shrink-0
                items-center
                justify-center

                rounded-full
                border-2

                transition-all
                duration-200

                hover:scale-110

                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[#16D4CF]

                ${
                  active
                    ? "scale-110 border-text-primary ring-2 ring-[#16D4CF]/40 ring-offset-2 ring-offset-background"
                    : "border-border"
                }
              `}
              style={{
                backgroundColor: color,
              }}
            />
          );
        })}
      </div>

      {/* ===============================================
          MOBILE / TOUCH CTA
      =============================================== */}

      <Link
        href={templateURL}
        className={`
          mx-auto
          mt-3

          inline-flex
          min-h-[46px]
          w-full
          items-center
          justify-center
          gap-2

          rounded-xl
          bg-[#07183F] dark:bg-[#16D4CF] dark:text-[#07183F] dark:hover:bg-[#35E5DF]
          px-5

          text-[12px]
          font-semibold
          text-white

          transition-colors
          duration-200

          hover:bg-[#12305B]

          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-[#16D4CF]

          ${mobile ? "" : "[@media(hover:hover)]:hidden"}
        `}
      >
        Use Template

        <ArrowRight
          size={16}
          aria-hidden="true"
        />
      </Link>
    </article>
  );
}

/* =========================================================
   MAIN CAROUSEL
========================================================= */

export default function LayoutsSection() {
  const reduceMotion = useReducedMotion();

  const scrollRef = useRef(null);
  const viewportRef = useRef(null);
  const swipeStartRef = useRef(null);
  const [isMobile, setIsMobile] = useState(true);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = () => setIsMobile(viewport.clientWidth < 768);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const interactionTimeoutRef = useRef(null);

  const pointerInsideRef = useRef(false);

  const focusInsideRef = useRef(false);

  const touchActiveRef = useRef(false);

  const scrollEndTimeoutRef = useRef(null);

  const initializedRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);

  /* =====================================================
     TEMPLATE COLORS
  ===================================================== */

  const [selectedColors, setSelectedColors] = useState(
    () =>
      Object.fromEntries(
        templates.map((template) => [
          template.id,
          template.colors[0],
        ])
      )
  );

  const handleColorChange = useCallback(
    (templateId, color) => {
      setSelectedColors((previous) => ({
        ...previous,
        [templateId]: color,
      }));
    },
    []
  );


  /* =====================================================
     INFINITE SLIDES

     Three copies for seamless movement.
  ===================================================== */

  const slides = useMemo(
    () => [
      ...templates,
      ...templates,
      ...templates,
    ],
    []
  );

  /* =====================================================
     GET SLIDES
  ===================================================== */

  const getSlides = useCallback(() => {
    const container = scrollRef.current;

    if (!container) return [];

    return Array.from(
      container.querySelectorAll("[data-cv-slide]")
    );
  }, []);

  /* =====================================================
     GET SLIDE POSITION

     Position is measured relative to the scroll track.
  ===================================================== */

const getSlideLeft = useCallback((slide) => {
  const container = scrollRef.current;

  if (!container || !slide) return 0;

  const containerRect =
    container.getBoundingClientRect();

  const slideRect =
    slide.getBoundingClientRect();

  const left =
    container.scrollLeft +
    slideRect.left -
    containerRect.left -
    container.clientLeft;

  const isMobile = window.matchMedia(
    "(max-width: 639px)"
  ).matches;

  if (isMobile) {
    return (
      left -
      (container.clientWidth - slideRect.width) / 2
    );
  }

  return left;
}, []);

  /* =====================================================
     GET NEAREST SLIDE INDEX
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

    let closestIndex = TOTAL;

    let minimumDistance = Infinity;

    cards.forEach((card, index) => {
      const distance = Math.abs(
        getSlideLeft(card) - container.scrollLeft
      );

      if (distance < minimumDistance) {
        minimumDistance = distance;
        closestIndex = index;
      }
    });

    return closestIndex;
  }, [getSlides, getSlideLeft]);

  /* =====================================================
     SCROLL TO A SLIDE
  ===================================================== */

  const scrollToSlide = useCallback(
    (index, smooth = true) => {
      const container = scrollRef.current;

      if (!container) return;

      const cards = getSlides();

      const target = cards[index];

      if (!target) return;

      const left = getSlideLeft(target);

      container.scrollTo({
        left,
        behavior:
          smooth && !reduceMotion
            ? "smooth"
            : "instant",
      });
    },
    [getSlides, getSlideLeft, reduceMotion]
  );

  /* =====================================================
     INITIAL POSITION

     Start from the middle group.
  ===================================================== */

  useLayoutEffect(() => {
    if (!TOTAL) return;

    if (isMobile) { initializedRef.current = false; return; }
    if (initializedRef.current) return;

    const container = scrollRef.current;

    if (!container) return;

    const cards = getSlides();

    if (!cards[TOTAL]) return;

    initializedRef.current = true;

    scrollToSlide(TOTAL, false);

    setActiveIndex(0);
    setIsReady(true);
  }, [getSlides, scrollToSlide, isMobile]);

  /* =====================================================
     INFINITE LOOP CORRECTION

     Move silently between identical slide copies.
  ===================================================== */

  const correctLoopPosition = useCallback(() => {
    if (!TOTAL) return;

    if (touchActiveRef.current) return;
    const current = getNearestSlideIndex();

    if (current < TOTAL) {
      scrollToSlide(current + TOTAL, false);
    } else if (current >= TOTAL * 2) {
      scrollToSlide(current - TOTAL, false);
    } else if (window.matchMedia("(max-width: 639px)").matches) {
      const slide = getSlides()[current];
      if (slide && Math.abs(scrollRef.current.scrollLeft - getSlideLeft(slide)) > 1) scrollToSlide(current, false);
    }
  }, [getNearestSlideIndex, scrollToSlide, getSlides, getSlideLeft]);

  /* =====================================================
     TRACK ACTIVE TEMPLATE
  ===================================================== */

  const handleScroll = useCallback(() => {
    if (!TOTAL) return;

    const current = getNearestSlideIndex();

    setActiveIndex(current % TOTAL);

    /*
      Fallback correction after scrolling settles.
      Supports environments without scrollend.
    */

    if (scrollEndTimeoutRef.current) {
      clearTimeout(scrollEndTimeoutRef.current);
    }

    scrollEndTimeoutRef.current = window.setTimeout(
      () => {
        correctLoopPosition();
      },
      180
    );
  }, [getNearestSlideIndex, correctLoopPosition]);

  /* =====================================================
     MOVE LEFT / RIGHT
  ===================================================== */

  const move = useCallback(
    (direction) => {
      if (!TOTAL) return;
      if (isMobile) {
        setActiveIndex(index => (index + direction + TOTAL) % TOTAL);
        return;
      }

      /*
        Normalize position before starting movement.
      */

      const current = getNearestSlideIndex();

      let normalized = current;

      if (current < TOTAL) {
        normalized = current + TOTAL;

        scrollToSlide(normalized, false);
      } else if (current >= TOTAL * 2) {
        normalized = current - TOTAL;

        scrollToSlide(normalized, false);
      }

      scrollToSlide(normalized + direction, true);
    },
    [getNearestSlideIndex, scrollToSlide, isMobile]
  );

  /* =====================================================
     AUTO SLIDE — EVERY 2 SECONDS
  ===================================================== */

  useEffect(() => {
    if (isPaused || TOTAL <= 1) return;

    if (reduceMotion) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") {
        return;
      }

      move(1);
    }, AUTO_SLIDE_INTERVAL);

    return () => {
      window.clearInterval(interval);
    };
  }, [isPaused, reduceMotion, move]);

  /* =====================================================
     SCROLL END HANDLER
  ===================================================== */

  useEffect(() => {
    const container = scrollRef.current;

    if (!container) return;

    const handleScrollEnd = () => {
      correctLoopPosition();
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
  }, [correctLoopPosition, isMobile]);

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
      touchActiveRef.current
    ) {
      return;
    }

    setIsPaused(false);
  }, []);

  /* =====================================================
     TEMPORARY PAUSE
  ===================================================== */

  const pauseTemporarily = useCallback(() => {
    setIsPaused(true);

    if (interactionTimeoutRef.current) {
      clearTimeout(interactionTimeoutRef.current);
    }

    interactionTimeoutRef.current =
      window.setTimeout(() => {
        if (
          !pointerInsideRef.current &&
          !focusInsideRef.current &&
          !touchActiveRef.current
        ) {
          setIsPaused(false);
        }
      }, 3500);
  }, []);
    useEffect(() => {
  const container = scrollRef.current;

  if (!container) return;

  let previousWidth = container.clientWidth;

  let frame;

  const observer = new ResizeObserver(() => {
    const width = container.clientWidth;

    if (!width || width === previousWidth) return;

    previousWidth = width;

    window.cancelAnimationFrame(frame);

    frame = window.requestAnimationFrame(() => {
      const index = getNearestSlideIndex() % TOTAL;

      scrollToSlide(TOTAL + index, false);
    });
  });

  observer.observe(container);

  return () => {
    observer.disconnect();

    window.cancelAnimationFrame(frame);
  };
}, [getNearestSlideIndex, scrollToSlide, isMobile]);

  /* =====================================================
     CLEANUP
  ===================================================== */

  useEffect(() => {
    return () => {
      if (interactionTimeoutRef.current) {
        clearTimeout(interactionTimeoutRef.current);
      }

      if (scrollEndTimeoutRef.current) {
        clearTimeout(scrollEndTimeoutRef.current);
      }
    };
  }, []);

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section
  id="layouts"
  aria-labelledby="layouts-heading"
  className="
    relative
    w-full
    overflow-hidden
    bg-background
    py-14
    font-sans
    sm:py-16
    lg:py-20
  "
>
      {/* ===============================================
          SAME BACKGROUND AS COVER LETTER CAROUSEL
      =============================================== */}


      {/* ===============================================
          SECTION HEADING
      =============================================== */}

   {/* ===============================================
    ORIGINAL QORLIQ CV SECTION HEADING
=============================================== */}

<div
  className="
    mx-auto
    max-w-[1440px]
    px-5
    sm:px-8
    lg:px-12
    xl:px-16
  "
>
  <div
    className="
      grid
      grid-cols-1
      items-end
      gap-6
      lg:grid-cols-[1.3fr_0.7fr]
      lg:gap-10
    "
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
        className="
          mb-5
          font-mono
          text-[10px]
          uppercase
          tracking-[0.2em]
          text-text-muted
          lg:mb-6
        "
      >
        03 — LAYOUTS
      </motion.p>

      <h2
        id="layouts-heading"
        className="
          max-w-[850px]
          text-[clamp(3rem,6vw,6.5rem)]
          font-semibold
          leading-[1.03]
          tracking-[-0.075em]
          text-text-primary
        "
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
          A few layouts.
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
          Each one{" "}
          <span className="relative inline-block">
            <span
              className="
                relative
                z-10
                font-editorial
                font-normal
                italic
              "
            >
              considered.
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
              className="
                absolute
                bottom-[0.06em]
                left-0
                h-[0.27em]
                w-full
                bg-accent
              "
            />
          </span>
        </motion.span>
      </h2>
    </div>

    {/* RIGHT DESCRIPTION */}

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
      className="
        max-w-[390px]
        text-[14px]
        leading-[1.8]
        text-text-secondary
        sm:text-[16px]
        lg:ml-auto
        lg:pb-2
      "
    >
      Pick a layout and watch your CV transform.
      Ten carefully considered designs, each
      created to present your experience with
      confidence and clarity.
    </motion.p>
  </div>
</div>

      {/* ===============================================
          EDGE-TO-EDGE CV CAROUSEL
      =============================================== */}
<div ref={viewportRef}
  className="
    relative
    mt-8
    w-full
    sm:mt-10
    lg:mt-7
  "
>
        {isMobile ? (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Professional CV templates"
            style={{ display: "grid", justifyItems: "center", width: "100%", minWidth: 0, boxSizing: "border-box", padding: "8px 0 12px", overflow: "hidden", touchAction: "pan-y" }}
            onTouchStart={(event) => {
              const t = event.touches[0];
              swipeStartRef.current = { x: t.clientX, y: t.clientY };
              touchActiveRef.current = true;
              pause();
            }}
            onTouchEnd={(event) => {
              const start = swipeStartRef.current;
              const t = event.changedTouches[0];
              swipeStartRef.current = null;
              touchActiveRef.current = false;
              if (start && t) {
                const dx = t.clientX - start.x;
                const dy = t.clientY - start.y;
                if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
              }
              pauseTemporarily();
            }}
            onTouchCancel={() => { swipeStartRef.current = null; touchActiveRef.current = false; pauseTemporarily(); }}
            onFocusCapture={() => { focusInsideRef.current = true; pause(); }}
            onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) { focusInsideRef.current = false; resume(); } }}
          >
           <div
  className="relative w-full min-w-0 overflow-hidden"
  style={{
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    justifyItems: "center",
  }}
>
  <AnimatePresence initial={false} mode="sync">
    <motion.div
      key={templates[activeIndex].id}
      initial={
        reduceMotion
          ? false
          : { x: "100%", opacity: 1 }
      }
      animate={{
        x: "0%",
        opacity: 1,
      }}
      exit={{
        x: reduceMotion ? "0%" : "-100%",
        opacity: 0,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.55,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{
        gridArea: "1 / 1",
        width: "min(330px, calc(100% - 64px))",
        minWidth: 0,
        marginInline: "auto",
        willChange: "transform",
      }}
    >
      <CVCarouselCard
        mobile
        template={templates[activeIndex]}
        selectedColor={
          selectedColors[templates[activeIndex].id]
        }
        onColorChange={handleColorChange}
      />
    </motion.div>
  </AnimatePresence>
</div>
          </div>
      ) : (
  <div
    ref={scrollRef}
          style={{ visibility: isReady ? "visible" : "hidden", scrollBehavior: "auto", scrollPaddingInline: 0 }}
          role="region"
          aria-roledescription="carousel"
          aria-label="Professional CV templates"
          tabIndex={0}
          onScroll={handleScroll}

          onMouseEnter={() => {
            if (window.matchMedia("(hover: hover)").matches) {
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
            if (event.target !== event.currentTarget) {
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
className="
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
"
        >
          {slides.map((template, index) => (
            <div
              key={`${template.id}-${index}`}
              data-cv-slide
              className="
                box-border flex w-[300px] min-w-0 flex-none justify-center snap-start lg:w-[325px]
              "
            >
              <CVCarouselCard
                template={template}
                selectedColor={
                  selectedColors[template.id] ||
                  template.colors[0]
                }
                onColorChange={handleColorChange}
              />
            </div>
          ))}
        </div>

        )}

        {/* =============================================
            LEFT ARROW
        ============================================= */}

        <button
          type="button"
          aria-label="Previous CV template"
          onClick={() => {
            pauseTemporarily();
            move(-1);
          }}
          className="
            absolute
            left-3
            top-[39%]
            z-20

            flex
            h-9
            w-9
            sm:h-12
            sm:w-12

            -translate-y-1/2

            items-center
            justify-center

            rounded-xl

            border
            border-white/20

            bg-[#07183F] dark:bg-[#16D4CF] dark:text-[#07183F] dark:hover:bg-[#35E5DF]

            text-white

            shadow-[0_12px_28px_rgba(7,24,63,0.16)]

            backdrop-blur-sm

            transition-all
            duration-200

            hover:bg-[#123653]

            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#16D4CF]

            sm:left-5
            lg:left-7
          "
        >
          <ChevronLeft
            size={23}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>

        {/* =============================================
            RIGHT ARROW
        ============================================= */}

        <button
          type="button"
          aria-label="Next CV template"
          onClick={() => {
            pauseTemporarily();
            move(1);
          }}
          className="
            absolute
            right-3
            top-[39%]
            z-20

            flex
            h-9
            w-9
            sm:h-12
            sm:w-12

            -translate-y-1/2

            items-center
            justify-center

            rounded-xl

            border
            border-white/20

            bg-[#07183F] dark:bg-[#16D4CF] dark:text-[#07183F] dark:hover:bg-[#35E5DF]

            text-white

            shadow-[0_12px_28px_rgba(7,24,63,0.16)]

            backdrop-blur-sm

            transition-all
            duration-200

            hover:bg-[#123653]

            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#16D4CF]

            sm:right-5
            lg:right-7
          "
        >
          <ChevronRight
            size={23}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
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
          gap-4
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
          {String(activeIndex + 1).padStart(2, "0")}

          {" / "}

          {String(TOTAL).padStart(2, "0")}
        </span>

        {/* PROGRESS BAR */}

        <div
          className="
            h-[3px]
            w-[110px]

            overflow-hidden
            rounded-full

            bg-border
          "
        >
          <div
            className="
              h-full
              rounded-full

              bg-accent

              transition-[width]
              duration-300
            "
            style={{
              width: TOTAL
                ? `${((activeIndex + 1) / TOTAL) * 100}%`
                : "0%",
            }}
          />
        </div>
      </div>

      {/* MOBILE SWIPE INSTRUCTION */}

      <p
        className="
          mt-4
          text-center

          text-[11px]
          font-medium
          text-text-secondary

          sm:hidden
        "
      >
        Swipe to explore CV designs
      </p>

      {/* ===============================================
          BOTTOM CTA
      =============================================== */}

      <div
        className="
          mx-auto
          mt-7

          flex
          max-w-[1200px]
          flex-col

          items-center
          justify-between

          gap-5

          border-t
          border-border

          px-5
          pt-7

          text-center

          sm:px-8

          lg:flex-row
          lg:text-left
        "
      >
        <p
          className="
            text-[13px]
            leading-[1.8]
            text-text-secondary
          "
        >
          Find the right layout for your experience
          and create a professional CV in minutes.
        </p>

        <Link
          href="/cv-builder"
          className="
            group

            inline-flex
            items-center
            gap-2

            text-[13px]
            font-semibold
            text-text-primary

            transition-colors

            hover:text-[#0E9F9B]

            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-[#16D4CF]
          "
        >
          Explore All CV Templates

          <ArrowRight
            size={17}
            className="
              transition-transform
              group-hover:translate-x-1
            "
          />
        </Link>
      </div>
    </section>
  );
}