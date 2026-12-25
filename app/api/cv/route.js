import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import CV from "@/models/CV";
import { authOptions } from "@/lib/authOptions";
import { getServerSession } from "next-auth";
import { start } from "workflow/api";
import { cvReminderWorkflow } from "@/workflows/cvReminder";
import { createHash } from "node:crypto";
import { isIP } from "node:net";

export const runtime = "nodejs";

// ==========================================
// SECURITY SETTINGS
// ==========================================

// Maximum 30 requests per IP per minute
const IP_PER_MINUTE = 30;

// Maximum 10 requests per user per 10 minutes
const USER_PER_TEN_MINUTES = 10;

// Minimum waiting time between CV creations
const COOLDOWN_SECONDS = 10;

// Maximum request size including photo
const MAX_BYTES = 4 * 1024 * 1024;

// ==========================================
// UPSTASH ATOMIC RATE LIMITER
// ==========================================

const RATE_LIMIT_SCRIPT = `
  local limit = tonumber(ARGV[1])
  local window = tonumber(ARGV[2])
  local cooldown = tonumber(ARGV[3])

  local wait = 0

  if cooldown > 0 then
    wait = math.max(
      0,
      redis.call("PTTL", KEYS[2])
    )
  end

  if tonumber(redis.call("GET", KEYS[1]) or "0") >= limit then
    wait = math.max(
      wait,
      1,
      redis.call("PTTL", KEYS[1])
    )
  end

  if wait > 0 then
    return math.ceil(wait / 1000)
  end

  if redis.call("INCR", KEYS[1]) == 1 then
    redis.call("EXPIRE", KEYS[1], window)
  end

  if cooldown > 0 then
    redis.call(
      "SET",
      KEYS[2],
      "1",
      "EX",
      cooldown
    )
  end

  return 0
`;

// ==========================================
// ERROR RESPONSE
// ==========================================

function rejectRequest(status, message, retryAfter) {
  const headers = {
    "Cache-Control": "private, no-store",
  };

  if (retryAfter) {
    headers["Retry-After"] = String(retryAfter);
  }

  return NextResponse.json(
    {
      success: false,
      error: message,
      message,
      retryAfter,
    },
    {
      status,
      headers,
    }
  );
}

// ==========================================
// UPSTASH RATE LIMIT CHECK
// ==========================================

async function checkRateLimit(
  scope,
  identity,
  limit,
  seconds,
  cooldown = 0
) {
  try {
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;

    const redisToken =
      process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!redisUrl || !redisToken) {
      throw new Error("Missing Upstash credentials.");
    }

    const url = new URL(redisUrl);

    if (url.protocol !== "https:") {
      throw new Error("Invalid Redis URL.");
    }

    // Avoid storing raw user IDs and IP addresses
    const hash = createHash("sha256")
      .update(String(identity))
      .digest("hex");

    const environment =
      process.env.VERCEL_ENV || "local";

    const key =
      `qorliq:cv:create:${environment}:${scope}:{${hash}}`;

    const response = await fetch(url, {
      method: "POST",

      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },

      body: JSON.stringify([
        "EVAL",
        RATE_LIMIT_SCRIPT,
        "2",
        key,
        `${key}:pause`,
        String(limit),
        String(seconds),
        String(cooldown),
      ]),

      signal: AbortSignal.timeout(3000),

      redirect: "error",

      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Upstash request failed.");
    }

    const { result, error } = await response.json();

    if (
      error ||
      !Number.isSafeInteger(result) ||
      result < 0
    ) {
      throw new Error("Invalid Upstash response.");
    }

    if (result > 0) {
      return rejectRequest(
        429,
        `Too many CV requests. Please try again in ${result} seconds.`,
        result
      );
    }

    return null;
  } catch {
    console.error(
      "CV rate limiter unavailable. Check Upstash configuration."
    );

    return rejectRequest(
      503,
      "CV saving is temporarily unavailable. Please try again later.",
      30
    );
  }
}

// ==========================================
// SECURE REQUEST BODY READER
// ==========================================

async function readCVBody(req) {
  const contentLength = Number(
    req.headers.get("content-length")
  );

  if (contentLength > MAX_BYTES) {
    return undefined;
  }

  const reader = req.body?.getReader();

  if (!reader) return null;

  const decoder = new TextDecoder();

  let bytes = 0;
  let raw = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    bytes += value.byteLength;

    if (bytes > MAX_BYTES) {
      await reader.cancel().catch(() => {});

      return undefined;
    }

    raw += decoder.decode(value, {
      stream: true,
    });
  }

  return JSON.parse(raw + decoder.decode());
}

// ==========================================
// VALIDATE REQUEST STRUCTURE
// ==========================================

function validStructure(
  value,
  depth = 0,
  budget = { left: 10000 }
) {
  if (depth > 16 || --budget.left < 0) {
    return false;
  }

  if (!value || typeof value !== "object") {
    return true;
  }

  for (const key of Object.keys(value)) {
    if (
      ["__proto__", "prototype", "constructor"].includes(
        key
      ) ||
      key.startsWith("$") ||
      key.includes(".") ||
      !validStructure(value[key], depth + 1, budget)
    ) {
      return false;
    }
  }

  return true;
}

// ==========================================
// CLEAN TEXT
// ==========================================

function cleanText(value = "") {
  return String(value || "")
    .replace(/\r/g, "")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ==========================================
// CLEAN ARRAY
// ==========================================

function cleanArray(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => cleanText(item))
    .filter(Boolean);
}

// ==========================================
// CLEAN NUMBER
// ==========================================

function cleanNumber(
  value,
  fallback = 0,
  min = null,
  max = null
) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  if (min !== null && number < min) {
    return min;
  }

  if (max !== null && number > max) {
    return max;
  }

  return number;
}

// ==========================================
// CLEAN BOOLEAN
// ==========================================

function cleanBoolean(value) {
  return value === true || value === "true";
}

// ==========================================
// CLEAN OBJECT FIELDS
// ==========================================

function cleanObjectTextFields(obj = {}) {
  if (!obj || typeof obj !== "object") {
    return {};
  }

  const cleaned = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      cleaned[key] = cleanText(value);
    } else if (typeof value === "boolean") {
      cleaned[key] = cleanBoolean(value);
    } else if (typeof value === "number") {
      cleaned[key] = value;
    } else if (Array.isArray(value)) {
      cleaned[key] = value
        .map((item) => {
          if (typeof item === "string") {
            return cleanText(item);
          }

          if (item && typeof item === "object") {
            return cleanObjectTextFields(item);
          }

          return item;
        })
        .filter(Boolean);
    } else if (value && typeof value === "object") {
      cleaned[key] = cleanObjectTextFields(value);
    } else {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

// ==========================================
// CLEAN OBJECT ARRAY
// ==========================================

function cleanObjectArray(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => cleanObjectTextFields(item))
    .filter((item) => {
      if (!item || typeof item !== "object") {
        return false;
      }

      return Object.values(item).some((value) => {
        if (typeof value === "string") {
          return value.trim();
        }

        if (typeof value === "boolean") {
          return value === true;
        }

        if (typeof value === "number") {
          return Number.isFinite(value);
        }

        if (Array.isArray(value)) {
          return value.length > 0;
        }

        return Boolean(value);
      });
    });
}

// ==========================================
// BUILD CV PAYLOAD
// ==========================================

function buildCVPayload(body = {}) {
  return {
    template: cleanText(
      body.template || "clean-ats"
    ),

    selectedColor: cleanText(
      body.selectedColor || ""
    ),

    fullName: cleanText(body.fullName || ""),

    jobTitle: cleanText(body.jobTitle || ""),

    email: cleanText(body.email || ""),

    phone: cleanText(body.phone || ""),

    location: cleanText(body.location || ""),

    linkedIn: cleanText(body.linkedIn || ""),

    github: cleanText(body.github || ""),

    portfolio: cleanText(body.portfolio || ""),

    website: cleanText(body.website || ""),

    photo: body.photo || "",

    photoZoom: cleanNumber(
      body.photoZoom,
      1,
      1,
      3
    ),

    photoPositionX: cleanNumber(
      body.photoPositionX,
      50,
      0,
      100
    ),

    photoPositionY: cleanNumber(
      body.photoPositionY,
      50,
      0,
      100
    ),

    summary: cleanText(body.summary || ""),

    experience: cleanText(body.experience || ""),

    projects: cleanText(body.projects || ""),

    education: cleanText(body.education || ""),

    skills: cleanArray(body.skills),

    skillLevels: cleanArray(body.skillLevels),

    languages: cleanArray(body.languages),

    languageLevels: cleanArray(
      body.languageLevels
    ),

    certifications: cleanArray(
      body.certifications
    ),

    strengths: cleanArray(body.strengths),

    achievements: cleanArray(
      body.achievements
    ),

    hobbies: cleanArray(body.hobbies),

    references: cleanText(body.references || ""),

    experiences: cleanObjectArray(
      body.experiences
    ),

    educations: cleanObjectArray(
      body.educations
    ),

    projectsList: cleanObjectArray(
      body.projectsList
    ),

    certificationsList: cleanObjectArray(
      body.certificationsList
    ),

    additionalSections: cleanObjectArray(
      body.additionalSections
    ),

    atsScore: cleanNumber(
      body.atsScore,
      0,
      0,
      100
    ),

    status: cleanText(body.status || "draft"),
  };
}

// ==========================================
// POST — CREATE CV
// ==========================================

export async function POST(req) {
  try {
    // ======================================
    // BLOCK CROSS-SITE REQUESTS
    // ======================================

    if (
      req.headers.get("sec-fetch-site") ===
      "cross-site"
    ) {
      return rejectRequest(
        403,
        "Cross-site CV creation is disabled."
      );
    }

    // ======================================
    // GET CLIENT IP
    // ======================================

    let ip = "local";

    if (process.env.VERCEL === "1") {
      ip = req.headers
        .get("x-vercel-forwarded-for")
        ?.split(",")[0]
        .trim();

      if (!ip || !isIP(ip)) {
        return rejectRequest(
          503,
          "Unable to verify request source.",
          30
        );
      }
    }

    // ======================================
    // IP RATE LIMIT
    // Before authentication and CV database
    // ======================================

    const ipBlock = await checkRateLimit(
      "ip",
      ip,
      IP_PER_MINUTE,
      60
    );

    if (ipBlock) {
      return ipBlock;
    }

    // ======================================
    // AUTHENTICATION CHECK
    // ======================================

    const session = await getServerSession(
      authOptions
    );

    const userId = session?.user?.id;

    if (!userId) {
      return rejectRequest(
        401,
        "Please login to create your CV."
      );
    }

    // ======================================
    // CONTENT TYPE VALIDATION
    // ======================================

    const contentType = req.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    if (contentType !== "application/json") {
      return rejectRequest(
        415,
        "Please send CV data as JSON."
      );
    }

    // ======================================
    // USER RATE LIMIT AND COOLDOWN
    // ======================================

    const userBlock = await checkRateLimit(
      "user",
      userId,
      USER_PER_TEN_MINUTES,
      600,
      COOLDOWN_SECONDS
    );

    if (userBlock) {
      return userBlock;
    }

    // ======================================
    // READ REQUEST BODY
    // ======================================

    let body;

    try {
      body = await readCVBody(req);
    } catch {
      return rejectRequest(
        400,
        "Invalid JSON request."
      );
    }

    // ======================================
    // MAXIMUM REQUEST SIZE
    // ======================================

    if (body === undefined) {
      return rejectRequest(
        413,
        "CV data including photo must be within 4 MB."
      );
    }

    // ======================================
    // VALIDATE CV DATA
    // ======================================

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !validStructure(body) ||
      (body.photo != null &&
        typeof body.photo !== "string")
    ) {
      return rejectRequest(
        400,
        "Invalid CV data."
      );
    }

    // ======================================
    // BUILD SECURE PAYLOAD
    // ======================================

    let payload;

    try {
      payload = buildCVPayload(body);
    } catch {
      return rejectRequest(
        400,
        "Invalid CV fields."
      );
    }

    // ======================================
    // VALIDATE STATUS
    // ======================================

    if (
      !["draft", "completed", "archived"].includes(
        payload.status
      )
    ) {
      return rejectRequest(
        400,
        "Invalid CV status."
      );
    }

    // ======================================
    // CHECK CV MODEL
    // ======================================

    if (
      !CV.schema.path("isdownload") ||
      !CV.schema.path("expiresAt")
    ) {
      console.error(
        "CV schema is outdated. Restart the server."
      );

      return rejectRequest(
        500,
        "Unable to save CV."
      );
    }

    // ======================================
    // CONNECT MONGODB
    // Only after passing security checks
    // ======================================

    await connectDB();

    // ======================================
    // REMINDER TIME
    // Localhost = 1 minute
    // Production = 15 minutes
    // ======================================

    const reminderMinutes =
      process.env.NODE_ENV === "development"
        ? 1
        : 15;

    const reminderTime = new Date(
      Date.now() + reminderMinutes * 60 * 1000
    );

    // ======================================
    // CREATE CV
    // ======================================

    const cv = await CV.create({
      ...payload,

      user: userId,

      isdownload: false,

      // Existing 24-hour expiry
      expiresAt: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ),

      reminderAt: reminderTime,

      reminderSentAt: null,

      downloadCount: 0,

      editCount: 0,

      lastDownloadedAt: null,

      lastEditedAt: null,
    });

    // ======================================
    // AUTOMATIC REMINDER WORKFLOW
    // ======================================

    try {
      await start(cvReminderWorkflow, [
        cv._id.toString(),
        reminderTime.getTime(),
      ]);

      if (
        process.env.NODE_ENV === "development"
      ) {
        console.log(
          "CV reminder workflow started successfully."
        );
      }
    } catch {
      console.error(
        "CV reminder workflow failed to start."
      );
    }

    // ======================================
    // SUCCESS RESPONSE
    // No additional MongoDB read
    // ======================================

    return NextResponse.json(
      {
        success: true,
        message: "CV saved successfully.",
        cvId: cv._id.toString(),
        userId: cv.user.toString(),
        data: cv,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    if (error?.name === "ValidationError") {
      return rejectRequest(
        400,
        "Invalid CV fields."
      );
    }

    console.error("Unable to create CV.");

    return rejectRequest(
      500,
      "Unable to save CV."
    );
  }
}

// ==========================================
// GET — FETCH USER CVS
// ==========================================

export async function GET() {
  try {
    const session = await getServerSession(
      authOptions
    );

    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Please login to view your CVs.",
        },
        {
          status: 401,
        }
      );
    }

    await connectDB();

    const cvs = await CV.find({
      user: userId,
    })
      .sort({
        createdAt: -1,
      })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: cvs.length,
        cvs,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch {
    console.error("Get user CVs error.");

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch your CVs.",
      },
      {
        status: 500,
      }
    );
  }
}

// ==========================================
// DELETE — DELETE USER CV
// ==========================================

export async function DELETE(request) {
  try {
    const session = await getServerSession(
      authOptions
    );

    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Please login first.",
        },
        {
          status: 401,
        }
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON body.",
        },
        {
          status: 400,
        }
      );
    }

    const cvId = body?.cvId;

    if (
      typeof cvId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(cvId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid CV ID is required.",
        },
        {
          status: 400,
        }
      );
    }

    await connectDB();

    // User can only delete their own CV
    const deletedCV = await CV.findOneAndDelete({
      _id: cvId,
      user: userId,
    });

    if (!deletedCV) {
      return NextResponse.json(
        {
          success: false,
          message: "CV not found.",
        },
        {
          status: 404,
        }
      );
    }

    return NextResponse.json({
      success: true,
      message: "CV deleted successfully.",
      cvId,
    });
  } catch {
    console.error("Delete CV error.");

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete CV.",
      },
      {
        status: 500,
      }
    );
  }
}