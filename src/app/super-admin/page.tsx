"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  MessageSquare,
  PauseCircle,
  Plus,
  ExternalLink,
  Smartphone,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatRelativeTime } from "@/lib/utils";

interface OverviewData {
  metrics: {
    totalBusinesses: number;
    activeBusinesses: number;
    suspendedBusinesses: number;
    archivedBusinesses: number;
    totalConversations: number;
    totalMessages: number;
    totalLeads: number;
    totalTickets: number;
  };
  isMockMode: boolean;
  period: string;
  recentBusinesses: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    planTier: string;
    createdAt: string;
    profile: { category: string } | null;
    botConfig: { publishStatus: string; automationEnabled: boolean } | null;
    _count: { conversations: number; messages: number; knowledgeItems: number };
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    createdAt: string;
    actor: { name: string; email: string } | null;
    business: { name: string; slug: string } | null;
  }>;
}

export default function SuperAdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/super-admin/overview")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load overview");
        return json;
      })
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <Alert variant="error">{error}</Alert>;
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-56 bg-[#B9A5F0]/50 border-2 border-[#2B1233] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 border-2 border-[#2B1233] bg-white animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Businesses",
      value: data.metrics.totalBusinesses,
      icon: Building2,
      sub: `${data.metrics.activeBusinesses} active`,
      bg: "bg-[#FF7A2F]",
    },
    {
      label: "Active Workspaces",
      value: data.metrics.activeBusinesses,
      icon: CheckCircle2,
      sub: `${data.metrics.suspendedBusinesses} suspended`,
      bg: "bg-white",
    },
    {
      label: "Simulator Chats",
      value: data.metrics.totalConversations,
      icon: Smartphone,
      sub: `${data.metrics.totalLeads} leads captured`,
      bg: "bg-[#B9A5F0]",
    },
    {
      label: "Total Messages",
      value: data.metrics.totalMessages,
      icon: MessageSquare,
      sub: `${data.metrics.totalTickets} support tickets`,
      bg: "bg-white",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
            Platform Overview
          </h1>
          <p className="text-sm font-medium text-[#2B1233]/80">
            Manage multi-tenant businesses, demo simulators, and platform activity.
          </p>
        </div>
        <Link
          href="/super-admin/businesses/new"
          className="wf-btn-primary-on-light px-4 py-2 text-sm"
        >
          <Plus className="h-4 w-4" />
          Create Business
        </Link>
      </div>

      {data.isMockMode && (
        <Alert variant="warning">
          <strong>Demo AI Mode Active:</strong> No <code>OPENAI_API_KEY</code> is configured,
          so bots are using the grounded Mock Demo Provider. Add a valid key in <code>.env</code>{" "}
          to enable live OpenAI completions.
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className={s.bg}>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between text-[#2B1233] text-xs font-bold uppercase tracking-wide">
                  <span>{s.label}</span>
                  <Icon className="h-4 w-4 text-[#2B1233]" />
                </div>
                <div className="wf-display-num text-4xl text-[#2B1233] mt-2">{s.value}</div>
                <div className="mt-1 text-xs font-bold text-[#2B1233]/80">{s.sub}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Businesses</CardTitle>
              <CardDescription>Click a workspace to manage or open in support mode.</CardDescription>
            </div>
            <Link
              href="/super-admin/businesses"
              className="text-xs font-bold uppercase underline text-[#2B1233]"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-[#2B1233]/15 p-0">
            {data.recentBusinesses.length === 0 ? (
              <div className="p-6 text-sm font-medium">No businesses created yet.</div>
            ) : (
              data.recentBusinesses.map((biz) => (
                <div
                  key={biz.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/super-admin/businesses/${biz.id}`}
                        className="font-bold text-sm text-[#2B1233] hover:underline"
                      >
                        {biz.name}
                      </Link>
                      <Badge variant={biz.status === "ACTIVE" ? "success" : "warning"}>
                        {biz.status}
                      </Badge>
                      <Badge variant="default">{biz.planTier}</Badge>
                    </div>
                    <div className="text-xs font-medium text-[#2B1233]/75 mt-1">
                      {biz.profile?.category || "General"} · {biz._count.conversations} chats ·{" "}
                      {biz._count.messages} msgs · {biz._count.knowledgeItems} knowledge items
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/demo/${biz.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-bold rounded-[6px] border-2 border-[#2B1233] bg-[#FBEFE6] px-2.5 py-1.5 hover:bg-[#B9A5F0] text-[#2B1233]"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Simulator
                    </Link>
                    <Link
                      href={`/app/${biz.slug}/dashboard`}
                      className="inline-flex items-center gap-1 text-xs font-bold rounded-[6px] border-2 border-[#2B1233] bg-[#2B1233] text-[#FBEFE6] px-2.5 py-1.5 hover:bg-[#FF7A2F] hover:text-[#2B1233]"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Platform Activity</CardTitle>
            <CardDescription>Audited actions across the platform.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentAuditLogs.length === 0 ? (
              <div className="text-sm font-medium flex items-center gap-2">
                <PauseCircle className="h-4 w-4" />
                No recent audit events.
              </div>
            ) : (
              data.recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="text-xs border-b-2 border-[#2B1233]/15 pb-2.5 last:border-0"
                >
                  <div className="font-bold text-[#2B1233]">{log.action}</div>
                  <div className="font-medium text-[#2B1233]/75">
                    {log.business ? `${log.business.name} · ` : ""}
                    {log.actor?.name || "System"} · {formatRelativeTime(log.createdAt)}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
