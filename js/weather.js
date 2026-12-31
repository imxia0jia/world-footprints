(function () {
  "use strict";

  var MOOD_ORDER = ["开心", "震撼", "平静", "想念", "疲惫", "自由"];

  var WEATHER = {
    "开心": { weather: "晴", icon: "☀️", line: "云都散开了，光线是亮的。" },
    "震撼": { weather: "霞光", icon: "✨", line: "山风掀开云，光一下子落下来。" },
    "平静": { weather: "微风多云", icon: "🌤️", line: "风不大，云走得很慢。" },
    "想念": { weather: "微雨", icon: "🌧️", line: "雨下得很轻，像有人在远处念名字。" },
    "疲惫": { weather: "起雾", icon: "🌫️", line: "雾还没散，脚步慢一点也没关系。" },
    "自由": { weather: "长风", icon: "🍃", line: "风从耳边过去，方向自己定。" }
  };

  var DAY_MS = 24 * 60 * 60 * 1000;

  var state = {
    rows: [],
    counts: {},
    selected: "",
    ready: false,
    bound: false,
    nowOverride: null
  };

  function $(id) { return document.getElementById(id); }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function clean(v) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  }

  function pad2(n) { return String(n).padStart(2, "0"); }

  function tsOf(v) {
    if (!v) return null;
    var t = new Date(v).getTime();
    return isFinite(t) ? t : null;
  }

  function parseNow(v) {
    if (v instanceof Date) return isFinite(v.getTime()) ? v : new Date();
    if (v == null) return new Date();
    var t = new Date(v).getTime();
    return isFinite(t) ? new Date(t) : new Date();
  }

  function getNow() { return state.nowOverride || new Date(); }

  function dateTs(row) {
    if (!row) return null;
    return tsOf(row.visit_date || row.created_at);
  }

  function isValidMood(m) {
    return MOOD_ORDER.indexOf(m) >= 0;
  }

  function inWindow(ts, nowD) {
    if (ts === null) return false;
    var start = new Date(nowD); start.setHours(0, 0, 0, 0);
    var end = start.getTime() + DAY_MS - 1;
    var begin = start.getTime() - 6 * DAY_MS;
    return ts >= begin && ts <= end;
  }

  function sameDay(ts, nowD) {
    if (ts === null) return false;
    var d = new Date(ts);
    return d.getFullYear() === nowD.getFullYear() && d.getMonth() === nowD.getMonth() && d.getDate() === nowD.getDate();
  }

  function fmtDate(ts) {
    if (ts === null) return "";
    var d = new Date(ts);
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
  }

  function landmarks() { return window.LANDMARKS || []; }

  function findLm(id) {
    var list = landmarks();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function weatherOf(mood) {
    var m = clean(mood);
    if (!isValidMood(m)) return null;
    var w = WEATHER[m];
    return { mood: m, weather: w.weather, icon: w.icon, line: w.line };
  }

  function countsOf(rows, now) {
    var counts = {};
    MOOD_ORDER.forEach(function (m) { counts[m] = 0; });
    var rowsArr = Array.isArray(rows) ? rows : [];
    var nowD = parseNow(now == null ? getNow() : now);
    rowsArr.forEach(function (r) {
      if (!r) return;
      var m = clean(r.mood);
      if (!isValidMood(m)) return;
      var ts = dateTs(r);
      if (!inWindow(ts, nowD)) return;
      counts[m]++;
    });
    return counts;
  }

  function cmpRecent(a, b) {
    var fa = dateTs(a);
    var fb = dateTs(b);
    if (window.WFNet && typeof window.WFNet.cmpTime === "function") {
      return window.WFNet.cmpTime(fa, fb, -1);
    }
    if (fa === null && fb === null) return 0;
    if (fa === null) return 1;
    if (fb === null) return -1;
    return fb - fa;
  }

  function recentRows(rows, mood, now, limit) {
    var m = clean(mood);
    if (!isValidMood(m)) return [];
    var rowsArr = Array.isArray(rows) ? rows : [];
    var nowD = parseNow(now == null ? getNow() : now);
    var list = rowsArr.filter(function (r) {
      if (!r) return false;
      if (clean(r.mood) !== m) return false;
      var ts = dateTs(r);
      return inWindow(ts, nowD);
    });
    list.sort(cmpRecent);
    var lim = typeof limit === "number" && limit > 0 ? limit : 3;
    return list.slice(0, lim);
  }

  function badgeOf(rows, lmId, now) {
    var id = clean(lmId);
    if (!id) return null;
    var rowsArr = Array.isArray(rows) ? rows : [];
    var nowD = parseNow(now == null ? getNow() : now);
    var counts = {};
    MOOD_ORDER.forEach(function (m) { counts[m] = 0; });
    rowsArr.forEach(function (r) {
      if (!r) return;
      if (r.kind === "custom") return;
      if (clean(r.landmark_id) !== id) return;
      var m = clean(r.mood);
      if (!isValidMood(m)) return;
      if (!sameDay(dateTs(r), nowD)) return;
      counts[m]++;
    });
    var best = "";
    var bestN = 0;
    MOOD_ORDER.forEach(function (m) {
      if (counts[m] > bestN) { bestN = counts[m]; best = m; }
    });
    if (!best) return null;
    var w = WEATHER[best];
    return { mood: best, weather: w.weather, icon: w.icon };
  }

  function defaultMoodOf(rows, now) {
    var counts = countsOf(rows, now);
    var best = "";
    var bestN = 0;
    MOOD_ORDER.forEach(function (m) {
      if (counts[m] > bestN) { bestN = counts[m]; best = m; }
    });
    return best;
  }

  function placeOf(row) {
    var lm = findLm(row.landmark_id);
    if (lm && lm.name) return clean(lm.name);
    var p = clean(row.place_name);
    return p || "自由地点";
  }

  function nickOf(row) {
    var n = clean(row.nickname);
    return !n || n === "匿名旅人" ? "匿名旅人" : n;
  }

  function renderChips() {
    var chips = $("mcChips");
    if (!chips) return;
    state.counts = countsOf(state.rows, getNow());
    chips.innerHTML = MOOD_ORDER.map(function (m) {
      var w = WEATHER[m];
      var pressed = m === state.selected;
      var label = esc(w.weather + " · " + m + "，近 7 天 " + state.counts[m] + " 条");
      return '<button type="button" class="mc-chip" data-mood="' + esc(m) + '" aria-pressed="' + pressed + '" aria-label="' + label + '">' +
        '<span class="mc-chip-icon" aria-hidden="true">' + w.icon + "</span>" +
        '<span class="mc-chip-wx">' + esc(w.weather) + "</span>" +
        '<span class="mc-chip-sep" aria-hidden="true">·</span>' +
        '<span class="mc-chip-mood">' + esc(m) + "</span>" +
        '<span class="mc-chip-count">近 7 天 · ' + state.counts[m] + " 条</span></button>";
    }).join("");
  }

  function renderList() {
    var list = $("mcList");
    var empty = $("mcEmpty");
    var live = $("mcLive");
    var m = clean(state.selected);
    if (!isValidMood(m)) return;
    var w = WEATHER[m];
    var lineHtml = '<p class="mc-line"><span class="mc-line-icon" aria-hidden="true">' + w.icon + "</span>" +
      '<span class="mc-line-text">' + esc(w.weather + " · " + m + " —— " + w.line) + "</span></p>";
    var rows = recentRows(state.rows, m, getNow(), 3);
    var itemsHtml = rows.map(function (r) {
      var quote = clean(r.message);
      var place = placeOf(r);
      var nick = nickOf(r);
      var date = fmtDate(dateTs(r));
      var quoteHtml = quote ? '<p class="mc-quote">' + esc(quote) + "</p>" : "";
      var metaParts = ['<span class="mc-place">' + esc(place) + "</span>", '<span class="mc-who">' + esc(nick) + "</span>"];
      if (date) metaParts.push('<span class="mc-date">' + esc(date) + "</span>");
      return '<article class="mc-item" data-mood="' + esc(m) + '">' + quoteHtml +
        '<p class="mc-meta">' + metaParts.join("") + "</p></article>";
    }).join("");
    if (list) list.innerHTML = lineHtml + itemsHtml;
    if (empty) empty.hidden = rows.length > 0;
    if (live) live.textContent = "共 " + state.counts[m] + " 条「" + w.weather + " · " + m + "」";
  }

  function render() {
    var sec = $("moodcast");
    if (!sec) return;
    state.counts = countsOf(state.rows, getNow());
    var total = MOOD_ORDER.reduce(function (s, m) { return s + state.counts[m]; }, 0);
    if (total === 0) {
      sec.hidden = true;
      state.selected = "";
      var chips0 = $("mcChips"); if (chips0) chips0.innerHTML = "";
      var list0 = $("mcList"); if (list0) list0.innerHTML = "";
      var empty0 = $("mcEmpty"); if (empty0) empty0.hidden = true;
      var live0 = $("mcLive"); if (live0) live0.textContent = "";
      state.ready = true;
      return;
    }
    sec.hidden = false;
    if (!isValidMood(state.selected)) state.selected = defaultMoodOf(state.rows, getNow());
    renderChips();
    renderList();
  }

  function selectMood(m) {
    if (!isValidMood(m)) return;
    state.selected = m;
    renderChips();
    renderList();
  }

  function ensureBound() {
    if (state.bound) return;
    var chips = $("mcChips");
    if (!chips) return;
    chips.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".mc-chip") : null;
      if (!btn) return;
      var m = btn.getAttribute("data-mood");
      if (m) selectMood(m);
    });
    chips.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var btns = Array.prototype.slice.call(chips.querySelectorAll(".mc-chip"));
      if (!btns.length) return;
      var idx = btns.indexOf(document.activeElement);
      if (idx < 0) return;
      var next = e.key === "ArrowLeft" ? (idx - 1 + btns.length) % btns.length : (idx + 1) % btns.length;
      btns[next].focus();
      e.preventDefault();
    });
    state.bound = true;
  }

  function update(rows) {
    try {
      ensureBound();
      state.rows = Array.isArray(rows) ? rows : [];
      render();
    } catch (e) {
      var sec = $("moodcast");
      if (sec) sec.hidden = true;
      state.selected = "";
      state.ready = true;
    }
  }

  function setNow(value) {
    state.nowOverride = parseNow(value);
  }

  function resetNow() {
    state.nowOverride = null;
  }

  function start() {
    ensureBound();
    if (!state.ready) render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.WFWeather = {
    MOOD_ORDER: MOOD_ORDER,
    WEATHER: WEATHER,
    weatherOf: weatherOf,
    countsOf: countsOf,
    recentRows: recentRows,
    badgeOf: badgeOf,
    defaultMoodOf: defaultMoodOf,
    setNow: setNow,
    resetNow: resetNow,
    update: update,
    state: state
  };
})();
