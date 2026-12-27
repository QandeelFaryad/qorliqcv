"use client";

import { Suspense, useEffect, useState } from "react";
import PricingContent from "./priceContent";
import Loading from "../loading";

export default function PricingPage() {
  const [showLoader, setShowLoader] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLoader(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* GLOBAL QORLIQ LOADER */}

      {showLoader && <Loading />}

      {/* PRICING PAGE CONTENT */}

      <div hidden={showLoader}>
        <Suspense fallback={<Loading />}>
          <PricingContent />
        </Suspense>
      </div>
    </>
  );
}