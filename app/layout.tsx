import type { Metadata, Viewport } from "next";
import { brand } from "@/lib/brand";
import { business } from "@/lib/business/profile";
import { themeInitScript } from "@/components/a1z/theme";
import "./globals.css";
import "@/components/layeredfx/layeredfx.css";
import "@/components/layeredfx/frontend.css";

const title = `${business.name} | Certified XPEL Window Film`;
const description = `${business.headline} Automotive, residential and commercial window tint in Mesa and Queen Creek.`;
const allowIndexing = process.env.ALLOW_INDEXING === "true";
export const metadata: Metadata = {
  metadataBase: new URL(business.website),
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: brand.app, type: "image/svg+xml" }, { url: brand.favicon.light, type: "image/png" }], apple: "/icons/icon-192.png" },
  title,
  description,
  // No default canonical: each page must not claim "/" as its main URL.
  robots: { index: allowIndexing, follow: allowIndexing },
  openGraph: { title, description: business.headline, type: "website", images: [{ url: "/images/social-card.png", width: 1200, height: 630, alt: `${business.name}: ${business.headline}` }] },
};
export const viewport: Viewport = { themeColor: "#0b0c0e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The inline script applies a saved light theme before paint, so React must not warn about the attribute.
  return (
    <html lang="en" data-frontend-theme="dark" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {children}
      </body>
    </html>
  );
}
