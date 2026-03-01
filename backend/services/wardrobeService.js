/**
 * Wardrobe DB service — CRUD for wardrobe_items using PostgreSQL + pgvector.
 */
const { getPool } = require("../db/pool");

const USER_ID = "solo"; // Solo app — single user

async function getAllItems() {
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT * FROM wardrobe_items WHERE user_id = $1 ORDER BY created_at DESC`,
    [USER_ID]
  );
  return rows.map(rowToItem);
}

async function getItemById(id) {
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT * FROM wardrobe_items WHERE id = $1 AND user_id = $2`,
    [id, USER_ID]
  );
  return rows[0] ? rowToItem(rows[0]) : null;
}

async function createItem(item) {
  const pool = getPool();
  const {
    originalPhotoUrl,
    cartoonPhotoUrl,
    category,
    colors,
    pattern,
    fabric,
    season,
    formality,
    styleTags,
    brand,
    description,
    name,
    purchasePrice,
    storeOfOrigin,
    notes,
  } = item;

  const { rows } = await pool.query(
    `INSERT INTO wardrobe_items (
      user_id, original_photo_url, cartoon_photo_url,
      category, colors, pattern, fabric, season,
      formality, style_tags, brand, description, name,
      purchase_price, store_of_origin, notes
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    RETURNING *`,
    [
      USER_ID,
      originalPhotoUrl,
      cartoonPhotoUrl ?? null,
      category,
      colors,
      pattern,
      fabric,
      season,
      formality,
      styleTags,
      brand ?? null,
      description,
      name,
      purchasePrice ?? null,
      storeOfOrigin ?? null,
      notes ?? null,
    ]
  );
  return rowToItem(rows[0]);
}

async function updateItem(id, patch) {
  const pool = getPool();
  const fields = [];
  const values = [];
  let idx = 1;

  const columnMap = {
    cartoonPhotoUrl: "cartoon_photo_url",
    tryOnRenderUrl: "try_on_render_url",
    category: "category",
    colors: "colors",
    pattern: "pattern",
    fabric: "fabric",
    season: "season",
    formality: "formality",
    styleTags: "style_tags",
    brand: "brand",
    description: "description",
    name: "name",
    purchasePrice: "purchase_price",
    storeOfOrigin: "store_of_origin",
    notes: "notes",
    timesWorn: "times_worn",
    lastWorn: "last_worn",
    outfitHistory: "outfit_history",
  };

  for (const [key, col] of Object.entries(columnMap)) {
    if (key in patch) {
      fields.push(`${col} = $${idx++}`);
      values.push(patch[key]);
    }
  }

  if (fields.length === 0) return getItemById(id);

  values.push(id, USER_ID);
  const { rows } = await pool.query(
    `UPDATE wardrobe_items SET ${fields.join(", ")}
     WHERE id = $${idx++} AND user_id = $${idx}
     RETURNING *`,
    values
  );
  return rows[0] ? rowToItem(rows[0]) : null;
}

async function deleteItem(id) {
  const pool = getPool();
  await pool.query(
    `DELETE FROM wardrobe_items WHERE id = $1 AND user_id = $2`,
    [id, USER_ID]
  );
}

async function updateEmbedding(id, embedding) {
  const pool = getPool();
  await pool.query(
    `UPDATE wardrobe_items SET embedding = $1 WHERE id = $2`,
    [`[${embedding.join(",")}]`, id]
  );
}

/** Find N most similar items by cosine similarity. */
async function findSimilar(embedding, limit = 10, excludeId = null) {
  const pool = getPool();
  const vectorStr = `[${embedding.join(",")}]`;
  const params = [USER_ID, vectorStr, limit];
  const excludeClause = excludeId
    ? `AND id != $${params.push(excludeId)}`
    : "";

  const { rows } = await pool.query(
    `SELECT *, 1 - (embedding <=> $2::vector) AS similarity
     FROM wardrobe_items
     WHERE user_id = $1
       AND embedding IS NOT NULL
       ${excludeClause}
     ORDER BY embedding <=> $2::vector
     LIMIT $3`,
    params
  );
  return rows.map((r) => ({ ...rowToItem(r), similarity: r.similarity }));
}

async function getItemCount() {
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT COUNT(*) FROM wardrobe_items WHERE user_id = $1`,
    [USER_ID]
  );
  return parseInt(rows[0].count, 10);
}

// ─── Row mapper ──────────────────────────────────────────────

function rowToItem(row) {
  return {
    id: row.id,
    originalPhotoUrl: row.original_photo_url,
    cartoonPhotoUrl: row.cartoon_photo_url,
    tryOnRenderUrl: row.try_on_render_url,
    category: row.category,
    colors: row.colors ?? [],
    pattern: row.pattern,
    fabric: row.fabric,
    season: row.season ?? [],
    formality: row.formality,
    styleTags: row.style_tags ?? [],
    brand: row.brand,
    description: row.description,
    name: row.name,
    purchasePrice: row.purchase_price,
    storeOfOrigin: row.store_of_origin,
    notes: row.notes,
    timesWorn: row.times_worn,
    lastWorn: row.last_worn,
    outfitHistory: row.outfit_history ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  getAllItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  updateEmbedding,
  findSimilar,
  getItemCount,
};
