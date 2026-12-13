import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Family Blog Space",
  description: "Our home-hosted family blog, diary & creative studio",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
