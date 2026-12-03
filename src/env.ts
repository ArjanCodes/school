import z from "zod";

const envSchema = z.object({
  APP_ENV: z
    .enum(["development", "devserver", "production"])
    .default("development"),
  DATABASE_URL: z.string().trim().min(1),
  STRIPE_SECRET_KEY: z.string().trim().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().trim().min(1),
  STRIPE_MEMBERSHIP_PRICE_ID: z.string().trim().startsWith("price_"),
  SCALEWAY_ACCESS_KEY: z.string().trim().min(1),
  SCALEWAY_SECRET_KEY: z.string().trim().min(1),
  SCALEWAY_PROJECT_ID: z.string().trim().min(1),
  SCALEWAY_ORGANIZATION_ID: z.string().trim().min(1),
  BUSINESS_PORTAL_API_KEY: z.string().trim().min(32),
});

export const validateEnv = () => envSchema.safeParse(process.env);

type EnvSchemaType = z.infer<typeof envSchema>;

declare global {
  namespace NodeJS {
    interface ProcessEnv extends EnvSchemaType {}
  }
}
