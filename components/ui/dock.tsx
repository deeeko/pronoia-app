import * as React from "react";
import { cn } from "@/lib/utils";

/*
 * The Pronoia teal dock: the tile gradient and sheen plate that holds Google's
 * button (and, on the landing hero, the "How it works" link). One component
 * used on the landing hero, the footer and the sign-in page.
 */
export function Dock({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("dock", className)} {...rest}>
      {children}
    </div>
  );
}
