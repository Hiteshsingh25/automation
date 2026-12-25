import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { UnauthorizedError, handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      throw new UnauthorizedError();
    }
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
