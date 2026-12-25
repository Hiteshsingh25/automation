"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Smartphone, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

interface BusinessRow {
  id: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
  planTier: string;
  monthlyMessageLimit: number;
  profile: { category: string } | null;
  botConfig: { publishStatus: string; automationEnabled: boolean } | null;
  whatsappConnection: { status: string } | null;
  members: Array<{ user: { id: string; name: string; email: string } }>;
  _count: {
    conversations: number;
    messages: number;
    knowledgeItems: number;
    workflows: number;
    leads: number;
  };
}

export default function SuperAdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<BusinessRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBusinesses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const res = await fetch(`/api/super-admin/businesses?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load businesses");
      setBusinesses(json.businesses);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (statusFilter) qs.set("status", statusFilter);
    fetch(`/api/super-admin/businesses?${qs.toString()}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load businesses");
        if (!cancelled) {
          setError(null);
          setBusinesses(json.businesses);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, statusFilter]);

  async function toggleStatus(biz: BusinessRow) {
    const nextStatus = biz.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const res = await fetch(`/api/super-admin/businesses/${biz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      fetchBusinesses();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Business Workspaces</h1>
          <p className="text-sm text-slate-500">
            Create, suspend, inspect, and open tenant workspaces.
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

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by business name or slug..."
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-48">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="ARCHIVED">Archived</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : businesses.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No matching businesses found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {businesses.map((biz) => (
            <Card key={biz.id}>
              <CardContent className="pt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/super-admin/businesses/${biz.id}`}
                      className="font-semibold text-slate-900 hover:text-emerald-700"
                    >
                      {biz.name}
                    </Link>
                    <Badge
                      variant={
                        biz.status === "ACTIVE"
                          ? "success"
                          : biz.status === "SUSPENDED"
                            ? "warning"
                            : "default"
                      }
                    >
                      {biz.status}
                    </Badge>
                    <Badge variant="default">{biz.planTier}</Badge>
                    <Badge variant="info">
                      Bot: {biz.botConfig?.publishStatus ?? "DRAFT"}
                    </Badge>
                    <Badge variant="warning">Demo / Simulator</Badge>
                  </div>
                  <div className="text-xs text-slate-500">
                    Slug: <code>{biz.slug}</code> · Category:{" "}
                    {biz.profile?.category || "General"} · Owner:{" "}
                    {biz.members[0]?.user.email || "Unassigned"}
                  </div>
                  <div className="text-xs text-slate-500">
                    {biz._count.conversations} chats · {biz._count.messages} messages ·{" "}
                    {biz._count.knowledgeItems} knowledge · {biz._count.workflows} workflows ·{" "}
                    {biz._count.leads} leads
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/super-admin/businesses/${biz.id}`}
                    className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Manage
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleStatus(biz)}
                  >
                    {biz.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                  </Button>
                  <Link
                    href={`/demo/${biz.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-medium text-emerald-800"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Simulator
                  </Link>
                  <Link
                    href={`/app/${biz.slug}/dashboard`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Open Workspace
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
