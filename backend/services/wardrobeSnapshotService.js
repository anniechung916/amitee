/**
 * Generates and stores a "wardrobe snapshot" — a Claude-authored
 * natural language summary of the user's full wardrobe.
 * Triggered when 5+ new items have been added since last snapshot.
 */
const Anthropic = require("@anthropic-ai/sdk");
const { getPool } = require("../db/pool");
const wardrobeService = require("./wardrobeService");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SNAPSHOT_TRIGGER_DELTA = 5; // regenerate every 5 new items

async function getLastSnapshot(userId = "solo") {
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT * FROM wardrobe_snapshots
     WHERE user_id = $1
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
}

async function shouldRegenerate(userId = "solo") {
  const [currentCount, lastSnapshot] = await Promise.all([
    wardrobeService.getItemCount(),
    getLastSnapshot(userId),
  ]);

  if (!lastSnapshot) return currentCount >= 3;
  return currentCount - lastSnapshot.item_count >= SNAPSHOT_TRIGGER_DELTA;
}

async function generateSnapshot(userId = "solo") {
  const items = await wardrobeService.getAllItems();
  if (items.length === 0) return null;

  // Build a structured summary of items for Claude
  const itemSummary = items
    .map(
      (item) =>
        `- ${item.name} (${item.category}, ${item.colors.join("/")}): ${item.description}. Tags: ${item.styleTags.join(", ")}.`
    )
    .join("\n");

  const prompt = `You are a personal stylist AI. Summarize this wardrobe in 2-3 concise paragraphs for use as context in styling conversations. Focus on: dominant aesthetic, color palette, category distribution, notable pieces, and styling opportunities. Be specific and reference actual items.

Wardrobe (${items.length} items):
${itemSummary}

Write the wardrobe snapshot now:`;

  const response = await anthropic.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 512,
    messages: [{ role: "user", content: prompt }],
  });

  const snapshot = response.content.find((b) => b.type === "text")?.text ?? "";

  // Save to DB
  const pool = getPool();
  await pool.query(
    `INSERT INTO wardrobe_snapshots (user_id, snapshot_text, item_count)
     VALUES ($1, $2, $3)`,
    [userId, snapshot, items.length]
  );

  return snapshot;
}

/** Called after each item is added. Regenerates snapshot if threshold met. */
async function maybeRegenerateSnapshot(userId = "solo") {
  try {
    if (await shouldRegenerate(userId)) {
      return await generateSnapshot(userId);
    }
  } catch (err) {
    console.warn("Snapshot generation failed (non-fatal):", err.message);
  }
  return null;
}

module.exports = { generateSnapshot, maybeRegenerateSnapshot, getLastSnapshot };
