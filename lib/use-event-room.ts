"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { chatApi, chatWsUrl } from "./api";
import type { ChatMessageRes, CallParticipantRes, ChatReactionRes } from "./types";

type ChatRole = "organizer" | "staff";

interface WsEnvelope {
  type: "CHAT_MESSAGE" | "SYSTEM" | "ERROR" | "CALL_JOIN" | "CALL_LEAVE" | "CALL_SIGNAL" | "PTT_START" | "PTT_END" | "PRESENCE"
    | "MESSAGE_EDIT" | "MESSAGE_EDITED" | "MESSAGE_DELETE" | "MESSAGE_DELETED" | "REACTION_TOGGLE" | "REACTION_UPDATED" | "SEEN_UPDATE";
  payload: unknown;
}

interface MessageAttachment {
  id: number;
  name: string;
  type: string;
  size: number;
}

interface SendMessageOpts {
  replyToId?: number;
  attachment?: MessageAttachment;
}

interface CallSignalPayload {
  fromType: "ORGANIZER" | "STAFF";
  fromRefId: number;
  fromName: string;
  kind: "OFFER" | "ANSWER" | "ICE";
  data: unknown;
}

function participantKey(p: { type: string; refId: number | null }) {
  return `${p.type}:${p.refId}`;
}

// STUN alone gets most connections through; TURN (see NEXT_PUBLIC_TURN_URL) is what makes it
// reliable off a single LAN - restrictive NATs (campus wifi, mobile carriers) need it. A couple
// of Google STUN hosts are listed for redundancy, not five+ - browsers (Firefox especially) warn
// that too many ICE servers slows down candidate discovery instead of helping it.
function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];
  const turnUrl = process.env.NEXT_PUBLIC_TURN_URL;
  if (turnUrl) {
    // RTCPeerConnection throws synchronously (killing every future call to this function, so
    // no peer connection can ever be created) if the url has no scheme - easy to get wrong when
    // pasting a bare "host:port" value into an env var. Default to turn: if one's missing.
    const normalizedUrl = /^turns?:/.test(turnUrl) ? turnUrl : `turn:${turnUrl}`;
    servers.push({
      urls: normalizedUrl,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
    });
  }
  return servers;
}

// Shared connection logic for both the organizer (my-events/[id]/chat-tab.tsx) and staff
// (app/staff/chat/page.tsx) event-room UI - text chat AND the voice channel (mesh WebRTC,
// push-to-talk) share this one WebSocket connection (see WsEnvelope on the backend). Only the
// auth realm (which API/ticket pair to use) differs between organizer and staff.
export function useEventRoom(eventId: number, role: ChatRole, selfRefId: number) {
  const selfKey = `${role === "organizer" ? "ORGANIZER" : "STAFF"}:${selfRefId}`;
  // `connect` below is memoized on [eventId, role] only, so its ws.onmessage closure can be
  // bound to a stale `selfKey` computed on an early render (e.g. before staff identity/organizer
  // user finishes async hydration, when selfRefId is still a 0 placeholder) - it isn't
  // recreated just because selfKey changes on a later render. Reading selfKeyRef.current inside
  // the closure instead keeps every check correct without forcing a WS reconnect on every
  // identity update.
  const selfKeyRef = useRef(selfKey);
  useEffect(() => { selfKeyRef.current = selfKey; }, [selfKey]);

  // Chat state
  const [messages, setMessages] = useState<ChatMessageRes[]>([]);
  const [connected, setConnected] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [seenUpToId, setSeenUpToId] = useState(0);
  // Bumped to a new message object on every inbound message from someone else - consumers
  // (chat-tab.tsx / staff chat page) watch this to pop a "new message" toast without the hook
  // itself depending on toast/router.
  const [incomingMessage, setIncomingMessage] = useState<ChatMessageRes | null>(null);

  // Voice state
  const [inCall, setInCall] = useState(false);
  const [callParticipants, setCallParticipants] = useState<CallParticipantRes[]>([]);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [talking, setTalking] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempt = useRef(0);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const oldestIdRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const connectRef = useRef<() => void>(() => {});

  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const talkingRef = useRef(false);
  // Mirrors `inCall` state without the staleness a closure captured at connect()-creation time
  // would have - used by ws.onopen (see connect()) to silently rejoin the voice channel after
  // any reconnect (network blip, gateway hiccup, etc.), not just on the user's first join.
  const inCallRef = useRef(false);

  function scheduleReconnect() {
    const delay = Math.min(1000 * 2 ** reconnectAttempt.current, 15000);
    reconnectAttempt.current += 1;
    reconnectTimer.current = setTimeout(() => connectRef.current(), delay);
  }

  const loadInitialHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = role === "organizer" ? await chatApi.getHistory(eventId) : await chatApi.getStaffHistory(eventId);
      setMessages(res.data);
      oldestIdRef.current = res.data.length > 0 ? res.data[0].id : null;
    } finally {
      setLoadingHistory(false);
    }
    (role === "organizer" ? chatApi.getSeen(eventId) : chatApi.getStaffSeen(eventId))
      .then((res) => setSeenUpToId(res.data.seenUpToId))
      .catch(() => {});
  }, [eventId, role]);

  const loadOlder = useCallback(async () => {
    if (oldestIdRef.current == null) return 0;
    const req = { beforeMessageId: oldestIdRef.current };
    const res = role === "organizer" ? await chatApi.getHistory(eventId, req) : await chatApi.getStaffHistory(eventId, req);
    if (res.data.length > 0) {
      oldestIdRef.current = res.data[0].id;
      setMessages((prev) => [...res.data, ...prev]);
    }
    return res.data.length;
  }, [eventId, role]);

  const markRead = useCallback(() => {
    (role === "organizer" ? chatApi.markRead(eventId) : chatApi.markStaffRead(eventId)).catch(() => {
      // best-effort - unread badge just stays stale until the next successful call
    });
  }, [eventId, role]);

  // ── Voice: mesh WebRTC peer management ──

  function send(envelope: WsEnvelope) {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(envelope));
  }

  function sendSignal(target: { type: string; refId: number | null }, kind: CallSignalPayload["kind"], data: unknown) {
    send({ type: "CALL_SIGNAL", payload: { targetType: target.type, targetRefId: target.refId, kind, data } });
  }

  function attachRemoteAudio(key: string, stream: MediaStream) {
    let audio = audioElsRef.current.get(key);
    if (!audio) {
      audio = document.createElement("audio");
      audio.autoplay = true;
      audioElsRef.current.set(key, audio);
    }
    audio.srcObject = stream;
  }

  function createPeerConnection(otherKey: string, other: { type: string; refId: number | null }): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    localStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current!));
    pc.onicecandidate = (e) => {
      if (e.candidate) sendSignal(other, "ICE", e.candidate.toJSON());
    };
    pc.ontrack = (e) => attachRemoteAudio(otherKey, e.streams[0]);
    peerConnectionsRef.current.set(otherKey, pc);
    return pc;
  }

  // Deterministic initiator pick (lexicographically smaller key offers) - avoids both sides
  // creating an offer at once (glare) in a mesh with no central negotiator.
  async function reconcilePeers(participants: CallParticipantRes[]) {
    const currentKeys = new Set(participants.map(participantKey));
    for (const [key, pc] of peerConnectionsRef.current.entries()) {
      if (!currentKeys.has(key)) {
        pc.close();
        peerConnectionsRef.current.delete(key);
        audioElsRef.current.get(key)?.remove();
        audioElsRef.current.delete(key);
      }
    }
    for (const p of participants) {
      const key = participantKey(p);
      if (key === selfKeyRef.current || peerConnectionsRef.current.has(key)) continue;
      const pc = createPeerConnection(key, p);
      if (selfKeyRef.current < key) {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendSignal(p, "OFFER", { sdp: offer.sdp, sdpType: offer.type });
      }
    }
  }

  async function handleSignal(payload: CallSignalPayload) {
    const fromKey = `${payload.fromType}:${payload.fromRefId}`;
    let pc = peerConnectionsRef.current.get(fromKey);
    const sdpData = payload.data as { sdp?: string; sdpType?: RTCSdpType };

    if (payload.kind === "OFFER") {
      if (!pc) pc = createPeerConnection(fromKey, { type: payload.fromType, refId: payload.fromRefId });
      await pc.setRemoteDescription({ type: "offer", sdp: sdpData.sdp });
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal({ type: payload.fromType, refId: payload.fromRefId }, "ANSWER", { sdp: answer.sdp, sdpType: answer.type });
    } else if (payload.kind === "ANSWER" && pc) {
      await pc.setRemoteDescription({ type: "answer", sdp: sdpData.sdp });
    } else if (payload.kind === "ICE" && pc) {
      try { await pc.addIceCandidate(payload.data as RTCIceCandidateInit); } catch { /* candidate can arrive after close - ignore */ }
    }
  }

  function teardownCall() {
    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    audioElsRef.current.forEach((el) => el.remove());
    audioElsRef.current.clear();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    talkingRef.current = false;
    inCallRef.current = false;
    setInCall(false);
    setTalking(false);
    setCallParticipants([]);
    setSpeakingKey(null);
  }

  const joinCall = useCallback(async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getAudioTracks().forEach((t) => { t.enabled = false; }); // muted until PTT
      localStreamRef.current = stream;
      inCallRef.current = true;
      setInCall(true);
      send({ type: "CALL_JOIN", payload: {} });
    } catch {
      setMicError("Microphone access is required to join voice");
    }
  }, []);

  const leaveCall = useCallback(() => {
    send({ type: "CALL_LEAVE", payload: {} });
    teardownCall();
  }, []);

  const startTalking = useCallback(() => {
    if (!inCall || talkingRef.current) return;
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = true; });
    talkingRef.current = true;
    setTalking(true);
    send({ type: "PTT_START", payload: {} });
  }, [inCall]);

  const stopTalking = useCallback(() => {
    if (!talkingRef.current) return;
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
    talkingRef.current = false;
    setTalking(false);
    send({ type: "PTT_END", payload: {} });
  }, []);

  // ── Connection lifecycle ──

  const connect = useCallback(async () => {
    try {
      const ticketRes = role === "organizer" ? await chatApi.getOrganizerTicket(eventId) : await chatApi.getStaffTicket(eventId);
      if (unmountedRef.current) return;

      const ws = new WebSocket(chatWsUrl(eventId, ticketRes.data));
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        reconnectAttempt.current = 0;

        // Belt-and-suspenders keepalive: SYSTEM frames are no-ops server-side (see
        // ChatWebSocketHandler's switch default), sent purely so some intermediate proxy
        // between the browser and the gateway doesn't treat a quiet connection as idle.
        if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
        heartbeatTimer.current = setInterval(() => send({ type: "SYSTEM", payload: null }), 20000);

        // If we were in the voice channel before this (re)connect, rejoin automatically -
        // our previous session (and its call membership) was dropped server-side the moment
        // the old connection closed, and stale peer connections from before the drop are no
        // longer reachable, so start the mesh fresh once PRESENCE comes back.
        if (inCallRef.current) {
          peerConnectionsRef.current.forEach((pc) => pc.close());
          peerConnectionsRef.current.clear();
          audioElsRef.current.forEach((el) => el.remove());
          audioElsRef.current.clear();
          send({ type: "CALL_JOIN", payload: {} });
        }
      };
      ws.onmessage = (evt) => {
        try {
          const envelope: WsEnvelope = JSON.parse(evt.data);
          switch (envelope.type) {
            case "CHAT_MESSAGE": {
              const incoming = envelope.payload as ChatMessageRes;
              // Dedupe by id - a dev-mode double-mount (or a reconnect racing the initial
              // history load) can otherwise deliver the same broadcast twice and render it twice.
              setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
              const fromKey = `${incoming.senderType}:${incoming.senderRefId}`;
              if (incoming.senderType !== "SYSTEM" && fromKey !== selfKeyRef.current) {
                setIncomingMessage(incoming);
              }
              break;
            }
            case "MESSAGE_EDITED": {
              const edited = envelope.payload as ChatMessageRes;
              setMessages((prev) => prev.map((m) => (m.id === edited.id ? edited : m)));
              break;
            }
            case "MESSAGE_DELETED": {
              const { id } = envelope.payload as { id: number };
              setMessages((prev) => prev.map((m) => (m.id === id
                ? { ...m, deleted: true, content: "", attachmentId: null, attachmentName: null, attachmentType: null, attachmentSize: null }
                : m)));
              break;
            }
            case "REACTION_UPDATED": {
              const { messageId, reactions } = envelope.payload as { messageId: number; reactions: ChatReactionRes[] };
              setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
              break;
            }
            case "SEEN_UPDATE": {
              const { seenUpToId: upTo } = envelope.payload as { seenUpToId: number };
              setSeenUpToId(upTo);
              break;
            }
            case "PRESENCE": {
              const list = envelope.payload as CallParticipantRes[];
              setCallParticipants(list);
              reconcilePeers(list);
              break;
            }
            case "PTT_START":
              setSpeakingKey(participantKey(envelope.payload as CallParticipantRes));
              break;
            case "PTT_END": {
              const key = participantKey(envelope.payload as CallParticipantRes);
              if (key === selfKeyRef.current && talkingRef.current) {
                // Server-side release (e.g. after a disconnect/reconnect blip) - reflect it locally.
                localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
                talkingRef.current = false;
                setTalking(false);
              }
              setSpeakingKey((prev) => (prev === key ? null : prev));
              break;
            }
            case "CALL_SIGNAL":
              handleSignal(envelope.payload as CallSignalPayload);
              break;
            case "ERROR":
              if (talkingRef.current) {
                localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
                talkingRef.current = false;
                setTalking(false);
                setMicError(String(envelope.payload));
              }
              break;
            default:
              break;
          }
        } catch {
          // ignore malformed frame
        }
      };
      ws.onclose = () => {
        setConnected(false);
        if (heartbeatTimer.current) { clearInterval(heartbeatTimer.current); heartbeatTimer.current = null; }
        if (!unmountedRef.current) scheduleReconnect();
      };
      ws.onerror = () => ws.close();
    } catch {
      if (!unmountedRef.current) scheduleReconnect();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, role]);

  useEffect(() => {
    connectRef.current = connect;
  });

  useEffect(() => {
    unmountedRef.current = false;
    loadInitialHistory();
    connect();
    return () => {
      unmountedRef.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
      teardownCall();
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, role]);

  const sendMessage = useCallback((content: string, opts?: SendMessageOpts) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    const payload: Record<string, unknown> = { content };
    if (opts?.replyToId != null) payload.replyToId = opts.replyToId;
    if (opts?.attachment) {
      payload.attachmentId = opts.attachment.id;
      payload.attachmentName = opts.attachment.name;
      payload.attachmentType = opts.attachment.type;
      payload.attachmentSize = opts.attachment.size;
    }
    ws.send(JSON.stringify({ type: "CHAT_MESSAGE", payload }));
    return true;
  }, []);

  const editMessage = useCallback((messageId: number, content: string) => {
    send({ type: "MESSAGE_EDIT", payload: { messageId, content } });
  }, []);

  const deleteMessage = useCallback((messageId: number) => {
    send({ type: "MESSAGE_DELETE", payload: { messageId } });
  }, []);

  const toggleReaction = useCallback((messageId: number, emoji: string) => {
    send({ type: "REACTION_TOGGLE", payload: { messageId, emoji } });
  }, []);

  return {
    messages, connected, loadingHistory, sendMessage, loadOlder, markRead,
    editMessage, deleteMessage, toggleReaction, seenUpToId, incomingMessage,
    inCall, callParticipants, speakingKey, talking, micError, selfKey,
    joinCall, leaveCall, startTalking, stopTalking,
  };
}
