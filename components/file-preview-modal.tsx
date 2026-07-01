"use client";

import { useEffect, useState } from "react";
import Modal from "./modal";
import Icon from "./icon";

export default function FilePreviewModal({ file, open, onClose }: { file: File | null; open: boolean; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) { setUrl(null); return; }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!file || !url) return null;

  return (
    <Modal open={open} onClose={onClose} title={file.name} width="min(92vw, 720px)">
      <div style={{ borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border)" }}>
        {file.type.startsWith("image/") ? (
          <img src={url} alt={file.name}
            style={{ width: "100%", maxHeight: "70vh", objectFit: "contain", display: "block", background: "var(--bg-subtle)" }} />
        ) : file.type === "application/pdf" ? (
          <iframe src={url} style={{ width: "100%", height: "70vh", border: "none", display: "block" }} title={file.name} />
        ) : (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-tertiary)" }}>
            <Icon name="file-text" size={40} />
            <p style={{ marginTop: 10, fontSize: 13 }}>Preview not available for this file type</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
