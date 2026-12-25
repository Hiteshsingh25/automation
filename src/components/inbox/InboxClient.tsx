"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bot,
  PauseCircle,
  PlayCircle,
  Search,
  Send,
  UserCheck,
  CheckCircle2,
  RotateCcw,
  StickyNote,
} from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { cn, formatRelativeTime } from "@/lib/utils";

interface ConversationSummary {
  id: string;
  channel?: "SIMULATOR" | "WHATSAPP_CLOUD";
  status: "OPEN" | "PENDING_HUMAN" | "CLOSED";
  automationPaused: boolean;
  assignedToUserId: string | null;
  lastMessageAt: string;
  lastMessagePreview: string;
  contact: { id: string; name: string; phone: string; email: string; tags: string[] };
  assignedTo: { id: string; name: string } | null;
}

interface ConversationMessage {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  senderType: "CUSTOMER" | "BOT" | "AGENT" | "SYSTEM_NOTE";
  provider?: "SIMULATOR" | "META_CLOUD_API";
  status?: "RECEIVED" | "SENT" | "DELIVERED" | "READ" | "FAILED";
  errorDetails?: string | null;
  content: string;
  isInternalNote: boolean;
  createdAt: string;
  senderUser: { id: string; name: string } | null;
  metadata?: { isMock?: boolean; provider?: string; workflowName?: string } | null;
}

interface ConversationDetail extends ConversationSummary {
  messages: ConversationMessage[];
  leads: Array<{ id: string; interest: string; status: string; createdAt: string }>;
  supportTickets: Array<{ id: string; subject: string; status: string; priority: string }>;
}

interface AgentOption {
  id: string;
  name: string;
  role: string;
}

const FILTERS = [
  { id: "ALL", label: "All" },
  { id: "OPEN", label: "Open" },
  { id: "UNASSIGNED", label: "Unassigned" },
  { id: "ASSIGNED_ME", label: "Assigned to me" },
  { id: "BOT_ACTIVE", label: "Bot active" },
  { id: "HUMAN_TAKEOVER", label: "Human takeover" },
  { id: "CLOSED", label: "Closed" },
];

export function InboxClient({ initialConversationId }: { initialConversationId?: string }) {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const router = useRouter();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [replyText, setReplyText] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    const qs = new URLSearchParams({ filter });
    if (search.trim()) qs.set("search", search.trim());
    const res = await fetch(`/api/businesses/${businessSlug}/conversations?${qs.toString()}`);
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to load inbox");
      return;
    }
    setConversations(json.conversations || []);
    setAgents(json.agents || []);
    if (!selectedId && json.conversations?.length > 0) {
      setSelectedId(json.conversations[0].id);
    }
  }, [businessSlug, filter, search, selectedId]);

  const loadDetail = useCallback(
    async (convId: string) => {
      const res = await fetch(`/api/businesses/${businessSlug}/conversations/${convId}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load conversation");
        return;
      }
      setDetail(json.conversation);
    },
    [businessSlug]
  );

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ filter });
    if (search.trim()) qs.set("search", search.trim());
    fetch(`/api/businesses/${businessSlug}/conversations?${qs.toString()}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          if (!cancelled) setError(json.error || "Failed to load inbox");
          return;
        }
        if (!cancelled) {
          setConversations(json.conversations || []);
          setAgents(json.agents || []);
          if (!selectedId && json.conversations?.length > 0) {
            setSelectedId(json.conversations[0].id);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [businessSlug, filter, search, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    fetch(`/api/businesses/${businessSlug}/conversations/${selectedId}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          if (!cancelled) setError(json.error || "Failed to load conversation");
          return;
        }
        if (!cancelled) {
          setDetail(json.conversation);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [businessSlug, selectedId]);

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/businesses/${businessSlug}/conversations/${selectedId}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: replyText, isInternalNote }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Reply failed");
      setReplyText("");
      setIsInternalNote(false);
      await Promise.all([loadDetail(selectedId), loadList()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  }

  async function handleTakeoverOrResume(mode: "takeover" | "resume") {
    if (!selectedId) return;
    const res = await fetch(
      `/api/businesses/${businessSlug}/conversations/${selectedId}/${mode}`,
      { method: "POST" }
    );
    if (res.ok) {
      await Promise.all([loadDetail(selectedId), loadList()]);
    }
  }

  async function handleAssign(agentId: string) {
    if (!selectedId) return;
    const res = await fetch(
      `/api/businesses/${businessSlug}/conversations/${selectedId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignedToUserId: agentId || null }),
      }
    );
    if (res.ok) {
      await Promise.all([loadDetail(selectedId), loadList()]);
    }
  }

  async function handleToggleClose(nextStatus: "CLOSED" | "OPEN") {
    if (!selectedId) return;
    const res = await fetch(
      `/api/businesses/${businessSlug}/conversations/${selectedId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      }
    );
    if (res.ok) {
      await Promise.all([loadDetail(selectedId), loadList()]);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Conversation Inbox</h1>
          <p className="text-sm text-slate-500">
            Monitor bot replies, take over chats manually, add internal notes, and resume automation.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => { loadList(); if (selectedId) loadDetail(selectedId); }}>
          <RotateCcw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[620px]">
        {/* Left List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or demo phone..."
                className="pl-9 h-8 text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "text-[11px] rounded-full px-2.5 py-1 font-medium cursor-pointer transition-colors",
                    filter === f.id
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No conversations match this filter.{" "}
                <Link href={`/demo/${businessSlug}`} target="_blank" className="text-emerald-700 underline">
                  Open Simulator
                </Link>
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedId(c.id);
                    router.replace(`/app/${businessSlug}/inbox/${c.id}`, { scroll: false });
                  }}
                  className={cn(
                    "w-full text-left p-3.5 hover:bg-slate-50 transition-colors cursor-pointer",
                    selectedId === c.id && "bg-emerald-50/70 border-l-4 border-l-emerald-600"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 truncate">
                      {c.contact.name}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatRelativeTime(c.lastMessageAt)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">{c.contact.phone}</div>
                  <p className="text-xs text-slate-600 mt-1 truncate">
                    {c.lastMessagePreview || "No messages"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    <Badge variant={c.channel === "WHATSAPP_CLOUD" ? "info" : "default"}>
                      {c.channel === "WHATSAPP_CLOUD" ? "WhatsApp" : "Simulator"}
                    </Badge>
                    {c.automationPaused ? (
                      <Badge variant="warning">Human Takeover</Badge>
                    ) : (
                      <Badge variant="success">Bot Active</Badge>
                    )}
                    {c.status === "CLOSED" && <Badge variant="default">Closed</Badge>}
                    {c.assignedTo && (
                      <Badge variant="info">{c.assignedTo.name.split(" ")[0]}</Badge>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Detail Thread */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white flex flex-col overflow-hidden">
          {!detail ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 p-8">
              Select a conversation from the left to view messages and take actions.
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold text-slate-900">{detail.contact.name}</h2>
                    <span className="text-xs text-slate-500">{detail.contact.phone}</span>
                    <Badge variant={detail.channel === "WHATSAPP_CLOUD" ? "info" : "default"}>
                      {detail.channel === "WHATSAPP_CLOUD" ? "WhatsApp Cloud" : "Simulator"}
                    </Badge>
                    <Badge variant={detail.automationPaused ? "warning" : "success"}>
                      {detail.automationPaused ? "Automation Paused (Human)" : "Bot Active"}
                    </Badge>
                    <Badge variant="default">{detail.status}</Badge>
                  </div>
                  {(detail.leads.length > 0 || detail.supportTickets.length > 0) && (
                    <div className="text-xs text-slate-500 mt-1">
                      {detail.leads.length} lead(s) · {detail.supportTickets.length} support ticket(s)
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={detail.assignedToUserId ?? ""}
                    onChange={(e) => handleAssign(e.target.value)}
                    className="h-8 w-40 text-xs"
                    aria-label="Assign agent"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.role})
                      </option>
                    ))}
                  </Select>

                  {detail.automationPaused ? (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleTakeoverOrResume("resume")}
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Resume Bot
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleTakeoverOrResume("takeover")}
                    >
                      <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                      Take Over (Pause Bot)
                    </Button>
                  )}

                  {detail.status === "CLOSED" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleClose("OPEN")}
                    >
                      Reopen
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleClose("CLOSED")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Close
                    </Button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50/40 max-h-[440px]">
                {detail.messages.map((m) => {
                  if (m.isInternalNote || m.senderType === "SYSTEM_NOTE") {
                    return (
                      <div
                        key={m.id}
                        className="mx-auto max-w-lg rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2"
                      >
                        <StickyNote className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold">Internal Note</span>
                          {m.senderUser ? ` (${m.senderUser.name})` : ""}: {m.content}
                        </div>
                      </div>
                    );
                  }

                  const isCustomer = m.direction === "INBOUND";
                  return (
                    <div
                      key={m.id}
                      className={cn("flex", isCustomer ? "justify-start" : "justify-end")}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] rounded-xl px-3.5 py-2.5 text-sm shadow-xs",
                          isCustomer
                            ? "bg-white border border-slate-200 text-slate-900"
                            : m.senderType === "AGENT"
                              ? "bg-sky-600 text-white"
                              : "bg-emerald-600 text-white"
                        )}
                      >
                        <div className="flex items-center gap-1.5 text-[10px] opacity-80 mb-1">
                          {isCustomer ? (
                            <span>Customer</span>
                          ) : m.senderType === "AGENT" ? (
                            <span className="inline-flex items-center gap-1">
                              <UserCheck className="h-3 w-3" />
                              {m.senderUser?.name || "Agent"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <Bot className="h-3 w-3" />
                              Bot{m.metadata?.isMock ? " (Mock)" : ""}
                            </span>
                          )}
                          <span>· {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          {m.provider === "META_CLOUD_API" && m.status && (
                            <span>· {m.status}</span>
                          )}
                        </div>
                        <div className="whitespace-pre-wrap">{m.content}</div>
                        {m.status === "FAILED" && m.errorDetails && (
                          <div className="mt-1.5 text-[11px] bg-rose-900/30 rounded px-2 py-1">
                            Delivery failed: {m.errorDetails}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Manual Reply Box */}
              <form onSubmit={handleSendReply} className="p-3 border-t border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="accent-amber-600"
                    />
                    Send as internal team note (hidden from customer)
                  </label>
                  {!detail.automationPaused && !isInternalNote && (
                    <span className="text-[11px] text-amber-700">
                      Tip: Click &quot;Take Over&quot; to pause automatic bot replies.
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      isInternalNote
                        ? "Write an internal note for teammates..."
                        : "Write a manual reply to the customer..."
                    }
                    className="min-h-[56px] flex-1"
                  />
                  <Button type="submit" disabled={sending || !replyText.trim()} className="self-end">
                    <Send className="h-4 w-4" />
                    {isInternalNote ? "Add Note" : "Send"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
