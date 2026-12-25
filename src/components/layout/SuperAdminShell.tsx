"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  Layers,
  BarChart3,
  LogOut,
  Menu,
  X,
  MessageSquareCode,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function SuperAdminShell({
  userName,
  userEmail,
  children,
}: {
  userName: string;
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/super-admin", label: "Platform Overview", icon: LayoutDashboard, exact: true },
    { href: "/super-admin/businesses", label: "Businesses", icon: Building2, exact: false },
    { href: "/super-admin/templates", label: "Workflow Templates", icon: Layers, exact: true },
    { href: "/super-admin/usage", label: "Usage & Audit", icon: BarChart3, exact: true },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between bg-slate-900 text-white px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquareCode className="h-5 w-5 text-emerald-400" />
          <span className="font-semibold text-sm">WaFlow Super Admin</span>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="p-1.5 rounded-md hover:bg-slate-800"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          "lg:w-64 lg:flex lg:flex-col bg-slate-900 text-slate-100 shrink-0",
          mobileOpen ? "flex flex-col" : "hidden"
        )}
      >
        <div className="hidden lg:flex items-center gap-2.5 px-5 py-5 border-b border-slate-800">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
            <MessageSquareCode className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <div className="font-semibold text-sm text-white">WaFlow Platform</div>
            <div className="text-[11px] text-slate-400">Super Admin Console</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <Badge variant="info" className="w-full justify-center bg-slate-800 text-emerald-300 border-slate-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Phase 1: Demo / Simulator
          </Badge>
          <div className="text-xs">
            <div className="font-medium text-white truncate">{userName}</div>
            <div className="text-slate-400 truncate">{userEmail}</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
