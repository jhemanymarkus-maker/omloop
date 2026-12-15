import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { AppStart } from "@/components/AppStart";
import { SectieKleur } from "@/components/SectieKleur";
import { Suspense } from "react";
import { nl } from "@/lib/i18n/nl";
import { themaStartScript } from "@/lib/thema";
import "./globals.css";

// next/font zet de lettertypes bij de build in de app zelf:
// er gaat geen verzoek naar buiten als de app draait.
// Space Grotesk: hetzelfde lettertype als Orbit, voor alle tekst en cijfers (wens 15 dec 2026).
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

export const metadata: Metadata = {
  title: nl.app.naam,
  description: nl.app.omschrijving,
  applicationName: nl.app.naam,
  appleWebApp: { capable: true, title: nl.app.naam, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
    { media: "(prefers-color-scheme: dark)", color: "#050507" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="nl"
      className={grotesk.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themaStartScript }} />
      </head>
      <body>
        {/* Zolang de statusbalk van de telefoon boven de inhoud ligt: een kap, zodat er niets onder de klok schuift. */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-bg" />
        <AppStart />
        <Suspense fallback={null}>
          <SectieKleur />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
