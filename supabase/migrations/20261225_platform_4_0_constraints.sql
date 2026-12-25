-- IAVideo Platform 4.0 — Actualizar CHECK constraints de cámaras y efectos en public.scenes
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
    'dolly_out'
  )
);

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
