"use client";

import { usePathname } from "next/navigation";

import WebsiteHeader from "./WebsiteHeader";
import Footer from "@/components/Footer";

export default function ClientLayout({ children }) {
  const pathname = usePathname();

  /* =========================================================
     ROUTE MATCHING
  ========================================================= */

  const matchesRoute = (route) =>
    pathname === route || pathname.startsWith(`${route}/`);

  /* =========================================================
     HIDE HEADER + FOOTER
  ========================================================= */

  const hideHeaderFooterRoutes = [
    "/cv-builder",
    "/pricing",
    "/checkout",
    "/login",
    "/adfront",
    "/dashboard",
    "/forgot-password",
    "/reset-password",
  ];

  /* =========================================================
     COVER LETTER
     - Header hidden
     - Footer visible
  ========================================================= */

  const hideHeaderOnlyRoutes = [
    "/cover-letter",
  ];

  /* =========================================================
     VISIBILITY
  ========================================================= */

  const hideBoth = hideHeaderFooterRoutes.some(matchesRoute);

  const hideHeaderOnly = hideHeaderOnlyRoutes.some(matchesRoute);

  const showHeader = !hideBoth && !hideHeaderOnly;

  const showFooter = !hideBoth;

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <>
      {/* WEBSITE HEADER */}
      {showHeader && (pathname === "/" ? (
        <div className="hidden sm:contents">
          <WebsiteHeader />
        </div>
      ) : (
        <WebsiteHeader />
      ))}

      {/* PAGE CONTENT */}
      <main className="site-ui min-h-screen">
        {children}
      </main>

      {/* WEBSITE FOOTER */}
      {showFooter && <Footer />}
    </>
  );
}
