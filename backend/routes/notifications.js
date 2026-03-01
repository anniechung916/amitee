/**
 * Notification routes:
 * POST /api/notifications/register — save Expo push token from device
 * POST /api/notifications/test     — send test notification (dev only)
 * POST /api/notifications/send     — internal: send push to stored tokens
 */
const express = require("express");
const axios = require("axios");

const router = express.Router();

// In-memory token store (use DB in production — tokens should be per-user)
const pushTokens = new Set();

// ─── POST /register ───────────────────────────────────────────

router.post("/register", (req, res) => {
  const { token, platform } = req.body;
  if (!token) return res.status(400).json({ error: "token required" });

  pushTokens.add(token);
  console.log(`[Notifications] Registered token: ${token.slice(0, 30)}… (${platform}) — total: ${pushTokens.size}`);
  return res.json({ success: true, registered: pushTokens.size });
});

// ─── POST /test ───────────────────────────────────────────────

router.post("/test", async (req, res) => {
  if (process.env.NODE_ENV !== "development") {
    return res.status(403).json({ error: "Dev only" });
  }
  const { token } = req.body;
  const target = token ?? [...pushTokens][0];
  if (!target) return res.status(400).json({ error: "No token available" });

  try {
    await sendPushNotification([target], {
      title: "Amifée test 🎀",
      body: "Notifications are working! Your style alerts are live.",
      data: { type: "test" },
    });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ─── POST /send (internal) ────────────────────────────────────

router.post("/send", async (req, res) => {
  const { title, body, data = {}, tokens } = req.body;
  if (!title || !body) return res.status(400).json({ error: "title and body required" });

  const targets = tokens ?? [...pushTokens];
  if (targets.length === 0) return res.json({ sent: 0, message: "No tokens registered" });

  try {
    const results = await sendPushNotification(targets, { title, body, data });
    return res.json({ sent: targets.length, results });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ─── Expo Push API helper ─────────────────────────────────────

/**
 * Send Expo push notifications.
 * @param {string[]} tokens — Expo push tokens
 * @param {{ title, body, data, sound?, badge? }} payload
 */
async function sendPushNotification(tokens, payload) {
  const messages = tokens
    .filter((t) => t && t.startsWith("ExponentPushToken"))
    .map((to) => ({
      to,
      sound: payload.sound ?? "default",
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
      badge: payload.badge ?? 1,
      channelId: payload.channelId ?? "amifee-default",
    }));

  if (messages.length === 0) {
    console.log("[Notifications] No valid Expo tokens to send to");
    return [];
  }

  const response = await axios.post(
    "https://exp.host/--/api/v2/push/send",
    messages,
    {
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
    }
  );

  return response.data?.data ?? [];
}

module.exports = router;
module.exports.pushTokens = pushTokens;
module.exports.sendPushNotification = sendPushNotification;
