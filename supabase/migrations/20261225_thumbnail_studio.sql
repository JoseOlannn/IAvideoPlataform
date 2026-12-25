-- IAVideo Platform 4.0 — Thumbnail & Cover Studio
-- Opcional: la app ya persiste en projects.metadata_json.thumbnails sin bloquearse,
-- y esta tabla permite historial relacional completo con RLS estricto.

CREATE TABLE IF NOT EXISTS public.project_thumbnails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  variant_key text NOT NULL,
  label text NOT NULL,
  style text NOT NULL,
  format text NOT NULL CHECK (format IN ('1280x720', '1080x1920', '1080x1080')),
  layout text NOT NULL DEFAULT 'center_hero',
  headline text NOT NULL,
  kicker text,
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  brief text,
  local_path text,
  cloud_url text,
  is_favorite boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'rendered', 'synced')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, variant_key)
);

CREATE INDEX IF NOT EXISTS idx_project_thumbnails_project
  ON public.project_thumbnails(project_id);

ALTER TABLE public.project_thumbnails ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'project_thumbnails'
      AND policyname = 'service_role_all_project_thumbnails'
  ) THEN
    CREATE POLICY service_role_all_project_thumbnails
      ON public.project_thumbnails
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

GRANT ALL ON TABLE public.project_thumbnails TO service_role;
