import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env.ts";

// S3 client for Backblaze B2, or null when storage is disabled (S3_ENABLED=false).
// Only storage.repository.ts uses it.
export const storage: { client: S3Client; bucket: string } | null =
  env.S3_ENABLED && env.S3_BUCKET
    ? {
        client: new S3Client({
          endpoint: env.S3_ENDPOINT,
          region: env.S3_REGION,
          credentials: {
            accessKeyId: env.S3_ACCESS_KEY_ID!,
            secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
          },
          forcePathStyle: true,
          requestChecksumCalculation: "WHEN_REQUIRED",
          responseChecksumValidation: "WHEN_REQUIRED",
        }),
        bucket: env.S3_BUCKET,
      }
    : null;
