import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/*
 * Pronoia buttons (UI-BRIEF 1.4):
 * - main: --text fill, surface text
 * - second: 1.5px --text edge, no fill
 * - quiet: text with an underline
 * - emergency: emergency fill, surface text (emergencies only)
 * - destructive: never a filled red block; --text label with a red edge
 * Labels are Nunito 800 and never wrap. Targets are 44, 48 or 64 tall.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-[var(--r-btn)] border-[1.5px] border-transparent bg-clip-padding px-5 font-[family-name:var(--fh)] text-[length:var(--base)] leading-none font-extrabold tracking-[0] outline-none select-none transition-[transform,background-color,color,border-color] duration-200 ease-[var(--ease)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-[var(--destructive)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]",
        outline:
          "border-[var(--primary)] bg-transparent text-[var(--primary)] hover:bg-[var(--sea-tint)]",
        secondary:
          "bg-[var(--secondary)] text-[var(--secondary-foreground)] hover:bg-[var(--secondary)]",
        ghost: "text-[var(--primary)] hover:bg-[var(--muted)]",
        quiet:
          "px-0 text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)]",
        link: "px-0 text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)]",
        emergency:
          "bg-[var(--emergency)] text-[var(--emergency-foreground)] hover:bg-[var(--emergency)] active:bg-[var(--emergency-pressed)]",
        destructive:
          "border-[var(--destructive)] bg-transparent text-[var(--primary)] hover:bg-[var(--red-tint)]",
      },
      size: {
        default: "h-12",
        sm: "h-11 px-4 text-[length:var(--t-small)]",
        lg: "h-16 px-6 text-[length:var(--t-card)]",
        icon: "size-11 p-0",
        "icon-sm": "size-11 p-0",
        "icon-lg": "size-12 p-0",
        xs: "h-11 px-3 text-[length:var(--t-small)]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
