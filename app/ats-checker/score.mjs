const stop = new Set(
  "about across after also and any are based been both can candidate candidates company could day each experience excellent for from full have has including into job join looking more must new our part position preferred provide required requirements responsibilities role should skills strong successful team that the their this time to using will with work working would you your years ability able all within ideal knowledge such who other good ensure apply employer equal opportunity minimum need well able through seeking high plus related".split(
    " ",
  ),
);
function terms(text) {
  return (
    text
      .toLowerCase()
      .match(/[a-z0-9]+(?:[.][a-z0-9]+)*(?:\+\+|#)?/g)
      ?.filter(
        (t) =>
          !stop.has(t) &&
          /[a-z]/.test(t) &&
          (t.length > 2 || /^(ai|ml|hr|bi|uk|ux|ui|qa|js|c#|go)$/.test(t)),
      ) || []
  );
}
export function matchTerms(text, job) {
  const known = new Set(terms(text)),
    freq = new Map();
  for (const t of terms(job)) freq.set(t, (freq.get(t) || 0) + 1);
  const list = [...freq.keys()]
    .sort((a, b) => freq.get(b) - freq.get(a))
    .slice(0, 20);
  return {
    found: list.filter((t) => known.has(t)),
    missing: list.filter((t) => !known.has(t)),
  };
}
export function score(input) {
  const text = input
    .normalize("NFKC")
    .replace(/\r/g, "")
    .replace(/[^\S\n]+/g, " ")
    .trim();
  const words = text.split(/\s+/).length;
  if (words < 35 || new Set(terms(text)).size < 12)
    throw Error(
      "Too little readable English text. Try a text-based PDF, a DOCX or paste the CV.",
    );
  const lines = text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const heading = (pattern) =>
    lines.findIndex((l) =>
      new RegExp("^(?:" + pattern + ")\\s*[:|–—-]?$", "i").test(l),
    );
  const work = heading(
    "(?:(?:professional|work|relevant|employment|career|industry|internship|project|volunteer) )?(?:experience|history|projects?|internships?|employment)|academic projects|work placements",
  );
  const education = heading(
    "education(?: and training)?|academic (?:background|qualifications)|qualifications|certifications?|training",
  );
  const skills = heading(
    "(?:(?:technical|core|key|professional|relevant|key technical) )?(?:skills|competencies|expertise)|technologies|areas of expertise",
  );
  const summary = heading(
    "(?:(?:professional|career|personal|executive) )?(?:summary|profile|objective|statement)|about me",
  );
  const headings = [work, education, skills, summary];
  const filled = (i) =>
    i >= 0 && !headings.includes(i + 1) && /[a-z]{2}/i.test(lines[i + 1] || "");
  const dates = text.match(/\b(?:19|20)\d\d\b/g) || [];
  const email = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text);
  const phone = lines.some((l) =>
    l
      .replace(/\b(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|present)\b/gi, "")
      .match(/(?:^|[^\d])\+?\d[\d ().-]{6,}\d/g)
      ?.some((s) => {
        const n = s.replace(/\D/g, "").length;
        return n >= 8 && n <= 15;
      }),
  );
  if (
    !email &&
    !phone &&
    [work, skills, education, summary].every((v) => v < 0)
  )
    throw Error(
      "No CV sections or contact details recognised. Check the English text and try again.",
    );
  const start = work < 0 ? 0 : work + 1;
  const body = lines.slice(
    start,
    Math.min(
      lines.length,
      ...[skills, education, summary].filter((i) => i >= start),
    ),
  );
  const actions = body.filter(
    (l) =>
      /^[•*\-–▪●◦\s]*(?:achieved|administered|analysed|analyzed|automated|built|coordinated|created|cut|decreased|delivered|designed|developed|drove|established|executed|generated|grew|handled|implemented|improved|increased|introduced|launched|led|maintained|managed|monitored|negotiated|operated|optimised|optimized|organised|organized|oversaw|prepared|processed|produced|provided|raised|reduced|resolved|saved|served|streamlined|supervised|supported|trained|wrote)\b/i.test(
        l,
      ) && l.split(" ").length >= 5,
  );
  const metrics = actions.filter((l) =>
    /(?:\d[\d,.]*\s*(?:%|percent|clients?|people|staff|employees?|users?|customers?|hours?|days?|orders?|projects?|students?|sites?|teams?|units?|tickets?|reports?|sar|gbp|usd)\b|\d\s*%|[$£€]\s*\d|\b(?:SAR|USD|GBP)\s*\d)/i.test(
      l,
    ),
  );
  const checks = [];
  function add(group, label, max, pass, tip) {
    checks.push({ group, label, max, points: pass ? max : 0, tip });
  }
  add(
    "Contact",
    "Email address",
    8,
    email,
    "Include a readable email address in the main text.",
  );
  add(
    "Contact",
    "Phone number",
    7,
    phone,
    "Add a phone number with your country code.",
  );
  add(
    "Sections",
    "Experience or projects",
    12,
    filled(work),
    "Use a separate “Work Experience” or “Projects” heading followed by role details.",
  );
  add(
    "Sections",
    "Education or training",
    8,
    filled(education),
    "Label your education, qualifications or training on a separate line and include the details below.",
  );
  add(
    "Sections",
    "Skills",
    10,
    filled(skills),
    "Add a Skills heading above your relevant tools and abilities.",
  );
  add(
    "Sections",
    "Profile",
    5,
    filled(summary),
    "Use a Professional Summary heading and state your specialism.",
  );
  add(
    "Evidence",
    "Timeline",
    10,
    dates.length >= 2 || (dates.length && /\b(present|current)\b/i.test(text)),
    "Add start and end years to roles or projects.",
  );
  add(
    "Evidence",
    "Action-led descriptions",
    10,
    actions.length >= 2,
    "Start two separate lines with specific actions, such as “Managed weekly orders for three stores”.",
  );
  add(
    "Evidence",
    "Measurable result",
    10,
    metrics.length >= 1,
    "Add a true figure to an action line, such as hours saved or clients supported.",
  );
  add(
    "Evidence",
    "Second measurable result",
    5,
    metrics.length >= 2,
    "Quantify another contribution where you have evidence.",
  );
  add(
    "Readability",
    "Content length",
    7,
    words >= 150 && words <= 1100,
    words < 150
      ? "Expand your most relevant responsibilities and results."
      : "Shorten older roles and remove repeated details.",
  );
  add(
    "Readability",
    "Text structure",
    8,
    lines.length >= 8 &&
      !/�{2,}/.test(text) &&
      !lines.some((l) => l.length > 900),
    "Use shorter paragraphs and check the extracted text for broken characters.",
  );
  return { checks, words, total: checks.reduce((sum, c) => sum + c.points, 0) };
}
