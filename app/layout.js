import "./globals.css";

import Providers from "./providers";
import ClientLayout from "@/components/ClientLayout";

import { Rubik, Instrument_Serif } from "next/font/google";
import { GoogleTagManager } from "@next/third-parties/google";

/* =========================================
   PRIMARY FONT — RUBIK
========================================= */

const rubik = Rubik({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-rubik",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

/* =========================================
   EDITORIAL FONT — INSTRUMENT SERIF
========================================= */

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-instrument-serif",
});

/* =========================================
   GOOGLE TAG MANAGER
========================================= */

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim();

/* =========================================
   SEO METADATA
========================================= */

export const metadata = {
  title: "QORLIQ CV – Build a Professional ATS-Friendly CV in Minutes",
  description:
    "Build a professional ATS-friendly CV in minutes with QORLIQ CV. Explore modern templates, AI-powered writing assistance and download your CV in PDF, DOCX or JPEG.",
};

/* =========================================
   ROOT LAYOUT
========================================= */

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
    >
      <head>
        {/* =====================================
            THEME INITIALIZATION
            DEFAULT LIGHT MODE
        ===================================== */}

        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var root = document.documentElement;

                  var savedTheme =
                    localStorage.getItem("qorliq-theme");

                  var theme =
                    savedTheme === "dark"
                      ? "dark"
                      : "light";

                  root.classList.toggle(
                    "dark",
                    theme === "dark"
                  );

                  root.setAttribute(
                    "data-theme",
                    theme
                  );

                } catch (error) {
                  document.documentElement.classList.remove(
                    "dark"
                  );

                  document.documentElement.setAttribute(
                    "data-theme",
                    "light"
                  );
                }
              })();
            `,
          }}
        />
      </head>

      {/* =====================================
          GOOGLE TAG MANAGER
      ===================================== */}

      {GTM_ID && <GoogleTagManager gtmId={GTM_ID} />}

      {/* =====================================
          WEBSITE BODY
      ===================================== */}

      <body
        className={`
          ${rubik.variable}
          ${instrumentSerif.variable}
          font-sans
          antialiased
        `}
      >
        <Providers>
          <ClientLayout>
            {children}
          </ClientLayout>
        </Providers>
      </body>
    </html>
  );
}