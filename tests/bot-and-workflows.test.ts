import { describe, expect, it } from "vitest";
import { scoreKnowledgeItems } from "@/lib/knowledge/search";
import { matchPublishedWorkflow } from "@/lib/workflows/engine";
import { MockAIProvider } from "@/lib/ai/provider";
import type { BotConfig, BusinessProfile, KnowledgeItem, Workflow } from "@prisma/client";

describe("Knowledge Search & Grounding", () => {
  const now = new Date();
  const sampleItems: KnowledgeItem[] = [
    {
      id: "k1",
      businessId: "biz_1",
      title: "Dental Cleaning Pricing",
      content: "Routine cleaning costs $110. New patient exam is $95.",
      category: "PRICING",
      status: "ACTIVE",
      keywords: ["cleaning", "price", "cost", "exam"],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "k2",
      businessId: "biz_1",
      title: "Clinic Hours",
      content: "Open Monday to Friday 8am to 6pm.",
      category: "BUSINESS_INFO",
      status: "ACTIVE",
      keywords: ["hours", "open", "schedule"],
      createdAt: now,
      updatedAt: now,
    },
  ];

  it("ranks matching knowledge item first", () => {
    const scored = scoreKnowledgeItems(sampleItems, "How much does a dental cleaning cost?");
    expect(scored.length).toBeGreaterThan(0);
    expect(scored[0].item.id).toBe("k1");
  });

  it("returns empty when query has no relevant match", () => {
    const scored = scoreKnowledgeItems(sampleItems, "Do you sell jet skis?");
    expect(scored.length).toBe(0);
  });

  it("MockAIProvider uses fallback when no knowledge matches", async () => {
    const mock = new MockAIProvider();
    const botConfig = {
      id: "bot_1",
      businessId: "biz_1",
      displayName: "Clinic Bot",
      tone: "PROFESSIONAL",
      customToneNotes: "",
      primaryLanguage: "English",
      allowedLanguages: ["English"],
      greetingMessage: "Hello!",
      systemInstructions: "",
      fallbackMessage: "I do not have that info. Let me connect you to a human.",
      handoffMessage: "Handing off to human.",
      afterHoursBehavior: "",
      maxResponseLength: "MEDIUM",
      automationEnabled: true,
      publishStatus: "PUBLISHED",
      publishedVersion: 1,
      updatedAt: now,
    } satisfies BotConfig;

    const result = await mock.generateReply({
      business: { id: "biz_1", name: "BrightCare" },
      profile: null as BusinessProfile | null,
      botConfig,
      customerMessage: "Do you sell jet skis?",
      history: [],
      matchedKnowledge: [],
    });

    expect(result.isMock).toBe(true);
    expect(result.usedFallback).toBe(true);
    expect(result.reply).toContain("I do not have that info");
  });
});

describe("Workflow Matching", () => {
  const now = new Date();
  const baseWorkflow = (overrides: Partial<Workflow>): Workflow => ({
    id: "wf_1",
    businessId: "biz_1",
    name: "Workflow",
    description: "",
    templateType: "GENERAL_ENQUIRY",
    triggerIntents: [],
    triggerKeywords: [],
    steps: [],
    status: "PUBLISHED",
    version: 1,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });

  it("prioritizes HUMAN_HANDOFF over other keywords", () => {
    const workflows = [
      baseWorkflow({
        id: "wf_appt",
        name: "Appointment",
        templateType: "APPOINTMENT_REQUEST",
        triggerKeywords: ["appointment", "book"],
      }),
      baseWorkflow({
        id: "wf_handoff",
        name: "Human Handoff",
        templateType: "HUMAN_HANDOFF",
        triggerKeywords: ["human", "agent", "person"],
      }),
    ];

    const matched = matchPublishedWorkflow(
      "I need a person to help with my appointment",
      workflows
    );
    expect(matched?.id).toBe("wf_handoff");
  });
});
