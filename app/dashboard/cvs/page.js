"use client";

import DocumentWorkspace from "@/components/customer-dashboard/DocumentWorkspace";
import DownloadPDF, {
  DownloadProvider,
} from "@/app/cv-builder/success/DownloadPDF";
import CVTemplateRenderer from "@/app/cv-builder/success/CVTemplateRenderer";

export default function MyCVsPage() {
  return (
    <DownloadProvider
      dashboard
      renderPreview={(cv) => (
        <CVTemplateRenderer cv={cv} />
      )}
    >
      <DocumentWorkspace DownloadPDF={DownloadPDF} />
    </DownloadProvider>
  );
}
