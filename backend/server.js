/**
 * Amifée Backend — Express + Socket.IO server
 */
require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server: SocketServer } = require("socket.io");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const vibeRoutes = require("./routes/vibe");
const chatRoutes = require("./routes/chat");
const wardrobeRoutes = require("./routes/wardrobe");
const bodyModelRoutes = require("./routes/body-model");
const socialRoutes = require("./routes/social");
const shopRoutes = require("./routes/shop");
const weatherRoutes = require("./routes/weather");
const plannerRoutes = require("./routes/planner");
const notificationRoutes = require("./routes/notifications");

const app = express();
const server = http.createServer(app);

// ─── Socket.IO for streaming ────────────────────────────────
const io = new SocketServer(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(",") ?? ["http://localhost:8081"],
    methods: ["GET", "POST"],
  },
});

// Make io available to route handlers
app.set("io", io);

// ─── Middleware ─────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") ?? ["http://localhost:8081"],
    credentials: true,
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", limiter);

// Stricter limit for Claude endpoints
const claudeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 20,
});
app.use("/api/chat", claudeLimiter);
app.use("/api/vibe", claudeLimiter);

// ─── Routes ─────────────────────────────────────────────────
app.use("/api/vibe", vibeRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/wardrobe", wardrobeRoutes);
app.use("/api/body-model", bodyModelRoutes);
app.use("/api/social", socialRoutes);
app.use("/api/shop", shopRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/health", (req, res) => res.json({ status: "ok", ts: Date.now() }));

// ─── Socket.IO events ───────────────────────────────────────
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("chat:message", async (data) => {
    // Handled via HTTP streaming endpoint instead
    // WebSocket fallback available here if needed
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// ─── Error handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status ?? 500).json({
    error: process.env.NODE_ENV === "development" ? err.message : "Internal server error",
  });
});

// ─── Start ──────────────────────────────────────────────────
const { startWeeklyRefresh } = require("./services/weeklyRefresh");
const { startRestockMonitor, setPurchaseQueue } = require("./services/restockMonitor");

const PORT = process.env.PORT ?? 3001;
server.listen(PORT, () => {
  console.log(`Amifée backend running on port ${PORT}`);
  startWeeklyRefresh();

  // Wire purchase queue reference for restock monitor
  const shopRouter = require("./routes/shop");
  setPurchaseQueue(shopRouter.purchaseQueue ?? []);
  startRestockMonitor();
});

module.exports = { app, server, io };
