-- ============================================================================
-- 世界足迹 World Footprints · schema-v2.sql
-- 用途：v2 新增 profiles（uid<->昵称）/ messages（好友私信） + 现有表 RLS 加固（方案 A）
-- 执行顺序：先跑 supabase/schema.sql，再在 SQL Editor 整段运行本文件
-- 日期：2026-12-19
-- 说明：全文幂等，可重复执行；执行前建议先在 Dashboard Table Editor 导出 CSV 备份。
-- ============================================================================

-- ---------- 0. 备份（建议先手动执行一次） ----------
-- create schema if not exists backup_v2;
-- create table backup_v2.footprints as select * from public.footprints;
-- create table backup_v2.comments   as select * from public.comments;
-- create table backup_v2.likes      as select * from public.likes;
-- create table backup_v2.favorites  as select * from public.favorites;
-- create table backup_v2.follows    as select * from public.follows;

-- ============================================================================
-- 1. 通用：updated_at 触发器函数
-- ============================================================================
create or replace function public.wf_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============================================================================
-- 2. profiles（uid <-> 昵称）
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_nickname_lower_idx on public.profiles (lower(nickname));
drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.wf_touch_updated_at();

alter table public.profiles enable row level security;

drop policy if exists profiles_select_auth on public.profiles;
create policy profiles_select_auth on public.profiles for select to authenticated using (true);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

-- ============================================================================
-- 3. messages（私信，仅收发双方可读写）
-- ============================================================================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id text check (client_id is null or char_length(client_id) <= 64),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  sender_nickname text not null default '' check (char_length(sender_nickname) <= 16),
  receiver_nickname text not null default '' check (char_length(receiver_nickname) <= 16),
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint messages_no_self check (sender_id <> receiver_id)
);

create index if not exists messages_sender_idx   on public.messages (sender_id, receiver_id, created_at desc);
create index if not exists messages_receiver_idx on public.messages (receiver_id, sender_id, created_at desc);
create index if not exists messages_unread_idx   on public.messages (receiver_id, created_at desc) where read_at is null;
create unique index if not exists messages_client_unique on public.messages (sender_id, client_id);

alter table public.messages enable row level security;

drop policy if exists messages_select_participants on public.messages;
create policy messages_select_participants on public.messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists messages_insert_as_sender on public.messages;
create policy messages_insert_as_sender on public.messages for insert to authenticated
  with check (
    auth.uid() = sender_id
    and sender_id <> receiver_id
    and char_length(content) between 1 and 500
    and char_length(sender_nickname) <= 16
    and char_length(receiver_nickname) <= 16
  );

drop policy if exists messages_mark_read_by_receiver on public.messages;
create policy messages_mark_read_by_receiver on public.messages for update to authenticated
  using (auth.uid() = receiver_id and read_at is null)
  with check (auth.uid() = receiver_id and read_at is not null);

-- 无 update/delete for anon；authenticated 只能 update(read_at)，不能改 content / 参与者
revoke all on public.messages from anon;
revoke insert, update, delete on public.messages from authenticated;
grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

-- ============================================================================
-- 4. 现有表加固（方案 A：写操作全部要求登录；修掉删除越权）
-- ============================================================================

-- 4.1 footprints：加幂等键 client_id；插入仅本人；删除只能删自己的（去掉 owner_id is null 漏洞）
alter table public.footprints add column if not exists client_id text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'footprints_client_id_len') then
    alter table public.footprints add constraint footprints_client_id_len
      check (client_id is null or char_length(client_id) <= 64);
  end if;
end $$;
create unique index if not exists footprints_owner_client_idx on public.footprints (owner_id, client_id);

drop policy if exists "footprints_insert_all" on public.footprints;
drop policy if exists footprints_insert_own    on public.footprints;
create policy footprints_insert_own on public.footprints for insert to authenticated
  with check (
    owner_id = auth.uid()::text
    and char_length(coalesce(nickname, '')) <= 16
    and char_length(coalesce(message, '')) <= 80
    and char_length(landmark_id) <= 32
    and (place_name is null or char_length(place_name) <= 20)
  );

drop policy if exists "footprints_delete_own" on public.footprints;
create policy footprints_delete_own on public.footprints for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid()::text);

-- 4.2 comments：加 owner_id / client_id；插入仅本人；删除只能删自己的（原 using(true) 是越权漏洞）
alter table public.comments add column if not exists owner_id uuid default auth.uid();
alter table public.comments add column if not exists client_id text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'comments_client_id_len') then
    alter table public.comments add constraint comments_client_id_len
      check (client_id is null or char_length(client_id) <= 64);
  end if;
end $$;
create index if not exists comments_owner_idx on public.comments (owner_id);
create unique index if not exists comments_owner_client_idx on public.comments (owner_id, client_id);

drop policy if exists "comments_insert_all" on public.comments;
drop policy if exists comments_insert_own    on public.comments;
create policy comments_insert_own on public.comments for insert to authenticated
  with check (
    owner_id = auth.uid()
    and char_length(content) between 1 and 120
    and char_length(coalesce(nickname, '')) <= 16
    and char_length(footprint_id) <= 64
  );

drop policy if exists "comments_delete_own" on public.comments;
create policy comments_delete_own on public.comments for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

-- 4.3 likes / favorites / follows：加 owner_id；公开读；仅本人可插、可删；不设 update 策略
alter table public.likes     add column if not exists owner_id uuid default auth.uid();
alter table public.favorites add column if not exists owner_id uuid default auth.uid();
alter table public.follows   add column if not exists owner_id uuid default auth.uid();
create index if not exists likes_owner_idx     on public.likes (owner_id);
create index if not exists favorites_owner_idx on public.favorites (owner_id);
create index if not exists follows_owner_idx   on public.follows (owner_id);

-- likes
drop policy if exists "likes_all" on public.likes;
drop policy if exists likes_select_all  on public.likes;
drop policy if exists likes_insert_own  on public.likes;
drop policy if exists likes_delete_own  on public.likes;
create policy likes_select_all on public.likes for select using (true);
create policy likes_insert_own on public.likes for insert to authenticated
  with check (owner_id = auth.uid() and char_length(nickname) between 1 and 16 and char_length(footprint_id) <= 64);
create policy likes_delete_own on public.likes for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

-- favorites
drop policy if exists "favorites_all" on public.favorites;
drop policy if exists favorites_select_all on public.favorites;
drop policy if exists favorites_insert_own on public.favorites;
drop policy if exists favorites_delete_own on public.favorites;
create policy favorites_select_all on public.favorites for select using (true);
create policy favorites_insert_own on public.favorites for insert to authenticated
  with check (owner_id = auth.uid() and char_length(nickname) between 1 and 16 and char_length(footprint_id) <= 64);
create policy favorites_delete_own on public.favorites for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

-- follows（可选加强：再加 and exists (select 1 from public.profiles p where p.id = auth.uid() and lower(p.nickname) = lower(follower))）
drop policy if exists "follows_all" on public.follows;
drop policy if exists follows_select_all on public.follows;
drop policy if exists follows_insert_own on public.follows;
drop policy if exists follows_delete_own on public.follows;
create policy follows_select_all on public.follows for select using (true);
create policy follows_insert_own on public.follows for insert to authenticated
  with check (
    owner_id = auth.uid()
    and follower <> followee
    and char_length(follower) between 1 and 16
    and char_length(followee) between 1 and 16
  );
create policy follows_delete_own on public.follows for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

revoke insert, update, delete on public.likes     from anon;
revoke insert, update, delete on public.favorites from anon;
revoke insert, update, delete on public.follows   from anon;
revoke insert, update, delete on public.footprints from anon;
revoke insert, update, delete on public.comments   from anon;

-- 4.4 Storage：上传要求登录；限制 MIME
drop policy if exists "photos_insert_all" on storage.objects;
drop policy if exists photos_insert_auth  on storage.objects;
create policy photos_insert_auth on storage.objects for insert to authenticated
  with check (bucket_id = 'footprints');

update storage.buckets
   set allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/webm']
 where id = 'footprints';

-- 4.5 可选：旧数据回填 owner_id（演示账号都登录过一次、profiles 有记录后，取消注释执行）
-- update public.comments  c set owner_id = p.id from public.profiles p
--   where c.owner_id is null and lower(p.nickname) = lower(c.nickname);
-- update public.likes     l set owner_id = p.id from public.profiles p
--   where l.owner_id is null and lower(p.nickname) = lower(l.nickname);
-- update public.favorites f set owner_id = p.id from public.profiles p
--   where f.owner_id is null and lower(p.nickname) = lower(f.nickname);
-- update public.follows   f set owner_id = p.id from public.profiles p
--   where f.owner_id is null and lower(p.follower) = lower(f.follower);

-- ============================================================================
-- 5. 可选（P1）：开启 Realtime（配合轮询，作加速层；不开启也不影响 P0）
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- ============================================================================
-- 6. 回滚参考（仅在收紧后出现阻断性 bug 时使用；注意：务必保留 footprints/comments 的删除越权修复！）
-- ============================================================================
-- drop policy if exists footprints_insert_own on public.footprints;
-- create policy "footprints_insert_all" on public.footprints for insert with check (...原 schema.sql 的 with check...);
-- drop policy if exists comments_insert_own on public.comments;
-- create policy "comments_insert_all" on public.comments for insert with check (...原 schema.sql 的 with check...);
-- drop policy if exists comments_delete_own on public.comments;
-- drop policy if exists likes_select_all, likes_insert_own, likes_delete_own on public.likes;
-- create policy "likes_all" on public.likes for all using (true) with check (true);
-- （favorites / follows 同理）
-- drop policy if exists photos_insert_auth on storage.objects;
-- create policy "photos_insert_all" on storage.objects for insert with check (bucket_id = 'footprints');
-- 回滚后可保留：footprints_delete_own（必须保留）、profiles/messages 及策略。

-- ============================================================================
-- 附录 B：执行后的检查 SQL（可在 SQL Editor 另开查询核对）
-- ============================================================================
-- B1 策略总览：
-- select tablename, policyname, cmd, roles, qual, with_check from pg_policies
-- where schemaname = 'public' and tablename in ('footprints','comments','likes','favorites','follows','profiles','messages')
-- order by tablename, policyname;
-- B2 索引核对：
-- select tablename, indexname from pg_indexes
-- where schemaname = 'public' and tablename in ('messages','profiles','footprints','comments','likes','favorites','follows')
-- order by tablename, indexname;
-- B3 清理后核对（应无输出）：
-- select id, nickname, message from public.footprints
-- where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%';