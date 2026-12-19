"use client";

import * as React from "react";
import { ChevronRight, Smartphone } from "lucide-react";
import { InstallGuideDialog } from "@/components/install/install-guide";
import { settingsRowLink } from "@/components/settings/ui";

export function InstallAppRow() {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${settingsRowLink} text-left`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <Smartphone aria-hidden="true" className="size-5 shrink-0" />
          <span className="font-[family-name:var(--fb)] text-[var(--primary)]">Install the app</span>
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-[var(--muted-foreground)]"
        />
      </button>
      <InstallGuideDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
