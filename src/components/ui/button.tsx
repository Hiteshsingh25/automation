import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] border-2 border-[#2B1233] text-sm font-bold transition-[transform,box-shadow,background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A2F] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#FF7A2F] text-[#2B1233] shadow-[4px_4px_0_#2B1233] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#2B1233] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none",
        secondary:
          "bg-[#B9A5F0] text-[#2B1233] hover:bg-[#a990ea]",
        outline:
          "bg-[#FBEFE6] text-[#2B1233] hover:bg-white",
        ghost:
          "border-transparent text-[#2B1233] hover:border-[#2B1233] hover:bg-[#FBEFE6]",
        destructive:
          "bg-[#2B1233] text-[#FF7A2F] hover:bg-[#3e1b49]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
