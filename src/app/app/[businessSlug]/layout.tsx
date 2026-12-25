import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { evaluateBusinessAccess } from "@/lib/auth/tenant";
import { BusinessShell } from "@/components/layout/BusinessShell";

export default async function BusinessWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const business = await prisma.business.findUnique({
    where: { slug: businessSlug },
  });

  if (!business) {
    redirect(user.globalRole === "SUPER_ADMIN" ? "/super-admin" : "/login");
  }

  const check = evaluateBusinessAccess({ user, targetBusiness: business });
  if (!check.allowed || !check.effectiveRole) {
    const fallbackBiz = user.memberships[0]?.business;
    if (fallbackBiz && fallbackBiz.slug !== businessSlug) {
      redirect(`/app/${fallbackBiz.slug}/dashboard`);
    }
    redirect("/login");
  }

  return (
    <BusinessShell
      businessName={business.name}
      businessSlug={business.slug}
      userName={user.name}
      userEmail={user.email}
      effectiveRole={check.effectiveRole}
      isSupportMode={user.globalRole === "SUPER_ADMIN"}
    >
      {children}
    </BusinessShell>
  );
}
