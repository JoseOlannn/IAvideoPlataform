-- =====================================================================
-- IAvideoPlataform — Migración 004: Endurecimiento Auth + RLS (Solo Dueño)
-- 100% aditiva e idempotente. Ejecutar una vez en Supabase SQL Editor.
-- =====================================================================

do $$
declare
  tbl text;
  tables text[] := array[
    'projects',
    'scenes',
    'review_notes',
    'render_jobs',
    'platform_accounts',
    'publications',
    'metrics_snapshots',
    'content_ideas',
    'pipeline_runs',
    'workflow_runs'
  ];
begin
  foreach tbl in array tables loop
    if to_regclass('public.' || tbl) is not null then
      -- Activar RLS obligatorio
      execute format('alter table public.%I enable row level security;', tbl);
      -- Bloquear acceso anónimo y directo desde navegador a tablas sensibles
      execute format('revoke all on table public.%I from anon;', tbl);
      execute format('revoke all on table public.%I from authenticated;', tbl);
      -- Mantener acceso completo únicamente al backend server-side (service_role)
      execute format('grant select, insert, update, delete on table public.%I to service_role;', tbl);
    end if;
  end loop;
end $$;

-- Nota de seguridad (Supabase Dashboard → Authentication):
-- 1. En Authentication → Sign In / Providers → Email: desactivar "Allow new users to sign up".
-- 2. En Authentication → Users: crear/confirmar únicamente la cuenta olan j3531@gmail.com (olanj3531@gmail.com).
-- 3. Los tokens OAuth en public.platform_accounts quedan inaccesibles para anon/authenticated.
