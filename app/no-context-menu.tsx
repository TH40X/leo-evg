"use client";

import { useEffect } from "react";

/**
 * Best-effort download deterrence. None of this is real protection — anyone
 * can grab the public S3 URL — but it stops casual right-click / drag / save.
 */
export default function NoContextMenu() {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("img, [data-protected]")) {
        e.preventDefault();
      }
    };
    const onDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "IMG") e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      // Deter "Save page as" (Ctrl/Cmd+S).
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
