"use client";

import { Suspense, useEffect, useState } from "react";
import LoginContent from "./LoginContent";
import Loading from "../loading";

export default function LoginPage() {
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

      {/* LOGIN PAGE CONTENT */}

      <div hidden={showLoader}>
        <Suspense fallback={<Loading />}>
          <LoginContent />
        </Suspense>
      </div>
    </>
  );
}