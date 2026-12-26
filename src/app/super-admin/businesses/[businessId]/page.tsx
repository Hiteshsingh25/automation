"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink, Smartphone } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatRelativeTime } from "@/lib/utils";

interface BusinessDetail {
  id: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
  planTier: "STARTER" | "GROWTH" | "ENTERPRISE";
  monthlyMessageLimit: number;
  profile: { category: string; description: string } | null;
  botConfig: { displayName: string; publishStatus: string; automationEnabled: boolean } | null;
  whatsappConnection: { status: string } | null;
  members: Array<{
    id: string;
    role: string;
    status: string;
    user: { id: string; name: string; email: string };
  }>;
  _count: {
    conversations: number;
    messages: number;
    knowledgeItems: number;
    workflows: number;
    leads: number;
    supportTickets: number;
  };
}

export default function SuperAdminBusinessDetailPage() {
  const params = useParams<{ businessId: string }>();
  const [biz, setBiz] = useState<BusinessDetail | null>(null);
  const [logs, setLogs] = useState<
    Array<{ id: string; action: string; createdAt: string; actor: { name: string } | null }>
  >([]);
  const [status, setStatus] = useState("ACTIVE");
  const [planTier, setPlanTier] = useState("STARTER");
  const [limit, setLimit] = useState("1000");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/super-admin/businesses/${params.businessId}`);
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to load business");
      return;
    }
    setBiz(json.business);
    setLogs(json.recentLogs || []);
    setStatus(json.business.status);
    setPlanTier(json.business.planTier);
    setLimit(String(json.business.monthlyMessageLimit));
  }, [params.businessId]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/super-admin/businesses/${params.businessId}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          if (!cancelled) setError(json.error || "Failed to load business");
          return;
        }
        if (!cancelled) {
          setBiz(json.business);
          setLogs(json.recentLogs || []);
          setStatus(json.business.status);
          setPlanTier(json.business.planTier);
          setLimit(String(json.business.monthlyMessageLimit));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [params.businessId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    try {
      const res = await fetch(`/api/super-admin/businesses/${params.businessId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          planTier,
          monthlyMessageLimit: Number(limit),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      setNotice("Workspace settings updated.");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetOwnerPassword(userId: string) {
    if (newPassword.length < 8) {
      setError("Enter a new password of at least 8 characters first.");
      return;
    }
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/super-admin/businesses/${params.businessId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resetOwnerPassword: { userId, newPassword },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Password reset failed");
      return;
    }
    setNewPassword("");
    setNotice("Owner/member password updated.");
    load();
  }

  if (error && !biz) return <Alert variant="error">{error}</Alert>;
  if (!biz) return <div className="h-48 border-2 border-[#2B1233] bg-white animate-pulse" />;

  return (
    <div className="space-y-6">
      <Link
        href="/super-admin/businesses"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2B1233] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Businesses
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">{biz.name}</h1>
            <Badge variant={biz.status === "ACTIVE" ? "success" : "warning"}>
              {biz.status}
            </Badge>
            <Badge variant="warning">{biz.whatsappConnection?.status || "SIMULATOR_ONLY"}</Badge>
          </div>
          <p className="text-sm font-medium text-[#2B1233]/80 mt-1">
            Slug: <code>{biz.slug}</code> · {biz.profile?.category || "General"}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/demo/${biz.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#2B1233] bg-[#B9A5F0] hover:bg-[#FF7A2F] px-3 py-2 text-sm font-bold text-[#2B1233]"
          >
            <Smartphone className="h-4 w-4" />
            Launch Simulator
          </Link>
          <Link
            href={`/app/${biz.slug}/dashboard`}
            className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#2B1233] bg-[#2B1233] hover:bg-[#FF7A2F] hover:text-[#2B1233] px-3 py-2 text-sm font-bold text-[#FBEFE6]"
          >
            Open in Support Mode
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {[
          ["Chats", biz._count.conversations],
          ["Messages", biz._count.messages],
          ["Knowledge", biz._count.knowledgeItems],
          ["Workflows", biz._count.workflows],
          ["Leads", biz._count.leads],
          ["Tickets", biz._count.supportTickets],
        ].map(([label, val]) => (
          <Card key={String(label)}>
            <CardContent className="pt-4 pb-4">
              <div className="text-xs font-bold uppercase text-[#2B1233]/75">{label}</div>
              <div className="wf-display-num text-3xl text-[#2B1233] mt-1">{val}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Workspace Controls & Limits</CardTitle>
            <CardDescription>Manage status, plan tier, and message quota.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label>Workspace Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Plan Tier</Label>
                  <Select value={planTier} onChange={(e) => setPlanTier(e.target.value)}>
                    <option value="STARTER">STARTER</option>
                    <option value="GROWTH">GROWTH</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </Select>
                </div>
                <div>
                  <Label>Monthly Message Limit</Label>
                  <Input
                    type="number"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Controls"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Members & Access Reset</CardTitle>
            <CardDescription>Reset password for an owner or team member.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>New Password (if resetting)</Label>
              <Input
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
              />
            </div>
            <div className="divide-y-2 divide-[#2B1233]/15">
              {biz.members.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#2B1233] flex items-center gap-2">
                      <span>{m.user.name}</span>
                      <Badge variant="default">{m.role}</Badge>
                    </div>
                    <div className="text-xs font-medium text-[#2B1233]/75">{m.user.email}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => handleResetOwnerPassword(m.user.id)}
                  >
                    Reset Password
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Business Audit Logs</CardTitle>
        </CardHeader>
        <CardContent className="divide-y-2 divide-[#2B1233]/15 p-0">
          {logs.length === 0 ? (
            <div className="p-5 text-sm font-medium">No audit events recorded yet.</div>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <span className="font-bold text-[#2B1233]">{l.action}</span>
                <span className="font-medium text-[#2B1233]/75">
                  {l.actor?.name || "System"} · {formatRelativeTime(l.createdAt)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
