"use client";

import { Suspense, useEffect, useState } from "react";
import CookiePolicyContent from "./CookiePolicyContent";
import Loading from "../loading";

export default function CookiePolicyPage() {
  const [showLoader, setShowLoader] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLoader(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* GLOBAL QORLIQ ANIMATED LOADER */}

      {showLoader && <Loading />}

      {/* COOKIE POLICY PAGE CONTENT */}

      <div
        className={showLoader ? "invisible" : "visible"}
        inert={showLoader}
      >
        <Suspense fallback={<Loading />}>
          <CookiePolicyContent />
        </Suspense>
      </div>
    </>
  );
}