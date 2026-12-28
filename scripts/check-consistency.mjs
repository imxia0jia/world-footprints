#!/usr/bin/env node
/* ============================================================
   世界足迹 · 口径一致性只读检查（v3.22 阿码）
   用法：
     node scripts/check-consistency.mjs        文本输出，退出码 0=无硬失败 1=有硬失败
     node scripts/check-consistency.mjs --json 机器可读摘要
   纯 Node、无外网、不启动浏览器、不写文件；不接入 verify.mjs 业务 E2E。
   硬失败（FAIL，阻塞）：文件计数不符 / E2E 条数不符 / README 引用的 docs 文件缺失 /
     占位 hash/TBD / html 引用的 js/data 不存在。
   告警（WARN，不阻塞）：docs 版本文档未被 README 引用、js 未被引用、README 历史 E2E 分母口径。
   豁免：DEM applied=0 在 E2E 沙箱属豁免项，不计失败。
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const argv = process.argv.slice(2);
const asJson = argv.includes("--json");

const results = [];
// warn=true 表示告警，不阻塞退出码
const add = (section, pass, expectation, actual, location, note, warn) =>
  results.push({ section, pass: !!pass, warn: !!warn, expectation, actual, location, note: note || "" });

function readText(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
}
function listJs(dir) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs).filter((f) => f.endsWith(".js"));
}

/* ---------- 1. 文件计数（硬失败） ---------- */
function checkFileCount() {
  const verify = readText("scripts/verify.mjs") || "";
  const js = listJs("js");
  const data = listJs("data");
  const total = js.length + data.length;
  const m = verify.match(/(\d+)\s*项：\s*js\s*(\d+)\s*\+\s*data\s*(\d+)/);
  if (!m) {
    add("文件计数", false, "头注释含「N 项：js J + data D」", "未解析到声明", "scripts/verify.mjs");
    return;
  }
  const [, dTotal, dJs, dData] = m.map((x) => x);
  const expect = { total: Number(dTotal), js: Number(dJs), data: Number(dData) };
  const actual = { total, js: js.length, data: data.length };
  add("文件计数", actual.total === expect.total && actual.js === expect.js && actual.data === expect.data,
    `js ${expect.js} + data ${expect.data} = ${expect.total}`,
    `js ${actual.js} + data ${actual.data} = ${actual.total}`, "scripts/verify.mjs 头注释");
}

/* ---------- 2. 本地 E2E ---------- */
/* 运行时总数：取最新一份 .qa/verify-r*.json 内嵌 JSON 的 local 步 total；找不到退回静态行首计数并告警 */
function runtimeE2ETotal() {
  const dir = path.join(ROOT, ".qa");
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir)
    .filter((f) => /^verify-r.*\.json$/.test(f))
    .map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const { f } of files) {
    const txt = fs.readFileSync(path.join(dir, f), "utf8");
    const start = txt.indexOf("{");
    if (start < 0) continue;
    let depth = 0, end = -1, inStr = false, esc = false;
    for (let i = start; i < txt.length; i++) {
      const ch = txt[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}") { depth--; if (depth === 0) { end = i + 1; break; } }
    }
    if (end < 0) continue;
    try {
      const j = JSON.parse(txt.slice(start, end));
      const st = (j.steps || []).find((s) => s.key === "local");
      if (st && typeof st.total === "number") return { total: st.total, file: f };
    } catch (e) { /* 下一份 */ }
  }
  return null;
}

function checkE2E() {
  const verify = readText("scripts/verify.mjs") || "";
  const e2e = readText(".qa/e2e-v2-local.js");
  if (!e2e) {
    add("本地 E2E", false, ".qa/e2e-v2-local.js 存在", "文件缺失", ".qa/e2e-v2-local.js");
    return;
  }
  /* 静态计数：只数行首 ok(，mock 模板 / 循环生成里的 ok( 不计入 */
  const staticOk = (e2e.match(/^\s*ok\(/gm) || []).length;
  const rt = runtimeE2ETotal();
  const baseline = rt ? rt.total : staticOk;
  const noRuntime = !rt;

  const totalM = verify.match(/本地\s*E2E（\s*(\d+)\s*项/);
  if (totalM) {
    const declared = Number(totalM[1]);
    add("本地 E2E", baseline === declared, `本地 E2E ${declared} 项`,
      `运行时 ${baseline} 项（${rt ? rt.file : "无运行时日志，退回静态行首 " + staticOk}）`,
      "scripts/verify.mjs 头注释",
      noRuntime ? "未找到运行时验收日志，按静态行首计数比对，差异仅告警不阻塞" : "运行时总数为准",
      noRuntime);
  } else {
    add("本地 E2E", false, "头注释声明本地 E2E 总数", "未解析到声明", "scripts/verify.mjs");
  }

  // 各 § 段内条数：行首 ok("N.M 前缀统计，与头注释 §N … M 项 对齐
  const sectionCount = {};
  const labelRe = /^\s*ok\(\s*"(\d+)\.(\d+)[^"]*"/gm;
  let lm;
  while ((lm = labelRe.exec(e2e))) {
    const sec = lm[1];
    sectionCount[sec] = (sectionCount[sec] || 0) + 1;
  }
  const declaredSec = {};
  const headParts = verify.split(/§(\d+)/).slice(1);
  for (let i = 0; i + 1 < headParts.length; i += 2) {
    const sec = headParts[i];
    const seg = headParts[i + 1];
    const mm = seg.match(/(\d+)\s*项/);
    if (mm) declaredSec[sec] = Number(mm[1]);
  }
  for (const sec of Object.keys(declaredSec).sort((a, b) => Number(a) - Number(b))) {
    const actual = sectionCount[sec] || 0;
    add("本地 E2E", actual === declaredSec[sec], `§${sec} ${declaredSec[sec]} 条`, `实测 ${actual} 条`, ".qa/e2e-v2-local.js");
  }

  // README 历史 E2E 分母口径（告警，不阻塞）
  const readme = readText("README.md");
  if (readme) {
    const totals = [];
    const rmRe = /本地\s*E2E\s*\*\*(\d+)\/(\d+)\*\*/g;
    let rm;
    while ((rm = rmRe.exec(readme))) totals.push(Number(rm[2]));
    if (totals.length) {
      const latest = Math.max(...totals);
      add("本地 E2E", latest === baseline, `README 最新 E2E 分母 ${baseline}`, `README 出现最大分母 ${latest}`, "README.md",
        "历史版本条目分母不参与判定，仅核对最新口径", true);
    }
  }
}

/* ---------- 3. docs / README ---------- */
function checkDocs() {
  const readme = readText("README.md");
  if (!readme) {
    add("docs 索引", false, "README.md 存在", "文件缺失", "README.md");
    return;
  }
  // README 引用的 docs/*.md 必须存在（硬失败）
  const refRe = /docs\/([A-Za-z0-9_\-\u4e00-\u9fa5]+\.md)/g;
  const refs = new Set();
  let rm;
  while ((rm = refRe.exec(readme))) refs.add(rm[1]);
  const docsDir = path.join(ROOT, "docs");
  const existing = fs.existsSync(docsDir) ? new Set(fs.readdirSync(docsDir)) : new Set();
  for (const ref of [...refs].sort()) {
    add("docs 索引", existing.has(ref), `docs/${ref} 存在`, existing.has(ref) ? "存在" : "缺失", "README.md");
  }

  // docs 下版本交付文档未被 README 引用（告警，不阻塞）
  if (fs.existsSync(docsDir)) {
    for (const f of fs.readdirSync(docsDir)) {
      if (!/\.md$/.test(f)) continue;
      if (!/-v[23]\..*\.md$/.test(f)) continue;
      add("docs 索引", readme.includes(f), `README 引用 docs/${f}`, readme.includes(f) ? "已引用" : "未引用", "docs/", "", true);
    }
  }

  // 占位 hash / TBD：按行扫描，豁免 supabase 示例配置行（含 supabaseUrl / supabaseAnonKey / sb_publishable / supabase.co）
  // 只认真正占位：<hash> / TBD / 待补 / 引号内 ≥7 位 x；No.xxxx 这类标签模板与合法长串不误报
  const sampleLine = /supabaseUrl|supabaseAnonKey|sb_publishable|supabase\.co/i;
  const phRe = /<hash>|\bTBD\b|待补|"[xX]{7,}"/g;
  const placeholders = [];
  readme.split(/\r?\n/).forEach((line) => {
    if (sampleLine.test(line)) return;
    let pm;
    phRe.lastIndex = 0;
    while ((pm = phRe.exec(line))) placeholders.push(pm[0]);
  });
  add("docs 索引", placeholders.length === 0, "无 <hash>/TBD/待补/占位长串",
    placeholders.length ? `发现：${[...new Set(placeholders)].join(", ")}` : "无", "README.md",
    "supabase 示例配置行内的 xxxxxxxx 已豁免");
}

/* ---------- 4. 脚本挂载 ---------- */
function checkMount() {
  const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));
  const referenced = new Set();
  const missingRefs = [];
  const srcRe = /<script[^>]*src="([^"]+)"/g;
  for (const h of htmlFiles) {
    const txt = fs.readFileSync(path.join(ROOT, h), "utf8");
    let sm;
    while ((sm = srcRe.exec(txt))) {
      const src = sm[1];
      if (!/^(js|data)\//.test(src)) continue; // vendor / 外链跳过
      referenced.add(src);
      if (!fs.existsSync(path.join(ROOT, src))) missingRefs.push(`${h} → ${src}`);
    }
  }
  // html 引用不存在的脚本（硬失败）
  for (const m of missingRefs) add("脚本挂载", false, "html 引用的脚本文件存在", "缺失", m);

  // js/data 未被引用（告警，不阻塞）
  const owned = [...listJs("js").map((f) => "js/" + f), ...listJs("data").map((f) => "data/" + f)];
  const unreferenced = owned.filter((f) => !referenced.has(f));
  for (const f of unreferenced) add("脚本挂载", false, `${f} 被至少 1 个 html 引用`, "未被引用", f, "", true);

  if (missingRefs.length === 0 && unreferenced.length === 0) {
    add("脚本挂载", true, "全部 js/data 被引用且引用均存在", `${referenced.size} 个脚本被引用`, "*.html");
  }
}

/* ---------- 5. 豁免说明 ---------- */
function checkExemption() {
  add("豁免", true, "DEM applied=0 在 E2E 沙箱属豁免项", "已登记，不计失败", "map3d 地形 DEM",
    "沙箱拦截 DEM 瓦片，applied 恒 0 仅校验形状；线上地形由独立冒烟覆盖");
}

checkFileCount();
checkE2E();
checkDocs();
checkMount();
checkExemption();

const hardFail = results.filter((r) => !r.pass && !r.warn);
const warns = results.filter((r) => !r.pass && r.warn);
const pass = results.filter((r) => r.pass).length;
const fail = hardFail.length;
const sections = [...new Set(results.map((r) => r.section))];

if (asJson) {
  console.log(JSON.stringify({ pass, fail, warn: warns.length, exit: fail === 0 ? 0 : 1, results }, null, 2));
} else {
  const C = { reset: "\x1b[0m", red: "\x1b[31m", green: "\x1b[32m", yellow: "\x1b[33m", dim: "\x1b[2m" };
  const paint = (c, s) => (process.stdout.isTTY ? c + s + C.reset : s);
  for (const sec of sections) {
    console.log(paint(C.cyan, `\n## ${sec}`));
    for (const r of results.filter((x) => x.section === sec)) {
      const tag = r.pass ? paint(C.green, "PASS")
        : r.warn ? paint(C.yellow, "WARN") : paint(C.red, "FAIL");
      console.log(`  ${tag} 期望：${r.expectation} ｜ 实测：${r.actual} ｜ 位置：${r.location}${r.note ? " ｜ " + paint(C.dim, r.note) : ""}`);
    }
  }
  console.log(`\n总结：${paint(C.green, `PASS ${pass}`)} / ${paint(C.red, `FAIL ${fail}`)} / ${paint(C.yellow, `WARN ${warns.length}`)}`);
}

process.exit(fail === 0 ? 0 : 1);
