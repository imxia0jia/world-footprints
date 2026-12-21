-- ============================================================================
-- 世界足迹 World Footprints · v2.3 增量 SQL：开启 Realtime「此刻世界」
-- ----------------------------------------------------------------------------
-- 作用：把 public.footprints 加入 Supabase 的 supabase_realtime publication，
--       让前端（js/net.js + js/store.js 的 WFStore.subscribeFootprints）能收到
--       footprints 表的 INSERT / DELETE 实时事件，驱动首页「此刻世界」滚动条即时刷新。
-- 执行位置：Supabase Dashboard → SQL Editor（项目 qathrxgzmlgcwnhyyqfx）
-- 幂等：可重复执行，不报错（已在 publication 里会跳过并 Notice 提示）。
-- 依赖：schema.sql → schema-v2.sql → schema-v2.1.sql 已执行。
--
-- 说明：
--   1) Realtime 的 postgres_changes 会按 RLS 过滤；footprints 的 select 策略已对
--      anon / authenticated 公开（世界留言簿本来就是公开的），无需额外加策略。
--   2) DELETE 事件的 old 记录默认只带主键 id（REPLICA IDENTITY 默认值），
--      前端只用 payload.old.id 从滚动条移除条目，够用，不需要 REPLICA IDENTITY FULL。
--   3) 没有执行本脚本时，前端不会报错：频道订阅会静默失败/退回到 30 秒轮询兜底，
--      「此刻世界」仍能工作，只是不是秒级刷新。
-- ============================================================================

-- 1) 幂等加入 publication
do $$
begin
  if exists (
    select 1
      from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'footprints'
  ) then
    raise notice 'public.footprints 已在 supabase_realtime 发布中，无需重复添加';
  else
    alter publication supabase_realtime add table public.footprints;
    raise notice '已把 public.footprints 加入 supabase_realtime 发布，实时订阅现在可用';
  end if;
exception
  when duplicate_object then
    -- 并发/重复添加时忽略（pg_publication_tables 与 alter 之间被别处加过）
    raise notice 'public.footprints 已在 supabase_realtime 发布中（duplicate_object 已忽略）';
  when undefined_object then
    raise exception '未找到 supabase_realtime publication：请先在 Supabase Dashboard → Database → Replication（或 Publications）里启用 Realtime，再重新执行本脚本';
end $$;

-- 2) 核对：应看到 public | footprints 一行
-- select pubname, schemaname, tablename
--   from pg_publication_tables
--  where pubname = 'supabase_realtime' and schemaname = 'public'
--  order by tablename;

-- 3) 回滚参考（一般不需要；去掉实时订阅时手动取消注释执行）
-- do $$
-- begin
--   if exists (
--     select 1 from pg_publication_tables
--      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'footprints'
--   ) then
--     alter publication supabase_realtime drop table public.footprints;
--   end if;
-- end $$;