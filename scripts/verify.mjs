#!/usr/bin/env node
/* ============================================================
   世界足迹 · 一键验收（工作流第 ① 层）
   用法：
     node scripts/verify.mjs              语法检查（51 项：js 44 + data 7）+ 本地 E2E（559 项 = 551 既有 + 8 项 v3.44 扩展馆藏 · 四至档案，含 §12 v3.7–v3.8 攻略导航 23 项、§16 跨年接力 13 项、§17 印章工坊 12 项、§18 前人便签 13 项、§19 足迹盲盒 11 项、§20 世界邮票 12 项、§21 那年今日 14 项、§22 v3.8 单站攻略页 10 项、§23 v3.9 攻略海报 7 项、§24 v3.10 同路人双色平行地图 8 项、§25 v3.12 昼夜地球 7 项、§26 v3.13 环球巡游 6 项、§27 v3.14 环球航迹 6 项、§28 v3.15 金环星图与 36 站 6 项、§29 v3.16 云海落印与 36 站跨年接力 6 项、§30 v3.17 昼夜双生 · 环球印卷 6 项、§31 v3.18 白昼清晖 · 日下金轮 6 项、§32 v3.18 对标落地 · 光柱贴地与控件质感 6 项、§33 v3.18 全站进化 · 攻略速查 4 项、§34 v3.19 图鉴排序 × 收藏 7 项、§35 v3.19 我的时区零点倒计时 6 项、§36 v3.20 足迹墙筛选 × 时间 × 懒加载 7 项、§37 v3.20 印章工坊四套主题 6 项、§38 v3.21 护照成就分享 + 印章托盘随主题 7 项、§39 v3.21 世界节日日历 7 项、§40 v3.22 无障碍与弹层收口 7 项、§41 v3.22 移动端快捷导航与资源口径 7 项、§42 v3.23 时间线筛选 3 项、§43 v3.23 时间信分组提醒 3 项、§44 v3.23 年鉴海报 2 项、§45 v3.23 文案收口与锁计数守恒 2 项、§46 v3.24 同路人 2.0 7 项、§47 v3.24 锁计数统一 6 项、§48 v3.25 地图质感 5 项、§49 v3.25 P2 收口 5 项、§50 v3.26 细节打磨 6 项、§51 v3.27 心事气象台 8 项、§52 v3.28 地标编年史 8 项、§53 v3.29 年鉴小卡 8 项、§54 v3.30 旅人成分 8 项、§55 v3.31 足迹年历 8 项、§56 v3.32 世界年鉴 8 项、§57 v3.33 世界之最 8 项、§58 v3.34 地标冷知识 8 项、§59 v3.35 地标扩充 8 项、§60 v3.36 快捷入搜 8 项、§61 v3.37 扩展馆藏筛选 8 项、§62 v3.38 馆藏排序与手气 8 项、§63 v3.39 馆藏详情 8 项、§64 v3.40 同洲联动 8 项、§65 v3.41 馆藏徽记 8 项、§66 v3.42 全站 P2 收口 8 项、§67 v3.43 扩展馆藏 · 经纬图鉴 8 项、§68 v3.44 扩展馆藏 · 四至档案 8 项）
     node scripts/verify.mjs --cloud      再加 云端 E2E（79 项）
     node scripts/verify.mjs --syntax     只做语法检查（最快，<2 秒）
     node scripts/verify.mjs --json       额外输出机器可读摘要
   退出码：0 = 全部通过；1 = 有失败
   说明：
     · 本地 E2E 用「拦截 supabase.js」强制本地演示模式，不碰云端数据；
     · 云端 E2E 会用 footprint.tester1 / tester2 两个 QA 账号写/删测试数据，
       跑完云端会残留 [QA] 私信（messages 表没有 DELETE 策略，属预期），
       清理 SQL 见 docs/回归报告-找茬.md；
     · 需要 .qa/node_modules（playwright-core）与本机 Edge 浏览器。
   ============================================================ */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const argv = process.argv.slice(2);
const withCloud = argv.includes("--cloud");
const onlySyntax = argv.includes("--syntax");
const asJson = argv.includes("--json");

const C = { reset: "\x1b[0m", red: "\x1b[31m", green: "\x1b[32m", yellow: "\x1b[33m", cyan: "\x1b[36m", dim: "\x1b[2m" };
const paint = (c, s) => (process.stdout.isTTY ? c + s + C.reset : s);
const stamp = () => new Date().toLocaleString("zh-CN", { hour12: false });

const steps = [];

/* ---------- 1. 语法检查：js/ + data/ 下所有 .js ---------- */
function syntaxCheck() {
  const dirs = ["js", "data"];
  const files = [];
  for (const d of dirs) {
    const abs = path.join(ROOT, d);
    if (!fs.existsSync(abs)) continue;
    for (const f of fs.readdirSync(abs)) {
      if (f.endsWith(".js")) files.push(path.join(abs, f));
    }
  }
  const bad = [];
  for (const f of files) {
    const r = spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
    if (r.status !== 0) bad.push(path.relative(ROOT, f) + " :: " + String(r.stderr || "").split("\n").slice(0, 3).join(" ").trim());
  }
  return { name: "语法检查（js + data）", total: files.length, ok: files.length - bad.length, bad };
}

/* ---------- 2. 本地 E2E（495 项 = 487 既有 + §60 v3.36 快捷入搜 8 项，含 v2.5 §11 / v2.6–v3.7 §12（大洲入口→大洲页→单站页真链接→速览弹层 23 项）/ v2.7 §13 / v2.8 §14 / v2.9 §15 / v3.1 §16 / v3.2 §17 / v3.3 §18 / v3.4 §19 / v3.5 §20 / v3.6 §21 / v3.8 §22 单站攻略页 10 项 / v3.9 §23 攻略海报 7 项 / v3.10 §24 同路人双色平行地图 8 项 / v3.12 §25 昼夜地球 7 项 / v3.13 §26 环球巡游 6 项 / v3.14 §27 环球航迹 6 项 / v3.15 §28 金环星图与 36 站 6 项 / v3.16 §29 云海落印与 36 站跨年接力 6 项 / v3.17 §30 昼夜双生 · 环球印卷 6 项 / v3.18 §31 白昼清晖 · 日下金轮 6 项 / v3.18 §32 对标落地 · 光柱贴地与控件质感 6 项 / v3.18 §33 全站进化 · 攻略速查 4 项 / v3.19 §34 图鉴排序 × 收藏 7 项 / v3.19 §35 我的时区零点倒计时 6 项 / v3.20 §36 足迹墙筛选 × 时间 × 懒加载 7 项 / v3.20 §37 印章工坊四套主题 6 项 / v3.21 §38 护照成就分享 + 印章托盘随主题 7 项 / v3.21 §39 世界节日日历 7 项 / v3.22 §40 无障碍与弹层收口 7 项 / v3.22 §41 移动端快捷导航与资源口径 7 项 / v3.23 §42 时间线筛选 3 项 / v3.23 §43 时间信分组提醒 3 项 / v3.23 §44 年鉴海报 2 项 / v3.23 §45 文案收口与锁计数守恒 2 项 / v3.24 §46 同路人 2.0 7 项 / v3.24 §47 锁计数统一 6 项 / v3.25 §48 地图质感 5 项 / v3.25 §49 P2 收口 5 项 / v3.26 §50 细节打磨 6 项 / v3.27 §51 心事气象台 8 项 / v3.28 §52 地标编年史 8 项 / v3.29 §53 年鉴小卡 8 项 / v3.30 §54 旅人成分 8 项 / v3.31 §55 足迹年历 8 项 / v3.32 §56 世界年鉴 8 项 / v3.33 §57 世界之最 8 项 / v3.34 §58 地标冷知识 8 项 / v3.35 §59 地标扩充 8 项） ---------- */
function runLocal() {
  const script = path.join(ROOT, ".qa", "e2e-v2-local.js");
  if (!fs.existsSync(script)) return { name: "本地 E2E", available: false, why: "缺少 .qa/e2e-v2-local.js" };
  const r = spawnSync(process.execPath, [script], { cwd: path.join(ROOT, ".qa"), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const out = String(r.stdout || "") + "\n" + String(r.stderr || "");
  const pass = Number((out.match(/"pass":\s*(\d+)/) || [])[1] || -1);
  const total = Number((out.match(/"total":\s*(\d+)/) || [])[1] || -1);
  const errBlock = (out.match(/"errors":\s*\[([\s\S]*?)\n\s*\]/) || [])[1] || "";
  const errorCount = errBlock.trim() ? (errBlock.match(/"/g) || []).length / 2 : 0;
  const abort = (out.match(/"error":\s*"([^"]*)"/) || [])[1] || "";
  const ok = r.status === 0 && total > 0 && pass === total && errorCount === 0 && !abort;
  const failedIds = [];
  const re = /"([^"]+)":\s*\{\s*"ok":\s*false/g;
  let m;
  while ((m = re.exec(out))) failedIds.push(m[1]);
  return { name: "本地 E2E（.qa/e2e-v2-local.js）", available: true, ok, pass, total, errorCount, failedIds, abort, exit: r.status };
}

/* ---------- 3. 云端 E2E（79 项，可选） ---------- */
function runCloud() {
  const script = path.join(ROOT, ".qa", "e2e-v2-cloud.js");
  if (!fs.existsSync(script)) return { name: "云端 E2E", available: false, why: "缺少 .qa/e2e-v2-cloud.js" };
  const r = spawnSync(process.execPath, [script], { cwd: path.join(ROOT, ".qa"), encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
  const out = String(r.stdout || "") + "\n" + String(r.stderr || "");
  const m = out.match(/SUMMARY:\s*PASS\s+(\d+)\s*\/\s*FAIL\s+(\d+)\s*\/\s*SKIP\s+(\d+)\s*\/\s*TOTAL\s+(\d+)/);
  const pass = m ? Number(m[1]) : -1, fail = m ? Number(m[2]) : -1, skip = m ? Number(m[3]) : -1, total = m ? Number(m[4]) : -1;
  const failedIds = [];
  for (const line of out.split("\n")) {
    if (line.startsWith("FAIL ")) failedIds.push(line.slice(0, 160));
  }
  const ok = r.status === 0 && fail === 0 && pass > 0;
  return { name: "云端 E2E（.qa/e2e-v2-cloud.js）", available: true, ok, pass, fail, skip, total, failedIds, exit: r.status };
}

/* ---------- 执行 ---------- */
console.log(paint(C.cyan, "\n==== 世界足迹 · 一键验收  " + stamp() + " ====\n"));

const s1 = syntaxCheck();
steps.push({ key: "syntax", ...s1 });
console.log((s1.bad.length === 0 ? paint(C.green, "✔") : paint(C.red, "✘")) + " 语法检查：" + s1.ok + "/" + s1.total + (s1.bad.length ? "\n    " + s1.bad.join("\n    ") : ""));

if (!onlySyntax) {
  process.stdout.write(paint(C.dim, "… 正在跑本地 E2E（约 3–4 分钟）\n"));
  const s2 = runLocal();
  steps.push({ key: "local", ...s2 });
  if (!s2.available) console.log(paint(C.yellow, "–") + " " + s2.name + "：" + s2.why);
  else {
    console.log((s2.ok ? paint(C.green, "✔") : paint(C.red, "✘")) + " 本地 E2E：" + s2.pass + "/" + s2.total + "，控制台错误 " + s2.errorCount + (s2.failedIds.length ? "\n    失败：" + s2.failedIds.join(" | ") : "") + (s2.abort ? "\n    中断：" + s2.abort : ""));
  }

  if (withCloud) {
    process.stdout.write(paint(C.dim, "… 正在跑云端 E2E（约 3–5 分钟，会写/删测试数据）\n"));
    const s3 = runCloud();
    steps.push({ key: "cloud", ...s3 });
    if (!s3.available) console.log(paint(C.yellow, "–") + " " + s3.name + "：" + s3.why);
    else {
      console.log((s3.ok ? paint(C.green, "✔") : paint(C.red, "✘")) + " 云端 E2E：PASS " + s3.pass + " / FAIL " + s3.fail + " / SKIP " + s3.skip + " / TOTAL " + s3.total + (s3.failedIds.length ? "\n    " + s3.failedIds.join("\n    ") : ""));
      console.log(paint(C.yellow, "  提醒：云端 E2E 会留下 [QA] 私信，跑完请在 Supabase SQL Editor 执行： delete from public.messages where content like '[QA]%';"));
    }
  }
}

const ran = steps.filter((s) => s.available !== false);
const allOk = ran.every((s) => s.ok);
const failCount = ran.filter((s) => !s.ok).length;

console.log("\n" + (allOk ? paint(C.green, "==== 验收结论：全部通过 ✔ ====") : paint(C.red, "==== 验收结论：" + failCount + " 项未通过 ✘ ====")) + "   " + stamp() + "\n");

if (asJson) {
  console.log(JSON.stringify({ at: new Date().toISOString(), allOk, steps }, null, 2));
}
process.exit(allOk ? 0 : 1);