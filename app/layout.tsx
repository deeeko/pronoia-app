import type { Metadata, Viewport } from "next";
import { DM_Mono, Nunito, Nunito_Sans, Unbounded } from "next/font/google";
import { ServiceWorkerSync } from "@/components/ui/service-worker-sync";
import { ViewportSync } from "@/components/ui/viewport-sync";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito-sans",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: "800",
  variable: "--font-unbounded",
  display: "swap",
});

const DESCRIPTION =
  "Pronoia is a health and emergency companion: your medical record, your day, and step-by-step first aid built on that record, wherever you are.";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Pronoia: health with foresight",
  description: DESCRIPTION,
  applicationName: "Pronoia",
  manifest: "/manifest.webmanifest",
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  appleWebApp: {
    capable: true,
    title: "Pronoia",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    title: "Pronoia: health with foresight",
    description: DESCRIPTION,
    siteName: "Pronoia",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pronoia: health with foresight",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#004E64",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${nunito.variable} ${nunitoSans.variable} ${dmMono.variable} ${unbounded.variable}`}
    >
      <head>
        {/* Turn on motion before first paint, unless the visitor asked for reduced motion. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')}catch(e){}",
          }}
        />
      </head>
      <body>
        <ViewportSync />
        <ServiceWorkerSync />
        {children}
      </body>
    </html>
  );
}
