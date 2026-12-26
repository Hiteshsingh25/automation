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
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FBEFE6] text-[#2B1233]">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#2B1233] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="4" fill="#FBEFE6" />
            <rect x="5" y="6" width="14" height="10" rx="2" fill="#FF7A2F" />
            <rect x="13" y="16" width="14" height="10" rx="2" fill="#2B1233" />
          </svg>
          <span className="font-bold text-sm">WaFlow Super Admin</span>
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
        <div className="hidden lg:flex items-center gap-2.5 px-5 py-5 border-b-2 border-[#FBEFE6]/20">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="4" fill="#FBEFE6" />
            <rect x="5" y="6" width="14" height="10" rx="2" fill="#FF7A2F" />
            <rect x="13" y="16" width="14" height="10" rx="2" fill="#2B1233" />
          </svg>
          <div>
            <div className="font-bold text-sm text-[#FBEFE6]">WaFlow Platform</div>
            <div className="text-[11px] font-bold uppercase text-[#B9A5F0]">
              Super Admin
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5">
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
                  "flex items-center gap-2.5 rounded-[6px] border-2 px-3 py-2 text-sm font-bold transition-colors",
                  active
                    ? "bg-[#FF7A2F] border-[#2B1233] text-[#2B1233]"
                    : "border-transparent text-[#FBEFE6] hover:border-[#FBEFE6]/40 hover:bg-[#FBEFE6]/10"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t-2 border-[#FBEFE6]/20 space-y-3">
          <Badge variant="success" className="w-full justify-center">
            <ShieldCheck className="h-3.5 w-3.5" />
            Phase 1: Demo / Simulator
          </Badge>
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
        <div className="max-w-7xl mx-auto p-5 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
