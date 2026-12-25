import Link from "next/link";
import {
  Bot,
  Building2,
  GitBranch,
  Inbox,
  MessageSquareCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  const demoWorkspaces = [
    {
      name: "Spice Garden Bistro",
      slug: "spice-garden-bistro",
      category: "Restaurant & Dining",
      samplePrompt: "Do you have vegan options and Friday hours?",
    },
    {
      name: "BrightCare Dental Clinic",
      slug: "brightcare-dental",
      category: "Healthcare & Dental",
      samplePrompt: "How much is a routine dental cleaning?",
    },
    {
      name: "Horizon Realty Demo",
      slug: "horizon-estates",
      category: "Real Estate Agency",
      samplePrompt: "Do you have any 2 bedroom condos available?",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <MessageSquareCode className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900">WaFlow SaaS</span>
              <span className="ml-2 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                Phase 1: Demo / Simulator
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 transition-colors"
            >
              Sign in to Console
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="success">Multi-Tenant Hybrid AI + Workflow Assistant</Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            One platform. Isolated business workspaces. Ready for WhatsApp.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Configure business profiles, approved knowledge bases, AI assistant tone, and
            deterministic workflows once per client. Test every conversation locally in our{" "}
            <strong>Demo / Simulator</strong> before connecting the official WhatsApp Cloud API
            in Phase 2.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-5 py-2.5"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Admin / Business Login
            </Link>
            <Link
              href="/demo/spice-garden-bistro"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium px-5 py-2.5"
            >
              <Smartphone className="h-4 w-4 text-emerald-600" />
              Try Restaurant Simulator
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-emerald-600" />
                Strict Tenant Isolation
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Every business has separate members, knowledge, bot settings, contacts, leads,
              workflows, and inbox conversations.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Bot className="h-4 w-4 text-emerald-600" />
                Grounded AI + Workflows
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              AI answers from approved business knowledge without inventing prices or facts,
              while deterministic workflows capture leads, bookings, and tickets.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Inbox className="h-4 w-4 text-emerald-600" />
                Human Takeover & Inbox
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Every simulator message appears live in the business inbox. Agents can pause
              bot automation, reply manually, and resume anytime.
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Seeded Demo Business Simulators
              </h2>
              <p className="text-sm text-slate-500">
                All demo businesses and contacts are fictional. Messages stay local in this app.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {demoWorkspaces.map((biz) => (
              <Card key={biz.slug} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{biz.name}</CardTitle>
                    <Badge variant="warning">Simulator</Badge>
                  </div>
                  <CardDescription>{biz.category}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                    <span className="font-medium text-slate-800 block mb-1">Try asking:</span>
                    &ldquo;{biz.samplePrompt}&rdquo;
                  </div>
                  <Link
                    href={`/demo/${biz.slug}`}
                    className="inline-flex items-center justify-center gap-2 w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 transition-colors"
                  >
                    <GitBranch className="h-4 w-4 text-emerald-400" />
                    Launch Chat Simulator
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
