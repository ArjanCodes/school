export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { validateEnv } = await import("@/env");
  const result = validateEnv();

  if (result.success) {
    return;
  }

  const invalid = [
    ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
  ];
  throw new Error(
    `Invalid or missing environment variables: ${invalid.join(", ")}`,
  );
}
