-- =====================================================================
-- IAvideoPlataform — Migración 009: Módulo "Agente Canal" (5 pasos)
-- 100% aditiva e idempotente. SOLO ARCHIVO LOCAL (NO aplicar en remoto sin autorización).
-- Almacena el resultado de los 5 pasos del flujo propio ligado a cada video.
-- =====================================================================

create table if not exists public.channel_agent_step_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  project_slug text not null,
  step_number smallint not null check (step_number between 1 and 5),
  step_key text not null check (
    step_key in (
      'winning_ideas',
      'script_5_hooks',
      'title_thumbnail',
      'where_to_cut',
      'retention_csv'
    )
  ),
  payload jsonb not null default '{}'::jsonb,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_slug, step_number)
);

create table if not exists public.channel_agent_winning_ideas (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  project_slug text not null,
  niche text not null check (
    niche in ('stickman', 'que_pasaria_si', 'misterio', 'dato_animal')
  ),
  source_url text,
  raw_title text not null,
  topic text not null,
  extracted_hook text not null,
  views_reported bigint check (views_reported is null or views_reported >= 0),
  why_it_worked text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_channel_agent_steps_project_id
  on public.channel_agent_step_results (project_id);
create index if not exists idx_channel_agent_steps_project_slug
  on public.channel_agent_step_results (project_slug);
create index if not exists idx_channel_agent_steps_step_key
  on public.channel_agent_step_results (step_key);

create index if not exists idx_channel_agent_ideas_project_slug
  on public.channel_agent_winning_ideas (project_slug);
create index if not exists idx_channel_agent_ideas_niche
  on public.channel_agent_winning_ideas (niche);

-- Endurecimiento RLS (solo backend server-side con service_role)
alter table public.channel_agent_step_results enable row level security;
alter table public.channel_agent_winning_ideas enable row level security;

revoke all on table public.channel_agent_step_results from anon;
revoke all on table public.channel_agent_step_results from authenticated;
grant select, insert, update, delete on table public.channel_agent_step_results to service_role;

revoke all on table public.channel_agent_winning_ideas from anon;
revoke all on table public.channel_agent_winning_ideas from authenticated;
grant select, insert, update, delete on table public.channel_agent_winning_ideas to service_role;
