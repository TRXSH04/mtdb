import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "mtdb — Cleaner MonkeyType Stats Dashboard",
  description:
    "A cleaner, faster MonkeyType analytics dashboard with PB matrix, learning curves, activity heatmap, WPM distribution, 188 official themes, custom theme editor, presets, and the Esc command line.",
  metadataBase: new URL("https://mt-db.vercel.app"),
  openGraph: {
    title: "mtdb — Cleaner MonkeyType Stats Dashboard",
    description:
      "Track your MonkeyType progress with a clean PB matrix, learning curves, activity heatmap, WPM histogram, 188 themes, and the Esc command line. Stored privately in your browser.",
    url: "https://mt-db.vercel.app",
    siteName: "mtdb",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "mtdb — Cleaner MonkeyType Stats Dashboard",
    description:
      "A cleaner MonkeyType stats dashboard with PB matrix, learning curves, 188 themes & Esc command line.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Lexend+Deca:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Roboto+Mono:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500;600;700&family=Ubuntu+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
