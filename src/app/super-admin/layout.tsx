import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { SuperAdminShell } from "@/components/layout/SuperAdminShell";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.globalRole !== "SUPER_ADMIN") {
    const firstBiz = user.memberships[0]?.business;
    if (firstBiz) {
      redirect(`/app/${firstBiz.slug}/dashboard`);
    }
    redirect("/login");
  }

  return (
    <SuperAdminShell userName={user.name} userEmail={user.email}>
      {children}
    </SuperAdminShell>
  );
}
