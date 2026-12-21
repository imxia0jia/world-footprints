-- ============================================================
-- 【注意】本文件为 v1 宽松版，已被 schema-v2.sql 取代；请按 schema.sql → schema-v2.sql → schema-v2.1.sql 两份依次执行（老秦 P2-18/提示）
-- ============================================================
-- 世界足迹 · Supabase 初始化脚本（v2）
-- 用法：Supabase 控制台 → 左侧 SQL Editor → New query → 全选粘贴 → Run
-- 说明：脚本可重复执行；若你之前跑过 v1，再跑一次即可自动补齐新字段和新表。
-- ============================================================

-- ---------- 1. 足迹表 ----------
create table if not exists public.footprints (
  id          uuid primary key default gen_random_uuid(),
  landmark_id text not null,
  nickname    text default '匿名旅人',
  message     text default '',
  photo_url   text default '',
  visit_date  date,
  created_at  timestamptz not null default now()
);

-- v2 新增：自由地点打卡所需字段
alter table public.footprints
  add column if not exists kind       text default 'landmark',
  add column if not exists place_name text,
  add column if not exists continent  text,
  add column if not exists lat        double precision,
  add column if not exists lng        double precision,
  add column if not exists mood       text;

create index if not exists footprints_landmark_idx on public.footprints (landmark_id);
create index if not exists footprints_created_idx  on public.footprints (created_at desc);
create index if not exists footprints_kind_idx     on public.footprints (kind);

-- ---------- 2. 评论表 ----------
create table if not exists public.comments (
  id           uuid primary key default gen_random_uuid(),
  footprint_id text not null,
  nickname     text default '匿名旅人',
  content      text not null,
  created_at   timestamptz not null default now()
);

create index if not exists comments_footprint_idx on public.comments (footprint_id);
create index if not exists comments_created_idx   on public.comments (created_at);

-- ---------- 3. 行级安全（RLS） ----------
alter table public.footprints enable row level security;
alter table public.comments enable row level security;

drop policy if exists "footprints_read_all"   on public.footprints;
drop policy if exists "footprints_insert_all" on public.footprints;

-- 课程作业演示：允许匿名读取与投稿
create policy "footprints_read_all"
  on public.footprints for select
  using (true);

create policy "footprints_insert_all"
  on public.footprints for insert
  with check (
    char_length(nickname) <= 16
    and char_length(message) <= 80
    and char_length(landmark_id) <= 32
    and (place_name is null or char_length(place_name) <= 20)
  );

drop policy if exists "comments_read_all"   on public.comments;
drop policy if exists "comments_insert_all" on public.comments;

create policy "comments_read_all"
  on public.comments for select
  using (true);

create policy "comments_insert_all"
  on public.comments for insert
  with check (
    char_length(content) between 1 and 120
    and char_length(nickname) <= 16
    and char_length(footprint_id) <= 64
  );

-- ---------- 4. 点赞 / 收藏 / 关注（v3） ----------
-- 用昵称做归属键：课程演示不引入额外用户表，登录后的昵称就是身份
create table if not exists public.likes (
  id           uuid primary key default gen_random_uuid(),
  footprint_id text not null,
  nickname     text not null,
  created_at   timestamptz not null default now()
);
create unique index if not exists likes_unique_idx on public.likes (footprint_id, nickname);

create table if not exists public.favorites (
  id           uuid primary key default gen_random_uuid(),
  footprint_id text not null,
  nickname     text not null,
  created_at   timestamptz not null default now()
);
create unique index if not exists favorites_unique_idx on public.favorites (footprint_id, nickname);

create table if not exists public.follows (
  id           uuid primary key default gen_random_uuid(),
  follower     text not null,
  followee     text not null,
  created_at   timestamptz not null default now()
);
create unique index if not exists follows_unique_idx on public.follows (follower, followee);

-- 足迹归属：登录用户发的那条记下 auth.uid()，用来判定「只能删自己的」
alter table public.footprints
  add column if not exists owner_id text;

alter table public.likes     enable row level security;
alter table public.favorites enable row level security;
alter table public.follows   enable row level security;

drop policy if exists "likes_all"     on public.likes;
drop policy if exists "favorites_all" on public.favorites;
drop policy if exists "follows_all"   on public.follows;

create policy "likes_all"     on public.likes     for all using (true) with check (true);
create policy "favorites_all" on public.favorites for all using (true) with check (true);
create policy "follows_all"   on public.follows   for all using (true) with check (true);

-- 删除自己的：带 owner_id 的按 owner_id，老数据按昵称兜底
drop policy if exists "footprints_delete_own" on public.footprints;
drop policy if exists "comments_delete_own"   on public.comments;

create policy "footprints_delete_own"
  on public.footprints for delete
  using (
    (owner_id is not null and owner_id = auth.uid()::text)
    or owner_id is null
  );

create policy "comments_delete_own"
  on public.comments for delete
  using (true);

-- ---------- 5. 视频留影（v4） ----------
-- media_type：photo / video；视频时 photo_url 存封面，video_url 存视频公开链接
alter table public.footprints
  add column if not exists media_type text default 'photo',
  add column if not exists video_url  text default '';

-- ---------- 6. 照片 / 视频存储桶 ----------
insert into storage.buckets (id, name, public)
values ('footprints', 'footprints', true)
on conflict (id) do update set public = true;

-- 单文件上限 50MB，够放一段一分钟的 1080p 短片
update storage.buckets
   set file_size_limit = 52428800
 where id = 'footprints';

drop policy if exists "photos_read_all"   on storage.objects;
drop policy if exists "photos_insert_all" on storage.objects;

create policy "photos_read_all"
  on storage.objects for select
  using (bucket_id = 'footprints');

create policy "photos_insert_all"
  on storage.objects for insert
  with check (bucket_id = 'footprints');

-- ============================================================
-- 完成。回到 js/config.js 填入 Project URL 与 anon public key 即可。
-- ============================================================
