"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Bot,
  CheckCheck,
  Inbox,
  Plus,
  RotateCcw,
  Send,
  Smartphone,
  User,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/fields";
import { cn, formatRelativeTime } from "@/lib/utils";

interface SimData {
  business: {
    id: string;
    name: string;
    slug: string;
    category: string;
    botDisplayName: string;
    greetingMessage: string;
    publishStatus: string;
    automationEnabled: boolean;
  };
  isMockMode: boolean;
  connectionLabel: string;
  conversations: Array<{
    id: string;
    status: string;
    automationPaused: boolean;
    lastMessageAt: string;
    lastMessagePreview: string;
    contact: { id: string; name: string; phone: string };
  }>;
  activeConversation: {
    id: string;
    status: string;
    automationPaused: boolean;
    contact: { id: string; name: string; phone: string };
  } | null;
  messages: Array<{
    id: string;
    direction: "INBOUND" | "OUTBOUND";
    senderType: "CUSTOMER" | "BOT" | "AGENT" | "SYSTEM_NOTE";
    content: string;
    metadata?: { isMock?: boolean; provider?: string; workflowName?: string } | null;
    createdAt: string;
  }>;
}

const SAMPLE_PROMPTS = [
  "What are your opening hours?",
  "How much does your service cost?",
  "I need to book an appointment tomorrow",
  "I want to talk to a human agent",
];

export default function DemoSimulatorPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [data, setData] = useState<SimData | null>(null);
  const [selectedPhone, setSelectedPhone] = useState<string>("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [showNewCustomer, setShowNewCustomer] = useState(false);

  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pausedNotice, setPausedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadSimulator = useCallback(
    async (phoneOverride?: string) => {
      const targetPhone = phoneOverride ?? selectedPhone;
      const qs = targetPhone ? `?phone=${encodeURIComponent(targetPhone)}` : "";
      const res = await fetch(`/api/simulator/businesses/${businessSlug}${qs}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load simulator");
        return;
      }
      setData(json);
      if (!selectedPhone && json.activeConversation?.contact?.phone) {
        setSelectedPhone(json.activeConversation.contact.phone);
      }
    },
    [businessSlug, selectedPhone]
  );

  useEffect(() => {
    let cancelled = false;
    const qs = selectedPhone ? `?phone=${encodeURIComponent(selectedPhone)}` : "";
    fetch(`/api/simulator/businesses/${businessSlug}${qs}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          if (!cancelled) setError(json.error || "Failed to load simulator");
          return;
        }
        if (!cancelled) {
          setData(json);
          if (!selectedPhone && json.activeConversation?.contact?.phone) {
            setSelectedPhone(json.activeConversation.contact.phone);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [businessSlug, selectedPhone]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages?.length, sending]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const phone = selectedPhone || "+1-555-9901";
    const contactName =
      data?.conversations.find((c) => c.contact.phone === phone)?.contact.name ||
      "Walk-in Demo Customer";

    setSending(true);
    setError(null);
    setPausedNotice(null);
    setMessageInput("");

    try {
      const res = await fetch(`/api/simulator/businesses/${businessSlug}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactPhone: phone,
          contactName,
          content: trimmed,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to send message");
      }

      if (json.pausedReason === "HUMAN_TAKEOVER") {
        setPausedNotice(
          "Bot automation is paused because a human agent took over this conversation. Your message was saved to the Inbox."
        );
      } else if (json.pausedReason === "BOT_DISABLED") {
        setPausedNotice(
          "Automated replies are currently paused or in Draft mode in Bot Settings. Your message was saved to the Inbox."
        );
      }

      await loadSimulator(phone);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  async function handleResetChat() {
    const phone = selectedPhone || "+1-555-9901";
    await fetch(`/api/simulator/businesses/${businessSlug}/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactPhone: phone }),
    });
    setPausedNotice(null);
    await loadSimulator(phone);
  }

  function handleCreateDemoCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!newCustomerPhone.trim()) return;
    const phone = newCustomerPhone.trim();
    setSelectedPhone(phone);
    setShowNewCustomer(false);
    setNewCustomerName("");
    setNewCustomerPhone("");
    loadSimulator(phone);
  }

  if (error && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-100">
        <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 text-rose-600 mx-auto" />
          <h1 className="font-semibold text-slate-900">Simulator Unavailable</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link href="/" className="text-sm text-emerald-700 underline block">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm text-slate-500">
        Loading Demo Simulator...
      </div>
    );
  }

  const isTakeoverActive = data.activeConversation?.automationPaused ?? false;

  return (
    <div className="min-h-screen bg-slate-200/70 flex flex-col">
      {/* Top Demo Banner */}
      <div className="bg-slate-900 text-slate-100 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="warning">Demo / Simulator</Badge>
          <span>
            Simulated local WhatsApp conversation for <strong>{data.business.name}</strong>.
            Messages are NOT sent to real WhatsApp numbers.
          </span>
        </div>
        <div className="flex items-center gap-3">
          {data.isMockMode && (
            <span className="text-amber-300">Mock AI Provider (no OPENAI_API_KEY)</span>
          )}
          <Link
            href={`/app/${data.business.slug}/inbox`}
            className="inline-flex items-center gap-1 text-emerald-300 hover:underline font-medium"
          >
            <Inbox className="h-3.5 w-3.5" />
            View in Business Inbox
          </Link>
        </div>
      </div>

      {/* Main Simulator Frame */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-5 flex flex-col">
        <div className="flex-1 rounded-2xl border border-slate-300 bg-white shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[640px]">
          {/* Left Panel: Demo Customers */}
          <aside className="md:col-span-4 border-r border-slate-200 bg-white flex flex-col">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-emerald-600" />
                <span className="font-semibold text-sm text-slate-900">Demo Customers</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowNewCustomer((v) => !v)}
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </Button>
            </div>

            {showNewCustomer && (
              <form
                onSubmit={handleCreateDemoCustomer}
                className="p-3 bg-emerald-50/70 border-b border-emerald-200 space-y-2"
              >
                <Input
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="Customer name (optional)"
                  className="h-8 text-xs"
                />
                <Input
                  required
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="Demo phone (e.g. +1-555-9055)"
                  className="h-8 text-xs"
                />
                <Button type="submit" size="sm" className="w-full">
                  Start Chat Thread
                </Button>
              </form>
            )}

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {data.conversations.length === 0 ? (
                <div className="p-5 text-xs text-slate-500">
                  No demo conversations yet. Send a message on the right to start one!
                </div>
              ) : (
                data.conversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setSelectedPhone(conv.contact.phone);
                      setPausedNotice(null);
                      loadSimulator(conv.contact.phone);
                    }}
                    className={cn(
                      "w-full text-left p-3.5 hover:bg-slate-50 cursor-pointer transition-colors",
                      selectedPhone === conv.contact.phone && "bg-emerald-50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900 truncate">
                        {conv.contact.name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{conv.contact.phone}</div>
                    <p className="text-xs text-slate-600 mt-1 truncate">
                      {conv.lastMessagePreview || "No messages"}
                    </p>
                    {conv.automationPaused && (
                      <Badge variant="warning" className="mt-1.5">
                        Human Takeover
                      </Badge>
                    )}
                  </button>
                ))
              )}
            </div>
          </aside>

          {/* Right Panel: Chat Window */}
          <section className="md:col-span-8 flex flex-col bg-[#efeae2]">
            {/* Chat Header */}
            <div className="px-4 py-3 bg-[#075e54] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-full bg-emerald-400/20 border border-emerald-200/40 flex items-center justify-center shrink-0">
                  <Bot className="h-5 w-5 text-emerald-100" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm truncate">
                      {data.business.botDisplayName}
                    </span>
                    <span className="text-[10px] bg-amber-300 text-slate-900 font-semibold px-2 py-0.5 rounded-full">
                      Simulator
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-100 truncate">
                    {data.business.name} ·{" "}
                    {isTakeoverActive
                      ? "Human agent handling chat"
                      : data.business.publishStatus === "PUBLISHED"
                        ? "Bot online"
                        : `Bot ${data.business.publishStatus}`}
                  </div>
                </div>
              </div>

              <Button
                size="sm"
                variant="secondary"
                onClick={handleResetChat}
                className="bg-white/15 hover:bg-white/25 text-white border-white/20 shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Chat
              </Button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[460px]">
              {/* Initial Greeting Bubble */}
              {data.messages.length === 0 && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-xl rounded-tl-none bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-xs">
                    <div className="text-[10px] font-semibold text-emerald-700 mb-0.5">
                      {data.business.botDisplayName}
                    </div>
                    {data.business.greetingMessage}
                  </div>
                </div>
              )}

              {data.messages.map((msg) => {
                // Note: from the customer's perspective in simulator:
                // INBOUND (customer) is on the right (sent by customer), OUTBOUND (bot/agent) is on the left!
                const isCustomer = msg.direction === "INBOUND";
                return (
                  <div
                    key={msg.id}
                    className={cn("flex", isCustomer ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[80%] rounded-xl px-3.5 py-2 text-sm shadow-xs",
                        isCustomer
                          ? "bg-[#d9fdd3] text-slate-900 rounded-tr-none"
                          : "bg-white text-slate-900 rounded-tl-none"
                      )}
                    >
                      {!isCustomer && (
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 mb-0.5">
                          {msg.senderType === "AGENT" ? (
                            <>
                              <User className="h-3 w-3 text-sky-600" />
                              <span className="text-sky-700">Human Agent</span>
                            </>
                          ) : (
                            <>
                              <Bot className="h-3 w-3" />
                              <span>{data.business.botDisplayName}</span>
                              {msg.metadata?.isMock && (
                                <span className="text-amber-700 font-normal">(Mock)</span>
                              )}
                              {msg.metadata?.workflowName && (
                                <span className="text-slate-500 font-normal">
                                  · {msg.metadata.workflowName}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      )}
                      <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                      <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-400">
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isCustomer && <CheckCheck className="h-3 w-3 text-sky-500" />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-xl rounded-tl-none bg-white px-4 py-2.5 text-xs text-slate-500 shadow-xs animate-pulse">
                    {data.business.botDisplayName} is typing...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Notices */}
            {(pausedNotice || isTakeoverActive || error) && (
              <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-xs text-amber-900">
                {error ||
                  pausedNotice ||
                  "Human takeover is active for this chat. Automated bot replies are paused; replies from agents in the Inbox will appear here."}
              </div>
            )}

            {/* Quick Prompt Chips */}
            <div className="px-3 pt-2 pb-1 bg-slate-100 border-t border-slate-200 flex gap-1.5 overflow-x-auto">
              {SAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  disabled={sending}
                  className="text-[11px] whitespace-nowrap rounded-full bg-white border border-slate-300 hover:bg-slate-50 px-2.5 py-1 text-slate-700 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(messageInput);
              }}
              className="p-3 bg-slate-100 flex items-center gap-2"
            >
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Type a simulated customer message..."
                className="flex-1 bg-white rounded-full px-4"
                disabled={sending}
              />
              <Button
                type="submit"
                disabled={sending || !messageInput.trim()}
                className="rounded-full h-9 w-9 p-0 shrink-0"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
