import type { WorkflowTemplateType } from "@prisma/client";
import type { WorkflowStep } from "./types";

export interface WorkflowTemplateSeed {
  templateType: WorkflowTemplateType;
  name: string;
  description: string;
  triggerIntents: string[];
  triggerKeywords: string[];
  steps: WorkflowStep[];
}

export const WORKFLOW_TEMPLATES: WorkflowTemplateSeed[] = [
  {
    templateType: "GENERAL_ENQUIRY",
    name: "General Enquiry",
    description: "Answer a customer's general question using approved business knowledge and offer follow-up.",
    triggerIntents: ["general_enquiry", "faq", "hours", "location"],
    triggerKeywords: ["hours", "open", "address", "where", "located", "info", "question"],
    steps: [
      { id: "step-1", type: "TRIGGER", label: "Match general enquiry intent" },
      { id: "step-2", type: "SEARCH_KNOWLEDGE", label: "Search business knowledge base" },
      {
        id: "step-3",
        type: "SEND_MESSAGE",
        label: "Send grounded answer",
        message: "Here is what I found for you from our business details. Would you like help with anything else?",
      },
      { id: "step-4", type: "END_WORKFLOW", label: "Finish enquiry" },
    ],
  },
  {
    templateType: "LEAD_CAPTURE",
    name: "Lead Capture",
    description: "Collect contact details and interest from prospective customers and create a qualified lead.",
    triggerIntents: ["lead_capture", "quote", "pricing_enquiry", "callback"],
    triggerKeywords: ["quote", "interested", "call me", "contact me", "callback", "demo", "brochure", "plan"],
    steps: [
      { id: "step-1", type: "TRIGGER", label: "Match lead or quote request" },
      {
        id: "step-2",
        type: "ASK_FIELD",
        label: "Ask customer name",
        fieldKey: "name",
        fieldPrompt: "I'd be happy to arrange that for you! Could you please share your full name?",
        required: true,
      },
      {
        id: "step-3",
        type: "ASK_FIELD",
        label: "Ask phone or email",
        fieldKey: "email",
        fieldPrompt: "Thank you, {{name}}. What is the best email address (or phone) to reach you on?",
        required: true,
      },
      {
        id: "step-4",
        type: "ASK_FIELD",
        label: "Ask what they need",
        fieldKey: "interest",
        fieldPrompt: "Got it! Briefly, which service, product, or plan are you interested in?",
        required: true,
      },
      { id: "step-5", type: "SAVE_CUSTOMER_DETAIL", label: "Update contact record" },
      { id: "step-6", type: "CREATE_LEAD", label: "Save lead to workspace" },
      {
        id: "step-7",
        type: "SEND_MESSAGE",
        label: "Confirm lead recorded",
        message: "Thanks {{name}}! I've saved your enquiry about {{interest}} for our team. A team member will follow up with you soon.",
      },
      { id: "step-8", type: "END_WORKFLOW", label: "Complete lead capture" },
    ],
  },
  {
    templateType: "APPOINTMENT_REQUEST",
    name: "Appointment / Booking Request",
    description: "Gather service, preferred date, and time to log an appointment request (never claims confirmed unless integrated).",
    triggerIntents: ["appointment_request", "booking", "reservation", "schedule"],
    triggerKeywords: ["appointment", "book", "booking", "reserve", "reservation", "table", "visit", "viewing", "schedule"],
    steps: [
      { id: "step-1", type: "TRIGGER", label: "Match appointment or booking intent" },
      {
        id: "step-2",
        type: "ASK_FIELD",
        label: "Ask service or purpose",
        fieldKey: "service",
        fieldPrompt: "I can log a booking request for you. Which service or visit type would you like to request?",
        required: true,
      },
      {
        id: "step-3",
        type: "ASK_FIELD",
        label: "Ask preferred date and time",
        fieldKey: "preferredDateTime",
        fieldPrompt: "What date and time works best for you?",
        required: true,
      },
      {
        id: "step-4",
        type: "ASK_FIELD",
        label: "Ask customer name",
        fieldKey: "name",
        fieldPrompt: "And what name should we put on this request?",
        required: true,
      },
      { id: "step-5", type: "SAVE_CUSTOMER_DETAIL", label: "Save customer name" },
      { id: "step-6", type: "CREATE_LEAD", label: "Record booking request" },
      {
        id: "step-7",
        type: "SEND_MESSAGE",
        label: "Confirm request logged",
        message: "Your request for {{service}} on {{preferredDateTime}} under {{name}} has been logged. Please note this is a request and not a confirmed slot until our team confirms availability.",
      },
      { id: "step-8", type: "END_WORKFLOW", label: "End appointment workflow" },
    ],
  },
  {
    templateType: "PRODUCT_ENQUIRY",
    name: "Product / Service Enquiry",
    description: "Search products/services knowledge and ask if the customer wants follow-up.",
    triggerIntents: ["product_enquiry", "service_enquiry", "pricing"],
    triggerKeywords: ["menu", "price", "cost", "how much", "package", "treatment", "listing", "property", "dish"],
    steps: [
      { id: "step-1", type: "TRIGGER", label: "Match product/service pricing enquiry" },
      { id: "step-2", type: "SEARCH_KNOWLEDGE", label: "Search catalog and pricing records" },
      {
        id: "step-3",
        type: "SEND_MESSAGE",
        label: "Reply with verified pricing/product details",
        message: "Let me know if you'd like to book or leave your contact details for our team.",
      },
      { id: "step-4", type: "END_WORKFLOW", label: "End product enquiry" },
    ],
  },
  {
    templateType: "SUPPORT_TICKET",
    name: "Customer Support Ticket",
    description: "Collect issue details and create a tracked support ticket in the workspace.",
    triggerIntents: ["support_ticket", "complaint", "issue", "problem"],
    triggerKeywords: ["problem", "issue", "broken", "complaint", "refund", "cancel", "wrong", "help with order", "ticket"],
    steps: [
      { id: "step-1", type: "TRIGGER", label: "Match support issue intent" },
      {
        id: "step-2",
        type: "ASK_FIELD",
        label: "Ask issue summary",
        fieldKey: "subject",
        fieldPrompt: "I'm sorry you're running into an issue. Could you briefly summarize the problem?",
        required: true,
      },
      {
        id: "step-3",
        type: "ASK_FIELD",
        label: "Ask additional details",
        fieldKey: "description",
        fieldPrompt: "Thank you. Please share any extra details (like order/booking reference or when it happened).",
        required: true,
      },
      {
        id: "step-4",
        type: "CREATE_TICKET",
        label: "Create support ticket",
        ticketPriority: "MEDIUM",
      },
      {
        id: "step-5",
        type: "SEND_MESSAGE",
        label: "Send ticket confirmation",
        message: "I've created a support ticket for \"{{subject}}\". Our support team will review it and reply here shortly.",
      },
      { id: "step-6", type: "END_WORKFLOW", label: "End support workflow" },
    ],
  },
  {
    templateType: "HUMAN_HANDOFF",
    name: "Human Handoff",
    description: "Pause bot automation for the conversation and escalate to a human agent.",
    triggerIntents: ["human_handoff", "talk_to_agent", "escalate"],
    triggerKeywords: ["human", "agent", "person", "someone", "representative", "manager", "staff", "speak to", "talk to"],
    steps: [
      { id: "step-1", type: "TRIGGER", label: "Match human support request" },
      {
        id: "step-2",
        type: "HUMAN_HANDOFF",
        label: "Pause automation and mark pending human",
        handoffReason: "Customer requested a human agent",
      },
      { id: "step-3", type: "ASSIGN_AGENT", label: "Flag for available team agent" },
      { id: "step-4", type: "END_WORKFLOW", label: "Stop bot replies" },
    ],
  },
];
