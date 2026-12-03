"use client";

import { useAction } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import { startCheckoutAction } from "../actions";

export function SubscribeButton() {
  const { execute, isPending, result } = useAction(startCheckoutAction);
  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={() => execute()} disabled={isPending}>
        {isPending ? "Opening checkout…" : "Subscribe"}
      </Button>
      {result.serverError && (
        <p className="text-sm text-destructive">{result.serverError}</p>
      )}
    </div>
  );
}
