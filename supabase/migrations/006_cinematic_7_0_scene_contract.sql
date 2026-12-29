-- =====================================================================
-- IAvideoPlataform — Migración 006: Contrato Canónico 7.0 de public.scenes
-- Solución definitiva a `scenes_camera_motion_check` sin pérdida de datos.
-- 100% aditiva e idempotente. Preserva filas v1–v6 existentes.
-- NO ejecutar en producción sin autorización explícita y rollback verificado.
-- =====================================================================

-- 1. Ampliar CHECK constraint de scenes.camera_motion (22 movimientos canónicos 7.0)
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
    'tilt_down',
    'crane_up',
    'crane_down',
    'dolly_track',
    'orbit_hero',
    'dolly_zoom',
    'arc_low'
  )
);

-- 2. Ampliar CHECK constraint de scenes.transition
ALTER TABLE public.scenes DROP CONSTRAINT IF EXISTS scenes_transition_check;
ALTER TABLE public.scenes ADD CONSTRAINT scenes_transition_check CHECK (
  transition IN (
    'cut',
    'fade',
    'cross_dissolve',
    'slide_left',
    'zoom_in',
    'hard_cut',
    'flash_white'
  )
);

-- 3. Ampliar CHECK constraint de scenes.effect_id
ALTER TABLE public.scenes DROP CONSTRAINT IF EXISTS scenes_effect_id_check;
ALTER TABLE public.scenes ADD CONSTRAINT scenes_effect_id_check CHECK (
  effect_id IN (
    'none',
    'floating_particles',
    'speed_lines',
    'grid_pulse',
    'spotlight',
    'volumetric_rays',
    'atmospheric_fog',
    'shockwave_rings',
    'wind_debris',
    'ember_storm',
    'snowfall',
    'snow_sparks',
    'film_grain',
    'bloom',
    'rain',
    'electricity'
  )
);

-- 4. Columna aditiva JSONB para preservar metadatos 3D/7.0 completos (world_spec, scene_actions, cámara original)
ALTER TABLE public.scenes
  ADD COLUMN IF NOT EXISTS scene_metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb;
