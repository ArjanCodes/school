const ENVIRONMENTS = ["development", "devserver", "production"] as const;
type Environment = (typeof ENVIRONMENTS)[number];

function getValidatedEnvironment(): Environment {
  const envValue = process?.env?.APP_ENV || "development";

  if (!ENVIRONMENTS.includes(envValue as Environment)) {
    throw new Error(
      `Invalid APP_ENV value: "${envValue}". Must be one of: ${ENVIRONMENTS.join(", ")}`,
    );
  }

  return envValue as Environment;
}

export const environment = getValidatedEnvironment();

const envConfigs: Record<Environment, { url: string }> = {
  development: {
    url: "http://localhost:3000",
  },
  devserver: {
    url: "https://school-dev.arjancodes.com",
  },
  production: {
    url: "https://school.arjancodes.com",
  },
};

export const config = {
  ...envConfigs[environment],
  name: "Software Design Mastery",
  email: {
    main: "school@arjancodes.com",
    support: "support@arjancodes.com",
  },
};
