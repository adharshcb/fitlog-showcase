-- Migration 001: Add user_id to expenses and categories
-- Scopes existing data to multi-user model

-- ── Expenses ────────────────────────────────────────────────────────────────

-- 1. Add user_id column (nullable initially for backfill)
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. For legacy imports, explicitly assign owners before enforcing NOT NULL.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM expenses WHERE user_id IS NULL) THEN
    RAISE EXCEPTION 'Assign an owner to existing expenses before applying migration 001';
  END IF;
END $$;

-- 3. Make it NOT NULL
ALTER TABLE expenses ALTER COLUMN user_id SET NOT NULL;

-- 4. Index for user-scoped queries
CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses (user_id, date DESC, created_at DESC);

-- 5. Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated users can select expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can insert expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can update expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can delete expenses" ON expenses;

-- 6. Create user-scoped policies
CREATE POLICY "Users can read own expenses" ON expenses
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own expenses" ON expenses
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own expenses" ON expenses
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own expenses" ON expenses
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());


-- ── Categories ──────────────────────────────────────────────────────────────

-- Add user_id to categories (shared categories become per-user)
ALTER TABLE categories ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM categories WHERE user_id IS NULL) THEN
    RAISE EXCEPTION 'Assign an owner to existing categories before applying migration 001';
  END IF;
END $$;

ALTER TABLE categories ALTER COLUMN user_id SET NOT NULL;

-- Drop old unique constraint on name (now unique per user)
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_name_key;
ALTER TABLE categories ADD CONSTRAINT categories_user_name_unique UNIQUE (user_id, name);

CREATE INDEX IF NOT EXISTS idx_categories_user ON categories (user_id);

-- Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated users can select categories" ON categories;
DROP POLICY IF EXISTS "Authenticated users can insert categories" ON categories;

-- Create user-scoped policies
CREATE POLICY "Users can read own categories" ON categories
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own categories" ON categories
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own categories" ON categories
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own categories" ON categories
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());
