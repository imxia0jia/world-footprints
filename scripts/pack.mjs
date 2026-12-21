#!/usr/bin/env node
/* ============================================================
   世界足迹 · 一键打包 / 同步桌面副本（工作流第 ② 层）
   用法：
     node scripts/pack.mjs                   生成 ../世界足迹-期末作业.zip
     node scripts/pack.mjs --sync-desktop    同时把干净副本同步到 桌面\世界足迹
     node scripts/pack.mjs --no-zip          只同步桌面，不重打 zip
   打包排除：.qa / scripts / .git / node_modules / *.zip
   （.qa 是开发自测脚本，体积大且含测试账号信息，不进提交包；
      scripts 是开发用的自动化脚本，同样不进提交包。）
   ============================================================ */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PARENT = path.resolve(ROOT, "..");
const outZip = path.join(PARENT, "世界足迹-期末作业.zip");
const desktopDir = path.join(os.homedir(), "Desktop", "世界足迹");

const argv = process.argv.slice(2);
const syncDesktop = argv.includes("--sync-desktop");
const noZip = argv.includes("--no-zip");

const EXCLUDE_TOP = new Set([".qa", "scripts", ".git", "node_modules", ".vscode", ".idea"]);

function listTop() {
  return fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => !EXCLUDE_TOP.has(d.name) && !d.name.endsWith(".zip"))
    .map((d) => d.name);
}

function dirSize(abs) {
  let total = 0;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const p = path.join(abs, e.name);
    if (e.isDirectory()) total += dirSize(p);
    else total += fs.statSync(p).size;
  }
  return total;
}

function countFiles(abs) {
  let n = 0;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    n += e.isDirectory() ? countFiles(path.join(abs, e.name)) : 1;
  }
  return n;
}

function makeZip() {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "wf-pack-"));
  const items = listTop();
  for (const name of items) {
    fs.cpSync(path.join(ROOT, name), path.join(stage, name), { recursive: true });
  }
  if (fs.existsSync(outZip)) fs.rmSync(outZip);
  const r = spawnSync("tar.exe", ["-a", "-cf", outZip, "-C", stage, "."], { encoding: "utf8" });
  fs.rmSync(stage, { recursive: true, force: true });
  if (r.status !== 0 || !fs.existsSync(outZip)) {
    console.error("打包失败：" + String(r.stderr || r.error || "").slice(0, 500));
    process.exitCode = 1;
    return null;
  }
  const list = spawnSync("tar.exe", ["-tf", outZip], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  const entries = String(list.stdout || "").split(/\r?\n/).filter(Boolean);
  const leaked = entries.filter((e) => /^\.\/(\.qa|scripts)(\/|$)/.test(e));
  const mb = (fs.statSync(outZip).size / 1024 / 1024).toFixed(2);
  console.log("📦 " + outZip);
  console.log("   大小 " + mb + " MB · 文件 " + entries.filter((e) => !e.endsWith("/")).length + " 个 · 顶层：" + items.join("、"));
  console.log("   泄漏检查（.qa / scripts 不应出现）：" + (leaked.length === 0 ? "通过 ✔" : "发现 " + leaked.length + " 项 ✘"));
  if (leaked.length) process.exitCode = 1;
  return { entries: entries.length, mb };
}

function syncToDesktop() {
  /* robocopy：/MIR 镜像同步（桌面副本是我们自己维护的干净副本）/XD 排除目录 /XF 排除 zip */
  const args = [ROOT, desktopDir, "/MIR", "/XD", ".qa", "scripts", "node_modules", ".git", "/XF", "*.zip", "/NFL", "/NDL", "/NJH", "/NJS", "/NP"];
  const r = spawnSync("robocopy.exe", args, { encoding: "utf8" });
  /* robocopy 退出码 0–7 均为成功 */
  const ok = r.status !== null && r.status < 8;
  console.log((ok ? "🖥  " : "✘  ") + "桌面副本已同步 → " + desktopDir + "（robocopy exit=" + r.status + "）");
  if (!ok) {
    console.error(String(r.stdout || "").slice(-500) + String(r.stderr || "").slice(-300));
    process.exitCode = 1;
  }
  /* 为了防止桌面副本里残留 .qa 之类的旧目录，再兜底检查一次 */
  for (const bad of [".qa", "scripts"]) {
    const p = path.join(desktopDir, bad);
    if (fs.existsSync(p)) { fs.rmSync(p, { recursive: true, force: true }); console.log("   已清理桌面副本里的 " + bad + "/"); }
  }
  console.log("   桌面副本文件数：" + countFiles(desktopDir) + " · 体积 " + (dirSize(desktopDir) / 1024 / 1024).toFixed(2) + " MB");
}

if (noZip) {
  console.log("（--no-zip：跳过打 zip）");
} else {
  makeZip();
}
if (syncDesktop) syncToDesktop();
if (!noZip && !syncDesktop) console.log("\n提示：加 --sync-desktop 可同时同步桌面副本。");