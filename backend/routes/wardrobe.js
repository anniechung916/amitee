/**
 * Wardrobe routes:
 * POST /api/wardrobe/upload     — full pipeline: upload → tag → cartoonize → save
 * GET  /api/wardrobe/items      — list items (with optional filter)
 * GET  /api/wardrobe/items/:id  — single item
 * PATCH /api/wardrobe/items/:id — update tags / metadata
 * DELETE /api/wardrobe/items/:id
 * POST /api/wardrobe/tag        — tag only (no save)
 * POST /api/wardrobe/try-on     — try-on render for an item
 * GET  /api/wardrobe/snapshot   — current wardrobe snapshot text
 */
const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");

const wardrobeService = require("../services/wardrobeService");
const snapshotService = require("../services/wardrobeSnapshotService");
const cloudinaryService = require("../services/cloudinaryService");
const tryOnService = require("../services/tryOnService");

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Tagging prompt ──────────────────────────────────────────

const TAGGING_PROMPT = `You are a fashion expert. Analyze this clothing item photo and return ONLY valid JSON (no markdown, no explanation):
{
  "category": "tops|bottoms|dresses|outerwear|shoes|accessories|bags|activewear|swimwear|sleepwear|underwear|jewelry",
  "colors": ["main color", "secondary color if present"],
  "pattern": "solid|stripes|floral|plaid|animal-print|geometric|abstract|graphic|textured|other",
  "fabric": "estimated fabric (e.g. cotton, silk, denim, knit, leather, synthetic)",
  "season": ["spring","summer","fall","winter"] (only seasons this actually works for),
  "formality": "casual|smart-casual|formal",
  "styleTags": ["tag1","tag2",...] (8-12 specific style descriptors, e.g. "oversized", "ribbed", "v-neck", "flowy", "structured"),
  "brand": "brand name if visible in image, otherwise null",
  "description": "one sentence description, e.g. 'A flowy sage-green midi dress with flutter sleeves and a V-neckline'",
  "name": "short item name, e.g. 'Sage Flutter Midi Dress'"
}`;

// ─── Full upload pipeline ────────────────────────────────────

router.post("/upload", async (req, res) => {
  const { imageBase64, purchasePrice, storeOfOrigin, notes } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: "imageBase64 required" });
  }

  // Use SSE to stream progress back to app
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  function send(event, data) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  try {
    // Step 1: Upload original to Cloudinary
    send("progress", { stage: "uploading", message: "Saving your photo... 📸" });
    let originalUrl;
    if (
      process.env.CLOUDINARY_API_KEY &&
      process.env.NODE_ENV !== "development"
    ) {
      originalUrl = await cloudinaryService.uploadBase64(imageBase64, {
        folder: "amifee/originals",
      });
    } else {
      // Dev: use a data URI stub
      originalUrl = `data:image/jpeg;base64,${imageBase64.substring(0, 20)}...`;
    }
    send("progress", { stage: "uploaded", message: "Photo saved ✓" });

    // Step 2: Claude Vision tagging
    send("progress", { stage: "tagging", message: "Colette is studying your item... 🔍" });
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");
    const tagResponse = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: "image/jpeg", data: cleanBase64 },
            },
            { type: "text", text: TAGGING_PROMPT },
          ],
        },
      ],
    });

    const tagText = tagResponse.content.find((b) => b.type === "text")?.text ?? "{}";
    const cleanJson = tagText
      .trim()
      .replace(/^```json\n?/i, "")
      .replace(/\n?```$/i, "")
      .trim();
    const tags = JSON.parse(cleanJson);
    send("progress", { stage: "tagged", message: "Item analyzed ✓", tags });

    // Step 3: fal.ai cartoonization
    send("progress", { stage: "cartoonizing", message: "Creating cartoon version... 🎨" });
    let cartoonUrl = null;
    if (process.env.FAL_AI_API_KEY) {
      try {
        cartoonUrl = await cartoonizeImage(originalUrl, imageBase64, tags);
        send("progress", { stage: "cartoonized", message: "Cartoon ready ✓", cartoonUrl });
      } catch (err) {
        console.warn("Cartoonization failed (non-fatal):", err.message);
        send("progress", { stage: "cartoonize_failed", message: "Cartoon skipped ⚠️" });
      }
    } else {
      send("progress", { stage: "cartoonized", message: "Cartoon skipped (no fal.ai key)" });
    }

    // Step 4: Save to DB
    send("progress", { stage: "saving", message: "Adding to your closet... ✨" });

    let item;
    if (process.env.DATABASE_URL) {
      item = await wardrobeService.createItem({
        originalPhotoUrl: originalUrl,
        cartoonPhotoUrl: cartoonUrl,
        ...tags,
        purchasePrice: purchasePrice ?? null,
        storeOfOrigin: storeOfOrigin ?? null,
        notes: notes ?? null,
      });

      // Background: update wardrobe snapshot if needed
      snapshotService.maybeRegenerateSnapshot().catch(() => {});
    } else {
      // Dev fallback: return a stub item
      item = {
        id: uuidv4(),
        originalPhotoUrl: originalUrl,
        cartoonPhotoUrl: cartoonUrl,
        ...tags,
        purchasePrice: purchasePrice ?? null,
        storeOfOrigin: storeOfOrigin ?? null,
        notes: notes ?? null,
        timesWorn: 0,
        outfitHistory: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    send("done", { item });
    res.end();
  } catch (err) {
    console.error("Upload pipeline error:", err);
    send("error", { message: err.message ?? "Upload failed" });
    res.end();
  }
});

// ─── List items ──────────────────────────────────────────────

router.get("/items", async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.json({ items: [], total: 0 });
    }
    const items = await wardrobeService.getAllItems();
    return res.json({ items, total: items.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch items" });
  }
});

// ─── Single item ─────────────────────────────────────────────

router.get("/items/:id", async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) return res.status(404).json({ error: "Not found" });
    const item = await wardrobeService.getItemById(req.params.id);
    if (!item) return res.status(404).json({ error: "Not found" });
    return res.json(item);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch item" });
  }
});

// ─── Update item ─────────────────────────────────────────────

router.patch("/items/:id", async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) return res.json({ success: true });
    const updated = await wardrobeService.updateItem(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Update failed" });
  }
});

// ─── Delete item ─────────────────────────────────────────────

router.delete("/items/:id", async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) return res.json({ success: true });
    await wardrobeService.deleteItem(req.params.id);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Delete failed" });
  }
});

// ─── Tag only (no save) ──────────────────────────────────────

router.post("/tag", async (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) return res.status(400).json({ error: "imageBase64 required" });

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");
    const response = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: "image/jpeg", data: cleanBase64 },
            },
            { type: "text", text: TAGGING_PROMPT },
          ],
        },
      ],
    });

    const text = response.content.find((b) => b.type === "text")?.text ?? "{}";
    const clean = text.trim().replace(/^```json\n?/i, "").replace(/\n?```$/i, "").trim();
    return res.json(JSON.parse(clean));
  } catch (err) {
    return res.status(500).json({ error: "Tagging failed" });
  }
});

// ─── Try-on ──────────────────────────────────────────────────

router.post("/try-on", async (req, res) => {
  try {
    const { modelId, itemId, garmentImageUrl } = req.body;
    if (!modelId || !garmentImageUrl) {
      return res.status(400).json({ error: "modelId and garmentImageUrl required" });
    }

    if (!process.env.NANO_BANANA_API_KEY) {
      return res.json({ renderUrl: null, status: "dev-skipped" });
    }

    const renderUrl = await tryOnService.tryOnItem({ modelId, garmentImageUrl });

    // Save render URL back to item if itemId provided
    if (itemId && process.env.DATABASE_URL) {
      await wardrobeService.updateItem(itemId, { tryOnRenderUrl: renderUrl });
    }

    return res.json({ renderUrl });
  } catch (err) {
    console.error("Try-on error:", err.message);
    return res.status(500).json({ error: "Try-on failed" });
  }
});

// ─── Wardrobe snapshot ───────────────────────────────────────

router.get("/snapshot", async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.json({ snapshot: "", itemCount: 0 });
    }
    const latest = await snapshotService.getLastSnapshot();
    return res.json({
      snapshot: latest?.snapshot_text ?? "",
      itemCount: latest?.item_count ?? 0,
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch snapshot" });
  }
});

// ─── Helpers ─────────────────────────────────────────────────

async function cartoonizeImage(originalUrl, base64Data, tags) {
  // Build a category-specific prompt for better results
  const styleHints = getCartoonStyleHints(tags.category, tags.styleTags);

  const response = await axios.post(
    "https://fal.run/fal-ai/fast-sdxl",
    {
      prompt: `Animal Crossing item card illustration, ${styleHints}, cel-shaded style, soft pastel colors, round edges, pure white background, kawaii fashion art, clean bold outlines, flat fills, simple adorable icon`,
      image_url: originalUrl,
      strength: 0.62,
      num_inference_steps: 30,
      num_images: 1,
      image_size: "square_hd",
      negative_prompt:
        "realistic, photo, blurry, dark, grungy, noisy, complex background",
    },
    {
      headers: {
        Authorization: `Key ${process.env.FAL_AI_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 90000,
    }
  );

  const resultUrl = response.data?.images?.[0]?.url;
  if (!resultUrl) throw new Error("No image in fal.ai response");

  // Save to Cloudinary
  if (process.env.CLOUDINARY_API_KEY) {
    return await cloudinaryService.uploadFromUrl(resultUrl, {
      folder: "amifee/cartoons",
    });
  }
  return resultUrl;
}

function getCartoonStyleHints(category, styleTags = []) {
  const categoryHints = {
    tops: "cute blouse or top garment",
    bottoms: "cute skirt or pants garment",
    dresses: "cute dress garment with ruffles",
    shoes: "cute shoes with bow details",
    accessories: "cute accessory item",
    bags: "cute handbag with ribbon",
    outerwear: "cute coat or jacket",
    jewelry: "cute jewelry piece with sparkles",
  };
  const hint = categoryHints[category] ?? "cute clothing item";
  const tagHints = styleTags.slice(0, 3).join(", ");
  return `${hint}${tagHints ? `, ${tagHints}` : ""}`;
}

module.exports = router;
