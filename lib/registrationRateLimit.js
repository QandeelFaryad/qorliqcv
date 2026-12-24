import mongoose from "mongoose";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";

// ==========================================
// RATE LIMIT SETTINGS
// ==========================================

const WINDOW_MS = 15 * 60 * 1000;

// ==========================================
// RATE LIMIT MODEL
// ==========================================

const registrationLimitSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    times: {
      type: [Date],
      default: [],
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    versionKey: false,
  }
);

registrationLimitSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const RegistrationLimit =
  mongoose.models.RegistrationLimit ||
  mongoose.model(
    "RegistrationLimit",
    registrationLimitSchema
  );

// ==========================================
// GET USER IP
// ==========================================

function getClientIP(req) {
  // Localhost testing

  if (process.env.NODE_ENV === "development") {
    return "127.0.0.1";
  }

  // Production on Vercel

  const ip = req.headers
    .get("x-vercel-forwarded-for")
    ?.trim();

  if (!ip || !isIP(ip)) {
    throw new Error("Unable to identify client IP.");
  }

  return ip;
}

// ==========================================
// CHECK REGISTRATION LIMIT
// ==========================================

export async function checkRegistrationRateLimit(req) {
  const ip = getClientIP(req);

  const secret = process.env.NEXTAUTH_SECRET;

  if (!secret) {
    throw new Error("NEXTAUTH_SECRET is missing.");
  }

  // Store hashed IP instead of the original IP.

  const id = createHmac("sha256", secret)
    .update(`register:${ip}`)
    .digest("hex");

  const now = Date.now();

  const windowStart = new Date(
    now - WINDOW_MS
  );

  try {
    // Allow only three attempts within 15 minutes.

    await RegistrationLimit.updateOne(
      {
        _id: id,

        $or: [
          {
            "times.2": {
              $exists: false,
            },
          },

          {
            "times.2": {
              $lte: windowStart,
            },
          },
        ],
      },

      {
        $push: {
          times: {
            $each: [new Date(now)],
            $sort: -1,
            $slice: 3,
          },
        },

        $max: {
          expiresAt: new Date(
            now + WINDOW_MS
          ),
        },
      },

      {
        upsert: true,
        setDefaultsOnInsert: false,
      }
    );

    return {
      allowed: true,
      retryAfter: 0,
    };
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }

    const record =
      await RegistrationLimit.findById(
        id
      ).lean();

    const oldestAttempt = record?.times?.[2];

    const retryAfter = oldestAttempt
      ? Math.max(
          1,
          Math.ceil(
            (
              new Date(oldestAttempt).getTime() +
              WINDOW_MS -
              Date.now()
            ) / 1000
          )
        )
      : 1;

    const minutes = Math.floor(
      retryAfter / 60
    );

    const seconds = retryAfter % 60;

    return {
      allowed: false,

      retryAfter,

      error:
        `Registration limit reached. Please try again in ` +
        `${minutes} min ${seconds} sec.`,
    };
  }
}