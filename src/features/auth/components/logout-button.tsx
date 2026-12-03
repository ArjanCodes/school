"use client";

import { useAction } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import { logoutAction } from "../actions";

export function LogoutButton() {
  const { execute, isPending } = useAction(logoutAction);
  return (
    <Button variant="ghost" onClick={() => execute()} disabled={isPending}>
      {isPending ? "Logging out…" : "Log out"}
    </Button>
  );
}
