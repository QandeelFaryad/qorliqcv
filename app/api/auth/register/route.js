import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { authOptions } from "@/lib/authOptions";

export async function POST(req) {
  try {
    let body;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const name =
      typeof body?.name === "string" ? body.name.trim() : "";

    const email =
      typeof body?.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body?.password === "string" ? body.password : "";

    const confirmPassword =
      typeof body?.confirmPassword === "string"
        ? body.confirmPassword
        : "";

    // Required fields validation
    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "All fields are required.",
        },
        { status: 400 }
      );
    }

    // Email format validation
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

    // Minimum password length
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

    // Uppercase letter validation
    if (!/[A-Z]/.test(password)) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must contain at least one uppercase letter.",
        },
        { status: 400 }
      );
    }

    // Lowercase letter validation
    if (!/[a-z]/.test(password)) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must contain at least one lowercase letter.",
        },
        { status: 400 }
      );
    }

    // Number validation
    if (!/[0-9]/.test(password)) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must contain at least one number.",
        },
        { status: 400 }
      );
    }

    // Confirm password validation
    if (password !== confirmPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "Password and confirm password do not match.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Check existing account
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Account already exists with this email.",
        },
        { status: 409 }
      );
    }

    // Secure password hashing
    const hashedPassword = await bcrypt.hash(password, 10);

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

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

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
        plan: user.plan || user.subscription?.plan || "",
        subscriptionStatus:
          user.subscriptionStatus ||
          user.subscription?.status ||
          "inactive",
        downloadLimit: user.downloadLimit ?? 0,
        downloadUsed: user.downloadUsed ?? 0,
      },
    });
  } catch (error) {
    console.error("Subscription check error:", error);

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