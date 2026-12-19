import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb";
import {
  createPasswordResetEmail,
  createPasswordResetToken,
  getPasswordResetMailer,
  getPasswordResetUrl,
  isPasswordResetRateLimited,
  PASSWORD_RESET_MESSAGE,
  PASSWORD_RESET_TTL_MS,
} from "@/lib/passwordReset";
import { isValidEmail } from "@/lib/passwordResetValidation";
import User from "@/models/User";

export const runtime = "nodejs";

export async function POST(request) {
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { success: false, error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const mailer = getPasswordResetMailer();
  const resetUrlConfiguration = getPasswordResetUrl("configuration-check");

  if (!mailer || !resetUrlConfiguration) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Password reset email is not configured. Please contact support.",
      },
      { status: 503 }
    );
  }

  try {
    await connectDB();

    if (
      await isPasswordResetRateLimited(request, {
        email,
        operation: "request",
      })
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many requests. Please try again later.",
        },
        { status: 429 }
      );
    }

    const user = await User.findOne({ email }).select("_id");

    if (user) {
      const { token, tokenHash } = createPasswordResetToken();
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
      const resetUrl = getPasswordResetUrl(token);

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: expiresAt,
          },
        }
      );

      try {
        const emailContent = createPasswordResetEmail(resetUrl);

     const { data, error } = await mailer.resend.emails.send({
  from: mailer.from,
  to: [email],
  subject: emailContent.subject,
  html: emailContent.html,
  text: emailContent.text,
});

if (error || !data?.id) {
  const sendError = new Error("Resend email delivery request failed.");
  sendError.code = error?.name || "RESEND_SEND_FAILED";
  throw sendError;
}

console.log("Password reset email accepted:", data.id);
      } catch (error) {
        await User.updateOne(
          { _id: user._id, passwordResetTokenHash: tokenHash },
          {
            $unset: {
              passwordResetTokenHash: 1,
              passwordResetExpiresAt: 1,
            },
          }
        );

        console.error(
          "Password reset email delivery failed:",
          error?.code || error?.name || "UnknownError"
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: PASSWORD_RESET_MESSAGE,
    });
  } catch (error) {
    console.error(
      "Password reset request failed:",
      error?.code || error?.name || "UnknownError"
    );

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process your request. Please try again later.",
      },
      { status: 500 }
    );
  }
}
