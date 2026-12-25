import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WaFlow SaaS — Multi-Tenant WhatsApp Automation Platform",
  description:
    "Configurable multi-tenant AI & workflow assistant platform with local WhatsApp-style Demo Simulator.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
