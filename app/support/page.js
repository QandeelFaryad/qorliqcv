"use client";

import { Suspense, useEffect, useState } from "react";
import HelpSupportContent from "./HelpSupportContent";
import Loading from "../loading";

export default function HelpSupportPage() {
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

      {/* HELP & SUPPORT PAGE CONTENT */}

      <div
        className={showLoader ? "invisible" : "visible"}
        inert={showLoader}
      >
        <Suspense fallback={<Loading />}>
          <HelpSupportContent />
        </Suspense>
      </div>
    </>
  );
}