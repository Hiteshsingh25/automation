"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";

export default function SuperAdminUsagePage() {
  const [data, setData] = useState<{
    period: string;
    periodUsage: Array<{ eventType: string; count: number }>;
    recentAuditLogs: Array<{
      id: string;
      action: string;
      targetType: string;
      createdAt: string;
      actor: { name: string } | null;
      business: { name: string } | null;
    }>;
  } | null>(null);

  useEffect(() => {
    fetch("/api/super-admin/overview")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <div className="h-48 border-2 border-[#2B1233] bg-white animate-pulse" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
          Platform Usage & Audit Log
        </h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Current period: <strong>{data.period}</strong> (Demo phase, billing disabled)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Usage Events ({data.period})</CardTitle>
          <CardDescription>Aggregated across all tenant workspaces.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {data.periodUsage.length === 0 ? (
            <div className="col-span-full text-sm font-medium">
              No usage events recorded in this period yet. Send a message in any simulator to generate usage.
            </div>
          ) : (
            data.periodUsage.map((u) => (
              <div
                key={u.eventType}
                className="border-2 border-[#2B1233] p-3 bg-[#FBEFE6]"
              >
                <div className="text-xs font-bold uppercase text-[#2B1233]/80">
                  {u.eventType}
                </div>
                <div className="wf-display-num text-3xl text-[#2B1233] mt-1">{u.count}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
        </CardHeader>
        <CardContent className="divide-y-2 divide-[#2B1233]/15 p-0">
          {data.recentAuditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="default">{log.action}</Badge>
                <span className="text-xs font-medium text-[#2B1233]/80">
                  {log.business?.name || "Platform"} · {log.actor?.name || "System"}
                </span>
              </div>
              <span className="text-xs font-bold text-[#2B1233]/70">
                {formatRelativeTime(log.createdAt)}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
