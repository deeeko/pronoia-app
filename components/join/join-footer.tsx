"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { ChevronLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function NextButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(buttonVariants({ variant: "default" }), "min-w-0 flex-1")}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

/*
 * Back and Next in the joining action bar. Next marks the step done and moves on.
 * `formId` lets fields elsewhere on the screen (form="…") be sent with Next.
 */
export function JoinFooter({
  backHref,
  nextAction,
  nextLabel = "Next",
  pendingLabel = "Saving…",
  formId,
}: {
  backHref?: string;
  nextAction: (formData: FormData) => Promise<void>;
  nextLabel?: string;
  pendingLabel?: string;
  formId?: string;
}) {
  return (
    <form id={formId} action={nextAction} className="flex w-full gap-3">
      {backHref ? (
        <Link href={backHref} className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}>
          <ChevronLeft aria-hidden="true" />
          Back
        </Link>
      ) : null}
      <NextButton label={nextLabel} pendingLabel={pendingLabel} />
    </form>
  );
}
