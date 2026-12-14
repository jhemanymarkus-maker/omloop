import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { AppStart } from "@/components/AppStart";
import { nl } from "@/lib/i18n/nl";
import { themaStartScript } from "@/lib/thema";
import "./globals.css";

// next/font zet de lettertypes bij de build in de app zelf:
// er gaat geen verzoek naar buiten als de app draait.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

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
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0c" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="nl"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themaStartScript }} />
      </head>
      <body>
        <AppStart />
        {children}
      </body>
    </html>
  );
}
