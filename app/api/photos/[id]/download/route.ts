import type { NextRequest } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/src/lib/prisma";
import { s3, S3_BUCKET } from "@/src/lib/s3";

export const dynamic = "force-dynamic";

// GET /api/photos/:id/download -> stream the photo back from S3 as an
// attachment. Going through the server avoids the cross-origin fetch that the
// browser blocks when downloading directly from the OVH S3 host.
export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/photos/[id]/download">,
) {
  const { id } = await ctx.params;

  const photo = await prisma.photo.findUnique({
    where: { id },
    select: { key: true },
  });
  if (!photo) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const obj = await s3.send(
    new GetObjectCommand({ Bucket: S3_BUCKET, Key: photo.key }),
  );
  if (!obj.Body) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const filename = photo.key.split("/").pop() || "photo.jpg";

  return new Response(obj.Body.transformToWebStream(), {
    headers: {
      "Content-Type": obj.ContentType ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${filename}"`,
      ...(obj.ContentLength
        ? { "Content-Length": String(obj.ContentLength) }
        : {}),
      "Cache-Control": "private, no-store",
    },
  });
}
