"use client";

import { Suspense, useEffect, useState } from "react";
import SubscriptionTermsContent from "./SubscriptionTermsContent";
import Loading from "../loading";

export default function SubscriptionTermsPage() {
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

      {/* SUBSCRIPTION TERMS CONTENT */}

      <div
        className={showLoader ? "invisible" : "visible"}
        inert={showLoader}
      >
        <Suspense fallback={<Loading />}>
          <SubscriptionTermsContent />
        </Suspense>
      </div>
    </>
  );
}