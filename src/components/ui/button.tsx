import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl",
    "font-sans text-sm font-semibold transition-all duration-200 ease-out",
    "active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[busy=true]:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white shadow-[0_4px_14px_rgba(29,111,184,0.28)] hover:bg-primary-deep hover:shadow-[0_6px_20px_rgba(29,111,184,0.35)]",
        secondary: "border border-line bg-surface text-ink hover:bg-surface-2",
        mint: "bg-mint text-white shadow-[0_4px_14px_rgba(52,179,154,0.3)] hover:bg-mint-deep",
        danger: "bg-danger text-white hover:brightness-95",
        ghost: "text-ink-soft hover:bg-surface-2 hover:text-ink",
        link: "h-auto! rounded-none p-0! text-primary underline underline-offset-4 hover:text-primary-deep",
      },
      size: {
        sm: "h-9 px-3.5",
        md: "h-11 px-5",
        lg: "h-12 px-6 text-base",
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
      {asChild ? (
        children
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
