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
// ==========================================
// PASSWORD CHANGED CONFIRMATION EMAIL
// ==========================================

export async function sendPasswordChangedEmail({
  email,
  name,
}) {
  try {
    const mailer = getPasswordResetMailer();

    if (!mailer || !email) {
      console.error("Password confirmation email unavailable.");
      return;
    }

    const firstName = String(name || "")
      .trim()
      .split(/\s+/)[0];

    const greeting = /^[\p{L}\p{M}'’-]{1,40}$/u.test(firstName)
      ? `Hi ${firstName},`
      : "Hello,";

    const websiteUrl =
      "https://qorliqcv-ky4o.vercel.app/forgot-password";

    const changedAt = new Date().toLocaleString("en-GB", {
      timeZone: "UTC",
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const html = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
        </head>

        <body style="
          margin:0;
          padding:0;
          background-color:#f1f5f9;
          font-family:Arial,Helvetica,sans-serif;
        ">

          <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
          >
            <tr>
              <td align="center" style="padding:35px 12px;">

                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  style="
                    max-width:580px;
                    background:#ffffff;
                    border-radius:18px;
                    border:1px solid #e2e8f0;
                  "
                >

                  <!-- HEADER -->

                  <tr>
                    <td style="
                      background:#061747;
                      padding:28px 30px;
                      border-radius:18px 18px 0 0;
                    ">
                      <div style="
                        font-size:26px;
                        font-weight:800;
                        color:#ffffff;
                      ">
                        QORLIQ
                        <span style="color:#62e8cf;">
                          CV
                        </span>
                      </div>
                    </td>
                  </tr>

                  <!-- CONTENT -->

                  <tr>
                    <td style="padding:35px 30px;">

                      <div style="
                        display:inline-block;
                        background:#e6faf5;
                        color:#087f69;
                        padding:8px 14px;
                        border-radius:30px;
                        font-size:12px;
                        font-weight:700;
                        margin-bottom:20px;
                      ">
                        ✓ PASSWORD UPDATED
                      </div>

                      <h1 style="
                        color:#061747;
                        font-size:25px;
                        line-height:1.4;
                        margin:0 0 22px;
                      ">
                        Your password has been changed
                      </h1>

                      <p style="
                        font-size:16px;
                        color:#061747;
                        font-weight:600;
                      ">
                        ${greeting}
                      </p>

                      <p style="
                        font-size:15px;
                        line-height:1.8;
                        color:#475569;
                      ">
                        Your QORLIQ CV account password has
                        been successfully updated.
                      </p>

                      <div style="
                        background:#f8fafc;
                        border:1px solid #e2e8f0;
                        border-radius:12px;
                        padding:18px;
                        margin:24px 0;
                      ">

                        <p style="
                          font-size:12px;
                          color:#64748b;
                          margin:0 0 7px;
                        ">
                          Date and time
                        </p>

                        <strong style="
                          font-size:15px;
                          color:#061747;
                        ">
                          ${changedAt} UTC
                        </strong>

                      </div>

                      <p style="
                        font-size:15px;
                        line-height:1.8;
                        color:#475569;
                      ">
                        If you made this change, no further
                        action is required. You can now sign
                        in using your new password.
                      </p>

                      <div style="
                        background:#fff7ed;
                        border:1px solid #fed7aa;
                        border-radius:12px;
                        padding:20px;
                        margin:24px 0;
                      ">

                        <strong style="
                          font-size:15px;
                          color:#9a3412;
                        ">
                          Didn't change your password?
                        </strong>

                        <p style="
                          font-size:14px;
                          line-height:1.7;
                          color:#9a3412;
                          margin:10px 0 0;
                        ">
                          Please reset your password immediately
                          and contact support to secure your account.
                        </p>

                      </div>

                      <div style="
                        text-align:center;
                        margin:28px 0;
                      ">
                        <a
                          href="${websiteUrl}"
                          style="
                            display:inline-block;
                            background:#62e8cf;
                            color:#061747;
                            padding:15px 30px;
                            border-radius:10px;
                            font-size:15px;
                            font-weight:700;
                            text-decoration:none;
                          "
                        >
                          Secure My Account &rarr;
                        </a>
                      </div>

                      <p style="
                        font-size:15px;
                        line-height:1.7;
                        color:#475569;
                        margin-top:28px;
                      ">
                        Best regards,<br />

                        <strong style="color:#061747;">
                          The QORLIQ CV Team
                        </strong>
                      </p>

                    </td>
                  </tr>

                  <!-- FOOTER -->

                  <tr>
                    <td style="
                      background:#f8fafc;
                      padding:24px;
                      border-top:1px solid #e2e8f0;
                      text-align:center;
                      border-radius:0 0 18px 18px;
                    ">

                      <p style="
                        font-size:12px;
                        line-height:1.7;
                        color:#64748b;
                        margin:0 0 10px;
                      ">
                        This is an automatic security notification
                        regarding your QORLIQ CV account.
                      </p>

                      <p style="
                        font-size:12px;
                        color:#64748b;
                        margin:0;
                      ">
                        © ${new Date().getFullYear()}
                        QORLIQ CV. All rights reserved.
                      </p>

                    </td>
                  </tr>

                </table>

              </td>
            </tr>
          </table>

        </body>
      </html>
    `;

    const { data, error } =
      await mailer.resend.emails.send({
        from: mailer.from,

        to: [email],

        subject:
          "Your QORLIQ CV password has been changed",

        html,

        text: `
${greeting}

Your QORLIQ CV account password has been successfully updated.

Date and time: ${changedAt} UTC

If you made this change, no further action is required.

If you did not make this change, please reset your password immediately and contact support.

Secure your account:
${websiteUrl}

Best regards,
The QORLIQ CV Team
        `,
      });

    if (error || !data?.id) {
      console.error(
        "Password confirmation email failed:",
        error?.name || "UnknownError"
      );

      return;
    }

    console.log(
      "Password confirmation email accepted:",
      data.id
    );
  } catch (error) {
    console.error(
      "Password confirmation email error:",
      error?.name || "UnknownError"
    );
  }
}