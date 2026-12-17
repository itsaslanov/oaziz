"use client";

import { motion } from "framer-motion";
import { useLanguage } from "@/app/context/LanguageContext";
import { usePortfolioData } from "@/app/context/PortfolioDataContext";
import { sortSocialLinks } from "@/app/utils/socialLinks";

function ArrowUpRightIcon({ size, className }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

// statusLabel switches the eyebrow text, e.g. <Footer statusLabel="Booked" />
export default function Footer({
  email,
  statusLabel,
}) {
  const { locale } = useLanguage();
  const { data } = usePortfolioData();
  const social = sortSocialLinks(data.social);
  const contactEmail = email || data.user?.email || "its.aslanov@gmail.com";
  const isKo = locale === "ko";
  const currentYear = new Date().getFullYear();
  const status = statusLabel ?? (isKo ? "작업 가능" : "Available for work");

  return (
    <motion.footer
      id="contact"
      // px matches the project cards so content lines up with the thumbnails.
      // The last project row's divider closes the list; this space then
      // separates the footer as its own section.
      className="px-4 pt-16 sm:px-6 sm:pt-20"
      initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="type-eyebrow">{status}</p>

          <a
            href={`mailto:${contactEmail}`}
            className="type-section-title mt-3 inline-flex items-center gap-2 rounded-sm leading-tight outline-none transition-opacity duration-150 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-line/20"
          >
            {isKo ? "함께 만들어요" : "Let's build something"}
            <ArrowUpRightIcon size={24} className="shrink-0" />
          </a>
        </div>

        {social.length > 0 && (
          <nav aria-label={isKo ? "소셜 링크" : "Social links"}>
            <ul className="flex flex-wrap items-center gap-x-7">
              {social.map((item) => (
                <li key={item._id}>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-ink-3 outline-none transition-colors duration-150 hover:text-ink focus-visible:text-ink focus-visible:ring-2 focus-visible:ring-line/20"
                  >
                    {item.name}
                    <ArrowUpRightIcon
                      size={12}
                      className="text-ink-5 transition-colors duration-150 group-hover/link:text-ink-4"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      {/* data-back-to-top-avoid: the floating back-to-top button lifts above this row. */}
      <div
        data-back-to-top-avoid
        className="mt-12 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-10"
      >
        <p className="type-meta-secondary">
          © {currentYear} Aziz · Busan
        </p>
        <p className="type-eyebrow">
          {isKo ? "2019년부터" : "Est. 2019"}
        </p>
      </div>
    </motion.footer>
  );
}
