import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { ServiceWorkerRegister } from "@/components/sw-register";
import "./globals.css";

// Schriften liegen im Repo (kein Abruf bei Google): läuft offline als PWA und im Build ohne Netz.
const body = localFont({
  src: "./fonts/instrument-sans-latin-wght-normal.woff2",
  variable: "--font-body-src",
  weight: "400 700",
  display: "swap",
});
const display = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/barlow-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/barlow-condensed-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-display-src",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Enduro One 2027", template: "%s · Enduro One 2027" },
  description: "Persönlicher Trainingsplan für die Enduro One Saison 2027",
  applicationName: "Enduro One 2027",
  appleWebApp: { capable: true, title: "Enduro One", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0e1310",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" suppressHydrationWarning className={`${body.variable} ${display.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
