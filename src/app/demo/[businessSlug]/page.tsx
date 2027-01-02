"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Bot,
  Inbox,
  Plus,
  RotateCcw,
  Send,
  Smartphone,
  User,
  AlertTriangle,
  ArrowLeft,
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
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#2B1233]">
        <div className="max-w-md border-2 border-[#FBEFE6] bg-[#FBEFE6] text-[#2B1233] p-6 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 text-[#FF7A2F] mx-auto" />
          <h1 className="wf-page-title text-2xl">Simulator Unavailable</h1>
          <p className="text-sm font-medium">{error}</p>
          <Link href="/" className="text-sm font-bold underline block">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#2B1233] text-sm font-bold text-[#FBEFE6]">
        Loading Demo Simulator...
      </div>
    );
  }

  const isTakeoverActive = data.activeConversation?.automationPaused ?? false;

  return (
    <div className="min-h-screen bg-[#2B1233] flex flex-col">
      {/* Top Demo Banner */}
      <div className="bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#FBEFE6]/25 px-4 md:px-8 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-bold text-[#FBEFE6] hover:text-[#FF7A2F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <Badge variant="warning">Demo / Simulator</Badge>
          <span className="font-medium">
            Simulated local conversation for <strong>{data.business.name}</strong>. Messages
            stay inside this app.
          </span>
        </div>
        <div className="flex items-center gap-3">
          {data.isMockMode && (
            <span className="font-bold text-[#B9A5F0]">
              Mock AI Provider (no OPENAI_API_KEY)
            </span>
          )}
          <Link
            href={`/app/${data.business.slug}/inbox`}
            className="inline-flex items-center gap-1.5 border-2 border-[#FBEFE6] bg-[#B9A5F0] text-[#2B1233] px-2.5 py-1 rounded-[6px] font-bold hover:bg-[#FF7A2F] transition-colors"
          >
            <Inbox className="h-3.5 w-3.5" />
            View in Business Inbox
          </Link>
        </div>
      </div>

      {/* Main Simulator Frame */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 flex flex-col">
        <div className="flex-1 rounded-[16px] border-2 border-[#FBEFE6] bg-[#FBEFE6] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[640px]">
          {/* Left Panel: Demo Customers */}
          <aside className="md:col-span-4 border-b-2 md:border-b-0 md:border-r-2 border-[#2B1233] bg-white flex flex-col">
            <div className="p-3.5 bg-[#B9A5F0] border-b-2 border-[#2B1233] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#2B1233]" />
                <span className="font-bold text-sm uppercase text-[#2B1233]">
                  Demo Customers
                </span>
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
                className="p-3 bg-[#FBEFE6] border-b-2 border-[#2B1233] space-y-2"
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

            <div className="flex-1 divide-y-2 divide-[#2B1233]/15 overflow-y-auto">
              {data.conversations.length === 0 ? (
                <div className="p-5 text-xs font-medium text-[#2B1233]/80">
                  No demo conversations yet. Send a message on the right to start one.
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
                      "w-full text-left p-3.5 hover:bg-[#FBEFE6] cursor-pointer transition-colors",
                      selectedPhone === conv.contact.phone &&
                        "bg-[#FF7A2F]/25 border-l-4 border-l-[#2B1233]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#2B1233] truncate">
                        {conv.contact.name}
                      </span>
                      <span className="text-[11px] font-bold text-[#2B1233]/70">
                        {formatRelativeTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#2B1233]/75">
                      {conv.contact.phone}
                    </div>
                    <p className="text-xs text-[#2B1233]/85 mt-1 truncate">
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

          {/* Right Panel: Comuni Bold Blocks Chat Window */}
          <section className="md:col-span-8 flex flex-col bg-[#FBEFE6]">
            {/* Chat Header */}
            <div className="px-4 py-3.5 bg-[#2B1233] text-[#FBEFE6] border-b-2 border-[#2B1233] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-[6px] border-2 border-[#FBEFE6] bg-[#FF7A2F] text-[#2B1233] flex items-center justify-center shrink-0">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm truncate">
                      {data.business.botDisplayName}
                    </span>
                    <Badge variant="success">Simulator</Badge>
                  </div>
                  <div className="text-[11px] text-[#FBEFE6]/85 truncate">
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
                variant="outline"
                onClick={handleResetChat}
                className="shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Chat
              </Button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[460px] bg-[#FBEFE6]">
              {data.messages.length === 0 && (
                <div className="flex justify-start">
                  <div className="max-w-[82%] rounded-[16px] border-2 border-[#2B1233] bg-[#B9A5F0] px-4 py-3 text-sm text-[#2B1233]">
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-1">
                      {data.business.botDisplayName}
                    </div>
                    {data.business.greetingMessage}
                  </div>
                </div>
              )}

              {data.messages.map((msg) => {
                const isCustomer = msg.direction === "INBOUND";
                const isAgent = msg.senderType === "AGENT";
                return (
                  <div
                    key={msg.id}
                    className={cn("flex", isCustomer ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[82%] rounded-[16px] border-2 border-[#2B1233] px-4 py-2.5 text-sm",
                        isCustomer
                          ? "bg-[#FF7A2F] text-[#2B1233]"
                          : isAgent
                            ? "bg-[#2B1233] text-[#FBEFE6]"
                            : "bg-[#B9A5F0] text-[#2B1233]"
                      )}
                    >
                      {!isCustomer && (
                        <div
                          className={cn(
                            "flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mb-1",
                            isAgent ? "text-[#FF7A2F]" : "text-[#2B1233]"
                          )}
                        >
                          {isAgent ? (
                            <>
                              <User className="h-3 w-3" />
                              <span>Human Agent</span>
                            </>
                          ) : (
                            <>
                              <Bot className="h-3 w-3" />
                              <span>{data.business.botDisplayName}</span>
                              {msg.metadata?.isMock && <span>(Mock)</span>}
                              {msg.metadata?.workflowName && (
                                <span>· {msg.metadata.workflowName}</span>
                              )}
                            </>
                          )}
                        </div>
                      )}
                      <div className="whitespace-pre-wrap leading-relaxed font-medium">
                        {msg.content}
                      </div>
                      <div
                        className={cn(
                          "flex items-center justify-end gap-1 mt-1 text-[10px] font-bold",
                          isAgent ? "text-[#FBEFE6]/75" : "text-[#2B1233]/70"
                        )}
                      >
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-[16px] border-2 border-[#2B1233] bg-[#B9A5F0] px-4 py-2.5 text-xs font-bold text-[#2B1233]">
                    {data.business.botDisplayName} is typing...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {(pausedNotice || isTakeoverActive || error) && (
              <div className="px-4 py-2.5 bg-[#FF7A2F] border-t-2 border-[#2B1233] text-xs font-bold text-[#2B1233]">
                {error ||
                  pausedNotice ||
                  "Human takeover is active for this chat. Automated bot replies are paused; replies from agents in the Inbox will appear here."}
              </div>
            )}

            {/* Quick Prompt Chips */}
            <div className="px-3 pt-2.5 pb-2 bg-[#B9A5F0]/50 border-t-2 border-[#2B1233] flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  disabled={sending}
                  className="text-[11px] font-bold whitespace-nowrap rounded-[6px] bg-white border-2 border-[#2B1233] hover:bg-[#FF7A2F] px-2.5 py-1 text-[#2B1233] cursor-pointer transition-colors"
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
              className="p-3 bg-white border-t-2 border-[#2B1233] flex items-center gap-2"
            >
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Type a simulated customer message..."
                className="flex-1"
                disabled={sending}
              />
              <Button
                type="submit"
                disabled={sending || !messageInput.trim()}
                size="icon"
                className="shrink-0 h-10 w-10"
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
