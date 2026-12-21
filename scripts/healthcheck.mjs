#!/usr/bin/env node
/* ============================================================
   世界足迹 · 云端巡检（工作流第 ④ 层，给「定时任务」调用）
   用法：
     node scripts/healthcheck.mjs            人类可读输出，正常 exit 0 / 异常 exit 1
     node scripts/healthcheck.mjs --quiet    只输出一行结论（给定时播报用）
   检查项：
     1. Supabase REST 可达（/rest/v1/）
     2. 演示数据在位：至少 4 条足迹（阿柚 2 + Kevin 1 + 周周 1）、评论 / 点赞 / 收藏 / 关注 / 私信 各 ≥ 1
     3. 演示照片可公开访问（HTTP 200）
     4. Auth 配置：Confirm email 已关闭（mailer_autoconfirm = true，注册不会再发信退信）
     5. 站点配置：js/config.js 里 supabaseUrl / supabaseAnonKey 存在
   不需要任何登录凭据（只用前端公开的 publishable key 读公开数据）。
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const quiet = process.argv.includes("--quiet");

const cfg = fs.readFileSync(path.join(ROOT, "js", "config.js"), "utf8");
const SB = (cfg.match(/supabaseUrl:\s*"([^"]+)"/) || [])[1];
const KEY = (cfg.match(/supabaseAnonKey:\s*"([^"]+)"/) || [])[1];

const checks = [];
function add(name, ok, detail) { checks.push({ name, ok: !!ok, detail: String(detail ?? "") }); }

const H = { apikey: KEY, Authorization: "Bearer " + KEY };

async function get(url, tries = 3, timeout = 25000, headers = H) {
  let lastErr = "";
  for (let i = 0; i < tries; i++) {
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), timeout);
    try {
      const r = await fetch(url, { signal: ac.signal, headers });
      clearTimeout(tm);
      const text = await r.text();
      return { status: r.status, text };
    } catch (e) { clearTimeout(tm); lastErr = String(e && e.message || e); }
  }
  return { status: 0, text: "", err: lastErr };
}

async function main() {
  if (!SB || !KEY) {
    add("配置读取", false, "js/config.js 缺少 supabaseUrl / supabaseAnonKey");
    return finish();
  }
  add("配置读取", true, SB);

  /* 1. REST 可达 + 公开表行数（footprints / comments / likes / favorites / follows 匿名可读） */
  const tables = ["footprints", "comments", "likes", "favorites", "follows"];
  const counts = {};
  for (const t of tables) {
    const r = await get(SB + "/rest/v1/" + t + "?select=id");
    let n = -1;
    if (r.status === 200) { try { const j = JSON.parse(r.text); n = Array.isArray(j) ? j.length : -1; } catch (e) { n = -1; } }
    counts[t] = n;
  }
  add("REST 可达 / 5 张公开表可读", Object.values(counts).every((n) => n >= 0), JSON.stringify(counts));

  /* 1b. 受 RLS 保护的表：messages / profiles 匿名不可读（401 或空数组），符合安全设计 */
  const priv = {};
  for (const t of ["messages", "profiles"]) {
    const r = await get(SB + "/rest/v1/" + t + "?select=id");
    let readable = false;
    if (r.status === 200) { try { const j = JSON.parse(r.text); readable = Array.isArray(j) && j.length > 0; } catch (e) {} }
    priv[t] = r.status + (readable ? " 可读(异常)" : " 匿名不可读");
  }
  add("messages / profiles 受 RLS 保护（匿名不可读）", Object.values(priv).every((v) => !v.includes("异常")), JSON.stringify(priv));

  /* 2. 演示数据在位（公开表 + 至少 1 条未读私信由前端登录阿柚后可见，这里只校验公开表） */
  const need = { footprints: 4, comments: 3, likes: 3, favorites: 2, follows: 3 };
  const bad = Object.entries(need).filter(([t, min]) => counts[t] < min).map(([t, min]) => t + "=" + counts[t] + "(应≥" + min + ")");
  add("演示数据在位", bad.length === 0, bad.length ? bad.join(" ") : "ok");

  /* 3. 足迹内容（按昵称/地标） */
  const fr = await get(SB + "/rest/v1/footprints?select=id,nickname,landmark_id,photo_url&order=created_at");
  let rows = [];
  try { const j = JSON.parse(fr.text); rows = Array.isArray(j) ? j : []; } catch (e) { rows = []; }
  const want = ["阿柚|great-wall", "阿柚|eiffel", "Kevin|fuji", "周周|forbidden-city"];
  const have = new Set(rows.map((r) => r.nickname + "|" + r.landmark_id));
  const missing = want.filter((w) => !have.has(w));
  add("演示足迹（阿柚×2 / Kevin / 周周）", missing.length === 0, missing.length ? "缺少 " + missing.join(" ") : "4 条齐全");

  /* 4. 照片可公开访问 */
  const photo = (rows[0] && rows[0].photo_url) || "";
  let pOk = false, pDetail = "无 photo_url";
  if (photo) {
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), 25000);
    try { const r = await fetch(photo, { signal: ac.signal }); clearTimeout(tm); pOk = r.status === 200; pDetail = "HTTP " + r.status + " " + (r.headers.get("content-length") || "") + "B"; }
    catch (e) { clearTimeout(tm); pDetail = String(e && e.message || e); }
  }
  add("演示照片可公开访问", pOk, pDetail);

  /* 5. Auth 配置：Confirm email 是否关闭（只带 apikey，不带 Bearer） */
  const ar = await get(SB + "/auth/v1/settings", 3, 25000, { apikey: KEY });
  let autoconfirm = null, authOk = false;
  if (ar.status === 200) { try { const j = JSON.parse(ar.text); autoconfirm = j.mailer_autoconfirm; authOk = autoconfirm === true; } catch (e) {} }
  add("Confirm email 已关闭（注册不发信）", authOk, autoconfirm === null ? "读取失败 status=" + ar.status : "mailer_autoconfirm=" + autoconfirm);

  return finish();
}

function finish() {
  const failed = checks.filter((c) => !c.ok);
  const allOk = failed.length === 0;
  if (quiet) {
    console.log((allOk ? "巡检正常 ✔ " : "巡检异常 ✘ ") + new Date().toLocaleString("zh-CN", { hour12: false }) + (failed.length ? " · " + failed.map((f) => f.name + "(" + f.detail + ")").join("; ") : " · " + checks.length + " 项全过"));
  } else {
    console.log("\n==== 世界足迹 · 云端巡检  " + new Date().toLocaleString("zh-CN", { hour12: false }) + " ====\n");
    for (const c of checks) console.log((c.ok ? "✔ " : "✘ ") + c.name + "  —  " + c.detail);
    console.log("\n" + (allOk ? "结论：全部正常 ✔" : "结论：有 " + failed.length + " 项异常 ✘（请检查 Supabase 项目状态 / 演示数据是否被清理）") + "\n");
  }
  process.exit(allOk ? 0 : 1);
}

main().catch((e) => { add("巡检脚本异常", false, String(e && e.stack || e).slice(0, 300)); finish(); });