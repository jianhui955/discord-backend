-- ============================================================
-- 003 · 后台 ⇄ bot 的控制面
--   bot_settings  ：可在后台改的配置（bot 读不到时用代码里的默认值）
--   bot_jobs      ：后台让 bot 做的事（任务队列）
--   bot_heartbeat ：bot 每 30 秒写一次，后台据此判断在线状态
-- ============================================================

-- ------------------------------------------------------------
-- bot_settings
-- value / default_value 是 jsonb：字符串、布尔、数组都直接存
--
-- default_value 由 bot 启动时写入（代码里的默认值是唯一来源）。
-- value 为 null 表示「跟随默认值」；后台「恢复默认」就是把 value 设回 null。
-- 这样 bot 代码更新默认值（例如改了人设）时，没被改过的配置会自动跟着更新。
-- ------------------------------------------------------------
create table if not exists public.bot_settings (
  key            text primary key,
  value          jsonb,
  default_value  jsonb,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references auth.users (id) on delete set null
);

-- ------------------------------------------------------------
-- bot_jobs
-- ------------------------------------------------------------
create table if not exists public.bot_jobs (
  id           bigint generated always as identity primary key,
  type         text not null,
  payload      jsonb not null default '{}'::jsonb,
  status       text not null default 'pending'
               check (status in ('pending', 'running', 'done', 'failed', 'cancelled')),
  result       jsonb,
  error        text,
  attempts     integer not null default 0,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  started_at   timestamptz,
  finished_at  timestamptz
);

create index if not exists bot_jobs_pending_idx
  on public.bot_jobs (created_at)
  where status = 'pending';
create index if not exists bot_jobs_created_at_idx
  on public.bot_jobs (created_at desc);

-- 原子领取一条任务：只有 pending 的才能被改成 running，防止重复执行。
-- bot 用 service_role 调用。
create or replace function public.claim_bot_job(job_id bigint)
returns setof public.bot_jobs
language sql
security definer
set search_path = public
as $$
  update public.bot_jobs
     set status = 'running',
         started_at = now(),
         attempts = attempts + 1
   where id = job_id
     and status = 'pending'
  returning *;
$$;

revoke all on function public.claim_bot_job(bigint) from public, anon, authenticated;
grant execute on function public.claim_bot_job(bigint) to service_role;

-- bot 重启时，把上次没跑完（running 超过 10 分钟）的任务标记失败，避免永远卡住
create or replace function public.fail_stale_bot_jobs()
returns integer
language sql
security definer
set search_path = public
as $$
  with stale as (
    update public.bot_jobs
       set status = 'failed',
           error = coalesce(error, 'bot 重启或超时，任务中断'),
           finished_at = now()
     where status = 'running'
       and started_at < now() - interval '10 minutes'
    returning 1
  )
  select count(*)::integer from stale;
$$;

revoke all on function public.fail_stale_bot_jobs() from public, anon, authenticated;
grant execute on function public.fail_stale_bot_jobs() to service_role;

-- ------------------------------------------------------------
-- bot_heartbeat（单行）
-- ------------------------------------------------------------
create table if not exists public.bot_heartbeat (
  id           smallint primary key default 1 check (id = 1),
  last_seen    timestamptz not null default now(),
  started_at   timestamptz,
  bot_tag      text,
  version      text,
  guild_count  integer,
  ws_ping      integer
);

-- ------------------------------------------------------------
-- Realtime：bot 订阅 bot_jobs / bot_settings；后台订阅 bot_jobs / bot_heartbeat
-- ------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['bot_jobs', 'bot_settings', 'bot_heartbeat'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception
      when duplicate_object then null;  -- 已经加过
      when undefined_object then null;  -- 本地没有 supabase_realtime publication
    end;
  end loop;
end $$;
