-- Выполните этот SQL один раз в Supabase SQL Editor (https://supabase.com/dashboard/project/dhdhoupnmzfmhtmqsubb/sql/new)
-- После этого подписки, ученики, календарь, пробники, отзывы и ДЗ мгновенно синхронизируются между ПК и телефоном!

CREATE TABLE IF NOT EXISTS public.app_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.app_state DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.app_state TO anon, authenticated;
