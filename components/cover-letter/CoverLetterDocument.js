import { letterFonts, lineSpacing } from "@/lib/letterFormatting";

/* =========================================================
   QORLIQ CV — COVER LETTER DOCUMENTS

   15 unique professional letter previews
   HTML-based A4 layouts
   No external dependencies
========================================================= */

export const COVER_LETTER_TEMPLATES = [
  {
    id: "classic-london",
    name: "Classic London",
    category: "Professional",
    layout: "classic",
    color: "#24354b",
    person: "Oliver Bennett",
    role: "Operations Director",
    company: "Westbridge Group",
    recipient: "Ms Eleanor Collins",
    date: "28 December 2026",
    city: "London, United Kingdom",
    email: "oliver.bennett@example.com",
    greeting: "Dear Ms Collins,",
    paragraphs: [
      "I wish to apply for the Operations Director position at Westbridge Group. My experience in operational leadership closely aligns with the responsibilities of this role.",
      "I have led multidisciplinary teams, improved service delivery and implemented processes that strengthen organisational efficiency.",
      "I would welcome the opportunity to contribute my experience and commitment to operational excellence.",
    ],
    closing: "Yours sincerely,",
  },
  {
    id: "modern-oxford",
    name: "Modern Oxford",
    category: "Professional",
    layout: "oxford",
    color: "#46556b",
    person: "Charlotte Wilson",
    role: "Human Resources Manager",
    company: "Oakfield Consulting",
    recipient: "People & Culture Team",
    date: "28 December 2026",
    city: "Oxford, United Kingdom",
    email: "charlotte.wilson@example.com",
    greeting: "Dear Hiring Team,",
    paragraphs: [
      "Creating workplaces where employees can succeed is central to my approach to human resources. I am excited to apply for the HR Manager position.",
      "My background includes recruitment, employee relations and the development of practical people policies.",
      "I would enjoy supporting Oakfield Consulting in building an engaged, inclusive and high-performing workforce.",
    ],
    closing: "Kind regards,",
  },
  {
    id: "executive-navy",
    name: "Executive Navy",
    category: "Executive",
    layout: "executive",
    color: "#07183f",
    person: "James Harrison",
    role: "Managing Director",
    company: "Sterling Holdings",
    recipient: "Board of Directors",
    date: "28 December 2026",
    city: "Manchester, United Kingdom",
    email: "j.harrison@example.com",
    greeting: "Dear Board Members,",
    paragraphs: [
      "I am pleased to present my candidacy for the Managing Director appointment at Sterling Holdings.",
      "My leadership experience includes business transformation, strategic planning and building effective executive teams.",
      "I believe my commercial perspective and operational discipline would support the organisation's long-term ambitions.",
    ],
    closing: "Respectfully yours,",
  },
  {
    id: "stockholm-minimal",
    name: "Stockholm Minimal",
    category: "Modern",
    layout: "stockholm",
    color: "#475569",
    person: "Emma Lindberg",
    role: "UX Researcher",
    company: "North Studio",
    recipient: "Product Design Team",
    date: "28 December 2026",
    city: "Stockholm, Sweden",
    email: "emma.lindberg@example.com",
    greeting: "Hello North Studio team,",
    paragraphs: [
      "I am interested in understanding how people interact with digital products. This curiosity guides my work as a UX researcher.",
      "I conduct interviews, usability studies and research synthesis to help teams make informed design decisions.",
      "Your focus on simple, accessible experiences makes North Studio an exciting place to contribute.",
    ],
    closing: "Warm regards,",
  },
  {
    id: "corporate-blue",
    name: "Corporate Blue",
    category: "Professional",
    layout: "corporate",
    color: "#2459a6",
    person: "Daniel Roberts",
    role: "Financial Controller",
    company: "Bluecrest Financial",
    recipient: "Finance Recruitment Team",
    date: "28 December 2026",
    city: "Birmingham, United Kingdom",
    email: "daniel.roberts@example.com",
    greeting: "Dear Hiring Committee,",
    paragraphs: [
      "I am applying for the Financial Controller position at Bluecrest Financial. My expertise includes financial governance and management reporting.",
      "I have supported budgeting, financial planning and the development of effective internal controls.",
      "I would welcome the opportunity to contribute accurate financial insights and strong commercial judgement.",
    ],
    closing: "Sincerely,",
  },
  {
    id: "paris-editorial",
    name: "Paris Editorial",
    category: "Creative",
    layout: "editorial",
    color: "#403932",
    person: "Sophie Laurent",
    role: "Creative Strategist",
    company: "Atelier Nouvelle",
    recipient: "Camille Moreau",
    date: "28 December 2026",
    city: "Paris, France",
    email: "sophie.laurent@example.com",
    greeting: "Dear Camille,",
    paragraphs: [
      "The most compelling campaigns begin with an observation others have overlooked. This idea shapes my approach to creative strategy.",
      "I connect brand research, audience insights and storytelling to develop distinctive campaigns.",
      "I would love to bring my perspective and creative curiosity to Atelier Nouvelle.",
    ],
    closing: "With best wishes,",
  },
  {
    id: "dubai-premium",
    name: "Dubai Premium",
    category: "Executive",
    layout: "premium",
    color: "#947640",
    person: "Ahmed Al Mansoori",
    role: "Commercial Director",
    company: "Emirates Business Partners",
    recipient: "Chief Executive Officer",
    date: "28 December 2026",
    city: "Dubai, UAE",
    email: "ahmed.mansoori@example.com",
    greeting: "Dear Chief Executive Officer,",
    paragraphs: [
      "I respectfully submit my application for the Commercial Director position.",
      "My career has involved developing strategic partnerships, negotiating commercial agreements and expanding regional business operations.",
      "I would appreciate the opportunity to support your organisation's commercial growth and long-term objectives.",
    ],
    closing: "Respectfully,",
  },
  {
    id: "toronto-professional",
    name: "Toronto Professional",
    category: "Professional",
    layout: "toronto",
    color: "#16786f",
    person: "Michael Thompson",
    role: "Senior Project Manager",
    company: "Maple Infrastructure",
    recipient: "Jennifer Adams",
    date: "December 28, 2026",
    city: "Toronto, Canada",
    email: "michael.thompson@example.com",
    greeting: "Dear Ms Adams,",
    paragraphs: [
      "I am excited to apply for the Senior Project Manager position at Maple Infrastructure.",
      "I bring experience in project scheduling, stakeholder coordination, cost monitoring and risk management.",
      "I admire your commitment to reliable infrastructure and would welcome the opportunity to support upcoming projects.",
    ],
    closing: "Best regards,",
  },
  {
    id: "berlin-modern",
    name: "Berlin Modern",
    category: "Modern",
    layout: "berlin",
    color: "#252b31",
    person: "Lukas Weber",
    role: "Mechanical Engineer",
    company: "TechWerk Industries",
    recipient: "Engineering Department",
    date: "28 December 2026",
    city: "Berlin, Germany",
    email: "lukas.weber@example.com",
    greeting: "Dear Engineering Team,",
    paragraphs: [
      "Reliable engineering begins with careful analysis. I am applying for the Mechanical Engineer position at TechWerk Industries.",
      "My experience includes mechanical design, technical documentation and manufacturing process improvements.",
      "I look forward to contributing my practical engineering skills to your technical projects.",
    ],
    closing: "Kind regards,",
  },
  {
    id: "new-york-executive",
    name: "New York Executive",
    category: "Executive",
    layout: "newyork",
    color: "#1f2937",
    person: "William Carter",
    role: "Vice President of Sales",
    company: "Atlantic Enterprises",
    recipient: "Executive Search Committee",
    date: "December 28, 2026",
    city: "New York, United States",
    email: "william.carter@example.com",
    greeting: "Dear Selection Committee,",
    paragraphs: [
      "Sustainable revenue growth requires clear direction, trusted relationships and disciplined execution.",
      "Throughout my career, I have developed enterprise sales strategies and led high-performing commercial teams.",
      "I am interested in bringing this leadership experience to Atlantic Enterprises.",
    ],
    closing: "Sincerely,",
  },
  {
    id: "zurich-clean",
    name: "Zurich Clean",
    category: "Modern",
    layout: "zurich",
    color: "#293340",
    person: "Noah Fischer",
    role: "Data Scientist",
    company: "Swiss Insight Labs",
    recipient: "Analytics Recruitment",
    date: "28 December 2026",
    city: "Zurich, Switzerland",
    email: "noah.fischer@example.com",
    greeting: "Dear Analytics Team,",
    paragraphs: [
      "I am interested in the Data Scientist role at Swiss Insight Labs, where rigorous analysis meets practical business decision-making.",
      "My experience includes statistical modelling, Python development and communicating analytical results to stakeholders.",
      "I would welcome the opportunity to help your team transform complex data into reliable insights.",
    ],
    closing: "Best regards,",
  },
  {
    id: "creative-edge",
    name: "Creative Edge",
    category: "Creative",
    layout: "creative",
    color: "#7652ac",
    person: "Isabella Rivera",
    role: "Art Director",
    company: "Pixel & Form",
    recipient: "Studio Leadership",
    date: "28 December 2026",
    city: "Barcelona, Spain",
    email: "isabella.rivera@example.com",
    greeting: "Hello Creative Team,",
    paragraphs: [
      "Strong ideas deserve memorable visual expression. I would love to bring that belief to Pixel & Form as Art Director.",
      "I have developed visual campaigns, guided designers and collaborated with creative teams to shape distinctive brand experiences.",
      "Your studio's experimental spirit makes this opportunity particularly exciting.",
    ],
    closing: "With enthusiasm,",
  },
  {
    id: "legal-signature",
    name: "Legal Signature",
    category: "Professional",
    layout: "legal",
    color: "#303030",
    person: "Elizabeth Clarke",
    role: "Corporate Legal Associate",
    company: "Harrison & Cole LLP",
    recipient: "Recruitment Partner",
    date: "28 December 2026",
    city: "London, United Kingdom",
    email: "elizabeth.clarke@example.com",
    greeting: "Dear Recruitment Partner,",
    paragraphs: [
      "I wish to submit my application for the Corporate Legal Associate position at Harrison & Cole LLP.",
      "My experience includes contract review, legal research, commercial documentation and client correspondence.",
      "I am committed to professional integrity, careful analysis and delivering accurate legal work.",
    ],
    closing: "Yours faithfully,",
  },
  {
    id: "technology-forward",
    name: "Technology Forward",
    category: "Modern",
    layout: "technology",
    color: "#117e91",
    person: "Ethan Brooks",
    role: "Software Architect",
    company: "CloudNova Technologies",
    recipient: "Engineering Leadership",
    date: "December 28, 2026",
    city: "Austin, United States",
    email: "ethan.brooks@example.com",
    greeting: "Hello Engineering Team,",
    paragraphs: [
      "I am interested in helping CloudNova Technologies build dependable and scalable software systems.",
      "My background includes API architecture, distributed systems and guiding engineering teams through technical decisions.",
      "I value maintainable code, reliable infrastructure and thoughtful collaboration.",
    ],
    closing: "Best regards,",
  },
  {
    id: "luxury-ivory",
    name: "Luxury Ivory",
    category: "Executive",
    layout: "luxury",
    color: "#997c4e",
    person: "Victoria Montgomery",
    role: "Senior Management Consultant",
    company: "Montfort Advisory",
    recipient: "Senior Recruitment Partner",
    date: "28 December 2026",
    city: "Geneva, Switzerland",
    email: "victoria.montgomery@example.com",
    greeting: "Dear Recruitment Partner,",
    paragraphs: [
      "I am delighted to express my interest in the Senior Management Consultant position at Montfort Advisory.",
      "My consulting experience includes organisational transformation, strategic planning and advising executive leadership teams.",
      "I would welcome the opportunity to contribute a thoughtful analytical approach and a commitment to exceptional client service.",
    ],
    closing: "Yours sincerely,",
  },
];

/* =========================================================
   SHARED LETTER CONTENT

   The surrounding layouts remain distinct.
========================================================= */

/* =========================================================
   QORLIQ CV — COVER LETTER BODY

   IMPROVEMENTS:
   - Reduced paragraph spacing
   - Professional line spacing
   - Compact greeting and closing
   - All 15 templates supported
   - Original content unchanged
========================================================= */

function LetterBody({ template, compact = false }) {
  const c = template;

  return (
    <div
      data-letter-spacing={c.lineSpacing}
      className={
        compact
          ? "space-y-[1.5cqw]"
          : "space-y-[2cqw]"
      }
      style={{
        fontSize: "2.55cqw",
        lineHeight: c.lineSpacing ?? lineSpacing.default,
        color: "#334155",
      }}
    >
      {/* GREETING */}

      <p className="font-medium text-[#1e293b]">
        {c.greeting}
      </p>

      {/* LETTER PARAGRAPHS */}

      {c.formattedBody ? <div className="cl-rendered-body">{c.formattedBody}</div> : c.paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className="m-0"
        >
          {paragraph}
        </p>
      ))}

      {/* CLOSING AND SIGNATURE */}

      {(!c.live || c.closing) && <div className="pt-[1cqw]">
        <p className="m-0">
          {c.closing}
        </p>

        <p
          className="mt-[0.5cqw] font-semibold"
          style={{
            color: c.color,
          }}
        >
          {c.live ? c.signature : c.person}
        </p>
      </div>}
    </div>
  );
}

function Recipient({ template }) {
  return (
    <div
      style={{
        fontSize: "2.3cqw",
        lineHeight: 1.5,
        color: "#475569",
      }}
    >
      <p
        className="font-semibold"
        style={{ color: template.color }}
      >
        {template.recipient}
      </p>

      <p>{template.company}</p>
    </div>
  );
}

function DateLine({ template }) {
  return (
    <p
      style={{
        fontSize: "2.15cqw",
        color: "#64748b",
      }}
    >
      {template.date}
    </p>
  );
}

/* =========================================================
   15 DISTINCT LETTER HEADERS
========================================================= */

function LetterHeader({ template }) {
  const c = template;

  switch (c.layout) {
    case "classic":
      return (
        <header
          className="mb-[8cqw] text-center"
          style={{ fontFamily: c.fontFamily || "Georgia, serif" }}
        >
          <h3
            className="font-bold"
            style={{
              color: c.color,
              fontSize: "6.5cqw",
            }}
          >
            {c.person}
          </h3>

          <p className="mt-[1cqw] text-[2.2cqw] uppercase tracking-[0.15em] text-slate-500">
            {c.role}
          </p>

          <div className="my-[3cqw] border-t border-slate-500" />

          <p className="text-[2cqw] text-slate-500">
            {c.live ? c.contact : <>{c.city} · {c.email}</>}
          </p>
        </header>
      );

    case "oxford":
      return (
        <header className="mb-[8cqw] flex gap-[3cqw]">
          <div
            className="w-[1cqw] shrink-0"
            style={{ background: c.color }}
          />

          <div>
            <p className="text-[2cqw] uppercase tracking-widest text-slate-400">
              Professional Application
            </p>

            <h3 className="mt-[2cqw] text-[6.4cqw] font-bold text-slate-800">
              {c.person}
            </h3>

            <p className="mt-[1cqw] text-[2.8cqw] text-slate-600">
              {c.role}
            </p>

            <p className="mt-[3cqw] text-[2cqw] text-slate-500">
              {c.live ? c.contact : c.email}
            </p>
          </div>
        </header>
      );

    case "executive":
      return (
        <header className="-mx-[9cqw] -mt-[9cqw] mb-[8cqw] bg-[#07183f] px-[9cqw] py-[9cqw] text-white">
          <p className="text-[2cqw] uppercase tracking-widest text-[#16d4cf]">
            Executive Leadership
          </p>

          <h3 className="mt-[3cqw] text-[6.5cqw] font-bold">
            {c.person}
          </h3>

          <p className="mt-[2cqw] text-[2.8cqw] text-slate-200">
            {c.role}
          </p>

          <p className="mt-[4cqw] text-[2cqw] text-slate-300">
            {c.live ? c.contact : <>{c.city} · {c.email}</>}
          </p>
        </header>
      );

    case "stockholm":
      return (
        <header className="mb-[12cqw]">
          <p className="text-[2cqw] uppercase tracking-widest text-slate-400">
            Personal Application
          </p>

          <h3 className="mt-[7cqw] text-[7cqw] font-light tracking-tight text-slate-700">
            {c.person}
          </h3>

          <div className="my-[3cqw] border-t border-slate-400" />

          <p className="text-[2.2cqw] uppercase tracking-widest text-slate-500">
            {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
          </p>
        </header>
      );

    case "corporate":
      return (
        <header className="-mx-[9cqw] -mt-[9cqw] mb-[8cqw] border-t-[2cqw] border-blue-700 bg-blue-50 px-[9cqw] py-[7cqw]">
          <h3 className="text-[6.4cqw] font-bold text-blue-950">
            {c.person}
          </h3>

          <p className="mt-[2cqw] text-[2.7cqw] font-semibold text-blue-700">
            {c.role}
          </p>

          <p className="mt-[3cqw] text-[2cqw] text-slate-500">
            {c.live ? c.contact : <>{c.city} · {c.email}</>}
          </p>
        </header>
      );

    case "editorial":
      return (
        <header
          className="mb-[9cqw]"
          style={{ fontFamily: c.fontFamily || "Georgia, serif" }}
        >
          <p className="text-[2cqw] uppercase tracking-[0.3em] text-stone-400">
            An Introduction
          </p>

          <h3 className="mt-[5cqw] text-[8cqw] leading-none tracking-tight text-stone-800">
            {c.person}
          </h3>

          <div className="mt-[4cqw] border-b-2 border-stone-800" />

          <p className="mt-[2cqw] text-[2.5cqw] italic text-stone-600">
            {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
          </p>
        </header>
      );

    case "premium":
      return (
        <header
          className="mb-[9cqw] border-y border-[#947640] py-[5cqw] text-center"
          style={{ fontFamily: c.fontFamily || "Georgia, serif" }}
        >
          <p className="text-[2cqw] uppercase tracking-[0.25em] text-[#947640]">
            Executive Correspondence
          </p>

          <h3 className="mt-[3cqw] text-[6.4cqw] text-stone-800">
            {c.person}
          </h3>

          <p className="mt-[2cqw] text-[2.4cqw] text-[#947640]">
            {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
          </p>
        </header>
      );

    case "toronto":
      return (
        <header className="mb-[8cqw]">
          <div className="-mx-[9cqw] -mt-[9cqw] mb-[6cqw] h-[2cqw] bg-teal-700" />

          <h3 className="text-[6.4cqw] font-bold text-slate-900">
            {c.person}
          </h3>

          <p className="mt-[1cqw] text-[2.7cqw] text-teal-700">
            {c.role}
          </p>

          <p className="mt-[3cqw] rounded bg-teal-50 p-[2cqw] text-[2cqw] text-teal-800">
            {c.live ? c.contact : <>{c.email} · {c.city}</>}
          </p>
        </header>
      );

    case "berlin":
      return (
        <header className="mb-[8cqw] flex items-stretch gap-[5cqw]">
          <div className="flex w-[18cqw] shrink-0 items-center justify-center bg-[#252b31] text-[7cqw] font-bold text-white">
            LW
          </div>

          <div className="py-[3cqw]">
            <p className="text-[2cqw] uppercase tracking-widest text-slate-400">
              Engineering
            </p>

            <h3 className="mt-[2cqw] text-[5.7cqw] font-bold text-slate-900">
              {c.person}
            </h3>

            <p className="mt-[1cqw] text-[2.5cqw] text-slate-500">
              {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
            </p>
          </div>
        </header>
      );

    case "newyork":
      return (
        <header className="mb-[9cqw]">
          <p className="text-[2cqw] uppercase tracking-[0.3em] text-slate-400">
            Executive Application
          </p>

          <h3 className="mt-[5cqw] text-[8cqw] font-black leading-none tracking-tight text-slate-900">
            {c.person}
          </h3>

          <div className="mt-[4cqw] h-[1cqw] w-[19cqw] bg-slate-900" />

          <p className="mt-[3cqw] text-[2.8cqw] font-semibold text-slate-600">
            {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
          </p>
        </header>
      );

    case "zurich":
      return (
        <header className="mb-[9cqw] grid grid-cols-2 gap-[5cqw] border-b border-slate-700 pb-[5cqw]">
          <h3 className="text-[6.5cqw] font-bold leading-tight tracking-tight text-slate-800">
            {c.person}
          </h3>

          <div className="text-[2cqw] leading-relaxed text-slate-500">
            <p className="font-semibold text-slate-700">
              {c.role}
            </p>

            <p className="mt-[1cqw]">{c.city}{c.live && c.phone && <span className="block">{c.phone}</span>}</p>

            <p className="mt-[1cqw] break-all">{c.email}</p>
          </div>
        </header>
      );

    case "creative":
      return (
        <header className="-mx-[9cqw] -mt-[9cqw] mb-[8cqw] bg-violet-50 px-[9cqw] py-[8cqw]">
          <div className="mb-[4cqw] h-[1.3cqw] w-[14cqw] rounded-full bg-violet-600" />

          <p className="text-[2cqw] uppercase tracking-widest text-violet-600">
            Creative Application
          </p>

          <h3 className="mt-[3cqw] text-[6.5cqw] font-bold text-violet-950">
            {c.person}
          </h3>

          <p className="mt-[2cqw] text-[2.7cqw] text-violet-700">
            {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
          </p>
        </header>
      );

    case "legal":
      return (
        <header
          className="mb-[9cqw] border-y-2 border-slate-800 py-[5cqw] text-center"
          style={{ fontFamily: c.fontFamily || "Georgia, serif" }}
        >
          <h3 className="text-[6cqw] text-slate-900">
            {c.person}
          </h3>

          <p className="mt-[2cqw] text-[2cqw] uppercase tracking-[0.18em] text-slate-500">
            {c.role}
          </p>

          <p className="mt-[2cqw] text-[2cqw] text-slate-500">
            {c.live ? c.contact : c.email}
          </p>
        </header>
      );

    case "technology":
      return (
        <header className="mb-[9cqw]">
          <div className="-mx-[9cqw] -mt-[9cqw] mb-[7cqw] h-[1.8cqw] bg-cyan-700" />

          <div className="flex items-center gap-[4cqw]">
            <div className="flex h-[14cqw] w-[14cqw] shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-[5cqw] font-bold text-cyan-800">
              EB
            </div>

            <div>
              <h3 className="text-[5.7cqw] font-bold text-slate-900">
                {c.person}
              </h3>

              <p className="mt-[1cqw] text-[2.6cqw] text-cyan-800">
                {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
              </p>
            </div>
          </div>

          <div className="mt-[5cqw] border-t border-cyan-700" />
        </header>
      );

    case "luxury":
      return (
        <header
          className="mb-[9cqw] text-center"
          style={{ fontFamily: c.fontFamily || "Georgia, serif" }}
        >
          <p className="text-[2cqw] uppercase tracking-[0.2em] text-[#997c4e]">
            Professional Correspondence
          </p>

          <h3 className="mt-[5cqw] text-[6.5cqw] text-stone-800">
            {c.person}
          </h3>

          <p className="mt-[2cqw] text-[2.5cqw] text-[#997c4e]">
            {c.role}
            {c.live && c.contact && <span className="block mt-[1.4cqw] text-[2.25cqw] font-normal normal-case tracking-normal">{c.contact}</span>}
          </p>

          <div className="mx-auto mt-[5cqw] w-2/3 border-b border-[#997c4e]" />
        </header>
      );

    default:
      return null;
  }
}

/* =========================================================
   A4 DOCUMENT RENDERER
========================================================= */

// Only the create page supplies data. Gallery thumbnails retain the original examples.
export function bindLetter(template, data) {
  const person = [data.firstName, data.lastName].filter(Boolean).join(" ").trim();
  const manager = (data.hiringManager || "").trim();
  const body = data.body || "";
  const hasGreeting = /^\s*(dear\b|hello\b|hi\b|to whom it may concern)/i.test(body);
  const hasClosing = /(?:^|\n)\s*(?:(?:best|kind|warm) regards|sincerely|yours (?:faithfully|sincerely)|respectfully|best wishes)[,.!]?\s*(?:\n[^\n]*)?\s*$/i.test(body);
  return {
    ...template,
    live:true,
    person:person || "Your name",
    signature:person,
    role:data.jobTitle || "",
    city:data.address || "",
    email:data.email || "",
    phone:data.phone || "",
    contact:[data.address,data.phone,data.email].filter(Boolean).join(" · "),
    company:data.companyName || "",
    recipient:manager,
    date:data.date || "",
    greeting:hasGreeting || (!body && !manager) ? "" : "Dear " + (manager || "Hiring Manager") + ",",
    paragraphs:body.split(/\n+/).filter(Boolean),
    formattedBody:data.formattedBody,
    fontFamily: letterFonts[data.fontFamily],
    lineSpacing: data.lineSpacing,
    closing:body && !hasClosing ? template.closing : "",
  };
}

export function CoverLetterDocument({ template: original, data }) {
  const template = original && data ? bindLetter(original, data) : original;
  if (!template) return null;

  const isSerif = [
    "classic",
    "editorial",
    "premium",
    "legal",
    "luxury",
  ].includes(template.layout);

  return (
    <div
      className="cover-letter-document relative aspect-[210/297] w-full overflow-hidden bg-white"
      style={{
        containerType: "inline-size",
        fontFamily: template.fontFamily || (isSerif
          ? "Georgia, serif"
          : "Arial, sans-serif"),
      }}
    >
      <div
        className={`h-full px-[9cqw] py-[9cqw] ${
          template.layout === "luxury"
            ? "border-[1.5cqw] border-[#d7c7a5] bg-[#fdfbf7]"
            : ""
        }`}
      >
        <LetterHeader template={template} />

        <div className="mb-[6cqw] flex items-start justify-between gap-[4cqw]">
          <Recipient template={template} />

          <DateLine template={template} />
        </div>

        <LetterBody template={template} />
      </div>
    </div>
  );
}