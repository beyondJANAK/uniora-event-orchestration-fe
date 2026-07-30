"use client";

import type { CallParticipantRes } from "@/lib/types";
import Icon from "./icon";

interface Props {
  inCall: boolean;
  callParticipants: CallParticipantRes[];
  speakingKey: string | null;
  talking: boolean;
  micError: string | null;
  selfKey: string;
  joinCall: () => void;
  leaveCall: () => void;
  startTalking: () => void;
  stopTalking: () => void;
}

function keyOf(p: CallParticipantRes) {
  return `${p.type}:${p.refId}`;
}

export default function VoicePanel({
  inCall, callParticipants, speakingKey, talking, micError, selfKey,
  joinCall, leaveCall, startTalking, stopTalking,
}: Props) {
  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
          <Icon name="zap" size={15} />
          Voice
          {inCall && <span style={{ fontWeight: 400, color: "var(--text-tertiary)" }}>· {callParticipants.length} in channel</span>}
        </div>

        {!inCall ? (
          <button className="btn btn--outline btn--sm" onClick={joinCall}>
            <Icon name="zap" size={14} /> Join Voice
          </button>
        ) : (
          <button className="btn btn--outline btn--sm" style={{ color: "var(--error)", borderColor: "var(--error)" }} onClick={leaveCall}>
            <Icon name="x" size={14} /> Leave Voice
          </button>
        )}
      </div>

      {micError && (
        <div style={{ padding: "0 16px 10px", fontSize: 12, color: "var(--error)" }}>{micError}</div>
      )}

      {inCall && (
        <div style={{ padding: "0 16px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
          {callParticipants.length > 0 && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {callParticipants.map((p) => {
                const key = keyOf(p);
                const speaking = speakingKey === key;
                return (
                  <div key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: 56 }}>
                    <div
                      style={{
                        width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                        background: "var(--bg-subtle)", color: "var(--text)", fontSize: 14, fontWeight: 600,
                        boxShadow: speaking ? "0 0 0 3px var(--success)" : "0 0 0 1px var(--border)",
                        transition: "box-shadow .12s",
                      }}
                    >
                      {p.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <span style={{ fontSize: 10.5, color: "var(--text-tertiary)", maxWidth: 56, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {key === selfKey ? "You" : p.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <button
            className="btn"
            style={{
              background: talking ? "var(--error)" : "var(--accent)",
              color: "#fff",
              alignSelf: "center",
              padding: "12px 28px",
              userSelect: "none",
              touchAction: "none",
            }}
            onMouseDown={startTalking}
            onMouseUp={stopTalking}
            onMouseLeave={() => talking && stopTalking()}
            onTouchStart={(e) => { e.preventDefault(); startTalking(); }}
            onTouchEnd={(e) => { e.preventDefault(); stopTalking(); }}
          >
            <Icon name="zap" size={16} filled={talking} /> {talking ? "Release to Stop" : "Hold to Talk"}
          </button>

          {speakingKey && speakingKey !== selfKey && (
            <p style={{ textAlign: "center", fontSize: 12, color: "var(--text-secondary)" }}>
              {callParticipants.find((p) => keyOf(p) === speakingKey)?.name ?? "Someone"} is speaking…
            </p>
          )}
        </div>
      )}
    </div>
  );
}
