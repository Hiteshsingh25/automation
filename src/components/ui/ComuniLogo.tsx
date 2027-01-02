import React from "react";
import { cn } from "@/lib/utils";

interface ComuniLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "pill" | "transparent";
}

const SIZE_CLASSES = {
  sm: "h-7 px-2 py-1",
  md: "h-9 px-2.5 py-1.5",
  lg: "h-11 px-3 py-1.5",
};

export function ComuniLogo({
  className,
  size = "md",
  variant = "pill",
}: ComuniLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center shrink-0",
        variant === "pill" &&
          "rounded-[8px] bg-[#FBEFE6] border-2 border-[#2B1233]/15",
        SIZE_CLASSES[size],
        className
      )}
    >
      <img
        src="/comuni-logo.png"
        alt="Comuni"
        className="h-full w-auto object-contain block"
      />
    </span>
  );
}
