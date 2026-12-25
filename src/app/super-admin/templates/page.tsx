"use client";

import React, { useEffect, useState } from "react";
import { Layers } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Template {
  templateType: string;
  name: string;
  description: string;
  triggerKeywords: string[];
  steps: Array<{ id: string; type: string; label: string }>;
}

export default function SuperAdminTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);

  useEffect(() => {
    fetch("/api/super-admin/templates")
      .then((r) => r.json())
      .then((d) => setTemplates(d.templates || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reusable Workflow Templates</h1>
        <p className="text-sm text-slate-500">
          Global workflow blueprints provisioned to new business workspaces.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((tpl) => (
          <Card key={tpl.templateType}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-emerald-600" />
                  {tpl.name}
                </CardTitle>
                <Badge variant="info">{tpl.templateType}</Badge>
              </div>
              <CardDescription>{tpl.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">
                  Starter Trigger Keywords
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tpl.triggerKeywords.map((kw) => (
                    <Badge key={kw} variant="default">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">
                  Ordered Steps ({tpl.steps.length})
                </div>
                <ol className="text-xs text-slate-700 space-y-1 list-decimal list-inside">
                  {tpl.steps.map((s) => (
                    <li key={s.id}>
                      <span className="font-mono text-[11px] text-slate-500">[{s.type}]</span>{" "}
                      {s.label}
                    </li>
                  ))}
                </ol>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
