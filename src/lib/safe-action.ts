import { headers } from "next/headers";
import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";
import { getCurrentSession } from "@/lib/auth/session";
import { DomainError } from "@/lib/errors";
import { logger } from "@/lib/helpers/logger";
import { checkRateLimit, getClientIp } from "@/lib/middleware/rate-limit";

export class ActionError extends DomainError {}

const actionClient = createSafeActionClient({
  handleServerError(e) {
    logger.error(e.message);
    return e instanceof DomainError ? e.message : DEFAULT_SERVER_ERROR_MESSAGE;
  },
});

// Only the unauthenticated auth flows are limited, so signed-in use is never
// throttled.
const AUTH_ACTION_LIMIT = 10;

export const publicActionClient = actionClient.use(async ({ next }) => {
  const ip = getClientIp((await headers()).get("x-forwarded-for"));

  if (ip && !checkRateLimit(`auth-action:${ip}`, AUTH_ACTION_LIMIT).success) {
    throw new ActionError("Too many requests. Please try again in a minute.");
  }

  return next();
});

export const authActionClient = actionClient.use(async ({ next }) => {
  const authed = await getCurrentSession();

  if (!authed) {
    throw new ActionError("Please log in again.");
  }

  return next({ ctx: authed });
});
