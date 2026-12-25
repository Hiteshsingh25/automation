import type { Business, BusinessMember, MemberRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/lib/errors";
import { getSessionUser, type AuthenticatedUser } from "@/lib/auth/session";

export interface TenantContext {
  user: AuthenticatedUser;
  business: Business;
  membership: BusinessMember | null;
  effectiveRole: "SUPER_ADMIN_SUPPORT" | MemberRole;
  isSupportMode: boolean;
}

/**
 * Pure authorization predicate used by both server guards and automated tenant-isolation tests.
 */
export function evaluateBusinessAccess(params: {
  user: Pick<AuthenticatedUser, "id" | "globalRole" | "memberships">;
  targetBusiness: Pick<Business, "id" | "status">;
  requiredRoles?: MemberRole[];
  allowSuspendedForAdmin?: boolean;
}): { allowed: boolean; reason?: string; effectiveRole?: "SUPER_ADMIN_SUPPORT" | MemberRole } {
  const { user, targetBusiness, requiredRoles, allowSuspendedForAdmin = true } = params;

  if (user.globalRole === "SUPER_ADMIN") {
    if (!allowSuspendedForAdmin && targetBusiness.status !== "ACTIVE") {
      return { allowed: false, reason: "Business workspace is not active" };
    }
    return { allowed: true, effectiveRole: "SUPER_ADMIN_SUPPORT" };
  }

  if (targetBusiness.status !== "ACTIVE") {
    return {
      allowed: false,
      reason: `Business workspace is ${targetBusiness.status.toLowerCase()}`,
    };
  }

  const membership = user.memberships.find(
    (m) => m.businessId === targetBusiness.id && m.status === "ACTIVE"
  );

  if (!membership) {
    return {
      allowed: false,
      reason: "User does not belong to this business workspace",
    };
  }

  if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(membership.role)) {
    return {
      allowed: false,
      reason: `Requires role: ${requiredRoles.join(" or ")}`,
    };
  }

  return { allowed: true, effectiveRole: membership.role };
}

/**
 * Validates that a nested child entity belongs to the authorized tenant businessId.
 */
export function assertResourceBelongsToBusiness(
  resourceBusinessId: string | null | undefined,
  authorizedBusinessId: string,
  resourceLabel = "Resource"
): void {
  if (!resourceBusinessId || resourceBusinessId !== authorizedBusinessId) {
    throw new ForbiddenError(`${resourceLabel} does not belong to the active business workspace`);
  }
}

export async function requireSession(): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new UnauthorizedError();
  }
  return user;
}

export async function requireSuperAdmin(): Promise<AuthenticatedUser> {
  const user = await requireSession();
  if (user.globalRole !== "SUPER_ADMIN") {
    throw new ForbiddenError("Super Admin privileges required");
  }
  return user;
}

export async function requireBusinessAccess(
  businessIdOrSlug: string,
  options?: {
    requiredRoles?: MemberRole[];
    bySlug?: boolean;
  }
): Promise<TenantContext> {
  const user = await requireSession();

  const business = options?.bySlug
    ? await prisma.business.findUnique({ where: { slug: businessIdOrSlug } })
    : await prisma.business.findFirst({
        where: {
          OR: [{ id: businessIdOrSlug }, { slug: businessIdOrSlug }],
        },
      });

  if (!business) {
    throw new NotFoundError("Business workspace not found");
  }

  const check = evaluateBusinessAccess({
    user,
    targetBusiness: business,
    requiredRoles: options?.requiredRoles,
  });

  if (!check.allowed || !check.effectiveRole) {
    throw new ForbiddenError(check.reason ?? "Access denied for this business workspace");
  }

  const membership =
    user.globalRole === "SUPER_ADMIN"
      ? null
      : await prisma.businessMember.findUnique({
          where: {
            userId_businessId: {
              userId: user.id,
              businessId: business.id,
            },
          },
        });

  return {
    user,
    business,
    membership,
    effectiveRole: check.effectiveRole,
    isSupportMode: user.globalRole === "SUPER_ADMIN",
  };
}
