"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

interface AnalyticsData {
  period: string;
  monthlyMessageLimit: number;
  conversationsByStatus: Array<{ status: string; count: number }>;
  messagesBySender: Array<{ senderType: string; count: number }>;
  usageByEvent: Array<{ eventType: string; count: number }>;
  workflowRunsByStatus: Array<{ status: string; count: number }>;
  leadsCount: number;
  ticketsByStatus: Array<{ status: string; count: number }>;
  topWorkflows: Array<{
    id: string;
    name: string;
    templateType: string;
    status: string;
    _count: { runs: number };
  }>;
}

export default function BusinessAnalyticsPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/businesses/${businessSlug}/analytics`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load analytics");
        return j;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [businessSlug]);

  if (error) return <Alert variant="error">{error}</Alert>;
  if (!data) return <div className="h-56 border-2 border-[#2B1233] bg-white animate-pulse" />;

  const totalHandledThisMonth = data.usageByEvent
    .filter((u) =>
      ["SIMULATOR_MESSAGE", "WHATSAPP_MESSAGE", "BOT_REPLY", "AGENT_REPLY"].includes(
        u.eventType
      )
    )
    .reduce((acc, u) => acc + u.count, 0);

  const pct = Math.min(
    100,
    Math.round((totalHandledThisMonth / Math.max(1, data.monthlyMessageLimit)) * 100)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
          Workspace Analytics
        </h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Usage, automation efficiency, and workflow metrics for period {data.period}.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monthly Message Quota ({data.period})</CardTitle>
          <CardDescription>
            {totalHandledThisMonth} of {data.monthlyMessageLimit} messages used ({pct}%)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-4 w-full border-2 border-[#2B1233] bg-[#FBEFE6] overflow-hidden">
            <div
              className="h-full bg-[#FF7A2F] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Messages by Sender</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.messagesBySender.length === 0 ? (
              <p className="text-sm font-medium">No messages recorded yet.</p>
            ) : (
              data.messagesBySender.map((m) => (
                <div key={m.senderType} className="flex justify-between text-sm">
                  <span className="font-medium text-[#2B1233]/80">{m.senderType}</span>
                  <span className="font-bold text-[#2B1233]">{m.count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conversations by Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.conversationsByStatus.length === 0 ? (
              <p className="text-sm font-medium">No conversations yet.</p>
            ) : (
              data.conversationsByStatus.map((c) => (
                <div key={c.status} className="flex justify-between text-sm">
                  <span className="font-medium text-[#2B1233]/80">{c.status}</span>
                  <span className="font-bold text-[#2B1233]">{c.count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workflow Executions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.workflowRunsByStatus.length === 0 ? (
              <p className="text-sm font-medium">No workflow runs yet.</p>
            ) : (
              data.workflowRunsByStatus.map((w) => (
                <div key={w.status} className="flex justify-between text-sm">
                  <span className="font-medium text-[#2B1233]/80">{w.status}</span>
                  <span className="font-bold text-[#2B1233]">{w.count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Workflows</CardTitle>
        </CardHeader>
        <CardContent className="divide-y-2 divide-[#2B1233]/15 p-0">
          {data.topWorkflows.map((wf) => (
            <div key={wf.id} className="px-5 py-3 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#2B1233]">{wf.name}</span>
                <Badge variant="default">{wf.status}</Badge>
              </div>
              <span className="font-bold text-[#2B1233]">{wf._count.runs} runs</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
