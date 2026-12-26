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
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
          Reusable Workflow Templates
        </h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Global workflow blueprints provisioned to new business workspaces.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((tpl) => (
          <Card key={tpl.templateType}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#2B1233]" />
                  {tpl.name}
                </CardTitle>
                <Badge variant="info">{tpl.templateType}</Badge>
              </div>
              <CardDescription>{tpl.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-xs font-bold uppercase text-[#2B1233]/75 mb-1.5">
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
                <div className="text-xs font-bold uppercase text-[#2B1233]/75 mb-1.5">
                  Ordered Steps ({tpl.steps.length})
                </div>
                <ol className="text-xs font-medium text-[#2B1233] space-y-1 list-decimal list-inside">
                  {tpl.steps.map((s) => (
                    <li key={s.id}>
                      <span className="font-mono text-[11px] bg-[#B9A5F0] px-1 border border-[#2B1233]">
                        {s.type}
                      </span>{" "}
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
