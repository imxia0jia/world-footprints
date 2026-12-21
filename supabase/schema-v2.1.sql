-- ============================================================================
-- 世界足迹 World Footprints · v2.1 增量 SQL（在 schema-v2.sql 执行之后运行）
-- ----------------------------------------------------------------------------
-- 本文件不修改已执行过的 schema-v2.sql；只做两件增量事项：
--   1) Storage 删除策略：登录用户可删除自己上传到 footprints 桶的对象
--      （前端删除足迹时 store.js removeFootprint() 会调 storage.remove([path]) 同步清图）
--   2) 旧数据 owner_id 回填参考 SQL（默认注释；先 SELECT 预览，再取消注释执行）
-- 执行位置：Supabase Dashboard → SQL Editor（项目 qathrxgzmlgcwnhyyqfx）
-- 幂等：可重复执行，不报错。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Storage：owner 可删自己目录的对象（配合前端「删足迹同步删图」）
-- ----------------------------------------------------------------------------
-- 说明：
--   · storage.objects.owner 在上传时由 Supabase 自动写成 auth.uid()（需登录上传，schema-v2.sql 已要求）；
--   · 只放开 bucket_id = 'footprints' 且 owner = auth.uid() 的 DELETE，读不到/删不到别人的文件；
--   · 若历史对象 owner 为 NULL（匿名上传时期），该策略不会放行——属预期，需管理员在 Dashboard 清理。
drop policy if exists "photos_delete_own" on storage.objects;
create policy photos_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'footprints' and owner = auth.uid());

-- 核对（应看到 photos_delete_own 一行，cmd = DELETE）：
-- select policyname, cmd, roles, qual from pg_policies
--  where schemaname = 'storage' and tablename = 'objects' and policyname = 'photos_delete_own';

-- ----------------------------------------------------------------------------
-- 2. 旧数据回填 owner_id（可选；对应老秦报告 P1-02）
-- ----------------------------------------------------------------------------
-- 背景：v1 时期写入的 likes / favorites / follows / comments 没有 owner_id（=NULL），
--       v2 的删除策略要求 owner_id = auth.uid()，因此这些旧互动行在前端「只读」——
--       用户取消赞/藏/关时会收到「旧版互动数据，无法在线撤回」的提示。
-- 处理办法二选一：
--   A. 能对上昵称的：用下面 SQL 按 profiles.nickname（不区分大小写）回填 owner_id；
--      前提：该昵称的主人登录过一次（profiles 里已有记录，确保昵称没被冒用/改过）。
--   B. 对不上的：产品上接受「旧互动只读」，或由管理员在下文「清理参考」里删掉。
-- 注意：先跑「预览」确认命中行数与样本，确认无误后再把 UPDATE 取消注释执行。
-- ----------------------------------------------------------------------------

-- 2.1 预览：每个表里有多少旧行能按昵称回填
-- select 'comments'  as tbl, count(*) as null_owner, count(p.id) as can_backfill
--   from public.comments c left join public.profiles p on lower(p.nickname) = lower(c.nickname) where c.owner_id is null
-- union all
-- select 'likes', count(*), count(p.id)
--   from public.likes l left join public.profiles p on lower(p.nickname) = lower(l.nickname) where l.owner_id is null
-- union all
-- select 'favorites', count(*), count(p.id)
--   from public.favorites f left join public.profiles p on lower(p.nickname) = lower(f.nickname) where f.owner_id is null
-- union all
-- select 'follows', count(*), count(p.id)
--   from public.follows f left join public.profiles p on lower(p.nickname) = lower(f.follower) where f.owner_id is null;

-- 2.2 回填（确认预览后取消注释执行；建议在事务中一次跑完）
-- begin;
-- update public.comments  c set owner_id = p.id from public.profiles p
--   where c.owner_id is null and lower(p.nickname) = lower(c.nickname);
-- update public.likes     l set owner_id = p.id from public.profiles p
--   where l.owner_id is null and lower(p.nickname) = lower(l.nickname);
-- update public.favorites f set owner_id = p.id from public.profiles p
--   where f.owner_id is null and lower(p.nickname) = lower(f.nickname);
-- update public.follows   f set owner_id = p.id from public.profiles p
--   where f.owner_id is null and lower(p.follower) = lower(p.nickname);
-- commit;

-- 2.3 回填后仍为 NULL 的旧行（这些就是「只读旧互动」；如需清掉，请人工确认后自行 delete）
-- select 'comments' as tbl, id, nickname, created_at from public.comments  where owner_id is null
-- union all
-- select 'likes', id, nickname, created_at from public.likes     where owner_id is null
-- union all
-- select 'favorites', id, nickname, created_at from public.favorites where owner_id is null
-- union all
-- select 'follows', id, follower, created_at from public.follows where owner_id is null;

-- ----------------------------------------------------------------------------
-- 3. 清理参考（人工确认后自行取消注释；默认注释，避免误删）
-- ----------------------------------------------------------------------------
-- delete from public.likes     where owner_id is null;
-- delete from public.favorites where owner_id is null;
-- delete from public.follows   where owner_id is null;
-- delete from public.comments  where owner_id is null;