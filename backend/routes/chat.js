/**
 * Chat routes:
 * POST /api/chat/stream   — Colette SSE streaming with full context injection
 * POST /api/chat/suggest  — Returns 4 personalized quick-prompt suggestions
 */
const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");
const { COLETTE_SYSTEM_PROMPT_BASE } = require("../config");

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── POST /stream ─────────────────────────────────────────────

router.post("/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const { messages = [], context = {} } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    res.write(
      `data: ${JSON.stringify({ type: "error", error: "No messages provided" })}\n\n`
    );
    return res.end();
  }

  // Stub response if no API key (dev mode)
  if (!process.env.ANTHROPIC_API_KEY) {
    const stubs = [
      "Hey! I'd love to help with that 🎀 — but my AI brain needs an ANTHROPIC_API_KEY to work properly!",
      "Ooh, great question! Add your ANTHROPIC_API_KEY to the backend .env and I'll be your real stylist bestie 💕",
      "I can *totally* see your vibe — once you add the ANTHROPIC_API_KEY I'll be fully powered up ✨",
    ];
    const stub = stubs[Math.floor(Math.random() * stubs.length)];
    for (const char of stub) {
      res.write(`data: ${JSON.stringify({ type: "text_delta", text: char })}\n\n`);
      await sleep(18);
    }
    res.write("data: [DONE]\n\n");
    return res.end();
  }

  const systemPrompt = buildSystemPrompt(context);
  const sanitized = sanitizeMessages(messages);

  try {
    const stream = anthropic.messages.stream({
      model: "claude-opus-4-6",
      max_tokens: 2048,
      thinking: { type: "adaptive" },
      system: systemPrompt,
      messages: sanitized,
    });

    stream.on("text", (text) => {
      res.write(`data: ${JSON.stringify({ type: "text_delta", text })}\n\n`);
    });

    stream.on("error", (err) => {
      console.error("Colette stream error:", err.message);
      res.write(
        `data: ${JSON.stringify({ type: "error", error: "Stream interrupted" })}\n\n`
      );
      res.end();
    });

    await stream.finalMessage();
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("Chat stream error:", err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: "Chat failed" });
    } else {
      res.write(
        `data: ${JSON.stringify({ type: "error", error: "Internal error" })}\n\n`
      );
      res.end();
    }
  }
});

// ─── POST /suggest ────────────────────────────────────────────

const DEFAULT_SUGGESTIONS = [
  "What should I wear today? 🌤️",
  "What's trending this week? ✨",
  "Find gaps in my wardrobe 🔍",
  "Style advice for tonight 💕",
];

router.post("/suggest", async (req, res) => {
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.json({ suggestions: DEFAULT_SUGGESTIONS });
  }

  const { context = {} } = req.body;
  const systemPrompt = buildSystemPrompt(context);

  try {
    const response = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 256,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content:
            "Generate exactly 4 personalized chat starter suggestions for me. Each should be max 7 words with 1 emoji, based on my wardrobe, weather, and vibe. Return ONLY a valid JSON array of 4 strings. No markdown, no explanation.",
        },
      ],
    });

    const raw = response.content[0]?.text ?? "[]";
    const clean = raw
      .replace(/```json?\n?/g, "")
      .replace(/```/g, "")
      .trim();

    let suggestions;
    try {
      suggestions = JSON.parse(clean);
      if (!Array.isArray(suggestions) || suggestions.length === 0)
        throw new Error();
    } catch {
      suggestions = DEFAULT_SUGGESTIONS;
    }

    return res.json({ suggestions: suggestions.slice(0, 4) });
  } catch (err) {
    console.error("Suggest error:", err.message);
    return res.json({ suggestions: DEFAULT_SUGGESTIONS });
  }
});

// ─── Helpers ──────────────────────────────────────────────────

function buildSystemPrompt(context) {
  let prompt = COLETTE_SYSTEM_PROMPT_BASE;

  if (context.vibeProfile) {
    prompt += `\n\n## User's Style Profile\n${
      typeof context.vibeProfile === "string"
        ? context.vibeProfile
        : JSON.stringify(context.vibeProfile, null, 2)
    }`;
  }

  if (context.wardrobeSnapshot) {
    prompt += `\n\n## Their Wardrobe (${context.wardrobeCount ?? "?"} items)\n${context.wardrobeSnapshot}`;
  } else if (context.wardrobeCount) {
    prompt += `\n\n## Wardrobe\nUser has ${context.wardrobeCount} items in their closet (no detailed snapshot yet).`;
  }

  if (context.outfitHistory) {
    prompt += `\n\n## Recent Outfit History\n${context.outfitHistory}`;
  }

  if (context.trendDNA) {
    prompt += `\n\n## Trend DNA (what they follow on social)\n${
      typeof context.trendDNA === "string"
        ? context.trendDNA
        : JSON.stringify(context.trendDNA, null, 2)
    }`;
  }

  if (context.weather) {
    const w = context.weather;
    prompt += `\n\n## Current Weather\n${w.emoji ?? ""} ${w.condition ?? ""}, ${w.temp ?? "?"}°F (feels like ${w.feelsLike ?? "?"}°F) in ${w.cityName ?? "their city"}`;
  }

  prompt +=
    "\n\nKeep responses concise and conversational — this is a chat UI. Use markdown **bold** for emphasis on key outfit items or tips. Max 3 short paragraphs per reply unless the user explicitly asks for more detail.";

  return prompt;
}

function sanitizeMessages(messages) {
  const valid = messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .filter((m) => typeof m.content === "string" && m.content.trim());

  if (valid.length === 0) return [{ role: "user", content: "Hello" }];

  // Ensure starts with user
  const start = valid[0].role === "user" ? 0 : 1;
  const trimmed = valid.slice(start);

  const result = [];
  for (let i = 0; i < trimmed.length; i++) {
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (trimmed[i].role === expected) {
      result.push({ role: trimmed[i].role, content: trimmed[i].content });
    }
  }

  return result.length > 0 ? result : [{ role: "user", content: "Hello" }];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = router;
