"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { cn, formatRelativeTime } from "@/lib/utils";

interface ContactRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  tags: string[];
  updatedAt: string;
  _count: { conversations: number; leads: number; supportTickets: number };
}

interface LeadRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  interest: string;
  notes: string;
  status: "NEW" | "CONTACTED" | "QUALIFIED" | "CLOSED";
  createdAt: string;
}

interface TicketRow {
  id: string;
  subject: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  createdAt: string;
  contact: { name: string; phone: string } | null;
}

export default function ContactsAndLeadsPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const [tab, setTab] = useState<"contacts" | "leads" | "tickets">("contacts");
  const [search, setSearch] = useState("");
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const [cRes, lRes, tRes] = await Promise.all([
        fetch(`/api/businesses/${businessSlug}/contacts${qs}`),
        fetch(`/api/businesses/${businessSlug}/leads`),
        fetch(`/api/businesses/${businessSlug}/tickets`),
      ]);
      const [cJson, lJson, tJson] = await Promise.all([cRes.json(), lRes.json(), tRes.json()]);
      if (!cRes.ok) throw new Error(cJson.error || "Failed to load contacts");
      setContacts(cJson.contacts || []);
      setLeads(lJson.leads || []);
      setTickets(tJson.tickets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load error");
    }
  }, [businessSlug, search]);

  useEffect(() => {
    let cancelled = false;
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    Promise.all([
      fetch(`/api/businesses/${businessSlug}/contacts${qs}`),
      fetch(`/api/businesses/${businessSlug}/leads`),
      fetch(`/api/businesses/${businessSlug}/tickets`),
    ])
      .then(async ([cRes, lRes, tRes]) => {
        const [cJson, lJson, tJson] = await Promise.all([cRes.json(), lRes.json(), tRes.json()]);
        if (!cRes.ok) throw new Error(cJson.error || "Failed to load contacts");
        if (!cancelled) {
          setError(null);
          setContacts(cJson.contacts || []);
          setLeads(lJson.leads || []);
          setTickets(tJson.tickets || []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Load error");
      });
    return () => {
      cancelled = true;
    };
  }, [businessSlug, search]);

  async function updateLeadStatus(leadId: string, status: string) {
    await fetch(`/api/businesses/${businessSlug}/leads`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, status }),
    });
    loadAll();
  }

  async function updateTicketStatus(ticketId: string, status: string) {
    await fetch(`/api/businesses/${businessSlug}/tickets`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, status }),
    });
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="wf-page-title text-3xl sm:text-4xl text-[#2B1233]">
          Contacts, Leads & Tickets
        </h1>
        <p className="text-sm font-medium text-[#2B1233]/80">
          Customer records, captured workflow leads, and support tickets for this business only.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ["contacts", `Contacts (${contacts.length})`],
            ["leads", `Leads (${leads.length})`],
            ["tickets", `Support Tickets (${tickets.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key as "contacts" | "leads" | "tickets")}
              className={cn(
                "rounded-[6px] border-2 border-[#2B1233] px-3.5 py-2 text-sm font-bold cursor-pointer transition-colors",
                tab === key
                  ? "bg-[#FF7A2F] text-[#2B1233]"
                  : "bg-white text-[#2B1233] hover:bg-[#B9A5F0]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "contacts" && (
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[#2B1233]/60 absolute left-3 top-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts..."
              className="pl-9"
            />
          </div>
        )}
      </div>

      {tab === "contacts" && (
        <div className="space-y-2.5">
          {contacts.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm font-bold">
                No contacts yet.
              </CardContent>
            </Card>
          ) : (
            contacts.map((c) => (
              <Card key={c.id}>
                <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-[#2B1233]">{c.name}</div>
                    <div className="text-xs font-mono text-[#2B1233]/75">
                      {c.phone} {c.email ? `· ${c.email}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Badge variant="default">{c._count.conversations} chats</Badge>
                    <Badge variant="info">{c._count.leads} leads</Badge>
                    <span className="text-[#2B1233]/70">{formatRelativeTime(c.updatedAt)}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "leads" && (
        <div className="space-y-2.5">
          {leads.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm font-bold">
                No leads captured yet. Try the Lead Capture or Appointment Request workflow in the Simulator.
              </CardContent>
            </Card>
          ) : (
            leads.map((l) => (
              <Card key={l.id}>
                <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#2B1233]">{l.name}</div>
                    <div className="text-xs font-medium text-[#2B1233]/75">
                      {l.phone} {l.email ? `· ${l.email}` : ""} · {formatRelativeTime(l.createdAt)}
                    </div>
                    <p className="text-sm font-medium text-[#2B1233] mt-1">
                      Interest: {l.interest}
                    </p>
                  </div>
                  <Select
                    value={l.status}
                    onChange={(e) => updateLeadStatus(l.id, e.target.value)}
                    className="w-36 h-8 text-xs"
                  >
                    <option value="NEW">NEW</option>
                    <option value="CONTACTED">CONTACTED</option>
                    <option value="QUALIFIED">QUALIFIED</option>
                    <option value="CLOSED">CLOSED</option>
                  </Select>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "tickets" && (
        <div className="space-y-2.5">
          {tickets.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm font-bold">
                No support tickets created yet.
              </CardContent>
            </Card>
          ) : (
            tickets.map((t) => (
              <Card key={t.id}>
                <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#2B1233]">{t.subject}</span>
                      <Badge variant="warning">{t.priority}</Badge>
                    </div>
                    <div className="text-xs font-medium text-[#2B1233]/75">
                      {t.contact?.name || "Customer"} · {formatRelativeTime(t.createdAt)}
                    </div>
                    <p className="text-sm font-medium text-[#2B1233] mt-1">{t.description}</p>
                  </div>
                  <Select
                    value={t.status}
                    onChange={(e) => updateTicketStatus(t.id, e.target.value)}
                    className="w-36 h-8 text-xs"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </Select>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
