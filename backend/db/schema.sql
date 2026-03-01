-- Amifée PostgreSQL Schema
-- Run: psql $DATABASE_URL -f schema.sql

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Wardrobe Items ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS wardrobe_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         TEXT NOT NULL DEFAULT 'solo',       -- solo app for now

  -- Photos
  original_photo_url  TEXT NOT NULL,
  cartoon_photo_url   TEXT,
  try_on_render_url   TEXT,

  -- Claude auto-tags
  category        TEXT NOT NULL CHECK (category IN (
    'tops','bottoms','dresses','outerwear','shoes',
    'accessories','bags','activewear','swimwear',
    'sleepwear','underwear','jewelry'
  )),
  colors          TEXT[]  NOT NULL DEFAULT '{}',
  pattern         TEXT    NOT NULL DEFAULT 'solid',
  fabric          TEXT    NOT NULL DEFAULT 'unknown',
  season          TEXT[]  NOT NULL DEFAULT '{}',
  formality       TEXT    NOT NULL DEFAULT 'casual' CHECK (formality IN ('casual','smart-casual','formal')),
  style_tags      TEXT[]  NOT NULL DEFAULT '{}',
  brand           TEXT,
  description     TEXT    NOT NULL,
  name            TEXT    NOT NULL,

  -- User metadata
  purchase_price  INTEGER,          -- USD cents
  store_of_origin TEXT,
  notes           TEXT,

  -- Wear tracking
  times_worn      INTEGER NOT NULL DEFAULT 0,
  last_worn       DATE,
  outfit_history  TEXT[]  NOT NULL DEFAULT '{}',

  -- pgvector embedding of item description (for similarity search)
  -- Using 1536 dims to be compatible with common embedding models
  embedding       vector(1536),

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast category/season filtering
CREATE INDEX IF NOT EXISTS idx_wardrobe_category ON wardrobe_items(category);
CREATE INDEX IF NOT EXISTS idx_wardrobe_season   ON wardrobe_items USING GIN(season);
CREATE INDEX IF NOT EXISTS idx_wardrobe_user     ON wardrobe_items(user_id);

-- pgvector cosine similarity index (IVFFlat — faster approximate search)
CREATE INDEX IF NOT EXISTS idx_wardrobe_embedding
  ON wardrobe_items
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 50);

-- ─── Outfits ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS outfits (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         TEXT NOT NULL DEFAULT 'solo',
  name            TEXT,
  item_ids        TEXT[] NOT NULL,
  occasion        TEXT,             -- casual, work, date, etc.
  weather_note    TEXT,
  trend_note      TEXT,
  reasoning       TEXT,
  try_on_url      TEXT,             -- full outfit try-on render
  worn_date       DATE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outfits_user    ON outfits(user_id);
CREATE INDEX IF NOT EXISTS idx_outfits_worn    ON outfits(worn_date DESC);

-- ─── Wardrobe Snapshot ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS wardrobe_snapshots (
  id              SERIAL PRIMARY KEY,
  user_id         TEXT NOT NULL DEFAULT 'solo',
  snapshot_text   TEXT NOT NULL,
  item_count      INTEGER NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Shopping Items ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS shopping_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         TEXT NOT NULL DEFAULT 'solo',
  name            TEXT NOT NULL,
  brand           TEXT,
  store_id        TEXT NOT NULL,
  store_url       TEXT,
  image_url       TEXT,
  price_cents     INTEGER,
  currency        TEXT DEFAULT 'USD',
  status          TEXT NOT NULL DEFAULT 'recommended' CHECK (status IN (
    'recommended','cart','purchased','skipped','restock_monitoring'
  )),
  autonomy_mode   TEXT,
  purchase_order_id TEXT,
  purchased_at    TIMESTAMPTZ,
  added_to_closet BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Restock Queue ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS restock_queue (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shopping_item_id UUID REFERENCES shopping_items(id) ON DELETE CASCADE,
  store_url       TEXT NOT NULL,
  last_checked    TIMESTAMPTZ,
  in_stock        BOOLEAN DEFAULT FALSE,
  auto_buy        BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Auto-update updated_at ─────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_wardrobe_updated_at'
  ) THEN
    CREATE TRIGGER trg_wardrobe_updated_at
    BEFORE UPDATE ON wardrobe_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_shopping_updated_at'
  ) THEN
    CREATE TRIGGER trg_shopping_updated_at
    BEFORE UPDATE ON shopping_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
END$$;
