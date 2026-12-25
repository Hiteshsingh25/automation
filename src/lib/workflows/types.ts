import { z } from "zod";

export const WorkflowStepTypeEnum = z.enum([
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
]);

export type WorkflowStepType = z.infer<typeof WorkflowStepTypeEnum>;

export const workflowStepSchema = z.object({
  id: z.string().min(1),
  type: WorkflowStepTypeEnum,
  label: z.string().min(1),
  message: z.string().optional(),
  fieldKey: z.string().optional(),
  fieldPrompt: z.string().optional(),
  required: z.boolean().optional(),
  conditionField: z.string().optional(),
  conditionEquals: z.string().optional(),
  ticketPriority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  handoffReason: z.string().optional(),
});

export type WorkflowStep = z.infer<typeof workflowStepSchema>;

export const workflowStepsSchema = z.array(workflowStepSchema).min(1, "Workflow must have at least one step");
