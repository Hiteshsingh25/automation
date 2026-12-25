import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth/tenant";
import { ConflictError, handleApiError } from "@/lib/errors";
import { hashPassword } from "@/lib/auth/password";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";
import { WORKFLOW_TEMPLATES } from "@/lib/workflows/templates";

const createBusinessSchema = z.object({
  name: z.string().min(2, "Business name must be at least 2 characters").max(100),
  slug: z.string().optional(),
  category: z.string().min(2).max(80).default("General Business"),
  description: z.string().max(1000).optional().default(""),
  planTier: z.enum(["STARTER", "GROWTH", "ENTERPRISE"]).default("STARTER"),
  monthlyMessageLimit: z.coerce.number().int().min(100).max(1000000).default(1000),
  ownerName: z.string().min(2, "Owner name is required").max(100),
  ownerEmail: z
    .string()
    .email("Valid owner email required")
    .transform((v) => v.toLowerCase().trim()),
  ownerPassword: z.string().min(8, "Owner password must be at least 8 characters"),
  seedStarterWorkflows: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin();
    const search = req.nextUrl.searchParams.get("search")?.trim() ?? "";
    const statusParam = req.nextUrl.searchParams.get("status")?.trim() ?? "";

    const businesses = await prisma.business.findMany({
      where: {
        ...(statusParam && ["ACTIVE", "SUSPENDED", "ARCHIVED"].includes(statusParam)
          ? { status: statusParam as "ACTIVE" | "SUSPENDED" | "ARCHIVED" }
          : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        profile: { select: { category: true, email: true, phone: true } },
        botConfig: { select: { displayName: true, publishStatus: true, automationEnabled: true } },
        whatsappConnection: { select: { status: true } },
        members: {
          where: { role: "OWNER" },
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        _count: {
          select: {
            conversations: true,
            messages: true,
            knowledgeItems: true,
            workflows: true,
            leads: true,
          },
        },
      },
    });

    return NextResponse.json({ businesses });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json();
    const input = createBusinessSchema.parse(body);

    const resolvedSlug = slugify(input.slug?.trim() || input.name);
    if (!resolvedSlug) {
      throw new ConflictError("Could not generate a valid URL slug for this business name");
    }

    const existing = await prisma.business.findUnique({ where: { slug: resolvedSlug } });
    if (existing) {
      throw new ConflictError(`A business with slug "${resolvedSlug}" already exists`);
    }

    const passwordHash = await hashPassword(input.ownerPassword);

    const created = await prisma.$transaction(async (tx) => {
      let ownerUser = await tx.user.findUnique({ where: { email: input.ownerEmail } });
      if (!ownerUser) {
        ownerUser = await tx.user.create({
          data: {
            email: input.ownerEmail,
            name: input.ownerName,
            passwordHash,
            globalRole: "USER",
            isActive: true,
          },
        });
      }

      const business = await tx.business.create({
        data: {
          name: input.name.trim(),
          slug: resolvedSlug,
          status: "ACTIVE",
          planTier: input.planTier,
          monthlyMessageLimit: input.monthlyMessageLimit,
          members: {
            create: {
              userId: ownerUser.id,
              role: "OWNER",
              status: "ACTIVE",
            },
          },
          profile: {
            create: {
              category: input.category,
              description: input.description,
              supportedLanguages: ["English"],
            },
          },
          botConfig: {
            create: {
              displayName: `${input.name.trim()} Assistant`,
              greetingMessage: `Hello! Welcome to ${input.name.trim()}. How can I help you today?`,
              publishStatus: "DRAFT",
              automationEnabled: true,
            },
          },
          whatsappConnection: {
            create: {
              status: "SIMULATOR_ONLY",
            },
          },
        },
      });

      if (input.seedStarterWorkflows) {
        const starterTemplates = WORKFLOW_TEMPLATES.filter((t) =>
          ["GENERAL_ENQUIRY", "LEAD_CAPTURE", "APPOINTMENT_REQUEST", "HUMAN_HANDOFF"].includes(
            t.templateType
          )
        );
        for (const tpl of starterTemplates) {
          await tx.workflow.create({
            data: {
              businessId: business.id,
              name: tpl.name,
              description: tpl.description,
              templateType: tpl.templateType,
              triggerIntents: tpl.triggerIntents,
              triggerKeywords: tpl.triggerKeywords,
              steps: tpl.steps,
              status: "DRAFT",
            },
          });
        }
      }

      return { business, ownerUser };
    });

    await recordAuditLog({
      actorUserId: admin.id,
      businessId: created.business.id,
      action: "BUSINESS_CREATED",
      targetType: "Business",
      targetId: created.business.id,
      details: { slug: created.business.slug, ownerEmail: created.ownerUser.email },
    });

    return NextResponse.json(
      {
        business: created.business,
        owner: {
          id: created.ownerUser.id,
          name: created.ownerUser.name,
          email: created.ownerUser.email,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
