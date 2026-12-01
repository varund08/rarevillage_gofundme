import type { Metadata } from "next";
import { Fira_Sans, PT_Sans } from "next/font/google";
import "./globals.css";

// Rare Village's own type: Fira Sans for headings, PT Sans for body.
const display = Fira_Sans({ subsets: ["latin"], variable: "--font-display", weight: ["400", "500", "600", "700"], style: ["normal", "italic"] });
const body = PT_Sans({ subsets: ["latin"], variable: "--font-body", weight: ["400", "700"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Rare Village Giving", template: "%s · Rare Village Giving" },
  description: "Give directly to families in the Rare Village community fighting rare disease. Every dollar tracked, every invoice visible.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
