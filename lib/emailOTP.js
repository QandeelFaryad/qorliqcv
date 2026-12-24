import {
  randomInt,
  randomUUID,
  createHmac,
} from "node:crypto";

import EmailOTP from "@/models/EmailOTP";

// ==========================================
// OTP HASH
// ==========================================

function createOTPHash(email, challengeId, otp) {
  const secret = process.env.NEXTAUTH_SECRET;

  if (!secret) {
    throw new Error("NEXTAUTH_SECRET is missing.");
  }

  return createHmac("sha256", secret)
    .update(JSON.stringify([email, challengeId, otp]))
    .digest("hex");
}

// ==========================================
// SEND OTP
// ==========================================

export async function sendEmailOTP(email) {
  const apiKey = process.env.RESEND_API?.trim();

  const senderEmail =
    process.env.RESEND_EMAIL?.trim();

  if (!apiKey || !senderEmail) {
    throw new Error("Email configuration missing.");
  }

  const otp = randomInt(100000, 1000000).toString();

  const challengeId = randomUUID();

  const otpHash = createOTPHash(
    email,
    challengeId,
    otp
  );

  const now = new Date();

  const expiresAt = new Date(
    Date.now() + 5 * 60 * 1000
  );

  const resendAt = new Date(
    Date.now() + 60 * 1000
  );

  // Server-side resend protection

  try {
    await EmailOTP.findOneAndUpdate(
      {
        _id: email,
        resendAt: { $lte: now },
      },
      {
        $set: {
          challengeId,
          otpHash,
          attempts: 0,
          expiresAt,
          resendAt,
        },
      },
      {
        upsert: true,
        new: true,
      }
    );
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await EmailOTP.findById(
        email
      ).lean();

      const retryAfter = Math.max(
        1,
        Math.ceil(
          (
            new Date(
              existing?.resendAt || Date.now()
            ).getTime() - Date.now()
          ) / 1000
        )
      );

      return {
        success: false,
        retryAfter,
        error: `Please wait ${retryAfter} seconds before requesting another code.`,
      };
    }

    throw error;
  }

  // ==========================================
  // EMAIL DESIGN
  // ==========================================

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
        background:#f1f5f9;
        font-family:Arial,Helvetica,sans-serif;
      ">

        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
        >
          <tr>
            <td align="center" style="padding:32px 12px;">

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="
                  max-width:560px;
                  background:#ffffff;
                  border-radius:18px;
                  border:1px solid #e2e8f0;
                "
              >

                <tr>
                  <td style="
                    background:#061747;
                    padding:28px;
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

                <tr>
                  <td style="
                    padding:35px 25px;
                    text-align:center;
                  ">

                    <h1 style="
                      color:#061747;
                      font-size:25px;
                      margin:0 0 15px;
                    ">
                      Verify your email
                    </h1>

                    <p style="
                      font-size:15px;
                      color:#475569;
                      line-height:1.7;
                    ">
                      You're almost ready to start building
                      your professional CV.
                    </p>

                    <p style="
                      font-size:15px;
                      color:#475569;
                      line-height:1.7;
                    ">
                      Enter the verification code below
                      to complete your registration.
                    </p>

                    <div style="
                      background:#e8faf7;
                      border:1px solid #a7f3e0;
                      border-radius:14px;
                      padding:24px 8px;
                      margin:28px 0;
                    ">

                      <div style="
                        font-size:34px;
                        font-weight:800;
                        letter-spacing:7px;
                        color:#061747;
                      ">
                        ${otp}
                      </div>

                    </div>

                    <p style="
                      font-size:14px;
                      color:#475569;
                    ">
                      This code expires in
                      <strong>5 minutes.</strong>
                    </p>

                    <p style="
                      font-size:13px;
                      color:#64748b;
                      line-height:1.7;
                      margin-top:25px;
                    ">
                      Never share this verification code
                      with anyone.
                    </p>

                    <p style="
                      font-size:13px;
                      color:#64748b;
                      line-height:1.7;
                    ">
                      If you didn't request this code,
                      you can safely ignore this email.
                    </p>

                  </td>
                </tr>

                <tr>
                  <td style="
                    padding:22px;
                    text-align:center;
                    background:#f8fafc;
                    border-top:1px solid #e2e8f0;
                    border-radius:0 0 18px 18px;
                    font-size:12px;
                    color:#64748b;
                  ">
                    © ${new Date().getFullYear()}
                    QORLIQ CV. All rights reserved.
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>

      </body>
    </html>
  `;

  try {
    const response = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          from: senderEmail.includes("<")
            ? senderEmail
            : `QORLIQ CV <${senderEmail}>`,

          to: [email],

          subject: "Verify your email – QORLIQ CV",

          html,

          text: `Your QORLIQ CV verification code is ${otp}. This code expires in 5 minutes. Never share it with anyone.`,
        }),

        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      throw new Error("OTP delivery failed.");
    }

    return {
      success: true,
      challengeId,
      expiresIn: 300,
      retryAfter: 60,
    };
  } catch (error) {
    // Invalidate undelivered OTP.

    await EmailOTP.deleteOne({
      _id: email,
      challengeId,
    });

    throw error;
  }
}

// ==========================================
// VERIFY OTP
// ==========================================

export async function verifyEmailOTP(
  email,
  challengeId,
  otp
) {
  if (
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp) ||
    typeof challengeId !== "string" ||
    !challengeId ||
    challengeId.length > 100
  ) {
    return {
      success: false,
      error: "Please enter a valid six-digit code.",
    };
  }

  const otpHash = createOTPHash(
    email,
    challengeId,
    otp
  );

  // Correct OTP is consumed atomically.

  const verified = await EmailOTP.findOneAndDelete({
    _id: email,
    challengeId,
    otpHash,
    expiresAt: { $gt: new Date() },
    attempts: { $lt: 5 },
  });

  if (verified) {
    return {
      success: true,
    };
  }

  // Count incorrect attempts.

  const failed = await EmailOTP.findOneAndUpdate(
    {
      _id: email,
      challengeId,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 },
      otpHash: { $ne: otpHash },
    },
    {
      $inc: {
        attempts: 1,
      },
    },
    {
      new: true,
    }
  );

  if (!failed || failed.attempts >= 5) {
    return {
      success: false,
      error:
        "Code expired or attempt limit reached. Request a new code.",
    };
  }

  return {
    success: false,
    error: `Incorrect code. ${
      5 - failed.attempts
    } attempts remaining.`,
  };
}