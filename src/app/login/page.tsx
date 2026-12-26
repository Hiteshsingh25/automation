"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

const DEMO_ACCOUNTS = [
  { label: "Super Admin", email: "admin@demo.local", pass: "DemoAdmin123!" },
  { label: "Restaurant Owner", email: "owner.restaurant@demo.local", pass: "DemoOwner123!" },
  { label: "Restaurant Agent", email: "agent.restaurant@demo.local", pass: "DemoAgent123!" },
  { label: "Clinic Owner", email: "owner.clinic@demo.local", pass: "DemoOwner123!" },
  { label: "Realty Owner", email: "owner.realty@demo.local", pass: "DemoOwner123!" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      router.push(data.redirectTo || "/super-admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#2B1233] text-[#FBEFE6]">
      <header className="border-b-2 border-[#FBEFE6]/20 px-5 md:px-10 py-4 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="4" fill="#FBEFE6" />
            <rect x="5" y="6" width="14" height="10" rx="2" fill="#FF7A2F" />
            <rect x="13" y="16" width="14" height="10" rx="2" fill="#2B1233" />
          </svg>
          <span className="font-bold text-xl text-[#FBEFE6]">WaFlow</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FBEFE6] hover:text-[#FF7A2F]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Landing
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <span className="inline-block border-2 border-[#B9A5F0] bg-[#B9A5F0] text-[#2B1233] px-2.5 py-0.5 text-xs font-bold uppercase">
              Phase 1: Demo / Simulator
            </span>
            <h1 className="wf-page-title text-5xl text-[#FBEFE6]">SIGN IN TO CONSOLE</h1>
            <p className="text-sm text-[#FBEFE6]/85">
              Access Super Admin or your isolated Business Workspace.
            </p>
          </div>

          <Card className="bg-[#FBEFE6] shadow-[6px_6px_0_#FF7A2F]">
            <CardHeader className="bg-[#B9A5F0]">
              <CardTitle>Workspace Credentials</CardTitle>
              <CardDescription className="text-[#2B1233]">
                Enter your email and password or quick-fill a fictional demo account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 bg-[#FBEFE6]">
              {error && <Alert variant="error">{error}</Alert>}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#2B1233]/60 absolute left-3 top-3" />
                    <Input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@business.com"
                      className="pl-9"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#2B1233]/60 absolute left-3 top-3" />
                    <Input
                      id="password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-9"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>

              <div className="pt-4 border-t-2 border-[#2B1233]/20 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#2B1233]">
                  Quick-fill seeded fictional demo accounts:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(acc.pass);
                      }}
                      className="text-xs font-bold rounded-[6px] border-2 border-[#2B1233] bg-white hover:bg-[#B9A5F0] px-2.5 py-1 text-[#2B1233] cursor-pointer transition-colors"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
