import type {
  BotConfig,
  Business,
  BusinessProfile,
  Contact,
  Conversation,
  Workflow,
  WorkflowRun,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordUsage } from "@/lib/usage";
import { recordAuditLog } from "@/lib/audit";
import { searchBusinessKnowledge } from "@/lib/knowledge/search";
import { getAIProvider, type ConversationTurn } from "@/lib/ai/provider";
import { workflowStepsSchema, type WorkflowStep } from "./types";

interface LogEntry {
  stepIndex: number;
  stepId: string;
  type: string;
  status: "OK" | "SKIPPED" | "ERROR";
  note?: string;
  at: string;
}

export interface WorkflowExecutionResult {
  handled: boolean;
  reply: string | null;
  workflowRunId?: string;
  workflowName?: string;
  handoffTriggered?: boolean;
  matchedKnowledgeIds?: string[];
  provider?: string;
  isMock?: boolean;
}

function interpolateTemplate(
  template: string,
  data: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => data[key] || "");
}

function normalizeSteps(raw: unknown): WorkflowStep[] {
  const parsed = workflowStepsSchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

/**
 * Matches a published workflow based on customer intent/keywords.
 * Prioritizes explicit human handoff, support issues, appointments, and lead capture.
 */
export function matchPublishedWorkflow(
  message: string,
  workflows: Workflow[]
): Workflow | null {
  const lower = message.toLowerCase();

  const priorityOrder: string[] = [
    "HUMAN_HANDOFF",
    "SUPPORT_TICKET",
    "APPOINTMENT_REQUEST",
    "LEAD_CAPTURE",
    "PRODUCT_ENQUIRY",
    "GENERAL_ENQUIRY",
    "CUSTOM",
  ];

  const sorted = [...workflows].sort(
    (a, b) =>
      priorityOrder.indexOf(a.templateType) -
      priorityOrder.indexOf(b.templateType)
  );

  for (const wf of sorted) {
    const keywords = wf.triggerKeywords ?? [];
    if (keywords.some((kw) => kw.trim() && lower.includes(kw.toLowerCase()))) {
      return wf;
    }
  }

  return null;
}

export async function runOrContinueWorkflow(params: {
  business: Business;
  profile: BusinessProfile | null;
  botConfig: BotConfig;
  contact: Contact;
  conversation: Conversation;
  customerMessage: string;
  history: ConversationTurn[];
}): Promise<WorkflowExecutionResult> {
  const {
    business,
    profile,
    botConfig,
    contact,
    conversation,
    customerMessage,
    history,
  } = params;

  const lowerMsg = customerMessage.toLowerCase().trim();

  // Check if there is an active WAITING_INPUT workflow run for this conversation & business
  const activeRun = await prisma.workflowRun.findFirst({
    where: {
      businessId: business.id,
      conversationId: conversation.id,
      status: "WAITING_INPUT",
    },
    include: { workflow: true },
    orderBy: { updatedAt: "desc" },
  });

  // Allow user to abort active workflow if they ask for human or say cancel
  if (
    activeRun &&
    (/\b(human|agent|person|stop|cancel|nevermind|never mind)\b/i.test(lowerMsg))
  ) {
    await prisma.workflowRun.update({
      where: { id: activeRun.id },
      data: {
        status: "CANCELLED",
        completedAt: new Date(),
      },
    });
    if (!/\b(human|agent|person)\b/i.test(lowerMsg)) {
      return {
        handled: true,
        reply: "No problem, I've cancelled that flow. How else can I assist you?",
        workflowRunId: activeRun.id,
        workflowName: activeRun.workflow.name,
      };
    }
  }

  let run: (WorkflowRun & { workflow: Workflow }) | null = null;
  let steps: WorkflowStep[] = [];
  let startStepIndex = 0;
  let collectedData: Record<string, string> = {};
  let executionLog: LogEntry[] = [];

  if (activeRun && !/\b(human|agent|person)\b/i.test(lowerMsg)) {
    run = activeRun;
    steps = normalizeSteps(activeRun.workflow.steps);
    collectedData =
      typeof activeRun.collectedData === "object" && activeRun.collectedData !== null
        ? { ...(activeRun.collectedData as Record<string, string>) }
        : {};
    executionLog = Array.isArray(activeRun.executionLog)
      ? ([...(activeRun.executionLog as unknown as LogEntry[])])
      : [];

    const waitingStep = steps[activeRun.currentStepIndex];
    if (waitingStep?.type === "ASK_FIELD" && waitingStep.fieldKey) {
      const value = customerMessage.trim();
      if (!value) {
        return {
          handled: true,
          reply: waitingStep.fieldPrompt || `Please provide your ${waitingStep.fieldKey}.`,
          workflowRunId: activeRun.id,
          workflowName: activeRun.workflow.name,
        };
      }
      collectedData[waitingStep.fieldKey] = value;
      executionLog.push({
        stepIndex: activeRun.currentStepIndex,
        stepId: waitingStep.id,
        type: waitingStep.type,
        status: "OK",
        note: `Collected ${waitingStep.fieldKey}`,
        at: new Date().toISOString(),
      });
      startStepIndex = activeRun.currentStepIndex + 1;
    }
  } else {
    const publishedWorkflows = await prisma.workflow.findMany({
      where: {
        businessId: business.id,
        status: "PUBLISHED",
      },
      orderBy: { updatedAt: "desc" },
    });

    const matched = matchPublishedWorkflow(customerMessage, publishedWorkflows);
    if (!matched) {
      return { handled: false, reply: null };
    }

    steps = normalizeSteps(matched.steps);
    if (steps.length === 0) {
      return { handled: false, reply: null };
    }

    // For single-turn knowledge enquiries, only intercept via workflow if knowledge matches
    // or let SEARCH_KNOWLEDGE step handle both grounded answer and safe fallback.
    collectedData = {
      customerMessage,
      contactName: contact.name,
      contactPhone: contact.phone,
    };

    // Pre-fill contact name if contact already has a non-generic name
    if (contact.name && !contact.name.toLowerCase().startsWith("guest")) {
      collectedData.name = contact.name;
    }
    if (contact.email) {
      collectedData.email = contact.email;
    }

    const created = await prisma.workflowRun.create({
      data: {
        businessId: business.id,
        workflowId: matched.id,
        conversationId: conversation.id,
        status: "ACTIVE",
        currentStepIndex: 0,
        collectedData,
        executionLog: [],
      },
      include: { workflow: true },
    });
    run = created;
    await recordUsage({ businessId: business.id, eventType: "WORKFLOW_RUN" });
  }

  // Execute steps sequentially from startStepIndex
  let replyParts: string[] = [];
  let handoffTriggered = false;
  let matchedKnowledgeIds: string[] = [];
  let providerName: string | undefined;
  let isMockFlag: boolean | undefined;

  try {
    for (let idx = startStepIndex; idx < steps.length; idx++) {
      const step = steps[idx];

      switch (step.type) {
        case "TRIGGER": {
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            note: `Triggered ${run.workflow.name}`,
            at: new Date().toISOString(),
          });
          break;
        }

        case "CONDITION": {
          const fieldVal = step.conditionField
            ? (collectedData[step.conditionField] ?? "")
            : "";
          const expected = step.conditionEquals ?? "";
          const passed = expected
            ? fieldVal.toLowerCase() === expected.toLowerCase()
            : Boolean(fieldVal);
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: passed ? "OK" : "SKIPPED",
            note: passed ? "Condition matched" : "Condition not matched",
            at: new Date().toISOString(),
          });
          if (!passed) {
            // Skip next step if condition failed
            idx += 1;
          }
          break;
        }

        case "ASK_FIELD": {
          const key = step.fieldKey ?? `field_${idx}`;
          // If already collected (e.g., name or email from Contact), skip asking redundantly unless missing
          if (collectedData[key] && key !== "service" && key !== "subject" && key !== "description" && key !== "preferredDateTime" && key !== "interest") {
            executionLog.push({
              stepIndex: idx,
              stepId: step.id,
              type: step.type,
              status: "SKIPPED",
              note: `Already had ${key}`,
              at: new Date().toISOString(),
            });
            break;
          }

          const promptText = interpolateTemplate(
            step.fieldPrompt || `Could you share your ${key}?`,
            collectedData
          );
          replyParts.push(promptText);

          await prisma.workflowRun.update({
            where: { id: run.id },
            data: {
              status: "WAITING_INPUT",
              currentStepIndex: idx,
              collectedData,
              executionLog: executionLog as unknown as object[],
            },
          });

          return {
            handled: true,
            reply: replyParts.join("\n\n"),
            workflowRunId: run.id,
            workflowName: run.workflow.name,
            matchedKnowledgeIds,
          };
        }

        case "SAVE_CUSTOMER_DETAIL": {
          const nextName = collectedData.name || contact.name;
          const maybeEmail = collectedData.email?.includes("@")
            ? collectedData.email
            : contact.email;
          await prisma.contact.update({
            where: { id: contact.id },
            data: {
              name: nextName,
              email: maybeEmail,
            },
          });
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            note: "Updated contact record",
            at: new Date().toISOString(),
          });
          break;
        }

        case "CREATE_LEAD": {
          const interest =
            collectedData.interest ||
            (collectedData.service
              ? `${collectedData.service}${collectedData.preferredDateTime ? ` (${collectedData.preferredDateTime})` : ""}`
              : run.workflow.name);

          await prisma.lead.create({
            data: {
              businessId: business.id,
              conversationId: conversation.id,
              contactId: contact.id,
              name: collectedData.name || contact.name,
              phone: contact.phone,
              email: collectedData.email || contact.email || "",
              interest,
              notes: `Captured via workflow "${run.workflow.name}"`,
              extraData: collectedData,
            },
          });
          await recordUsage({ businessId: business.id, eventType: "LEAD_CREATED" });
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            note: "Lead created",
            at: new Date().toISOString(),
          });
          break;
        }

        case "CREATE_TICKET": {
          await prisma.supportTicket.create({
            data: {
              businessId: business.id,
              conversationId: conversation.id,
              contactId: contact.id,
              subject: collectedData.subject || "Customer Support Request",
              description: collectedData.description || customerMessage,
              priority: step.ticketPriority ?? "MEDIUM",
              status: "OPEN",
            },
          });
          await recordUsage({ businessId: business.id, eventType: "TICKET_CREATED" });
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            note: "Support ticket created",
            at: new Date().toISOString(),
          });
          break;
        }

        case "SEARCH_KNOWLEDGE": {
          const scored = await searchBusinessKnowledge({
            businessId: business.id,
            query: customerMessage,
            limit: 4,
          });
          const items = scored.map((s) => s.item);
          matchedKnowledgeIds = items.map((i) => i.id);

          const ai = getAIProvider();
          const aiResult = await ai.generateReply({
            business,
            profile,
            botConfig,
            customerMessage,
            history,
            matchedKnowledge: items,
          });
          providerName = aiResult.provider;
          isMockFlag = aiResult.isMock;
          if (!aiResult.isMock) {
            await recordUsage({ businessId: business.id, eventType: "AI_COMPLETION" });
          }

          replyParts = [aiResult.reply];
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            note: `Matched ${items.length} knowledge item(s)`,
            at: new Date().toISOString(),
          });
          break;
        }

        case "HUMAN_HANDOFF": {
          await prisma.conversation.update({
            where: { id: conversation.id },
            data: {
              automationPaused: true,
              status: "PENDING_HUMAN",
            },
          });
          await recordAuditLog({
            businessId: business.id,
            action: "CONVERSATION_HANDOFF",
            targetType: "Conversation",
            targetId: conversation.id,
            details: { reason: step.handoffReason ?? "Workflow handoff" },
          });
          handoffTriggered = true;
          replyParts.push(botConfig.handoffMessage);
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            note: "Automation paused for human takeover",
            at: new Date().toISOString(),
          });
          break;
        }

        case "ASSIGN_AGENT": {
          const firstAgent = await prisma.businessMember.findFirst({
            where: {
              businessId: business.id,
              status: "ACTIVE",
              role: { in: ["AGENT", "OWNER"] },
            },
            orderBy: { role: "desc" }, // Prefer AGENT if available, else OWNER
          });
          if (firstAgent) {
            await prisma.conversation.update({
              where: { id: conversation.id },
              data: { assignedToUserId: firstAgent.userId },
            });
          }
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: firstAgent ? "OK" : "SKIPPED",
            note: firstAgent ? `Assigned to member ${firstAgent.userId}` : "No active member found",
            at: new Date().toISOString(),
          });
          break;
        }

        case "SEND_MESSAGE": {
          // If SEARCH_KNOWLEDGE already produced an answer, only append if message isn't redundant
          if (step.message) {
            const msg = interpolateTemplate(step.message, collectedData);
            if (replyParts.length === 0) {
              replyParts.push(msg);
            } else if (!msg.includes("Here is what I found")) {
              replyParts.push(msg);
            }
          }
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            at: new Date().toISOString(),
          });
          break;
        }

        case "END_WORKFLOW": {
          executionLog.push({
            stepIndex: idx,
            stepId: step.id,
            type: step.type,
            status: "OK",
            at: new Date().toISOString(),
          });
          break;
        }
      }
    }

    await prisma.workflowRun.update({
      where: { id: run.id },
      data: {
        status: "COMPLETED",
        currentStepIndex: steps.length - 1,
        collectedData,
        executionLog: executionLog as unknown as object[],
        completedAt: new Date(),
      },
    });

    return {
      handled: true,
      reply:
        replyParts.length > 0
          ? replyParts.join("\n\n")
          : botConfig.fallbackMessage,
      workflowRunId: run.id,
      workflowName: run.workflow.name,
      handoffTriggered,
      matchedKnowledgeIds,
      provider: providerName ?? "workflow-engine",
      isMock: isMockFlag ?? false,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Workflow execution failed";
    await prisma.workflowRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        errorMessage: errMsg,
        executionLog: executionLog as unknown as object[],
        completedAt: new Date(),
      },
    });

    return {
      handled: true,
      reply: botConfig.fallbackMessage,
      workflowRunId: run.id,
      workflowName: run.workflow.name,
    };
  }
}
