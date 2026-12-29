/* ============================================================
   世界足迹 · 印章工坊（v3.2，js/seal.js）
   window.WFSeal = { state, sealsData, charIndex, rowsFor, parseSeal,
                     toQuery, info, pick, undo, clear, removeAt, copyLink,
                     drawPoster, generate, openPoster, render, init }
   ------------------------------------------------------------
   · 36 枚汉字印章来自 window.LANDMARKS（「塔」同时属于吉萨金字塔与埃菲尔铁塔）
   · 挑 2–7 枚章拼句：可重复选、点印面上的章取下、实时同步 ?seal=
   · 海报纯 Canvas 绘制：方形 1080×1080 / 竖版 750×1334，离线可生成
   · 不读不写任何数据表，不污染护照集章进度；数据缺失时降级为空态
   ============================================================ */
window.WFSeal = (function () {
  "use strict";

  var LIMIT = 7;
  var MIN = 2;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var SANS = '"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';
  var TILTS = [-3, 2, -1.5, 3, -2, 1.5, -2.5];

  var SEAL_THEMES = [
    {
      id: "cinnabar", name: "朱砂 · 宣纸",
      paperTop: "#f8f3e7", paperBottom: "#f1e9d8", paperDot: "rgba(160,132,84,0.07)",
      border1: "rgba(160,132,84,0.7)", border2: "rgba(160,132,84,0.35)",
      line: "rgba(160,132,84,0.45)", lineSoft: "rgba(160,132,84,0.35)",
      accent: "#a08454", title: "#2a241c", legend: "#6f5c43", footer: "#2a241c",
      sealRing: "#b5342a", sealSoft: "rgba(181,52,42,0.5)", sealFace: "rgba(181,52,42,0.06)", sealChar: "#b5342a",
      chipRing: "#b5342a", chipChar: "#b5342a", chipFace: "rgba(181,52,42,0.055)", chipSub: "#8a7554",
      trayRing: "#b5342a", trayChar: "#d4564a", trayFace: "rgba(181,52,42,0.09)", traySoft: "rgba(181,52,42,0.22)",
      btnBorder: "rgba(90,60,30,0.32)", btnBg: "rgba(255,255,255,0.46)", btnColor: "#4a3a26"
    },
    {
      id: "gold", name: "鎏金 · 夜墨",
      paperTop: "#161d2c", paperBottom: "#0e1420", paperDot: "rgba(227,181,106,0.10)",
      border1: "rgba(227,181,106,0.65)", border2: "rgba(227,181,106,0.28)",
      line: "rgba(227,181,106,0.4)", lineSoft: "rgba(227,181,106,0.25)",
      accent: "#e3b56a", title: "#f3e7c8", legend: "#c9b88f", footer: "#f3e7c8",
      sealRing: "#e3b56a", sealSoft: "rgba(227,181,106,0.4)", sealFace: "rgba(227,181,106,0.1)", sealChar: "#f0cd8f",
      chipRing: "#e3b56a", chipChar: "#f0cd8f", chipFace: "rgba(227,181,106,0.1)", chipSub: "#c9b88f",
      trayRing: "#e3b56a", trayChar: "#f0cd8f", trayFace: "rgba(227,181,106,0.1)", traySoft: "rgba(227,181,106,0.4)",
      btnBorder: "rgba(227,181,106,0.35)", btnBg: "rgba(227,181,106,0.08)", btnColor: "#f3e7c8"
    },
    {
      id: "jade", name: "青绿 · 山水",
      paperTop: "#e9f1e7", paperBottom: "#d7e7d6", paperDot: "rgba(47,125,99,0.09)",
      border1: "rgba(47,125,99,0.55)", border2: "rgba(47,125,99,0.25)",
      line: "rgba(47,125,99,0.4)", lineSoft: "rgba(47,125,99,0.25)",
      accent: "#3f7d68", title: "#1f3d34", legend: "#4a6b5e", footer: "#1f3d34",
      sealRing: "#2f7d63", sealSoft: "rgba(47,125,99,0.45)", sealFace: "rgba(47,125,99,0.07)", sealChar: "#2f7d63",
      chipRing: "#2f7d63", chipChar: "#2f7d63", chipFace: "rgba(47,125,99,0.07)", chipSub: "#4a6b5e",
      trayRing: "#2f7d63", trayChar: "#2f7d63", trayFace: "rgba(47,125,99,0.07)", traySoft: "rgba(47,125,99,0.45)",
      btnBorder: "rgba(47,125,99,0.35)", btnBg: "rgba(255,255,255,0.35)", btnColor: "#1f3d34"
    },
    {
      id: "ink", name: "墨拓 · 素纸",
      paperTop: "#f3f2ed", paperBottom: "#e6e4db", paperDot: "rgba(70,68,60,0.08)",
      border1: "rgba(70,68,60,0.5)", border2: "rgba(70,68,60,0.25)",
      line: "rgba(70,68,60,0.35)", lineSoft: "rgba(70,68,60,0.22)",
      accent: "#6b675c", title: "#26241f", legend: "#55524a", footer: "#26241f",
      sealRing: "#2b2b2b", sealSoft: "rgba(43,43,43,0.4)", sealFace: "rgba(43,43,43,0.06)", sealChar: "#2b2b2b",
      chipRing: "#2b2b2b", chipChar: "#2b2b2b", chipFace: "rgba(43,43,43,0.06)", chipSub: "#55524a",
      trayRing: "#6f6a5e", trayChar: "#cfc8b8", trayFace: "rgba(111,106,94,0.14)", traySoft: "rgba(111,106,94,0.32)",
      btnBorder: "rgba(70,68,60,0.3)", btnBg: "rgba(255,255,255,0.4)", btnColor: "#26241f"
    }
  ];

  var state = {
    ready: false,
    seals: [],
    chars: [],
    theme: "cinnabar",
    fromShare: false,
    dropped: 0,
    shareChars: "",
    bound: false,
    modalOpen: false,
    opener: null,
    lastUrl: "",
    lastFile: null,
    lastKind: ""
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  function themeOf(id) {
    for (var i = 0; i < SEAL_THEMES.length; i++) if (SEAL_THEMES[i].id === id) return SEAL_THEMES[i];
    return SEAL_THEMES[0];
  }

  function byId(id) { return document.getElementById(id); }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function toast(msg) {
    if (window.WFUI && window.WFUI.toast) window.WFUI.toast(msg);
  }

  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function setModeBadge() {
    var mode = "local";
    try {
      if (window.WFStore && typeof window.WFStore.init === "function") mode = window.WFStore.init();
    } catch (e) { mode = "local"; }
    var el = byId("modeBadge");
    if (!el) return;
    var cloud = mode === "cloud";
    el.textContent = cloud ? "云端模式" : "本地演示模式";
    el.classList.toggle("is-cloud", cloud);
  }

  /* ============================================================
     一、数据：36 枚印章 / 字 → 地标索引 / 深链解析
     ============================================================ */
  function sealsData() {
    var lms = Array.isArray(window.LANDMARKS) ? window.LANDMARKS : [];
    var out = [];
    for (var i = 0; i < lms.length; i++) {
      var lm = lms[i] || {};
      var ch = Array.from(String(lm.stamp || lm.name || ""))[0] || "";
      if (!lm.id || !ch) continue;
      out.push({
        no: out.length + 1,
        id: String(lm.id),
        char: ch,
        name: lm.name || ch,
        en: lm.en || "",
        country: lm.country || "",
        continent: lm.continent || ""
      });
    }
    return out;
  }

  function charIndex(seals) {
    var list = seals || state.seals || sealsData();
    var idx = {};
    list.forEach(function (s) {
      if (!idx[s.char]) idx[s.char] = [];
      idx[s.char].push(s);
    });
    return idx;
  }

  function parseSeal(raw) {
    var list = state.seals.length ? state.seals : sealsData();
    var idx = charIndex(list);
    var arr = Array.from(String(raw == null ? "" : raw).trim());
    var ids = [], chars = [], dropped = 0;
    for (var i = 0; i < arr.length; i++) {
      var ch = arr[i];
      if (ids.length >= LIMIT) { dropped++; continue; }
      if (!idx[ch]) { dropped++; continue; }
      ids.push(idx[ch][0].id);
      chars.push(ch);
    }
    return { ids: ids, chars: chars, dropped: dropped };
  }

  function charsOf(ids) {
    var map = {};
    state.seals.forEach(function (s) { map[s.id] = s; });
    return (ids || []).map(function (id) { return map[id] ? map[id].char : ""; }).join("");
  }

  function toQuery(ids) {
    return charsOf(ids);
  }

  /* 当前拼句的完整派生信息（纯函数式，不写状态） */
  function info() {
    var map = {};
    state.seals.forEach(function (s) { map[s.id] = s; });
    var items = [];
    state.chars.forEach(function (id, i) {
      var s = map[id];
      if (s) items.push({ idx: i, id: s.id, char: s.char, name: s.name, country: s.country, continent: s.continent });
    });
    var idx = charIndex(state.seals);
    var seen = {}, sources = [];
    items.forEach(function (it) {
      if (seen[it.char]) return;
      seen[it.char] = true;
      sources.push({ char: it.char, seals: (idx[it.char] || []).slice() });
    });
    var count = items.length;
    return {
      ids: items.map(function (x) { return x.id; }),
      items: items,
      chars: items.map(function (x) { return x.char; }),
      text: items.map(function (x) { return x.char; }).join(""),
      count: count,
      remaining: LIMIT - count,
      canPoster: count >= MIN && count <= LIMIT,
      sources: sources
    };
  }

  /* 海报排布：每行几枚 */
  function rowsFor(n, kind) {
    n = Math.max(0, Math.min(LIMIT, parseInt(n, 10) || 0));
    if (!n) return [];
    var sq = { 1: [1], 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3] };
    var vt = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [3, 2, 2] };
    return ((kind === "v" ? vt : sq)[n] || [n]).slice();
  }

  /* ============================================================
     二、拼句操作
     ============================================================ */
  function syncUrl() {
    var q = info().text;
    try {
      var p = new URLSearchParams(location.search);
      if (q) p.set("seal", q); else p.delete("seal");
      var qs = p.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (e) {}
  }

  function announce(msg) {
    var live = byId("swLive");
    if (live) live.textContent = msg;
  }

  function pick(id) {
    if (!state.ready) return { ok: false, reason: "not-ready" };
    if (state.chars.length >= LIMIT) return { ok: false, reason: "limit" };
    var hit = null;
    for (var i = 0; i < state.seals.length; i++) {
      if (state.seals[i].id === String(id)) { hit = state.seals[i]; break; }
    }
    if (!hit) return { ok: false, reason: "unknown" };
    state.chars.push(hit.id);
    state.fromShare = false;
    syncUrl();
    render();
    return { ok: true, id: hit.id, char: hit.char, count: state.chars.length };
  }

  function removeAt(i) {
    if (!state.ready) return false;
    var k = parseInt(i, 10);
    if (isNaN(k) || k < 0 || k >= state.chars.length) return false;
    state.chars.splice(k, 1);
    state.fromShare = false;
    syncUrl();
    render();
    return true;
  }

  function undo() {
    if (!state.ready || !state.chars.length) return false;
    state.chars.pop();
    state.fromShare = false;
    syncUrl();
    render();
    return true;
  }

  function clear() {
    if (!state.ready || !state.chars.length) return false;
    state.chars = [];
    state.fromShare = false;
    syncUrl();
    render();
    return true;
  }

  /* ============================================================
     三、界面渲染
     ============================================================ */
  function hintFor(count) {
    if (count === 0) return "点下面的章，拼一句只有你懂的话（2–7 枚）";
    if (count === 1) return "再选 1 枚，就能成句";
    if (count < LIMIT) return "成句了！可以生成海报，或复制链接发给朋友";
    return "已经 7 枚了：先点印面上的章取下一枚，才能再选";
  }

  function buildTray() {
    var tray = byId("swTray");
    if (!tray) return;
    tray.innerHTML = state.seals.map(function (s) {
      return '<button type="button" class="sw-seal" data-id="' + esc(s.id) + '" data-char="' + esc(s.char) + '" aria-pressed="false" aria-label="' + esc(s.char + " · " + s.name) + '">' +
        '<span class="sw-seal-disc" aria-hidden="true"><b>' + esc(s.char) + "</b></span>" +
        '<span class="sw-seal-name">' + esc(s.name) + "</span>" +
        '<span class="sw-seal-badge" hidden>0</span>' +
        "</button>";
    }).join("");
  }

  function syncTray(counts) {
    var tray = byId("swTray");
    if (!tray) return;
    var btns = tray.querySelectorAll(".sw-seal");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var id = b.getAttribute("data-id");
      var n = counts[id] || 0;
      b.classList.toggle("is-picked", n > 0);
      b.setAttribute("aria-pressed", n > 0 ? "true" : "false");
      var badge = b.querySelector(".sw-seal-badge");
      if (badge) {
        badge.textContent = "×" + n;
        badge.hidden = n === 0;
      }
    }
  }

  function renderCompose(inf) {
    var box = byId("swCompose");
    if (box) {
      box.innerHTML = inf.items.map(function (it, i) {
        var rot = TILTS[i % TILTS.length];
        return '<button type="button" class="sw-chip" data-idx="' + it.idx + '" aria-label="取下第 ' + (i + 1) + " 枚：" + esc(it.char) + '" style="--rot:' + rot + 'deg">' +
          '<span class="sw-chip-seal"><b>' + esc(it.char) + "</b></span>" +
          '<i class="sw-chip-x" aria-hidden="true">×</i>' +
          '<span class="sw-chip-src">' + esc(it.name) + "</span>" +
          "</button>";
      }).join("");
    }
    var empty = byId("swEmpty");
    if (empty) empty.hidden = inf.count > 0;
    var countEl = byId("swCount");
    if (countEl) countEl.textContent = String(inf.count);
    var limitEl = byId("swLimit");
    if (limitEl) limitEl.textContent = String(LIMIT);
    var hint = byId("swComposeHint");
    if (hint) hint.textContent = hintFor(inf.count);
    var paper = byId("swPaper");
    if (paper) paper.classList.toggle("is-ready", inf.count >= MIN);

    var sq = byId("swPosterSq"), vt = byId("swPosterV"), copy = byId("swCopy"), un = byId("swUndo"), cl = byId("swClear");
    if (sq) sq.disabled = !inf.canPoster;
    if (vt) vt.disabled = !inf.canPoster;
    if (copy) copy.disabled = inf.count === 0;
    if (un) un.disabled = inf.count === 0;
    if (cl) cl.disabled = inf.count === 0;
  }

  function renderSources(inf) {
    var list = byId("swSources"), empty = byId("swSrcEmpty");
    if (list) {
      list.innerHTML = inf.sources.map(function (src) {
        var names = src.seals.map(function (s) {
          var tail = [s.country, s.continent].filter(Boolean).join(" · ");
          return "<b>" + esc(s.name) + "</b>" + (tail ? "<small>（" + esc(tail) + "）</small>" : "");
        }).join('<i class="sw-src-slash" aria-hidden="true">/</i>');
        return '<li class="sw-source" data-char="' + esc(src.char) + '">' +
          '<span class="sw-source-seal" aria-hidden="true"><b>' + esc(src.char) + "</b></span>" +
          '<div class="sw-source-main">' +
            '<p class="sw-source-line"><em>' + esc(src.char) + "</em> = " + names + "</p>" +
          "</div>" +
          "</li>";
      }).join("");
    }
    if (empty) empty.hidden = inf.count > 0;
    var samples = byId("swSamples");
    if (samples) samples.hidden = inf.count > 0;
  }

  function useSample(text) {
    if (!state.ready) return false;
    var pr = parseSeal(text);
    if (!pr.ids.length) return false;
    state.chars = pr.ids;
    state.fromShare = false;
    syncUrl();
    render();
    if (window.innerWidth <= 960) {
      var paper = byId("swPaper");
      if (paper && paper.scrollIntoView) {
        try { paper.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" }); } catch (e) {}
      }
    }
    return true;
  }

  function renderShareNote(inf) {
    var note = byId("swShareNote");
    if (!note) return;
    if (!state.fromShare) { note.hidden = true; note.textContent = ""; return; }
    var msg = "";
    var total = state.seals.length || (window.LANDMARKS && LANDMARKS.length) || 36;
    if (inf.count >= MIN) {
      msg = "有人用 " + total + " 枚印章拼了一句送给你：「" + inf.text + "」。" +
        (state.dropped > 0 ? "链接里另有 " + state.dropped + " 个字没装下（不在这 " + total + " 枚章里，或超过 7 枚），已略过。" : "你也可以取下一两枚，拼自己的。");
    } else if (inf.count === 1) {
      msg = "分享链接里只认出了 1 枚印章「" + inf.text + "」，再补一枚就能成句。" + (state.dropped > 0 ? "另有 " + state.dropped + " 个字已略过。" : "");
    } else {
      msg = "分享链接里的字不在这 " + total + " 枚印章里" + (state.dropped > 0 ? "（已略过 " + state.dropped + " 个）" : "") + "。从下面挑两枚，拼一句自己的吧。";
    }
    note.textContent = msg;
    note.hidden = false;
  }

  function render() {
    var inf = info();
    renderCompose(inf);
    renderSources(inf);
    renderShareNote(inf);
    var counts = {};
    state.chars.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    syncTray(counts);
    announce(inf.count ? "已选 " + inf.count + " 枚印章：" + inf.chars.join("、") : "印面已清空");
    return inf;
  }

  function shakePaper() {
    if (reduceMotion()) return;
    var paper = byId("swPaper");
    if (!paper) return;
    paper.classList.remove("is-shake");
    void paper.offsetWidth;
    paper.classList.add("is-shake");
    setTimeout(function () { paper.classList.remove("is-shake"); }, 520);
  }

  /* ============================================================
     四、海报（纯 Canvas）
     ============================================================ */
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
  }

  function safeFileName(s) {
    var v = String(s == null ? "" : s).replace(/[\\/:*?"<>|\r\n\t]+/g, "_").replace(/\s+/g, " ").trim();
    v = Array.from(v).slice(0, 24).join("");
    return v || "印章";
  }

  function fitText(ctx, text, maxWidth, baseSize, minSize) {
    var size = baseSize;
    var min = minSize || Math.max(12, Math.round(baseSize * 0.55));
    ctx.font = ctx.font.replace(/\d+px/, size + "px");
    while (size > min && ctx.measureText(text).width > maxWidth) {
      size -= 2;
      ctx.font = ctx.font.replace(/\d+px/, size + "px");
    }
    return size;
  }

  function wrapTokens(ctx, tokens, maxWidth, sep) {
    var lines = [], cur = "";
    tokens.forEach(function (tk) {
      var next = cur ? cur + sep + tk : tk;
      if (cur && ctx.measureText(next).width > maxWidth) {
        lines.push(cur);
        cur = tk;
      } else {
        cur = next;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function drawSeal(ctx, cx, cy, r, ch, idx, pal) {
    ctx.save();
    ctx.translate(cx, cy);
    var tilt = (((idx * 37) % 11) - 5) * 0.011;
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.fillStyle = pal.sealFace;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(4, r * 0.072);
    ctx.strokeStyle = pal.sealRing;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r - Math.max(8, r * 0.118), 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.2, r * 0.015);
    ctx.strokeStyle = pal.sealSoft;
    ctx.stroke();

    ctx.fillStyle = pal.sealChar;
    ctx.font = "700 " + Math.round(r * 0.9) + "px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch, 0, Math.round(r * 0.03));
    ctx.restore();
  }

  function drawPoster(canvas, kind, ids, themeOpt) {
    kind = kind === "v" ? "v" : "sq";
    var pal = themeOf(typeof themeOpt === "string" ? themeOpt : state.theme);
    var seals = state.seals.length ? state.seals : sealsData();
    var map = {};
    seals.forEach(function (s) { map[s.id] = s; });
    var items = (ids || []).map(function (id) { return map[id]; }).filter(Boolean).slice(0, LIMIT);
    if (!items.length || !canvas || !canvas.getContext) return false;

    var W = kind === "v" ? 750 : 1080;
    var H = kind === "v" ? 1334 : 1080;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.paperTop);
    bg.addColorStop(1, pal.paperBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var m1 = kind === "v" ? 38 : 36, m2 = kind === "v" ? 50 : 50;
    ctx.strokeStyle = pal.border1;
    ctx.lineWidth = 2;
    ctx.strokeRect(m1, m1, W - m1 * 2, H - m1 * 2);
    ctx.strokeStyle = pal.border2;
    ctx.lineWidth = 1;
    ctx.strokeRect(m2, m2, W - m2 * 2, H - m2 * 2);

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    var centerY = 470;

    if (kind === "v") {
      ctx.fillStyle = pal.accent;
      ctx.font = "600 21px " + SANS;
      ctx.fillText("世 界 留 言 簿  ·  印 章 工 坊", W / 2, 116);
      ctx.fillStyle = pal.title;
      ctx.font = "700 62px " + SERIF;
      ctx.fillText("印 章 拼 句", W / 2, 204);
      ctx.fillStyle = pal.accent;
      ctx.font = "500 16px " + SANS;
      ctx.fillText("W O R L D  F O O T P R I N T S  ·  S E A L  W O R K S H O P", W / 2, 242);
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(170, 274);
      ctx.lineTo(W - 170, 274);
      ctx.stroke();
      centerY = 640;
    } else {
      ctx.fillStyle = pal.accent;
      ctx.font = "600 24px " + SANS;
      ctx.fillText("世 界 足 迹  ·  印 章 工 坊", W / 2, 104);
      ctx.fillStyle = pal.accent;
      ctx.font = "500 19px " + SANS;
      ctx.fillText("用 " + seals.length + " 枚汉字印章，拼一句只有你懂的话", W / 2, 152);
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(200, 184);
      ctx.lineTo(W - 200, 184);
      ctx.stroke();
      centerY = 470;
    }

    var n = items.length;
    var rows = rowsFor(n, kind);
    var maxRow = Math.max.apply(null, rows);
    var table = kind === "v" ? { 1: 150, 2: 122, 3: 84 } : { 1: 166, 2: 146, 3: 114, 4: 92 };
    var r = table[maxRow] || (kind === "v" ? 84 : 92);
    var avail = W - (kind === "v" ? 176 : 220);
    var hgap = maxRow === 1 ? 0 : Math.min(64, Math.floor((avail - 2 * r * maxRow) / (maxRow - 1)));
    var vgap = r >= 120 ? 60 : (r >= 92 ? 50 : 42);
    var blockH = rows.length * 2 * r + (rows.length - 1) * vgap;
    var topY = centerY - blockH / 2 + r;

    var k = 0;
    rows.forEach(function (cnt, ri) {
      var cy = topY + ri * (2 * r + vgap);
      var totalW = cnt * 2 * r + (cnt - 1) * hgap;
      var sx = W / 2 - totalW / 2 + r;
      for (var c = 0; c < cnt; c++) {
        var it = items[k++];
        if (!it) break;
        drawSeal(ctx, sx + c * (2 * r + hgap), cy, r, it.char, k, pal);
      }
    });

    var idx = {};
    seals.forEach(function (s) {
      if (!idx[s.char]) idx[s.char] = [];
      idx[s.char].push(s.name);
    });
    var seen = {}, tokens = [];
    items.forEach(function (it) {
      if (seen[it.char]) return;
      seen[it.char] = true;
      tokens.push(it.char + " = " + (idx[it.char] || [it.name]).join(" / "));
    });

    var legendMaxW = W - (kind === "v" ? 150 : 190);
    var maxLines = kind === "v" ? 3 : 3;
    var size = 24, lines = [];
    for (; size >= 16; size -= 2) {
      ctx.font = "500 " + size + "px " + SANS;
      lines = wrapTokens(ctx, tokens, legendMaxW, "\u3000\u3000");
      if (lines.length <= maxLines) break;
    }
    ctx.font = "500 " + size + "px " + SANS;
    ctx.fillStyle = pal.legend;
    var legendY = kind === "v" ? 1014 : 800;
    lines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, legendY + i * (size + 14));
    });

    var lineY = kind === "v" ? 1150 : 912;
    ctx.strokeStyle = pal.lineSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(170, lineY);
    ctx.lineTo(W - 170, lineY);
    ctx.stroke();

    ctx.fillStyle = pal.footer;
    ctx.font = "700 " + (kind === "v" ? 26 : 26) + "px " + SERIF;
    ctx.fillText("世界足迹 World Footprints", W / 2, lineY + (kind === "v" ? 46 : 42));
    ctx.fillStyle = pal.accent;
    ctx.font = "500 18px " + SANS;
    ctx.fillText("一本会生长的世界留言簿 · " + todayStr(), W / 2, lineY + (kind === "v" ? 84 : 78));

    return true;
  }

  function generate(kind, ids, themeOpt) {
    var canvas = document.createElement("canvas");
    var ok = drawPoster(canvas, kind, ids, themeOpt);
    if (!ok) return Promise.reject(new Error("没有可绘制的印章"));
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve({ canvas: canvas, blob: blob, kind: kind });
          else reject(new Error("toBlob 失败"));
        }, "image/png");
      } else {
        reject(new Error("浏览器不支持 canvas.toBlob"));
      }
    });
  }

  function openModal(kind, inf, blob) {
    var m = byId("swModal");
    if (!m) return;
    if (state.lastUrl) { try { URL.revokeObjectURL(state.lastUrl); } catch (e) {} }
    state.lastUrl = URL.createObjectURL(blob);
    var suffix = kind === "v" ? "竖版" : "方版";
    var txt = inf.text || "印章";
    var fname = "印章拼句-" + safeFileName(txt) + "-" + suffix + ".png";
    state.lastKind = kind;
    state.lastFile = new File([blob], fname, { type: "image/png" });

    var img = byId("swPosterImg");
    if (img) {
      img.src = state.lastUrl;
      img.alt = "印章拼句海报 · " + txt + "（" + (kind === "v" ? "竖版 750×1334" : "方形 1080×1080") + "）";
    }
    var dl = byId("swPosterDl");
    if (dl) { dl.href = state.lastUrl; dl.download = fname; }
    var title = byId("swModalTitle");
    if (title) title.textContent = (kind === "v" ? "竖版印章海报 · " : "方形印章海报 · ") + txt;
    var tip = byId("swPosterTip");
    if (tip) tip.textContent = (kind === "v" ? "750 × 1334" : "1080 × 1080") + " · 移动端也可以长按图片保存到相册";

    var shareBtn = byId("swPosterShare");
    if (shareBtn) {
      if (navigator.canShare && navigator.share && state.lastFile) {
        var can = false;
        try { can = navigator.canShare({ files: [state.lastFile] }); } catch (e) { can = false; }
        shareBtn.hidden = !can;
        shareBtn.onclick = function () {
          navigator.share({ files: [state.lastFile], title: "印章拼句 · " + txt, text: "用世界足迹的 " + (state.seals.length || 36) + " 枚印章拼的一句：" + txt }).catch(function () {});
        };
      } else {
        shareBtn.hidden = true;
      }
    }
    var openBtn = byId("swPosterNewTab");
    if (openBtn) openBtn.onclick = function () { window.open(state.lastUrl, "_blank", "noopener"); };

    var wasOpen = state.modalOpen;
    state.opener = document.activeElement;
    m.hidden = false;
    state.modalOpen = true;
    if (!wasOpen) lockBody();
    var closeBtn = byId("swModalClose");
    if (closeBtn) { try { closeBtn.focus(); } catch (e) {} }
  }

  function closeModal() {
    var m = byId("swModal");
    if (!m || m.hidden) return false;
    m.hidden = true;
    state.modalOpen = false;
    unlockBody();
    if (state.opener && state.opener.focus) { try { state.opener.focus(); } catch (e) {} }
    state.opener = null;
    return true;
  }

  function openPoster(kind) {
    var inf = info();
    if (!inf.canPoster) {
      toast(inf.count < MIN ? "至少选 2 枚章，才能拼成一句" : "最多 7 枚章，先取下一枚再生成");
      return Promise.resolve(null);
    }
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return fontsReady
      .then(function () { return generate(kind, inf.ids); })
      .then(function (res) {
        openModal(kind, inf, res.blob);
        return res;
      })
      .catch(function (err) {
        toast("海报生成失败了，请再试一次");
        if (window.console) console.warn("[WFSeal]", err);
        return null;
      });
  }

  /* ============================================================
     五、复制分享链接
     ============================================================ */
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function shareUrl() {
    var txt = info().text;
    if (!txt) return "";
    return location.origin + location.pathname + "?seal=" + encodeURIComponent(txt);
  }

  function copyLink() {
    var txt = info().text;
    if (!txt) {
      toast("先选两枚章，拼出一句再复制链接");
      return Promise.resolve(false);
    }
    var url = shareUrl();
    var done = function () { toast("链接已复制：「" + txt + "」发给朋友，打开就能还原这句"); };
    var fail = function () { toast("复制没成功，可以直接复制地址栏里的链接"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url)
        .then(function () { done(); return true; })
        .catch(function () {
          if (legacyCopy(url)) { done(); return true; }
          fail();
          return false;
        });
    }
    if (legacyCopy(url)) { done(); return Promise.resolve(true); }
    fail();
    return Promise.resolve(false);
  }

  function themes() {
    return SEAL_THEMES.map(function (t) { return { id: t.id, name: t.name }; });
  }

  function buildThemes() {
    var box = byId("swThemes");
    if (!box) return;
    box.innerHTML = SEAL_THEMES.map(function (t) {
      return '<button type="button" class="sw-theme" data-sw-theme="' + esc(t.id) + '" aria-pressed="false">' + esc(t.name) + "</button>";
    }).join("");
  }

  function syncThemeDom() {
    var pal = themeOf(state.theme);
    var paper = byId("swPaper");
    if (paper) {
      paper.setAttribute("data-theme", state.theme);
      paper.style.setProperty("--sw-paper-top", pal.paperTop);
      paper.style.setProperty("--sw-paper-bottom", pal.paperBottom);
      paper.style.setProperty("--sw-paper-dot", pal.paperDot);
      paper.style.setProperty("--sw-paper-border", pal.border1);
      paper.style.setProperty("--sw-paper-inner", pal.border2);
      paper.style.setProperty("--sw-ink", pal.title);
      paper.style.setProperty("--sw-sub", pal.chipSub);
      paper.style.setProperty("--sw-accent", pal.accent);
      paper.style.setProperty("--sw-seal-ring", pal.chipRing);
      paper.style.setProperty("--sw-seal-char", pal.chipChar);
      paper.style.setProperty("--sw-seal-face", pal.chipFace);
      paper.style.setProperty("--sw-seal-soft", pal.sealSoft);
      paper.style.setProperty("--sw-btn-border", pal.btnBorder);
      paper.style.setProperty("--sw-btn-bg", pal.btnBg);
      paper.style.setProperty("--sw-btn-color", pal.btnColor);
    }
    var main = byId("swMain");
    if (main) {
      main.style.setProperty("--sw-seal-ring", pal.trayRing);
      main.style.setProperty("--sw-seal-char", pal.trayChar);
      main.style.setProperty("--sw-seal-face", pal.trayFace);
      main.style.setProperty("--sw-seal-soft", pal.traySoft);
    }
    var btns = document.querySelectorAll("#swThemes [data-sw-theme]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-sw-theme") === state.theme ? "true" : "false");
    }
  }

  function setTheme(id) {
    var hit = false;
    for (var i = 0; i < SEAL_THEMES.length; i++) if (SEAL_THEMES[i].id === id) { hit = true; break; }
    if (!hit) return false;
    state.theme = id;
    syncThemeDom();
    return true;
  }

  /* ============================================================
     六、事件与启动
     ============================================================ */
  function bindEvents() {
    if (state.bound) return;
    state.bound = true;

    var tray = byId("swTray");
    if (tray) {
      tray.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest(".sw-seal") : null;
        if (!btn) return;
        var res = pick(btn.getAttribute("data-id"));
        if (!res.ok && res.reason === "limit") {
          toast("最多 7 枚印章，先点印面上的章取下一枚吧");
          announce("最多 7 枚印章，先取下一枚再选");
          shakePaper();
        }
      });
    }

    var compose = byId("swCompose");
    if (compose) {
      compose.addEventListener("click", function (e) {
        var chip = e.target && e.target.closest ? e.target.closest(".sw-chip") : null;
        if (!chip) return;
        removeAt(chip.getAttribute("data-idx"));
      });
    }

    var undoBtn = byId("swUndo");
    if (undoBtn) undoBtn.addEventListener("click", function () { undo(); });
    var clearBtn = byId("swClear");
    if (clearBtn) clearBtn.addEventListener("click", function () { clear(); });
    var copyBtn = byId("swCopy");
    if (copyBtn) copyBtn.addEventListener("click", function () { copyLink(); });
    var sqBtn = byId("swPosterSq");
    if (sqBtn) sqBtn.addEventListener("click", function () { openPoster("sq"); });
    var vtBtn = byId("swPosterV");
    if (vtBtn) vtBtn.addEventListener("click", function () { openPoster("v"); });
    var samples = byId("swSamples");
    if (samples) {
      samples.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-sample]") : null;
        if (!b) return;
        useSample(b.getAttribute("data-sample"));
      });
    }

    var themeBox = byId("swThemes");
    if (themeBox) {
      themeBox.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-sw-theme]") : null;
        if (!b) return;
        setTheme(b.getAttribute("data-sw-theme"));
      });
    }

    var modal = byId("swModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal || (e.target.closest && e.target.closest("#swModalClose"))) closeModal();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.modalOpen) closeModal();
    });
  }

  function showEmpty() {
    var main = byId("swMain");
    if (!main) return;
    main.setAttribute("data-phase", "empty");
    main.innerHTML = '<section class="sw-hero"><div class="sw-hero-glow" aria-hidden="true"></div><div class="container">' +
      '<p class="eyebrow"><span class="eyebrow-dot"></span>SEAL WORKSHOP · 印章工坊</p>' +
      '<h1 class="sw-h1">36 枚印章<span class="gold">走丢了</span></h1>' +
      '<p class="sw-desc">章盘上的 36 个字暂时没有加载出来。刷新页面再试一次，或者先去世界护照看看你的印章。</p>' +
      '<p class="sw-empty-actions"><a class="btn btn-primary" href="passport.html">去世界护照</a> <a class="btn btn-ghost" href="index.html">回首页</a></p>' +
      "</div></section>";
  }

  function init() {
    var main = byId("swMain");
    if (!main) return false;
    setModeBadge();
    main.setAttribute("data-phase", "ready");
    state.seals = sealsData();
    state.chars = [];
    state.fromShare = false;
    state.dropped = 0;
    state.shareChars = "";
    bindEvents();
    if (!state.seals.length) {
      state.ready = false;
      showEmpty();
      return false;
    }
    state.ready = true;
    buildTray();
    buildThemes();
    syncThemeDom();

    var raw = null;
    try { raw = new URLSearchParams(location.search).get("seal"); } catch (e) { raw = null; }
    if (raw != null && String(raw).trim() !== "") {
      var pr = parseSeal(raw);
      state.chars = pr.ids;
      state.dropped = pr.dropped;
      state.shareChars = pr.chars.join("");
      state.fromShare = true;
      if (state.chars.length) syncUrl();
    }
    render();
    return true;
  }

  var api = {
    state: state,
    sealsData: sealsData,
    charIndex: charIndex,
    rowsFor: rowsFor,
    parseSeal: parseSeal,
    toQuery: toQuery,
    info: info,
    pick: pick,
    undo: undo,
    clear: clear,
    removeAt: removeAt,
    useSample: useSample,
    shareUrl: shareUrl,
    copyLink: copyLink,
    themes: themes,
    setTheme: setTheme,
    drawPoster: drawPoster,
    generate: generate,
    openPoster: openPoster,
    closeModal: closeModal,
    render: render,
    init: init
  };

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init);
  else init();
  return api;
})();