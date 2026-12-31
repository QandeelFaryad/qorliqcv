const DASHBOARD_URL =
  "https://qorliqcv.com/dashboard";

// ==========================================
// DOWNLOAD REMINDER EMAIL
// ==========================================

export async function sendCVReminderEmail({
  email,
  cvId,
  expiresAt,
}) {
  return sendDocumentReminder({
    email, expiresAt, name: "CV", url: DASHBOARD_URL,
    idempotencyKey: `cv-reminder/${cvId}`, year: new Date().getFullYear(),
  });
}

export function sendCoverLetterEmail({ email, letterId, deadline }) {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.NEXTAUTH_URL?.trim() || DASHBOARD_URL;
  const path = "/cover-letter/preview/" + letterId;
  return sendDocumentReminder({
    email, expiresAt: deadline, name: "Cover Letter",
    url: new URL(path, base).href,
    idempotencyKey: "cover-letter/" + letterId + "/reminder",
    year: new Date(deadline).getUTCFullYear(),
  });
}

async function sendDocumentReminder({ email, expiresAt, name, url, idempotencyKey, year }) {
  const apiKey = process.env.RESEND_API?.trim();

  const senderEmail =
    process.env.RESEND_EMAIL?.trim();

  if (!apiKey || !senderEmail) {
    throw new Error("Resend configuration missing.");
  }

  const expiryDate = new Date(
    expiresAt
  ).toUTCString();

  const message = `Your ${name} has been saved successfully, but you haven't downloaded it yet.

Please download your ${name} before ${expiryDate}.

If it remains undownloaded, it will be automatically deleted after this deadline.

Download your ${name}:`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">

      <head>
        <meta charset="UTF-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />

        <title>Download your ${name}</title>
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
                      ${name === "CV" ? "DOWNLOAD REMINDER" : "DELETION WARNING"}
                    </div>

                    <h1 style="
                      color:#061747;
                      font-size:26px;
                      line-height:1.4;
                      margin:0 0 20px;
                    ">
                      Don't lose your ${name}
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
                      You've saved a ${name} on QORLIQ CV,
                      but you haven't downloaded it yet.
                    </p>

                    <p style="
                      font-size:15px;
                      line-height:1.8;
                      color:#475569;
                    ">
                      You've already put time and effort
                      into creating your ${name}. Make sure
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
                        Your ${name} will expire soon
                      </strong>

                      <p style="
                        font-size:14px;
                        line-height:1.7;
                        color:#9a3412;
                        margin:12px 0;
                      ">
                        If your ${name} remains undownloaded,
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
                        href="${url}"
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
                        Download My ${name} &rarr;
                      </a>

                    </div>

                    <p style="
                      font-size:14px;
                      line-height:1.8;
                      color:#64748b;
                    ">
                      Sign in to your dashboard to review
                      your saved ${name} and complete the download.
                    </p>

                    <p style="
                      font-size:14px;
                      line-height:1.8;
                      color:#64748b;
                    ">
                      If you've already downloaded your ${name},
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
                      you saved a ${name} using your QORLIQ CV account.
                    </p>

                    <p style="
                      font-size:12px;
                      color:#64748b;
                      margin:0;
                    ">
                      © ${year}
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

        "Idempotency-Key": idempotencyKey,
      },

      body: JSON.stringify({
        from: senderEmail.includes("<")
          ? senderEmail
          : `QORLIQ CV <${senderEmail}>`,

        to: [email],

        subject:
          name === "Cover Letter" ? "Download your Cover Letter before automatic deletion" :
          `Don't lose your ${name} – Download it before it expires`,

        html,

        text: `
Hello,

${message}
${url}

If you have already downloaded your ${name}, please ignore this reminder.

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

