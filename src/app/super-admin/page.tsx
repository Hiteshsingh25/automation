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
        <div className="h-8 w-56 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 animate-pulse" />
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
    },
    {
      label: "Active Workspaces",
      value: data.metrics.activeBusinesses,
      icon: CheckCircle2,
      sub: `${data.metrics.suspendedBusinesses} suspended`,
    },
    {
      label: "Simulator Conversations",
      value: data.metrics.totalConversations,
      icon: Smartphone,
      sub: `${data.metrics.totalLeads} leads captured`,
    },
    {
      label: "Total Messages",
      value: data.metrics.totalMessages,
      icon: MessageSquare,
      sub: `${data.metrics.totalTickets} support tickets`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
          <p className="text-sm text-slate-500">
            Manage multi-tenant businesses, demo simulators, and platform activity.
          </p>
        </div>
        <Link
          href="/super-admin/businesses/new"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2"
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
            <Card key={s.label}>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>{s.label}</span>
                  <Icon className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">{s.value}</div>
                <div className="mt-1 text-xs text-slate-500">{s.sub}</div>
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
            <Link href="/super-admin/businesses" className="text-xs font-medium text-emerald-700 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {data.recentBusinesses.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No businesses created yet.</div>
            ) : (
              data.recentBusinesses.map((biz) => (
                <div key={biz.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/super-admin/businesses/${biz.id}`}
                        className="font-medium text-sm text-slate-900 hover:text-emerald-700"
                      >
                        {biz.name}
                      </Link>
                      <Badge variant={biz.status === "ACTIVE" ? "success" : "warning"}>
                        {biz.status}
                      </Badge>
                      <Badge variant="default">{biz.planTier}</Badge>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {biz.profile?.category || "General"} · {biz._count.conversations} chats ·{" "}
                      {biz._count.messages} msgs · {biz._count.knowledgeItems} knowledge items
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/demo/${biz.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-medium rounded-md border border-slate-200 px-2.5 py-1.5 hover:bg-slate-50 text-slate-700"
                    >
                      <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                      Simulator
                    </Link>
                    <Link
                      href={`/app/${biz.slug}/dashboard`}
                      className="inline-flex items-center gap-1 text-xs font-medium rounded-md bg-slate-900 text-white px-2.5 py-1.5 hover:bg-slate-800"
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
              <div className="text-sm text-slate-500 flex items-center gap-2">
                <PauseCircle className="h-4 w-4" />
                No recent audit events.
              </div>
            ) : (
              data.recentAuditLogs.map((log) => (
                <div key={log.id} className="text-xs border-b border-slate-100 pb-2.5 last:border-0">
                  <div className="font-medium text-slate-800">{log.action}</div>
                  <div className="text-slate-500">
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
