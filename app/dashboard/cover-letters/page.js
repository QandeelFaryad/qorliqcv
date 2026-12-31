"use client";

import LetterDownload, { LetterDownloadProvider } from "@/components/customer-dashboard/LetterDownload";
import "@/app/cover-letter/create/cover-letter-create.css";
import DocumentWorkspace from "@/components/customer-dashboard/DocumentWorkspace";

const coverLetters = {
  singular: "Cover Letter",
  plural: "Cover Letters",
  api: "/api/cover-letters",
  createHref: "/cover-letter",
  description: "Edit your saved Cover Letters, preview the finished documents, or delete letters you no longer need.",
  records: data => data.letters,
  editHref: letter => "/cover-letter/create?edit=" + encodeURIComponent(letter.id),
  previewHref: id => "/cover-letter/preview/" + encodeURIComponent(id),
  deleteOptions: id => ({ url: "/api/cover-letters/" + encodeURIComponent(id) }),
};

export default function MyCoverLettersPage() {
  return (
    <LetterDownloadProvider>
      <DocumentWorkspace workspace={coverLetters} DownloadPDF={LetterDownload} />
    </LetterDownloadProvider>
  );
}
