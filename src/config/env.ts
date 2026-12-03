import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  FRONTEND_URL: z.string().url(),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  MONGODB_URI: z.string().min(1),
  S3_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_UPLOAD_URL_EXPIRES_IN: z.coerce.number().int().positive().default(300),
  S3_READ_URL_EXPIRES_IN: z.coerce.number().int().positive().default(3600),
  MEDIA_MAX_SIZE_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  MEDIA_ORPHAN_RETENTION_HOURS: z.coerce.number().int().positive().default(24),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const details = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${details}`);
}

if (parsedEnv.data.S3_ENABLED) {
  const missingStorageValues = [
    ["S3_ENDPOINT", parsedEnv.data.S3_ENDPOINT],
    ["S3_REGION", parsedEnv.data.S3_REGION],
    ["S3_BUCKET", parsedEnv.data.S3_BUCKET],
    ["S3_ACCESS_KEY_ID", parsedEnv.data.S3_ACCESS_KEY_ID],
    ["S3_SECRET_ACCESS_KEY", parsedEnv.data.S3_SECRET_ACCESS_KEY],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missingStorageValues.length > 0) {
    throw new Error(`Missing S3 configuration: ${missingStorageValues.join(", ")}`);
  }
}

export const env = parsedEnv.data;
