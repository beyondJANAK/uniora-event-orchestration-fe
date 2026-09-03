"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getStaffIdentity } from "@/lib/api";
import { useEventRoom } from "@/lib/use-event-room";
import { useToast } from "@/components/toast";
import ChatPanel from "@/components/chat-panel";
import VoicePanel from "@/components/voice-panel";
import Icon from "@/components/icon";
import type { ChatMessageRes } from "@/lib/types";

function StaffChatPageInner() {
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const eventId = Number(searchParams.get("eventId"));
  const eventTitle = searchParams.get("eventTitle") || "Event";
  // Reads localStorage, so it must start null and only be set client-side after mount -
  // reading it directly during render would make the server (no localStorage) and client's
  // first render disagree and fail hydration.
  const [identity, setIdentity] = useState<{ staffIdentityId: number; fullName: string; email: string } | null>(null);

  useEffect(() => {
    const id = getStaffIdentity();
    if (!id) { router.replace("/staff/login"); return; }
    if (!eventId) { router.replace("/staff/dashboard"); return; }
    setIdentity(id);
  }, [eventId, router]);

  const room = useEventRoom(eventId, "staff", identity?.staffIdentityId ?? 0);
  const { messages, connected, loadingHistory, sendMessage, loadOlder, markRead, editMessage, deleteMessage, toggleReaction, seenUpToId, incomingMessage, selfKey } = room;
  const lastNotifiedId = useRef<number | null>(null);

  useEffect(() => {
    markRead();
  }, [messages.length, markRead]);

  useEffect(() => {
    if (!incomingMessage || incomingMessage.id === lastNotifiedId.current) return;
    lastNotifiedId.current = incomingMessage.id;
    const preview = incomingMessage.content || (incomingMessage.attachmentName ? `Sent ${incomingMessage.attachmentName}` : "New message");
    toast(`${incomingMessage.senderName}: ${preview}`, "info", () => {
      document.getElementById("team-chat-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [incomingMessage, toast]);

  const isMine = useCallback(
    (m: ChatMessageRes) => m.senderType === "STAFF" && m.senderRefId === identity?.staffIdentityId,
    [identity],
  );

  if (!identity || !eventId) return null;

  return (
    <div className="page" style={{ maxWidth: 720, margin: "0 auto" }}>
      <button className="btn btn--outline btn--sm" style={{ marginBottom: 12 }} onClick={() => router.push("/staff/dashboard")}>
        <Icon name="chevron-left" size={14} /> Back to Dashboard
      </button>
      <h1 style={{ marginBottom: 4 }}>{eventTitle}</h1>
      <p style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 16 }}>Team chat with the organizer and other staff</p>

      <VoicePanel
        inCall={room.inCall}
        callParticipants={room.callParticipants}
        speakingKey={room.speakingKey}
        talking={room.talking}
        micError={room.micError}
        selfKey={room.selfKey}
        joinCall={room.joinCall}
        leaveCall={room.leaveCall}
        startTalking={room.startTalking}
        stopTalking={room.stopTalking}
      />
      <ChatPanel
        messages={messages}
        connected={connected}
        loading={loadingHistory}
        isMine={isMine}
        selfKey={selfKey}
        seenUpToId={seenUpToId}
        onSend={sendMessage}
        onLoadOlder={loadOlder}
        onEdit={editMessage}
        onDelete={deleteMessage}
        onReact={toggleReaction}
      />
    </div>
  );
}

export default function StaffChatPage() {
  return (
    <Suspense fallback={null}>
      <StaffChatPageInner />
    </Suspense>
  );
}
