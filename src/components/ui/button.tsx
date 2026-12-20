import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background)] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--color-primary)] text-white shadow-[0_8px_24px_-10px_rgba(59,130,246,0.9)] hover:bg-[var(--color-primary-strong)]",
        secondary:
          "bg-[var(--color-surface-3)] text-[var(--color-foreground)] border border-[var(--color-border-strong)] hover:bg-[#1c1f27]",
        outline:
          "border border-[var(--color-border-strong)] bg-transparent text-[var(--color-foreground)] hover:bg-[var(--color-surface-3)]",
        ghost:
          "text-[var(--color-muted)] hover:bg-[var(--color-surface-3)] hover:text-[var(--color-foreground)]",
        danger:
          "bg-[var(--color-danger)] text-white hover:bg-[#dc2626] shadow-[0_8px_24px_-12px_rgba(239,68,68,0.9)]",
        success:
          "bg-[var(--color-success)] text-black font-semibold hover:bg-[#16a34a]",
        subtle:
          "bg-white/[0.04] text-[var(--color-foreground)] hover:bg-white/[0.08]",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-10 px-4",
        lg: "h-12 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
