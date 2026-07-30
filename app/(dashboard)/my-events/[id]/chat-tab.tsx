"use client";

import { useCallback, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useEventRoom } from "@/lib/use-event-room";
import ChatPanel from "@/components/chat-panel";
import VoicePanel from "@/components/voice-panel";
import type { ChatMessageRes } from "@/lib/types";

export default function ChatTab({ eventId }: { eventId: number }) {
  const { user } = useAuth();
  const room = useEventRoom(eventId, "organizer", user?.userId ?? 0);
  const { messages, connected, loadingHistory, sendMessage, loadOlder, markRead } = room;

  useEffect(() => {
    markRead();
  }, [messages.length, markRead]);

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
        onSend={sendMessage}
        onLoadOlder={loadOlder}
      />
    </div>
  );
}
