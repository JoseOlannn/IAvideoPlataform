-- Rollback IAvideoPlataform 8.0 — Revierte constraint de transiciones a v7.0

UPDATE public.scenes
SET transition = CASE transition
  WHEN 'whip_pan' THEN 'hard_cut'
  WHEN 'zoom_punch' THEN 'zoom_in'
  WHEN 'wipe_band' THEN 'slide_left'
  WHEN 'flash_impact' THEN 'flash_white'
  ELSE transition
END
WHERE transition IN ('whip_pan', 'zoom_punch', 'wipe_band', 'flash_impact');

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
      'flash_white'
    )
  );
