"use client";

import { useState } from "react";
import type { GalleryPhoto } from "@/src/lib/types";

export default function Gallery({
  initialPhotos,
}: {
  initialPhotos: GalleryPhoto[];
}) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [zoomed, setZoomed] = useState<GalleryPhoto | null>(null);

  async function toggleLike(id: string) {
    // Optimistic update.
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likes: p.likes + (p.likedByMe ? -1 : 1),
            }
          : p,
      ),
    );

    try {
      const res = await fetch(`/api/photos/${id}/like`, { method: "POST" });
      if (!res.ok) throw new Error("request failed");
      const data: { likes: number; likedByMe: boolean } = await res.json();
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, likes: data.likes, likedByMe: data.likedByMe }
            : p,
        ),
      );
    } catch {
      // Revert on failure.
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                likedByMe: !p.likedByMe,
                likes: p.likes + (p.likedByMe ? -1 : 1),
              }
            : p,
        ),
      );
    }
  }

  if (photos.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-white/5 text-muted">
        Rien à montrer ici… pour l’instant.
      </div>
    );
  }

  return (
    <>
      <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
        {photos.map((p) => (
          <PhotoCard
            key={p.id}
            photo={p}
            onLike={() => toggleLike(p.id)}
            onZoom={() => setZoomed(p)}
          />
        ))}
      </div>

      {zoomed && (
        <Lightbox photo={zoomed} onClose={() => setZoomed(null)} />
      )}
    </>
  );
}

function PhotoCard({
  photo,
  onLike,
  onZoom,
}: {
  photo: GalleryPhoto;
  onLike: () => void;
  onZoom: () => void;
}) {
  const ratio =
    photo.width && photo.height ? photo.width / photo.height : undefined;

  return (
    <div
      data-protected
      className="group relative mb-3 break-inside-avoid overflow-hidden rounded-xl bg-surface sm:mb-4"
    >
      <button
        type="button"
        onClick={onZoom}
        aria-label="Agrandir la photo"
        className="block w-full cursor-zoom-in"
        style={ratio ? { aspectRatio: String(ratio) } : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </button>

      {/* Transparent shield: intercepts long-press / right-click over the image. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden />

      <LikeButton
        liked={photo.likedByMe}
        count={photo.likes}
        onClick={onLike}
        className="absolute bottom-2 right-2"
      />
    </div>
  );
}

function LikeButton({
  liked,
  count,
  onClick,
  className = "",
}: {
  liked: boolean;
  count: number;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={liked}
      aria-label={liked ? "Retirer le like" : "Aimer"}
      className={`flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-md transition active:scale-95 ${className}`}
    >
      <Heart filled={liked} />
      <span className="tabular-nums">{count}</span>
    </button>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden
      className={filled ? "text-accent" : "text-white"}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function Lightbox({
  photo,
  onClose,
}: {
  photo: GalleryPhoto;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white"
      >
        ×
      </button>
      <div
        data-protected
        className="relative max-h-full max-w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt=""
          decoding="async"
          className="max-h-[88vh] max-w-full rounded-lg object-contain"
        />
        <div className="pointer-events-none absolute inset-0" aria-hidden />
      </div>
    </div>
  );
}
