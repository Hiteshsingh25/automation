import React from "react";
import { cn } from "@/lib/utils";

interface ComuniLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  theme?: "dark" | "light";
}

const SIZE_CLASSES = {
  sm: "h-7 w-auto",
  md: "h-9 w-auto",
  lg: "h-11 w-auto",
};

export function ComuniLogo({
  className,
  size = "md",
  theme = "dark",
}: ComuniLogoProps) {
  const isDark = theme === "dark";
  const primary = isDark ? "#FBEFE6" : "#2B1233";
  const secondaryArm = isDark ? "#B9A5F0" : "#F5DFD1";
  const centerNode = isDark ? "#2B1233" : "#2B1233";
  const innerBg = isDark ? "#FBEFE6" : "#FFFFFF";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 184 48"
      fill="none"
      role="img"
      aria-label="Comuni"
      className={cn("shrink-0 select-none", SIZE_CLASSES[size], className)}
    >
      {/* Hexagon C-mark */}
      <path
        d="M22 4 L39.5 13.8 C40.5 14.4 40.7 15.8 39.8 16.7 L34.5 20.4 L22 13.5 L12.5 18.8 V29.2 L22 34.5 V44 L4.5 34.2 C3.8 33.8 3.5 33.1 3.5 32.3 V15.7 C3.5 14.9 3.8 14.2 4.5 13.8 Z"
        fill={primary}
      />
      <path
        d="M22 44 L39.5 34.2 C40.2 33.8 40.5 33.1 40.5 32.3 V27.5 C40.5 26.2 39.1 25.4 37.9 26 L31.5 23.2 L22 28.5 V34.5 L22 44 Z"
        fill={secondaryArm}
      />

      {/* Inner white/cream pill cutout behind network nodes for crisp contrast */}
      <path
        d="M12.5 18.8 L22 13.5 L31.5 18.8 L29.5 24 L31.5 29.2 L22 34.5 L12.5 29.2 Z"
        fill={innerBg}
      />

      {/* 3-node connected network */}
      <line
        x1="16.2"
        y1="24"
        x2="25.8"
        y2="18.6"
        stroke={centerNode}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <line
        x1="16.2"
        y1="24"
        x2="25.8"
        y2="29.4"
        stroke={centerNode}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16.2" cy="24" r="3.5" fill={centerNode} />
      <circle cx="25.8" cy="18.6" r="3.7" fill="#FF7A2F" />
      <circle cx="25.8" cy="29.4" r="3.7" fill="#B9A5F0" />

      {/* Wordmark: COMUN + custom i with orange square dot */}
      <text
        x="48"
        y="34.5"
        fill={primary}
        fontFamily="var(--font-dm-sans), system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="28"
        letterSpacing="-0.6"
      >
        COMUN
      </text>
      <rect x="163.5" y="16.5" width="5.6" height="18" rx="1.2" fill={primary} />
      <rect x="163.5" y="9.5" width="5.6" height="4.8" rx="1.4" fill="#FF7A2F" />
    </svg>
  );
}
