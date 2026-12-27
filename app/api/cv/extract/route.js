import { NextResponse } from "next/server";

import JSZip from "jszip";
import sax from "sax";
import { createRequire } from "module";
import { writeFile, unlink } from "fs/promises";
import os from "os";
import path from "path";
import { recognize } from "tesseract.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loadPackage = createRequire(import.meta.url);
const PDFParser = loadPackage("pdf2json");
const WordExtractor = loadPackage("word-extractor");

const MAX_FILE_SIZE = 15 * 1024 * 1024;

/* =========================================================
   TEXT CLEANING
========================================================= */

function esc(text = "") {
  return String(text).replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

function cleanSpaces(text = "") {
  return String(text)
    .replace(/\u0000/g, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\r/g, "")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n[ ]+/g, "\n")
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanSingleLine(text = "") {
  return cleanSpaces(text)
    .replace(/\n+/g, " ")
    .trim();
}

function stripBullet(value = "") {
  return cleanSingleLine(value).replace(
    /^[-•▪◦●○■□✓✔➤➢→]+\s*/,
    ""
  );
}

function safeDecodePdfText(value) {
  const input = String(value ?? "");

  if (!input) return "";

  try {
    return decodeURIComponent(input);
  } catch {
    try {
      return input.replace(
        /(?:%[0-9a-fA-F]{2})+/g,
        (encodedPart) => {
          const hexValues =
            encodedPart.match(
              /[0-9a-fA-F]{2}/g
            ) || [];

          const bytes =
            Uint8Array.from(
              hexValues.map((hex) =>
                Number.parseInt(
                  hex,
                  16
                )
              )
            );

          return new TextDecoder(
            "utf-8",
            {
              fatal: false,
            }
          ).decode(bytes);
        }
      );
    } catch {
      return input;
    }
  }
}

function normalizeHeading(
  value = ""
) {
  return cleanSingleLine(value)
    .toLowerCase()
    .replace(/[:\-–—|]+$/g, "")
    .replace(
      /[^a-z0-9& ]/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueList(
  values = [],
  limit = 30
) {
  const seen = new Set();
  const result = [];

  for (const value of values) {
    const item =
      stripBullet(value);

    const key =
      item.toLowerCase();

    if (
      !item ||
      item.length < 2 ||
      seen.has(key)
    ) {
      continue;
    }

    seen.add(key);
    result.push(item);

    if (
      result.length >= limit
    ) {
      break;
    }
  }

  return result;
}

function splitDelimitedRespectingBrackets(
  text = "",
  limit = 50
) {
  const input =
    cleanSpaces(text);

  const result = [];

  let current = "";
  let roundDepth = 0;
  let squareDepth = 0;
  let curlyDepth = 0;

  const pushCurrent = () => {
    const value =
      stripBullet(current);

    if (value) {
      result.push(value);
    }

    current = "";
  };

  for (
    let index = 0;
    index < input.length;
    index += 1
  ) {
    const char =
      input[index];

    if (char === "(") {
      roundDepth += 1;
    }

    if (
      char === ")" &&
      roundDepth > 0
    ) {
      roundDepth -= 1;
    }

    if (char === "[") {
      squareDepth += 1;
    }

    if (
      char === "]" &&
      squareDepth > 0
    ) {
      squareDepth -= 1;
    }

    if (char === "{") {
      curlyDepth += 1;
    }

    if (
      char === "}" &&
      curlyDepth > 0
    ) {
      curlyDepth -= 1;
    }

    const outsideBrackets =
      roundDepth === 0 &&
      squareDepth === 0 &&
      curlyDepth === 0;

    const isDelimiter =
      outsideBrackets &&
      [
        "\n",
        ",",
        ";",
        "|",
        "•",
        "▪",
        "◦",
        "●",
        "■",
      ].includes(char);

    if (isDelimiter) {
      pushCurrent();

      if (
        result.length >= limit
      ) {
        break;
      }

      continue;
    }

    current += char;
  }

  if (
    result.length < limit
  ) {
    pushCurrent();
  }

  return uniqueList(
    result,
    limit
  );
}

function splitList(
  text = "",
  limit = 30
) {
  return splitDelimitedRespectingBrackets(
    text,
    limit
  );
}

/* =========================================================
   SECTION HEADINGS
========================================================= */

const SECTION_ALIASES = {
  personal: [
    "personal details",
    "personal information",
    "personal particulars", "contact details", "contact information", "contact info",
    "personal data",
    "bio data",
    "biodata",
  ],

  summary: [
    "professional summary",
    "personal profile",
    "career profile",
    "executive profile",
    "profile summary",
    "profile",
    "summary",
    "objective",
    "career objective",
    "professional objective",
    "about me",
  ],

  experience: [
    "work experience",
    "employment history", "employment", "work experiences", "professional background", "professional experiences",
    "professional experience",
    "career history",
    "work history",
    "employment experience",
    "experience",
  ],

  education: [
    "education",
    "academic history", "education history", "educational qualifications", "academic details",
    "academic background",
    "educational background",
    "education and qualifications",
    "academic qualifications",
    "qualifications",
  ],

  skills: [
    "skills",
    "key skills",
    "core skills",
    "technical skills",
    "professional skills",
    "computer skills",
    "it skills",
    "soft skills",
    "competencies",
    "core competencies",
    "areas of expertise",
    "expertise",
  ],

  languages: [
    "languages",
    "language",
    "language skills", "languages spoken",
  ],

  certifications: [
    "certifications",
    "certificates", "courses", "licenses & certifications", "training & certifications",
    "courses and certifications",
    "professional certifications",
    "training and certifications",
    "licenses and certifications",
    "training",
  ],

  projects: [
    "projects",
    "professional projects",
    "key projects", "academic projects", "personal projects",
  ],

  achievements: [
    "achievements",
    "career achievements",
    "key achievements",
    "accomplishments",
    "key accomplishments",
    "awards",
    "honours",
    "honors",
    "awards and achievements",
    "awards and honors",
  ],

  strengths: [
    "strengths",
    "key strengths",
    "professional strengths",
    "personal strengths",
    "qualities",
    "personal qualities",
  ],

  hobbies: [
    "hobbies",
    "interests",
    "hobbies and interests",
    "interests and activities",
    "activities and interests",
    "personal interests",
    "areas of interest",
    "leisure interests",
    "extracurricular activities",
  ],

  references: [
    "references",
    "reference",
    "professional references",
    "referees",
  ],
};

const HEADING_ENTRIES =
  Object.entries(
    SECTION_ALIASES
  )
    .flatMap(
      ([section, aliases]) =>
        aliases.map((alias) => ({
          section,
          alias,
          normalized:
            normalizeHeading(alias),
        }))
    )
    .sort(
      (a, b) =>
        b.alias.length -
        a.alias.length
    );

const SAFE_INLINE_SINGLE_WORD_HEADINGS =
  new Set([
    "skills",
    "languages",
    "certifications",
    "projects",
    "achievements",
    "strengths",
    "hobbies",
    "interests",
    "references",
    "reference",
    "referees",
    "education",
    "qualifications",
    "training",
  ]);

function detectSectionHeading(
  line = ""
) {
  const original =
    cleanSingleLine(line);

  if (!original) {
    return null;
  }

  if (/^contact:?$/i.test(original)) return {section:"personal", remainingText:""};
  const normalizedLine =
    normalizeHeading(
      original
    );

  for (
    const entry
    of HEADING_ENTRIES
  ) {
    if (
      normalizedLine ===
      entry.normalized
    ) {
      return {
        section:
          entry.section,

        remainingText: "",
      };
    }

    const flexibleAlias =
      entry.alias
        .split(/\s+/)
        .map((word) =>
          esc(word)
        )
        .join("\\s+");

    const punctuatedMatch =
      original.match(
        new RegExp(
          `^\\s*${flexibleAlias}\\s*[:|\\-–—]\\s*(.+)$`,
          "i"
        )
      );

    if (punctuatedMatch) {
      return {
        section:
          entry.section,

        remainingText:
          cleanSingleLine(
            punctuatedMatch[1]
          ),
      };
    }

    const canBeInline =
      entry.alias.includes(" ") ||
      SAFE_INLINE_SINGLE_WORD_HEADINGS.has(
        entry.normalized
      );

    if (canBeInline) {
      const plainMatch =
        original.match(
          new RegExp(
            `^\\s*${flexibleAlias}\\s+(.+)$`,
            "i"
          )
        );

      if (plainMatch) {
        const remainder =
          cleanSingleLine(
            plainMatch[1]
          );

        if (
          remainder &&
          !/^(in|of|with|using|for|at|from|includes?|including)\b/i.test(
            remainder
          )
        ) {
          return {
            section:
              entry.section,

            remainingText:
              remainder,
          };
        }
      }
    }
  }

  return null;
}

function splitEmbeddedHeadingLine(
  line = ""
) {
  const original =
    cleanSingleLine(line);

  if (!original) {
    return [];
  }

  const positions = [];

  for (
    const entry
    of HEADING_ENTRIES
  ) {
    const flexibleAlias =
      entry.alias
        .split(/\s+/)
        .map((word) =>
          esc(word)
        )
        .join("\\s+");

    const regex =
      new RegExp(
        `(?:^|\\s[|•▪◦●■]\\s*|\\s)(${flexibleAlias})\\s*[:|\\-–—]\\s*`,
        "ig"
      );

    let match;

    while (
      (
        match =
          regex.exec(original)
      ) !== null
    ) {
      const aliasStart =
        match.index +
        match[0].lastIndexOf(
          match[1]
        );

      if (aliasStart > 0) {
        positions.push(
          aliasStart
        );
      }
    }
  }

  const sortedPositions = [
    ...new Set(
      positions
    ),
  ].sort(
    (a, b) => a - b
  );

  if (
    !sortedPositions.length
  ) {
    return [original];
  }

  const parts = [];
  let start = 0;

  for (
    const position
    of sortedPositions
  ) {
    const previousPart =
      cleanSingleLine(
        original.slice(
          start,
          position
        )
      );

    if (previousPart) {
      parts.push(
        previousPart
      );
    }

    start = position;
  }

  const lastPart =
    cleanSingleLine(
      original.slice(start)
    );

  if (lastPart) {
    parts.push(lastPart);
  }

  return parts;
}

function splitIntoSections(
  text = ""
) {
  const sections = {
    preamble: [],
    personal: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    languages: [],
    certifications: [],
    projects: [],
    achievements: [],
    strengths: [],
    hobbies: [],
    references: [],
  };

  let currentSection =
    "preamble";

  const lines =
    cleanSpaces(text)
      .split("\n")
      .map((line) =>
        cleanSingleLine(line)
      )
      .filter(Boolean)
      .flatMap((line) =>
        detectSectionHeading(line)
          ? [line]
          : splitEmbeddedHeadingLine(
              line
            )
      );

  for (const line of lines) {
    const heading =
      detectSectionHeading(
        line
      );

    if (heading) {
      currentSection =
        heading.section;

      if (
        heading.remainingText
      ) {
        sections[
          currentSection
        ].push(
          heading.remainingText
        );
      }

      continue;
    }

    sections[
      currentSection
    ].push(line);
  }

  return sections;
}

/* =========================================================
   PERSONAL DETAILS
========================================================= */

const PERSONAL_LABEL_GROUPS = {
  fullName: [
    "full name",
    "candidate name",
    "applicant name",
    "name",
  ],

  jobTitle: [
    "job title",
    "professional title",
    "designation",
    "position",
    "profession",
  ],

  fatherName: [
    "father's name",
    "fathers name",
    "father name",
    "s/o",
    "son of",
    "daughter of",
    "d/o",
  ],

  dateOfBirth: [
    "date of birth",
    "birth date",
    "dob",
    "d.o.b",
  ],

  cnic: [
    "cnic no",
    "cnic number",
    "cnic",
    "nic no",
    "nic number",
    "national identity card",
  ],

  gender: [
    "gender",
    "sex",
  ],

  nationality: [
    "nationality",
    "citizenship",
  ],

  religion: [
    "religion",
    "faith",
  ],

  maritalStatus: [
    "marital status",
    "civil status",
  ],

  location: [
    "current address",
    "permanent address",
    "residential address",
    "postal address",
    "address",
    "location",
    "city", "current location",
  ],

  phone: [
    "phone number",
    "mobile number", "cell", "whatsapp",
    "contact number",
    "telephone",
    "phone",
    "mobile",
    "contact",
    "tel",
  ],

  email: [
    "email address",
    "e-mail", "email id",
    "email",
  ],
};

PERSONAL_LABEL_GROUPS.links=["linkedin","github","portfolio","website"];
const ALL_PERSONAL_LABELS =
  Object.values(
    PERSONAL_LABEL_GROUPS
  ).flat();

function looksLikeKnownLabel(
  line = ""
) {
  const normalized =
    normalizeHeading(line);

  if (!normalized) {
    return false;
  }

  return ALL_PERSONAL_LABELS.some(
    (label) => {
      const normalizedLabel =
        normalizeHeading(
          label
        );

      return (
        normalized ===
          normalizedLabel ||
        normalized.startsWith(
          `${normalizedLabel} `
        )
      );
    }
  );
}

function findLabelMatch(
  line = "",
  label = ""
) {
  const flexibleLabel =
    label
      .split(/\s+/)
      .map((word) =>
        esc(word)
      )
      .join("\\s+");

  return line.match(
    new RegExp(
      `(?:^|[|•▪◦●■]\\s*|\\s+)${flexibleLabel}(?=$|[\\s:=|\\-–—])\\s*(?:[:=\\-–—]|\\bis\\b)?\\s*(.*)$`,
      "i"
    )
  );
}

function trimAtNextPersonalLabel(
  value = ""
) {
  const input =
    cleanSingleLine(value);

  let earliestIndex =
    input.length;

  for (
    const label
    of ALL_PERSONAL_LABELS
  ) {
    const flexibleLabel =
      label
        .split(/\s+/)
        .map((word) =>
          esc(word)
        )
        .join("\\s+");

    const match =
      input.match(
        new RegExp(
          `\\s+(?:${flexibleLabel})\\s*(?:[:=\\-–—]|\\bis\\b)`,
          "i"
        )
      );

    if (
      match &&
      match.index <
        earliestIndex
    ) {
      earliestIndex =
        match.index;
    }
  }

  return cleanSingleLine(
    input.slice(
      0,
      earliestIndex
    )
  );
}

function extractLabeledValue(
  text = "",
  labels = []
) {
  const lines =
    cleanSpaces(text)
      .split("\n")
      .map((line) =>
        cleanSingleLine(line)
      )
      .filter(Boolean);

  const sortedLabels = [
    ...labels,
  ].sort(
    (a, b) =>
      b.length - a.length
  );

  for (
    let lineIndex = 0;
    lineIndex < lines.length;
    lineIndex += 1
  ) {
    const line =
      lines[lineIndex];

    for (
      const label
      of sortedLabels
    ) {
      const match =
        findLabelMatch(
          line,
          label
        );

      if (!match) {
        continue;
      }

      const sameLineValue =
        trimAtNextPersonalLabel(
          match[1]
        );

      if (
        sameLineValue &&
        !looksLikeKnownLabel(
          sameLineValue
        )
      ) {
        return sameLineValue;
      }

      const nextLine =
        cleanSingleLine(
          lines[
            lineIndex + 1
          ] || ""
        );

      if (
        nextLine &&
        !looksLikeKnownLabel(
          nextLine
        ) &&
        !detectSectionHeading(
          nextLine
        )
      ) {
        return nextLine;
      }
    }
  }

  return "";
}

function digitsOnly(
  value = ""
) {
  return String(value)
    .replace(/\D/g, "");
}

function normalizeCnic(
  value = ""
) {
  const digits =
    digitsOnly(value);

  if (
    digits.length === 13
  ) {
    return (
      `${digits.slice(0, 5)}-` +
      `${digits.slice(5, 12)}-` +
      digits.slice(12)
    );
  }

  return cleanSingleLine(
    value
  );
}

function extractCnic(
  text = ""
) {
  const labeledValue =
    extractLabeledValue(
      text,
      PERSONAL_LABEL_GROUPS.cnic
    );

  const source =
    labeledValue || text;

  const match =
    String(source).match(
      /\b\d{5}[\s-]?\d{7}[\s-]?\d\b/
    );

  return match
    ? normalizeCnic(
        match[0]
      )
    : "";
}

function extractDateOfBirth(
  text = ""
) {
  const labeledValue =
    extractLabeledValue(
      text,
      PERSONAL_LABEL_GROUPS.dateOfBirth
    );

  if (!labeledValue) {
    return "";
  }

  const match =
    labeledValue.match(
      /\b(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-](?:19|20)?\d{2}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+(?:19|20)\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+(?:19|20)\d{2})\b/i
    );

  return cleanSingleLine(
    match?.[0] ||
      labeledValue
  );
}

function extractEnumValue(
  text = "",
  labels = [],
  allowedValues = []
) {
  const labeledValue =
    extractLabeledValue(
      text,
      labels
    );

  if (!labeledValue) {
    return "";
  }

  const found =
    allowedValues.find(
      (value) =>
        new RegExp(
          `\\b${esc(value)}\\b`,
          "i"
        ).test(
          labeledValue
        )
    );

  return (
    found ||
    cleanSingleLine(
      labeledValue
    )
  );
}

function extractPersonalDetails(
  text = "",
  personalSection = ""
) {
  const source =
    cleanSpaces(
      [
        personalSection,
        text,
      ]
        .filter(Boolean)
        .join("\n")
    );

  return {
    fatherName:
      extractLabeledValue(
        source,
        PERSONAL_LABEL_GROUPS.fatherName
      ),

    dateOfBirth:
      extractDateOfBirth(
        source
      ),

    cnic:
      extractCnic(source),

    gender:
      extractEnumValue(
        source,
        PERSONAL_LABEL_GROUPS.gender,
        [
          "Male",
          "Female",
          "Other",
        ]
      ),

    nationality:
      extractLabeledValue(
        source,
        PERSONAL_LABEL_GROUPS.nationality
      ),

    religion:
      extractLabeledValue(
        source,
        PERSONAL_LABEL_GROUPS.religion
      ),

    maritalStatus:
      extractEnumValue(
        source,
        PERSONAL_LABEL_GROUPS.maritalStatus,
        [
          "Single",
          "Married",
          "Divorced",
          "Widowed",
          "Separated",
        ]
      ),
  };
}

function isCnicLike(
  value = "",
  cnic = ""
) {
  const digits =
    digitsOnly(value);

  const cnicDigits =
    digitsOnly(cnic);

  return (
    digits.length === 13 ||
    Boolean(
      cnicDigits &&
      digits === cnicDigits
    ) ||
    /^\d{13}$/.test(
      digits
    )
  );
}

function extractPhone(
  text = "",
  cnic = ""
) {
  const labeledPhone =
    extractLabeledValue(
      text,
      PERSONAL_LABEL_GROUPS.phone
    );

  const sources = [
    labeledPhone,
    text,
  ].filter(Boolean);

  const candidates = [];

  sources.forEach(
    (
      source,
      sourceIndex
    ) => {
      const matches =
        String(source).match(
          /(?:\+?\d[\d ().-]{7,}\d)/g
        ) || [];

      matches.forEach(
        (value) => {
          const cleaned =
            cleanSingleLine(
              value
            );

          const digits =
            digitsOnly(
              cleaned
            );

          if (
            digits.length < 9 ||
            digits.length > 15
          ) {
            return;
          }

          if (
            isCnicLike(
              cleaned,
              cnic
            )
          ) {
            return;
          }

          let score = 0;

          if (
            sourceIndex === 0
          ) {
            score += 10;
          }

          if (
            cleaned.startsWith(
              "+"
            )
          ) {
            score += 4;
          }

          if (
            digits.length >= 10 &&
            digits.length <= 12
          ) {
            score += 3;
          }

          if (
            /^0?3\d{9}$/.test(
              digits
            )
          ) {
            score += 4;
          }

          if (
            /^92\d{10}$/.test(
              digits
            )
          ) {
            score += 4;
          }

          candidates.push({
            value: cleaned,
            score,
          });
        }
      );
    }
  );

  candidates.sort(
    (a, b) =>
      b.score - a.score
  );

  return (
    candidates[0]?.value ||
    ""
  );
}

function extractEmail(
  text = ""
) {
  const labeledEmail =
    extractLabeledValue(
      text,
      PERSONAL_LABEL_GROUPS.email
    );

  const source =
    labeledEmail || text;

  const match =
    String(source).match(
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
    );

  return match?.[0] || "";
}
function cleanLocationValue(
  value = ""
) {
  return cleanSingleLine(value)
    .replace(
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      ""
    )
    .replace(
      /(?:https?:\/\/|www\.)[^\s|,]+/gi,
      ""
    )
    .replace(
      /\b(?:phone|mobile|contact|telephone|tel)\s*[:=.-]?.*$/i,
      ""
    )
    .replace(
      /\b(?:cnic|nic|national identity card)\s*[:=.-]?.*$/i,
      ""
    )
    .replace(
      /^[\s,;|:\-–—]+|[\s,;|:\-–—]+$/g,
      ""
    )
    .trim();
}

function isValidLocation(
  value = ""
) {
  const location =
    cleanLocationValue(value);

  if (
    !location ||
    location.length < 2 ||
    location.length > 180
  ) {
    return false;
  }

  if (
    location.includes("@") ||
    /linkedin\.com/i.test(
      location
    ) ||
    /github\.com/i.test(
      location
    ) ||
    /(?:https?:\/\/|www\.)/i.test(
      location
    )
  ) {
    return false;
  }

  const digits =
    digitsOnly(location);

  if (
    digits.length >= 9 &&
    digits.length <= 15
  ) {
    return false;
  }

  if (
    isCnicLike(location)
  ) {
    return false;
  }

  if (
    detectSectionHeading(
      location
    )
  ) {
    return false;
  }

  return /[a-z]/i.test(
    location
  );
}



/* =========================================================
   DATES AND EXPERIENCE
========================================================= */

function looksLikeDateLine(
  line = ""
) {
  const value =
    cleanSingleLine(line);

  return (
    /\b(?:19|20)\d{2}\b/.test(
      value
    ) ||
    /\b(?:present|current|ongoing|now)\b/i.test(
      value
    ) ||
    /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b/i.test(
      value
    )
  );
}

const EDUCATION_KEYWORD_REGEX =
  new RegExp(
    [
      "matric(?:ulation)?",
      "secondary school certificate",
      "ssc",
      "o\\s*levels?",
      "intermediate",
      "higher secondary school certificate",
      "hssc",
      "a\\s*levels?",
      "f\\.?s\\.?c",
      "f\\.?a",
      "i\\.?c\\.?s",
      "i\\.?com",
      "diploma",
      "associate degree",
      "bachelor(?:'s)?",
      "master(?:'s)?",
      "doctorate",
      "ph\\.?d",
      "m\\.?phil",
      "mba",
      "bba",
      "bs(?:c)?",
      "ms(?:c)?",
      "b\\.?com",
      "m\\.?com",
      "btech",
      "mtech",
      "degree",
    ].join("|"),
    "i"
  );



function isSkillLevel(
  value = ""
) {
  const normalized =
    cleanSingleLine(value)
      .toLowerCase();

  return (
    /^(beginner|basic|elementary|intermediate|advanced|expert|proficient|professional|excellent|good|very good|native|fluent|working proficiency|limited working proficiency)$/i.test(
      normalized
    ) ||
    /^\d{1,3}%$/.test(
      normalized
    ) ||
    /^[1-5]\s*\/\s*5$/.test(
      normalized
    )
  );
}

const monthYear = String.raw`(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?[\s,-]+|(?:0?[1-9]|1[012])[/. -])?(?:19|20)\d{2}(?:[-/](?:0[1-9]|1[012])(?!\d))?`;
const rangePattern = new RegExp("\\b("+monthYear+")\\s*(?:[-–—]|to|until)\\s*("+monthYear+"|present|current|ongoing|now|to date|till date)\\b","i");
const singleDate = new RegExp("^("+monthYear+")$","i");
const fields = s => s.split(/\s*[|·]\s*|\s+[-–—]\s+/).map(v=>v.trim()).filter(Boolean);
const asLines = s => s.split("\n").map(v=>v.trim()).filter(Boolean);
const isDegree = s => /^(?:degree\s*:|d\.?a\.?e\.?|b\.?s\.?c?|m\.?s\.?c?|m\.?a|b\.?a|b\.?e|mba|bba|btech|mtech|ph\.?d|m\.?phil|b\.?com|m\.?com|f\.?s\.?c|i\.?c\.?s|hssc|ssc|matric(?:ulation)?|intermediate|diploma|associate|bachelor\S*|master\S*|doctorate|[ao][ -]levels?)\b/i.test(s);
const isBullet = s => /^(?:[-•▪◦●■✓]|\d+[.)]\s)/.test(s);
const labelFields = {
  "job title":"jobTitle", position:"jobTitle", designation:"jobTitle", role:"jobTitle",
  employer:"company", company:"company", organization:"company", location:"location", city:"location",
  degree:"degree", qualification:"degree", institution:"institution", school:"institution", university:"institution",
  college:"institution", institute:"institution", "start date":"startDate", "end date":"endDate",
  description:"description", responsibilities:"description", duration:"period", dates:"period", period:"period"
};
function fieldLine(line) {
  const match=line.match(/^([a-z ]+?)\s*[:=]\s*(.*)$/i);
  if (!match) return null;
  const key=labelFields[match[1].toLowerCase()];
  return key ? {key,value:match[2]} : null;
}

// Date anchors support titles on the same line, on the preceding line,
// and multi-line title / employer / date layouts.
function records(source, education=false) {
  const lines=asLines(source);
  const title=education?"degree":"jobTitle", org=education?"institution":"company";
  const out=[];
  let row, desc, dated, firstLine;
  function save() {
    if (!row) return;
    row.description=desc.join("\n");
    if(!education) {
      row.current=/^(?:present|current|ongoing|now|to date|till date)$/i.test(row.endDate);
      if(row.current) row.endDate="";
    }
    if(Object.values(row).some(Boolean)) out.push(row);
  }
  function begin() {
    save();
    row={[title]:"",[org]:"",location:"",startDate:"",endDate:"",description:""};
    desc=[]; dated=false;
  }
  const dateOf = s => rangePattern.exec(s) || singleDate.exec(s) ||
    (education && s.match(/(?:^|[|·,]\s*|\s+[-–—]\s+)((?:19|20)\d{2})$/));
  const short = s => s && s.length<110 && !isBullet(s) && !/[.!?]$/.test(s) && !fieldLine(s);
  const starts=new Set([0]);
  for(let i=0;i<lines.length;i++) {
    const line=lines[i], tag=fieldLine(line);
    if(isBullet(line) || /^(?:managed|led|designed|developed|improved|delivered|worked|supported|achieved|built)\b/i.test(line)) continue;
    if(tag?.key===title || (education && isDegree(line))) starts.add(i);
    if(tag && tag.key!=="period") continue;
    const m=dateOf(line);
    if(!m) continue;
    if(education && i>0 && !isDegree(line) && isDegree(lines[i-1])) continue;
    const before=line.slice(0,m.index).trim();
    if (!before && m[2] && line.slice(m[0].length).replace(/^[\s|,·–—)-]+/,"")) {
      if(i===0 || isBullet(lines[i-1]) || /[.!?]$/.test(lines[i-1])) {starts.add(i);continue;}
    }
    if(before && !tag && !/^(?:dates?|period|duration)\s*:?$/i.test(before)) {
      if(i>0 && short(lines[i-1]) && (education ? isDegree(lines[i-1]) : /^(?:.*\b(?:ltd|inc|llc|pvt|corp|limited)\b)/i.test(before))) starts.add(i-1);
      else if(!education || isDegree(before) || i===0) starts.add(i);
      continue;
    }
    if(i===0 || !short(lines[i-1]) || dateOf(lines[i-1])) continue;
    let j=i-1;
    if(j>0 && short(lines[j-1]) && !dateOf(lines[j-1]) && !isDegree(lines[j]) &&
      (education ? isDegree(lines[j-1]) : fields(lines[j-1]).length===1 &&
        !/^(managed|led|built|delivered|developed|supported|oversaw|improved|handled|worked)\b/i.test(lines[j-1]))) j--;
    if(j>0 && fieldLine(lines[j-1])?.key===title) j--;
    if(j>0 && singleDate.test(lines[j-1]) && education && !isDegree(lines[j])) continue;
    starts.add(j);
  }
  for(let i=0;i<lines.length;i++){
    let line=lines[i];
    if(starts.has(i)) {begin();firstLine=i;}
    const tag=fieldLine(line);
    if(tag && tag.key!=="period" && Object.hasOwn(row,tag.key)) {
      if(tag.key==="description") { if(tag.value)desc.push(tag.value); }
      else {row[tag.key]=tag.value; if(tag.key==="endDate") dated=true;}
      continue;
    }
    if(isBullet(line)) {desc.push(line);continue;}
    if(tag?.key==="period") line=tag.value;
    const match=dateOf(line);
    if(match && !dated) {
      row.startDate=match[1]; row.endDate=match[2]||""; dated=true;
      const before=line.slice(0,match.index).replace(/[\s|,·–—(-]+$/,"");
      const after=line.slice(match.index+match[0].length).replace(/^[\s|,·–—)-]+/,"");
      if(before && after && !row.location) row.location=after;
      if(!before && after && row[title]) {row.location=after;continue;}
      line=before||after;
      if(!line) continue;
    }
    if(!row[title] && !desc.length) {
      const parts=fields(line);
      if(parts.length===1 && !education && /\s+at\s+/i.test(line)) parts.splice(0,1,...line.split(/\s+at\s+/i));
      if(parts.length===1 && !education && line.length>110){desc.push(line);continue;}
      row[title]=parts.shift()||"";
      if(parts.length) row[org]=parts.shift();
      if(!row[org] && row[title].includes(", ") && (education || match || (lines[i+1] && dateOf(lines[i+1])))){
        const pair=row[title].split(", ");
        row[title]=pair.shift();row[org]=pair.shift();
        if(pair.length && !row.location)row.location=pair.join(", ");
      }
      if(row[org] && !parts.length && row[org].includes(", ") && !row.location){
        const pair=row[org].split(/,\s+(?!Inc\b|LLC\b|Ltd\b)/i);
        row[org]=pair.shift();
        row.location=pair.join(", ");
      }
      if(parts.length) row.location=parts.join(" | ");
    } else if(!row[org] && !desc.length && (!dated || match || (i>0 && dateOf(lines[i-1]) && i===firstLine+1)) &&
        short(line) && !/^(i|we|my|responsible|managed|led|built|delivered|developed|supported|oversaw|improved|handled|worked|gpa|cgpa)\b/i.test(line)) {
      const parts=line.split(/\s*[|·]\s*|,\s+(?!Inc\b|LLC\b|Ltd\b)/i);
      row[org]=parts.shift();
      if(parts.length)row.location=parts.join(", ");
    } else desc.push(line);
  }
  save();
  return out;
}

function pairedValues(s) {
  const keys=[], levels=[];
  const level=v=>isSkillLevel(v) || /^(?:[ABC][12]|conversational|bilingual|mother tongue|full professional proficiency|upper intermediate)$/i.test(v);
  for (const token of splitDelimitedRespectingBrackets(s,200)) {
    if(level(token) && keys.length && !levels.at(-1)){levels[levels.length-1]=token;continue;}
    const m=token.match(/^(.+?)\s*(?:\(|[:–—]|\s+-\s+)\s*([^()]+?)\)?$/);
    const ok=m && level(m[2]);
    keys.push(ok?m[1].trim():token);
    levels.push(ok?m[2].trim():"");
  }
  return [keys,levels];
}

function certificates(s) {
  return asLines(s).map(stripBullet).map(line=>{
    const parts=fields(line);
    const date=parts.find(v=>singleDate.test(v)||/^\d{4}-\d{2}-\d{2}$/.test(v))||"";
    const rest=parts.filter(v=>v!==date);
    return {name:rest.shift()||"",issuer:rest.join(" · "),date};
  }).filter(v=>v.name);
}

function projectRows(s) {
  const out=[];
  let p;
  for(const line of asLines(s)) {
    const m=line.match(/^(project(?: title| name)?|title|role|date|technologies|tech stack|tools|description)\s*:\s*(.*)$/i);
    const key=m?.[1].toLowerCase();
    const parts=fields(line);
    if(!p || /^project|^title$/.test(key||"") || (!m && !isBullet(line) && line.includes("|") && parts.length>1)){
      p={title:"",role:"",date:"",technologies:[],description:""};out.push(p);
    }
    if(key && /^(technologies|tools|tech stack)$/.test(key))p.technologies=splitList(m[2],50);
    else if(key && /^(role|date)$/.test(key))p[key]=m[2];
    else if(key && key!=="description")p.title=m[2];
    else if(!key && !p.title) {
      p.title=parts.shift()||"";
      if(parts.length && singleDate.test(parts.at(-1))) p.date=parts.pop();
      p.role=parts.join(" · ");
    } else if(!key && singleDate.test(line))p.date=line;
    else if(!key && !p.role && line.includes(" · ") && !p.description){
      p.role=parts.shift();p.technologies=splitList(parts.join(", "),50);
    } else p.description=[p.description,m?m[2]:line].filter(Boolean).join("\n");
  }
  return out;
}


function parseReferences(
  text = ""
) {
  const lines =
    cleanSpaces(text)
      .split("\n")
      .map((line) =>
        stripBullet(line)
      )
      .filter(Boolean);

  if (!lines.length) {
    return [];
  }

  if (
    /available (?:upon|on) request/i.test(
      lines.join(" ")
    )
  ) {
    return [
      {
        name:
          "Available on request",

        jobTitle: "",
        company: "",
        email: "",
        phone: "",
        relationship: "",
      },
    ];
  }

  const references = [];
  let current = null;

  const saveCurrent = () => {
    if (!current) {
      return;
    }

    if (
      current.name ||
      current.jobTitle ||
      current.company ||
      current.email ||
      current.phone ||
      current.relationship
    ) {
      references.push(
        current
      );
    }

    current = null;
  };

  lines.forEach((line) => {
    const emailMatch =
      line.match(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
      );

    const phoneMatch =
      line.match(
        /(?:\+?\d[\d ().-]{7,}\d)/
      );

    if (
      emailMatch ||
      phoneMatch
    ) {
      if (!current) {
        current = {
          name: "",
          jobTitle: "",
          company: "",
          email: "",
          phone: "",
          relationship: "",
        };
      }

      if (emailMatch) {
        current.email =
          emailMatch[0];
      }

      if (phoneMatch) {
        current.phone =
          cleanSingleLine(
            phoneMatch[0]
          );
      }

      return;
    }

    const parts =
      line
        .split(
          /\s+\|\s+|\s+-\s+/
        )
        .map((item) =>
          cleanSingleLine(
            item
          )
        )
        .filter(Boolean);

    if (
      !current ||
      (
        current.name &&
        parts.length >= 2
      )
    ) {
      saveCurrent();

      current = {
        name:
          parts[0] ||
          line,

        jobTitle:
          parts[1] || "",

        company:
          parts[2] || "",

        email: "",
        phone: "",
        relationship: "",
      };

      return;
    }

    if (!current.jobTitle) {
      current.jobTitle =
        line;
    } else if (
      !current.company
    ) {
      current.company =
        line;
    } else {
      current.relationship =
        cleanSpaces(
          [
            current.relationship,
            line,
          ]
            .filter(Boolean)
            .join(" ")
        );
    }
  });

  saveCurrent();

  return references;
}

/* =========================================================
   COMPLETE CV DATA EXTRACTION
========================================================= */
function extractLocation(
  text = "",
  preambleLines = []
) {
  const cleanText =
    cleanSpaces(text);

  const labeledLocation =
    extractLabeledValue(
      cleanText,
      [
        "current address",
        "permanent address",
        "residential address",
        "postal address",
        "home address",
        "mailing address",
        "address",
        "current location",
        "location",
        "city town",
        "city/town",
        "city", "current location",
      ]
    );

  const cleanedLabeledLocation =
    cleanLocationValue(
      labeledLocation
    );

  if (
    isValidLocation(
      cleanedLabeledLocation
    )
  ) {
    return cleanedLabeledLocation;
  }

  const allLines =
    cleanText
      .split("\n")
      .map((line) =>
        cleanSingleLine(line)
      )
      .filter(Boolean);

  const preambleCandidate =
    preambleLines
      .map((line) =>
        cleanLocationValue(line)
      )
      .find((line) => {
        if (
          !isValidLocation(line)
        ) {
          return false;
        }

        return (
          /\b(?:pakistan|saudi arabia|united kingdom|uk|uae|united arab emirates|qatar|oman|bahrain|kuwait|ajk|azad kashmir|punjab|sindh|khyber pakhtunkhwa|kpk|balochistan|islamabad|riyadh|jeddah|dubai|abu dhabi|london|england|scotland|wales)\b/i.test(
            line
          ) ||
          line.split(",").length >= 2
        );
      });

  if (preambleCandidate) {
    return preambleCandidate;
  }

  const locationHintRegex =
    /\b(?:pakistan|saudi arabia|united kingdom|england|scotland|wales|uae|united arab emirates|qatar|oman|bahrain|kuwait|ajk|azad kashmir|punjab|sindh|khyber pakhtunkhwa|kpk|balochistan|islamabad|riyadh|jeddah|dammam|khobar|dubai|abu dhabi|sharjah|london|manchester|birmingham|mirpur|kotli|lahore|karachi|rawalpindi|faisalabad|multan|peshawar|quetta)\b/i;

  const hintedCandidate =
    allLines
      .map((line) =>
        cleanLocationValue(line)
      )
      .find((line) => {
        return (
          isValidLocation(line) &&
          locationHintRegex.test(
            line
          ) &&
          !looksLikeDateLine(
            line
          )
        );
      });

  if (hintedCandidate) {
    return hintedCandidate;
  }

  const commaCandidate =
    allLines
      .slice(0, 40)
      .map((line) =>
        cleanLocationValue(line)
      )
      .find((line) => {
        return (
          isValidLocation(line) &&
          line.split(",").length >=
            2 &&
          !looksLikeDateLine(
            line
          ) &&
          !EDUCATION_KEYWORD_REGEX.test(
            line
          )
        );
      });

  return commaCandidate || "";
}
function extractBasicCVData(text) {
  const rawText=cleanSpaces(text);
  const normalizedText=rawText
    .replace(/^address\s*,\s*city\s*[:=]\s*/gim,"Address: ")
    .replace(/^(?:contact|mobile|phone|cell)\s+no\.?\s*[:=]\s*/gim,"Phone: ");
  const extra=[], normal=[];
  let block=null;
  for(const line of asLines(normalizedText.replace(/^([^\n:|]{2,50})\s+[|•]\s+(?=(?:skills|languages|certifications|projects|education)\s*:)/gim,"$1\n"))){
    const m=line.match(/^(volunteer(?:ing| experience| work)?|publications|memberships|professional affiliations|workshops|driving licen[sc]e|visa status|additional information|additional sections?|internships|research papers|conferences|community service|military service|patents)(?:\s*:\s*(.*))?$/i);
    if(m){block={title:m[1],description:m[2]||""};extra.push(block);continue;}
    if(detectSectionHeading(line))block=null;
    if(block)block.description=[block.description,line].filter(Boolean).join("\n");
    else normal.push(line);
  }
  const sections=splitIntoSections(normal.join("\n"));
  const section=k=>cleanSpaces((sections[k]||[]).join("\n"));
  const contactRows=normal.filter(l=>/^(?:e-?mail(?: address)?|mobile(?: number)?|phone(?: number)?|website|portfolio|github|linkedin|current address|address|nationality|father(?:'s)? name|cnic|gender|date of birth|dob|marital status)\s*[:=]/i.test(l) && !sections.references.includes(l) && !sections.experience.includes(l) && !sections.projects.includes(l) && !sections.education.includes(l));
  const header=[...new Set([...sections.preamble,...sections.personal,...contactRows])].flatMap(l=>l.split(/\s*[|·•]\s*/)).map(stripBullet).filter(Boolean);
  const identity=header.join("\n");
  const personalDetails=extractPersonalDetails(identity);
  const email=extractEmail(identity) || identity.match(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] || "";
  const phone=extractPhone(header.filter(v=>!/(?:cnic|birth|dob|national id|passport)/i.test(v)).join("\n"),personalDetails.cnic);
  const location=extractLocation(identity,header);
  const contactLabel=/^(?:full name|name|candidate name|applicant name|designation|professional title|job title|profession|position|address|location|city|email|e-mail|mobile|contact|phone|tel|website|portfolio|github|linkedin|father(?:'s)? name|cnic|date of birth|dob|marital status|religion|nationality|gender)\s*[:=]/i;
  const candidates=header.filter(l=>l!==location && !contactLabel.test(l) && (!looksLikeKnownLabel(l) || /^mobile (?:app|application|developer|engineer)/i.test(l)) &&
    !/(?:@|www\.|https?:|\.com\b|\d{5}|^cv$|^resume$|^curriculum vitae$|^professional cv$)/i.test(l));
  const labelValue=key=>{
    const aliases=PERSONAL_LABEL_GROUPS[key];
    const prefix=new RegExp("^(?:"+aliases.map(esc).join("|")+")(?=$|[ :=–—-])","i");
    const start=header.findIndex(v=>prefix.test(v));
    return start<0 ? "" : extractLabeledValue(header.slice(start,start+2).join("\n"),aliases);
  };
  const fullName=labelValue("fullName") || candidates.find(l=>!/\d/.test(l) && l.length<65 && l.split(/\s+/).length<=6)||"";
  const jobTitle=labelValue("jobTitle") || candidates.find(l=>l!==fullName && l.length<95 && !/^\d/.test(l))||"";
  const urls=identity.replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi,"").match(/(?:https?:\/\/)?(?:www\.)?(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s|,]*)?/gi)||[];
  const link=pattern=>urls.find(u=>pattern.test(u))?.replace(/[.)]+$/,"")||"";
  const portfolio=identity.match(/^(?:portfolio|portfolio url)\s*[:=-]?\s*((?:https?:\/\/)?[^\s]+[.][^\s]+)/im)?.[1] || link(/behance\.net|dribbble\.com/i);
  const website=identity.match(/^(?:website|personal website)\s*[:=-]?\s*((?:https?:\/\/)?[^\s]+[.][^\s]+)/im)?.[1] ||
    urls.find(u=>u!==portfolio && !identity.includes("@"+u) && !/linkedin\.com|github\.com|behance\.net|dribbble\.com/i.test(u))||"";
  const experience=section("experience"),education=section("education"),projects=section("projects"),references=section("references");
  const [skills,skillLevels]=pairedValues(section("skills"));
  const [languages,languageLevels]=pairedValues(section("languages"));
  const certificationsList=certificates(section("certifications"));
  const hobbies=splitList(section("hobbies"),50);
  return {fullName,jobTitle,email,phone,location,personalDetails,...personalDetails,dob:personalDetails.dateOfBirth,
    linkedIn:link(/^(?:https?:\/\/)?(?:www\.)?linkedin\.com\//i),
    github:link(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i),portfolio,website,
    summary:section("summary"),experience,education,projects,references,
    experiences:records(experience),educations:records(education,true),projectsList:projectRows(projects),
    referencesList:/^(?:will be furnished on demand|available (?:upon|on) request)\.?$/i.test(references)?[]:parseReferences(references),skills,skillLevels,languages,languageLevels,
    certificationsList,certifications:certificationsList.map(c=>c.name),
    strengths:splitList(section("strengths"),50),achievements:asLines(section("achievements")).map(stripBullet),
    hobbies,interests:hobbies,additionalSections:extra.filter(v=>v.description),rawText};
}


// Preserve Word paragraph and table boundaries before section parsing.
async function readWordDocument(buffer) {

  const zip = await JSZip.loadAsync(buffer);
  const part = zip.file("word/document.xml");
  if (!part) throw new Error("Missing Word document body.");
  const limit = 24 * 1024 * 1024;
  const bytes = await new Promise((resolve, reject) => {
    const stream = part.nodeStream("nodebuffer");
    const chunks = [];
    let total = 0;
    stream.on("data", chunk => {
      total += chunk.length;
      if (total > limit) {
        stream.destroy();
        reject(new Error("Word document body is too large."));
        return;
      }
      chunks.push(chunk);
    });
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
  const xml = bytes.toString("utf8");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("Unsupported Word XML.");
  const parser = sax.parser(true, {xmlns:true, strictEntities:true});
  const word = uri => /\/wordprocessingml\/(?:2006\/)?main$/.test(uri);
  const lines = [], stack = [], rows = [], paragraphs = [];
  let inText = false, skip = 0;
  const push = text => {
    if (!text) return;
    const current = rows.at(-1);
    if (current?.cell) current.cell.push(text);
    else lines.push(text);
  };
  parser.onopentag = node => {
    const tag = word(node.uri) ? node.local : "";
    stack.push(tag);
    if (skip || tag === "del" || tag === "moveFrom") { skip++; return; }
    if (tag === "tr") rows.push({cells:[],cell:null});
    if (tag === "tc" && rows.length) rows.at(-1).cell=[];
    if (tag === "p") paragraphs.push("");
    if (tag === "t") inText=true;
    if (paragraphs.length && ["tab","br","cr"].includes(tag)) {
      paragraphs[paragraphs.length-1] += tag==="tab" ? " " : "\n";
    }
  };
  parser.ontext = value => {
    if (!skip && inText && paragraphs.length) paragraphs[paragraphs.length-1]+=value;
  };
  parser.onclosetag = () => {
    const tag=stack.pop();
    if (skip) {skip--;return;}
    if (tag==="t") inText=false;
    if (tag==="p") push(cleanSpaces(paragraphs.pop()));
    if (tag==="tc" && rows.length) {
      const row=rows.at(-1);
      row.cells.push((row.cell||[]).join("\n"));
      row.cell=null;
    }
    if (tag==="tr") {
      const cells=rows.pop().cells.map(cleanSpaces);
      const label=normalizeHeading(cells[0]||"");
      const personal=ALL_PERSONAL_LABELS.some(alias=>normalizeHeading(alias)===label);
      if(personal && cells.length===2 && cells[1]) {
        push(cells[0].replace(/[:\s]+$/,"")+": "+cells[1]);
      } else if (cells.some(s=>s.includes("\n"))) {
        for (const cell of cells) push(cell);
      } else {
        push(cells.filter(Boolean).join(" | "));
      }
    }
  };
  parser.write(xml).close();
  return lines.join("\n");
}

// Extract only explicit organization and place names in an employment narrative.
function enrichImport(data) {
  for (const job of data.experiences) {
    const text=cleanSingleLine(job.description);
    const employer=text.match(/\b(?:from|with|at|for)\s+([\p{L}\d][\p{L}\d&.' -]{1,75}?\s+(?:(?:pvt\.?|private)\s+)?(?:ltd|limited|llc|inc|corp|company)\b\.?)(?:[,\s]+([\p{L} .-]{2,45}?))?(?=\s+(?:as\s+an?|during|for\s+(?:a|\d)|in\s+the|where)\b|[.;]|$)/iu);
    if (!job.company && employer) {
      job.company=employer[1].trim();
      if (!job.location && employer[2]) job.location=employer[2].trim();
    }
    const duration=text.match(/\b\d+\s+(?:months?|weeks?|years?)\b/i);
    if(duration && !job.startDate && !job.endDate)job.duration=duration[0];
  }
  for (const edu of data.educations) {
    if (edu.location || !edu.institution) continue;
    const match=edu.institution.match(/^(.+?\b(?:university|college|institute|board|school|academy))\s+((?:[\p{L}.-]+\s+){0,3}(?:AJK|A\.K\.?|Pakistan|Punjab|Sindh|KPK|UAE|UK|KSA))$/iu);
    if (match && !/^of\s/i.test(match[2])) {
      edu.institution=match[1];
      edu.location=match[2];
    }
  }
  return data;
}

async function extractDocText(
  buffer,
  fileName
) {
  const extractor =
    new WordExtractor();

  const safeName =
    path
      .basename(fileName)
      .replace(
        /[^a-zA-Z0-9._-]/g,
        "-"
      );

  const tempPath =
    path.join(
      os.tmpdir(),
      `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}-${safeName}`
    );

  await writeFile(
    tempPath,
    buffer
  );

  try {
    const document =
      await extractor.extract(
        tempPath
      );

    return (
      document.getBody() ||
      ""
    );
  } finally {
    await unlink(
      tempPath
    ).catch(() => {});
  }
}

/* =========================================================
   PDF LINE RECONSTRUCTION
========================================================= */

function createPdfLines(
  items
) {
  const sortedItems =
    [...items].sort(
      (a, b) => {
        const yDifference =
          a.y - b.y;

        if (
          Math.abs(
            yDifference
          ) > 0.15
        ) {
          return yDifference;
        }

        return a.x - b.x;
      }
    );

  const lines = [];

  sortedItems.forEach(
    (item) => {
      const lastLine =
        lines[
          lines.length - 1
        ];

      if (
        lastLine &&
        Math.abs(
          lastLine.y -
          item.y
        ) <= 0.15
      ) {
        lastLine.items.push(
          item
        );

        return;
      }

      lines.push({
        y: item.y,
        items: [item],
      });
    }
  );

  return lines
    .map((line) =>
      line.items
        .sort(
          (a, b) =>
            a.x - b.x
        )
        .map((item) =>
          item.text
        )
        .filter(Boolean)
        .join(" ")
        .replace(
          /[ ]{2,}/g,
          " "
        )
        .trim()
    )
    .filter(Boolean);
}

/* =========================================================
   PDF EXTRACTION
========================================================= */

// Look for repeated section anchors, not a fixed percentage of the page.
// Body text can start well before the midpoint in a sidebar template.
function orderedPdfLines(items, width) {
  if (!(width > 0)) return createPdfLines(items);
  const headings = items.filter(t => t.text.length < 55 &&
    HEADING_ENTRIES.some(h => h.normalized === normalizeHeading(t.text)) ||
    /^contact:?$/i.test(t.text));
  const sorted = headings.slice().sort((a,b)=>a.x-b.x);
  let pair = null;
  for(let i=1; i<sorted.length; i++) {
    const gap = (sorted[i].x-sorted[i-1].x) / width;
    if (gap < 0.17 || gap > 0.76) continue;
    const left=sorted.slice(0,i), right=sorted.slice(i);
    if (Math.max(left.length,right.length)<2) continue;
    if (left.at(-1).x-left[0].x>width*.1 || right.at(-1).x-right[0].x>width*.1) continue;
    const firstLeft=Math.min(...left.map(v=>v.y));
    const firstRight=Math.min(...right.map(v=>v.y));
    const cut=right[0].x-width*.025;
    if (cut<width*.16 || cut>width*.84) continue;
    if(!pair || pair.gap<gap)pair={gap,cut,top:Math.min(firstLeft,firstRight)};
  }
  if (!pair) return createPdfLines(items);
  const header=[], left=[], right=[];
  for(const item of items) {
    if(item.y<pair.top-.15) header.push(item);
    else if(item.x<pair.cut)left.push(item);
    else right.push(item);
  }
  if(left.length<3 || right.length<3) return createPdfLines(items);
  const extent=arr=>[Math.min(...arr.map(v=>v.y)),Math.max(...arr.map(v=>v.y))];
  const [a,b]=extent(left),[c,d]=extent(right);
  if(Math.min(b,d)<=Math.max(a,c))return createPdfLines(items);
  return [...createPdfLines(header),...createPdfLines(left),...createPdfLines(right)];
}

function repairPdfRows(source) {
  let lines=asLines(source);
  const banner=lines.findIndex((v,i)=>i<5 && /^European CV$/i.test(v));
  if (banner>=0) {
    const name=lines.slice(banner+1,6).find(v=>v.includes(" ") && !/^professional title$/i.test(v)) || "";
    const initials=name.split(/\s+/).map(v=>v[0]).join("").slice(0,2).toUpperCase();
    lines=lines.filter((v,i)=>i!==banner && !(i<6 && (v===initials || v===initials+" PROFESSIONAL TITLE")));
  }
  const result=[];
  let section="preamble", address="", hanging=false, balance=0;
  for (const raw of lines) {
    let line=raw;
    if(/^professional title$/i.test(line) && section==="preamble")continue;
    const heading=detectSectionHeading(line);
    if (heading) {
      section=heading.section;
      balance=0; hanging=false;
      result.push(line);
      continue;
    }
    if(section==="personal" || section==="preamble") {
      const match=line.match(/(?:^|[·|]\s*)address(?:,\s*city)?\s*:\s*(.*)$/i);
      if(match) {
        const prefix=line.slice(0,match.index).replace(/[·|\s]+$/,"");
        if(prefix)result.push(prefix);
        address=match[1];
        result.push("Address: "+address);
        hanging=!address;
        continue;
      }
      if(hanging && !/[@:|·]|\d{8}|\bwww\./i.test(line)) {
        address=[address,line].filter(Boolean).join(" ");
        result[result.length-1]="Address: "+address;
        continue;
      }
      hanging=false;
    }
    if(section==="skills"){
      if(balance>0)result[result.length-1]+=" "+line;
      else result.push(line);
      balance=Math.max(0,balance+(line.match(/\(/g)||[]).length-(line.match(/\)/g)||[]).length);
      continue;
    }
    if(section==="experience"){
      const repeated=line.replace(/^address(?:,\s*city)?\s*:\s*/i,"");
      if(address && repeated.toLowerCase()===address.toLowerCase())continue;
      const job=line.match(/^(.{2,60}?)\s+(I (?:did|done|have|worked|am|was|learned|managed|completed)\b.+)$/i);
      if(job && !/[.?!]/.test(job[1])){result.push(job[1],job[2]);continue;}
    }
    if(section==="education") {
      const parts=line.split(/\s+(?=(?:Matric(?:ulation)?|Intermediate|HSSC|SSC)\s+.{1,65}?\bBoard\b)/i);
      for(const part of parts) {
        if(!part.includes("|") && isDegree(part)) {
          const board=part.match(/^(Matric(?:ulation)?|Intermediate|SSC|HSSC)\s+(.+?\bBoard\b.*)$/i);
          const school=part.match(/^(.+?)\s+([A-Z][A-Z0-9.&-]{1,15}\s+(?:[Uu]niversity|[Ii]nstitute|[Cc]ollege)\b.*)$/);
          const pair=board||school;
          if(pair){result.push(pair[1]+" | "+pair[2]);continue;}
        }
        result.push(part);
      }
      continue;
    }
    result.push(line);
  }
  return result.join("\n");
}

function extractPdfText(
  buffer
) {
  return new Promise(
    (resolve, reject) => {
      const pdfParser =
        new PDFParser(
          null,
          1
        );

      pdfParser.on(
        "pdfParser_dataError",
        (errorData) => {
          reject(
            errorData?.parserError ||
            errorData ||
            new Error(
              "PDF parsing failed."
            )
          );
        }
      );

      pdfParser.on(
        "pdfParser_dataReady",
        (pdfData) => {
          try {
            const pages =
              Array.isArray(
                pdfData?.Pages
              )
                ? pdfData.Pages
                : [];

            const pageTexts =
              pages.map(
                (page) => {
                  const rawTextItems =
                    Array.isArray(
                      page?.Texts
                    )
                      ? page.Texts
                      : [];

                  const textItems =
                    rawTextItems
                      .map(
                        (
                          textItem
                        ) => {
                          const runs =
                            Array.isArray(
                              textItem?.R
                            )
                              ? textItem.R
                              : [];

                          const text =
                            cleanSingleLine(
                              runs
                                .map(
                                  (
                                    run
                                  ) =>
                                    safeDecodePdfText(
                                      run?.T
                                    )
                                )
                                .join(
                                  ""
                                )
                            );

                          return {
                            x: Number(
                              textItem?.x ||
                              0
                            ),

                            y: Number(
                              textItem?.y ||
                              0
                            ),

                            text,
                          };
                        }
                      )
                      .filter(
                        (item) =>
                          item.text
                      );

                  if (
                    !textItems.length
                  ) {
                    return "";
                  }

                  const pageWidth =
                    Number(
                      page?.Width ||
                      0
                    );

                  return orderedPdfLines(textItems, pageWidth).join("\n");
                }
              );

            resolve(
              cleanSpaces(
                pageTexts
                  .filter(Boolean)
                  .join("\n")
              )
            );
          } catch (error) {
            reject(error);
          }
        }
      );

      try {
        pdfParser.parseBuffer(
          buffer
        );
      } catch (error) {
        reject(error);
      }
    }
  );
}

/* =========================================================
   IMAGE OCR EXTRACTION
========================================================= */

async function extractImageText(
  buffer,
  fileName = "image.png"
) {
  const extension =
    path.extname(
      fileName
    ) || ".png";

  const tempPath =
    path.join(
      os.tmpdir(),
      `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}${extension}`
    );

  await writeFile(
    tempPath,
    buffer
  );

  try {
    const result =
      await recognize(
        tempPath,
        "eng",
        {
          logger:
            () => {},
        }
      );

    return cleanSpaces(
      result?.data?.text ||
      ""
    );
  } finally {
    await unlink(
      tempPath
    ).catch(() => {});
  }
}

function isImageFile(
  fileName = ""
) {
  return /\.(jpg|jpeg|png|webp)$/i.test(
    fileName
  );
}

/* =========================================================
   API ROUTE
========================================================= */

export async function POST(
  request
) {
  try {
    const formData =
      await request.formData();

    const file =
      formData.get("file");

    if (
      !file ||
      typeof file.arrayBuffer !==
        "function"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No file uploaded.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      file.size >
      MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        {
          success: false,

          error:
            "The uploaded CV is too large. Maximum file size is 15MB.",
        },
        {
          status: 413,
        }
      );
    }

    const originalFileName =
      String(
        file.name ||
        "cv"
      );

    const fileName =
      originalFileName
        .toLowerCase();

    const buffer =
      Buffer.from(
        await file.arrayBuffer()
      );

    let extractedText = "";

    if (
      fileName.endsWith(
        ".txt"
      )
    ) {
      extractedText =
        buffer.toString(
          "utf-8"
        );
    } else if (
      fileName.endsWith(
        ".pdf"
      )
    ) {
      extractedText =
        repairPdfRows(await extractPdfText(buffer));
    } else if (
      fileName.endsWith(
        ".docx"
      )
    ) {
      extractedText = await readWordDocument(buffer);
    } else if (
      fileName.endsWith(
        ".doc"
      )
    ) {
      extractedText =
        await extractDocText(
          buffer,
          originalFileName
        );
    } else if (
      isImageFile(
        fileName
      )
    ) {
      extractedText =
        await extractImageText(
          buffer,
          originalFileName
        );
    } else {
      return NextResponse.json(
        {
          success: false,

          error:
            "Unsupported file type. Upload PDF, DOC, DOCX, TXT, JPG, JPEG, PNG or WEBP.",
        },
        {
          status: 400,
        }
      );
    }

    extractedText =
      cleanSpaces(
        extractedText
      );

    if (!extractedText) {
      const errorMessage =
        fileName.endsWith(
          ".pdf"
        )
          ? "No readable text was found in this PDF. It may be a scanned or image-only PDF. Upload a searchable PDF or a clear JPG, PNG or WEBP image for OCR extraction."
          : "No readable text was found in this CV. Upload a readable PDF, DOC, DOCX, TXT, JPG, PNG or WEBP file.";

      return NextResponse.json(
        {
          success: false,
          error:
            errorMessage,
        },
        {
          status: 422,
        }
      );
    }

    const extractedData =
      enrichImport(extractBasicCVData(extractedText));

    return NextResponse.json({
      success: true,
      data:
        extractedData,
    });
  } catch (error) {
    console.error(
      "CV extract error:",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error:
          error instanceof Error
            ? error.message ||
              "Unable to extract CV data from this file."
            : "Unable to extract CV data from this file.",
      },
      {
        status: 500,
      }
    );
  }
}