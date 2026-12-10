import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { HideScrollbar } from "@/components/hide-scrollbar";
import { VercelAnalytics } from "@/components/vercel-analytics";
import {
  defaultShareImage,
  siteDescription as description,
  siteName,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-dm-sans",
});

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: siteName,
    template: `%s · ${siteName}`,
  },
  description,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName,
    title: siteName,
    description,
    images: [defaultShareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description,
    images: [defaultShareImage.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf6ef",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#icerik"
          className="sr-only z-[100] rounded-full bg-espresso px-4 py-2 text-sm text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          İçeriğe geç
        </a>
        <HideScrollbar />
        {children}
        <VercelAnalytics />
      </body>
    </html>
  );
}
