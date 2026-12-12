-- Migration 004: Create food_items table for master food and product catalog
-- Enables ChatGPT, the web app, and users to save, update, and reuse verified product nutrition profiles.

CREATE TABLE IF NOT EXISTS food_items (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  brand                 TEXT,
  serving_size          NUMERIC(8,2) DEFAULT 100,
  serving_unit          TEXT DEFAULT 'g',
  calories_per_serving  NUMERIC(8,2) NOT NULL DEFAULT 0,
  protein_per_serving   NUMERIC(8,2) NOT NULL DEFAULT 0,
  carbs_per_serving     NUMERIC(8,2) NOT NULL DEFAULT 0,
  fat_per_serving       NUMERIC(8,2) NOT NULL DEFAULT 0,
  fibre_per_serving     NUMERIC(8,2) NOT NULL DEFAULT 0,
  aliases               TEXT[] DEFAULT '{}',
  barcode               TEXT,
  notes                 TEXT,
  created_at            TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at            TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_food_items_user_name ON food_items (user_id, name);

-- Add food_item_id foreign key to food_logs if not already present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'food_logs' AND column_name = 'food_item_id'
  ) THEN
    ALTER TABLE food_logs ADD COLUMN food_item_id UUID REFERENCES food_items(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_food_logs_food_item ON food_logs (food_item_id);
  END IF;
END $$;

-- Enable RLS
ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can read own food_items" ON food_items
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users can insert own food_items" ON food_items
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own food_items" ON food_items
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own food_items" ON food_items
  FOR DELETE TO authenticated USING (user_id = auth.uid());
