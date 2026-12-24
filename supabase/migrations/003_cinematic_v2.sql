-- =====================================================================
-- IAvideo Studio — Migración 003: Cinematic Visual Engine 2.0
-- Expande constraints de cámara y transiciones y agrega campos v2.0.
-- 100% aditiva e idempotente. Ejecutar una vez en Supabase SQL Editor.
-- =====================================================================

-- 1. Ampliar camera_motion en public.scenes
alter table public.scenes drop constraint if exists scenes_camera_motion_check;
alter table public.scenes
  add constraint scenes_camera_motion_check check (
    camera_motion in (
      'static',
      'zoom_in',
      'zoom_out',
      'pan_left',
      'pan_right',
      'push_in_lento',
      'shake_suave',
      'orbit_drift'
    )
  );

-- 2. Ampliar transition en public.scenes
alter table public.scenes drop constraint if exists scenes_transition_check;
alter table public.scenes
  add constraint scenes_transition_check check (
    transition in (
      'fade',
      'cross_dissolve',
      'slide_left',
      'zoom_in',
      'hard_cut',
      'flash_white'
    )
  );

-- 3. Columnas opcionales del motor visual v2.0
alter table public.scenes add column if not exists banner_style text default 'default';
alter table public.scenes add column if not exists props_json jsonb not null default '[]'::jsonb;
alter table public.scenes add column if not exists motion_graphic jsonb;
alter table public.scenes add column if not exists sfx_cue text;
alter table public.scenes add column if not exists lighting text default 'neutral';
alter table public.scenes add column if not exists shot_type text default 'wide';
