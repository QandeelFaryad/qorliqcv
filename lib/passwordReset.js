import crypto from "node:crypto";
import { Resend } from "resend";

import PasswordResetRateLimit from "@/models/PasswordResetRateLimit";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

export const PASSWORD_RESET_MESSAGE =
  "If an account exists for that email, we’ll send a password reset link shortly.";

export function createPasswordResetToken() {
  const token = crypto.randomBytes(32).toString("base64url");

  return {
    token,
    tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
  };
}

export function hashPasswordResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function hashRateLimitSubject(subject) {
  const secret = process.env.NEXTAUTH_SECRET;

  if (!secret) {
    throw new Error("NEXTAUTH_SECRET is required for password reset rate limiting.");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(subject)
    .digest("hex");
}

async function incrementRateLimit(key, expiresAt) {
  try {
    return await PasswordResetRateLimit.findOneAndUpdate(
      { _id: key },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt },
      },
      { upsert: true, new: true }
    ).lean();
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }

    const record = await PasswordResetRateLimit.findOneAndUpdate(
      { _id: key },
      { $inc: { count: 1 } },
      { new: true }
    ).lean();

    if (!record) {
      throw error;
    }

    return record;
  }
}

export async function isPasswordResetRateLimited(
  request,
  { email = "", operation = "request" } = {}
) {
  const now = Date.now();
  const bucket = Math.floor(now / RATE_LIMIT_WINDOW_MS);
  const expiresAt = new Date((bucket + 2) * RATE_LIMIT_WINDOW_MS);
  const forwardedIp = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const clientIp =
    forwardedIp || request.headers.get("x-real-ip")?.trim() || "unknown";
  const checks = [
    {
      subject: `ip:${clientIp}`,
      limit: operation === "request" ? 5 : 20,
    },
  ];

  if (email) {
    checks.push({
      subject: `email:${email}`,
      limit: 3,
    });
  }

  let allowed = true;

  for (const check of checks) {
    const subjectHash = hashRateLimitSubject(check.subject);
    const key = `${operation}:${bucket}:${subjectHash}`;
    const record = await incrementRateLimit(key, expiresAt);

    if (record.count > check.limit) {
      allowed = false;
    }
  }

  return !allowed;
}

export function getPasswordResetMailer() {
  const apiKey = process.env.RESEND_API?.trim();
  const from = process.env.RESEND_EMAIL?.trim();

  if (!apiKey || !from) {
    console.error("Missing Resend environment variables.");
    return null;
  }

  return {
    from,
    resend: new Resend(apiKey),
  };
}


export function getPasswordResetUrl(token) {
  const baseUrl =
    process.env.NODE_ENV === "development"
      ? "http://localhost:3000"
      : process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
        process.env.NEXTAUTH_URL?.trim();

  if (!baseUrl) {
    console.error("Website URL is missing.");
    return null;
  }

  try {
    const resetUrl = new URL("/reset-password", baseUrl);

    resetUrl.hash = new URLSearchParams({ token }).toString();

    console.log("Reset password page:", resetUrl.origin + resetUrl.pathname);

    return resetUrl.toString();
  } catch {
    console.error("Invalid website URL.");
    return null;
  }
}

export function createPasswordResetEmail(resetUrl) {
  return {
    subject: "Reset your QORLIQ CV password",
    text: [
      "We received a request to reset the password for your QORLIQ CV account.",
      "",
      `Choose a new password using this link (valid for 15 minutes): ${resetUrl}`,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#10203a;max-width:560px;margin:0 auto;padding:32px 20px">
        <h1 style="font-size:24px;margin:0 0 16px">Reset your password</h1>
        <p>We received a request to reset the password for your QORLIQ CV account.</p>
        <p style="margin:28px 0">
          <a href="${resetUrl}" style="display:inline-block;background:#07183f;color:#fff;text-decoration:none;padding:13px 20px;border-radius:8px;font-weight:600">Choose a new password</a>
        </p>
        <p>This link expires in 15 minutes and can only be used once.</p>
        <p>If you did not request a password reset, you can ignore this email. Your password will not change.</p>
      </div>
    `,
  };
}
