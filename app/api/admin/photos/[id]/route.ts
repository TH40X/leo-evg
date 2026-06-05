import type { NextRequest } from "next/server";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/src/lib/prisma";
import { s3, S3_BUCKET } from "@/src/lib/s3";

export const dynamic = "force-dynamic";

// DELETE /api/admin/photos/:id -> remove from S3 and DB (likes cascade).
export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<"/api/admin/photos/[id]">,
) {
  const { id } = await ctx.params;

  const photo = await prisma.photo.findUnique({
    where: { id },
    select: { key: true },
  });
  if (!photo) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  try {
    await s3.send(
      new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: photo.key }),
    );
  } catch (err) {
    // Don't block DB cleanup on a storage hiccup; log and continue.
    console.error("[delete] S3 error", err);
  }

  await prisma.photo.delete({ where: { id } });

  return Response.json({ ok: true });
}
