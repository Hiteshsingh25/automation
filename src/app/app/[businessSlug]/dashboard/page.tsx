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
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 animate-pulse" />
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
            <h1 className="text-2xl font-bold text-slate-900">{data.business.name}</h1>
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
          <p className="text-sm text-slate-500 mt-1">
            Phase 1 local demo mode — messages are simulated and never sent to real WhatsApp users.
          </p>
        </div>

        <Link
          href={`/demo/${data.business.slug}`}
          target="_blank"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 shrink-0"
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
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Messages Handled</span>
              <MessageSquare className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {data.metrics.messagesHandled}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Limit: {data.metrics.monthlyMessageLimit}/mo
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Needs Human Attention</span>
              <Inbox className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {data.metrics.pendingHumanCount}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              of {data.metrics.totalConversations} conversations
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Leads Captured</span>
              <Users className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {data.metrics.leadsCount}
            </div>
            <div className="text-xs text-slate-500 mt-1">Via workflows & enquiries</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Open Support Tickets</span>
              <Ticket className="h-4 w-4 text-sky-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {data.metrics.openTicketsCount}
            </div>
            <div className="text-xs text-slate-500 mt-1">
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
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 text-sm transition-colors"
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-300 shrink-0" />
                )}
                <span className={item.done ? "text-slate-600 line-through" : "text-slate-800 font-medium"}>
                  {item.label}
                </span>
              </Link>
            ))}

            <div className="pt-3 grid grid-cols-2 gap-2">
              <Link
                href={`/app/${businessSlug}/knowledge`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50"
              >
                <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                Knowledge
              </Link>
              <Link
                href={`/app/${businessSlug}/bot-settings`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50"
              >
                <Bot className="h-3.5 w-3.5 text-emerald-600" />
                Bot Settings
              </Link>
              <Link
                href={`/app/${businessSlug}/workflows`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50"
              >
                <GitBranch className="h-3.5 w-3.5 text-emerald-600" />
                Workflows
              </Link>
              <Link
                href={`/app/${businessSlug}/inbox`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50"
              >
                <Inbox className="h-3.5 w-3.5 text-emerald-600" />
                Open Inbox
              </Link>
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
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              View inbox
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {data.recentConversations.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No conversations yet. Open the Demo Simulator to send a test customer message.
              </div>
            ) : (
              data.recentConversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/app/${businessSlug}/inbox/${conv.id}`}
                  className="block p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-900">
                        {conv.contact.name}
                      </span>
                      <span className="text-xs text-slate-400">{conv.contact.phone}</span>
                      {conv.automationPaused ? (
                        <Badge variant="warning">Human Takeover</Badge>
                      ) : (
                        <Badge variant="success">Bot Active</Badge>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatRelativeTime(conv.lastMessageAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 truncate">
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
