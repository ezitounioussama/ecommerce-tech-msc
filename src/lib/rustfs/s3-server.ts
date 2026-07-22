import type { Readable } from "node:stream";
import { createRequire } from "node:module";

const RUSTFS_URL = process.env.RUSTFS_URL || "http://localhost:9000";
const RUSTFS_ACCESS_KEY = process.env.RUSTFS_ACCESS_KEY || "rustfsadmin";
const RUSTFS_SECRET_KEY = process.env.RUSTFS_SECRET_KEY || "rustfsadmin";
const RUSTFS_REGION = process.env.RUSTFS_REGION || "us-east-1";
// Self-hosted RustFS/MinIO need path-style; managed S3 (Railway buckets, R2) use virtual-host.
const RUSTFS_FORCE_PATH_STYLE = process.env.RUSTFS_FORCE_PATH_STYLE !== "false";

const BUCKET = process.env.RUSTFS_BUCKET || "msc-storage";

// Load via createRequire (not eval-import) so Next.js file-tracing detects the
// dependency and copies it into the standalone output. Matches the mongodb pattern.
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const s3 = require("@aws-sdk/client-s3") as typeof import("@aws-sdk/client-s3");

async function createClient() {
  const { S3Client } = s3;
  return new S3Client({
    endpoint: RUSTFS_URL,
    region: RUSTFS_REGION,
    credentials: {
      accessKeyId: RUSTFS_ACCESS_KEY,
      secretAccessKey: RUSTFS_SECRET_KEY,
    },
    forcePathStyle: RUSTFS_FORCE_PATH_STYLE,
  });
}

export async function ensureBucket(): Promise<void> {
  const client = await createClient();
  const { CreateBucketCommand } = s3;
  try {
    await client.send(new CreateBucketCommand({ Bucket: BUCKET }));
  } catch {
    // bucket already exists
  }
}

const PRODUCT_IMAGES_PREFIX = "msc-website-product-images";
const PUBLIC_IMAGES_PREFIX = "msc-website-public-images";

export async function uploadImage(
  key: string,
  buffer: Buffer,
  contentType: string,
  folder = PUBLIC_IMAGES_PREFIX,
): Promise<string> {
  const client = await createClient();
  const { PutObjectCommand } = s3;
  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: `${folder}/${key}`,
      Body: buffer,
      ContentType: contentType,
    }),
  );
  return `/api/images/${folder}/${key}`;
}

export async function deleteImage(proxyUrl: string): Promise<void> {
  const client = await createClient();
  const { DeleteObjectCommand } = s3;
  const key = proxyUrl.replace("/api/images/", "");
  await client.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
}

export async function getImage(
  key: string,
): Promise<{ data: Buffer; contentType: string } | null> {
  const client = await createClient();
  const { GetObjectCommand } = s3;
  try {
    const result = await client.send(
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
      }),
    );

    const stream = result.Body as Readable;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk as Buffer);
    }
    const data = Buffer.concat(chunks);

    return {
      data,
      contentType: result.ContentType || "application/octet-stream",
    };
  } catch {
    return null;
  }
}

export { PRODUCT_IMAGES_PREFIX, PUBLIC_IMAGES_PREFIX };
