import { describe, expect, it } from "vitest";
import {
  assertResourceBelongsToBusiness,
  evaluateBusinessAccess,
} from "@/lib/auth/tenant";
import { ForbiddenError } from "@/lib/errors";

describe("Tenant Isolation & Role Authorization", () => {
  const businessA = { id: "biz_a", status: "ACTIVE" as const };
  const businessB = { id: "biz_b", status: "ACTIVE" as const };
  const suspendedBusiness = { id: "biz_c", status: "SUSPENDED" as const };

  const ownerOfA = {
    id: "user_owner_a",
    globalRole: "USER" as const,
    memberships: [
      {
        id: "mem_1",
        businessId: "biz_a",
        role: "OWNER" as const,
        status: "ACTIVE" as const,
        business: { id: "biz_a", name: "Biz A", slug: "biz-a", status: "ACTIVE" as const },
      },
    ],
  };

  const agentOfA = {
    id: "user_agent_a",
    globalRole: "USER" as const,
    memberships: [
      {
        id: "mem_2",
        businessId: "biz_a",
        role: "AGENT" as const,
        status: "ACTIVE" as const,
        business: { id: "biz_a", name: "Biz A", slug: "biz-a", status: "ACTIVE" as const },
      },
    ],
  };

  const superAdmin = {
    id: "user_admin",
    globalRole: "SUPER_ADMIN" as const,
    memberships: [],
  };

  it("allows Business A owner to access Business A", () => {
    const res = evaluateBusinessAccess({ user: ownerOfA, targetBusiness: businessA });
    expect(res.allowed).toBe(true);
    expect(res.effectiveRole).toBe("OWNER");
  });

  it("blocks Business A owner from accessing Business B", () => {
    const res = evaluateBusinessAccess({ user: ownerOfA, targetBusiness: businessB });
    expect(res.allowed).toBe(false);
  });

  it("blocks Business A agent from accessing Business B", () => {
    const res = evaluateBusinessAccess({ user: agentOfA, targetBusiness: businessB });
    expect(res.allowed).toBe(false);
  });

  it("blocks Business A agent from OWNER-only operations in Business A", () => {
    const res = evaluateBusinessAccess({
      user: agentOfA,
      targetBusiness: businessA,
      requiredRoles: ["OWNER"],
    });
    expect(res.allowed).toBe(false);
  });

  it("allows Business A agent for AGENT-permitted operations in Business A", () => {
    const res = evaluateBusinessAccess({
      user: agentOfA,
      targetBusiness: businessA,
      requiredRoles: ["OWNER", "AGENT"],
    });
    expect(res.allowed).toBe(true);
    expect(res.effectiveRole).toBe("AGENT");
  });

  it("blocks non-admin access to suspended business", () => {
    const ownerSuspended = {
      ...ownerOfA,
      memberships: [
        {
          id: "mem_3",
          businessId: "biz_c",
          role: "OWNER" as const,
          status: "ACTIVE" as const,
          business: { id: "biz_c", name: "Biz C", slug: "biz-c", status: "SUSPENDED" as const },
        },
      ],
    };
    const res = evaluateBusinessAccess({
      user: ownerSuspended,
      targetBusiness: suspendedBusiness,
    });
    expect(res.allowed).toBe(false);
  });

  it("allows Super Admin support access to any business", () => {
    const resB = evaluateBusinessAccess({ user: superAdmin, targetBusiness: businessB });
    const resSusp = evaluateBusinessAccess({ user: superAdmin, targetBusiness: suspendedBusiness });
    expect(resB.allowed).toBe(true);
    expect(resB.effectiveRole).toBe("SUPER_ADMIN_SUPPORT");
    expect(resSusp.allowed).toBe(true);
  });

  it("throws ForbiddenError when nested resource belongs to Business B while authorized for Business A", () => {
    expect(() =>
      assertResourceBelongsToBusiness("biz_b", "biz_a", "Conversation")
    ).toThrow(ForbiddenError);
    expect(() =>
      assertResourceBelongsToBusiness("biz_a", "biz_a", "Conversation")
    ).not.toThrow();
  });
});
