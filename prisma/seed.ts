import { PrismaClient, type KnowledgeCategory, type WorkflowTemplateType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { WORKFLOW_TEMPLATES } from "../src/lib/workflows/templates";

const prisma = new PrismaClient();

async function hashPass(password: string) {
  return bcrypt.hash(password, 10);
}

async function seed() {
  console.log("Seeding WhatsApp Automation SaaS Phase 1 Demo Data...");

  // 1. Users
  const superAdmin = await prisma.user.upsert({
    where: { email: "admin@demo.local" },
    update: { name: "Platform Super Admin", globalRole: "SUPER_ADMIN", isActive: true },
    create: {
      email: "admin@demo.local",
      name: "Platform Super Admin",
      passwordHash: await hashPass("DemoAdmin123!"),
      globalRole: "SUPER_ADMIN",
    },
  });

  const restaurantOwner = await prisma.user.upsert({
    where: { email: "owner.restaurant@demo.local" },
    update: { name: "Maya Patel (Owner)", isActive: true },
    create: {
      email: "owner.restaurant@demo.local",
      name: "Maya Patel (Owner)",
      passwordHash: await hashPass("DemoOwner123!"),
      globalRole: "USER",
    },
  });

  const restaurantAgent = await prisma.user.upsert({
    where: { email: "agent.restaurant@demo.local" },
    update: { name: "Leo Kim (Host)", isActive: true },
    create: {
      email: "agent.restaurant@demo.local",
      name: "Leo Kim (Host)",
      passwordHash: await hashPass("DemoAgent123!"),
      globalRole: "USER",
    },
  });

  const clinicOwner = await prisma.user.upsert({
    where: { email: "owner.clinic@demo.local" },
    update: { name: "Dr. Elena Brooks", isActive: true },
    create: {
      email: "owner.clinic@demo.local",
      name: "Dr. Elena Brooks",
      passwordHash: await hashPass("DemoOwner123!"),
      globalRole: "USER",
    },
  });

  const clinicAgent = await prisma.user.upsert({
    where: { email: "agent.clinic@demo.local" },
    update: { name: "Samira Noor (Front Desk)", isActive: true },
    create: {
      email: "agent.clinic@demo.local",
      name: "Samira Noor (Front Desk)",
      passwordHash: await hashPass("DemoAgent123!"),
      globalRole: "USER",
    },
  });

  const realtyOwner = await prisma.user.upsert({
    where: { email: "owner.realty@demo.local" },
    update: { name: "Marcus Vance (Broker)", isActive: true },
    create: {
      email: "owner.realty@demo.local",
      name: "Marcus Vance (Broker)",
      passwordHash: await hashPass("DemoOwner123!"),
      globalRole: "USER",
    },
  });

  // 2. Businesses
  const businessesSpec: Array<{
    slug: string;
    name: string;
    planTier: "STARTER" | "GROWTH" | "ENTERPRISE";
    monthlyMessageLimit: number;
    ownerId: string;
    agentId?: string;
    profile: {
      category: string;
      description: string;
      website: string;
      address: string;
      phone: string;
      email: string;
      openingHours: Record<string, string>;
      holidays: string;
      supportedLanguages: string[];
      policiesSummary: string;
      humanSupportContact: string;
    };
    botConfig: {
      displayName: string;
      tone: "FRIENDLY" | "PROFESSIONAL" | "CONCISE" | "FORMAL" | "CUSTOM";
      primaryLanguage: string;
      allowedLanguages: string[];
      greetingMessage: string;
      systemInstructions: string;
      fallbackMessage: string;
      handoffMessage: string;
      afterHoursBehavior: string;
      publishStatus: "DRAFT" | "PUBLISHED" | "PAUSED";
    };
    knowledge: Array<{
      title: string;
      content: string;
      category: KnowledgeCategory;
      keywords: string[];
    }>;
    workflowTypes: WorkflowTemplateType[];
    demoContact: { name: string; phone: string; email: string; tags: string[] };
    demoMessages: Array<{
      direction: "INBOUND" | "OUTBOUND";
      senderType: "CUSTOMER" | "BOT";
      content: string;
    }>;
  }> = [
    {
      slug: "spice-garden-bistro",
      name: "Spice Garden Bistro",
      planTier: "GROWTH",
      monthlyMessageLimit: 5000,
      ownerId: restaurantOwner.id,
      agentId: restaurantAgent.id,
      profile: {
        category: "Restaurant & Dining",
        description:
          "Modern Indian & coastal fusion bistro serving dine-in, takeaway, and private group dinners.",
        website: "https://spicegarden.demo.local",
        address: "42 Market Street, Midtown Demo District",
        phone: "+1-555-0101",
        email: "hello@spicegarden.demo.local",
        openingHours: {
          "Mon-Thu": "11:30 AM - 10:00 PM",
          "Fri-Sat": "11:30 AM - 11:00 PM",
          Sunday: "12:00 PM - 9:30 PM",
        },
        holidays: "Closed on New Year's Day",
        supportedLanguages: ["English", "Spanish"],
        policiesSummary:
          "Table reservations can be requested up to 30 days ahead. Cancellations free up to 2 hours before dining.",
        humanSupportContact: "Host desk at +1-555-0101 or ask for a team member here.",
      },
      botConfig: {
        displayName: "Spice Garden Concierge",
        tone: "FRIENDLY",
        primaryLanguage: "English",
        allowedLanguages: ["English", "Spanish"],
        greetingMessage:
          "Welcome to Spice Garden Bistro! Ask me about our menu, dietary options, hours, or table booking requests.",
        systemInstructions:
          "Never confirm a table reservation as guaranteed; explain that booking requests are confirmed by the host desk. Do not invent menu prices or allergens not in knowledge.",
        fallbackMessage:
          "I don't have that exact detail in my approved restaurant guide. Would you like me to connect you with our host desk?",
        handoffMessage:
          "I've paused automated replies and flagged our host team. A staff member will reply shortly!",
        afterHoursBehavior:
          "Share our opening hours (11:30 AM onwards) and offer to log a table request for tomorrow.",
        publishStatus: "PUBLISHED",
      },
      knowledge: [
        {
          title: "Opening Hours & Location",
          category: "BUSINESS_INFO",
          content:
            "Spice Garden Bistro is located at 42 Market Street, Midtown Demo District. Hours: Mon-Thu 11:30 AM - 10:00 PM, Fri-Sat 11:30 AM - 11:00 PM, Sun 12:00 PM - 9:30 PM. Street parking and 2-hour validated garage parking behind Elm Ave.",
          keywords: ["hours", "open", "address", "location", "parking"],
        },
        {
          title: "Popular Dishes & Pricing",
          category: "PRICING",
          content:
            "Signature Tasting Platter: $28. Malabar Coconut Curry (Vegan/GF): $19. Tandoori Herb Chicken: $22. Garlic Truffle Naan: $6. Mango Cardamom Lassi: $7. Lunch Express Combo (Mon-Fri 11:30 AM - 2:30 PM): $16.",
          keywords: ["menu", "price", "cost", "dishes", "vegan", "lunch", "curry", "naan"],
        },
        {
          title: "Dietary & Allergen Policy",
          category: "POLICY",
          content:
            "We offer clearly marked vegan, vegetarian, and gluten-free dishes. Severe nut or shellfish allergies should always be confirmed directly with our host or kitchen team before ordering.",
          keywords: ["vegan", "gluten", "allergy", "vegetarian", "halal", "nut"],
        },
        {
          title: "Table Reservations & Cancellation Policy",
          category: "POLICY",
          content:
            "Parties of 1-8 can request a table via chat; our host confirms availability within 15 minutes during service hours. Groups of 9+ require a $20/person deposit. Free cancellation up to 2 hours prior.",
          keywords: ["reserve", "reservation", "table", "cancel", "party", "group"],
        },
      ],
      workflowTypes: ["GENERAL_ENQUIRY", "APPOINTMENT_REQUEST", "PRODUCT_ENQUIRY", "HUMAN_HANDOFF"],
      demoContact: {
        name: "Aarav Mehta (Demo)",
        phone: "+1-555-9001",
        email: "aarav.demo@example.com",
        tags: ["vip-demo", "dining"],
      },
      demoMessages: [
        {
          direction: "INBOUND",
          senderType: "CUSTOMER",
          content: "Hi! Do you have vegan options and what are your Friday hours?",
        },
        {
          direction: "OUTBOUND",
          senderType: "BOT",
          content:
            "Hello! Yes, we have clearly marked vegan options including our Malabar Coconut Curry ($19). On Fridays we are open from 11:30 AM to 11:00 PM at 42 Market Street. Would you like to request a table?",
        },
      ],
    },
    {
      slug: "brightcare-dental",
      name: "BrightCare Dental Clinic",
      planTier: "ENTERPRISE",
      monthlyMessageLimit: 10000,
      ownerId: clinicOwner.id,
      agentId: clinicAgent.id,
      profile: {
        category: "Healthcare & Dental Clinic",
        description:
          "Family & preventive dental clinic offering cleanings, checkups, whitening, and urgent toothache care.",
        website: "https://brightcare.demo.local",
        address: "180 Oakwood Medical Plaza, Suite 210",
        phone: "+1-555-0202",
        email: "care@brightcare.demo.local",
        openingHours: {
          "Mon-Fri": "8:00 AM - 6:00 PM",
          Saturday: "9:00 AM - 2:00 PM",
          Sunday: "Closed (Emergency voicemail only)",
        },
        holidays: "Closed on public holidays",
        supportedLanguages: ["English"],
        policiesSummary:
          "24-hour notice required to reschedule appointments. Never give medical diagnoses over chat.",
        humanSupportContact: "Front desk at +1-555-0202 during clinic hours.",
      },
      botConfig: {
        displayName: "BrightCare Patient Assistant",
        tone: "PROFESSIONAL",
        primaryLanguage: "English",
        allowedLanguages: ["English"],
        greetingMessage:
          "Hello from BrightCare Dental Clinic. I can share service pricing, clinic hours, and log appointment requests.",
        systemInstructions:
          "Never provide clinical diagnosis or prescribe medication. Always recommend seeing a dentist for pain/swelling and treat bookings as requests until confirmed by front desk.",
        fallbackMessage:
          "For clinical questions or details not listed in our clinic guide, let me connect you with our front desk team.",
        handoffMessage:
          "Automated replies are paused. Our front desk coordinator will follow up with you shortly.",
        afterHoursBehavior:
          "Share clinic hours (Mon-Fri 8 AM - 6 PM, Sat 9 AM - 2 PM) and offer to log a callback or appointment request.",
        publishStatus: "PUBLISHED",
      },
      knowledge: [
        {
          title: "Dental Services & Standard Pricing",
          category: "SERVICE",
          content:
            "New Patient Exam & Digital X-Rays: $95. Routine Dental Cleaning (Prophylaxis): $110. In-Office Teeth Whitening: $295. Emergency Pain Evaluation: $85. Pediatric Checkup: $75.",
          keywords: ["cleaning", "price", "cost", "exam", "whitening", "x-ray", "emergency"],
        },
        {
          title: "Insurance & Payment Options",
          category: "FAQ",
          content:
            "We accept most major PPO dental plans including Delta Demo, Cigna Demo, and Aetna Demo. Self-pay patients receive a 10% same-day discount. HSA/FSA cards accepted.",
          keywords: ["insurance", "ppo", "payment", "hsa", "fsa", "coverage"],
        },
        {
          title: "Cancellation & Arrival Policy",
          category: "POLICY",
          content:
            "Please arrive 10 minutes early for new patient forms. Appointments must be cancelled or rescheduled at least 24 hours in advance to avoid a $35 late-cancellation fee.",
          keywords: ["cancel", "reschedule", "policy", "late", "arrive"],
        },
      ],
      workflowTypes: ["APPOINTMENT_REQUEST", "SUPPORT_TICKET", "GENERAL_ENQUIRY", "HUMAN_HANDOFF"],
      demoContact: {
        name: "Jordan Taylor (Demo)",
        phone: "+1-555-9002",
        email: "jordan.demo@example.com",
        tags: ["new-patient"],
      },
      demoMessages: [
        {
          direction: "INBOUND",
          senderType: "CUSTOMER",
          content: "How much is a routine dental cleaning?",
        },
        {
          direction: "OUTBOUND",
          senderType: "BOT",
          content:
            "A Routine Dental Cleaning (Prophylaxis) at BrightCare Dental Clinic is $110, and New Patient Exam & Digital X-Rays are $95. Would you like me to log an appointment request for you?",
        },
      ],
    },
    {
      slug: "horizon-estates",
      name: "Horizon Realty Demo",
      planTier: "STARTER",
      monthlyMessageLimit: 1000,
      ownerId: realtyOwner.id,
      profile: {
        category: "Real Estate Agency",
        description:
          "Boutique residential sales and leasing agency covering Midtown and Riverside neighborhoods.",
        website: "https://horizon.demo.local",
        address: "95 Harbor View Blvd, Suite 4B",
        phone: "+1-555-0303",
        email: "listings@horizon.demo.local",
        openingHours: {
          "Mon-Sat": "9:00 AM - 6:30 PM",
          Sunday: "By private viewing appointment",
        },
        holidays: "Open Saturdays, closed major holidays",
        supportedLanguages: ["English"],
        policiesSummary:
          "Property viewings require photo ID verification on arrival. Offers are handled by licensed agents.",
        humanSupportContact: "Marcus Vance (Lead Broker) at +1-555-0303.",
      },
      botConfig: {
        displayName: "Horizon Property Guide",
        tone: "CONCISE",
        primaryLanguage: "English",
        allowedLanguages: ["English"],
        greetingMessage:
          "Welcome to Horizon Realty! Ask about featured listings, viewing requests, or connect with a broker.",
        systemInstructions:
          "Do not negotiate property prices or claim a unit is available without listing confirmation.",
        fallbackMessage:
          "I don't have details on that property yet. Would you like an agent to follow up with current availability?",
        handoffMessage: "Pausing automation — a licensed broker will step in shortly.",
        afterHoursBehavior: "Offer to capture buyer/renter preferences for next-day callback.",
        publishStatus: "PUBLISHED",
      },
      knowledge: [
        {
          title: "Featured Demo Listings",
          category: "PRODUCT",
          content:
            "1) Riverfront 2BR Condo (1,050 sq ft) - Listed at $465,000 or $2,650/mo lease. 2) Maple Lane Townhouse (3BR/2.5BA) - Listed at $640,000. 3) Midtown Studio Loft - $1,850/mo.",
          keywords: ["condo", "townhouse", "studio", "rent", "buy", "listing", "price", "bedroom"],
        },
        {
          title: "Viewing & Application Requirements",
          category: "POLICY",
          content:
            "Private viewings are scheduled Mon-Sat 9 AM - 6:30 PM. Rental applications require proof of income (3x monthly rent) and standard background check ($45 fee).",
          keywords: ["viewing", "tour", "apply", "application", "requirements", "fee"],
        },
      ],
      workflowTypes: ["LEAD_CAPTURE", "PRODUCT_ENQUIRY", "APPOINTMENT_REQUEST", "HUMAN_HANDOFF"],
      demoContact: {
        name: "Priya Nair (Demo)",
        phone: "+1-555-9003",
        email: "priya.demo@example.com",
        tags: ["buyer-lead"],
      },
      demoMessages: [
        {
          direction: "INBOUND",
          senderType: "CUSTOMER",
          content: "Do you have any 2 bedroom condos available?",
        },
        {
          direction: "OUTBOUND",
          senderType: "BOT",
          content:
            "Yes! We currently list a Riverfront 2BR Condo (1,050 sq ft) at $465,000 for sale or $2,650/mo for lease. Would you like to schedule a viewing request or leave your contact details for our broker?",
        },
      ],
    },
  ];

  for (const spec of businessesSpec) {
    const business = await prisma.business.upsert({
      where: { slug: spec.slug },
      update: {
        name: spec.name,
        planTier: spec.planTier,
        monthlyMessageLimit: spec.monthlyMessageLimit,
      },
      create: {
        slug: spec.slug,
        name: spec.name,
        status: "ACTIVE",
        planTier: spec.planTier,
        monthlyMessageLimit: spec.monthlyMessageLimit,
      },
    });

    await prisma.businessMember.upsert({
      where: { userId_businessId: { userId: spec.ownerId, businessId: business.id } },
      update: { role: "OWNER", status: "ACTIVE" },
      create: {
        userId: spec.ownerId,
        businessId: business.id,
        role: "OWNER",
        status: "ACTIVE",
      },
    });

    if (spec.agentId) {
      await prisma.businessMember.upsert({
        where: { userId_businessId: { userId: spec.agentId, businessId: business.id } },
        update: { role: "AGENT", status: "ACTIVE" },
        create: {
          userId: spec.agentId,
          businessId: business.id,
          role: "AGENT",
          status: "ACTIVE",
        },
      });
    }

    await prisma.businessProfile.upsert({
      where: { businessId: business.id },
      update: spec.profile,
      create: { businessId: business.id, ...spec.profile },
    });

    await prisma.botConfig.upsert({
      where: { businessId: business.id },
      update: spec.botConfig,
      create: { businessId: business.id, ...spec.botConfig },
    });

    await prisma.whatsAppConnection.upsert({
      where: { businessId: business.id },
      update: { status: "SIMULATOR_ONLY" },
      create: { businessId: business.id, status: "SIMULATOR_ONLY" },
    });

    const existingKnowledge = await prisma.knowledgeItem.count({
      where: { businessId: business.id },
    });
    if (existingKnowledge === 0) {
      await prisma.knowledgeItem.createMany({
        data: spec.knowledge.map((k) => ({
          businessId: business.id,
          title: k.title,
          content: k.content,
          category: k.category,
          status: "ACTIVE",
          keywords: k.keywords,
        })),
      });
    }

    const existingWorkflows = await prisma.workflow.count({
      where: { businessId: business.id },
    });
    if (existingWorkflows === 0) {
      for (const tplType of spec.workflowTypes) {
        const tpl = WORKFLOW_TEMPLATES.find((t) => t.templateType === tplType);
        if (!tpl) continue;
        await prisma.workflow.create({
          data: {
            businessId: business.id,
            name: tpl.name,
            description: tpl.description,
            templateType: tpl.templateType,
            triggerIntents: tpl.triggerIntents,
            triggerKeywords: tpl.triggerKeywords,
            steps: tpl.steps,
            status: "PUBLISHED",
            version: 1,
          },
        });
      }
    }

    const contact = await prisma.contact.upsert({
      where: { businessId_phone: { businessId: business.id, phone: spec.demoContact.phone } },
      update: { name: spec.demoContact.name, email: spec.demoContact.email },
      create: {
        businessId: business.id,
        name: spec.demoContact.name,
        phone: spec.demoContact.phone,
        email: spec.demoContact.email,
        tags: spec.demoContact.tags,
      },
    });

    const existingConv = await prisma.conversation.findFirst({
      where: { businessId: business.id, contactId: contact.id },
    });

    if (!existingConv) {
      const lastMsg = spec.demoMessages[spec.demoMessages.length - 1];
      const conv = await prisma.conversation.create({
        data: {
          businessId: business.id,
          contactId: contact.id,
          channel: "SIMULATOR",
          status: "OPEN",
          automationPaused: false,
          lastMessagePreview: lastMsg?.content.slice(0, 120) ?? "",
          lastMessageAt: new Date(),
        },
      });

      for (const msg of spec.demoMessages) {
        await prisma.message.create({
          data: {
            businessId: business.id,
            conversationId: conv.id,
            direction: msg.direction,
            senderType: msg.senderType,
            content: msg.content,
            status: "DELIVERED",
            metadata: msg.senderType === "BOT" ? { provider: "seed-demo", isMock: true } : undefined,
          },
        });
      }
    }
  }

  await prisma.auditLog.create({
    data: {
      actorUserId: superAdmin.id,
      action: "SEED_COMPLETED",
      targetType: "System",
      targetId: "demo-seed",
      details: { businessesSeeded: businessesSpec.length },
    },
  });

  console.log("Seed completed successfully.");
  console.log("Demo accounts:");
  console.log("  Super Admin: admin@demo.local / DemoAdmin123!");
  console.log("  Restaurant Owner: owner.restaurant@demo.local / DemoOwner123!");
  console.log("  Restaurant Agent: agent.restaurant@demo.local / DemoAgent123!");
  console.log("  Clinic Owner: owner.clinic@demo.local / DemoOwner123!");
  console.log("  Clinic Agent: agent.clinic@demo.local / DemoAgent123!");
  console.log("  Realty Owner: owner.realty@demo.local / DemoOwner123!");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
