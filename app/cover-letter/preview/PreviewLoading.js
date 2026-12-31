"use client";

import { useEffect, useState } from "react";
import Loading from "@/app/loading";

export default function PreviewLoading({ href, failed = false }) {
  const [offline, setOffline] = useState(false);
  const [delayed, setDelayed] = useState(false);

  useEffect(() => {
    const update = () => {
      setOffline(!navigator.onLine);
      if (!navigator.onLine) setDelayed(true);
    };
    update();
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    const timer = setTimeout(() => setDelayed(true), 30000);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);

  if (!failed && !offline && !delayed) return <Loading />;

  return (
    <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center gap-5 bg-background p-6 text-center text-text-primary">
      <p role="alert">
        {offline
          ? "You are offline. Reconnect to load your cover letter."
          : "Could not load the preview. Check your connection and try again."}
      </p>
      <button
        type="button"
        className="cursor-pointer rounded-xl bg-[var(--primary)] px-6 py-3 font-semibold text-white dark:text-[#061747] disabled:opacity-50"
        disabled={offline}
        onClick={() => window.location.assign(href || window.location.href)}
      >
        Try again
      </button>
    </div>
  );
}
