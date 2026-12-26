"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building,
  Bot,
  BookOpen,
  GitBranch,
  Inbox,
  Users,
  BarChart3,
  Settings,
  Smartphone,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function BusinessShell({
  businessName,
  businessSlug,
  userName,
  userEmail,
  effectiveRole,
  isSupportMode,
  children,
}: {
  businessName: string;
  businessSlug: string;
  userName: string;
  userEmail: string;
  effectiveRole: string;
  isSupportMode: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const base = `/app/${businessSlug}`;
  const navItems = [
    { href: `${base}/dashboard`, label: "Dashboard", icon: LayoutDashboard },
    { href: `${base}/inbox`, label: "Inbox", icon: Inbox },
    { href: `${base}/knowledge`, label: "Knowledge Base", icon: BookOpen },
    { href: `${base}/bot-settings`, label: "Bot Settings", icon: Bot },
    { href: `${base}/workflows`, label: "Workflows", icon: GitBranch },
    { href: `${base}/contacts`, label: "Contacts & Leads", icon: Users },
    { href: `${base}/analytics`, label: "Analytics", icon: BarChart3 },
    { href: `${base}/setup`, label: "Business Setup", icon: Building },
    { href: `${base}/settings`, label: "Team & Channel", icon: Settings },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FBEFE6] text-[#2B1233]">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#2B1233] px-4 py-3">
        <div className="min-w-0">
          <div className="font-bold text-sm truncate">{businessName}</div>
          <div className="text-[11px] font-bold uppercase text-[#FF7A2F]">
            Demo / Simulator
          </div>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="p-1.5 rounded-[6px] border-2 border-[#FBEFE6] text-[#FBEFE6]"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          "lg:w-64 lg:flex lg:flex-col bg-[#2B1233] text-[#FBEFE6] border-b-2 lg:border-b-0 lg:border-r-2 border-[#2B1233] shrink-0",
          mobileOpen ? "flex flex-col" : "hidden"
        )}
      >
        <div className="hidden lg:block px-5 py-4 border-b-2 border-[#FBEFE6]/20">
          <div className="font-bold text-base text-[#FBEFE6] truncate">{businessName}</div>
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            <Badge variant="warning">Demo / Simulator</Badge>
            <Badge variant="success">
              {effectiveRole === "SUPER_ADMIN_SUPPORT" ? "Support" : effectiveRole}
            </Badge>
          </div>
        </div>

        <div className="px-3 pt-3">
          <Link
            href={`/demo/${businessSlug}`}
            target="_blank"
            className="flex items-center justify-center gap-2 w-full rounded-[6px] border-2 border-[#2B1233] bg-[#FF7A2F] text-[#2B1233] shadow-[3px_3px_0_#FBEFE6] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#FBEFE6] text-xs font-bold px-3 py-2 transition-all"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Open Chat Simulator
          </Link>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-[6px] border-2 px-3 py-2 text-sm font-bold transition-colors",
                  active
                    ? "bg-[#B9A5F0] border-[#2B1233] text-[#2B1233]"
                    : "border-transparent text-[#FBEFE6] hover:border-[#FBEFE6]/40 hover:bg-[#FBEFE6]/10"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t-2 border-[#FBEFE6]/20 space-y-2.5">
          {isSupportMode && (
            <Link
              href="/super-admin/businesses"
              className="flex items-center gap-1.5 text-xs font-bold text-[#FF7A2F] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Super Admin
            </Link>
          )}
          <div className="text-xs">
            <div className="font-bold text-[#FBEFE6] truncate">{userName}</div>
            <div className="text-[#B9A5F0] truncate">{userEmail}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-start gap-2 rounded-[6px] border-2 border-[#FBEFE6]/50 px-3 py-2 text-xs font-bold text-[#FBEFE6] hover:bg-[#FBEFE6] hover:text-[#2B1233] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 bg-[#FBEFE6]">
        {isSupportMode && (
          <div className="bg-[#B9A5F0] border-b-2 border-[#2B1233] px-4 py-2 text-xs font-bold text-[#2B1233] flex items-center justify-between gap-2">
            <span>
              Support Mode: Viewing workspace for {businessName} as Super Admin (audited).
            </span>
            <Link href="/super-admin/businesses" className="underline">
              Exit Support Mode
            </Link>
          </div>
        )}
        <div className="max-w-7xl mx-auto p-5 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
