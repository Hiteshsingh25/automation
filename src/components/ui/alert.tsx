import * as React from "react";
import { cn } from "@/lib/utils";

export function Alert({
  variant = "info",
  className,
  children,
}: {
  variant?: "info" | "success" | "warning" | "error";
  className?: string;
  children: React.ReactNode;
}) {
  const styles = {
    info: "bg-sky-50 border-sky-200 text-sky-900",
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    warning: "bg-amber-50 border-amber-200 text-amber-900",
    error: "bg-rose-50 border-rose-200 text-rose-900",
  }[variant];

  return (
    <div className={cn("rounded-lg border px-4 py-3 text-sm", styles, className)}>
      {children}
    </div>
  );
}
