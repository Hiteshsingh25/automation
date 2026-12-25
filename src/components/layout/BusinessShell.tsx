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
import { Button } from "@/components/ui/button";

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
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <div className="min-w-0">
          <div className="font-semibold text-sm text-slate-900 truncate">{businessName}</div>
          <div className="text-[11px] text-emerald-700 font-medium">Demo / Simulator</div>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="p-1.5 rounded-md hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          "lg:w-64 lg:flex lg:flex-col bg-white border-r border-slate-200 shrink-0",
          mobileOpen ? "flex flex-col" : "hidden"
        )}
      >
        <div className="hidden lg:block px-5 py-4 border-b border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-sm text-slate-900 truncate">{businessName}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
            <Badge variant="warning">Demo / Simulator</Badge>
            <Badge variant="default">{effectiveRole === "SUPER_ADMIN_SUPPORT" ? "Support Mode" : effectiveRole}</Badge>
          </div>
        </div>

        <div className="px-3 pt-3">
          <Link
            href={`/demo/${businessSlug}`}
            target="_blank"
            className="flex items-center justify-center gap-2 w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3 py-2 transition-colors"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Open WhatsApp Simulator
          </Link>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-0.5">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200/80"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          {isSupportMode && (
            <Link
              href="/super-admin/businesses"
              className="flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Super Admin
            </Link>
          )}
          <div className="text-xs">
            <div className="font-medium text-slate-900 truncate">{userName}</div>
            <div className="text-slate-500 truncate">{userEmail}</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-slate-600"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {isSupportMode && (
          <div className="bg-sky-50 border-b border-sky-200 px-4 py-2 text-xs text-sky-900 flex items-center justify-between">
            <span>
              <strong>Support Mode:</strong> Viewing workspace for <strong>{businessName}</strong> as Super Admin (audited).
            </span>
            <Link href="/super-admin/businesses" className="font-medium underline">
              Exit Support Mode
            </Link>
          </div>
        )}
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
