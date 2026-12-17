-- ============================================================
-- 后台管理系统 - Supabase 数据库初始化脚本
-- 在 Supabase 控制台的 SQL Editor 中执行本文件
-- ============================================================

create extension if not exists "pgcrypto";

-- 成员表
create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  username   text not null,
  email      text,
  dob        date,
  role       text not null default 'member'
             check (role in ('admin', 'moderator', 'member')),
  status     text not null default 'active'
             check (status in ('active', 'inactive', 'banned')),
  note       text,
  introduce  text,
  nickname   jsonb,
  created_at timestamptz not null default now()
);

-- 已有的 members 表（例如 bot 早期建的）可能缺少下面这些列：逐个补上，已有数据不受影响。
-- 注意：不补 role 列，后台和 bot 都没有用到它。
alter table public.members add column if not exists email      text;
alter table public.members add column if not exists dob        date;
alter table public.members add column if not exists status     text not null default 'active';
alter table public.members add column if not exists note       text;
alter table public.members add column if not exists introduce  text;
alter table public.members add column if not exists nickname   jsonb;
alter table public.members add column if not exists created_at timestamptz not null default now();

create index if not exists members_created_at_idx
  on public.members (created_at desc);

-- 开启行级安全（004_rbac.sql 会换成按角色控制的策略）
alter table public.members enable row level security;

drop policy if exists "authenticated_full_access" on public.members;
create policy "authenticated_full_access"
  on public.members
  for all
  to authenticated
  using (true)
  with check (true);

-- 不再插入示例成员（alice / bob …），避免把假数据写进正式数据库。

-- ============================================================
-- 事件提醒开关（event_remind）
-- ============================================================
create table if not exists public.event_remind (
  id          uuid primary key default gen_random_uuid(),
  event_code  text not null unique,
  remind      boolean not null default false,
  channel_id  text,
  remind_time text[],
  updated_at  timestamptz not null default now()
);

alter table public.event_remind add column if not exists remind      boolean not null default false;
alter table public.event_remind add column if not exists channel_id  text;
alter table public.event_remind add column if not exists remind_time text[];
alter table public.event_remind add column if not exists updated_at  timestamptz not null default now();

alter table public.event_remind enable row level security;

drop policy if exists "authenticated_full_access" on public.event_remind;
create policy "authenticated_full_access"
  on public.event_remind
  for all
  to authenticated
  using (true)
  with check (true);

-- 生日提醒 / 兑换码自动抓取的默认配置（已有就不动；不依赖 event_code 上的唯一约束）
insert into public.event_remind (event_code, remind)
select v.code, false
from (values ('BIRTHDAY'), ('CODES')) as v(code)
where not exists (select 1 from public.event_remind r where r.event_code = v.code);

-- ============================================================
-- 生日提醒模板（birthday_reminder_templates）
-- ============================================================
create table if not exists public.birthday_reminder_templates (
  id          uuid primary key default gen_random_uuid(),
  content     text not null,
  status      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.birthday_reminder_templates add column if not exists status     boolean not null default true;
alter table public.birthday_reminder_templates add column if not exists created_at timestamptz not null default now();

create index if not exists birthday_reminder_templates_created_at_idx
  on public.birthday_reminder_templates (created_at desc);

alter table public.birthday_reminder_templates enable row level security;

drop policy if exists "authenticated_full_access" on public.birthday_reminder_templates;
create policy "authenticated_full_access"
  on public.birthday_reminder_templates
  for all
  to authenticated
  using (true)
  with check (true);

-- ============================================================
-- Discord Stickers（sticker）— 若已有表可跳过
-- 用于生日提醒模板编辑时选择 sticker，点击后插入 pic_code
-- ============================================================
-- create table if not exists public.sticker (
--   id               uuid primary key default gen_random_uuid(),
--   pic_name         text not null,
--   pic_code         text not null,
--   pic_discord_id   text not null
-- );
--
-- alter table public.sticker enable row level security;
-- create policy "authenticated_full_access"
--   on public.sticker for all to authenticated
--   using (true) with check (true);

-- ============================================================
-- 兑换码（codes）— 若已有表可跳过
-- ============================================================
-- create table if not exists public.codes (
--   id          uuid primary key default gen_random_uuid(),
--   code        text not null,
--   created_at  timestamptz not null default now()
-- );
--
-- alter table public.codes enable row level security;
-- create policy "authenticated_full_access"
--   on public.codes for all to authenticated
--   using (true) with check (true);

-- ============================================================
-- 关键词触发 / 随机回复（keyword_triggers）
-- ============================================================
create table if not exists public.keyword_triggers (
  id          bigserial primary key,
  keyword     text not null,
  channel_ids jsonb not null default '[]'::jsonb,
  personality text not null,
  percentage  numeric not null default 0,
  status      smallint not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  text default 'admin'
);

alter table public.keyword_triggers add column if not exists channel_ids jsonb not null default '[]'::jsonb;
alter table public.keyword_triggers add column if not exists percentage  numeric not null default 0;
alter table public.keyword_triggers add column if not exists status      smallint not null default 1;
alter table public.keyword_triggers add column if not exists created_at  timestamptz not null default now();
alter table public.keyword_triggers add column if not exists updated_at  timestamptz not null default now();

create index if not exists idx_keyword_triggers_keyword
  on public.keyword_triggers (keyword);
create index if not exists idx_keyword_triggers_status
  on public.keyword_triggers (status);

create or replace function public.update_keyword_triggers_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_keyword_triggers_updated_at on public.keyword_triggers;
create trigger update_keyword_triggers_updated_at
  before update on public.keyword_triggers
  for each row
  execute function public.update_keyword_triggers_updated_at();

alter table public.keyword_triggers enable row level security;

drop policy if exists "authenticated_full_access" on public.keyword_triggers;
create policy "authenticated_full_access"
  on public.keyword_triggers
  for all
  to authenticated
  using (true)
  with check (true);


-- ============================================================
-- 公告（announcements）
-- date: jsonb 存周几数组，如 [1,3,5]（1=周一 … 7=周日）
-- time: text 存 HH:MM
-- ============================================================
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  content     text not null,
  date        jsonb not null default '[]'::jsonb,
  time        text not null default '',
  channel_id  text,
  status      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.announcements add column if not exists date       jsonb not null default '[]'::jsonb;
alter table public.announcements add column if not exists time       text not null default '';
alter table public.announcements add column if not exists channel_id text;
alter table public.announcements add column if not exists status     boolean not null default true;
alter table public.announcements add column if not exists created_at timestamptz not null default now();

create index if not exists announcements_created_at_idx
  on public.announcements (created_at desc);

alter table public.announcements enable row level security;

drop policy if exists "authenticated_full_access" on public.announcements;
create policy "authenticated_full_access"
  on public.announcements
  for all
  to authenticated
  using (true)
  with check (true);


-- ============================================================
-- 陪聊（companion_chats）
-- 每个 channel_id 只能有一条设置。
-- 打开开关时写入 enabled_at，expires_at = enabled_at + duration_minutes。
-- Bot：若 enabled 且 expires_at <= now()，把 enabled 改为 false，并清空 enabled_at / expires_at。
-- ============================================================
create table if not exists public.companion_chats (
  id                uuid primary key default gen_random_uuid(),
  channel_id        text not null unique,
  prompt            text not null default '',
  enabled           boolean not null default false,
  reply_rate        numeric not null default 100,
  duration_minutes  integer not null default 60,
  enabled_at        timestamptz,
  expires_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

alter table public.companion_chats add column if not exists enabled          boolean not null default false;
alter table public.companion_chats add column if not exists reply_rate       numeric not null default 100;
alter table public.companion_chats add column if not exists duration_minutes integer not null default 60;
alter table public.companion_chats add column if not exists enabled_at       timestamptz;
alter table public.companion_chats add column if not exists expires_at       timestamptz;
alter table public.companion_chats add column if not exists created_at       timestamptz not null default now();
alter table public.companion_chats add column if not exists updated_at       timestamptz not null default now();

create index if not exists companion_chats_expires_at_idx
  on public.companion_chats (expires_at)
  where enabled = true;

create or replace function public.update_companion_chats_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_companion_chats_updated_at on public.companion_chats;
create trigger update_companion_chats_updated_at
  before update on public.companion_chats
  for each row
  execute function public.update_companion_chats_updated_at();

alter table public.companion_chats enable row level security;

drop policy if exists "authenticated_full_access" on public.companion_chats;
create policy "authenticated_full_access"
  on public.companion_chats
  for all
  to authenticated
  using (true)
  with check (true);

-- ============================================================
-- 陪聊消息（companion_messages）
-- 每个频道最多参考 50 条；相邻间隔超过 30 分钟视为新会话。
-- ============================================================
create table if not exists public.companion_messages (
  id          bigserial primary key,
  channel_id  text not null,
  user_id     text not null,
  username    text,
  role        text not null check (role in ('user', 'assistant')),
  content     text not null,
  created_at  timestamptz not null default now()
);

alter table public.companion_messages add column if not exists username   text;
alter table public.companion_messages add column if not exists created_at timestamptz not null default now();

create index if not exists companion_messages_channel_created_idx
  on public.companion_messages (channel_id, created_at desc);

alter table public.companion_messages enable row level security;

drop policy if exists "authenticated_full_access" on public.companion_messages;
create policy "authenticated_full_access"
  on public.companion_messages
  for all
  to authenticated
  using (true)
  with check (true);
