import type { Metadata } from "next";
import { Anton, DM_Sans } from "next/font/google";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Comuni — Multi-Tenant WhatsApp Automation Platform",
  description:
    "Set up each business once: isolated knowledge, tone, workflows, and live human takeover. Test every conversation in the Phase 1 Demo Simulator before Phase 2 Cloud API.",
  openGraph: {
    title: "Comuni — Replies On. Humans In Charge.",
    description:
      "Multi-tenant WhatsApp automation platform with isolated business workspaces, grounded AI, deterministic workflows, and live human takeover.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Comuni — Replies On. Humans In Charge.",
    description:
      "Configure isolated business workspaces and test every reply in the Phase 1 Demo Simulator.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${anton.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#FBEFE6] text-[#2B1233]">{children}</body>
    </html>
  );
}
