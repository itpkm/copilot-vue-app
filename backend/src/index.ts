import express from "express";
import cors from "cors";
import { createCopilotRuntimeHandler } from "./copilot-runtime.js";
import * as dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Middleware configuration
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-user-id",
      "x-session-id",
    ],
  })
);

app.use(express.json({ limit: "10mb" }));

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Health check
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "AG-UI Runtime (Vue.js Backend)",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AG-UI endpoint (OpenAI-compatible proxy)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const copilotHandler = createCopilotRuntimeHandler();
app.post("/api/copilotkit", copilotHandler);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Start server
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.listen(PORT, () => {
  console.log(`
┌─────────────────────────────────────────┐
│    AG-UI Runtime Server Started         │
│    URL: http://localhost:${PORT}           │
│    Endpoint: POST /api/copilotkit       │
│    Health:   GET  /health               │
└─────────────────────────────────────────┘
  `);
});