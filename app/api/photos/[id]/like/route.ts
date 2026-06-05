import type { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getClientIpHash } from "@/src/lib/ip";

export const dynamic = "force-dynamic";

// POST /api/photos/:id/like -> toggle the current IP's like on a photo.
export async function POST(
  _req: NextRequest,
  ctx: RouteContext<"/api/photos/[id]/like">,
) {
  const { id } = await ctx.params;
  const ipHash = await getClientIpHash();

  const photo = await prisma.photo.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!photo) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const existing = await prisma.like.findUnique({
    where: { photoId_ipHash: { photoId: id, ipHash } },
    select: { id: true },
  });

  let likedByMe: boolean;
  if (existing) {
    await prisma.like.delete({ where: { id: existing.id } });
    likedByMe = false;
  } else {
    await prisma.like.create({ data: { photoId: id, ipHash } });
    likedByMe = true;
  }

  const likes = await prisma.like.count({ where: { photoId: id } });

  return Response.json({ likes, likedByMe });
}
