export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { validateEnv } = await import("@/env");
  const result = validateEnv();

  if (!result.success) {
    const invalid = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];
    throw new Error(
      `Invalid or missing environment variables: ${invalid.join(", ")}`,
    );
  }

  // Nothing else creates the indexes, so a new one arrives with the deploy
  // that needs it. Creating one that exists does nothing.
  const { ensureIndexes } = await import("@/lib/db");
  await ensureIndexes();
}
