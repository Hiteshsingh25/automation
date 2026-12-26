"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Trash2, ArrowUp, ArrowDown, Play, Pause } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatRelativeTime } from "@/lib/utils";
import type { WorkflowStep, WorkflowStepType } from "@/lib/workflows/types";

interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  templateType: string;
  triggerKeywords: string[];
  steps: WorkflowStep[];
  status: "DRAFT" | "PUBLISHED" | "PAUSED";
  version: number;
  _count: { runs: number };
}

interface WorkflowRunItem {
  id: string;
  status: string;
  collectedData: Record<string, string>;
  errorMessage: string | null;
  startedAt: string;
  workflow: { name: string; templateType: string };
  conversation: { id: string; contact: { name: string; phone: string } };
}

interface TemplateBlueprint {
  templateType: string;
  name: string;
  description: string;
}

const STEP_TYPES: WorkflowStepType[] = [
  "TRIGGER",
  "SEND_MESSAGE",
  "ASK_FIELD",
  "SAVE_CUSTOMER_DETAIL",
  "CONDITION",
  "SEARCH_KNOWLEDGE",
  "CREATE_LEAD",
  "CREATE_TICKET",
  "ASSIGN_AGENT",
  "HUMAN_HANDOFF",
  "END_WORKFLOW",
];

export default function WorkflowsPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [runs, setRuns] = useState<WorkflowRunItem[]>([]);
  const [templates, setTemplates] = useState<TemplateBlueprint[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("LEAD_CAPTURE");
  const [editing, setEditing] = useState<WorkflowItem | null>(null);
  const [keywordsInput, setKeywordsInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/businesses/${businessSlug}/workflows`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load workflows");
      setWorkflows(json.workflows || []);
      setRuns(json.recentRuns || []);
      setTemplates(json.templates || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load error");
    } finally {
      setLoading(false);
    }
  }, [businessSlug]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/businesses/${businessSlug}/workflows`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load workflows");
        if (!cancelled) {
          setError(null);
          setWorkflows(json.workflows || []);
          setRuns(json.recentRuns || []);
          setTemplates(json.templates || []);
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
  }, [businessSlug]);

  async function createFromTemplate() {
    setNotice(null);
    setError(null);
    const res = await fetch(`/api/businesses/${businessSlug}/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateType: selectedTemplate,
        status: "DRAFT",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not create workflow");
      return;
    }
    setNotice("Workflow created from template as Draft.");
    await load();
    setEditing(json.workflow);
    setKeywordsInput((json.workflow.triggerKeywords || []).join(", "));
  }

  async function togglePublish(wf: WorkflowItem) {
    const nextStatus = wf.status === "PUBLISHED" ? "PAUSED" : "PUBLISHED";
    const res = await fetch(`/api/businesses/${businessSlug}/workflows/${wf.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setNotice(`Workflow "${wf.name}" is now ${nextStatus}.`);
      load();
    }
  }

  async function deleteWorkflow(id: string) {
    const res = await fetch(`/api/businesses/${businessSlug}/workflows/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (editing?.id === id) setEditing(null);
      load();
    }
  }

  function startEditing(wf: WorkflowItem) {
    setEditing({ ...wf, steps: Array.isArray(wf.steps) ? [...wf.steps] : [] });
    setKeywordsInput((wf.triggerKeywords || []).join(", "));
  }

  function updateStep(index: number, patch: Partial<WorkflowStep>) {
    if (!editing) return;
    const nextSteps = [...editing.steps];
    nextSteps[index] = { ...nextSteps[index], ...patch };
    setEditing({ ...editing, steps: nextSteps });
  }

  function moveStep(index: number, dir: -1 | 1) {
    if (!editing) return;
    const target = index + dir;
    if (target < 0 || target >= editing.steps.length) return;
    const nextSteps = [...editing.steps];
    const [removed] = nextSteps.splice(index, 1);
    nextSteps.splice(target, 0, removed);
    setEditing({ ...editing, steps: nextSteps });
  }

  function addStep() {
    if (!editing) return;
    const nextSteps = [
      ...editing.steps,
      {
        id: `step-${Date.now()}`,
        type: "SEND_MESSAGE" as WorkflowStepType,
        label: "New message step",
        message: "Thank you for reaching out!",
      },
    ];
    setEditing({ ...editing, steps: nextSteps });
  }

  function removeStep(index: number) {
    if (!editing || editing.steps.length <= 1) return;
    setEditing({
      ...editing,
      steps: editing.steps.filter((_, i) => i !== index),
    });
  }

  async function saveEditing(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    const triggerKeywords = keywordsInput
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    try {
      const res = await fetch(`/api/businesses/${businessSlug}/workflows/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          description: editing.description,
          triggerKeywords,
          steps: editing.steps,
          status: editing.status,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save workflow");
      setNotice("Workflow saved.");
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="h-64 border-2 border-[#2B1233] bg-white animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
            Workflows & Actions
          </h1>
          <p className="text-sm font-medium text-[#2B1233]/80">
            Structured flows for lead capture, appointment requests, support tickets, and human handoff.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            className="w-52"
          >
            {templates.map((t) => (
              <option key={t.templateType} value={t.templateType}>
                {t.name}
              </option>
            ))}
          </Select>
          <Button onClick={createFromTemplate}>
            <Plus className="h-4 w-4" />
            Add from Template
          </Button>
        </div>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      {editing && (
        <Card className="bg-[#B9A5F0]/25">
          <CardHeader>
            <CardTitle>Edit Workflow: {editing.name}</CardTitle>
            <CardDescription>
              Configure trigger keywords and ordered workflow steps.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveEditing} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Workflow Name</Label>
                  <Input
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Trigger Keywords (comma-separated)</Label>
                  <Input
                    value={keywordsInput}
                    onChange={(e) => setKeywordsInput(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as "DRAFT" | "PUBLISHED" | "PAUSED",
                      })
                    }
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="PAUSED">Paused</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Description</Label>
                <Input
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="mb-0">Ordered Steps ({editing.steps.length})</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addStep}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Step
                  </Button>
                </div>

                {editing.steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="border-2 border-[#2B1233] bg-[#FBEFE6] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                        <span className="text-xs font-mono font-bold text-[#2B1233]">
                          #{idx + 1}
                        </span>
                        <Select
                          value={step.type}
                          onChange={(e) =>
                            updateStep(idx, { type: e.target.value as WorkflowStepType })
                          }
                          className="w-48 h-8 text-xs"
                        >
                          {STEP_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </Select>
                        <Input
                          value={step.label}
                          onChange={(e) => updateStep(idx, { label: e.target.value })}
                          placeholder="Step label"
                          className="h-8 text-xs"
                        />
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => moveStep(idx, -1)}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => moveStep(idx, 1)}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => removeStep(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {step.type === "ASK_FIELD" && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <Input
                          value={step.fieldKey || ""}
                          onChange={(e) => updateStep(idx, { fieldKey: e.target.value })}
                          placeholder="Field key (e.g. name, email, service)"
                          className="h-8 text-xs"
                        />
                        <Input
                          value={step.fieldPrompt || ""}
                          onChange={(e) => updateStep(idx, { fieldPrompt: e.target.value })}
                          placeholder="Question prompt to customer..."
                          className="sm:col-span-2 h-8 text-xs"
                        />
                      </div>
                    )}

                    {step.type === "SEND_MESSAGE" && (
                      <Textarea
                        value={step.message || ""}
                        onChange={(e) => updateStep(idx, { message: e.target.value })}
                        placeholder="Message text (supports {{fieldKey}})"
                        className="min-h-[60px] text-xs"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Workflow"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {workflows.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm font-bold">
                No workflows configured yet. Use &quot;Add from Template&quot; above.
              </CardContent>
            </Card>
          ) : (
            workflows.map((wf) => (
              <Card key={wf.id}>
                <CardContent className="pt-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm text-[#2B1233]">{wf.name}</h3>
                        <Badge
                          variant={
                            wf.status === "PUBLISHED"
                              ? "success"
                              : wf.status === "PAUSED"
                                ? "warning"
                                : "default"
                          }
                        >
                          {wf.status}
                        </Badge>
                        <Badge variant="info">{wf.templateType}</Badge>
                      </div>
                      <p className="text-xs font-medium text-[#2B1233]/80 mt-0.5">
                        {wf.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => startEditing(wf)}>
                        Edit Steps
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => togglePublish(wf)}>
                        {wf.status === "PUBLISHED" ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Publish
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteWorkflow(wf.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="text-xs font-bold text-[#2B1233]/75 flex items-center gap-3 flex-wrap">
                    <span>{Array.isArray(wf.steps) ? wf.steps.length : 0} steps</span>
                    <span>· {wf._count.runs} total runs</span>
                    <span>· v{wf.version}</span>
                    {wf.triggerKeywords.length > 0 && (
                      <span>· Keywords: {wf.triggerKeywords.slice(0, 5).join(", ")}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Recent Workflow Runs</CardTitle>
            <CardDescription>Execution log for this workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {runs.length === 0 ? (
              <p className="text-sm font-medium">No workflow executions yet.</p>
            ) : (
              runs.map((run) => (
                <div
                  key={run.id}
                  className="text-xs border-b-2 border-[#2B1233]/15 pb-2.5 last:border-0 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2B1233]">{run.workflow.name}</span>
                    <Badge
                      variant={
                        run.status === "COMPLETED"
                          ? "success"
                          : run.status === "FAILED"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {run.status}
                    </Badge>
                  </div>
                  <div className="font-medium text-[#2B1233]/75">
                    {run.conversation.contact.name} · {formatRelativeTime(run.startedAt)}
                  </div>
                  {run.errorMessage && (
                    <div className="font-bold text-[#2B1233] bg-[#FF7A2F] px-2 py-0.5 border border-[#2B1233]">
                      {run.errorMessage}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
