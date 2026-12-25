import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { recordAuditLog } from "@/lib/audit";

const profileSchema = z.object({
  businessName: z.string().min(2).max(100).optional(),
  category: z.string().min(2).max(80),
  description: z.string().max(2000).default(""),
  website: z.string().max(300).default(""),
  address: z.string().max(300).default(""),
  phone: z.string().max(60).default(""),
  email: z.string().max(150).default(""),
  openingHours: z.record(z.string(), z.string()).default({}),
  holidays: z.string().max(500).default(""),
  supportedLanguages: z.array(z.string().min(1)).min(1).default(["English"]),
  policiesSummary: z.string().max(3000).default(""),
  humanSupportContact: z.string().max(300).default(""),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const profile = await prisma.businessProfile.findUnique({
      where: { businessId: ctx.business.id },
    });
    return NextResponse.json({
      business: ctx.business,
      profile,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });
    const body = await req.json();
    const input = profileSchema.parse(body);

    if (input.businessName) {
      await prisma.business.update({
        where: { id: ctx.business.id },
        data: { name: input.businessName.trim() },
      });
    }

    const profile = await prisma.businessProfile.upsert({
      where: { businessId: ctx.business.id },
      update: {
        category: input.category,
        description: input.description,
        website: input.website,
        address: input.address,
        phone: input.phone,
        email: input.email,
        openingHours: input.openingHours,
        holidays: input.holidays,
        supportedLanguages: input.supportedLanguages,
        policiesSummary: input.policiesSummary,
        humanSupportContact: input.humanSupportContact,
      },
      create: {
        businessId: ctx.business.id,
        category: input.category,
        description: input.description,
        website: input.website,
        address: input.address,
        phone: input.phone,
        email: input.email,
        openingHours: input.openingHours,
        holidays: input.holidays,
        supportedLanguages: input.supportedLanguages,
        policiesSummary: input.policiesSummary,
        humanSupportContact: input.humanSupportContact,
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "BUSINESS_PROFILE_UPDATED",
      targetType: "BusinessProfile",
      targetId: profile.id,
    });

    return NextResponse.json({ profile });
  } catch (error) {
    return handleApiError(error);
  }
}
