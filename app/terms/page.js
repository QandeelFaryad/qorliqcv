"use client";

import { Suspense, useEffect, useState } from "react";
import TermsConditionsContent from "./TermsConditionsContent";
import Loading from "../loading";

export default function TermsConditionsPage() {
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

      {/* TERMS AND CONDITIONS CONTENT */}

      <div
        className={showLoader ? "invisible" : "visible"}
        inert={showLoader}
      >
        <Suspense fallback={<Loading />}>
          <TermsConditionsContent />
        </Suspense>
      </div>
    </>
  );
}