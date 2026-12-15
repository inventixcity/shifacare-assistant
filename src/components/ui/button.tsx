import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

/*
 * Pill buttons with a fill animation: an inner layer wipes in from the left on hover (350ms, ease-enter)
 * while the label colour flips. Only transform is animated.
 */
const fill =
  "[&>[data-fill]]:bg-(--fill) hover:[&>[data-fill]]:translate-x-0 focus-visible:[&>[data-fill]]:translate-x-0";

const buttonVariants = cva(
  [
    "group/button relative isolate inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full",
    "font-sans text-sm font-semibold transition-[color,box-shadow,translate] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]",
    "active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[busy=true]:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "motion-reduce:transition-none",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: `${fill} [--fill:#0e2233] bg-primary text-white shadow-[0_6px_18px_rgba(29,111,184,0.28)]`,
        secondary: `${fill} [--fill:#0e2233] border border-ink/70 bg-surface text-ink hover:text-white focus-visible:text-white`,
        mint: `${fill} [--fill:#1f8f78] bg-mint text-white shadow-[0_6px_18px_rgba(47,184,155,0.3)]`,
        coral: `${fill} [--fill:#e85d3c] bg-coral text-white shadow-[0_6px_18px_rgba(255,122,89,0.32)]`,
        danger: `${fill} [--fill:#0e2233] bg-danger text-white`,
        ghost: `${fill} [--fill:#e8f1f3] text-ink-soft hover:text-ink`,
        link: "h-auto! overflow-visible rounded-none p-0! text-primary underline underline-offset-4 hover:text-primary-deep",
      },
      size: {
        sm: "h-9 px-4",
        md: "h-11 px-6",
        lg: "h-13 px-8 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  };

const layer = (
  <span
    aria-hidden
    data-fill
    className="pointer-events-none absolute inset-0 -z-10 -translate-x-[101%] rounded-full transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
  />
);

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  loading = false,
  disabled = false,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const inert = disabled || loading;
  const hasFill = variant !== "link";
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-disabled={disabled && !loading ? "true" : undefined}
      data-busy={loading ? "true" : undefined}
      aria-busy={loading || undefined}
      {...(asChild
        ? { "aria-disabled": inert || undefined, tabIndex: inert ? -1 : undefined }
        : { type, disabled: inert })}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {hasFill ? layer : null}
      {asChild ? (
        <Slot.Slottable>{children}</Slot.Slottable>
      ) : (
        <>
          {loading ? (
            <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
          ) : null}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
