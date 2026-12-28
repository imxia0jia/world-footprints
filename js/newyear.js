/* ============================================================
   世界足迹 · 世界跨年接力（v3.1，js/newyear.js）
   window.WFNewYear = { state, setNow, getNow, stationsData, editionInfo,
                        startPreview, stopPreview, togglePreview, render, init }
   ------------------------------------------------------------
   · 数据源：window.WFNewYearData（data/newyear.js）+ window.LANDMARKS（data/landmarks.js）
   · 纯前端确定性计算：零新 SQL、零新表、零请求、不加载外域资源
   · 每个站点的跨年时刻 = 当地 1 月 1 日 00:00（固定偏移 offsetMin）
   · 四态：countdown（倒计时）/ live（正在跨年）/ replay（回放）/ offseason（世界时间轴）
   · 试演：把所有站点压缩成约 10 秒依次点亮，随时可停
   · 任何异常都静默降级为空态，不抛全局错误
   ============================================================ */
(function () {
  "use strict";

  var MS_MIN = 60000;
  var MS_HOUR = 3600000;
  var MS_DAY = 86400000;
  var BJ_MIN = 480;

  var state = {
    ready: false,
    nowOverride: null,
    tzOffsetOverride: null,
    stations: [],
    info: null,
    edition: 0,
    builtEdition: 0,
    heroKey: "",
    phaseAnnounced: "",
    previewing: false,
    previewIdx: -1,
    previewTimer: null,
    previewEndTimer: null,
    timer: null
  };

  /* ============================================================
     一、小工具
     ============================================================ */
  function byId(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function setText(id, txt) {
    var el = byId(id);
    if (el) el.textContent = txt;
  }

  function cfg() {
    var c = window.WFNewYearData;
    return c && typeof c === "object" ? c : {};
  }

  function nowMs() {
    if (typeof state.nowOverride === "number" && isFinite(state.nowOverride)) return state.nowOverride;
    return Date.now();
  }

  function getNow() { return nowMs(); }

  /* 测试钩子：setNow("2026-12-31T21:30:00+08:00" | ms | Date | null) */
  function setNow(v) {
    if (v == null || v === "") {
      state.nowOverride = null;
    } else {
      var ms = (v instanceof Date) ? v.getTime() : (typeof v === "number" ? v : Date.parse(String(v)));
      if (!isFinite(ms)) return false;
      state.nowOverride = ms;
    }
    state.heroKey = "";
    if (state.ready && !state.previewing) render();
    return true;
  }

  /* 用户本地偏移（分钟，东正西负）；override 仅内存，不写 URL / localStorage */
  function resolveTzOffsetMin(ms) {
    if (typeof state.tzOffsetOverride === "number" && isFinite(state.tzOffsetOverride)) return state.tzOffsetOverride;
    var base = typeof ms === "number" && isFinite(ms) ? ms : nowMs();
    return -new Date(base).getTimezoneOffset();
  }

  function fmtTzLabel(off) {
    var sign = off >= 0 ? "+" : "-";
    var a = Math.abs(off);
    var h = Math.floor(a / 60);
    var m = a % 60;
    return "UTC" + sign + pad2(h) + ":" + pad2(m);
  }

  /* ============================================================
     二、数据与时间计算
     ============================================================ */
  function stationsData() {
    var src = cfg().stations;
    if (!Array.isArray(src)) return [];
    var lmList = Array.isArray(window.LANDMARKS) ? window.LANDMARKS : [];
    var map = {};
    for (var i = 0; i < lmList.length; i++) {
      if (lmList[i] && lmList[i].id) map[lmList[i].id] = lmList[i];
    }
    var out = [];
    for (var j = 0; j < src.length; j++) {
      var s = src[j] || {};
      if (!s.id || typeof s.offsetMin !== "number" || !isFinite(s.offsetMin)) continue;
      var lm = map[s.id] || {};
      var off = s.offsetMin;
      out.push({
        no: out.length + 1,
        id: String(s.id),
        city: s.city || "",
        offsetMin: off,
        tz: s.tz || ("UTC" + (off >= 0 ? "+" : "−") + (Math.abs(off) / 60)),
        wishRaw: s.wish || "",
        name: lm.name || String(s.id),
        en: lm.en || "",
        stamp: lm.stamp || "✦",
        country: lm.country || "",
        continent: lm.continent || "",
        cover: lm.cover || ("assets/img/" + s.id + ".jpg")
      });
    }
    return out;
  }

  function wishOf(s, edition) {
    return String(s.wishRaw || "").replace(/\{year\}/g, String(edition || ""));
  }

  /* 某地当地 1 月 1 日 00:00 对应的 UTC 毫秒 */
  function momentOf(editionYear, offsetMin) {
    return Date.UTC(editionYear, 0, 1, 0, 0, 0) - offsetMin * MS_MIN;
  }

  function momentsFor(editionYear, list) {
    var arr = list || state.stations || stationsData();
    var moments = [];
    var first = Infinity;
    var last = -Infinity;
    for (var i = 0; i < arr.length; i++) {
      var m = momentOf(editionYear, arr[i].offsetMin);
      moments.push(m);
      if (m < first) first = m;
      if (m > last) last = m;
    }
    return { moments: moments, first: first, last: last };
  }

  /* 判定「哪一届 + 处于哪个阶段」 */
  function editionInfo(now, list) {
    var st = list || state.stations || stationsData();
    if (typeof now !== "number" || !isFinite(now)) now = nowMs();
    if (!st.length) {
      return { edition: new Date(now).getFullYear() + 1, phase: "offseason", now: now, moments: [], first: 0, last: 0, activeMs: MS_HOUR, statuses: [], lit: 0, total: 0, active: [], next: -1, lastLit: -1 };
    }
    var c = cfg();
    var activeMs = typeof c.activeMs === "number" && c.activeMs > 0 ? c.activeMs : MS_HOUR;
    var cdDays = typeof c.countdownDays === "number" && c.countdownDays >= 0 ? c.countdownDays : 10;

    var y = new Date(now).getFullYear();
    var cur = momentsFor(y, st);
    var replayEnd = Date.UTC(y, 1, 1, 0, 0, 0);
    var editionYear = y;
    var mm = cur;
    if (now >= cur.last + activeMs) {
      if (now >= replayEnd) {
        editionYear = y + 1;
        mm = momentsFor(y + 1, st);
      }
    }

    var phase;
    if (now < mm.first - cdDays * MS_DAY) phase = "offseason";
    else if (now < mm.first) phase = "countdown";
    else if (now < mm.last + activeMs) phase = "live";
    else phase = "replay";

    var statuses = [];
    var active = [];
    var lastLit = -1;
    var next = -1;
    var lit = 0;
    for (var i = 0; i < st.length; i++) {
      var m = mm.moments[i];
      var s;
      if (phase === "countdown" || phase === "offseason") s = "upcoming";
      else if (phase === "replay") s = "passed";
      else if (now < m) s = "upcoming";
      else if (now < m + activeMs) s = "active";
      else s = "passed";
      if (s !== "upcoming") lit++;
      if (s === "active") active.push(i);
      if (phase === "live") {
        if (now >= m) lastLit = i;
        if (next < 0 && now < m) next = i;
      }
      statuses.push(s);
    }
    return {
      edition: editionYear, phase: phase, now: now,
      moments: mm.moments, first: mm.first, last: mm.last,
      activeMs: activeMs, statuses: statuses, lit: lit, total: st.length,
      active: active, lastLit: lastLit, next: next
    };
  }

  /* 我的零点：当前届 1 月 1 日 00:00 在本地偏移下的 UTC 时刻 */
  function getMyZero(tzOffsetMin, nowParam) {
    var now = (typeof nowParam === "number" && isFinite(nowParam)) ? nowParam : nowMs();
    var off = (typeof tzOffsetMin === "number" && isFinite(tzOffsetMin)) ? Math.round(tzOffsetMin) : resolveTzOffsetMin(now);
    var zone = "";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { zone = ""; }
    if (!zone) zone = "本地时区";
    var st = state.stations.length ? state.stations : stationsData();
    var year = state.edition || (state.info ? state.info.edition : new Date(now).getFullYear());
    var zeroUtc = Date.UTC(year, 0, 1) - off * MS_MIN;
    var remainMs = zeroUtc - now;
    var after = remainMs <= 0;
    var abs = Math.abs(remainMs);
    var d = Math.floor(abs / MS_DAY); var rem = abs - d * MS_DAY;
    var h = Math.floor(rem / MS_HOUR); rem -= h * MS_HOUR;
    var m = Math.floor(rem / MS_MIN); rem -= m * MS_MIN;
    var s = Math.floor(rem / 1000);
    var litCount = 0, sameNames = [], nearest = null;
    var best = Infinity;
    for (var i = 0; i < st.length; i++) {
      var so = st[i].offsetMin;
      if (so >= off) litCount++;
      if (so === off) sameNames.push(st[i].name);
      var delta = so - off;
      var ad = Math.abs(delta);
      if (ad < best) { best = ad; nearest = { name: st[i].name, deltaMin: delta }; }
    }
    return {
      tzOffsetMin: off, zone: zone, tzLabel: fmtTzLabel(off),
      zeroUtc: zeroUtc, remainMs: remainMs, after: after,
      d: d, h: h, m: m, s: s,
      litCount: litCount, total: st.length,
      sameNames: sameNames, nearest: nearest
    };
  }

  function setTzOffset(min) {
    if (min == null) { state.tzOffsetOverride = null; }
    else if (typeof min === "number" && isFinite(min)) { state.tzOffsetOverride = Math.round(min); }
    else return false;
    if (state.ready && !state.previewing) render();
    return true;
  }

  /* ============================================================
     三、格式化
     ============================================================ */
  function fmtBJ(ms) {
    var d = new Date(ms + BJ_MIN * MS_MIN);
    return d.getUTCFullYear() + "." + pad2(d.getUTCMonth() + 1) + "." + pad2(d.getUTCDate()) + " " + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes());
  }

  function fmtLocalClock(ms, offsetMin) {
    var d = new Date(ms + offsetMin * MS_MIN);
    return pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate()) + " " + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) + ":" + pad2(d.getUTCSeconds());
  }

  function localClock(now, off) {
    var d = new Date(now + off * MS_MIN);
    return pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) + ":" + pad2(d.getUTCSeconds());
  }

  function splitCd(ms) {
    ms = Math.max(0, ms);
    var d = Math.floor(ms / MS_DAY); ms -= d * MS_DAY;
    var h = Math.floor(ms / MS_HOUR); ms -= h * MS_HOUR;
    var m = Math.floor(ms / MS_MIN); ms -= m * MS_MIN;
    var s = Math.floor(ms / 1000);
    return { d: d, h: h, m: m, s: s };
  }

  function fmtHMS(ms) {
    var x = splitCd(ms);
    var h = x.d * 24 + x.h;
    return pad2(h) + ":" + pad2(x.m) + ":" + pad2(x.s);
  }

  function relUpcoming(ms) {
    var x = splitCd(ms);
    if (x.d > 0) return "还有 " + x.d + " 天 " + x.h + " 时";
    if (x.h > 0) return "还有 " + x.h + " 时 " + x.m + " 分";
    if (x.m > 0) return "还有 " + x.m + " 分 " + x.s + " 秒";
    return "马上点亮";
  }

  function relPassed(msSince) {
    var h = Math.floor(msSince / MS_HOUR);
    if (h < 1) return "刚刚点亮";
    if (h < 24) return "已点亮 · " + h + " 小时前";
    return "已点亮 · " + Math.floor(h / 24) + " 天前";
  }

  function namesJoin(list, idxs) {
    var out = [];
    for (var i = 0; i < idxs.length; i++) out.push(list[idxs[i]].name);
    return out.join("、");
  }

  /* ============================================================
     四、渲染：骨架
     ============================================================ */
  var HERO_TITLE = {
    countdown: '世界正在，<span class="gold">等一场跨年</span>',
    live: '世界此刻，<span class="gold">正在跨年</span>',
    replay: '{y} 第一缕光，<span class="gold">走过的路</span>',
    offseason: '此刻，世界是<span class="gold">几点</span>'
  };

  var STATUS_ARIA = { upcoming: "未点亮", active: "正在跨年", passed: "已点亮" };

  function buildTrack(st) {
    var track = byId("nyTrack");
    if (!track) return;
    track.innerHTML = st.map(function (s) {
      return '<button type="button" class="ny-cell" role="listitem" data-id="' + esc(s.id) + '" data-no="' + s.no + '" data-status="upcoming" title="' + esc(pad2(s.no) + " " + s.name + " · " + s.tz) + '" aria-label="' + esc(pad2(s.no) + " " + s.name + " · 未点亮") + '">' +
        '<span class="ny-cell-no">' + pad2(s.no) + "</span>" +
        '<span class="ny-cell-seal" aria-hidden="true">' + esc(s.stamp) + "</span>" +
        '<span class="ny-cell-name">' + esc(s.name) + "</span>" +
      "</button>";
    }).join("");
  }

  function buildGrid(st, edition) {
    var grid = byId("nyGrid");
    if (!grid) return;
    var mm = momentsFor(edition, st).moments;
    grid.innerHTML = st.map(function (s, i) {
      return '<article class="ny-card" data-id="' + esc(s.id) + '" data-no="' + s.no + '" data-status="upcoming">' +
        '<div class="ny-card-media">' +
          '<img src="' + esc(s.cover) + '" alt="' + esc(s.name) + '" loading="lazy" decoding="async" />' +
          '<span class="ny-card-no" aria-hidden="true">' + pad2(s.no) + "</span>" +
          '<span class="ny-card-seal" aria-hidden="true">' + esc(s.stamp) + "</span>" +
        "</div>" +
        '<div class="ny-card-body">' +
          '<p class="ny-card-kicker">' + esc(s.country + " · " + s.continent) + "</p>" +
          '<h3 class="ny-card-name">' + esc(s.name) + (s.en ? " <small>" + esc(s.en) + "</small>" : "") + "</h3>" +
          '<p class="ny-card-wish">“' + esc(wishOf(s, edition)) + "”</p>" +
          '<dl class="ny-card-meta">' +
            '<div><dt>当地跨年</dt><dd>' + edition + '.01.01 00:00 <span class="ny-tz">' + esc(s.tz) + "</span></dd></div>" +
            '<div><dt>北京时间</dt><dd>' + fmtBJ(mm[i]) + "</dd></div>" +
            '<div><dt>此刻当地</dt><dd data-clock>—</dd></div>' +
          "</dl>" +
          '<div class="ny-card-foot">' +
            '<span class="ny-pill" data-state>还有 —</span>' +
            '<a class="ny-card-link" href="landmarks.html?lm=' + encodeURIComponent(s.id) + '">去图鉴 →</a>' +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");
  }

  /* ============================================================
     五、渲染：Hero 面板
     ============================================================ */
  function heroPanelHTML(info, st) {
    var y = info.edition;
    if (info.phase === "countdown") {
      var cd = splitCd(info.first - info.now);
      var firstS = st[0];
      var lastS = st[st.length - 1];
      return '<p class="ny-cd-label">距第一盏灯亮起 · ' + esc(firstS.name) + "</p>" +
        '<div class="ny-cd-blocks" role="timer" aria-label="距跨年接力开始">' +
          '<div class="ny-cd-b"><b data-cd="d">' + pad2(cd.d) + "</b><span>天</span></div>" +
          '<div class="ny-cd-b"><b data-cd="h">' + pad2(cd.h) + "</b><span>时</span></div>" +
          '<div class="ny-cd-b"><b data-cd="m">' + pad2(cd.m) + "</b><span>分</span></div>" +
          '<div class="ny-cd-b"><b data-cd="s">' + pad2(cd.s) + "</b><span>秒</span></div>" +
        "</div>" +
        '<p class="ny-cd-sub">最早 <b>' + esc(firstS.name) + "</b> " + fmtBJ(info.first) + " → 最晚 <b>" + esc(lastS.name) + "</b> " + fmtBJ(info.last) + "（均为北京时间）</p>";
    }
    if (info.phase === "live") {
      var html = "";
      if (info.active.length) {
        html += '<div class="ny-live-badge"><span class="ny-live-dot" aria-hidden="true"></span>正在跨年</div>' +
          '<div class="ny-live-name" id="nyLiveName">' + esc(namesJoin(st, info.active)) + "</div>";
      } else if (info.lastLit >= 0) {
        html += '<div class="ny-live-badge is-wait"><span class="ny-live-dot" aria-hidden="true"></span>刚刚点亮</div>' +
          '<div class="ny-live-name" id="nyLiveName">' + esc(st[info.lastLit].name) + "</div>";
      }
      var sub = "";
      if (info.active.length) {
        var a0 = info.active[0], a1 = info.active[info.active.length - 1];
        sub += "第 " + pad2(a0 + 1) + (a1 > a0 ? "–" + pad2(a1 + 1) : "") + " 盏 / " + info.total;
      } else {
        sub += "第 " + pad2(info.lastLit + 1) + " 盏 / " + info.total;
      }
      if (info.next >= 0) {
        sub += " · 下一站 <b>" + esc(st[info.next].name) + "</b> 还有 <b data-live-next>" + fmtHMS(info.moments[info.next] - info.now) + "</b>";
      } else {
        sub += " · " + info.total + " 盏灯，全部亮起";
      }
      html += '<p class="ny-live-sub" id="nyLiveSub">' + sub + "</p>";
      return html;
    }
    if (info.phase === "replay") {
      var f = st[0], l = st[st.length - 1];
      var spanH = Math.round((info.last - info.first) / MS_HOUR);
      return '<p class="ny-cd-label">全程回放 · ' + y + " 世界跨年接力</p>" +
        '<div class="ny-replay-line">' + info.total + " 盏灯，全部亮起</div>" +
        '<p class="ny-cd-sub">' + fmtBJ(info.first) + " → " + fmtBJ(info.last) + "（北京时间）· 首尾横跨 " + spanH + " 小时 · 6 个大洲</p>";
    }
    /* offseason */
    var nextY = y;
    var firstNext = info.moments.length ? info.moments[0] : momentOf(nextY, st[0].offsetMin);
    var diff = splitCd(firstNext - info.now);
    var spanH2 = Math.round((info.last - info.first) / MS_HOUR);
    return '<p class="ny-cd-label">下一届世界跨年接力 · ' + y + "</p>" +
      '<div class="ny-off-line">还有 <b id="nyOffDays">' + diff.d + "</b> 天，<b>" + esc(st[0].name) + "</b>先亮起</div>" +
      '<p class="ny-cd-sub">' + fmtBJ(firstNext) + "（北京时间）第一盏灯亮起 · " + st.length + " 座地标 · " + spanH2 + " 小时</p>";
  }

  /* ============================================================
     六、渲染：状态绘制
     ============================================================ */
  function stateText(s, status, info) {
    if (info.preview) {
      if (status === "passed") return "已点亮 · 第 " + pad2(s.no) + " 盏";
      if (status === "active") return "正在跨年";
      return "还有 —";
    }
    if (status === "active") return "正在跨年 · 刚刚点亮";
    if (status === "passed") {
      if (info.phase === "replay") return "已点亮 · 第 " + pad2(s.no) + " 盏";
      return relPassed(info.now - info.moments[s.no - 1]);
    }
    return relUpcoming(info.moments[s.no - 1] - info.now);
  }

  function paintCells(st, statuses, info) {
    var track = byId("nyTrack");
    if (!track) return;
    var cells = track.querySelectorAll(".ny-cell");
    for (var i = 0; i < cells.length && i < st.length; i++) {
      var s = statuses[i];
      cells[i].setAttribute("data-status", s);
      cells[i].setAttribute("aria-label", pad2(st[i].no) + " " + st[i].name + " · " + (STATUS_ARIA[s] || s));
    }
    var lit = 0;
    for (var j = 0; j < statuses.length; j++) if (statuses[j] !== "upcoming") lit++;
    setText("nyLit", String(lit));
    var total = st.length;
    var bar = byId("nyBar");
    if (bar) bar.style.width = (total ? Math.round((lit / total) * 100) : 0) + "%";
    var wrap = byId("nyBarWrap");
    if (wrap) {
      wrap.setAttribute("aria-valuemax", String(total));
      wrap.setAttribute("aria-valuenow", String(lit));
    }
  }

  function paintCards(st, statuses, info, now) {
    var grid = byId("nyGrid");
    if (!grid) return;
    var cards = grid.querySelectorAll(".ny-card");
    for (var i = 0; i < cards.length && i < st.length; i++) {
      var s = statuses[i];
      cards[i].setAttribute("data-status", s);
      var stEl = cards[i].querySelector("[data-state]");
      if (stEl) stEl.textContent = stateText(st[i], s, info);
      var ck = cards[i].querySelector("[data-clock]");
      if (ck) ck.textContent = fmtLocalClock(now, st[i].offsetMin);
    }
  }

  function updateClocks(st, now) {
    var grid = byId("nyGrid");
    if (!grid) return;
    var clocks = grid.querySelectorAll("[data-clock]");
    for (var i = 0; i < clocks.length && i < st.length; i++) {
      clocks[i].textContent = fmtLocalClock(now, st[i].offsetMin);
    }
  }

  function paintMyZero() {
    var panel = byId("nyTz");
    if (!panel) return;
    var z = getMyZero();
    setText("nyTzName", z.zone);
    setText("nyTzOffset", z.tzLabel);
    var clockEl = byId("nyTzClock");
    if (clockEl) clockEl.textContent = localClock(nowMs(), z.tzOffsetMin);
    panel.setAttribute("data-state", z.after ? "after" : "before");
    panel.classList.toggle("is-after", z.after);
    var daysEl = byId("nyTzDays");
    var hmsEl = byId("nyTzHms");
    var label = byId("nyTzCdLabel");
    if (z.after) {
      if (label) label.textContent = "你的新年已经开始";
      var hh = z.d * 24 + z.h;
      if (daysEl) daysEl.textContent = "0";
      if (hmsEl) hmsEl.textContent = pad2(hh) + ":" + pad2(z.m) + ":" + pad2(z.s);
    } else {
      if (label) label.textContent = "距你的零点";
      if (daysEl) daysEl.textContent = String(z.d);
      if (hmsEl) hmsEl.textContent = pad2(z.h) + ":" + pad2(z.m) + ":" + pad2(z.s);
    }
    var litLine = byId("nyTzLit");
    var litNum = byId("nyTzLitNum");
    var note = byId("nyTzLitNote");
    if (!z.total) {
      if (litNum) litNum.textContent = "0";
      if (note) note.textContent = "";
      return;
    }
    if (litNum) litNum.textContent = String(z.litCount);
    if (note) {
      note.textContent = z.sameNames.length
        ? "与 " + z.sameNames.join("、") + " 同处 " + z.tzLabel + "，同一刻亮灯"
        : "";
    }
    if (litLine && !litLine.querySelector("#nyTzLitNum")) litLine.textContent = "你的零点亮起时，已有 " + z.litCount + " 盏灯亮着";
  }

  /* ============================================================
     七、主渲染
     ============================================================ */
  function renderInfo(info) {
    var st = state.stations;
    if (!st.length) return;
    state.info = info;
    state.edition = info.edition;

    if (state.builtEdition !== info.edition) {
      buildGrid(st, info.edition);
      state.builtEdition = info.edition;
      state.heroKey = "";
    }
    var main = byId("nyMain");
    if (main) {
      main.setAttribute("data-phase", info.phase);
      main.setAttribute("data-edition", String(info.edition));
      main.setAttribute("data-lit", String(info.lit));
    }
    var yearEl = byId("nyEyebrowYear");
    if (yearEl) yearEl.textContent = String(info.edition);
    var titleEl = byId("nyTitle");
    if (titleEl) titleEl.innerHTML = String(HERO_TITLE[info.phase] || "").replace("{y}", String(info.edition));

    /* hero 面板：结构变化才重建 */
    var heroKey = info.phase + "|" + info.edition + "|" + info.active.join(",") + "|" + info.lastLit + "|" + info.next;
    var panel = byId("nyHeroPanel");
    if (panel && state.heroKey !== heroKey) {
      panel.innerHTML = heroPanelHTML(info, st);
      state.heroKey = heroKey;
    }
    if (info.phase === "countdown") {
      var cd = splitCd(info.first - info.now);
      var map = { d: cd.d, h: cd.h, m: cd.m, s: cd.s };
      var keys = ["d", "h", "m", "s"];
      for (var k = 0; k < keys.length; k++) {
        var el = document.querySelector('#nyHeroPanel [data-cd="' + keys[k] + '"]');
        if (el) el.textContent = pad2(map[keys[k]]);
      }
    }
    if (info.phase === "live" && info.next >= 0) {
      var nx = document.querySelector("#nyHeroPanel [data-live-next]");
      if (nx) nx.textContent = fmtHMS(info.moments[info.next] - info.now);
    }

    /* 说明小字 */
    var note = byId("nyGridNote");
    if (note) {
      var spanH3 = Math.round((info.last - info.first) / MS_HOUR);
      note.textContent = info.phase === "countdown"
        ? "按当地时间跨年的先后排好队：最早" + st[0].name + "，最晚" + st[st.length - 1].name + "。每张卡片都写着它的北京时间与此刻当地几点。"
        : info.phase === "live"
          ? "同一时区的几座地标会同时点亮——北京时间 00:00，四座中国地标一起跨年。"
          : info.phase === "replay"
            ? info.edition + " 的第一缕光从" + st[0].name + "走到" + st[st.length - 1].name + "，用了 " + spanH3 + " 个小时。点「重看一遍」再走一次。"
            : "此刻，" + st.length + " 座地标各自是几点；下一届跨年接力从 " + fmtBJ(info.moments[0]) + "（北京）的" + st[0].name + "开始。";
    }
    var hint = byId("nyTrackHint");
    if (hint) {
      hint.textContent = info.phase === "live"
        ? "金色在闪的那几盏，此刻正在跨年。"
        : "点任意一盏灯，跳到它的那一站。";
    }
    paintCells(st, info.statuses, info);
    paintCards(st, info.statuses, info, info.now);

    /* 按钮文案 */
    var btn = byId("nyPreviewBtn");
    var spanBtn = Math.round((info.last - info.first) / MS_HOUR);
    if (btn && !state.previewing) btn.textContent = info.phase === "replay" ? "重看一遍 ↻" : "试演一遍 · " + spanBtn + " 小时压缩成 10 秒";

    /* 读屏播报阶段切换 */
    if (state.phaseAnnounced !== info.phase + "|" + info.edition) {
      state.phaseAnnounced = info.phase + "|" + info.edition;
      setText("nyLive", info.phase === "countdown" ? "跨年接力倒计时中" : info.phase === "live" ? "跨年接力进行中" : info.phase === "replay" ? "跨年接力回放" : "世界时间轴");
    }
  }

  function tick() {
    if (!state.ready) return;
    var st = state.stations;
    if (!st.length) return;
    var now = nowMs();
    if (state.previewing) { updateClocks(st, now); paintMyZero(); return; }
    var info = editionInfo(now, st);
    renderInfo(info);
    paintMyZero();
  }

  function render() {
    if (!state.ready) return false;
    tick();
    return true;
  }

  /* ============================================================
     八、试演（把全程压缩成约 10 秒）
     ============================================================ */
  function previewStatuses() {
    var st = state.stations;
    var idx = state.previewIdx;
    var out = [];
    for (var i = 0; i < st.length; i++) out.push(i < idx ? "passed" : (i === idx ? "active" : "upcoming"));
    return out;
  }

  function previewPaint() {
    var st = state.stations;
    if (!st.length) return;
    var idx = state.previewIdx;
    var statuses = previewStatuses();
    var now = nowMs();
    var edition = state.edition || (state.info ? state.info.edition : new Date(now).getFullYear() + 1);
    var info = {
      edition: edition, phase: "preview", preview: true, now: now,
      moments: momentsFor(edition, st).moments, activeMs: MS_HOUR,
      statuses: statuses, lit: idx + 1, total: st.length
    };
    var main = byId("nyMain");
    if (main) {
      main.setAttribute("data-phase", "preview");
      main.classList.add("ny-is-preview");
      main.setAttribute("data-lit", String(idx + 1));
    }
    var panel = byId("nyHeroPanel");
    if (panel) {
      var cur = st[idx];
      panel.innerHTML = '<div class="ny-live-badge ny-preview-badge"><span class="ny-live-dot" aria-hidden="true"></span>试演中</div>' +
        '<div class="ny-live-name" id="nyLiveName">' + esc(cur.name) + "</div>" +
        '<p class="ny-live-sub" id="nyLiveSub">第 ' + pad2(idx + 1) + " 盏 / " + st.length + " · 此刻当地 00:00:00 · 北京时间 " + fmtBJ(info.moments[idx]) + "</p>";
    }
    state.heroKey = "__preview__";
    paintCells(st, statuses, info);
    paintCards(st, statuses, info, now);
  }

  function clearPreviewTimers() {
    if (state.previewTimer) { clearInterval(state.previewTimer); state.previewTimer = null; }
    if (state.previewEndTimer) { clearTimeout(state.previewEndTimer); state.previewEndTimer = null; }
  }

  function startPreview() {
    var st = state.stations;
    if (!st.length) return false;
    clearPreviewTimers();
    state.previewing = true;
    state.previewIdx = 0;
    state.heroKey = "__preview__";
    var c = cfg();
    var step = typeof c.previewMsPerStop === "number" && c.previewMsPerStop >= 40 ? c.previewMsPerStop : 420;
    previewPaint();
    var btn = byId("nyPreviewBtn");
    if (btn) btn.textContent = "停止试演";
    state.previewTimer = setInterval(function () {
      if (!state.previewing) return;
      if (state.previewIdx < st.length - 1) {
        state.previewIdx++;
        previewPaint();
      } else {
        if (state.previewTimer) { clearInterval(state.previewTimer); state.previewTimer = null; }
        state.previewEndTimer = setTimeout(function () {
          state.previewEndTimer = null;
          if (state.previewing) stopPreview();
        }, 1100);
      }
    }, step);
    return true;
  }

  function stopPreview(silent) {
    clearPreviewTimers();
    var was = state.previewing;
    state.previewing = false;
    state.previewIdx = -1;
    var main = byId("nyMain");
    if (main) main.classList.remove("ny-is-preview");
    state.heroKey = "";
    state.phaseAnnounced = "";
    if (!silent && state.ready) render();
    return was;
  }

  function togglePreview() {
    if (state.previewing) { stopPreview(); return false; }
    return startPreview();
  }

  /* ============================================================
     九、事件与启动
     ============================================================ */
  function bindEvents() {
    var btn = byId("nyPreviewBtn");
    if (btn && !btn.getAttribute("data-bound")) {
      btn.setAttribute("data-bound", "1");
      btn.addEventListener("click", function () { togglePreview(); });
    }
    var track = byId("nyTrack");
    if (track && !track.getAttribute("data-bound")) {
      track.setAttribute("data-bound", "1");
      track.addEventListener("click", function (e) {
        var cell = e.target && e.target.closest ? e.target.closest(".ny-cell") : null;
        if (!cell) return;
        var id = cell.getAttribute("data-id");
        var card = null;
        var cards = document.querySelectorAll("#nyGrid .ny-card");
        for (var i = 0; i < cards.length; i++) {
          if (cards[i].getAttribute("data-id") === id) { card = cards[i]; break; }
        }
        if (!card) return;
        try { card.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e1) { try { card.scrollIntoView(); } catch (e2) {} }
        card.classList.remove("is-flash");
        void card.offsetWidth;
        card.classList.add("is-flash");
        setTimeout(function () { card.classList.remove("is-flash"); }, 1400);
      });
    }
  }

  function showEmpty() {
    var main = byId("nyMain");
    if (!main) return;
    main.setAttribute("data-phase", "empty");
    main.innerHTML = '<section class="ny-hero"><div class="container"><p class="eyebrow"><span class="eyebrow-dot"></span>NEW YEAR RELAY · 世界跨年接力</p>' +
      '<h1 class="ny-h1">跨年接力的数据<span class="gold">走丢了</span></h1>' +
      '<p class="ny-desc">这批地标的跨年时刻暂时没有加载出来。刷新页面再试一次，或者先回首页看看。</p>' +
      '<p><a class="btn btn-primary" href="index.html">回首页</a></p></div></section>';
  }

  function init() {
    var main = byId("nyMain");
    if (!main) return false;
    state.stations = stationsData();
    state.ready = true;
    bindEvents();
    if (!state.stations.length) {
      state.ready = false;
      showEmpty();
      return false;
    }
    buildTrack(state.stations);
    state.builtEdition = 0;
    state.heroKey = "";
    render();
    if (!state.timer) state.timer = setInterval(tick, 1000);
    return true;
  }

  window.WFNewYear = {
    state: state,
    setNow: setNow,
    getNow: getNow,
    stationsData: stationsData,
    momentsFor: momentsFor,
    editionInfo: editionInfo,
    getMyZero: getMyZero,
    setTzOffset: setTzOffset,
    fmtBJ: fmtBJ,
    fmtLocalClock: fmtLocalClock,
    startPreview: startPreview,
    stopPreview: stopPreview,
    togglePreview: togglePreview,
    render: render,
    init: init
  };

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init);
  else init();
})();