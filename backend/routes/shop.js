/**
 * Shop routes:
 * GET  /api/shop/recommendations  — Claude-curated weekly picks
 * POST /api/shop/gaps             — Claude wardrobe gap analysis
 * GET  /api/shop/queue            — return purchase queue
 * POST /api/shop/queue            — add item to queue
 * DELETE /api/shop/queue/:id      — remove from queue
 * PATCH /api/shop/queue/:id       — update queue entry status
 */
const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// In-memory queue (use DB in production)
const purchaseQueue = [];

// ─── Dev stubs ────────────────────────────────────────────────

const REC_STUB = [
  {
    id: "rec-1",
    name: "Satin Slip Midi Skirt",
    brand: "ASOS Design",
    category: "bottoms",
    price: 3800,
    priceFormatted: "$38.00",
    url: "https://asos.com",
    reason: "Satin slip silhouettes are dominating your feed — this midi length pairs beautifully with your existing blazer collection.",
    matchScore: 94,
    trendAlignment: ["coquette", "quiet luxury"],
    retailer: "ASOS",
    inStock: true,
  },
  {
    id: "rec-2",
    name: "Chunky Ballet Flats",
    brand: "Mango",
    category: "shoes",
    price: 5999,
    priceFormatted: "$59.99",
    url: "https://mango.com",
    reason: "Ballet flats are everywhere right now. The chunky sole makes them more wearable for all-day wear.",
    matchScore: 91,
    trendAlignment: ["ballet-core", "coquette"],
    retailer: "Mango",
    inStock: true,
  },
  {
    id: "rec-3",
    name: "Cashmere-Blend Cardigan",
    brand: "& Other Stories",
    category: "tops",
    price: 12900,
    priceFormatted: "$129.00",
    url: "https://stories.com",
    reason: "The oversized cardigan trend is peaking on your Pinterest. Camel colourway fits your tonal palette perfectly.",
    matchScore: 88,
    trendAlignment: ["quiet luxury", "coastal grandmother"],
    retailer: "& Other Stories",
    inStock: true,
  },
  {
    id: "rec-4",
    name: "Pearl Cluster Drop Earrings",
    brand: "Cos",
    category: "jewelry",
    price: 2900,
    priceFormatted: "$29.00",
    url: "https://cosstores.com",
    reason: "Pearl accessories are the finishing touch your outfits need. These cluster drops elevate any look instantly.",
    matchScore: 85,
    trendAlignment: ["coquette", "indie sleaze revival"],
    retailer: "COS",
    inStock: true,
  },
  {
    id: "rec-5",
    name: "Organza Ruffle Blouse",
    brand: "Zara",
    category: "tops",
    price: 4595,
    priceFormatted: "$45.95",
    url: "https://zara.com",
    reason: "Sheer layering is your number one trend this week. Layer this over a simple bralet for the look.",
    matchScore: 82,
    trendAlignment: ["coquette", "sheer layering"],
    retailer: "Zara",
    inStock: true,
  },
  {
    id: "rec-6",
    name: "Structured Crescent Bag",
    brand: "Charles & Keith",
    category: "bags",
    price: 5500,
    priceFormatted: "$55.00",
    url: "https://charleskeith.com",
    reason: "Structured mini bags complement your style direction. The crescent shape is especially trending right now.",
    matchScore: 79,
    trendAlignment: ["quiet luxury"],
    retailer: "Charles & Keith",
    inStock: true,
  },
];

const GAP_STUB = [
  {
    id: "gap-1",
    category: "outerwear",
    description: "Transitional coat for layering",
    priority: "high",
    reason: "You have no mid-weight coat in your closet. With autumn approaching, this is the highest-impact gap to fill first.",
    suggestedItems: ["Camel wool coat", "Belted trench coat", "Oversized blazer coat"],
    estimatedBudget: 15000,
  },
  {
    id: "gap-2",
    category: "shoes",
    description: "Flat everyday shoes",
    priority: "high",
    reason: "Your footwear skews heavily towards heels. A quality ballet flat or loafer would make more of your existing pieces wearable daily.",
    suggestedItems: ["Ballet flats", "Pointed loafers", "White leather trainers"],
    estimatedBudget: 8000,
  },
  {
    id: "gap-3",
    category: "bottoms",
    description: "Relaxed-fit trousers",
    priority: "medium",
    reason: "Your feed shows a strong trouser moment but your closet is mostly skirts and dresses. One great trouser would dramatically expand your outfit combinations.",
    suggestedItems: ["Wide-leg linen trousers", "Tailored cigarette pants", "Pleated wide-leg"],
    estimatedBudget: 6000,
  },
  {
    id: "gap-4",
    category: "accessories",
    description: "Day-to-evening bag",
    priority: "medium",
    reason: "You have evening bags and tote bags but nothing in between. A structured medium bag would bridge this gap.",
    suggestedItems: ["Structured shoulder bag", "Mini crescent bag", "Crossbody with chain strap"],
    estimatedBudget: 7000,
  },
];

// ─── GET /recommendations ─────────────────────────────────────

router.get("/recommendations", async (req, res) => {
  const { vibe = "", trendAesthetics = "", itemCount = 5 } = req.query;

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.json({ items: REC_STUB, source: "dev-stub" });
  }

  try {
    const count = Math.min(parseInt(itemCount) || 5, 8);
    const prompt = `You are a personal stylist AI. Generate ${count} specific clothing/accessory purchase recommendations.

User style context:
- Vibe: ${vibe || "eclectic feminine"}
- Current trending aesthetics: ${trendAesthetics || "coquette, quiet luxury, indie sleaze revival"}
- Season: ${getCurrentSeason()}

Generate exactly ${count} items. Return ONLY valid JSON array (no markdown) with this structure:
[{
  "id": "rec-{n}",
  "name": "Specific item name",
  "brand": "Real brand name (ASOS, Zara, Mango, & Other Stories, COS, H&M, Depop, Urban Outfitters, etc.)",
  "category": "tops|bottoms|dresses|outerwear|shoes|accessories|bags|jewelry",
  "price": 4500,
  "priceFormatted": "$45.00",
  "url": "https://example.com",
  "reason": "1-2 sentences explaining exactly why this fits their wardrobe and current trends",
  "matchScore": 87,
  "trendAlignment": ["aesthetic1", "aesthetic2"],
  "retailer": "Brand name",
  "inStock": true
}]

Be specific with item names. Use realistic prices. Vary the categories.`;

    const response = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 2048,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: prompt }],
    });

    const raw = response.content.find((b) => b.type === "text")?.text ?? "[]";
    const clean = raw.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const items = JSON.parse(clean);
    return res.json({ items, source: "claude" });
  } catch (err) {
    console.warn("Recommendations error, using stub:", err.message);
    return res.json({ items: REC_STUB, source: "dev-stub" });
  }
});

// ─── POST /gaps ───────────────────────────────────────────────

router.post("/gaps", async (req, res) => {
  const { wardrobeSnapshot = "", categories = {}, itemCount = 0, vibeProfile = null } = req.body;

  if (!process.env.ANTHROPIC_API_KEY || itemCount < 5) {
    return res.json({
      gaps: itemCount < 5 ? [] : GAP_STUB,
      source: itemCount < 5 ? "insufficient-data" : "dev-stub",
    });
  }

  try {
    const categoryBreakdown = Object.entries(categories)
      .map(([cat, count]) => `${cat}: ${count} items`)
      .join(", ");

    const prompt = `You are a wardrobe analyst. Analyse this wardrobe and identify the most impactful gaps.

Wardrobe summary:
${wardrobeSnapshot || `Total items: ${itemCount}. Category breakdown: ${categoryBreakdown}`}

${vibeProfile ? `User vibe profile: ${JSON.stringify(vibeProfile)}` : ""}

Identify 3-5 wardrobe gaps. Return ONLY valid JSON array (no markdown):
[{
  "id": "gap-{n}",
  "category": "category name",
  "description": "Short description of what's missing (max 8 words)",
  "priority": "high|medium|low",
  "reason": "2-3 sentences explaining why this is a gap and the impact on outfit versatility",
  "suggestedItems": ["Specific item name 1", "Specific item name 2", "Specific item name 3"],
  "estimatedBudget": 8000
}]

Prioritise gaps that would unlock the most outfit combinations. Be specific.`;

    const response = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 1500,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: prompt }],
    });

    const raw = response.content.find((b) => b.type === "text")?.text ?? "[]";
    const clean = raw.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const gaps = JSON.parse(clean);
    return res.json({ gaps, source: "claude" });
  } catch (err) {
    console.warn("Gap analysis error, using stub:", err.message);
    return res.json({ gaps: GAP_STUB, source: "dev-stub" });
  }
});

// ─── GET /queue ───────────────────────────────────────────────

router.get("/queue", (req, res) => {
  return res.json({ queue: purchaseQueue });
});

// ─── POST /queue ──────────────────────────────────────────────

router.post("/queue", (req, res) => {
  const { item, autonomyMode } = req.body;
  if (!item) return res.status(400).json({ error: "item required" });

  const entry = {
    id: `q-${Date.now()}`,
    item,
    status: "pending",
    autonomyMode: autonomyMode ?? "always_confirm",
    addedAt: new Date().toISOString(),
  };

  purchaseQueue.unshift(entry);

  console.log(
    `[Shop] Queued: ${item.name} (${autonomyMode}) — audit: ${entry.id}`
  );

  return res.json({ entry, auditId: entry.id });
});

// ─── DELETE /queue/:id ────────────────────────────────────────

router.delete("/queue/:id", (req, res) => {
  const idx = purchaseQueue.findIndex((e) => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  purchaseQueue.splice(idx, 1);
  return res.json({ success: true });
});

// ─── PATCH /queue/:id ─────────────────────────────────────────

router.patch("/queue/:id", (req, res) => {
  const entry = purchaseQueue.find((e) => e.id === req.params.id);
  if (!entry) return res.status(404).json({ error: "Not found" });
  Object.assign(entry, req.body);
  return res.json({ entry });
});

// ─── Helpers ──────────────────────────────────────────────────

function getCurrentSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return "Spring";
  if (month >= 6 && month <= 8) return "Summer";
  if (month >= 9 && month <= 11) return "Autumn";
  return "Winter";
}

module.exports = router;
module.exports.purchaseQueue = purchaseQueue;
