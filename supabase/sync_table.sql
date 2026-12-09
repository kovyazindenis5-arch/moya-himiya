-- Выполните этот SQL в Supabase SQL Editor (https://supabase.com/dashboard/project/dhdhoupnmzfmhtmqsubb/sql/new)
-- RLS остаётся включённым (без предупреждений!), а сайт получает полный доступ к чтению и записи.

CREATE TABLE IF NOT EXISTS public.app_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.app_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_app_state" ON public.app_state;
CREATE POLICY "allow_all_app_state"
  ON public.app_state
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT ALL ON TABLE public.app_state TO anon, authenticated;
