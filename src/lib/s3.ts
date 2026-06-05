import { S3Client } from "@aws-sdk/client-s3";

const endpoint = process.env.OVH_S3_ENDPOINT;
const accessKeyId = process.env.OVH_S3_ACCESS_KEY;
const secretAccessKey = process.env.OVH_S3_SECRET_KEY;

export const S3_BUCKET = process.env.OVH_S3_STATIC_BUCKET ?? "";

if (!endpoint || !accessKeyId || !secretAccessKey || !S3_BUCKET) {
  // Surfaced at runtime when a route actually touches S3.
  console.warn("[s3] Missing one or more OVH_S3_* environment variables");
}

// OVH Object Storage (S3-compatible). The region is part of the endpoint
// hostname, e.g. `s3.eu-west-par.io.cloud.ovh.net` -> `eu-west-par`.
function regionFromEndpoint(ep?: string): string {
  if (process.env.OVH_S3_REGION) return process.env.OVH_S3_REGION;
  const m = ep?.match(/s3\.([a-z0-9-]+)\./i);
  return m?.[1] ?? "eu-west-par";
}

export const s3 = new S3Client({
  endpoint,
  region: regionFromEndpoint(endpoint),
  credentials: {
    accessKeyId: accessKeyId ?? "",
    secretAccessKey: secretAccessKey ?? "",
  },
  forcePathStyle: false,
});

/**
 * Public read URL for an object. OVH's S3-compatible endpoint serves objects
 * in virtual-host style: `https://<bucket>.s3.<region>.io.cloud.ovh.net/<key>`.
 */
export function publicUrl(key: string): string {
  const base = (endpoint ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return `https://${S3_BUCKET}.${base}/${encodedKey}`;
}
