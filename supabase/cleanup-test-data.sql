-- ============================================================================
-- 世界足迹 World Footprints · 测试数据清理脚本（cleanup-test-data.sql）
-- ----------------------------------------------------------------------------
-- 用途：人工在 Supabase Dashboard → SQL Editor 执行，清理 QA / 联调留下的测试数据。
-- 安全约定：
--   · 本文件所有 DELETE 默认注释掉；请先只跑 SELECT「预览」，肉眼确认结果后再取消注释逐段执行。
--   · 建议先备份（Table Editor → Export CSV）或先跑下面的事务版（确认后 commit）。
--   · 测试数据识别范围（与 .qa / PRD 约定一致）：
--       1) 昵称以 qa_ 开头（不区分大小写），或昵称为 footprint.tester1（旧 QA 账号昵称），
--          或留言以「云端联调测试」开头；
--       2) 私信内容以 [QA] 开头，或收发昵称以 qa_ 开头；
--       3) 上述足迹 / 消息关联的 comments / likes / favorites。
--   · 不会动演示账号（小满 / 阿岩 等正常数据）与 profiles。
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. 预览（先跑这一段，只看不删）
-- ---------------------------------------------------------------------------
-- 0.1 测试足迹
select f.id, f.nickname, left(coalesce(f.message, ''), 24) as msg, f.photo_url, f.video_url, f.created_at
  from public.footprints f
 where f.nickname ilike 'qa\_%' or f.nickname = 'footprint.tester1' or f.message like '云端联调测试%'
 order by f.created_at desc;

-- 0.2 测试评论（挂在测试足迹下的，或测试昵称发的）
select c.id, c.footprint_id, c.nickname, left(coalesce(c.content, ''), 24) as content, c.created_at
  from public.comments c
 where c.nickname ilike 'qa\_%'
    or c.footprint_id in (
         select f.id from public.footprints f
          where f.nickname ilike 'qa\_%' or f.nickname = 'footprint.tester1' or f.message like '云端联调测试%'
       )
 order by c.created_at desc;

-- 0.3 测试点赞 / 收藏 / 关注（测试昵称）
select 'likes' as tbl, id, footprint_id, nickname, created_at from public.likes
 where nickname ilike 'qa\_%' or footprint_id in (
   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%')
union all
select 'favorites', id, footprint_id, nickname, created_at from public.favorites
 where nickname ilike 'qa\_%' or footprint_id in (
   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%')
union all
select 'follows', id, followee as footprint_id, follower as nickname, created_at from public.follows
 where follower ilike 'qa\_%' or followee ilike 'qa\_%'
 order by created_at desc;

-- 0.4 测试私信（内容以 [QA] 开头，或收发昵称是 qa_ 开头）
select m.id, m.client_id, m.sender_nickname, m.receiver_nickname, left(m.content, 40) as content, m.created_at, m.read_at
  from public.messages m
 where m.content like '[QA]%'
    or m.sender_nickname ilike 'qa\_%'
    or m.receiver_nickname ilike 'qa\_%'
 order by m.created_at desc;

-- 0.5 测试足迹涉及的 Storage 路径（删完行后可在 Dashboard → Storage → footprints 里手动删这些文件；
--     前端新版删足迹会自动清 Storage，但历史遗留的「孤儿文件」需手工处理）
-- select photo_url, video_url from public.footprints
--  where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%';


-- ---------------------------------------------------------------------------
-- 1. 清理（确认 0 的预览无误后，逐段取消注释执行；顺序：子表 → 主表 → 消息）
-- ---------------------------------------------------------------------------
-- 1.1 先删挂在测试足迹下的评论 / 赞 / 藏
-- delete from public.comments where footprint_id in (
--   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%');
-- delete from public.likes where footprint_id in (
--   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%');
-- delete from public.favorites where footprint_id in (
--   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%');

-- 1.2 测试昵称自己发的评论 / 赞 / 藏 / 关注
-- delete from public.comments  where nickname ilike 'qa\_%';
-- delete from public.likes     where nickname ilike 'qa\_%';
-- delete from public.favorites where nickname ilike 'qa\_%';
-- delete from public.follows   where follower ilike 'qa\_%' or followee ilike 'qa\_%';

-- 1.3 测试足迹
-- delete from public.footprints
--  where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%';

-- 1.4 测试私信（[QA] 前缀 / qa_ 昵称）
-- delete from public.messages
--  where content like '[QA]%' or sender_nickname ilike 'qa\_%' or receiver_nickname ilike 'qa\_%';


-- ---------------------------------------------------------------------------
-- 2. 事务版一键清理（可选：把下面整段取消注释后执行，确认 row count 合理再 commit）
-- ---------------------------------------------------------------------------
-- begin;
-- delete from public.comments where footprint_id in (
--   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%');
-- delete from public.likes where footprint_id in (
--   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%');
-- delete from public.favorites where footprint_id in (
--   select id from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%');
-- delete from public.comments  where nickname ilike 'qa\_%';
-- delete from public.likes     where nickname ilike 'qa\_%';
-- delete from public.favorites where nickname ilike 'qa\_%';
-- delete from public.follows   where follower ilike 'qa\_%' or followee ilike 'qa\_%';
-- delete from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%';
-- delete from public.messages where content like '[QA]%' or sender_nickname ilike 'qa\_%' or receiver_nickname ilike 'qa\_%';
-- commit;


-- ---------------------------------------------------------------------------
-- 3. 清理后核对（三个查询应返回 0 行 / 计数 0）
-- ---------------------------------------------------------------------------
-- select count(*) as fp_left from public.footprints
--  where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%';
-- select count(*) as msg_left from public.messages
--  where content like '[QA]%' or sender_nickname ilike 'qa\_%' or receiver_nickname ilike 'qa\_%';
-- select count(*) as cmt_left from public.comments where nickname ilike 'qa\_%';