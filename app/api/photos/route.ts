import type { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getClientIpHash } from "@/src/lib/ip";

export const dynamic = "force-dynamic";

// GET /api/photos -> gallery feed with like counts and whether *you* liked each.
export async function GET(_req: NextRequest) {
  const ipHash = await getClientIpHash();

  const photos = await prisma.photo.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      url: true,
      width: true,
      height: true,
      createdAt: true,
      _count: { select: { likes: true } },
      likes: {
        where: { ipHash },
        select: { id: true },
        take: 1,
      },
    },
  });

  const data = photos.map((p) => ({
    id: p.id,
    url: p.url,
    width: p.width,
    height: p.height,
    createdAt: p.createdAt,
    likes: p._count.likes,
    likedByMe: p.likes.length > 0,
  }));

  return Response.json({ photos: data });
}
