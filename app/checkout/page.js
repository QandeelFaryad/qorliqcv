"use client";

import { Suspense, useEffect, useState } from "react";
import CheckoutContent from "./CheckoutContent";
import Loading from "../loading";

export default function CheckoutPage() {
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

      {/* CHECKOUT PAGE CONTENT */}

      <div
        className={showLoader ? "invisible" : "visible"}
        inert={showLoader}
      >
        <Suspense fallback={<Loading />}>
          <CheckoutContent />
        </Suspense>
      </div>
    </>
  );
}