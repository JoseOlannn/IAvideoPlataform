-- =====================================================================
-- IAvideo Studio — Esquema Supabase PostgreSQL (Plan Free)
-- Solo almacena texto, estados, notas y JSON de escenas.
-- Los archivos pesados (.mp3, .mp4, timestamps.json) viven en local:
--   public/proyectos/<slug>/
-- =====================================================================

-- 1. Proyectos de video
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9_-]*$'),
  title text not null,
  topic text not null,
  format text not null default 'short' check (format in ('short', 'long')),
  status text not null default 'borrador' check (
    status in ('borrador', 'en_revision', 'correccion', 'aprobado', 'renderizado')
  ),
  script_text text not null default '',
  audio_path text,
  captions_path text,
  video_path text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Escenas sincronizadas al milisegundo
create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  scene_order int not null check (scene_order >= 0),
  start_ms int not null check (start_ms >= 0),
  end_ms int not null,
  background_id text not null default 'room',
  camera_motion text not null default 'static' check (
    camera_motion in (
      'static', 'zoom_in', 'zoom_out', 'pan_left', 'pan_right',
      'push_in_lento', 'shake_suave', 'orbit_drift', 'handheld', 'whip_pan',
      'rack_focus', 'dolly_out', 'tracking', 'dolly_in', 'tilt_up', 'tilt_down',
      'crane_up', 'crane_down', 'dolly_track', 'orbit_hero', 'dolly_zoom', 'arc_low'
    )
  ),
  banner_text text,
  speech_bubble text,
  characters_json jsonb not null default '[]'::jsonb,
  scene_metadata_json jsonb not null default '{}'::jsonb,
  is_approved boolean not null default false,
  constraint scenes_end_after_start check (end_ms > start_ms),
  constraint scenes_project_order_unique unique (project_id, scene_order)
);

-- 3. Notas de revisión por proyecto o escena
create table if not exists public.review_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  scene_order int,
  note text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Trabajos de renderizado local con Remotion CLI
create table if not exists public.render_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  status text not null default 'queued' check (
    status in ('queued', 'rendering', 'done', 'failed')
  ),
  progress int not null default 0 check (progress >= 0 and progress <= 100),
  output_path text,
  error_log text,
  created_at timestamptz not null default now()
);

-- Trigger para actualizar updated_at automáticamente en projects
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row
  execute function public.set_updated_at();

-- Índices para FKs y consultas frecuentes del dashboard
create index if not exists projects_status_created_at_idx
  on public.projects (status, created_at desc);

create index if not exists scenes_project_id_order_idx
  on public.scenes (project_id, scene_order);

create index if not exists review_notes_project_id_resolved_idx
  on public.review_notes (project_id, resolved, created_at asc);

create index if not exists render_jobs_project_id_created_at_idx
  on public.render_jobs (project_id, created_at desc);

-- =====================================================================
-- Row Level Security (RLS)
-- Habilitado en las 4 tablas para impedir acceso público no autorizado.
-- scripts/db_helper.mjs y las rutas servidor de Next.js usan
-- SUPABASE_SERVICE_ROLE_KEY, que omite RLS de forma segura en local/backend.
-- =====================================================================
alter table public.projects enable row level security;
alter table public.scenes enable row level security;
alter table public.review_notes enable row level security;
alter table public.render_jobs enable row level security;

-- Permisos explícitos a nivel de tabla para service_role
-- (saltarse RLS no sustituye los GRANT de Postgres en proyectos nuevos)
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.projects,
  public.scenes,
  public.review_notes,
  public.render_jobs
to service_role;

-- OPCIONAL (solo si deseas leer/escribir directo desde el navegador con anon key
-- en un entorno 100% local sin autenticación). Mantener comentado en producción:
--
-- create policy "local_dev_all_projects" on public.projects
--   for all to anon using (true) with check (true);
-- create policy "local_dev_all_scenes" on public.scenes
--   for all to anon using (true) with check (true);
-- create policy "local_dev_all_review_notes" on public.review_notes
--   for all to anon using (true) with check (true);
-- create policy "local_dev_all_render_jobs" on public.render_jobs
--   for all to anon using (true) with check (true);
