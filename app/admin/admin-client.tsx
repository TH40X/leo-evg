"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type AdminPhoto = {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
  likes: number;
};

type UploadItem = {
  name: string;
  status: "uploading" | "done" | "error";
  error?: string;
};

function readDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export default function AdminClient() {
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/photos");
    if (res.ok) {
      const data: { photos: AdminPhoto[] } = await res.json();
      setPhotos(data.photos);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) return;

      setUploads(images.map((f) => ({ name: f.name, status: "uploading" })));

      for (let i = 0; i < images.length; i++) {
        const file = images[i]!;
        try {
          const { width, height } = await readDimensions(file);
          const form = new FormData();
          form.append("file", file);
          if (width) form.append("width", String(width));
          if (height) form.append("height", String(height));

          const res = await fetch("/api/admin/photos", {
            method: "POST",
            body: form,
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error ?? `HTTP ${res.status}`);
          }
          setUploads((prev) =>
            prev.map((u, idx) =>
              idx === i ? { ...u, status: "done" } : u,
            ),
          );
        } catch (err) {
          setUploads((prev) =>
            prev.map((u, idx) =>
              idx === i
                ? {
                    ...u,
                    status: "error",
                    error: err instanceof Error ? err.message : "Échec",
                  }
                : u,
            ),
          );
        }
      }

      await refresh();
    },
    [refresh],
  );

  async function onDelete(id: string) {
    if (!confirm("Supprimer cette photo définitivement ?")) return;
    const res = await fetch(`/api/admin/photos/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-10">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          uploadFiles(Array.from(e.dataTransfer.files));
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
          dragOver
            ? "border-accent bg-accent/5"
            : "border-white/15 hover:border-white/30"
        }`}
      >
        <p className="text-base font-medium">
          Glissez vos photos ici, ou cliquez pour choisir
        </p>
        <p className="mt-1 text-sm text-muted">
          JPEG, PNG, WebP, GIF, AVIF · plusieurs fichiers possibles
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            uploadFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </div>

      {/* Upload status */}
      {uploads.length > 0 && (
        <ul className="space-y-1.5 text-sm">
          {uploads.map((u, i) => (
            <li key={i} className="flex items-center gap-2">
              <StatusDot status={u.status} />
              <span className="truncate text-muted">{u.name}</span>
              {u.status === "error" && (
                <span className="text-accent">— {u.error}</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Existing photos */}
      <section>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-muted">
          {loading ? "Chargement…" : `${photos.length} photo(s)`}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {photos.map((p) => (
            <div
              key={p.id}
              className="group relative aspect-square overflow-hidden rounded-lg bg-surface"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-2 py-0.5 text-xs text-white backdrop-blur">
                ♥ {p.likes}
              </div>
              <button
                type="button"
                onClick={() => onDelete(p.id)}
                aria-label="Supprimer"
                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-accent"
              >
                🗑
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatusDot({ status }: { status: UploadItem["status"] }) {
  const color =
    status === "done"
      ? "bg-green-400"
      : status === "error"
        ? "bg-accent"
        : "bg-yellow-400 animate-pulse";
  return <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} />;
}
