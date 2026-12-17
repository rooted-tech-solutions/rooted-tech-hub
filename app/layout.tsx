import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted copies of the Google Fonts files (latin subset) so the build
// never has to reach Google: a bad response from Google Fonts once failed a
// production build. dm-sans-latin.woff2 is variable and covers weights 300–700.
const dmSans = localFont({
  src: [{ path: "./fonts/dm-sans-latin.woff2", weight: "300 700", style: "normal" }],
  variable: "--font-dm-sans",
});
const dmMono = localFont({
  src: [
    { path: "./fonts/dm-mono-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/dm-mono-500-latin.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-dm-mono",
});

export const metadata: Metadata = {
  title: "Rooted Tech Hub",
  description: "Business management for Rooted Tech Solutions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${dmMono.variable} ${dmSans.className} antialiased`}>{children}</body>
    </html>
  );
}
