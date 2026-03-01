/**
 * POST /api/vibe/analyze
 * Analyzes 3-10 outfit inspiration images via Claude Vision.
 * Returns a structured VibeProfile JSON.
 */
const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const VIBE_ANALYSIS_PROMPT = `You are an expert fashion analyst and personal stylist. Analyze the provided outfit inspiration images and extract a comprehensive vibe profile.

Return ONLY valid JSON matching this exact schema (no markdown, no explanation):
{
  "aestheticLabel": "string (e.g. 'Dark Coquette', 'Soft Y2K', 'Coastal Grandmother')",
  "colorPalette": ["#hexcode", ...] (5-8 dominant colors extracted from the images),
  "keywords": ["keyword", ...] (8-12 adjectives/aesthetic terms),
  "formality": "casual" | "smart-casual" | "formal" | "mixed",
  "silhouettes": ["silhouette", ...] (4-6 dominant silhouette types seen),
  "themes": ["theme", ...] (4-8 recurring visual themes/motifs),
  "moodboardImages": [],
  "generatedAt": "${new Date().toISOString()}"
}`;

router.post("/analyze", async (req, res) => {
  try {
    const { images } = req.body;

    if (!Array.isArray(images) || images.length < 1) {
      return res.status(400).json({ error: "At least 1 image required" });
    }
    if (images.length > 10) {
      return res.status(400).json({ error: "Maximum 10 images" });
    }

    // Build content array with all images + prompt
    const content = [];

    for (const img of images) {
      if (img.base64) {
        content.push({
          type: "image",
          source: {
            type: "base64",
            media_type: "image/jpeg",
            data: img.base64.replace(/^data:image\/[a-z]+;base64,/, ""),
          },
        });
      } else if (img.uri && img.uri.startsWith("http")) {
        content.push({
          type: "image",
          source: { type: "url", url: img.uri },
        });
      }
    }

    content.push({ type: "text", text: VIBE_ANALYSIS_PROMPT });

    const response = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 1024,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content }],
    });

    // Extract text response
    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock) {
      return res.status(500).json({ error: "No text response from Claude" });
    }

    // Parse JSON — strip any markdown code fences if present
    let jsonStr = textBlock.text.trim();
    jsonStr = jsonStr.replace(/^```json\n?/i, "").replace(/\n?```$/i, "").trim();

    const vibeProfile = JSON.parse(jsonStr);
    return res.json(vibeProfile);
  } catch (err) {
    console.error("Vibe analysis error:", err);
    if (err instanceof SyntaxError) {
      return res.status(500).json({ error: "Failed to parse Claude response" });
    }
    return res.status(500).json({ error: "Vibe analysis failed" });
  }
});

module.exports = router;
