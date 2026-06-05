import { prisma } from "@/src/lib/prisma";
import { getClientIpHash } from "@/src/lib/ip";
import type { GalleryPhoto } from "@/src/lib/types";
import Gallery from "./gallery";

export const dynamic = "force-dynamic";

async function getPhotos(): Promise<GalleryPhoto[]> {
  const ipHash = await getClientIpHash();
  const photos = await prisma.photo.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      url: true,
      width: true,
      height: true,
      _count: { select: { likes: true } },
      likes: { where: { ipHash }, select: { id: true }, take: 1 },
    },
  });
  return photos.map((p) => ({
    id: p.id,
    url: p.url,
    width: p.width,
    height: p.height,
    likes: p._count.likes,
    likedByMe: p.likes.length > 0,
  }));
}

export default async function Home() {
  const photos = await getPhotos();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 sm:mb-10">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          EVG Léo
        </h1>
        <p className="mt-1 text-sm text-muted">
          {photos.length > 0 ? "" : "Aucune photo pour le moment."}
        </p>
      </header>

      <Gallery initialPhotos={photos} />
    </main>
  );
}
