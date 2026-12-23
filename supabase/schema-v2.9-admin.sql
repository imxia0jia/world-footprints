-- ============================================================================
-- 世界足迹 World Footprints · schema-v2.9-admin.sql
-- 用途：v2.9「站长后台」——管理员表、is_admin() 判定函数、RLS 放行与管理 RPC
-- 执行方式：Supabase Dashboard → SQL Editor → 整段粘贴 → Run
-- 说明：全文幂等，可重复执行；最后一步「绑定站长」按邮箱绑定，邮箱不写进仓库
-- ============================================================================

-- ---------- 1. 管理员表（只存 user_id，不对外暴露） ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- ---------- 2. 判定函数：当前登录用户是否管理员 ----------
-- SECURITY DEFINER：以函数属主身份查 admins，绕过 admins 自身的 RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------- 3. RLS 放行：管理员可删任意足迹 / 评论 / 照片（含视频）文件 ----------
drop policy if exists footprints_admin_delete on public.footprints;
create policy footprints_admin_delete on public.footprints for delete to authenticated
  using (public.is_admin());

drop policy if exists comments_admin_delete on public.comments;
create policy comments_admin_delete on public.comments for delete to authenticated
  using (public.is_admin());

drop policy if exists photos_admin_delete on storage.objects;
create policy photos_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'footprints' and public.is_admin());

-- ---------- 4. RPC：站长后台概览统计 ----------
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'users',      (select count(*) from auth.users),
    'footprints', (select count(*) from public.footprints),
    'comments',   (select count(*) from public.comments),
    'likes',      (select count(*) from public.likes),
    'follows',    (select count(*) from public.follows),
    'messages',   (select count(*) from public.messages)
  ) into result;
  return result;
end $$;

revoke all on function public.admin_overview() from public;
grant execute on function public.admin_overview() to authenticated;

-- ---------- 5. RPC：站长后台用户列表（含邮箱，仅管理员可调用） ----------
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  nickname text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  footprint_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select u.id,
         u.email::text,
         coalesce(p.nickname, '') as nickname,
         u.created_at,
         u.last_sign_in_at,
         (select count(*) from public.footprints f where f.owner_id = u.id::text) as footprint_count
    from auth.users u
    left join public.profiles p on p.id = u.id
   order by u.created_at desc;
end $$;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

-- ---------- 5.1 RPC：站长删除任意一条足迹（连带清理其评论 / 点赞 / 收藏） ----------
-- 照片与视频文件由前端调用 storage.remove 删除（photos_admin_delete 策略已放行）
create or replace function public.admin_delete_footprint(p_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.comments  c where c.footprint_id = p_id::text;
  delete from public.likes     l where l.footprint_id = p_id::text;
  delete from public.favorites f where f.footprint_id = p_id::text;
  delete from public.footprints x where x.id = p_id;
end $$;

revoke all on function public.admin_delete_footprint(uuid) from public;
grant execute on function public.admin_delete_footprint(uuid) to authenticated;

-- ---------- 6. 绑定站长（按邮箱，仅首次需要；邮箱不进仓库，在 SQL Editor 单独执行） ----------
-- insert into public.admins (user_id)
-- select id from auth.users where email = '<站长邮箱>'
-- on conflict (user_id) do nothing;

-- ---------- 7. 执行后核对（SQL Editor 另开查询） ----------
-- select * from public.admins;                          -- 管理员名单（应只有站长）
-- select policyname, cmd, roles from pg_policies
--  where (schemaname = 'public' and policyname in ('footprints_admin_delete','comments_admin_delete'))
--     or (schemaname = 'storage' and policyname = 'photos_admin_delete');
-- select public.is_admin();                             -- SQL Editor 以 postgres 身份跑时为 false 属正常