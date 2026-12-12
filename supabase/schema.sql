-- Run this in your Supabase SQL Editor to setup schema and RLS policies

-- ── Categories table ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name        TEXT        NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all operations on categories" ON categories;
DROP POLICY IF EXISTS "Authenticated users can select categories" ON categories;
DROP POLICY IF EXISTS "Authenticated users can insert categories" ON categories;

CREATE POLICY "Authenticated users can select categories" ON categories
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert categories" ON categories
  FOR INSERT TO authenticated
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON categories TO anon, authenticated;

-- ── Expenses table ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  category    TEXT        NOT NULL,
  amount      NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  description TEXT,
  date        DATE        NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses (date DESC, created_at DESC);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all operations" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can select own expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can insert own expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can update own expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can delete own expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can select all expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can select expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can insert expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can update expenses" ON expenses;
DROP POLICY IF EXISTS "Authenticated users can delete expenses" ON expenses;

CREATE POLICY "Authenticated users can select expenses" ON expenses
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert expenses" ON expenses
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update expenses" ON expenses
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete expenses" ON expenses
  FOR DELETE TO authenticated
  USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON expenses TO anon, authenticated;
