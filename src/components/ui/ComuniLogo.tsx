import React from "react";
import { cn } from "@/lib/utils";

interface ComuniLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "h-7 px-2 py-0.5",
  md: "h-9 px-2.5 py-1",
  lg: "h-11 px-3 py-1.5",
};

export function ComuniLogo({ className, size = "md" }: ComuniLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-[8px] bg-white border-2 border-[#2B1233]/15 shrink-0 overflow-hidden",
        SIZE_CLASSES[size],
        className
      )}
    >
      <img
        src="/comuni-logo.jpg"
        alt="Comuni"
        className="h-full w-auto object-contain block"
      />
    </span>
  );
}
