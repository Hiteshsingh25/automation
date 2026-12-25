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

  if (!data) return <div className="h-48 bg-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Usage & Audit Log</h1>
        <p className="text-sm text-slate-500">
          Current billing period: <strong>{data.period}</strong> (Demo phase, billing disabled)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Usage Events ({data.period})</CardTitle>
          <CardDescription>Aggregated across all tenant workspaces.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {data.periodUsage.length === 0 ? (
            <div className="col-span-full text-sm text-slate-500">
              No usage events recorded in this period yet. Send a message in any simulator to generate usage.
            </div>
          ) : (
            data.periodUsage.map((u) => (
              <div key={u.eventType} className="rounded-lg border border-slate-200 p-3 bg-slate-50">
                <div className="text-xs font-medium text-slate-500">{u.eventType}</div>
                <div className="text-xl font-bold text-slate-900 mt-1">{u.count}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {data.recentAuditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="default">{log.action}</Badge>
                <span className="text-slate-600 text-xs">
                  {log.business?.name || "Platform"} · {log.actor?.name || "System"}
                </span>
              </div>
              <span className="text-xs text-slate-400">{formatRelativeTime(log.createdAt)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
