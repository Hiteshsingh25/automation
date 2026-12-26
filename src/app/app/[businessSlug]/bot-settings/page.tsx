"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Send } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

export default function BotSettingsPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [displayName, setDisplayName] = useState("");
  const [tone, setTone] = useState("FRIENDLY");
  const [customToneNotes, setCustomToneNotes] = useState("");
  const [primaryLanguage, setPrimaryLanguage] = useState("English");
  const [allowedLanguagesText, setAllowedLanguagesText] = useState("English");
  const [greetingMessage, setGreetingMessage] = useState("");
  const [systemInstructions, setSystemInstructions] = useState("");
  const [fallbackMessage, setFallbackMessage] = useState("");
  const [handoffMessage, setHandoffMessage] = useState("");
  const [afterHoursBehavior, setAfterHoursBehavior] = useState("");
  const [maxResponseLength, setMaxResponseLength] = useState("MEDIUM");
  const [automationEnabled, setAutomationEnabled] = useState(true);
  const [publishStatus, setPublishStatus] = useState("DRAFT");
  const [isMockMode, setIsMockMode] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [testInput, setTestInput] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    reply: string;
    provider: string;
    isMock: boolean;
    matchedKnowledge: Array<{ id: string; title: string; category: string }>;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/businesses/${businessSlug}/bot`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load bot settings");
        return j;
      })
      .then((d) => {
        setIsMockMode(Boolean(d.isMockMode));
        const b = d.botConfig;
        if (b) {
          setDisplayName(b.displayName);
          setTone(b.tone);
          setCustomToneNotes(b.customToneNotes || "");
          setPrimaryLanguage(b.primaryLanguage);
          setAllowedLanguagesText((b.allowedLanguages || ["English"]).join(", "));
          setGreetingMessage(b.greetingMessage);
          setSystemInstructions(b.systemInstructions || "");
          setFallbackMessage(b.fallbackMessage);
          setHandoffMessage(b.handoffMessage);
          setAfterHoursBehavior(b.afterHoursBehavior || "");
          setMaxResponseLength(b.maxResponseLength);
          setAutomationEnabled(b.automationEnabled);
          setPublishStatus(b.publishStatus);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [businessSlug]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const allowedLanguages = allowedLanguagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch(`/api/businesses/${businessSlug}/bot`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          tone,
          customToneNotes,
          primaryLanguage,
          allowedLanguages: allowedLanguages.length > 0 ? allowedLanguages : ["English"],
          greetingMessage,
          systemInstructions,
          fallbackMessage,
          handoffMessage,
          afterHoursBehavior,
          maxResponseLength,
          automationEnabled,
          publishStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save bot config");
      setNotice("Bot configuration saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickTest(e: React.FormEvent) {
    e.preventDefault();
    if (!testInput.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/businesses/${businessSlug}/bot/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: testInput }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Test failed");
      setTestResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  }

  if (loading) return <div className="h-64 border-2 border-[#2B1233] bg-white animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">Bot Settings</h1>
          <p className="text-sm font-medium text-[#2B1233]/80">
            Configure assistant tone, instructions, fallback, and publishing status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={publishStatus === "PUBLISHED" ? "success" : "warning"}>
            {publishStatus}
          </Badge>
          <Badge variant={isMockMode ? "warning" : "info"}>
            {isMockMode ? "Mock Demo Provider" : "OpenAI Active"}
          </Badge>
        </div>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Assistant Configuration</CardTitle>
            <CardDescription>
              System prompts are built server-side strictly from your business data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Bot Display Name</Label>
                  <Input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Tone</Label>
                  <Select value={tone} onChange={(e) => setTone(e.target.value)}>
                    <option value="FRIENDLY">Friendly</option>
                    <option value="PROFESSIONAL">Professional</option>
                    <option value="CONCISE">Concise</option>
                    <option value="FORMAL">Formal</option>
                    <option value="CUSTOM">Custom</option>
                  </Select>
                </div>
                <div>
                  <Label>Response Length</Label>
                  <Select
                    value={maxResponseLength}
                    onChange={(e) => setMaxResponseLength(e.target.value)}
                  >
                    <option value="SHORT">Short</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="DETAILED">Detailed</option>
                  </Select>
                </div>
              </div>

              {tone === "CUSTOM" && (
                <div>
                  <Label>Custom Tone Notes</Label>
                  <Input
                    value={customToneNotes}
                    onChange={(e) => setCustomToneNotes(e.target.value)}
                    placeholder="Describe custom voice/style..."
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Primary Language</Label>
                  <Input
                    value={primaryLanguage}
                    onChange={(e) => setPrimaryLanguage(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Allowed Languages (comma-separated)</Label>
                  <Input
                    value={allowedLanguagesText}
                    onChange={(e) => setAllowedLanguagesText(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Greeting Message</Label>
                <Textarea
                  required
                  value={greetingMessage}
                  onChange={(e) => setGreetingMessage(e.target.value)}
                />
              </div>

              <div>
                <Label>AI Guardrails / Business Instructions</Label>
                <Textarea
                  value={systemInstructions}
                  onChange={(e) => setSystemInstructions(e.target.value)}
                  placeholder="E.g. Never promise same-day delivery unless stated in knowledge."
                />
              </div>

              <div>
                <Label>Fallback Message (when knowledge is insufficient)</Label>
                <Textarea
                  required
                  value={fallbackMessage}
                  onChange={(e) => setFallbackMessage(e.target.value)}
                />
              </div>

              <div>
                <Label>Human Handoff Message</Label>
                <Textarea
                  required
                  value={handoffMessage}
                  onChange={(e) => setHandoffMessage(e.target.value)}
                />
              </div>

              <div>
                <Label>After-Hours Behavior</Label>
                <Textarea
                  value={afterHoursBehavior}
                  onChange={(e) => setAfterHoursBehavior(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t-2 border-[#2B1233]/20">
                <div>
                  <Label>Publish Status</Label>
                  <Select
                    value={publishStatus}
                    onChange={(e) => setPublishStatus(e.target.value)}
                  >
                    <option value="DRAFT">Draft (simulator replies disabled)</option>
                    <option value="PUBLISHED">Published (active in simulator)</option>
                    <option value="PAUSED">Paused</option>
                  </Select>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    id="automationEnabled"
                    type="checkbox"
                    checked={automationEnabled}
                    onChange={(e) => setAutomationEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#2B1233]"
                  />
                  <label htmlFor="automationEnabled" className="text-sm font-bold text-[#2B1233]">
                    Enable automated bot replies
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Bot Settings"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Quick Grounding Test</CardTitle>
            <CardDescription>
              Test how the bot answers from your saved knowledge without opening a chat thread.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleQuickTest} className="space-y-3">
              <Textarea
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Ask a customer question..."
              />
              <Button type="submit" className="w-full" disabled={testing}>
                <Send className="h-3.5 w-3.5" />
                {testing ? "Testing..." : "Test Answer"}
              </Button>
            </form>

            {testResult && (
              <div className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <Badge variant={testResult.isMock ? "warning" : "success"}>
                    {testResult.provider}
                  </Badge>
                  <span className="font-bold text-[#2B1233]">
                    Matched {testResult.matchedKnowledge.length} record(s)
                  </span>
                </div>
                <p className="text-sm font-medium text-[#2B1233] whitespace-pre-wrap">
                  {testResult.reply}
                </p>
                {testResult.matchedKnowledge.length > 0 && (
                  <div className="pt-1 border-t-2 border-[#2B1233]/20 font-bold">
                    Sources: {testResult.matchedKnowledge.map((k) => k.title).join(", ")}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
