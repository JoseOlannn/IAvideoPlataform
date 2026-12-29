-- IAvideoPlataform 8.0 — Transiciones cinematográficas cero-fantasma
-- Ejecutar en SQL Editor de Supabase (idempotente).

ALTER TABLE public.scenes
  DROP CONSTRAINT IF EXISTS scenes_transition_check;

ALTER TABLE public.scenes
  ADD CONSTRAINT scenes_transition_check CHECK (
    transition IN (
      'cut',
      'fade',
      'cross_dissolve',
      'slide_left',
      'zoom_in',
      'hard_cut',
      'flash_white',
      'whip_pan',
      'zoom_punch',
      'wipe_band',
      'flash_impact'
    )
  );
