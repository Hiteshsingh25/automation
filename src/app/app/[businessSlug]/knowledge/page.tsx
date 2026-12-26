"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Search, Trash2, Edit3, Check, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatRelativeTime } from "@/lib/utils";

interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  category: string;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  keywords: string[];
  updatedAt: string;
}

const CATEGORIES = [
  "FAQ",
  "PRODUCT",
  "SERVICE",
  "PRICING",
  "BUSINESS_INFO",
  "POLICY",
  "SUPPORT",
];

export default function KnowledgeBasePage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [items, setItems] = useState<KnowledgeEntry[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("FAQ");
  const [status, setStatus] = useState<"ACTIVE" | "DRAFT" | "ARCHIVED">("ACTIVE");
  const [keywordsText, setKeywordsText] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (categoryFilter) qs.set("category", categoryFilter);
      const res = await fetch(`/api/businesses/${businessSlug}/knowledge?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load knowledge");
      setItems(json.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load error");
    } finally {
      setLoading(false);
    }
  }, [businessSlug, search, categoryFilter]);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (categoryFilter) qs.set("category", categoryFilter);
    fetch(`/api/businesses/${businessSlug}/knowledge?${qs.toString()}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load knowledge");
        if (!cancelled) {
          setError(null);
          setItems(json.items || []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Load error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [businessSlug, search, categoryFilter]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setCategory("FAQ");
    setStatus("ACTIVE");
    setKeywordsText("");
    setContent("");
  }

  function startEdit(item: KnowledgeEntry) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setStatus(item.status);
    setKeywordsText(item.keywords.join(", "));
    setContent(item.content);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const keywords = keywordsText
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    try {
      const url = editingId
        ? `/api/businesses/${businessSlug}/knowledge/${editingId}`
        : `/api/businesses/${businessSlug}/knowledge`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, status, keywords, content }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");

      setNotice(editingId ? "Knowledge entry updated." : "Knowledge entry added.");
      resetForm();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: KnowledgeEntry) {
    const nextStatus = item.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
    const res = await fetch(`/api/businesses/${businessSlug}/knowledge/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) load();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/businesses/${businessSlug}/knowledge/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (editingId === id) resetForm();
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">Knowledge Base</h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Add approved FAQs, products, services, pricing, and policies. Only active entries
          for this business are retrieved by the bot.
        </p>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>{editingId ? "Edit Knowledge Entry" : "Add Knowledge Entry"}</CardTitle>
            <CardDescription>
              Clear, factual answers help prevent hallucinations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <Label>Title / Question</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Refund & Cancellation Policy"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Category</Label>
                  <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "ACTIVE" | "DRAFT" | "ARCHIVED")}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Keywords (comma-separated)</Label>
                <Input
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="refund, cancel, fee"
                />
              </div>

              <div>
                <Label>Approved Answer / Content</Label>
                <Textarea
                  required
                  className="min-h-[120px]"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Enter exact facts, prices, or policy terms..."
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button type="submit" disabled={saving} className="flex-1">
                  {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {saving ? "Saving..." : editingId ? "Update Entry" : "Add Entry"}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    <X className="h-4 w-4" />
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="pt-4 pb-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#2B1233]/60 absolute left-3 top-3" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search knowledge..."
                  className="pl-9"
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 border-2 border-[#2B1233] bg-white animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm font-bold">
                No knowledge entries match your filter. Add an entry on the left.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <Card key={item.id}>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-sm text-[#2B1233]">{item.title}</h3>
                          <Badge variant="info">{item.category}</Badge>
                          <Badge variant={item.status === "ACTIVE" ? "success" : "default"}>
                            {item.status}
                          </Badge>
                        </div>
                        <p className="text-xs font-bold text-[#2B1233]/65 mt-0.5">
                          Updated {formatRelativeTime(item.updatedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleActive(item)}
                        >
                          {item.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => startEdit(item)}>
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <p className="text-sm font-medium text-[#2B1233] whitespace-pre-wrap">
                      {item.content}
                    </p>

                    {item.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {item.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="text-[11px] font-bold bg-[#FBEFE6] border border-[#2B1233] text-[#2B1233] px-2 py-0.5"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
