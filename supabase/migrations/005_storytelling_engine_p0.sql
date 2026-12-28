
-- =====================================================================
-- IAvideoPlataform — Migración 005: P0 Storytelling Engine & Cost Ledger
-- 100% aditiva e idempotente. Preserva tablas y datos existentes.
-- NO ejecutar en remoto sin autorización explícita.
-- =====================================================================

-- 1. Ampliar CHECK constraint de scenes.camera_motion (Motor 5.0 + Creative Planner)
ALTER TABLE public.scenes DROP CONSTRAINT IF EXISTS scenes_camera_motion_check;
ALTER TABLE public.scenes ADD CONSTRAINT scenes_camera_motion_check CHECK (
  camera_motion IN (
    'static',
    'zoom_in',
    'zoom_out',
    'pan_left',
    'pan_right',
    'push_in_lento',
    'shake_suave',
    'orbit_drift',
    'handheld',
    'whip_pan',
    'rack_focus',
    'dolly_out',
    'tracking',
    'dolly_in',
    'tilt_up',
    'tilt_down'
  )
);

-- 2. Ampliar CHECK constraint de scenes.transition
ALTER TABLE public.scenes DROP CONSTRAINT IF EXISTS scenes_transition_check;
ALTER TABLE public.scenes ADD CONSTRAINT scenes_transition_check CHECK (
  transition IN (
    'fade',
    'cross_dissolve',
    'slide_left',
    'zoom_in',
    'hard_cut',
    'flash_white'
  )
);

-- 3. Tabla de auditoría y control de costos por producción
CREATE TABLE IF NOT EXISTS public.production_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  slug text,
  stage text NOT NULL DEFAULT 'unknown',
  provider text NOT NULL DEFAULT 'local',
  units numeric(12, 4) NOT NULL DEFAULT 0,
  unit_cost_usd numeric(12, 6) NOT NULL DEFAULT 0,
  total_usd numeric(12, 6) NOT NULL DEFAULT 0,
  cache_hit boolean NOT NULL DEFAULT false,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Compatibilidad idempotente si public.production_costs ya existía con otro esquema
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS stage text NOT NULL DEFAULT 'unknown';
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'local';
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS units numeric(12, 4) NOT NULL DEFAULT 0;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS unit_cost_usd numeric(12, 6) NOT NULL DEFAULT 0;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS total_usd numeric(12, 6) NOT NULL DEFAULT 0;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS cache_hit boolean NOT NULL DEFAULT false;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.production_costs ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS production_costs_project_id_idx
  ON public.production_costs (project_id, created_at desc);

CREATE INDEX IF NOT EXISTS production_costs_slug_idx
  ON public.production_costs (slug, created_at desc);

-- 4. Memoria creativa persistente (anti-repetición visual/narrativa/sonora)
CREATE TABLE IF NOT EXISTS public.creative_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text,
  genre text NOT NULL DEFAULT 'general',
  opening_type text,
  ending_type text,
  voice_id text,
  music_genre text,
  visual_style text,
  scene_phashes_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  signature text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Compatibilidad idempotente si public.creative_memory ya existía con otro esquema
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS genre text NOT NULL DEFAULT 'general';
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS opening_type text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS ending_type text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS voice_id text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS music_genre text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS visual_style text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS scene_phashes_json jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS signature text;
ALTER TABLE public.creative_memory ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS creative_memory_slug_uidx
  ON public.creative_memory (slug)
  WHERE slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS creative_memory_created_at_idx
  ON public.creative_memory (created_at desc);

-- 5. RLS + GRANT explícitos para service_role
ALTER TABLE public.production_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_memory ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.production_costs,
  public.creative_memory
TO service_role;
