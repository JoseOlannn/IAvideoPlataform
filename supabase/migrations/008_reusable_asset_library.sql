-- IAvideoPlataform v10.0 — AI Reusable Asset Library (SOLO ARCHIVO LOCAL — NO APLICAR EN REMOTO SIN AUTORIZACIÓN)
CREATE TABLE IF NOT EXISTS public.reusable_assets (
  id text PRIMARY KEY,
  type text NOT NULL CHECK (type IN ('character', 'world', 'prop_subject')),
  name text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  era text NOT NULL DEFAULT 'universal',
  style text NOT NULL DEFAULT 'editorial_3d',
  palette jsonb NOT NULL DEFAULT '{}'::jsonb,
  usage_count integer NOT NULL DEFAULT 1,
  created_from_topic text NOT NULL DEFAULT '',
  parent_asset_id text REFERENCES public.reusable_assets(id) ON DELETE SET NULL,
  thumbnail_path text,
  blueprint_path text NOT NULL,
  colliders jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_asset_usages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_slug text NOT NULL,
  asset_id text NOT NULL REFERENCES public.reusable_assets(id) ON DELETE CASCADE,
  role text NOT NULL,
  action text NOT NULL CHECK (action IN ('reused', 'variant_created', 'created')),
  match_score numeric(4,3) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reusable_assets_type ON public.reusable_assets (type);
CREATE INDEX IF NOT EXISTS idx_reusable_assets_era ON public.reusable_assets (era);
CREATE INDEX IF NOT EXISTS idx_reusable_assets_tags ON public.reusable_assets USING gin (tags);
CREATE INDEX IF NOT EXISTS idx_project_asset_usages_slug ON public.project_asset_usages (project_slug);

ALTER TABLE public.reusable_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_asset_usages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reusable_assets_auth_read"
  ON public.reusable_assets FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "project_asset_usages_auth_read"
  ON public.project_asset_usages FOR SELECT
  TO authenticated USING (true);
