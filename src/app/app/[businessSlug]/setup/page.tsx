"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export default function BusinessSetupPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hoursText, setHoursText] = useState("Mon-Fri: 9:00 AM - 6:00 PM");
  const [holidays, setHolidays] = useState("");
  const [languagesText, setLanguagesText] = useState("English");
  const [policiesSummary, setPoliciesSummary] = useState("");
  const [humanSupportContact, setHumanSupportContact] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/businesses/${businessSlug}/profile`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load profile");
        return j;
      })
      .then((d) => {
        setBusinessName(d.business?.name || "");
        const p = d.profile;
        if (p) {
          setCategory(p.category || "");
          setDescription(p.description || "");
          setWebsite(p.website || "");
          setAddress(p.address || "");
          setPhone(p.phone || "");
          setEmail(p.email || "");
          setHolidays(p.holidays || "");
          setLanguagesText((p.supportedLanguages || ["English"]).join(", "));
          setPoliciesSummary(p.policiesSummary || "");
          setHumanSupportContact(p.humanSupportContact || "");
          if (p.openingHours && typeof p.openingHours === "object") {
            const entries = Object.entries(p.openingHours as Record<string, string>);
            if (entries.length > 0) {
              setHoursText(entries.map(([k, v]) => `${k}: ${v}`).join("\n"));
            }
          }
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

    const openingHours: Record<string, string> = {};
    for (const line of hoursText.split("\n")) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        openingHours[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }

    const supportedLanguages = languagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch(`/api/businesses/${businessSlug}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          category,
          description,
          website,
          address,
          phone,
          email,
          openingHours,
          holidays,
          supportedLanguages: supportedLanguages.length > 0 ? supportedLanguages : ["English"],
          policiesSummary,
          humanSupportContact,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save profile");
      setNotice("Business profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="h-64 border-2 border-[#2B1233] bg-white animate-pulse" />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
          Business Profile & Setup
        </h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Your bot uses this approved business context when answering customers.
        </p>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Business Details</CardTitle>
          <CardDescription>Keep hours, policies, and contact info accurate.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Business Name</Label>
                <Input
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
              </div>
              <div>
                <Label>Category</Label>
                <Input
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What products or services do you provide?"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>Phone (optional)</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <Label>Email (optional)</Label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <Label>Website (optional)</Label>
                <Input value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
            </div>

            <div>
              <Label>Address / Location</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Opening Hours (one &quot;Day: Hours&quot; per line)</Label>
                <Textarea
                  value={hoursText}
                  onChange={(e) => setHoursText(e.target.value)}
                />
              </div>
              <div className="space-y-3">
                <div>
                  <Label>Holidays</Label>
                  <Input
                    value={holidays}
                    onChange={(e) => setHolidays(e.target.value)}
                    placeholder="Closed on national holidays"
                  />
                </div>
                <div>
                  <Label>Supported Languages (comma-separated)</Label>
                  <Input
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div>
              <Label>Key Policies Summary (cancellations, refunds, appointments)</Label>
              <Textarea
                value={policiesSummary}
                onChange={(e) => setPoliciesSummary(e.target.value)}
              />
            </div>

            <div>
              <Label>Human Support Contact / Escalation Info</Label>
              <Input
                value={humanSupportContact}
                onChange={(e) => setHumanSupportContact(e.target.value)}
                placeholder="e.g. Call +1-555-0101 or ask for a team member here"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Business Profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
