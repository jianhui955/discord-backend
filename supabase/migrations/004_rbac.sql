-- ============================================================
-- 004 · 后台权限（RBAC）与审计日志
--
-- 之前：任何 Supabase Auth 登录用户 = 全部权限。
-- 之后：只有 admin_users 名单里的人能进后台，并按角色分级：
--   viewer  只读
--   editor  可改内容、可让 bot 执行任务
--   admin   另外可管理登录账号与权限、修改 bot 配置
--   owner   同 admin，且不能被 admin 降级或删除
--
-- bot 使用 service_role，不受 RLS 影响，所以这里怎么改都不影响 bot。
-- ============================================================

create table if not exists public.admin_users (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null default 'viewer'
              check (role in ('viewer', 'editor', 'admin', 'owner')),
  created_at  timestamptz not null default now()
);

-- ⚠️ 防止把自己锁在外面：现有的所有登录账号都设为 owner。
-- 执行完后，到后台「登录账号与权限」页调整每个人的角色。
insert into public.admin_users (user_id, role)
select id, 'owner' from auth.users
on conflict (user_id) do nothing;

-- 当前用户的角色等级：0 = 不在名单，1 viewer，2 editor，3 admin，4 owner
create or replace function public.admin_rank()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select case role
              when 'owner'  then 4
              when 'admin'  then 3
              when 'editor' then 2
              when 'viewer' then 1
            end
       from public.admin_users
      where user_id = auth.uid()),
    0
  );
$$;

create or replace function public.is_admin()  returns boolean language sql stable as $$ select public.admin_rank() >= 1 $$;
create or replace function public.can_edit()  returns boolean language sql stable as $$ select public.admin_rank() >= 2 $$;
create or replace function public.can_manage() returns boolean language sql stable as $$ select public.admin_rank() >= 3 $$;

-- ------------------------------------------------------------
-- 审计日志
-- ------------------------------------------------------------
create table if not exists public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid default auth.uid() references auth.users (id) on delete set null,
  actor_email  text,
  action       text not null,
  target       text,
  detail       jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- ------------------------------------------------------------
-- 所有业务表：viewer 可读，editor 可写
-- ------------------------------------------------------------
do $$
declare
  t text;
  p record;
begin
  foreach t in array array[
    'members', 'event_remind', 'birthday_reminder_templates', 'keyword_triggers',
    'announcements', 'companion_chats', 'companion_messages',
    'codes', 'channel', 'roles', 'sticker', 'config', 'conversations', 'messages',
    'game_role', 'event', 'event_guild', 'custom_polls', 'poll_vote_goals',
    'user_memories', 'bot_jobs', 'bot_heartbeat'
  ] loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;

    execute format('alter table public.%I enable row level security', t);

    -- 清掉旧的策略（包括 authenticated_full_access）
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy if exists %I on public.%I', p.policyname, t);
    end loop;

    execute format(
      'create policy "admin_read" on public.%I for select to authenticated using (public.is_admin())', t);
    execute format(
      'create policy "editor_insert" on public.%I for insert to authenticated with check (public.can_edit())', t);
    execute format(
      'create policy "editor_update" on public.%I for update to authenticated using (public.can_edit()) with check (public.can_edit())', t);
    execute format(
      'create policy "editor_delete" on public.%I for delete to authenticated using (public.can_edit())', t);
  end loop;
end $$;

-- bot_settings：名单内可读，只有 admin 以上能改
alter table public.bot_settings enable row level security;
drop policy if exists "admin_read" on public.bot_settings;
drop policy if exists "manager_write" on public.bot_settings;
create policy "admin_read" on public.bot_settings
  for select to authenticated using (public.is_admin());
create policy "manager_write" on public.bot_settings
  for all to authenticated using (public.can_manage()) with check (public.can_manage());

-- admin_users：名单内可读；admin 以上能改，但只有 owner 能动 owner
alter table public.admin_users enable row level security;
drop policy if exists "admin_read" on public.admin_users;
drop policy if exists "manager_write" on public.admin_users;
drop policy if exists "manager_insert" on public.admin_users;
drop policy if exists "manager_update" on public.admin_users;
drop policy if exists "manager_delete" on public.admin_users;
create policy "admin_read" on public.admin_users
  for select to authenticated using (public.is_admin());
create policy "manager_insert" on public.admin_users
  for insert to authenticated
  with check (public.can_manage() and (role <> 'owner' or public.admin_rank() = 4));
create policy "manager_update" on public.admin_users
  for update to authenticated
  using (public.can_manage() and (role <> 'owner' or public.admin_rank() = 4))
  with check (public.can_manage() and (role <> 'owner' or public.admin_rank() = 4));
create policy "manager_delete" on public.admin_users
  for delete to authenticated
  using (public.can_manage() and (role <> 'owner' or public.admin_rank() = 4));

-- audit_logs：名单内可读；editor 以上只能以自己身份写入；不能改不能删
alter table public.audit_logs enable row level security;
drop policy if exists "admin_read" on public.audit_logs;
drop policy if exists "editor_insert" on public.audit_logs;
create policy "admin_read" on public.audit_logs
  for select to authenticated using (public.is_admin());
create policy "editor_insert" on public.audit_logs
  for insert to authenticated
  with check (public.can_edit() and actor_id = auth.uid());
