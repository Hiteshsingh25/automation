import React from "react";
import { ArrowRight, Check, Lock, Pause, Play, Send } from "lucide-react";

export function FeaturesSection() {
  return (
    <section id="features" aria-label="Platform capabilities">
      {/* Band 1: STRICT TENANT ISOLATION (Cream) — Split: Copy Left, UI Replica Right */}
      <div className="bg-[#FBEFE6] text-[#2B1233] border-b-2 border-[#2B1233] py-16 md:py-24">
        <div className="wf-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-block border-2 border-[#2B1233] bg-[#B9A5F0] px-3 py-1 text-xs font-bold uppercase tracking-wider">
              01 / Multi-Tenant Isolation
            </div>
            <h2 className="wf-h2 text-[#2B1233]">STRICT TENANT ISOLATION</h2>
            <p className="text-[1.0625rem] leading-[1.6] font-medium">
              Each business gets its own isolated workspace under a dedicated{" "}
              <code className="bg-[#2B1233] text-[#FBEFE6] px-1.5 py-0.5 text-sm">
                businessId
              </code>
              . Data never crosses tenant boundaries.
            </p>
            <ul className="space-y-2.5 text-sm font-bold pt-1">
              {[
                "Separate members and Owner / Agent roles",
                "Separate knowledge base and bot settings",
                "Separate contacts, leads, workflows, and inbox",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex items-center justify-center w-5 h-5 bg-[#2B1233] text-[#FBEFE6] shrink-0">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            {/* Accurate HTML Replica of WaFlow Tenant Workspace Isolation */}
            <div
              className="border-2 border-[#2B1233] bg-[#2B1233] text-[#FBEFE6] p-4 sm:p-6"
              aria-label="Workspace isolation interface preview"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-[#FBEFE6]/25">
                <div className="text-xs font-bold uppercase tracking-wider">
                  Super Admin · Tenant Directory
                </div>
                <span className="inline-flex items-center gap-1.5 border-2 border-[#FBEFE6] bg-[#FF7A2F] text-[#2B1233] px-2.5 py-0.5 text-xs font-bold uppercase">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  Scoped per businessId
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    name: "Spice Garden Bistro",
                    slug: "spice-garden-bistro",
                    tone: "bg-[#FF7A2F] text-[#2B1233]",
                    scopes: ["Members", "Knowledge Base", "Bot Settings", "Inbox & Leads"],
                  },
                  {
                    name: "BrightCare Dental",
                    slug: "brightcare-dental",
                    tone: "bg-[#FBEFE6] text-[#2B1233]",
                    scopes: ["Members", "Knowledge Base", "Bot Settings", "Inbox & Tickets"],
                  },
                  {
                    name: "Horizon Realty",
                    slug: "horizon-estates",
                    tone: "bg-[#B9A5F0] text-[#2B1233]",
                    scopes: ["Members", "Knowledge Base", "Bot Settings", "Inbox & Leads"],
                  },
                ].map((ws) => (
                  <div
                    key={ws.slug}
                    className={`border-2 border-[#2B1233] p-3.5 flex flex-col justify-between ${ws.tone}`}
                  >
                    <div>
                      <div className="font-bold text-sm leading-tight">{ws.name}</div>
                      <div className="text-[11px] font-mono opacity-85 mt-0.5 break-all">
                        /app/{ws.slug}
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t-2 border-[#2B1233]/30 space-y-1">
                      {ws.scopes.map((s) => (
                        <div key={s} className="text-xs font-bold flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-[#2B1233] shrink-0" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Band 2: GROUNDED AI + WORKFLOWS (Lavender) — Reversed Split: UI Left, Copy Right */}
      <div className="bg-[#B9A5F0] text-[#2B1233] border-b-2 border-[#2B1233] py-16 md:py-24">
        <div className="wf-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            {/* Accurate HTML Replica of Hybrid AI + Workflow Pipeline */}
            <div
              className="border-2 border-[#2B1233] bg-[#FBEFE6] p-4 sm:p-6 space-y-4"
              aria-label="Grounded AI and deterministic workflow preview"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#2B1233]">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Hybrid Bot Engine · Request Pipeline
                </span>
                <span className="border-2 border-[#2B1233] bg-[#FF7A2F] px-2.5 py-0.5 text-xs font-bold uppercase">
                  No Invented Facts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border-2 border-[#2B1233] bg-white p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider bg-[#2B1233] text-[#FBEFE6] inline-block px-2 py-0.5">
                    Approved Knowledge Only
                  </div>
                  <div className="text-sm font-bold">Matched Business Entry</div>
                  <p className="text-xs leading-relaxed">
                    Answers come strictly from active FAQ, service, product, and policy entries
                    in that workspace. Unknown questions use the configured fallback instead of
                    guessing prices or availability.
                  </p>
                </div>

                <div className="border-2 border-[#2B1233] bg-[#2B1233] text-[#FBEFE6] p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider bg-[#FF7A2F] text-[#2B1233] inline-block px-2 py-0.5">
                    Deterministic Workflows
                  </div>
                  <div className="space-y-1.5 text-xs font-bold pt-1">
                    {[
                      "1. Match intent (Lead / Booking / Ticket)",
                      "2. Ask missing fields one at a time",
                      "3. Save Lead, Booking Request, or Ticket",
                      "4. Reply with verified confirmation",
                    ].map((step) => (
                      <div
                        key={step}
                        className="border border-[#FBEFE6]/30 px-2.5 py-1.5 bg-[#2B1233]"
                      >
                        {step}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="inline-block border-2 border-[#2B1233] bg-[#FBEFE6] px-3 py-1 text-xs font-bold uppercase tracking-wider">
              02 / Grounded AI + Workflows
            </div>
            <h2 className="wf-h2 text-[#2B1233]">GROUNDED AI + WORKFLOWS</h2>
            <p className="text-[1.0625rem] leading-[1.6] font-medium">
              AI understands natural customer messages and answers only from approved business
              knowledge. It never invents prices or facts. When action is needed, structured
              workflows capture leads, bookings, and support tickets step by step.
            </p>
          </div>
        </div>
      </div>

      {/* Band 3: HUMAN TAKEOVER (Orange) — Stacked Header + Wide Inbox UI Replica */}
      <div className="bg-[#FF7A2F] text-[#2B1233] border-b-2 border-[#2B1233] py-16 md:py-24 wf-focus-dark">
        <div className="wf-container space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-block border-2 border-[#2B1233] bg-[#FBEFE6] px-3 py-1 text-xs font-bold uppercase tracking-wider">
                03 / Live Inbox Control
              </div>
              <h2 className="wf-h2 text-[#2B1233]">HUMAN TAKEOVER</h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-[1.0625rem] leading-[1.6] font-medium">
                Agents see every simulator message live in the workspace inbox. Pause the bot
                with one click, reply directly to the customer, and resume automation when done.
              </p>
            </div>
          </div>

          {/* Wide HTML Replica of Inbox Takeover Flow: Pause Bot -> Reply -> Resume */}
          <div
            className="border-2 border-[#2B1233] bg-[#FBEFE6] overflow-hidden"
            aria-label="Live Inbox human takeover workflow preview"
          >
            {/* 3-Step Flow Bar */}
            <div className="bg-[#2B1233] text-[#FBEFE6] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#2B1233]">
              <div className="text-xs font-bold uppercase tracking-wider">
                Conversation Inbox · BrightCare Dental Clinic
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 border-2 border-[#FF7A2F] bg-[#FF7A2F] text-[#2B1233] px-3 py-1 rounded-[6px]">
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  1. Pause Bot
                </span>
                <ArrowRight className="w-4 h-4 text-[#FBEFE6]" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5 border-2 border-[#FBEFE6] bg-[#FBEFE6] text-[#2B1233] px-3 py-1 rounded-[6px]">
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  2. Reply
                </span>
                <ArrowRight className="w-4 h-4 text-[#FBEFE6]" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5 border-2 border-[#B9A5F0] bg-[#B9A5F0] text-[#2B1233] px-3 py-1 rounded-[6px]">
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  3. Resume
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-4 border-b-2 md:border-b-0 md:border-r-2 border-[#2B1233] p-4 space-y-2.5 bg-white">
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                  Active Threads
                </div>
                <div className="border-2 border-[#2B1233] bg-[#FF7A2F] p-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Jordan Taylor (Demo)</span>
                    <span className="border border-[#2B1233] bg-[#FBEFE6] px-1.5 py-0.5 text-[10px] uppercase">
                      Paused
                    </span>
                  </div>
                  <p className="text-xs mt-1 font-medium">
                    Can I speak to the front desk about rescheduling?
                  </p>
                </div>
                <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Aarav Mehta (Demo)</span>
                    <span className="border border-[#2B1233] bg-[#B9A5F0] px-1.5 py-0.5 text-[10px] uppercase">
                      Bot Active
                    </span>
                  </div>
                  <p className="text-xs mt-1 font-medium">
                    Saved booking request in workspace.
                  </p>
                </div>
              </div>

              <div className="md:col-span-8 p-4 sm:p-5 space-y-3 bg-[#FBEFE6]">
                <div className="rounded-[16px] border-2 border-[#2B1233] bg-white px-4 py-2.5 max-w-[85%] text-sm">
                  <div className="text-[11px] font-bold uppercase mb-0.5">
                    Customer · Simulator
                  </div>
                  <p className="font-medium">
                    Can I speak to the front desk about rescheduling my visit?
                  </p>
                </div>

                <div className="border-2 border-[#2B1233] bg-[#B9A5F0] px-3.5 py-2 text-xs font-bold">
                  System Note: Automation paused by Samira Noor (Front Desk). Bot replies are
                  suppressed until resumed.
                </div>

                <div className="flex justify-end">
                  <div className="rounded-[16px] border-2 border-[#2B1233] bg-[#2B1233] text-[#FBEFE6] px-4 py-2.5 max-w-[85%] text-sm">
                    <div className="text-[11px] font-bold uppercase text-[#FF7A2F] mb-0.5">
                      Human Agent · Manual Reply
                    </div>
                    <p className="font-medium">
                      Hi Jordan, Samira here from the front desk. Let me check open times for
                      you right now.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
