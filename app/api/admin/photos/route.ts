import type { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { Upload } from "@aws-sdk/lib-storage";
import { prisma } from "@/src/lib/prisma";
import { s3, S3_BUCKET, publicUrl } from "@/src/lib/s3";

export const dynamic = "force-dynamic";
// Allow reasonably large photo uploads.
export const maxDuration = 60;

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

// POST /api/admin/photos -> upload one image to S3 and record it.
// Body: multipart/form-data { file, width?, height? }
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return Response.json({ error: "Missing file" }, { status: 400 });
  }

  const ext = EXT_BY_TYPE[file.type];
  if (!ext) {
    return Response.json(
      { error: `Unsupported type: ${file.type || "unknown"}` },
      { status: 415 },
    );
  }

  const width = Number(form.get("width")) || null;
  const height = Number(form.get("height")) || null;

  const key = `photos/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    await new Upload({
      client: s3,
      params: {
        Bucket: S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        ACL: "public-read",
        CacheControl: "public, max-age=31536000, immutable",
      },
    }).done();
  } catch (err) {
    console.error("[upload] S3 error", err);
    return Response.json({ error: "Upload failed" }, { status: 502 });
  }

  const photo = await prisma.photo.create({
    data: { key, url: publicUrl(key), width, height },
    select: { id: true, url: true, width: true, height: true, createdAt: true },
  });

  return Response.json({ photo }, { status: 201 });
}

// GET /api/admin/photos -> list for the admin grid (newest first).
export async function GET() {
  const photos = await prisma.photo.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      url: true,
      width: true,
      height: true,
      createdAt: true,
      _count: { select: { likes: true } },
    },
  });
  return Response.json({
    photos: photos.map((p) => ({
      id: p.id,
      url: p.url,
      width: p.width,
      height: p.height,
      createdAt: p.createdAt,
      likes: p._count.likes,
    })),
  });
}
