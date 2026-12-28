/* ============================================================
   世界足迹 · 世界节日（v2.8，js/festival.js）
   window.WFFestival = { state, detectRegion, setRegion, todayInfo, setNow,
                         render, openCard, closeCard, getCardCanvas, init }
   ------------------------------------------------------------
   · 数据源：window.WFHolidays（data/holidays.js：15 地区 + global，2026 / 2027）
   · 纯前端确定性计算：零新 SQL、零新表、零请求、不加载外域资源
   · 日期只认「本地日期」（getFullYear/getMonth/getDate），不用 toISOString
   · 规则仅作祝福与提醒，不代表各地官方放假安排
   · 首页条 #festivalStrip 三态：today（今天过节）/ soon（14 天内）/ later（其余）
   · 节日贺卡：#fsCardModal + 1080×1440 Canvas（纯绘制，离线可用）
   · 任何异常都静默隐藏 #festivalStrip，不抛全局错误
   ============================================================ */
(function () {
  "use strict";

  var REGION_KEY = "wf_region_v1";
  var SOON_DAYS = 14;
  var UPCOMING_DAYS = 60;
  var NEXT_DAYS = 400;
  var DAY_MS = 86400000;

  var SERIF = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif';
  var SANS = '"PingFang SC", "Microsoft YaHei", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  var EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Symbol", sans-serif';
  var MIX = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';

  var state = {
    region: "cn",
    nowOverride: null,
    mode: "",
    holiday: null,
    info: null,
    popOpen: false,
    card: null,
    cardOpener: null,
    cardUrl: "",
    calOpen: false,
    calRegion: "cn",
    calYear: 2026,
    calMonth: 12,
    calSel: null,
    calOpener: null,
    calBackupHoliday: null
  };
  var cardCtrl = null;
  var calCtrl = null;

  var KIND_LABELS = { public: "公共假日", festival: "传统节日", solar: "节气", observance: "纪念日" };

  function kindLabel(k) { return KIND_LABELS[k] || "节日"; }

  function todayDay() {
    if (state.nowOverride instanceof Date && !isNaN(state.nowOverride.getTime())) return state.nowOverride;
    return new Date();
  }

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

  function dateStrOf(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function parseYMD(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s == null ? "" : s).trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], da = +m[3];
    if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
    return { y: y, m: mo, d: da };
  }

  /* 统一转成「本地当日 12:00」的 Date（只读年月日，避开夏令时 / 跨日误差） */
  function toDay(v) {
    var y, mo, da;
    if (v instanceof Date && !isNaN(v.getTime())) {
      y = v.getFullYear(); mo = v.getMonth(); da = v.getDate();
    } else {
      var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(v == null ? "" : v).trim());
      if (m) { y = +m[1]; mo = +m[2] - 1; da = +m[3]; }
      else { var n = new Date(); y = n.getFullYear(); mo = n.getMonth(); da = n.getDate(); }
    }
    return new Date(y, mo, da, 12, 0, 0);
  }

  function fmtDateDot(ds) { return String(ds || "").replace(/-/g, "."); }

  function tryFocus(el) {
    if (!el || typeof el.focus !== "function") return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }

  function announce(msg) {
    var live = byId("fsLive");
    if (live) live.textContent = msg || "";
  }

  function toast(msg) {
    if (window.WFUI && typeof window.WFUI.toast === "function") window.WFUI.toast(msg);
  }

  /* ============================================================
     二、地区与数据
     ============================================================ */
  function regionsList() {
    try {
      var D = window.WFHolidays;
      return D && Array.isArray(D.regions) ? D.regions : [];
    } catch (e) { return []; }
  }

  function holidaysList() {
    try {
      var D = window.WFHolidays;
      return D && Array.isArray(D.holidays) ? D.holidays : [];
    } catch (e) { return []; }
  }

  function validData() {
    try {
      var D = window.WFHolidays;
      return !!(D && Array.isArray(D.holidays) && D.holidays.length && Array.isArray(D.regions) && D.regions.length);
    } catch (e) { return false; }
  }

  function isValidRegion(id) {
    id = String(id == null ? "" : id);
    if (!id) return false;
    var rs = regionsList();
    for (var i = 0; i < rs.length; i++) if (rs[i] && rs[i].id === id) return true;
    return false;
  }

  function regionById(id) {
    var rs = regionsList();
    for (var i = 0; i < rs.length; i++) if (rs[i] && rs[i].id === id) return rs[i];
    return null;
  }

  /* ① localStorage["wf_region_v1"] → ② 浏览器时区匹配 → ③ 回落 "cn" */
  function detectRegion() {
    try {
      var saved = "";
      try { saved = window.localStorage ? localStorage.getItem(REGION_KEY) : ""; } catch (e) { saved = ""; }
      if (saved && isValidRegion(saved)) return String(saved);
      var tz = "";
      try {
        if (window.Intl && Intl.DateTimeFormat) tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      } catch (e2) { tz = ""; }
      if (tz) {
        var rs = regionsList();
        for (var i = 0; i < rs.length; i++) {
          var r = rs[i];
          if (r && Array.isArray(r.tz) && r.tz.indexOf(tz) !== -1) return r.id;
        }
      }
      return "cn";
    } catch (e3) {
      return "cn";
    }
  }

  function setRegion(id) {
    id = String(id == null ? "" : id);
    if (!isValidRegion(id)) return false;
    state.region = id;
    try { localStorage.setItem(REGION_KEY, id); } catch (e) {}
    state.popOpen = false;
    render();
    return true;
  }

  /* ============================================================
     三、todayInfo(now, regionId) —— 纯函数
     ============================================================ */
  function expandDate(h, year) {
    if (!h) return null;
    if (h.md) {
      var m = /^(\d{2})-(\d{2})$/.exec(String(h.md));
      return m ? year + "-" + m[1] + "-" + m[2] : null;
    }
    if (h.dates) {
      var v = h.dates[String(year)];
      if (v && /^\d{4}-\d{2}-\d{2}$/.test(String(v))) return String(v);
    }
    return null;
  }

  /* 日历纯函数：某地区某月节日，按日期升序 [{ date, holidays: [{id,name,emoji,kind}] }] */
  function calEvents(regionId, year, month) {
    regionId = String(regionId == null ? "" : regionId);
    year = Number(year);
    month = Number(month);
    if (!isFinite(year) || year < 1900 || year > 2999 || !isFinite(month) || month < 1 || month > 12) return [];
    var map = {};
    holidaysList().forEach(function (h) {
      if (!h) return;
      var match;
      if (regionId === "global") match = h.region === "global";
      else match = h.region === regionId || h.region === "global";
      if (!match) return;
      var ds = expandDate(h, year);
      if (!ds) return;
      var p = parseYMD(ds);
      if (!p || p.m !== month) return;
      if (!map[ds]) map[ds] = { date: ds, holidays: [] };
      map[ds].holidays.push({ id: h.id, name: h.name, emoji: h.emoji || "", kind: h.kind || "" });
    });
    return Object.keys(map).sort().map(function (k) { return map[k]; });
  }

  function makeTodayItem(h, date) {
    return {
      id: h.id, name: h.name, en: h.en || "", emoji: h.emoji || "", kind: h.kind || "",
      greeting: h.greeting || "", wish: h.wish || "", date: date, region: h.region
    };
  }

  function makeUpcomingItem(h, date, daysUntil, isRegion) {
    return {
      id: h.id, name: h.name, en: h.en || "", emoji: h.emoji || "", kind: h.kind || "",
      greeting: h.greeting || "", wish: h.wish || "", region: h.region,
      date: date, daysUntil: daysUntil, isRegion: !!isRegion
    };
  }

  function cmpFuture(a, b) {
    if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
    if (a.isRegion !== b.isRegion) return a.isRegion ? -1 : 1;
    return a.order - b.order;
  }

  function todayInfo(now, regionId) {
    var holidays = holidaysList();
    var regId = isValidRegion(regionId) ? String(regionId) : (isValidRegion(state.region) ? state.region : "cn");
    var day = toDay(now == null ? (state.nowOverride || new Date()) : now);
    var today = dateStrOf(day);
    var y = day.getFullYear();
    var todayUTC = Date.UTC(y, day.getMonth(), day.getDate());

    var todayRaw = [], futureRaw = [];

    holidays.forEach(function (h, idx) {
      if (!h) return;
      if (h.region !== regId && h.region !== "global") return;
      var isRegion = h.region === regId;
      var hitToday = null, best = null;
      /* 跨年：11–12 月看下一年；1 月回看去年；+2 覆盖 400 天 */
      for (var yy = y - 1; yy <= y + 2; yy++) {
        var ds = expandDate(h, yy);
        if (!ds) continue;
        var p = parseYMD(ds);
        if (!p) continue;
        var diff = Math.round((Date.UTC(p.y, p.m - 1, p.d) - todayUTC) / DAY_MS);
        if (diff === 0 && !hitToday) hitToday = ds;
        if (diff >= 1 && diff <= NEXT_DAYS && (!best || diff < best.daysUntil)) best = { date: ds, daysUntil: diff };
      }
      if (hitToday) todayRaw.push({ item: makeTodayItem(h, hitToday), isRegion: isRegion, order: idx });
      if (best) futureRaw.push({ item: makeUpcomingItem(h, best.date, best.daysUntil, isRegion), daysUntil: best.daysUntil, isRegion: isRegion, order: idx });
    });

    /* 本地区优先，其次 global（同一天多个节时） */
    todayRaw.sort(function (a, b) {
      if (a.isRegion !== b.isRegion) return a.isRegion ? -1 : 1;
      return a.order - b.order;
    });
    var todayList = todayRaw.map(function (x) { return x.item; });

    futureRaw.sort(cmpFuture);
    var upcoming = futureRaw
      .filter(function (x) { return x.daysUntil >= 1 && x.daysUntil <= UPCOMING_DAYS; })
      .map(function (x) { return x.item; });
    var next = upcoming.length ? upcoming[0] : (futureRaw.length ? futureRaw[0].item : null);

    /* 今天世界其它地区在过的节（不含 global、不含本地区；同名去重） */
    var otherToday = [];
    var seen = {};
    holidays.forEach(function (h) {
      if (!h || !h.region || h.region === "global" || h.region === regId) return;
      var ds = expandDate(h, y);
      if (ds !== today) return;
      var rg = regionById(h.region);
      if (!rg) return;
      var key = String(h.name || h.id || "");
      if (seen[key]) return;
      seen[key] = 1;
      otherToday.push({ id: h.id, name: h.name, emoji: h.emoji || "", region: h.region, regionName: rg.name, flag: rg.flag || "" });
    });

    return {
      today: today,
      region: regId,
      todayList: todayList,
      upcoming: upcoming,
      next: next,
      otherToday: otherToday
    };
  }

  function setNow(v) {
    if (v == null || v === "") state.nowOverride = null;
    else if (v instanceof Date) state.nowOverride = isNaN(v.getTime()) ? null : new Date(v.getTime());
    else {
      var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(v).trim());
      state.nowOverride = m ? new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0) : null;
    }
    render();
    return state.nowOverride;
  }

  /* ============================================================
     四、首页「世界节日」条渲染
     ============================================================ */
  function hideStrip() {
    var sec = byId("festivalStrip");
    if (sec) {
      sec.hidden = true;
      sec.setAttribute("data-mode", "");
      sec.innerHTML = "";
    }
  }

  function popOptionsHTML() {
    var rs = regionsList();
    return rs.map(function (r) {
      if (!r) return "";
      var on = r.id === state.region;
      return '<button type="button" class="fs-region-opt' + (on ? " is-on" : "") + '" role="option" aria-selected="' + (on ? "true" : "false") + '" data-region="' + esc(r.id) + '">' +
        '<span class="fs-flag" aria-hidden="true">' + esc(r.flag || "") + '</span><span>' + esc(r.name || r.id) + '</span>' +
        (on ? '<i class="fs-opt-check" aria-hidden="true">✓</i>' : "") +
        "</button>";
    }).join("");
  }

  function headHTML(rg) {
    return '<header class="fs-head">' +
      '<p class="fs-eyebrow"><span class="fs-eyebrow-dot" aria-hidden="true"></span>WORLD FESTIVAL · 世界节日</p>' +
      '<div class="fs-region-wrap">' +
        '<button type="button" class="fs-region-btn" id="fsRegionBtn" aria-haspopup="listbox" aria-expanded="false" aria-controls="fsRegionPop">📍 <span class="fs-flag" aria-hidden="true">' + esc(rg.flag || "") + "</span> " + esc(rg.name || "") + ' <span class="fs-caret" aria-hidden="true">▾</span></button>' +
        '<div class="fs-region-pop" id="fsRegionPop" role="listbox" aria-label="选择所在地区" hidden>' + popOptionsHTML() + "</div>" +
      "</div>" +
    "</header>";
  }

  function metaHTML(holiday, rg) {
    return '<p class="fs-meta"><span class="fs-date">' + esc(fmtDateDot(holiday.date)) + "</span>" +
      '<span class="fs-dot" aria-hidden="true">·</span>' +
      "<span>" + esc((rg.flag ? rg.flag + " " : "") + (rg.name || "")) + "</span></p>";
  }

  function extraTags(list) {
    if (!list || !list.length) return "";
    return '<span class="fs-tags">' + list.map(function (h) {
      return '<span class="fs-tag">' + esc((h.emoji ? h.emoji + " " : "") + h.name) + "</span>";
    }).join("") + "</span>";
  }

  /* v3.1：元旦 / 元日 → 首页节日条里多一个「跨年接力」入口（过期不候的季节性入口；其它节日不出现） */
  function isNewYearHoliday(h) {
    if (!h) return false;
    return h.md === "01-01" || h.id === "g-newyear" || /元旦|元日|New Year/i.test(String(h.name || "") + " " + String(h.en || ""));
  }

  function newYearLink(holiday) {
    /* 元旦 / 元日 必出；此外每年 12-20 ~ 12-31 与 01-01 ~ 01-06 的「跨年窗口」内也顺带露出入口 */
    var now = state.nowOverride instanceof Date && !isNaN(state.nowOverride.getTime()) ? state.nowOverride : new Date();
    var y = now.getFullYear();
    var mo = now.getMonth() + 1;
    var md = mo * 100 + now.getDate();
    var inWindow = (md >= 1220 && md <= 1231) || (md >= 101 && md <= 106);
    var isNY = isNewYearHoliday(holiday);
    if (!isNY && !inWindow) return "";
    var hy = parseInt(String(holiday && holiday.date || "").slice(0, 4), 10);
    var target = isNY && isFinite(hy) ? hy : (mo === 1 ? y : y + 1);
    return ' <a class="btn btn-ghost btn-sm fs-ny-link" href="newyear.html">看 ' + target + " 跨年接力 →</a>";
  }

  function stripHTML(info, mode, holiday, rg) {
    var main = "";
    if (mode === "today") {
      main = '<div class="fs-main">' +
        '<div class="fs-emoji" aria-hidden="true">' + esc(holiday.emoji || "🎉") + "</div>" +
        '<div class="fs-body">' +
          '<div class="fs-title-row">' +
            '<h2 class="fs-title" id="fsTitle">今天是 · ' + esc((holiday.emoji ? holiday.emoji + " " : "") + holiday.name) + "</h2>" +
            extraTags(info.todayList.slice(1)) +
          "</div>" +
          metaHTML(holiday, rg) +
          '<p class="fs-greeting" id="fsGreeting">' + esc(holiday.greeting || "") + "</p>" +
          '<div class="fs-actions"><button type="button" class="btn btn-primary btn-sm" id="fsCardBtn">生成节日贺卡</button>' + newYearLink(holiday) + "</div>" +
        "</div>" +
      "</div>";
    } else if (mode === "soon") {
      var sameDay = info.upcoming.filter(function (u) {
        return u.date === holiday.date && u.id !== holiday.id;
      });
      main = '<div class="fs-main">' +
        '<div class="fs-emoji" aria-hidden="true">' + esc(holiday.emoji || "🎉") + "</div>" +
        '<div class="fs-body">' +
          '<p class="fs-countdown" id="fsCountdown">还有 ' + Number(holiday.daysUntil) + " 天</p>" +
          '<div class="fs-title-row">' +
            '<h2 class="fs-title" id="fsTitle">' + esc((holiday.emoji ? holiday.emoji + " " : "") + holiday.name) + "</h2>" +
            extraTags(sameDay) +
          "</div>" +
          metaHTML(holiday, rg) +
          '<p class="fs-greeting" id="fsGreeting">' + esc(holiday.wish || "") + "</p>" +
          '<div class="fs-actions"><button type="button" class="btn btn-primary btn-sm" id="fsCardBtn">提前写张贺卡</button>' + newYearLink(holiday) + "</div>" +
        "</div>" +
      "</div>";
    } else {
      main = '<div class="fs-compact">' +
        '<span class="fs-compact-k">下个节日</span>' +
        '<span class="fs-compact-dot" aria-hidden="true">·</span>' +
        '<span class="fs-compact-name" id="fsTitle">' + esc((holiday.emoji ? holiday.emoji + " " : "") + holiday.name) + "</span>" +
        '<span class="fs-compact-dot" aria-hidden="true">·</span>' +
        '<span class="fs-compact-cd" id="fsCountdown">还有 ' + Number(holiday.daysUntil) + " 天</span>" +
        '<span class="fs-compact-meta">' + esc(fmtDateDot(holiday.date) + " · " + (rg.flag ? rg.flag + " " : "") + (rg.name || "")) + "</span>" +
      "</div>";
    }

    var other = "";
    if (info.otherToday && info.otherToday.length) {
      var names = info.otherToday.map(function (o) {
        return esc((o.flag ? o.flag + " " : "") + o.regionName) + " · " + esc(o.name);
      }).join("；");
      other = '<p class="fs-other" id="fsOther">同一天，世界另一端也在过节：' + names + "</p>";
    }

    var calEntry = '<div class="fs-actions fs-cal-entry">' +
      '<button type="button" class="btn btn-ghost btn-sm" id="fsCalOpen" aria-label="打开世界节日日历">📅 节日日历</button>' +
      "</div>";

    return '<div class="container"><article class="fs-card' + (mode === "today" ? " fs-card--today" : "") + '">' +
      headHTML(rg) + main + other + calEntry +
      '<p class="fs-note">仅作祝福与提醒，不代表各地官方放假安排。</p>' +
      '<p class="sr-only" id="fsLive" aria-live="polite"></p>' +
      "</article></div>";
  }

  function syncPop() {
    var btn = byId("fsRegionBtn"), pop = byId("fsRegionPop");
    if (btn) btn.setAttribute("aria-expanded", state.popOpen ? "true" : "false");
    if (pop) pop.hidden = !state.popOpen;
  }

  function render() {
    var sec = byId("festivalStrip");
    try {
      if (!sec) return false;
      if (!validData()) {
        hideStrip();
        state.mode = "";
        state.holiday = null;
        return false;
      }
      if (!isValidRegion(state.region)) state.region = detectRegion();
      var info = todayInfo(undefined, state.region);
      state.info = info;

      var mode = "", holiday = null;
      if (info.todayList.length) {
        mode = "today";
        holiday = info.todayList[0];
      } else if (info.upcoming.length && info.upcoming[0].daysUntil <= SOON_DAYS) {
        mode = "soon";
        holiday = info.upcoming[0];
      } else if (info.next) {
        mode = "later";
        holiday = info.next;
      }
      if (!holiday) {
        hideStrip();
        state.mode = "";
        state.holiday = null;
        return false;
      }

      state.mode = mode;
      state.holiday = holiday;
      var rg = regionById(state.region) || regionsList()[0];

      sec.innerHTML = stripHTML(info, mode, holiday, rg);
      sec.className = "fs-strip fs-mode-" + mode;
      sec.setAttribute("data-mode", mode);
      sec.hidden = false;
      syncPop();

      if (mode === "today") announce("今天是 " + holiday.name + "：" + (holiday.greeting || ""));
      else if (mode === "soon") announce("还有 " + holiday.daysUntil + " 天是 " + holiday.name);
      else announce("下个节日 " + holiday.name + "，还有 " + holiday.daysUntil + " 天");
      return true;
    } catch (err) {
      hideStrip();
      state.mode = "";
      state.holiday = null;
      return false;
    }
  }

  /* ============================================================
     五、节日贺卡（Canvas 1080 × 1440，纯绘制）
     ============================================================ */
  function currentCard() {
    var h = state.holiday;
    if (!h) return null;
    var isToday = state.mode === "today";
    var text = String((isToday ? h.greeting : h.wish) || h.greeting || h.wish || "");
    var regFor = h.region === "global" ? state.region : h.region;
    var rg = regionById(regFor) || regionById(state.region) || regionsList()[0] || { id: "cn", name: "中国", flag: "🇨🇳" };
    var ds = String(h.date || "");
    var p = parseYMD(ds);
    return {
      id: String(h.id || "festival"),
      name: String(h.name || ""),
      emoji: String(h.emoji || "🎉"),
      isToday: isToday,
      text: text,
      region: rg,
      date: ds,
      dateText: p ? p.y + "年" + p.m + "月" + p.d + "日" : ""
    };
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function diamond(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.72, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.72, y);
    ctx.closePath();
    ctx.fill();
  }

  function hairline(ctx, x1, y1, x2, y2, color) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function fontPx(ctx, size) { ctx.font = ctx.font.replace(/\d+px/, size + "px"); }

  /* 文本超宽时逐级缩小字号，最多缩到 minSize */
  function fitText(ctx, text, maxWidth, baseSize, minSize) {
    var size = baseSize;
    var min = minSize || Math.max(14, Math.round(baseSize * 0.55));
    fontPx(ctx, size);
    while (size > min && ctx.measureText(String(text)).width > maxWidth) {
      size -= 2;
      fontPx(ctx, size);
    }
    return size;
  }

  function wrapText(ctx, text, maxWidth) {
    var chars = Array.from(String(text || "").replace(/\s+/g, " ").trim());
    var lines = [], cur = "";
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var test = cur + ch;
      if (cur && ctx.measureText(test).width > maxWidth) { lines.push(cur); cur = ch; }
      else cur = test;
    }
    if (cur || !lines.length) lines.push(cur);
    return lines;
  }

  /* 祝福语自动换行：尽量 ≤ maxLines 行；字号从大到小试；实在超行则末行加 …，绝不穿框 */
  function layoutLines(ctx, text, maxWidth, maxLines, sizes) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    for (var i = 0; i < sizes.length; i++) {
      ctx.font = "500 " + sizes[i] + "px " + SERIF;
      var all = wrapText(ctx, s, maxWidth);
      if (all.length <= maxLines) return { size: sizes[i], lines: all };
    }
    var sz = sizes[sizes.length - 1];
    ctx.font = "500 " + sz + "px " + SERIF;
    var lines = wrapText(ctx, s, maxWidth);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = last + "…";
    }
    return { size: sz, lines: lines };
  }

  function drawCard(cv) {
    cv = cv || byId("fsCardCanvas");
    if (!cv) return null;
    var card = state.card || currentCard();
    if (!card) return null;
    var W = 1080, H = 1440;
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext("2d");
    if (!ctx) return null;

    /* 夜空底色：#070c14 → #0e1826 */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#070c14");
    bg.addColorStop(0.55, "#0a1320");
    bg.addColorStop(1, "#0e1826");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* 暖金 / 青色氛围光 */
    var g1 = ctx.createRadialGradient(W / 2, 340, 20, W / 2, 340, 580);
    g1.addColorStop(0, "rgba(227,181,106,0.24)");
    g1.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(130, H - 150, 10, 130, H - 150, 460);
    g2.addColorStop(0, "rgba(90,210,196,0.12)");
    g2.addColorStop(1, "rgba(90,210,196,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
    var g3 = ctx.createRadialGradient(W - 90, 640, 10, W - 90, 640, 380);
    g3.addColorStop(0, "rgba(227,181,106,0.1)");
    g3.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = g3;
    ctx.fillRect(0, 0, W, H);

    /* 星点：确定性伪随机，不加载任何外部资源 */
    var seed = 20261222;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 76; i++) {
      var sx = Math.round(rnd() * W);
      var sy = Math.round(rnd() * H * 0.78);
      var sr = 0.8 + rnd() * 1.9;
      var sa = 0.2 + rnd() * 0.5;
      ctx.beginPath();
      ctx.fillStyle = "rgba(233,239,248," + sa.toFixed(2) + ")";
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 双层金线细框 */
    ctx.strokeStyle = "rgba(227,181,106,0.56)";
    ctx.lineWidth = 2.4;
    rr(ctx, 44, 44, W - 88, H - 88, 34);
    ctx.stroke();
    ctx.strokeStyle = "rgba(227,181,106,0.18)";
    ctx.lineWidth = 1.2;
    rr(ctx, 64, 64, W - 128, H - 128, 24);
    ctx.stroke();

    /* 四角角饰：L 形折角 + 小菱形 */
    [[44, 44, 1, 1], [W - 44, 44, -1, 1], [44, H - 44, 1, -1], [W - 44, H - 44, -1, -1]].forEach(function (c) {
      var x = c[0], y = c[1], dx = c[2], dy = c[3];
      ctx.strokeStyle = "rgba(227,181,106,0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + dx * 60, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * 60);
      ctx.stroke();
      ctx.fillStyle = "rgba(227,181,106,0.9)";
      diamond(ctx, x + dx * 26, y + dy * 26, 8);
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /* 顶部 eyebrow */
    ctx.fillStyle = "#b99457";
    ctx.font = "600 23px " + SANS;
    ctx.fillText("WORLD FOOTPRINTS · FESTIVAL CARD", W / 2, 150);
    hairline(ctx, 112, 150, 276, 150, "rgba(227,181,106,0.32)");
    hairline(ctx, W - 276, 150, W - 112, 150, "rgba(227,181,106,0.32)");

    /* 大 emoji（系统 emoji 字体） */
    var eg = ctx.createRadialGradient(W / 2, 356, 10, W / 2, 356, 190);
    eg.addColorStop(0, "rgba(227,181,106,0.2)");
    eg.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(W / 2, 356, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "150px " + EMOJI;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(card.emoji, W / 2, 356);

    /* 节日名大字（fitText ≤ 760px） */
    var gold = ctx.createLinearGradient(0, 500, 0, 630);
    gold.addColorStop(0, "#f8e0b0");
    gold.addColorStop(0.58, "#e3b56a");
    gold.addColorStop(1, "#c68f3d");
    ctx.save();
    ctx.fillStyle = gold;
    ctx.font = "700 108px " + SERIF;
    ctx.shadowColor = "rgba(227,181,106,0.3)";
    ctx.shadowBlur = 34;
    fitText(ctx, card.name, 760, 108, 48);
    ctx.fillText(card.name, W / 2, 570);
    ctx.restore();

    /* 日期与地区：「2026年12月22日 · 🇨🇳 中国」 */
    var meta = (card.dateText ? card.dateText + " · " : "") + ((card.region.flag || "") + " " + (card.region.name || "")).trim();
    ctx.fillStyle = "#b9c6d8";
    ctx.font = "500 32px " + MIX;
    fitText(ctx, meta, 820, 32, 20);
    ctx.fillText(meta, W / 2, 676);

    /* 分隔小饰线 */
    hairline(ctx, 240, 740, 508, 740, "rgba(227,181,106,0.32)");
    hairline(ctx, 572, 740, 840, 740, "rgba(227,181,106,0.32)");
    ctx.fillStyle = "rgba(227,181,106,0.85)";
    diamond(ctx, W / 2, 740, 9);

    /* 祝福语 / 预祝语：自动换行 ≤ 3 行，不穿框 */
    var lay = layoutLines(ctx, card.text, 820, 3, [46, 42, 38, 34, 30]);
    var lh = Math.round(lay.size * 1.64);
    var blockH = (lay.lines.length - 1) * lh;
    ctx.fillStyle = "#eef3fb";
    ctx.font = "500 " + lay.size + "px " + SERIF;
    var midY = 880;
    for (var li = 0; li < lay.lines.length; li++) {
      ctx.fillText(lay.lines[li], W / 2, midY - blockH / 2 + li * lh);
    }

    /* 分隔线 */
    hairline(ctx, 240, 1060, 840, 1060, "rgba(227,181,106,0.28)");

    /* 落款：世界足迹 · World Footprints + 昵称 + 「{year} · {节日名}」 */
    ctx.fillStyle = "#e9eff8";
    ctx.font = "600 40px " + SERIF;
    ctx.fillText("世界足迹 · World Footprints", W / 2, 1162);

    var nick = "";
    try {
      var u = window.WFAuth && typeof window.WFAuth.user === "function" ? window.WFAuth.user() : null;
      nick = (u && u.nickname) || "";
    } catch (e) { nick = ""; }
    nick = String(nick || "一位旅人");
    ctx.fillStyle = "#b99457";
    ctx.font = "500 30px " + MIX;
    var nickLine = "—— " + nick;
    fitText(ctx, nickLine, 820, 30, 18);
    ctx.fillText(nickLine, W / 2, 1234);

    var yr = card.date && /^\d{4}/.test(card.date) ? card.date.slice(0, 4) : String(new Date().getFullYear());
    ctx.fillStyle = "rgba(135,148,168,0.92)";
    ctx.font = "500 26px " + MIX;
    var foot = yr + " · " + card.name;
    fitText(ctx, foot, 820, 26, 16);
    ctx.fillText(foot, W / 2, 1298);

    return cv;
  }

  /* ============================================================
     六、贺卡弹层（openCard / closeCard）与复制祝福语
     ============================================================ */
  function ensureModal() {
    if (byId("fsCardModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="fs-modal" id="fsCardModal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="fsCardTitle">' +
        '<div class="fs-modal-backdrop" data-fs-close></div>' +
        '<div class="fs-card-panel" id="fsCardPanel" role="document">' +
          '<button class="fs-modal-close" type="button" id="fsCardClose" data-fs-close aria-label="关闭节日贺卡（Esc）">×</button>' +
          '<div class="fs-modal-head">' +
            '<h2 id="fsCardTitle">节日贺卡</h2>' +
            '<p class="fs-modal-sub" id="fsCardSub"></p>' +
          "</div>" +
          '<div class="fs-canvas-stage">' +
            '<canvas id="fsCardCanvas" width="1080" height="1440" role="img" aria-label="节日贺卡"></canvas>' +
          "</div>" +
          '<div class="fs-modal-actions">' +
            '<a class="btn btn-primary btn-sm" id="fsCardDownload" href="#" download="wf-festival.png">下载 PNG</a>' +
            '<button class="btn btn-ghost btn-sm" type="button" id="fsCardCopy">复制祝福语</button>' +
          "</div>" +
        "</div>" +
      "</div>";
    var modal = wrap.firstChild;
    if (!modal) return;
    document.body.appendChild(modal);

    if (window.WFUI && window.WFUI.bindModal) {
      cardCtrl = window.WFUI.bindModal(modal, {
        aria: true,
        mode: "class",
        panel: "#fsCardPanel",
        closeSelector: "[data-fs-close]",
        focusFirst: "#fsCardClose",
        trap: false,
        backdrop: false,
        restore: false,
        onClose: function () {
          if (state.calBackupHoliday) { state.holiday = state.calBackupHoliday; state.calBackupHoliday = null; }
          var back = state.cardOpener;
          state.cardOpener = null;
          if (!back || !document.contains(back)) back = byId("fsCardBtn");
          tryFocus(back);
        }
      });
    }

    modal.addEventListener("click", function (e) {
      if (e.target === modal || (e.target.closest && e.target.closest("[data-fs-close]"))) closeCard();
    });
    var copyBtn = byId("fsCardCopy");
    if (copyBtn) copyBtn.addEventListener("click", copyBlessing);
    var dl = byId("fsCardDownload");
    if (dl) dl.addEventListener("click", function (e) {
      var href = dl.getAttribute("href");
      if (!href || href === "#") e.preventDefault();
    });
  }

  function prepDownload(card) {
    var dl = byId("fsCardDownload"), cv = byId("fsCardCanvas");
    if (!dl || !cv) return;
    var digits = String(card.date || "").replace(/[^0-9]/g, "") || dateStrOf(new Date()).replace(/-/g, "");
    dl.setAttribute("download", "wf-festival-" + card.id + "-" + digits + ".png");
    dl.setAttribute("href", "#");
    dl.setAttribute("aria-disabled", "true");

    var done = function (url) {
      if (!url) return;
      if (state.cardUrl && state.cardUrl !== url) { try { URL.revokeObjectURL(state.cardUrl); } catch (e) {} }
      state.cardUrl = url;
      dl.setAttribute("href", url);
      dl.removeAttribute("aria-disabled");
    };
    var fallback = function () {
      try { done(cv.toDataURL("image/png")); } catch (e) {}
    };
    try {
      if (typeof cv.toBlob === "function") {
        cv.toBlob(function (blob) {
          if (blob) { try { done(URL.createObjectURL(blob)); } catch (e) { fallback(); } }
          else fallback();
        }, "image/png");
      } else fallback();
    } catch (e2) { fallback(); }
  }

  function openCard() {
    try {
      if (!state.holiday) render();
      var modal = byId("fsCardModal");
      if (!modal) { ensureModal(); modal = byId("fsCardModal"); }
      if (!modal || !state.holiday) return false;

      state.cardOpener = (window.WFUI && typeof window.WFUI.rememberFocus === "function")
        ? window.WFUI.rememberFocus()
        : document.activeElement;

      var card = currentCard();
      if (!card) return false;
      state.card = card;

      var sub = byId("fsCardSub");
      if (sub) sub.textContent = card.emoji + " " + card.name + " · " + (card.region.flag || "") + " " + (card.region.name || "");
      drawCard();
      prepDownload(card);

      if (cardCtrl) { cardCtrl.open(state.cardOpener); }
      else {
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else { document.body.classList.add("is-locked"); }
        var closeBtn = byId("fsCardClose");
        tryFocus(closeBtn);
        setTimeout(function () {
          if (!modal.classList.contains("is-open")) return;
          var a = document.activeElement;
          if (!a || !a.closest || !a.closest("#fsCardPanel")) tryFocus(closeBtn);
        }, 40);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function closeCard() {
    var modal = byId("fsCardModal");
    if (!modal || !modal.classList.contains("is-open")) return false;
    if (cardCtrl) { cardCtrl.close(); return true; }
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} } else { document.body.classList.remove("is-locked"); }
    if (state.calBackupHoliday) { state.holiday = state.calBackupHoliday; state.calBackupHoliday = null; }
    var back = state.cardOpener;
    state.cardOpener = null;
    if (!back || !document.contains(back)) back = byId("fsCardBtn");
    tryFocus(back);
    return true;
  }

  /* ============================================================
     六·补、节日日历弹层（#fsCalModal）
     ============================================================ */
  function ensureCalModal() {
    if (byId("fsCalModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="fs-modal fs-cal-modal" id="fsCalModal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="fsCalTitle" hidden>' +
        '<div class="fs-modal-backdrop" data-fs-cal-close></div>' +
        '<div class="fs-cal-panel" id="fsCalPanel" role="document">' +
          '<button class="fs-modal-close" type="button" data-fs-cal-close aria-label="关闭日历（Esc）">×</button>' +
          '<header class="fs-cal-head"><h2 id="fsCalTitle">世界节日日历</h2></header>' +
          '<div class="fs-cal-regions" id="fsCalRegions" role="group" aria-label="选择日历地区"></div>' +
          '<div class="fs-cal-nav">' +
            '<button type="button" id="fsCalPrev" aria-label="上一月">‹</button>' +
            '<div class="fs-cal-month" id="fsCalMonth"></div>' +
            '<button type="button" id="fsCalNext" aria-label="下一月">›</button>' +
          "</div>" +
          '<div class="fs-cal-grid" id="fsCalGrid"></div>' +
          '<div class="fs-cal-list" id="fsCalList"></div>' +
        "</div>" +
      "</div>";
    var modal = wrap.firstChild;
    if (!modal) return;
    document.body.appendChild(modal);
    if (window.WFUI && window.WFUI.bindModal) {
      calCtrl = window.WFUI.bindModal(modal, {
        aria: true,
        mode: "class",
        panel: "#fsCalPanel",
        closeSelector: "[data-fs-cal-close]",
        trap: false,
        focus: false,
        backdrop: false,
        restore: false,
        onClose: function () {
          state.calOpen = false;
          var back = state.calOpener;
          state.calOpener = null;
          if (!back || !document.contains(back)) back = byId("fsCalOpen");
          tryFocus(back);
        }
      });
    }
    modal.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target === modal || e.target.closest("[data-fs-cal-close]")) { closeCalendar(); return; }
      var reg = e.target.closest("[data-fs-region]");
      if (reg) { setCalRegion(reg.getAttribute("data-fs-region")); return; }
      var day = e.target.closest("[data-fs-date]");
      if (day) { selectCalDate(day.getAttribute("data-fs-date")); return; }
      var card = e.target.closest("[data-fs-card]");
      if (card) { openCardFor(card.getAttribute("data-fs-card")); return; }
      if (e.target.closest("#fsCalPrev")) { shiftMonth(-1); return; }
      if (e.target.closest("#fsCalNext")) { shiftMonth(1); return; }
    });
  }

  function renderCalRegions() {
    var box = byId("fsCalRegions");
    if (!box) return;
    var chips = [{ id: "global", name: "全球", flag: "🌍" }].concat(regionsList().map(function (r) {
      return { id: r.id, name: r.name, flag: r.flag || "" };
    }));
    box.innerHTML = chips.map(function (r) {
      var on = r.id === state.calRegion;
      return '<button type="button" class="fs-cal-chip' + (on ? " is-on" : "") + '" data-fs-region="' + esc(r.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<span class="fs-flag" aria-hidden="true">' + esc(r.flag) + "</span><span>" + esc(r.name) + "</span></button>";
    }).join("");
  }

  function renderCalGrid() {
    var grid = byId("fsCalGrid");
    if (!grid) return;
    var y = state.calYear, mo = state.calMonth;
    var firstDow = new Date(y, mo - 1, 1).getDay();
    var days = new Date(y, mo, 0).getDate();
    var events = calEvents(state.calRegion, y, mo);
    var byDate = {};
    events.forEach(function (e) { byDate[e.date] = e.holidays; });
    var today = dateStrOf(todayDay());
    var html = "";
    ["日", "一", "二", "三", "四", "五", "六"].forEach(function (h) {
      html += '<div class="fs-cal-head-cell">' + h + "</div>";
    });
    var i;
    for (i = 0; i < firstDow; i++) html += '<div class="fs-cal-pad" aria-hidden="true"></div>';
    for (var d = 1; d <= days; d++) {
      var ds = y + "-" + pad2(mo) + "-" + pad2(d);
      var evs = byDate[ds] || [];
      var cls = "fs-cal-day";
      if (ds === today) cls += " is-today";
      if (ds === state.calSel) cls += " is-sel";
      var label = d + "日" + (evs.length ? " · 有节日 " + evs.length + " 个" : "");
      var dot = evs.length
        ? '<span class="fs-cal-dot" aria-hidden="true">' + (evs.length > 1 ? evs.length : "•") + "</span>"
        : "";
      html += '<button type="button" class="' + cls + '" data-fs-date="' + ds + '" aria-pressed="' + (ds === state.calSel ? "true" : "false") + '" aria-label="' + esc(label) + '">' +
        '<span class="fs-cal-num">' + d + "</span>" + dot + "</button>";
    }
    grid.innerHTML = html;
  }

  function renderCalList() {
    var box = byId("fsCalList");
    if (!box) return;
    if (!state.calSel) {
      box.innerHTML = '<p class="fs-cal-empty">选一个日期，看看那天有什么节日。</p>';
      return;
    }
    var ev = calEvents(state.calRegion, state.calYear, state.calMonth).find(function (e) { return e.date === state.calSel; });
    if (!ev || !ev.holidays.length) {
      box.innerHTML = '<p class="fs-cal-empty">这一天没有节日。</p>';
      return;
    }
    var html = '<p class="fs-cal-list-date">' + esc(fmtDateDot(state.calSel)) + "</p>";
    ev.holidays.forEach(function (h) {
      html += '<div class="fs-cal-item">' +
        '<span class="fs-cal-item-emoji" aria-hidden="true">' + esc(h.emoji || "🎉") + "</span>" +
        '<span class="fs-cal-item-body"><b>' + esc(h.name) + '</b><span class="fs-cal-item-kind">' + esc(kindLabel(h.kind)) + "</span></span>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-fs-card="' + esc(h.id) + '">看贺卡</button>' +
        "</div>";
    });
    box.innerHTML = html;
  }

  function renderCalendar() {
    renderCalRegions();
    var m = byId("fsCalMonth");
    if (m) m.textContent = state.calYear + " 年 " + state.calMonth + " 月";
    renderCalGrid();
    renderCalList();
  }

  function shiftMonth(delta) {
    var m = state.calMonth + delta, y = state.calYear;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setCalMonth(y, m);
  }

  function setCalRegion(id) {
    id = String(id == null ? "" : id);
    var ok = id === "global" || isValidRegion(id);
    if (!ok) return false;
    state.calRegion = id;
    renderCalendar();
    return true;
  }

  function setCalMonth(year, month) {
    year = Number(year);
    month = Number(month);
    if (!isFinite(year) || year < 1900 || year > 2999 || !isFinite(month) || month < 1 || month > 12) return false;
    state.calYear = year;
    state.calMonth = month;
    var p = parseYMD(state.calSel);
    if (!p || p.y !== year || p.m !== month) state.calSel = null;
    renderCalendar();
    return true;
  }

  function selectCalDate(ds) {
    var p = parseYMD(ds);
    if (!p) return false;
    state.calSel = p.y + "-" + pad2(p.m) + "-" + pad2(p.d);
    state.calYear = p.y;
    state.calMonth = p.m;
    renderCalendar();
    return true;
  }

  function openCalendar() {
    try {
      if (!validData()) return false;
      ensureCalModal();
      var modal = byId("fsCalModal");
      if (!modal) return false;
      var now = todayDay();
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth() + 1;
      state.calSel = dateStrOf(now);
      if (!isValidRegion(state.region)) state.region = detectRegion();
      state.calRegion = isValidRegion(state.region) ? state.region : "cn";
      state.calOpen = true;
      if (state.calOpener == null) {
        state.calOpener = (window.WFUI && typeof window.WFUI.rememberFocus === "function")
          ? window.WFUI.rememberFocus() : document.activeElement;
      }
      renderCalendar();
      if (calCtrl) { calCtrl.open(state.calOpener); }
      else {
        modal.hidden = false;
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else { document.body.classList.add("is-locked"); }
        if (window.WFUI && typeof window.WFUI.trapFocus === "function") window.WFUI.trapFocus(modal);
        tryFocus(byId("fsCalPrev"));
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function closeCalendar() {
    var modal = byId("fsCalModal");
    if (!modal || !state.calOpen) return false;
    state.calOpen = false;
    if (calCtrl) { calCtrl.close(); return true; }
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    modal.hidden = true;
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} } else { document.body.classList.remove("is-locked"); }
    var back = state.calOpener;
    state.calOpener = null;
    if (!back || !document.contains(back)) back = byId("fsCalOpen");
    tryFocus(back);
    return true;
  }

  function openCardFor(id) {
    var h = null;
    holidaysList().forEach(function (x) { if (String(x.id) === String(id)) h = x; });
    if (!h) return false;
    var ds = expandDate(h, state.calYear) || expandDate(h, new Date().getFullYear());
    if (!ds) return false;
    state.calBackupHoliday = state.holiday;
    state.holiday = {
      id: h.id, name: h.name, en: h.en || "", emoji: h.emoji || "", kind: h.kind || "",
      greeting: h.greeting || "", wish: h.wish || "", date: ds, region: h.region
    };
    var ok = openCard();
    if (!ok) { state.holiday = state.calBackupHoliday; state.calBackupHoliday = null; }
    return ok;
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }

  function copyBlessing() {
    var card = state.card || currentCard();
    if (!card) return;
    var text = card.text + " —— 来自世界足迹的" + card.name + "祝福";
    var done = function () { toast("已复制"); announce("已复制"); };
    var fail = function () { toast("复制失败，请手动长按复制"); announce("复制失败"); };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        navigator.clipboard.writeText(text).then(done, function () {
          if (legacyCopy(text)) done(); else fail();
        });
        return;
      } catch (e) {}
    }
    if (legacyCopy(text)) done(); else fail();
  }

  /* ============================================================
     七、事件绑定与启动
     ============================================================ */
  function panelFocusables(sel) {
    var panel = byId(sel || "fsCardPanel");
    if (!panel) return [];
    var list = panel.querySelectorAll('a[href],button:not([disabled]):not([hidden]),[tabindex]:not([tabindex="-1"])');
    return Array.prototype.slice.call(list).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }

  function trapTabIn(sel, e) {
    var list = panelFocusables(sel);
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); tryFocus(last); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); tryFocus(first); }
  }

  function trapTab(e) { trapTabIn("fsCardPanel", e); }

  function trapCalTab(e) { trapTabIn("fsCalPanel", e); }

  function onSecClick(e) {
    if (!e.target || !e.target.closest) return;
    var opt = e.target.closest("[data-region]");
    if (opt) {
      var id = opt.getAttribute("data-region");
      if (isValidRegion(id)) {
        state.popOpen = false;
        setRegion(id);
        tryFocus(byId("fsRegionBtn"));
      } else {
        state.popOpen = false;
        syncPop();
      }
      return;
    }
    if (e.target.closest("#fsRegionBtn")) {
      state.popOpen = !state.popOpen;
      syncPop();
      return;
    }
    if (e.target.closest("#fsCardBtn")) {
      openCard();
      return;
    }
    if (e.target.closest("#fsCalOpen")) {
      openCalendar();
    }
  }

  function onDocClick(e) {
    if (!state.popOpen) return;
    if (e.target && e.target.closest && e.target.closest(".fs-region-wrap")) return;
    state.popOpen = false;
    syncPop();
  }

  function onKeydown(e) {
    var modal = byId("fsCardModal");
    var modalOpen = !!(modal && modal.classList.contains("is-open"));
    if (modalOpen) {
      if (e.key === "Tab") { trapTab(e); return; }
      return;
    }
    var cal = byId("fsCalModal");
    var calOpen = !!(cal && cal.classList.contains("is-open"));
    if (calOpen) {
      if (e.key === "Tab") { trapCalTab(e); return; }
      return;
    }
    if (e.key === "Escape" && state.popOpen) {
      state.popOpen = false;
      syncPop();
      tryFocus(byId("fsRegionBtn"));
    }
  }

  var bound = false;
  function bindDoc() {
    if (bound) return;
    bound = true;
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeydown);
  }

  var inited = false;
  function init() {
    if (inited) return;
    inited = true;
    try {
      var sec = byId("festivalStrip");
      if (!sec) return;
      bindDoc();
      ensureModal();
      ensureCalModal();
      if (!validData()) { hideStrip(); return; }
      if (!sec._fsBound) {
        sec._fsBound = true;
        sec.addEventListener("click", onSecClick);
      }
      state.region = detectRegion();
      render();
    } catch (err) {
      hideStrip();
      state.mode = "";
      state.holiday = null;
    }
  }

  function getCardCanvas() { return byId("fsCardCanvas"); }

  window.WFFestival = {
    state: state,
    detectRegion: detectRegion,
    setRegion: setRegion,
    todayInfo: todayInfo,
    setNow: setNow,
    render: render,
    openCard: openCard,
    closeCard: closeCard,
    getCardCanvas: getCardCanvas,
    init: init,
    openCalendar: openCalendar,
    closeCalendar: closeCalendar,
    calEvents: calEvents,
    setCalMonth: setCalMonth,
    setCalRegion: setCalRegion,
    selectCalDate: selectCalDate
  };

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init);
  else init();
})();