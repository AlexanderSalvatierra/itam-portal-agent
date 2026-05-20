import { Server as HttpServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { PrismaClient } from "@prisma/client";
import { WebSocketMessage } from "../../types";

const prisma = new PrismaClient();

const sessions = new Map<string, Set<WebSocket>>();

export function setupWebSocket(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server, path: "/ws/sop" });

  wss.on("connection", (ws: WebSocket, req) => {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const sessionId = url.searchParams.get("sessionId");

    if (!sessionId) {
      ws.close(4000, "sessionId query param required");
      return;
    }

    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, new Set());
    }
    sessions.get(sessionId)!.add(ws);

    ws.send(
      JSON.stringify({
        type: "LOG_UPDATE",
        sessionId,
        payload: { message: "WebSocket connected to SOP session" },
        timestamp: new Date().toISOString(),
      } as WebSocketMessage)
    );

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString()) as {
          type: string;
          sessionId: string;
          payload: Record<string, unknown>;
        };

        broadcastToSession(
          msg.sessionId,
          {
            type: msg.type as WebSocketMessage["type"],
            sessionId: msg.sessionId,
            payload: msg.payload,
            timestamp: new Date().toISOString(),
          },
          ws
        );
      } catch {
        ws.send(JSON.stringify({ error: "Invalid message format" }));
      }
    });

    ws.on("close", () => {
      const clients = sessions.get(sessionId);
      if (clients) {
        clients.delete(ws);
        if (clients.size === 0) {
          sessions.delete(sessionId);
        }
      }
    });
  });

  startCloneSimulation();

  return wss;
}

function broadcastToSession(
  sessionId: string,
  message: WebSocketMessage,
  sender?: WebSocket
): void {
  const clients = sessions.get(sessionId);
  if (!clients) return;

  const data = JSON.stringify(message);
  clients.forEach((client) => {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

async function startCloneSimulation(): Promise<void> {
  setInterval(async () => {
    const activeSessions = await prisma.sopSession.findMany({
      where: { cloneStatus: "CLONING" },
    });

    for (const session of activeSessions) {
      const newProgress = Math.min(session.cloneProgress + 5, 100);
      const newStatus = newProgress >= 100 ? "VERIFYING" : "CLONING";

      await prisma.sopSession.update({
        where: { id: session.id },
        data: { cloneProgress: newProgress, cloneStatus: newStatus },
      });

      broadcastToSession(session.id, {
        type: "CLONE_PROGRESS",
        sessionId: session.id,
        payload: {
          progress: newProgress,
          status: newStatus,
          bytesCloned: newProgress * 2.56 * 1024 * 1024 * 1024,
          totalBytes: 256 * 1024 * 1024 * 1024,
        },
        timestamp: new Date().toISOString(),
      });

      if (newProgress >= 100) {
        setTimeout(async () => {
          await prisma.sopSession.update({
            where: { id: session.id },
            data: { cloneStatus: "COMPLETE" },
          });

          broadcastToSession(session.id, {
            type: "CLONE_PROGRESS",
            sessionId: session.id,
            payload: { progress: 100, status: "COMPLETE" },
            timestamp: new Date().toISOString(),
          });
        }, 5000);
      }
    }
  }, 3000);
}
