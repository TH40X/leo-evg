"use client";

import { useCallback, useEffect, useState } from "react";
import type { GalleryPhoto } from "@/src/lib/types";

async function downloadPhoto(url: string) {
  const filename = url.split("/").pop()?.split("?")[0] || "photo.jpg";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("request failed");
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    // Fallback: open in a new tab so the user can save it manually.
    window.open(url, "_blank", "noopener");
  }
}

export default function Gallery({
  initialPhotos,
}: {
  initialPhotos: GalleryPhoto[];
}) {
  const [photos] = useState(initialPhotos);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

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
        {photos.map((p, i) => (
          <PhotoCard key={p.id} photo={p} onZoom={() => setZoomIndex(i)} />
        ))}
      </div>

      {zoomIndex !== null && photos[zoomIndex] && (
        <Lightbox
          photos={photos}
          index={zoomIndex}
          onNavigate={setZoomIndex}
          onClose={() => setZoomIndex(null)}
        />
      )}
    </>
  );
}

function PhotoCard({
  photo,
  onZoom,
}: {
  photo: GalleryPhoto;
  onZoom: () => void;
}) {
  const ratio =
    photo.width && photo.height ? photo.width / photo.height : undefined;

  return (
    <div className="group relative mb-3 break-inside-avoid overflow-hidden rounded-xl bg-surface sm:mb-4">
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

      <DownloadButton
        url={photo.url}
        className="absolute bottom-2 right-2 opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
      />
    </div>
  );
}

function DownloadButton({
  url,
  className = "",
}: {
  url: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        downloadPhoto(url);
      }}
      aria-label="Télécharger la photo"
      className={`flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-md transition active:scale-95 hover:bg-black/70 ${className}`}
    >
      <DownloadIcon />
      <span>Télécharger</span>
    </button>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function Lightbox({
  photos,
  index,
  onNavigate,
  onClose,
}: {
  photos: GalleryPhoto[];
  index: number;
  onNavigate: (i: number) => void;
  onClose: () => void;
}) {
  const photo = photos[index]!;
  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;

  const goPrev = useCallback(() => {
    if (hasPrev) onNavigate(index - 1);
  }, [hasPrev, index, onNavigate]);
  const goNext = useCallback(() => {
    if (hasNext) onNavigate(index + 1);
  }, [hasNext, index, onNavigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext, onClose]);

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
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20"
      >
        ×
      </button>

      {hasPrev && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          aria-label="Photo précédente"
          className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:left-4 sm:h-12 sm:w-12"
        >
          <Chevron dir="left" />
        </button>
      )}
      {hasNext && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          aria-label="Photo suivante"
          className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:right-4 sm:h-12 sm:w-12"
        >
          <Chevron dir="right" />
        </button>
      )}

      <div
        className="relative max-h-full max-w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.id}
          src={photo.url}
          alt=""
          decoding="async"
          className="max-h-[88vh] max-w-full rounded-lg object-contain"
        />

        <DownloadButton url={photo.url} className="absolute bottom-3 right-3" />
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={dir === "right" ? { transform: "rotate(180deg)" } : undefined}
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
