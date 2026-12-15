import localFont from "next/font/local";
import "./globals.css";
import TopLoader from "./components/TopLoader";
import IntroLoader, { INTRO_SCRIPT } from "./components/IntroLoader";
import { LanguageProvider } from "./context/LanguageContext";
import { LoaderProvider } from '@/app/context/LoaderContext';
import ClientEffects from "./components/ClientEffects";

// Fonts are bundled in app/fonts (SIL Open Font License) instead of being
// fetched from Google at build time, so the build never depends on the
// network.
const openSans = localFont({
  variable: "--font-open-sans",
  display: "swap",
  src: [
    { path: "./fonts/open-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/open-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/open-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
});

// Thin weights: the loader's counter, the hero name and big titles.
const inter = localFont({
  variable: "--font-inter",
  display: "swap",
  src: [
    { path: "./fonts/inter-latin-200-normal.woff2", weight: "200", style: "normal" },
    { path: "./fonts/inter-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "./fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
  ],
});

export const metadata = {
  title: "OAZIZ.CC / PORTFOLIO",
  icons: {
    icon: [
      {
        url: "/icon.png",
        sizes: "4x4",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: INTRO_SCRIPT sets data-intro attributes on
    // <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body
        className={`${openSans.variable} ${inter.variable} antialiased`}
      >
        <IntroLoader />
        <div className="site-grid-background" aria-hidden="true" />
        {/* intro-page: fades/slides in as the loading screen leaves (globals.css). */}
        <div className="intro-page relative z-10">
          <LoaderProvider>
            <LanguageProvider>
              <TopLoader />
              <ClientEffects />
              {children}
            </LanguageProvider>
          </LoaderProvider>
        </div>
      </body>
    </html>
  );
}
