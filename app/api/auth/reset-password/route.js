import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb";
import {
  hashPasswordResetToken,
  isPasswordResetRateLimited,
  sendPasswordChangedEmail,
} from "@/lib/passwordReset";
import { getPasswordValidationError } from "@/lib/passwordResetValidation";
import User from "@/models/User";

export const runtime = "nodejs";

export async function POST(request) {
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request. Please try again." },
      { status: 400 }
    );
  }

  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!token || token.length > 128) {
    return NextResponse.json(
      {
        success: false,
        error: "This reset link is invalid or has expired. Request a new one.",
      },
      { status: 400 }
    );
  }

  const passwordError = getPasswordValidationError(password);

  if (passwordError) {
    return NextResponse.json(
      { success: false, error: passwordError },
      { status: 400 }
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { success: false, error: "Your passwords do not match." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    if (
      await isPasswordResetRateLimited(request, {
        operation: "reset",
      })
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many attempts. Please try again later.",
        },
        { status: 429 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.findOneAndUpdate(
      {
        passwordResetTokenHash: hashPasswordResetToken(token),
        passwordResetExpiresAt: { $gt: new Date() },
      },
      {
        $set: { password: passwordHash },
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1,
        },
      },
      { new: true, runValidators: true }
).select("_id name email");

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "This reset link is invalid or has expired. Request a new one.",
        },
        { status: 400 }
      );
    }
// ==========================================
// SEND PASSWORD CHANGED CONFIRMATION EMAIL
// ==========================================

await sendPasswordChangedEmail({
  name: user.name,
  email: user.email,
});

return NextResponse.json({
  success: true,
  message: "Your password has been updated. You can now sign in.",
});
  } catch (error) {
    console.error(
      "Password reset failed:",
      error?.code || error?.name || "UnknownError"
    );

    return NextResponse.json(
      {
        success: false,
        error: "Unable to reset your password. Please try again later.",
      },
      { status: 500 }
    );
  }
}
