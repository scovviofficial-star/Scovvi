import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
const e = process.env, s3 = e.S3_BUCKET ? new S3Client({ region: 'auto', endpoint: e.S3_ENDPOINT || undefined, credentials: { accessKeyId: e.S3_KEY!, secretAccessKey: e.S3_SECRET! } }) : null;
export const TYPES: Record<string,string> = { 'video/mp4':'mp4', 'video/webm':'webm', 'video/quicktime':'mov', 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' };
export const MAX = 100 * 1024 * 1024, usingS3 = !!s3, DIR = new URL('../uploads/', import.meta.url);
/** With R2 or S3 the phone uploads straight to storage; locally it goes through the API. */
export async function presign(type: string, size: number) {
  const key = `u/${randomUUID()}.${TYPES[type]}`;
  const upload = await getSignedUrl(s3!, new PutObjectCommand({ Bucket: e.S3_BUCKET, Key: key, ContentType: type, ContentLength: size }), { expiresIn: 600 });
  return { upload, url: `${e.S3_PUBLIC_URL}/${key}` };
}
export async function saveLocal(type: string, body: Buffer) {
  await mkdir(DIR, { recursive: true }); const f = `${randomUUID()}.${TYPES[type]}`; await writeFile(new URL(f, DIR), body); return `/uploads/${f}`;
}
