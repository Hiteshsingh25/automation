"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Inbox,
  BookOpen,
  Bot,
  GitBranch,
  Smartphone,
  Users,
  Ticket,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatRelativeTime } from "@/lib/utils";

interface OverviewResponse {
  business: { id: string; name: string; slug: string; planTier: string };
  isMockMode: boolean;
  connectionStatus: string;
  botStatus: "DRAFT" | "PUBLISHED" | "PAUSED";
  automationEnabled: boolean;
  metrics: {
    knowledgeCount: number;
    publishedWorkflowCount: number;
    totalConversations: number;
    pendingHumanCount: number;
    leadsCount: number;
    openTicketsCount: number;
    messagesHandled: number;
    monthlyMessageLimit: number;
  };
  checklist: Array<{ id: string; label: string; done: boolean; href: string }>;
  recentConversations: Array<{
    id: string;
    status: string;
    automationPaused: boolean;
    lastMessageAt: string;
    lastMessagePreview: string;
    contact: { name: string; phone: string };
  }>;
}

export default function BusinessDashboardPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/businesses/${businessSlug}/overview`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load dashboard");
        return j;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [businessSlug]);

  if (error) return <Alert variant="error">{error}</Alert>;
  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 border-2 border-[#2B1233] bg-white animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 border-2 border-[#2B1233] bg-white animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const completedSteps = data.checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
              {data.business.name}
            </h1>
            <Badge variant={data.botStatus === "PUBLISHED" ? "success" : "warning"}>
              Bot: {data.botStatus}
            </Badge>
            <Badge
              variant={
                data.connectionStatus === "TESTING" ||
                data.connectionStatus === "CONNECTED"
                  ? "info"
                  : "warning"
              }
            >
              Connection:{" "}
              {data.connectionStatus === "TESTING"
                ? "Meta Test Number (Dev)"
                : data.connectionStatus === "CONNECTED"
                  ? "WhatsApp Cloud"
                  : "Demo / Simulator"}
            </Badge>
          </div>
          <p className="text-sm font-medium text-[#2B1233]/80 mt-1">
            Phase 1 local demo mode — messages are simulated and stay inside this app.
          </p>
        </div>

        <Link
          href={`/demo/${data.business.slug}`}
          target="_blank"
          className="wf-btn-primary-on-light px-4 py-2.5 text-sm shrink-0"
        >
          <Smartphone className="h-4 w-4" />
          Launch Demo Simulator
        </Link>
      </div>

      {data.isMockMode && (
        <Alert variant="info">
          <strong>Mock AI Provider Active:</strong> Replies are grounded in your saved knowledge
          and workflows using the demo mock provider. Configure <code>OPENAI_API_KEY</code> in{" "}
          <code>.env</code> for live natural AI phrasing.
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-[#FF7A2F]">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#2B1233]">
              <span>Messages Handled</span>
              <MessageSquare className="h-4 w-4" />
            </div>
            <div className="wf-display-num text-4xl text-[#2B1233] mt-2">
              {data.metrics.messagesHandled}
            </div>
            <div className="text-xs font-bold text-[#2B1233]/80 mt-1">
              Limit: {data.metrics.monthlyMessageLimit}/mo
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#2B1233]">
              <span>Needs Human</span>
              <Inbox className="h-4 w-4" />
            </div>
            <div className="wf-display-num text-4xl text-[#2B1233] mt-2">
              {data.metrics.pendingHumanCount}
            </div>
            <div className="text-xs font-bold text-[#2B1233]/80 mt-1">
              of {data.metrics.totalConversations} conversations
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#B9A5F0]">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#2B1233]">
              <span>Leads Captured</span>
              <Users className="h-4 w-4" />
            </div>
            <div className="wf-display-num text-4xl text-[#2B1233] mt-2">
              {data.metrics.leadsCount}
            </div>
            <div className="text-xs font-bold text-[#2B1233]/80 mt-1">
              Via workflows & enquiries
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#2B1233]">
              <span>Open Tickets</span>
              <Ticket className="h-4 w-4" />
            </div>
            <div className="wf-display-num text-4xl text-[#2B1233] mt-2">
              {data.metrics.openTicketsCount}
            </div>
            <div className="text-xs font-bold text-[#2B1233]/80 mt-1">
              {data.metrics.knowledgeCount} active knowledge entries
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Setup Checklist ({completedSteps}/{data.checklist.length})</CardTitle>
            <CardDescription>Prepare your workspace before testing.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.checklist.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center gap-2.5 border-2 border-[#2B1233] bg-[#FBEFE6] p-2.5 hover:bg-[#B9A5F0] text-sm transition-colors"
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#2B1233] shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[#2B1233]/40 shrink-0" />
                )}
                <span className={item.done ? "text-[#2B1233]/70 line-through font-medium" : "text-[#2B1233] font-bold"}>
                  {item.label}
                </span>
              </Link>
            ))}

            <div className="pt-3 grid grid-cols-2 gap-2">
              {[
                { href: `/app/${businessSlug}/knowledge`, label: "Knowledge", Icon: BookOpen },
                { href: `/app/${businessSlug}/bot-settings`, label: "Bot Settings", Icon: Bot },
                { href: `/app/${businessSlug}/workflows`, label: "Workflows", Icon: GitBranch },
                { href: `/app/${businessSlug}/inbox`, label: "Open Inbox", Icon: Inbox },
              ].map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[6px] border-2 border-[#2B1233] bg-white px-3 py-2 text-xs font-bold hover:bg-[#FF7A2F]"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Conversations</CardTitle>
              <CardDescription>Live simulator threads inside this workspace.</CardDescription>
            </div>
            <Link
              href={`/app/${businessSlug}/inbox`}
              className="text-xs font-bold uppercase underline text-[#2B1233]"
            >
              View inbox
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-[#2B1233]/15 p-0">
            {data.recentConversations.length === 0 ? (
              <div className="p-6 text-sm font-medium">
                No conversations yet. Open the Demo Simulator to send a test customer message.
              </div>
            ) : (
              data.recentConversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/app/${businessSlug}/inbox/${conv.id}`}
                  className="block p-4 hover:bg-[#FBEFE6] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#2B1233]">
                        {conv.contact.name}
                      </span>
                      <span className="text-xs font-mono text-[#2B1233]/70">
                        {conv.contact.phone}
                      </span>
                      {conv.automationPaused ? (
                        <Badge variant="warning">Human Takeover</Badge>
                      ) : (
                        <Badge variant="success">Bot Active</Badge>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#2B1233]/70">
                      {formatRelativeTime(conv.lastMessageAt)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#2B1233]/80 mt-1 truncate">
                    {conv.lastMessagePreview || "No messages yet"}
                  </p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
