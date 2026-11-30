import type { Metadata } from "next";
import { Lora } from "next/font/google";
import "./globals.css";

// Serif for display titles (font-serif) — self-hosted by next/font, no runtime request to Google
const lora = Lora({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "HL Journal",
  description: "Generative AI Journaling for mental wellness",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lora.variable}>
      <body>{children}</body>
    </html>
  );
}
