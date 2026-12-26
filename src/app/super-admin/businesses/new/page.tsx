"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export default function NewBusinessPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Restaurant & Dining");
  const [description, setDescription] = useState("");
  const [planTier, setPlanTier] = useState("STARTER");
  const [monthlyMessageLimit, setMonthlyMessageLimit] = useState("1000");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("DemoOwner123!");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/super-admin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || undefined,
          category,
          description,
          planTier,
          monthlyMessageLimit: Number(monthlyMessageLimit),
          ownerName,
          ownerEmail,
          ownerPassword,
          seedStarterWorkflows: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to create business");
      }
      router.push(`/super-admin/businesses/${json.business.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create business");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        href="/super-admin/businesses"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2B1233] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Businesses
      </Link>

      <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
        Create Business Workspace
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Workspace & Owner Provisioning</CardTitle>
          <CardDescription>
            Provision an isolated tenant workspace, owner login, bot config, and starter workflows.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && <Alert variant="error" className="mb-4">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Business Name</Label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Acme Coffee House"
                />
              </div>
              <div>
                <Label htmlFor="slug">URL Slug (optional)</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="acme-coffee-house"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="planTier">Plan Tier</Label>
                <Select
                  id="planTier"
                  value={planTier}
                  onChange={(e) => setPlanTier(e.target.value)}
                >
                  <option value="STARTER">Starter</option>
                  <option value="GROWTH">Growth</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="limit">Monthly Message Limit</Label>
                <Input
                  id="limit"
                  type="number"
                  min={100}
                  value={monthlyMessageLimit}
                  onChange={(e) => setMonthlyMessageLimit(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Short Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what this business offers..."
              />
            </div>

            <div className="pt-4 border-t-2 border-[#2B1233]/20 space-y-4">
              <h3 className="text-sm font-bold uppercase text-[#2B1233]">
                Primary Business Owner Access
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ownerName">Owner Full Name</Label>
                  <Input
                    id="ownerName"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Jordan Smith"
                  />
                </div>
                <div>
                  <Label htmlFor="ownerEmail">Owner Email</Label>
                  <Input
                    id="ownerEmail"
                    type="email"
                    required
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@acme.demo.local"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="ownerPassword">Initial Password (min 8 chars)</Label>
                <Input
                  id="ownerPassword"
                  type="text"
                  required
                  minLength={8}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                />
                <p className="text-xs font-medium text-[#2B1233]/75 mt-1">
                  If the email already exists, that user will be added as Owner of this workspace.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Create Workspace"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
