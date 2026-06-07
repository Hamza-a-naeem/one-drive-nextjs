function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const config = {
  appUrl: optionalEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
  sessionSecret: optionalEnv("SESSION_SECRET", "dev-session-secret-change-me"),
  adminSecret: optionalEnv("ADMIN_SECRET", "dev-admin-secret"),
  adminEmails: optionalEnv("ADMIN_EMAILS", "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),

  microsoft: {
    clientId: optionalEnv("AZURE_CLIENT_ID", ""),
    clientSecret: optionalEnv("AZURE_CLIENT_SECRET", ""),
    tenantId: optionalEnv("AZURE_TENANT_ID", "common"),
    redirectUri: optionalEnv(
      "AZURE_REDIRECT_URI",
      "http://localhost:3000/api/auth/callback",
    ),
    scopes: [
      "openid",
      "profile",
      "email",
      "offline_access",
      "User.Read",
      "Files.Read",
    ],
  },

  redis: {
    url: optionalEnv("REDIS_URL", "redis://localhost:6379"),
  },

  aws: {
    region: optionalEnv("AWS_REGION", "us-east-1"),
    bucket: optionalEnv("AWS_S3_BUCKET", ""),
    accessKeyId: optionalEnv("AWS_ACCESS_KEY_ID", ""),
    secretAccessKey: optionalEnv("AWS_SECRET_ACCESS_KEY", ""),
  },
};

export function assertMicrosoftConfig() {
  requireEnv("AZURE_CLIENT_ID");
  requireEnv("AZURE_CLIENT_SECRET");
}

export function assertAwsConfig() {
  requireEnv("AWS_S3_BUCKET");
  requireEnv("AWS_ACCESS_KEY_ID");
  requireEnv("AWS_SECRET_ACCESS_KEY");
}
