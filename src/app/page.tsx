import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LenisProvider } from "@/components/landing/LenisProvider";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroChatMockup } from "@/components/landing/HeroChatMockup";
import { FeaturesSection } from "@/components/landing/FeaturesSection";

const DEMO_CARDS = [
  {
    id: "demo-restaurant",
    name: "Spice Garden Bistro",
    category: "Restaurant & Dining",
    slug: "spice-garden-bistro",
    accent: "bg-[#FF7A2F]",
    prompt: "Ask about vegan options and Friday hours.",
  },
  {
    id: "demo-dental",
    name: "BrightCare Dental Clinic",
    category: "Healthcare & Dental",
    slug: "brightcare-dental",
    accent: "bg-[#FBEFE6]",
    prompt: "Ask the price of a routine cleaning.",
  },
  {
    id: "demo-real-estate",
    name: "Horizon Realty Demo",
    category: "Real Estate",
    slug: "horizon-estates",
    accent: "bg-[#B9A5F0]",
    prompt: "Ask about 2-bedroom condos.",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: "01",
    title: "Profile",
    accent: "text-[#FF7A2F]",
    description:
      "Set business category, description, hours, supported languages, and human support contact in an isolated workspace.",
  },
  {
    num: "02",
    title: "Knowledge",
    accent: "text-[#B9A5F0]",
    description:
      "Add approved FAQs, services, products, pricing, and policies. AI replies stay grounded in these records only.",
  },
  {
    num: "03",
    title: "Workflows",
    accent: "text-[#FF7A2F]",
    description:
      "Publish structured flows to capture leads, booking requests, support tickets, and human handoffs automatically.",
  },
  {
    num: "04",
    title: "Test",
    accent: "text-[#FBEFE6]",
    description:
      "Chat in the Phase 1 Demo Simulator, watch messages land in the inbox, pause the bot, reply, and resume.",
  },
];

export default function HomePage() {
  return (
    <div className="wf-landing min-h-screen flex flex-col">
      <LenisProvider />

      {/* 1. NAVBAR (plum, sticky) */}
      <LandingNavbar />

      <main className="flex-1">
        {/* 2. HERO (plum) */}
        <section className="bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#FBEFE6]/25 py-12 sm:py-16 lg:py-20">
          <div className="wf-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="wf-h1 text-[#FBEFE6]">
                <span className="block">REPLIES ON.</span>
                <span className="block text-[#FF7A2F]">HUMANS IN CHARGE.</span>
              </h1>

              <p className="text-[1.0625rem] leading-[1.6] text-[#FBEFE6] max-w-xl">
                Set up each business once: knowledge, tone and workflows. Test every conversation
                in the simulator before going live in Phase 2.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/demo/spice-garden-bistro"
                  className="wf-btn-primary px-6 py-3.5 text-base"
                >
                  Try Restaurant Simulator
                </Link>
                <Link
                  href="/login"
                  className="wf-btn-outline-plum px-6 py-3.5 text-base"
                >
                  Open Admin / Business Login
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroChatMockup />
            </div>
          </div>
        </section>

        {/* 3. INDUSTRY STRIP (three full-height color blocks) */}
        <section
          aria-label="Industries"
          className="border-b-2 border-[#2B1233] flex flex-col lg:flex-row"
        >
          {[
            {
              label: "Restaurant",
              title: "Spice Garden Bistro",
              desc: "Dietary rules, menu enquiries, and host-confirmed table requests.",
              bg: "bg-[#FF7A2F]",
              href: "#demo-restaurant",
              num: "01",
            },
            {
              label: "Dental",
              title: "BrightCare Dental Clinic",
              desc: "Approved procedure pricing, clinic policies, and front-desk handoff.",
              bg: "bg-[#FBEFE6]",
              href: "#demo-dental",
              num: "02",
            },
            {
              label: "Real estate",
              title: "Horizon Realty Demo",
              desc: "Listing knowledge, buyer lead capture, and viewing requests.",
              bg: "bg-[#B9A5F0]",
              href: "#demo-real-estate",
              num: "03",
            },
          ].map((block, index) => (
            <a
              key={block.label}
              href={block.href}
              className={`wf-industry-block group ${block.bg} text-[#2B1233] flex-1 lg:hover:flex-[1.22] transition-[flex-grow] duration-300 min-h-[280px] lg:min-h-[540px] p-7 sm:p-10 flex flex-col justify-between ${
                index > 0 ? "border-t-2 lg:border-t-0 lg:border-l-2 border-[#2B1233]" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest border-2 border-[#2B1233] px-2.5 py-1">
                  {block.num} / Industry
                </span>
                <ArrowUpRight
                  className="w-6 h-6 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </div>

              <div className="space-y-2.5 pt-10">
                <h2 className="wf-h2 text-[#2B1233]">{block.label}</h2>
                <p className="text-base font-bold">{block.title}</p>
                <p className="text-[1.0625rem] leading-[1.5] max-w-sm">{block.desc}</p>
              </div>
            </a>
          ))}
        </section>

        {/* 4. FEATURES (cream, lavender, orange bands) */}
        <FeaturesSection />

        {/* 5. HOW IT WORKS (plum, four large numbered columns) */}
        <section
          id="how-it-works"
          className="bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#FBEFE6]/25 py-16 md:py-24"
        >
          <div className="wf-container space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <h2 className="wf-h2 text-[#FBEFE6]">HOW IT WORKS</h2>
              <p className="text-[1.0625rem] text-[#FBEFE6] max-w-md">
                Four steps from blank workspace to live simulator testing — reusable for every
                new business you onboard.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-2 border-[#FBEFE6]/40">
              {HOW_IT_WORKS_STEPS.map((step, i) => (
                <div
                  key={step.num}
                  className={`p-6 sm:p-7 flex flex-col justify-between gap-6 ${
                    i > 0 ? "border-t-2 lg:border-t-0 lg:border-l-2 border-[#FBEFE6]/40" : ""
                  } ${i === 2 ? "sm:border-t-2 lg:border-t-0" : ""} ${
                    i === 1 ? "sm:border-l-2 sm:border-t-0" : ""
                  }`}
                >
                  <div className={`wf-display-num text-6xl sm:text-7xl ${step.accent}`}>
                    {step.num}
                  </div>
                  <div className="space-y-2">
                    <h3 className="wf-h2 !text-3xl text-[#FBEFE6]">{step.title}</h3>
                    <p className="text-[1.0625rem] leading-[1.6] text-[#FBEFE6]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. DEMOS (cream) */}
        <section
          id="demos"
          className="bg-[#FBEFE6] text-[#2B1233] border-b-2 border-[#2B1233] py-16 md:py-24 wf-focus-dark"
        >
          <div className="wf-container space-y-10">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-block border-2 border-[#2B1233] bg-[#B9A5F0] px-3 py-1 text-xs font-bold uppercase tracking-wider">
                Phase 1: Demo / Simulator
              </div>
              <h2 className="wf-h2 text-[#2B1233]">PICK A BUSINESS. START CHATTING.</h2>
              <p className="text-[1.0625rem] leading-[1.6] font-medium">
                All businesses and contacts are fictional; messages stay local inside the
                Phase 1 simulator. The official WhatsApp Cloud API is planned for Phase 2.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {DEMO_CARDS.map((card) => (
                <article
                  key={card.slug}
                  id={card.id}
                  className="border-2 border-[#2B1233] bg-white flex flex-col justify-between scroll-mt-24"
                >
                  <div>
                    <div
                      className={`${card.accent} px-5 py-3 border-b-2 border-[#2B1233] flex items-center justify-between gap-2`}
                    >
                      <span className="text-xs font-bold uppercase tracking-wider text-[#2B1233]">
                        {card.category}
                      </span>
                      <span className="border-2 border-[#2B1233] bg-white px-2 py-0.5 text-[11px] font-bold uppercase text-[#2B1233]">
                        Simulator
                      </span>
                    </div>
                    <div className="p-6 space-y-4">
                      <h3 className="wf-h2 !text-3xl text-[#2B1233]">{card.name}</h3>
                      <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-4 text-sm font-bold text-[#2B1233]">
                        {card.prompt}
                      </div>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <Link
                      href={`/demo/${card.slug}`}
                      className="wf-btn-primary-on-light w-full px-4 py-3 text-sm"
                    >
                      Launch Chat Simulator
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA (orange) */}
        <section className="bg-[#FF7A2F] text-[#2B1233] border-b-2 border-[#2B1233] py-16 md:py-24 wf-focus-dark">
          <div className="wf-container flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <h2 className="wf-h2 text-[#2B1233]">SEE IT ANSWER.</h2>
              <p className="text-[1.0625rem] leading-[1.6] font-bold">
                Send a message in the local simulator, then open the business inbox to test
                pause, manual reply, and resume.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link
                href="/demo/spice-garden-bistro"
                className="wf-btn-plum-on-orange px-6 py-3.5 text-base"
              >
                Try Restaurant Simulator
              </Link>
              <Link
                href="/login"
                className="wf-btn-outline-light px-6 py-3.5 text-base"
              >
                Sign in to Console
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER (plum) */}
      <footer className="bg-[#2B1233] text-[#FBEFE6] py-12">
        <div className="wf-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2.5">
              <svg
                width="28"
                height="28"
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
              <span className="font-bold text-lg text-[#FBEFE6]">WaFlow</span>
            </div>
            <p className="text-sm text-[#FBEFE6]">
              Multi-tenant business automation workspaces with grounded AI, deterministic
              workflows, and live human takeover.
            </p>
            <p className="text-xs font-bold text-[#B9A5F0]">
              Phase 1: Demo / Simulator active. Official WhatsApp Cloud API integration is
              planned for Phase 2.
            </p>
          </div>

          <nav
            className="flex flex-wrap items-center gap-6 text-sm font-semibold"
            aria-label="Footer navigation"
          >
            <a href="#features" className="text-[#FBEFE6] hover:text-[#FF7A2F]">
              Features
            </a>
            <a href="#demos" className="text-[#FBEFE6] hover:text-[#FF7A2F]">
              Demos
            </a>
            <a href="#how-it-works" className="text-[#FBEFE6] hover:text-[#FF7A2F]">
              How it works
            </a>
            <Link href="/demo/spice-garden-bistro" className="text-[#FBEFE6] hover:text-[#FF7A2F]">
              Simulator
            </Link>
            <Link href="/login" className="text-[#FF7A2F] hover:underline">
              Sign in to Console
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
