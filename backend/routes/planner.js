/**
 * Planner routes:
 * POST /api/planner/generate-outfit  — Claude generates outfit (SSE)
 * POST /api/planner/flat-lay         — fal.ai cartoon flat-lay for outfit
 * GET  /api/planner/plan/:date       — get saved plan for date
 * POST /api/planner/plan             — save plan
 * PATCH /api/planner/plan/:date/worn — mark outfit as worn
 */
const express = require("express");
const axios = require("axios");
const Anthropic = require("@anthropic-ai/sdk");
const snapshotService = require("../services/wardrobeSnapshotService");
const cloudinaryService = require("../services/cloudinaryService");

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// In-memory plan store for dev (replaced by DB in prod)
const devPlans = new Map();

// ─── Generate outfit (SSE) ────────────────────────────────────

router.post("/generate-outfit", async (req, res) => {
  const {
    occasion = "everyday",
    weather,
    vibeProfile,
    trendDNA,
    date,
  } = req.body;

  // Set up SSE
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  function send(event, data) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  try {
    send("progress", { stage: "thinking", message: "Colette is planning your look... 💭" });

    // Fetch wardrobe snapshot
    const snapshot = await snapshotService.getLastSnapshot();
    const wardrobeText = snapshot?.snapshot_text ?? "No wardrobe data yet. Suggest versatile basics.";

    const weatherDesc = weather
      ? `${weather.temp}°F, ${weather.description} (feels like ${weather.feelsLike}°F, ${weather.humidity}% humidity)`
      : "weather unknown";

    const vibeDesc = vibeProfile
      ? `Style: ${vibeProfile.primaryAesthetic ?? ""}, Colors: ${(vibeProfile.colorPalette ?? []).join(", ")}`
      : "";

    const trendDesc = trendDNA
      ? `Current trends they follow: ${(trendDNA.topTrends ?? []).join(", ")}`
      : "";

    const prompt = `You are Colette, a French-trained AI personal stylist.

WARDROBE SNAPSHOT:
${wardrobeText}

WEATHER TODAY: ${weatherDesc}
OCCASION: ${occasion}
${vibeDesc ? `USER VIBE: ${vibeDesc}` : ""}
${trendDesc ? `TREND DNA: ${trendDesc}` : ""}

Create a complete, cohesive outfit for today. Return ONLY valid JSON (no markdown):
{
  "outfitName": "poetic name for this look, e.g. 'Sunday Garden Party'",
  "outfitDescription": "2-3 evocative sentences describing the complete look and its mood",
  "items": [
    {
      "name": "item name from wardrobe or suggest if not owned",
      "category": "category",
      "description": "brief description of the specific item",
      "matchReason": "why this piece works in the outfit",
      "owned": true
    }
  ],
  "stylingTips": ["practical tip 1", "tip 2", "tip 3"],
  "colorStory": "brief description of the color harmony",
  "weatherNote": "how this outfit handles today's weather",
  "occasion": "what this look is perfect for"
}`;

    send("progress", { stage: "generating", message: "Selecting pieces from your wardrobe... ✨" });

    const stream = await anthropic.messages.stream({
      model: "claude-opus-4-6",
      max_tokens: 1024,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: prompt }],
    });

    let fullText = "";
    for await (const chunk of stream) {
      if (
        chunk.type === "content_block_delta" &&
        chunk.delta.type === "text_delta"
      ) {
        fullText += chunk.delta.text;
      }
    }

    // Parse JSON response
    const cleanJson = fullText
      .trim()
      .replace(/^```json\n?/i, "")
      .replace(/\n?```$/i, "")
      .trim();

    const outfit = JSON.parse(cleanJson);

    send("progress", { stage: "done", message: "Your look is ready! 🎀" });
    send("outfit", outfit);
    res.end();
  } catch (err) {
    console.error("Outfit generation error:", err.message);
    send("error", { message: "Colette is having a moment. Try again! 💝" });
    res.end();
  }
});

// ─── Generate flat-lay cartoon ───────────────────────────────

router.post("/flat-lay", async (req, res) => {
  const { outfitItems = [], outfitName = "outfit", colorStory = "" } = req.body;

  if (!process.env.FAL_AI_API_KEY) {
    return res.json({ flatLayUrl: null, skipped: true });
  }

  try {
    const itemsDesc = outfitItems
      .slice(0, 5)
      .map((item) => item.description ?? item.name)
      .join(", ");

    const prompt = `Animal Crossing flat-lay fashion illustration, ${itemsDesc}, ${colorStory}, overhead view of clothing laid flat on white background, cute kawaii style, cel-shaded, soft pastel colors, clean bold outlines, fashion editorial`;

    const { data } = await axios.post(
      "https://fal.run/fal-ai/fast-sdxl",
      {
        prompt,
        num_inference_steps: 28,
        num_images: 1,
        image_size: "square_hd",
        negative_prompt: "realistic, photo, blurry, dark, person, model, mannequin",
      },
      {
        headers: {
          Authorization: `Key ${process.env.FAL_AI_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 90000,
      }
    );

    let flatLayUrl = data?.images?.[0]?.url;
    if (!flatLayUrl) throw new Error("No image in fal.ai response");

    // Save to Cloudinary
    if (process.env.CLOUDINARY_API_KEY) {
      flatLayUrl = await cloudinaryService.uploadFromUrl(flatLayUrl, {
        folder: "amifee/flatlays",
      });
    }

    return res.json({ flatLayUrl });
  } catch (err) {
    console.error("Flat-lay error:", err.message);
    return res.status(500).json({ error: "Flat-lay generation failed" });
  }
});

// ─── Get plan for date ────────────────────────────────────────

router.get("/plan/:date", (req, res) => {
  const { date } = req.params;
  const plan = devPlans.get(date) ?? null;
  return res.json({ plan });
});

// ─── Save plan ────────────────────────────────────────────────

router.post("/plan", (req, res) => {
  const { plan } = req.body;
  if (!plan?.date) return res.status(400).json({ error: "plan.date required" });
  devPlans.set(plan.date, plan);
  return res.json({ success: true });
});

// ─── Mark worn ────────────────────────────────────────────────

router.patch("/plan/:date/worn", (req, res) => {
  const { date } = req.params;
  const plan = devPlans.get(date);
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  devPlans.set(date, { ...plan, worn: true });
  return res.json({ success: true });
});

module.exports = router;
