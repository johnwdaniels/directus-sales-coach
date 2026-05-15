import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { TopNav } from "@/components/TopNav";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

const defaultTitle = "Directus Sales Coach";
const defaultDescription =
  "Internal sales practice for Directus — five ICP voice personas, live cold-calls, and Claude coaching on what closes deals.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s · Directus Sales Coach",
  },
  description: defaultDescription,
  openGraph: {
    title: defaultTitle,
    description: defaultDescription,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body
        className={`${GeistSans.className} flex min-h-full flex-col antialiased`}
      >
        <TopNav />
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 md:py-14">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
