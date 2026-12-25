import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { WORKFLOW_TEMPLATES } from "@/lib/workflows/templates";

export async function GET() {
  try {
    await requireSuperAdmin();
    return NextResponse.json({ templates: WORKFLOW_TEMPLATES });
  } catch (error) {
    return handleApiError(error);
  }
}
