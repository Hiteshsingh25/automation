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
    info: "bg-[#B9A5F0] border-[#2B1233] text-[#2B1233]",
    success: "bg-[#FBEFE6] border-[#2B1233] text-[#2B1233]",
    warning: "bg-[#FF7A2F] border-[#2B1233] text-[#2B1233]",
    error: "bg-[#2B1233] border-[#2B1233] text-[#FF7A2F]",
  }[variant];

  return (
    <div className={cn("rounded-none border-2 px-4 py-3 text-sm font-medium", styles, className)}>
      {children}
    </div>
  );
}
