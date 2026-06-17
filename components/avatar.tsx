"use client";

import { useEffect, useState } from "react";
import { storageApi } from "@/lib/api";

interface Props {
  profileImageId?: number | null;
  fallbackText: string;
  className?: string;
}

// Shows the user's uploaded profile picture when present, otherwise the initials fallback
// (same className drives sizing/shape for both — see .topbar__profile-avatar / .sidebar__avatar).
export default function Avatar({ profileImageId, fallbackText, className }: Props) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!profileImageId) { setUrl(null); return; }
    let cancelled = false;
    let objectUrl: string | null = null;
    storageApi.getDocumentFile(profileImageId)
      .then((res) => {
        if (cancelled) { URL.revokeObjectURL(res.url); return; }
        objectUrl = res.url;
        setUrl(res.url);
      })
      .catch(() => { if (!cancelled) setUrl(null); });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [profileImageId]);

  if (url) {
    return <img src={url} alt="Profile" className={className} style={{ objectFit: "cover" }} />;
  }
  return <div className={className}>{fallbackText}</div>;
}
