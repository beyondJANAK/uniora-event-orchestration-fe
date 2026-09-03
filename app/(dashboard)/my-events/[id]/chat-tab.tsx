"use client";

import { useCallback, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { useEventRoom } from "@/lib/use-event-room";
import { useToast } from "@/components/toast";
import ChatPanel from "@/components/chat-panel";
import VoicePanel from "@/components/voice-panel";
import type { ChatMessageRes } from "@/lib/types";

export default function ChatTab({ eventId }: { eventId: number }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const room = useEventRoom(eventId, "organizer", user?.userId ?? 0);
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
    (m: ChatMessageRes) => m.senderType === "ORGANIZER" && m.senderRefId === user?.userId,
    [user],
  );

  return (
    <div>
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
