import { useEffect, useRef, useCallback } from "react";

interface WsMessage {
  type: string;
  sessionId: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export function useWebSocket(
  sessionId: string | null,
  onMessage: (msg: WsMessage) => void
) {
  const wsRef = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    if (!sessionId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const ws = new WebSocket(`${protocol}//${host}/ws/sop?sessionId=${sessionId}`);

    ws.onopen = () => {
      console.log("[WS] Connected to SOP session:", sessionId);
    };

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data);
        onMessage(msg);
      } catch {
        console.error("[WS] Invalid message:", event.data);
      }
    };

    ws.onerror = (err) => {
      console.error("[WS] Error:", err);
    };

    ws.onclose = () => {
      console.log("[WS] Disconnected, reconnecting in 5s...");
      setTimeout(connect, 5000);
    };

    wsRef.current = ws;
  }, [sessionId, onMessage]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback(
    (type: string, payload: Record<string, unknown>) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type, sessionId, payload })
        );
      }
    },
    [sessionId]
  );

  return { send };
}
