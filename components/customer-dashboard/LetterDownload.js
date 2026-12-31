"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { letterCheckout } from "@/lib/letterPlan";
import DownloadNotification from "@/app/cv-builder/success/DownloadNotification";
import { checkLetterDownload, downloadLetter } from "@/app/cover-letter/preview/[id]/downloadLetter";

const LetterContext = createContext(null);

export function LetterDownloadProvider({ children }) {
  const router = useRouter();
  const lock = useRef(false);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const dismiss = useCallback(() => setNotice(null), []);

  async function download(id) {
    if (lock.current) return;
    lock.current = true;
    setBusyId(id);
    setNotice(null);
    try {
      const access = await checkLetterDownload(id);
      if (!access.paid) {
        router.push(letterCheckout(id, access.order));
        return;
      }
      const response = await fetch("/api/cover-letters/" + encodeURIComponent(id), {
        cache: "no-store", signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error("Saved letter unavailable");
      const letter = await response.json();
      await downloadLetter(id, access, "pdf", letter.revision, async () => {
        const { savedSnapshot } = await import("@/app/cover-letter/preview/[id]/letterPdf");
        return savedSnapshot(letter);
      });
      setNotice({ id: Date.now(), message: "Cover Letter PDF downloaded.", tone: "success" });
    } catch (error) {
      if (error.name !== "AbortError") {
        setNotice({
          id: Date.now(), tone: "error",
          message: error.downloadMessage || "Could not download the Cover Letter. Refresh and try again.",
        });
      }
    } finally {
      lock.current = false;
      setBusyId(null);
    }
  }

  return (
    <LetterContext.Provider value={{ busyId, download }}>
      {children}
      <DownloadNotification notice={notice} onDismiss={dismiss} />
    </LetterContext.Provider>
  );
}

export default function LetterDownload({ cvId: id, children, ...props }) {
  const { busyId, download } = useContext(LetterContext);
  return (
    <button {...props} type="button" disabled={Boolean(busyId)}
      aria-busy={busyId === id} onClick={() => download(id)}>
      {busyId === id ? <LoaderCircle size={17} className="animate-spin" /> : children}
    </button>
  );
}
