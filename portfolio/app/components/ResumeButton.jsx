"use client";

import { getResumeDownloadHref } from "@/app/utils/resumeDownload";

export default function ResumeButton({ href, label = "Download Resume" }) {
  const downloadHref = getResumeDownloadHref(href);

  return (
    <a
      href={downloadHref}
      type="application/pdf"
      download="Azizbek-Aslanov-Resume.pdf"
      className="inline-flex h-12 w-full select-none items-center justify-center rounded-full bg-cta px-5 text-[14px] font-medium text-cta-ink transition-colors duration-200 ease-out hover:bg-cta-hover active:bg-cta-active focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-line/50 sm:w-auto"
    >
      {label}
    </a>
  );
}
