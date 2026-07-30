"use client";

import { useEffect, useState } from "react";
import { storageApi } from "@/lib/api";

type Props = { fileId: number; alt: string } & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src">;

// Same file often appears more than once on a page (carousel + card, list + detail nav-back) -
// caching the in-flight/resolved fetch per fileId means only the first mount pays the round trip
// through the backend (slow over an ngrok tunnel); later mounts get the object URL instantly.
// Deliberately never revoked: the URL may be in use by other mounted instances, and the number of
// distinct images in a session is small enough that keeping them alive isn't a real memory concern.
const fileCache = new Map<number, Promise<{ url: string; mimeType: string; filename: string }>>();

function loadFile(fileId: number) {
  let cached = fileCache.get(fileId);
  if (!cached) {
    cached = storageApi.getDocumentFile(fileId);
    cached.catch(() => fileCache.delete(fileId)); // don't cache a failed fetch
    fileCache.set(fileId, cached);
  }
  return cached;
}

// Renders an <img> whose bytes are fetched via storageApi.getDocumentFile() instead of a bare
// <img src="...get-file/{id}">: a plain <img> tag can't attach the URN/deviceId headers the
// backend's AuthInterceptor requires, nor the ngrok-skip-browser-warning header needed to bypass
// ngrok's free-tier interstitial page when the backend is tunneled - both cause the image to
// fail silently. Fetching as a blob and using an object URL sends those headers like any other
// API call.
export default function RemoteImage({ fileId, alt, ...imgProps }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadFile(fileId)
      .then(({ url }) => { if (!cancelled) setSrc(url); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [fileId]);

  if (!src) return null;
  return <img src={src} alt={alt} {...imgProps} />;
}
