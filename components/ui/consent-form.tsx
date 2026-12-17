"use client";

import { useFormStatus } from "react-dom";
import { agreeToConsent } from "@/app/consent/actions";
import { Button } from "@/components/ui/button";

function AgreeButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full flex-1">
      {pending ? "Saving…" : "I agree"}
    </Button>
  );
}

export function ConsentForm() {
  return (
    <form action={agreeToConsent} className="flex w-full">
      <AgreeButton />
    </form>
  );
}
