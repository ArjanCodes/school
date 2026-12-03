"use client";

import Link from "next/link";
import { useAction } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifyLoginCodeAction } from "../actions";

export function VerifyCodeForm({ email }: { email: string }) {
  const { execute, isPending, result } = useAction(verifyLoginCodeAction);
  const error =
    result.serverError ?? result.validationErrors?.code?._errors?.[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Check your email</CardTitle>
        <CardDescription>
          We sent a login code to {email}. It expires in 15 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            execute({ email, code: String(data.get("code") ?? "") });
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="code">Login code</Label>
            <Input
              id="code"
              name="code"
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              required
              autoFocus
              className="font-mono tracking-widest uppercase"
              aria-invalid={Boolean(error)}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Logging in…" : "Log in"}
          </Button>
          <Button variant="link" asChild>
            <Link href="/auth/login">Use another email or get a new code</Link>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
