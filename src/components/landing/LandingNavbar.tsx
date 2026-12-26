"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#FBEFE6]/25">
      <div className="wf-container h-[76px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 shrink-0"
            aria-label="WaFlow Home"
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="32" height="32" rx="4" fill="#FBEFE6" />
              <rect x="5" y="6" width="14" height="10" rx="2" fill="#FF7A2F" />
              <rect x="13" y="16" width="14" height="10" rx="2" fill="#2B1233" />
              <rect x="16" y="19.5" width="8" height="3" fill="#B9A5F0" />
            </svg>
            <span className="font-bold text-xl tracking-tight text-[#FBEFE6]">
              WaFlow
            </span>
          </Link>

          <span className="hidden sm:inline-block border-2 border-[#B9A5F0] bg-[#B9A5F0] text-[#2B1233] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide whitespace-nowrap">
            Phase 1: Demo / Simulator
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-7 shrink-0" aria-label="Primary">
          <a
            href="#features"
            className="text-sm font-semibold text-[#FBEFE6] hover:text-[#FF7A2F] transition-colors whitespace-nowrap"
          >
            Features
          </a>
          <a
            href="#demos"
            className="text-sm font-semibold text-[#FBEFE6] hover:text-[#FF7A2F] transition-colors whitespace-nowrap"
          >
            Demos
          </a>
          <a
            href="#how-it-works"
            className="text-sm font-semibold text-[#FBEFE6] hover:text-[#FF7A2F] transition-colors whitespace-nowrap"
          >
            How it works
          </a>
          <Link href="/login" className="wf-btn-primary px-4 py-2 text-sm whitespace-nowrap">
            Sign in to Console
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center p-2 border-2 border-[#FBEFE6] rounded-[6px] text-[#FBEFE6]"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="lg:hidden bg-[#2B1233] border-t-2 border-[#FBEFE6]/25 px-5 py-4 space-y-3">
          <div className="inline-block border-2 border-[#B9A5F0] bg-[#B9A5F0] text-[#2B1233] px-2.5 py-0.5 text-xs font-bold uppercase">
            Phase 1: Demo / Simulator
          </div>
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            <a
              href="#features"
              onClick={() => setMenuOpen(false)}
              className="text-base font-semibold text-[#FBEFE6] py-1"
            >
              Features
            </a>
            <a
              href="#demos"
              onClick={() => setMenuOpen(false)}
              className="text-base font-semibold text-[#FBEFE6] py-1"
            >
              Demos
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="text-base font-semibold text-[#FBEFE6] py-1"
            >
              How it works
            </a>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="wf-btn-primary px-4 py-2.5 text-sm text-center"
            >
              Sign in to Console
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
