const CV_BUILDER_URL = "https://qorliqcv-ky4o.vercel.app/cv-builder";

function getBuilderLink() {
  if (!CV_BUILDER_URL) return "";

  try {
    const url = new URL(CV_BUILDER_URL);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      /^(localhost|127\.|\[::1\])/i.test(url.hostname)
    ) {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

export async function sendWelcomeEmail({ email, name }) {
  try {
    const apiKey = process.env.RESEND_API?.trim();
    const senderEmail = process.env.RESEND_EMAIL?.trim();

    if (!apiKey || !senderEmail) {
      console.error(
        "Welcome email skipped. Check RESEND_API and RESEND_EMAIL."
      );
      return;
    }

    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return;
    }

    const link = getBuilderLink();

    const firstName = String(name || "")
      .trim()
      .split(/\s+/)[0];

    const greeting = /^[\p{L}\p{M}'’-]{1,40}$/u.test(firstName)
      ? `Hi ${firstName},`
      : "Hello,";

    const html = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
          <title>Welcome to QORLIQ CV</title>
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
            style="background-color:#f1f5f9;"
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
                    background-color:#ffffff;
                    border-radius:18px;
                    overflow:hidden;
                    border:1px solid #e2e8f0;
                  "
                >

                  <!-- HEADER -->

                  <tr>
                    <td style="
                      background-color:#061747;
                      padding:28px 30px;
                      border-radius:18px 18px 0 0;
                    ">

                      <div style="
                        font-size:26px;
                        font-weight:800;
                        letter-spacing:1px;
                        color:#ffffff;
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
                        background-color:#e6faf5;
                        color:#087f69;
                        font-size:12px;
                        font-weight:700;
                        padding:8px 14px;
                        border-radius:30px;
                        margin-bottom:20px;
                      ">
                        ACCOUNT CREATED SUCCESSFULLY
                      </div>

                      <h1 style="
                        color:#061747;
                        font-size:27px;
                        line-height:1.3;
                        margin:0 0 24px;
                        font-weight:700;
                      ">
                        Welcome to QORLIQ CV!
                      </h1>

                      <p style="
                        color:#061747;
                        font-size:17px;
                        font-weight:600;
                        margin:0 0 15px;
                      ">
                        ${greeting}
                      </p>

                      <p style="
                        font-size:15px;
                        line-height:1.8;
                        color:#475569;
                        margin:0 0 20px;
                      ">
                        Thank you for joining QORLIQ CV.
                        Your account has been successfully created.
                        We're excited to help you take the next
                        step in your career.
                      </p>

                      <p style="
                        font-size:15px;
                        line-height:1.8;
                        color:#475569;
                        margin:0 0 20px;
                      ">
                        Whether you're applying for your first job
                        or preparing for a new opportunity, you can
                        now start building a professional CV that
                        reflects your experience and skills.
                      </p>

                      <!-- FEATURES -->

                      <table
                        role="presentation"
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        style="
                          background-color:#f8fafc;
                          border:1px solid #e2e8f0;
                          border-radius:12px;
                        "
                      >
                        <tr>
                          <td style="padding:22px;">

                            <p style="
                              color:#061747;
                              font-size:16px;
                              font-weight:700;
                              margin:0 0 16px;
                            ">
                              Here's what you can do
                            </p>

                            <p style="
                              color:#475569;
                              font-size:14px;
                              line-height:1.7;
                              margin:0 0 12px;
                            ">
                              <span style="
                                color:#087f69;
                                font-weight:bold;
                              ">✓</span>
                              &nbsp; Explore professional CV templates
                            </p>

                            <p style="
                              color:#475569;
                              font-size:14px;
                              line-height:1.7;
                              margin:0 0 12px;
                            ">
                              <span style="
                                color:#087f69;
                                font-weight:bold;
                              ">✓</span>
                              &nbsp; Improve your content with AI
                            </p>

                            <p style="
                              color:#475569;
                              font-size:14px;
                              line-height:1.7;
                              margin:0 0 12px;
                            ">
                              <span style="
                                color:#087f69;
                                font-weight:bold;
                              ">✓</span>
                              &nbsp; Create an ATS-friendly CV
                            </p>

                            <p style="
                              color:#475569;
                              font-size:14px;
                              line-height:1.7;
                              margin:0;
                            ">
                              <span style="
                                color:#087f69;
                                font-weight:bold;
                              ">✓</span>
                              &nbsp; Manage your CVs from your dashboard
                            </p>

                          </td>
                        </tr>
                      </table>

                      <!-- BUTTON -->

                      ${
                        link
                          ? `
                            <div style="
                              text-align:center;
                              margin:30px 0;
                            ">
                              <a
                                href="${link.replaceAll("&", "&amp;")}"
                                style="
                                  display:inline-block;
                                  background-color:#62e8cf;
                                  color:#061747;
                                  padding:16px 32px;
                                  border-radius:10px;
                                  font-size:15px;
                                  font-weight:700;
                                  text-decoration:none;
                                "
                              >
                                Create My CV &rarr;
                              </a>
                            </div>
                          `
                          : ""
                      }

                      <p style="
                        font-size:15px;
                        line-height:1.8;
                        color:#475569;
                        margin:25px 0 20px;
                      ">
                        We wish you every success in your job search
                        and look forward to being part of your journey.
                      </p>

                      <p style="
                        font-size:15px;
                        line-height:1.7;
                        color:#475569;
                        margin:0;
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
                      padding:24px 30px;
                      background-color:#f8fafc;
                      border-top:1px solid #e2e8f0;
                      text-align:center;
                      border-radius:0 0 18px 18px;
                    ">

                      <p style="
                        font-size:12px;
                        color:#64748b;
                        line-height:1.7;
                        margin:0 0 12px;
                      ">
                        You received this email because a QORLIQ CV
                        account was created using your email address.
                        If this wasn't you, you can ignore this email.
                      </p>

                      <p style="
                        font-size:12px;
                        color:#64748b;
                        margin:0;
                      ">
                        © ${new Date().getFullYear()} QORLIQ CV.
                        All rights reserved.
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
        },

        body: JSON.stringify({
          from: senderEmail.includes("<")
            ? senderEmail
            : `QORLIQ CV <${senderEmail}>`,

          to: [email],

          subject: "Welcome to QORLIQ CV!",

          html,

          text: `
${greeting}

Welcome to QORLIQ CV!

Your account has been successfully created.

You can now explore professional CV templates, improve your content with AI and start creating your CV.

${link ? `Create your CV: ${link}` : ""}

Best regards,
The QORLIQ CV Team
          `,
        }),

        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) {
      console.error(
        "Welcome email rejected by Resend:",
        response.status
      );

      return;
    }

    console.log("Welcome email accepted by Resend.");
  } catch (error) {
    console.error(
      "Welcome email failed:",
      error?.message
    );
  }
}