import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import CV from "@/models/CV";
import User from "@/models/User";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 60;

// ==========================================
// WEBSITE URL
// ==========================================

const DASHBOARD_URL =
  "https://qorliqcv-ky4o.vercel.app/dashboard";

// ==========================================
// DOWNLOAD REMINDER EMAIL
// ==========================================

async function sendCVReminderEmail({
  email,
  cvId,
  expiresAt,
}) {
  const apiKey = process.env.RESEND_API?.trim();

  const senderEmail =
    process.env.RESEND_EMAIL?.trim();

  if (!apiKey || !senderEmail) {
    throw new Error("Resend configuration missing.");
  }

  const expiryDate = new Date(
    expiresAt
  ).toUTCString();

  const html = `
    <!DOCTYPE html>
    <html lang="en">

      <head>
        <meta charset="UTF-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />

        <title>Download your CV</title>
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
                      letter-spacing:1px;
                    ">
                      QORLIQ
                      <span style="color:#62e8cf;">
                        CV
                      </span>
                    </div>

                  </td>
                </tr>

                <!-- MAIN CONTENT -->

                <tr>
                  <td style="padding:35px 30px;">

                    <div style="
                      display:inline-block;
                      background:#fff7ed;
                      color:#c2410c;
                      font-size:12px;
                      font-weight:700;
                      padding:8px 14px;
                      border-radius:30px;
                      margin-bottom:20px;
                    ">
                      DOWNLOAD REMINDER
                    </div>

                    <h1 style="
                      color:#061747;
                      font-size:26px;
                      line-height:1.4;
                      margin:0 0 20px;
                    ">
                      Don't lose your CV
                    </h1>

                    <p style="
                      font-size:16px;
                      font-weight:600;
                      color:#061747;
                    ">
                      Hello,
                    </p>

                    <p style="
                      font-size:15px;
                      line-height:1.8;
                      color:#475569;
                    ">
                      You've saved a CV on QORLIQ CV,
                      but you haven't downloaded it yet.
                    </p>

                    <p style="
                      font-size:15px;
                      line-height:1.8;
                      color:#475569;
                    ">
                      You've already put time and effort
                      into creating your CV. Make sure
                      you keep a copy before it expires.
                    </p>

                    <!-- EXPIRY WARNING -->

                    <div style="
                      background:#fff7ed;
                      border:1px solid #fed7aa;
                      border-radius:14px;
                      padding:22px;
                      margin:25px 0;
                    ">

                      <strong style="
                        font-size:16px;
                        color:#9a3412;
                      ">
                        Your CV will expire soon
                      </strong>

                      <p style="
                        font-size:14px;
                        line-height:1.7;
                        color:#9a3412;
                        margin:12px 0;
                      ">
                        If your CV remains undownloaded,
                        it will be automatically deleted
                        after the following deadline.
                      </p>

                      <div style="
                        font-size:15px;
                        font-weight:700;
                        color:#9a3412;
                      ">
                        ${expiryDate}
                      </div>

                    </div>

                    <!-- BUTTON -->

                    <div style="
                      text-align:center;
                      margin:30px 0;
                    ">

                      <a
                        href="${DASHBOARD_URL}"
                        style="
                          display:inline-block;
                          background:#62e8cf;
                          color:#061747;
                          padding:16px 32px;
                          border-radius:10px;
                          font-size:15px;
                          font-weight:700;
                          text-decoration:none;
                        "
                      >
                        Download My CV &rarr;
                      </a>

                    </div>

                    <p style="
                      font-size:14px;
                      line-height:1.8;
                      color:#64748b;
                    ">
                      Sign in to your dashboard to review
                      your saved CV and complete the download.
                    </p>

                    <p style="
                      font-size:14px;
                      line-height:1.8;
                      color:#64748b;
                    ">
                      If you've already downloaded your CV,
                      you can ignore this reminder.
                    </p>

                    <p style="
                      font-size:15px;
                      line-height:1.8;
                      color:#475569;
                      margin-top:25px;
                    ">
                      We wish you the best of luck
                      with your job search.
                    </p>

                    <p style="
                      font-size:15px;
                      line-height:1.7;
                      color:#475569;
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
                    padding:24px;
                    background:#f8fafc;
                    border-top:1px solid #e2e8f0;
                    text-align:center;
                    border-radius:0 0 18px 18px;
                  ">

                    <p style="
                      font-size:12px;
                      line-height:1.7;
                      color:#64748b;
                      margin:0 0 12px;
                    ">
                      You received this reminder because
                      you saved a CV using your QORLIQ CV account.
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

  const response = await fetch(
    "https://api.resend.com/emails",
    {
      method: "POST",

      headers: {
        Authorization: `Bearer ${apiKey}`,

        "Content-Type": "application/json",

        // Prevent duplicate email delivery requests

        "Idempotency-Key": `cv-reminder/${cvId}`,
      },

      body: JSON.stringify({
        from: senderEmail.includes("<")
          ? senderEmail
          : `QORLIQ CV <${senderEmail}>`,

        to: [email],

        subject:
          "Don't lose your CV – Download it before it expires",

        html,

        text: `
Hello,

Your CV has been saved successfully, but you haven't downloaded it yet.

Please download your CV before ${expiryDate}.

If it remains undownloaded, it will be automatically deleted after this deadline.

Download your CV:
${DASHBOARD_URL}

If you have already downloaded your CV, please ignore this reminder.

Best regards,
The QORLIQ CV Team
        `,
      }),

      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Resend request failed: ${response.status}`
    );
  }

  const result = await response.json();

  if (!result?.id) {
    throw new Error("Email confirmation missing.");
  }

  return result;
}

// ==========================================
// AUTOMATIC CV REMINDER
// ==========================================

export async function GET(request) {
  // Protect cron endpoint

  const cronSecret = process.env.CRON_SECRET;

  const authorization =
    request.headers.get("authorization");

  if (
    !cronSecret ||
    authorization !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Unauthorized.",
      },
      { status: 401 }
    );
  }

  try {
    await connectDB();

    let sent = 0;

    let failed = 0;

    let skipped = 0;

    const stopAt = Date.now() + 40000;

    // Process up to 30 CVs per execution.

    for (
      let i = 0;
      i < 30 && Date.now() < stopAt;
      i++
    ) {
      const now = new Date();

      // ==========================================
      // FIND AND RESERVE ELIGIBLE CV
      // ==========================================

      const cv = await CV.findOneAndUpdate(
        {
          // Only undownloaded CVs

          isdownload: false,

          // Must belong to a user

          user: {
            $ne: null,
          },

          // CV must not be expired

          expiresAt: {
            $gt: now,
          },

          // At least 15 minutes have passed

          reminderAt: {
            $lte: now,
          },

          // Reminder not already sent

          reminderSentAt: null,
        },

        {
          $set: {
            // Temporary reservation.
            // Retry later if sending fails.

            reminderAt: new Date(
              Date.now() + 2 * 60 * 1000
            ),
          },
        },

        {
          new: true,

          sort: {
            reminderAt: 1,
          },

          timestamps: false,
        }
      )
        .select("_id user expiresAt")
        .lean();

      if (!cv) {
        break;
      }

      try {
        // ==========================================
        // GET REGISTERED ACCOUNT EMAIL
        // ==========================================

        const user = await User.findById(
          cv.user
        )
          .select("email")
          .lean();

        if (!user?.email) {
          await CV.updateOne(
            {
              _id: cv._id,
            },
            {
              $unset: {
                reminderAt: 1,
              },
            },
            {
              timestamps: false,
            }
          );

          skipped++;

          continue;
        }

        // ==========================================
        // FINAL DOWNLOAD STATUS CHECK
        // ==========================================

        const stillUndownloaded = await CV.exists({
          _id: cv._id,

          user: cv.user,

          isdownload: false,

          reminderSentAt: null,

          expiresAt: {
            $gt: new Date(),
          },
        });

        if (!stillUndownloaded) {
          skipped++;

          continue;
        }

        // ==========================================
        // SEND EMAIL
        // ==========================================

        await sendCVReminderEmail({
          email: user.email,

          cvId: cv._id.toString(),

          expiresAt: cv.expiresAt,
        });

        // ==========================================
        // MARK REMINDER AS SENT
        // ==========================================

        await CV.updateOne(
          {
            _id: cv._id,
          },

          {
            $set: {
              reminderSentAt: new Date(),
            },

            $unset: {
              reminderAt: 1,
            },
          },

          {
            timestamps: false,
          }
        );

        sent++;
      } catch (error) {
        failed++;

        console.error(
          "CV reminder failed:",
          cv._id.toString(),
          error?.message
        );
      }
    }

    return NextResponse.json(
      {
        success: true,

        message: "CV reminder check completed.",

        sent,

        failed,

        skipped,
      },

      {
        status: 200,

        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error(
      "CV reminder cron error:",
      error?.message
    );

    return NextResponse.json(
      {
        success: false,

        error: "Unable to process CV reminders.",
      },

      {
        status: 500,
      }
    );
  }
}