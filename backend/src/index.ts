import express from "express";
import cors from "cors";
import http from "http";
import { PrismaClient } from "@prisma/client";
import xensamRouter from "./modules/xensam/router";
import schedulingRouter from "./modules/scheduling/router";
import sopRouter from "./modules/sop/router";
import servicenowRouter from "./modules/servicenow/router";
import { setupWebSocket } from "./modules/sop/websocket";

const app = express();
const server = http.createServer(app);
const prisma = new PrismaClient();
const PORT = parseInt(process.env.PORT || "4000", 10);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));

app.use("/api/xensam", xensamRouter);
app.use("/api/scheduling", schedulingRouter);
app.use("/api/sop", sopRouter);
app.use("/api/servicenow", servicenowRouter);

app.get("/api/health", (_req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    modules: ["xensam", "scheduling", "sop", "servicenow"],
  });
});

setupWebSocket(server);

async function start(): Promise<void> {
  try {
    await prisma.$connect();
    server.listen(PORT, () => {
      console.log(`[ITAM] Backend running on http://localhost:${PORT}`);
      console.log(`[ITAM] WebSocket available at ws://localhost:${PORT}/ws/sop`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  server.close();
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  server.close();
});

start();

export default app;
