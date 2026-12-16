import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

/* Pronoia field (UI-BRIEF 1.4): 1.5px --muted edge, 2px --text when focused,
   48px tall, 8px corners, surface fill. Errors mark the edge in red and put the
   message in words below, in the text colour. */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-4 py-2 text-[length:var(--base)] text-[var(--primary)] transition-[border-color,box-shadow] outline-none placeholder:text-[var(--muted-foreground)] focus-visible:border-2 focus-visible:border-[var(--text)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--muted)] disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-[var(--destructive)]",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
