import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Nunito } from "next/font/google";
import "./globals.css";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { ViewportSync } from "@/components/ViewportSync";
import { site } from "@/lib/site";

// Fallback display face. The site requests the licensed "Apoc Revelations"
// family first; Instrument Serif keeps the preview close when that font is not
// installed or supplied as a webfont.
const serifFallback = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif-fallback",
  display: "swap",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${site.name} — The professional network for athletes`,
  description:
    "One profile for your stats, film, and goals. Matched with teams, recruiters, and trainers by AI.",
  applicationName: site.name,
  // iPhone home-screen app: full screen, Scout label, cream status bar.
  appleWebApp: {
    capable: true,
    title: site.name,
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
  // iPhone Safari only opens a home-screen app full screen when this exact
  // meta tag is present. Next's appleWebApp emits the generic mobile one.
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint so the product opens in the last chosen theme, dark by
// default, without a light flash.
const themeScript = `(function(){try{var t=localStorage.getItem("scout-theme");var dark=t?t!=="light":true;document.documentElement.classList.toggle("dark",dark);document.documentElement.style.colorScheme=dark?"dark":"light";}catch(e){document.documentElement.classList.add("dark");}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${serifFallback.variable} ${geistSans.variable} ${geistMono.variable} ${nunito.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ServiceWorkerRegister />
        <ViewportSync />
        <OfflineBanner />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
