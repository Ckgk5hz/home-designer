import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Home Designer", template: "%s · Home Designer" },
  description: "Design your home together: drag in rooms, paint and tile them, furnish them with real finds, and walk through in 3D.",
  applicationName: "Home Designer",
  keywords: ["home design", "interior design", "floor plan", "3D", "couples", "furniture"],
  openGraph: {
    type: "website",
    title: "Home Designer",
    description: "Design your home together, in 3D.",
    siteName: "Home Designer",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Home Designer", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f97316",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
