-- =====================================================================
-- IAvideoPlataform — Migración 002: Fábrica Autónoma de Contenido IA
-- 100% aditiva e idempotente. Preserva las 4 tablas y datos existentes.
-- Ejecutar una vez en Supabase SQL Editor.
-- =====================================================================

-- 1. Extensiones compatibles en public.projects y public.scenes
alter table public.projects
  add column if not exists aspect_ratio text not null default '9:16';

alter table public.projects
  add column if not exists category text not null default 'educational_storytelling';

alter table public.projects
  add column if not exists owner_id uuid;

alter table public.projects
  add column if not exists thumbnail_path text;

alter table public.projects
  add column if not exists subtitles_srt_path text;

alter table public.projects
  add column if not exists qc_status text;

alter table public.projects
  add column if not exists qc_report_json jsonb;

alter table public.projects
  add column if not exists publishing_package_json jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_aspect_ratio_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_aspect_ratio_check
      check (aspect_ratio in ('9:16', '16:9', '1:1'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_qc_status_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_qc_status_check
      check (qc_status is null or qc_status in ('passed', 'failed', 'pending'));
  end if;
end $$;

alter table public.scenes
  add column if not exists transition text not null default 'fade';

alter table public.scenes
  add column if not exists effect_id text not null default 'none';

alter table public.scenes
  add column if not exists callout_text text;

alter table public.render_jobs
  add column if not exists format text not null default '9:16';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'render_jobs_format_check'
      and conrelid = 'public.render_jobs'::regclass
  ) then
    alter table public.render_jobs
      add constraint render_jobs_format_check
      check (format in ('9:16', '16:9', '1:1'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'scenes_transition_check'
      and conrelid = 'public.scenes'::regclass
  ) then
    alter table public.scenes
      add constraint scenes_transition_check
      check (transition in ('fade', 'slide_left', 'zoom_in'));
  end if;
end $$;

-- 2. Perfiles de usuario y política de publicación automática
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  display_name text not null default 'Creator',
  auto_publish_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Ideas y estrategia de contenido
create table if not exists public.content_ideas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.user_profiles(id) on delete set null,
  title text not null,
  topic text not null,
  category text not null default 'educational_storytelling' check (
    category in (
      'science_technology',
      'interesting_facts',
      'history',
      'psychology',
      'educational_storytelling',
      'futuristic_scenarios',
      'math_physics_simulations',
      'programming_ai'
    )
  ),
  format text not null default 'short' check (format in ('short', 'long')),
  aspect_ratio text not null default '9:16' check (aspect_ratio in ('9:16', '16:9', '1:1')),
  hook text not null default '',
  audience_interest int not null default 70 check (audience_interest >= 0 and audience_interest <= 100),
  production_feasibility int not null default 80 check (production_feasibility >= 0 and production_feasibility <= 100),
  originality_score int not null default 80 check (originality_score >= 0 and originality_score <= 100),
  retention_potential int not null default 70 check (retention_potential >= 0 and retention_potential <= 100),
  priority_score int not null default 75 check (priority_score >= 0 and priority_score <= 100),
  status text not null default 'backlog' check (
    status in ('backlog', 'approved', 'in_production', 'published', 'archived')
  ),
  promoted_project_id uuid references public.projects(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Historial de versiones de guion
create table if not exists public.script_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version_number int not null check (version_number >= 1),
  hook text not null default '',
  script_text text not null,
  cta text,
  word_count int not null default 0 check (word_count >= 0),
  created_at timestamptz not null default now(),
  constraint script_versions_project_version_unique unique (project_id, version_number)
);

-- 5. Catálogo reutilizable de personajes stickman
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9_-]*$'),
  outfit text not null default 'casual' check (outfit in ('casual', 'doctor', 'suit', 'street')),
  accessory text not null default 'none' check (accessory in ('none', 'glasses', 'hat', 'chain', 'stethoscope')),
  default_expression text not null default 'neutral',
  default_pose text not null default 'idle',
  style_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. Registro de activos generados (audio, subtítulos, MP4, miniatura, etc.)
create table if not exists public.generated_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  asset_type text not null check (
    asset_type in ('audio', 'captions_json', 'subtitles_srt', 'video', 'thumbnail', 'qc_report', 'publishing_package')
  ),
  storage_provider text not null default 'local' check (storage_provider in ('local', 'supabase_storage')),
  path text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 7. Ejecuciones reanudables del pipeline de 12 etapas
create table if not exists public.pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  slug text not null,
  current_stage text not null,
  status text not null default 'running' check (status in ('running', 'paused', 'completed', 'failed')),
  stages_json jsonb not null default '{}'::jsonb,
  last_error text,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 8. Cuentas oficiales conectadas vía OAuth
create table if not exists public.platform_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.user_profiles(id) on delete set null,
  platform text not null check (platform in ('youtube', 'tiktok', 'instagram', 'facebook')),
  account_name text not null,
  external_account_id text,
  scopes text[] not null default '{}'::text[],
  token_expires_at timestamptz,
  access_token_encrypted text,
  refresh_token_encrypted text,
  status text not null default 'pending_approval' check (
    status in ('connected', 'expired', 'revoked', 'pending_approval')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Cola y trazabilidad de publicaciones
create table if not exists public.publishing_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  platform_account_id uuid references public.platform_accounts(id) on delete set null,
  platform text not null check (platform in ('youtube', 'tiktok', 'instagram', 'facebook')),
  status text not null default 'draft_package' check (
    status in ('draft_package', 'pending_approval', 'scheduled', 'uploading', 'published', 'failed')
  ),
  title text not null,
  description text not null default '',
  hashtags text[] not null default '{}'::text[],
  thumbnail_path text,
  captions_srt_path text,
  scheduled_for timestamptz,
  published_at timestamptz,
  external_post_id text,
  external_url text,
  user_authorized boolean not null default false,
  error_log text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Snapshots de analítica (solo métricas oficiales o verificadas manualmente)
create table if not exists public.analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  publishing_record_id uuid references public.publishing_records(id) on delete set null,
  platform text not null check (platform in ('youtube', 'tiktok', 'instagram', 'facebook')),
  snapshot_date date not null default current_date,
  views bigint not null default 0 check (views >= 0),
  likes bigint not null default 0 check (likes >= 0),
  comments bigint not null default 0 check (comments >= 0),
  shares bigint not null default 0 check (shares >= 0),
  watch_time_seconds bigint not null default 0 check (watch_time_seconds >= 0),
  avg_retention_pct numeric(5,2) check (avg_retention_pct is null or (avg_retention_pct >= 0 and avg_retention_pct <= 100)),
  followers_gained int not null default 0,
  actual_revenue_usd numeric(12,4),
  estimated_revenue_usd numeric(12,4),
  source text not null default 'manual_verified' check (source in ('official_api', 'manual_verified')),
  created_at timestamptz not null default now()
);

-- 11. Seguimiento real de costos de producción ($0 en flujo local)
create table if not exists public.production_costs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  category text not null default 'local_compute' check (
    category in ('local_compute', 'tts', 'rendering', 'storage', 'api', 'other')
  ),
  provider text not null default 'local',
  amount_usd numeric(12,4) not null default 0 check (amount_usd >= 0),
  notes text,
  created_at timestamptz not null default now()
);

-- Triggers updated_at
drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists content_ideas_set_updated_at on public.content_ideas;
create trigger content_ideas_set_updated_at
  before update on public.content_ideas
  for each row execute function public.set_updated_at();

drop trigger if exists pipeline_runs_set_updated_at on public.pipeline_runs;
create trigger pipeline_runs_set_updated_at
  before update on public.pipeline_runs
  for each row execute function public.set_updated_at();

drop trigger if exists platform_accounts_set_updated_at on public.platform_accounts;
create trigger platform_accounts_set_updated_at
  before update on public.platform_accounts
  for each row execute function public.set_updated_at();

drop trigger if exists publishing_records_set_updated_at on public.publishing_records;
create trigger publishing_records_set_updated_at
  before update on public.publishing_records
  for each row execute function public.set_updated_at();

-- Índices para FKs y consultas clave
create index if not exists content_ideas_status_priority_idx
  on public.content_ideas (status, priority_score desc);
create index if not exists content_ideas_promoted_project_idx
  on public.content_ideas (promoted_project_id);
create index if not exists content_ideas_owner_idx
  on public.content_ideas (owner_id);

create index if not exists script_versions_project_idx
  on public.script_versions (project_id, version_number desc);

create index if not exists generated_assets_project_idx
  on public.generated_assets (project_id, asset_type);

create index if not exists pipeline_runs_project_idx
  on public.pipeline_runs (project_id, started_at desc);
create index if not exists pipeline_runs_slug_idx
  on public.pipeline_runs (slug, started_at desc);

create index if not exists platform_accounts_owner_platform_idx
  on public.platform_accounts (owner_id, platform);

create index if not exists publishing_records_project_idx
  on public.publishing_records (project_id, status);
create index if not exists publishing_records_account_idx
  on public.publishing_records (platform_account_id);
create index if not exists publishing_records_schedule_idx
  on public.publishing_records (scheduled_for);

create index if not exists analytics_snapshots_project_date_idx
  on public.analytics_snapshots (project_id, snapshot_date desc);
create index if not exists analytics_snapshots_pub_idx
  on public.analytics_snapshots (publishing_record_id);

create index if not exists production_costs_project_idx
  on public.production_costs (project_id, created_at desc);

-- RLS habilitado en todas las tablas nuevas
alter table public.user_profiles enable row level security;
alter table public.content_ideas enable row level security;
alter table public.script_versions enable row level security;
alter table public.characters enable row level security;
alter table public.generated_assets enable row level security;
alter table public.pipeline_runs enable row level security;
alter table public.platform_accounts enable row level security;
alter table public.publishing_records enable row level security;
alter table public.analytics_snapshots enable row level security;
alter table public.production_costs enable row level security;

-- Permisos explícitos para service_role (backend/CLI)
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.user_profiles,
  public.content_ideas,
  public.script_versions,
  public.characters,
  public.generated_assets,
  public.pipeline_runs,
  public.platform_accounts,
  public.publishing_records,
  public.analytics_snapshots,
  public.production_costs
to service_role;

-- OPCIONAL (Supabase Storage privado para persistir activos en la nube cuando se habilite):
-- insert into storage.buckets (id, name, public)
-- values ('iavideo-assets', 'iavideo-assets', false)
-- on conflict (id) do nothing;
