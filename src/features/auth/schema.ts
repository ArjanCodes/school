import { z } from "zod";
import { emailSchema } from "@/lib/schema";

export const requestCodeSchema = z.object({ email: emailSchema });

export const verifyCodeSchema = z.object({
  email: emailSchema,
  code: z.string().trim().min(1, "Enter the code from the email"),
});
