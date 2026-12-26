import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-none border-2 border-[#2B1233] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-[#FBEFE6] text-[#2B1233]",
        success: "bg-[#B9A5F0] text-[#2B1233]",
        warning: "bg-[#FF7A2F] text-[#2B1233]",
        danger: "bg-[#2B1233] text-[#FF7A2F]",
        info: "bg-[#2B1233] text-[#FBEFE6]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
