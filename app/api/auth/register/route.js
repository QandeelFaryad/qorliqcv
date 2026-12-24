import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { authOptions } from "@/lib/authOptions";
import { sendWelcomeEmail } from "@/lib/welcomeEmail";
import {
  sendEmailOTP,
  verifyEmailOTP,
} from "@/lib/emailOTP";
import { checkRegistrationRateLimit } from "@/lib/registrationRateLimit";

import EmailOTP from "@/models/EmailOTP";



// ==========================================
// REGISTER NEW USER
// ==========================================

export async function POST(req) {
  try {
    let body;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON body.",
        },
        { status: 400 }
      );
    }

    const name =
      typeof body?.name === "string"
        ? body.name.trim()
        : "";

    const email =
      typeof body?.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body?.password === "string"
        ? body.password
        : "";

    const confirmPassword =
      typeof body?.confirmPassword === "string"
        ? body.confirmPassword
        : "";

    // ==========================================
    // REQUIRED FIELDS VALIDATION
    // ==========================================

    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "All fields are required.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // EMAIL VALIDATION
    // ==========================================

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email) || email.length > 254) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // MINIMUM PASSWORD LENGTH
    // ==========================================

    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must be at least 8 characters long.",
        },
        { status: 400 }
      );
    }

    // Prevent bcrypt password truncation

    if (Buffer.byteLength(password, "utf8") > 72) {
      return NextResponse.json(
        {
          success: false,
          error: "Password is too long.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // UPPERCASE VALIDATION
    // ==========================================

    if (!/[A-Z]/.test(password)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Password must contain at least one uppercase letter.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // LOWERCASE VALIDATION
    // ==========================================

    if (!/[a-z]/.test(password)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Password must contain at least one lowercase letter.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // NUMBER VALIDATION
    // ==========================================

    if (!/[0-9]/.test(password)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Password must contain at least one number.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // CONFIRM PASSWORD VALIDATION
    // ==========================================

    if (password !== confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "Password and confirm password do not match.",
        },
        { status: 400 }
      );
    }

    // ==========================================
    // DATABASE CONNECTION
    // ==========================================

    await connectDB();
    // ==========================================
// REGISTRATION RATE LIMIT
// ==========================================

if (body?.action === "send-otp") {
  let isValidResend = false;

  // A resend must belong to an existing
  // verification challenge for this email.

  if (
    typeof body?.challengeId === "string" &&
    body.challengeId.length > 0 &&
    body.challengeId.length <= 100
  ) {
    const existingChallenge =
      await EmailOTP.exists({
        _id: email,
        challengeId: body.challengeId,
      });

    isValidResend = Boolean(
      existingChallenge
    );
  }

  // Count new registration attempts only.

  if (!isValidResend) {
    let registrationLimit;

    try {
      registrationLimit =
        await checkRegistrationRateLimit(req);
    } catch (error) {
      console.error(
        "Registration rate limit error:",
        error?.message
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Registration is temporarily unavailable. Please try again.",
        },
        { status: 503 }
      );
    }

    if (!registrationLimit.allowed) {
      return NextResponse.json(
        {
          success: false,

          code: "REGISTRATION_LIMIT",

          error: registrationLimit.error,

          retryAfter:
            registrationLimit.retryAfter,
        },

        {
          status: 429,

          headers: {
            "Retry-After": String(
              registrationLimit.retryAfter
            ),
          },
        }
      );
    }
  }
}

    // ==========================================
    // CHECK EXISTING ACCOUNT
    // ==========================================

    const existingUser = await User.findOne({
      email,
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Account already exists with this email.",
        },
        { status: 409 }
      );
    }

    // ==========================================
// EMAIL OTP VERIFICATION
// ==========================================

const action = body?.action;

if (
  !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(
    email
  )
) {
  return NextResponse.json(
    {
      success: false,
      error: "Please enter a valid email address.",
    },
    { status: 400 }
  );
}

// ==========================================
// SEND OR RESEND OTP
// ==========================================

if (action === "send-otp") {
  try {
    const result = await sendEmailOTP(email);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          retryAfter: result.retryAfter,
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        verificationRequired: true,
        challengeId: result.challengeId,
        expiresIn: result.expiresIn,
        retryAfter: result.retryAfter,
        message:
          "Verification code sent to your email.",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error:
          "Unable to send verification code. Please try again.",
      },
      { status: 503 }
    );
  }
}

// ==========================================
// BLOCK REGISTRATION WITHOUT OTP
// ==========================================

if (action !== "verify-otp") {
  return NextResponse.json(
    {
      success: false,
      error: "Email verification is required.",
    },
    { status: 400 }
  );
}

// ==========================================
// VERIFY OTP
// ==========================================

const verification = await verifyEmailOTP(
  email,
  body?.challengeId,
  body?.otp
);

if (!verification.success) {
  return NextResponse.json(
    {
      success: false,
      error: verification.error,
    },
    { status: 400 }
  );
}

// OTP verified.
// Existing account creation continues below.

    // ==========================================
    // PASSWORD HASHING
    // ==========================================

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    // ==========================================
    // CREATE NEW USER
    // ==========================================

    const user = await User.create({
      name,
      email,

      password: hashedPassword,

      subscriptionStatus: "inactive",

      plan: "",

      stripeCustomerId: "",

      stripeSubscriptionId: "",

      downloadLimit: 0,

      downloadUsed: 0,
    });

    // ==========================================
    // SEND WELCOME EMAIL
    // ==========================================

    await sendWelcomeEmail({
      name: user.name,
      email: user.email,
    });

    // ==========================================
    // SUCCESS RESPONSE
    // ==========================================

    return NextResponse.json(
      {
        success: true,

        message: "Account created successfully.",

        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
          downloadLimit: user.downloadLimit,
          downloadUsed: user.downloadUsed,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    // Duplicate email error

    if (error?.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          error: "Account already exists with this email.",
        },
        { status: 409 }
      );
    }

    console.error("Register error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to create account.",
      },
      { status: 500 }
    );
  }
}

// ==========================================
// CHECK USER SUBSCRIPTION
// ==========================================

export async function GET() {
  try {
    const session = await getServerSession(
      authOptions
    );

    if (!session?.user?.email) {
      return NextResponse.json(
        {
          success: false,
          active: false,
          error: "Not logged in.",
        },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await User.findOne({
      email: session.user.email.toLowerCase().trim(),
    }).select(
      "name email subscriptionStatus plan subscription downloadLimit downloadUsed"
    );

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          active: false,
          error: "User not found.",
        },
        { status: 404 }
      );
    }

    const active =
      user.subscriptionStatus === "active" ||
      user.subscription?.status === "active";

    return NextResponse.json({
      success: true,

      active,

      user: {
        id: user._id,

        name: user.name,

        email: user.email,

        plan:
          user.plan ||
          user.subscription?.plan ||
          "",

        subscriptionStatus:
          user.subscriptionStatus ||
          user.subscription?.status ||
          "inactive",

        downloadLimit: user.downloadLimit ?? 0,

        downloadUsed: user.downloadUsed ?? 0,
      },
    });
  } catch (error) {
    console.error(
      "Subscription check error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        active: false,
        error: "Unable to check subscription.",
      },
      { status: 500 }
    );
  }
}