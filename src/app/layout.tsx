import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Home Designer",
  description: "Design your home together: rooms, styling and real items in 3D.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
