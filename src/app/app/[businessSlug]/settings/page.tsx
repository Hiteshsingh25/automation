"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { UserPlus, Smartphone, Send, Link2, Unlink } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatRelativeTime } from "@/lib/utils";

interface MemberRow {
  id: string;
  role: "OWNER" | "AGENT";
  status: "ACTIVE" | "INVITED" | "DISABLED";
  user: { id: string; name: string; email: string };
}

interface WhatsAppStatusPayload {
  connection: {
    id: string;
    provider: string;
    wabaId: string | null;
    phoneNumberId: string | null;
    displayPhone: string | null;
    status: string;
    isTestConnection: boolean;
    lastWebhookAt: string | null;
    lastError: string | null;
  } | null;
  envReadiness: {
    graphApiVersion: string;
    hasTestToken: boolean;
    hasAppSecret: boolean;
    hasVerifyToken: boolean;
    testPhoneNumberId: string | null;
    testWabaId: string | null;
    maskedTestRecipient: string | null;
    webhookCallbackUrl: string;
  };
  recentWebhookEvents: Array<{
    id: string;
    providerEventId: string;
    eventType: string;
    status: string;
    errorCode: string | null;
    errorMessage: string | null;
    receivedAt: string;
  }>;
}

export default function BusinessSettingsPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [waState, setWaState] = useState<WhatsAppStatusPayload | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("DemoAgent123!");
  const [role, setRole] = useState<"AGENT" | "OWNER">("AGENT");
  const [saving, setSaving] = useState(false);

  const [testMode, setTestMode] = useState<"template" | "text">("template");
  const [testText, setTestText] = useState(
    "Hello from WaFlow Phase 2 test connection!"
  );
  const [sendingTest, setSendingTest] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [memRes, waRes] = await Promise.all([
      fetch(`/api/businesses/${businessSlug}/members`),
      fetch(`/api/businesses/${businessSlug}/whatsapp`),
    ]);
    const memJson = await memRes.json();
    if (memRes.ok) setMembers(memJson.members || []);
    const waJson = await waRes.json();
    if (waRes.ok) setWaState(waJson);
  }, [businessSlug]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch(`/api/businesses/${businessSlug}/members`),
      fetch(`/api/businesses/${businessSlug}/whatsapp`),
    ]).then(async ([memRes, waRes]) => {
      const [memJson, waJson] = await Promise.all([memRes.json(), waRes.json()]);
      if (!cancelled) {
        if (memRes.ok) setMembers(memJson.members || []);
        if (waRes.ok) setWaState(waJson);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [businessSlug]);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/businesses/${businessSlug}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not add member");
      setName("");
      setEmail("");
      setNotice("Team member added.");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add member");
    } finally {
      setSaving(false);
    }
  }

  async function toggleMember(m: MemberRow) {
    const nextStatus = m.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    const res = await fetch(`/api/businesses/${businessSlug}/members`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: m.id, status: nextStatus }),
    });
    if (res.ok) load();
  }

  async function handleConnectionAction(action: "CONNECT_TEST" | "DISCONNECT") {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/businesses/${businessSlug}/whatsapp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to update WhatsApp test connection");
      return;
    }
    setNotice(
      action === "CONNECT_TEST"
        ? "Meta Test Number connected to this business workspace."
        : "WhatsApp test connection disconnected."
    );
    load();
  }

  async function handleTestSend(e: React.FormEvent) {
    e.preventDefault();
    setSendingTest(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/businesses/${businessSlug}/whatsapp/test-send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: testMode,
          templateName: "hello_world",
          languageCode: "en_US",
          text: testText,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Test send failed");
      }
      setNotice(
        `Sent via Meta Cloud API (Message ID: ${json.providerMessageId || "accepted"})`
      );
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test send failed");
    } finally {
      setSendingTest(false);
    }
  }

  const connStatus = waState?.connection?.status || "SIMULATOR_ONLY";
  const isConnected = connStatus === "TESTING" || connStatus === "CONNECTED";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
          Team & WhatsApp Connection
        </h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Manage workspace members and the Phase 2 Meta test connection.
        </p>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#2B1233]" />
                WhatsApp Connection
              </CardTitle>
              <CardDescription className="mt-1">
                Meta Test Number — Development Only (Phase 2). Self-serve Embedded Signup comes in Phase 3.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="info">Meta Test Number — Development Only</Badge>
              <Badge
                variant={
                  isConnected
                    ? "success"
                    : connStatus === "ERROR"
                      ? "danger"
                      : "warning"
                }
              >
                {isConnected ? "Test connected" : connStatus === "ERROR" ? "Error" : "Not connected"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {waState && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3">
                  <div className="font-bold uppercase text-[#2B1233]/75">Graph API Version</div>
                  <div className="font-mono font-bold text-[#2B1233] mt-0.5">
                    {waState.envReadiness.graphApiVersion}
                  </div>
                </div>
                <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3">
                  <div className="font-bold uppercase text-[#2B1233]/75">Phone Number ID</div>
                  <div className="font-mono font-bold text-[#2B1233] mt-0.5 truncate">
                    {waState.connection?.phoneNumberId ||
                      waState.envReadiness.testPhoneNumberId ||
                      "Not set in .env"}
                  </div>
                </div>
                <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3">
                  <div className="font-bold uppercase text-[#2B1233]/75">WABA ID</div>
                  <div className="font-mono font-bold text-[#2B1233] mt-0.5 truncate">
                    {waState.connection?.wabaId ||
                      waState.envReadiness.testWabaId ||
                      "Not set in .env"}
                  </div>
                </div>
                <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3">
                  <div className="font-bold uppercase text-[#2B1233]/75">
                    Allowed Test Recipient
                  </div>
                  <div className="font-mono font-bold text-[#2B1233] mt-0.5">
                    {waState.envReadiness.maskedTestRecipient || "Not set in .env"}
                  </div>
                </div>
              </div>

              <div className="text-xs font-medium text-[#2B1233] space-y-1">
                <div>
                  <strong>Webhook Callback URL:</strong>{" "}
                  <code className="bg-[#FBEFE6] border border-[#2B1233] px-1.5 py-0.5">
                    {waState.envReadiness.webhookCallbackUrl}
                  </code>
                </div>
                <div>
                  <strong>Last Webhook Received:</strong>{" "}
                  {waState.connection?.lastWebhookAt
                    ? formatRelativeTime(waState.connection.lastWebhookAt)
                    : "None yet"}
                </div>
                {waState.connection?.lastError && (
                  <div className="bg-[#2B1233] text-[#FF7A2F] px-2.5 py-1 border-2 border-[#2B1233]">
                    <strong>Last Error:</strong> {waState.connection.lastError}
                  </div>
                )}
              </div>

              {!waState.envReadiness.hasTestToken && (
                <Alert variant="warning">
                  Server <code>.env</code> is missing Meta test credentials (
                  <code>WHATSAPP_TEST_ACCESS_TOKEN</code>,{" "}
                  <code>WHATSAPP_TEST_PHONE_NUMBER_ID</code>,{" "}
                  <code>META_APP_SECRET</code>). Add them to <code>.env</code> and restart the
                  server before linking and testing live delivery.
                </Alert>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {isConnected ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleConnectionAction("DISCONNECT")}
                  >
                    <Unlink className="h-4 w-4" />
                    Disconnect Test Number
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => handleConnectionAction("CONNECT_TEST")}
                    disabled={!waState.envReadiness.hasTestToken}
                  >
                    <Link2 className="h-4 w-4" />
                    Bind Meta Test Number to This Business
                  </Button>
                )}
              </div>

              <form
                onSubmit={handleTestSend}
                className="pt-4 border-t-2 border-[#2B1233]/20 space-y-3"
              >
                <div className="text-sm font-bold uppercase text-[#2B1233]">
                  Send Test Message (Restricted to Configured Test Recipient)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label>Message Type</Label>
                    <Select
                      value={testMode}
                      onChange={(e) => setTestMode(e.target.value as "template" | "text")}
                    >
                      <option value="template">hello_world Template (Initial Opt-in)</option>
                      <option value="text">Session Text Reply (Within 24h Window)</option>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label>
                      {testMode === "template" ? "Template" : "Test Text Content"}
                    </Label>
                    {testMode === "template" ? (
                      <Input value="hello_world (en_US)" disabled />
                    ) : (
                      <Input
                        value={testText}
                        onChange={(e) => setTestText(e.target.value)}
                        placeholder="Enter test message..."
                      />
                    )}
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={sendingTest || !waState.envReadiness.hasTestToken}
                >
                  <Send className="h-4 w-4" />
                  {sendingTest ? "Sending..." : "Send Test WhatsApp Message"}
                </Button>
              </form>

              {waState.recentWebhookEvents.length > 0 && (
                <div className="pt-4 border-t-2 border-[#2B1233]/20 space-y-2">
                  <div className="text-xs font-bold uppercase text-[#2B1233]">
                    Recent Webhook Events
                  </div>
                  <div className="divide-y-2 divide-[#2B1233]/15 border-2 border-[#2B1233]">
                    {waState.recentWebhookEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="px-3 py-2 flex items-center justify-between text-xs gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge
                            variant={
                              ev.status === "PROCESSED"
                                ? "success"
                                : ev.status === "FAILED"
                                  ? "danger"
                                  : "default"
                            }
                          >
                            {ev.status}
                          </Badge>
                          <span className="font-mono font-bold text-[#2B1233] truncate">
                            {ev.eventType}
                          </span>
                          {ev.errorMessage && (
                            <span className="font-bold text-[#2B1233] bg-[#FF7A2F]/40 px-1 truncate">
                              {ev.errorMessage}
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-[#2B1233]/70 shrink-0">
                          {formatRelativeTime(ev.receivedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Add Team Member</CardTitle>
            <CardDescription>Owners can configure bots; Agents handle Inbox chats.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={addMember} className="space-y-3">
              <div>
                <Label>Full Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <Label>Password (if new user)</Label>
                <Input
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div>
                <Label>Role</Label>
                <Select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "AGENT" | "OWNER")}
                >
                  <option value="AGENT">Business Agent</option>
                  <option value="OWNER">Business Owner</option>
                </Select>
              </div>
              <Button type="submit" disabled={saving} className="w-full">
                <UserPlus className="h-4 w-4" />
                {saving ? "Adding..." : "Add Member"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Workspace Members ({members.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y-2 divide-[#2B1233]/15 p-0">
            {members.map((m) => (
              <div key={m.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#2B1233]">{m.user.name}</span>
                    <Badge variant="info">{m.role}</Badge>
                    <Badge variant={m.status === "ACTIVE" ? "success" : "default"}>
                      {m.status}
                    </Badge>
                  </div>
                  <div className="text-xs font-medium text-[#2B1233]/75">{m.user.email}</div>
                </div>
                <Button size="sm" variant="outline" onClick={() => toggleMember(m)}>
                  {m.status === "ACTIVE" ? "Disable" : "Enable"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
