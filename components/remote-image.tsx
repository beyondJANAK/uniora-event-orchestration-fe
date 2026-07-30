"use client";

import { useEffect, useState } from "react";
import { storageApi } from "@/lib/api";

type Props = { fileId: number; alt: string } & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src">;

// Renders an <img> whose bytes are fetched via storageApi.getDocumentFile() instead of a bare
// <img src="...get-file/{id}">: a plain <img> tag can't attach the URN/deviceId headers the
// backend's AuthInterceptor requires, nor the ngrok-skip-browser-warning header needed to bypass
// ngrok's free-tier interstitial page when the backend is tunneled - both cause the image to
// fail silently. Fetching as a blob and using an object URL sends those headers like any other
// API call.
export default function RemoteImage({ fileId, alt, ...imgProps }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    storageApi.getDocumentFile(fileId)
      .then(({ url }) => {
        if (cancelled) { URL.revokeObjectURL(url); return; }
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileId]);

  if (!src) return null;
  return <img src={src} alt={alt} {...imgProps} />;
}
