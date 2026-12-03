import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  grantBusinessSeat,
  revokeBusinessSeat,
} from "@/features/entitlements/core";
import { hashSecret } from "@/lib/auth/crypto";
import { emailSchema } from "@/lib/schema";

/**
 * Called by the B2B portal when a company assigns or removes a seat. It
 * replaces the portal's Kajabi grant and revoke calls, with the same inputs.
 */

const grantSchema = z.object({
  stripeProductId: z.string().trim().startsWith("prod_"),
  email: emailSchema,
  name: z.string().trim().min(1).optional(),
});

function isAuthorized(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  // Compare fixed-length hashes, so the check takes the same time for any input.
  const given = Buffer.from(hashSecret(token));
  const expected = Buffer.from(hashSecret(process.env.BUSINESS_PORTAL_API_KEY));
  return token.length > 0 && timingSafeEqual(given, expected);
}

async function handle(
  request: Request,
  apply: (grant: z.infer<typeof grantSchema>) => Promise<void>,
) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = grantSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: z.flattenError(parsed.error) },
      { status: 400 },
    );
  }

  await apply(parsed.data);
  return new NextResponse(null, { status: 204 });
}

export const PUT = (request: Request) => handle(request, grantBusinessSeat);

export const DELETE = (request: Request) => handle(request, revokeBusinessSeat);
