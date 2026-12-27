"use client";

import { Suspense, useEffect, useState } from "react";
import PrivacyPolicyContent from "./PrivacyPolicyContent";
import Loading from "../loading";

export default function PrivacyPolicyPage() {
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

      {/* PRIVACY POLICY PAGE CONTENT */}

      <div
        className={showLoader ? "invisible" : "visible"}
        inert={showLoader}
      >
        <Suspense fallback={<Loading />}>
          <PrivacyPolicyContent />
        </Suspense>
      </div>
    </>
  );
}