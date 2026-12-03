"use client";

import { useAction } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import { openBillingPortalAction } from "../actions";

export function BillingButton() {
  const { execute, isPending, result } = useAction(openBillingPortalAction);
  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="outline" onClick={() => execute()} disabled={isPending}>
        {isPending ? "Opening billing…" : "Billing"}
      </Button>
      {result.serverError && (
        <p className="text-sm text-destructive">{result.serverError}</p>
      )}
    </div>
  );
}
