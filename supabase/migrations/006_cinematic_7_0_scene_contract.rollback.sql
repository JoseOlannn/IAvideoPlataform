-- =====================================================================
-- Rollback seguro de Migración 006 (Contrato Canónico 7.0 -> 005)
-- Preserva `camera_motion` 7.0 dentro de `scene_metadata_json` antes de
-- re-imponer el CHECK constraint anterior para evitar pérdida de datos.
-- =====================================================================

-- 1. Respaldar valores 6.0/7.0 en scene_metadata_json antes de mapear la columna
UPDATE public.scenes
SET scene_metadata_json = jsonb_set(
      COALESCE(scene_metadata_json, '{}'::jsonb),
      '{camera_motion_original}',
      to_jsonb(camera_motion),
      true
    ),
    camera_motion = CASE camera_motion
      WHEN 'crane_up' THEN 'tilt_up'
      WHEN 'crane_down' THEN 'tilt_down'
      WHEN 'dolly_track' THEN 'tracking'
      WHEN 'orbit_hero' THEN 'orbit_drift'
      WHEN 'dolly_zoom' THEN 'zoom_in'
      WHEN 'arc_low' THEN 'orbit_drift'
      ELSE camera_motion
    END
WHERE camera_motion IN ('crane_up', 'crane_down', 'dolly_track', 'orbit_hero', 'dolly_zoom', 'arc_low');

-- 2. Restaurar CHECK constraint de migración 005 (sin eliminar scene_metadata_json para preservar historial)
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
