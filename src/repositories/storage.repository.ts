import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.ts";
import { storage } from "../config/storage.ts";
import { ServiceUnavailableError } from "../errors/app-errors.ts";

// Only place that talks to the Backblaze B2 bucket (S3 API).

function requireStorage() {
  if (!storage) {
    throw new ServiceUnavailableError("Le stockage de fichiers est désactivé.");
  }
  return storage;
}

export async function createUploadUrl(key: string, contentType: string): Promise<string> {
  const { client, bucket } = requireStorage();
  return getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
    { expiresIn: env.S3_UPLOAD_URL_EXPIRES_IN, signableHeaders: new Set(["content-type"]) },
  );
}

export async function createReadUrl(key: string): Promise<string> {
  const { client, bucket } = requireStorage();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
    expiresIn: env.S3_READ_URL_EXPIRES_IN,
  });
}

export async function objectExists(key: string): Promise<boolean> {
  const { client, bucket } = requireStorage();
  try {
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch (error) {
    const statusCode = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (statusCode === 404) {
      return false;
    }
    throw error;
  }
}

export async function listObjects(prefix: string): Promise<Array<{ key: string; lastModified: Date | undefined }>> {
  const { client, bucket } = requireStorage();
  const objects: Array<{ key: string; lastModified: Date | undefined }> = [];
  let continuationToken: string | undefined;

  do {
    const result = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: continuationToken }),
    );
    for (const object of result.Contents ?? []) {
      if (object.Key) {
        objects.push({ key: object.Key, lastModified: object.LastModified });
      }
    }
    continuationToken = result.IsTruncated ? result.NextContinuationToken : undefined;
  } while (continuationToken);

  return objects;
}

export async function deleteObjects(keys: string[]): Promise<void> {
  const { client, bucket } = requireStorage();
  // DeleteObjects accepts at most 1000 keys per call.
  for (let index = 0; index < keys.length; index += 1000) {
    const chunk = keys.slice(index, index + 1000);
    await client.send(
      new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: chunk.map((Key) => ({ Key })) } }),
    );
  }
}
