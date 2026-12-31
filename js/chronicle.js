(function () {
  "use strict";

  var PAGE_SIZE = 5;

  var MOOD_EMOJI = {
    "开心": "😄",
    "震撼": "😮",
    "平静": "😌",
    "想念": "🥹",
    "疲惫": "😮‍💨",
    "自由": "🕊️"
  };

  var state = {
    lmId: null,
    entries: [],
    expanded: false,
    bound: false,
    rows: []
  };

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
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

  function landmarks() { return window.LANDMARKS || []; }

  function findLm(id) {
    var list = landmarks();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function isLandmarkRow(r) {
    return !!(r && r.kind !== "custom" && r.landmark_id && r.landmark_id !== "custom");
  }

  function cmpArrival(a, b) {
    var fa = (a && (a.created_at || a.visit_date)) || "";
    var fb = (b && (b.created_at || b.visit_date)) || "";
    if (window.WFNet && typeof window.WFNet.cmpTime === "function") return window.WFNet.cmpTime(fa, fb, 1);
    var ta = tsOf(fa), tb = tsOf(fb);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1;
    if (tb === null) return -1;
    return ta - tb;
  }

  function validRows(rows) {
    var arr = Array.isArray(rows) ? rows : [];
    var seen = {};
    var out = [];
    arr.forEach(function (r) {
      if (!r || typeof r !== "object") return;
      if (!isLandmarkRow(r)) return;
      if (!findLm(r.landmark_id)) return;
      if (r.id != null) {
        var k = String(r.id);
        if (seen[k]) return;
        seen[k] = true;
      }
      out.push(r);
    });
    return out;
  }

  function entriesOf(lmId, rows) {
    var id = clean(lmId);
    if (!id) return [];
    var list = validRows(rows).filter(function (r) { return String(r.landmark_id) === id; });
    list.sort(cmpArrival);
    return list.map(function (r, i) { return { ordinal: i + 1, row: r }; });
  }

  function pagesOf(rows) {
    return validRows(rows).length;
  }

  function ordinalMap(rows) {
    var groups = {};
    validRows(rows).forEach(function (r) {
      (groups[r.landmark_id] = groups[r.landmark_id] || []).push(r);
    });
    var out = {};
    Object.keys(groups).forEach(function (lmId) {
      var list = groups[lmId].slice().sort(cmpArrival);
      list.forEach(function (r, i) {
        if (r && r.id != null) {
          out[String(r.id)] = { ordinal: i + 1, arrivals: list.length, landmarkId: lmId };
        }
      });
    });
    return out;
  }

  function nickOf(row) {
    var nick = clean(row && row.nickname);
    return !nick || nick === "匿名旅人" ? "匿名旅人" : nick;
  }

  function chronicleDate(row) {
    var v = row && (row.visit_date || row.created_at);
    if (!v) return "日期未记";
    var d = new Date(v);
    if (isNaN(d.getTime())) return "日期未记";
    return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
  }

  function moodLabel(mood) {
    var m = clean(mood);
    if (!m) return "";
    var emoji = MOOD_EMOJI[m] || "";
    return emoji ? emoji + " " + m : m;
  }

  function sayOf(row) {
    var t = clean(row && row.message);
    if (!t) return "这一页没有留下句子。";
    var chars = Array.from(t);
    if (chars.length > 60) return chars.slice(0, 60).join("") + "…";
    return t;
  }

  function itemHTML(entry) {
    var r = entry.row;
    var no = "第 " + entry.ordinal + " 位到达这里的人";
    var nick = nickOf(r);
    var date = chronicleDate(r);
    var mood = moodLabel(r.mood);
    var say = sayOf(r);
    var meta = '<div class="am-chronicle-meta"><b class="am-chronicle-nick">' + esc(nick) + "</b>" +
      '<span class="am-chronicle-date">' + esc(date) + "</span>" +
      (mood ? '<span class="am-chronicle-mood">' + esc(mood) + "</span>" : "") +
      "</div>";
    return '<li class="am-chronicle-item">' +
      '<span class="am-chronicle-no">' + esc(no) + "</span>" + meta +
      '<p class="am-chronicle-say">' + esc(say) + "</p></li>";
  }

  function renderListAndMore() {
    var list = $("amChronicleList");
    var more = $("amChronicleMore");
    var n = state.entries.length;
    if (list) { list.innerHTML = ""; list.hidden = n === 0; }
    if (n === 0) {
      if (more) { more.hidden = true; more.setAttribute("aria-expanded", "false"); }
      return;
    }
    var reversed = state.entries.slice().reverse();
    var shown = state.expanded ? reversed : reversed.slice(0, PAGE_SIZE);
    if (list) { list.innerHTML = shown.map(itemHTML).join(""); list.hidden = false; }
    if (more) {
      more.hidden = n <= PAGE_SIZE;
      more.setAttribute("aria-expanded", String(state.expanded));
      more.textContent = state.expanded ? "收起" : "展开更早的 " + Math.max(0, n - PAGE_SIZE) + " 页";
    }
  }

  function render() {
    var sec = $("amChronicle");
    if (!sec) return;
    var title = $("amChronicleTitle");
    var count = $("amChronicleCount");
    var lead = $("amChronicleLead");
    var empty = $("amChronicleEmpty");
    var first = $("amChronicleFirst");
    var name = state.lmId && findLm(state.lmId) ? clean(findLm(state.lmId).name) : "";
    var titleText = name ? name + "编年史" : "地标编年史";
    if (title) title.textContent = titleText;
    sec.setAttribute("aria-label", titleText);
    var n = state.entries.length;
    if (count) count.textContent = n ? "共 " + n + " 页 · 从第 1 位到第 " + n + " 位" : "还没有";
    if (lead) lead.hidden = n === 0;
    if (empty) empty.hidden = n > 0;
    if (first) first.setAttribute("href", state.lmId ? "index.html?lm=" + encodeURIComponent(state.lmId) + "#checkin" : "index.html#checkin");
    renderListAndMore();
  }

  function ensureBound() {
    if (state.bound) return;
    var more = $("amChronicleMore");
    if (!more) return;
    more.addEventListener("click", function () {
      state.expanded = !state.expanded;
      renderListAndMore();
    });
    state.bound = true;
  }

  function show(lm, rows) {
    try {
      ensureBound();
      state.rows = Array.isArray(rows) ? rows : [];
      state.lmId = lm && lm.id ? lm.id : null;
      state.expanded = false;
      state.entries = entriesOf(state.lmId, state.rows);
      render();
    } catch (e) {
      state.entries = [];
      state.rows = [];
      state.expanded = false;
      try { render(); } catch (e2) {}
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensureBound);
  else ensureBound();

  window.WFChronicle = {
    PAGE_SIZE: PAGE_SIZE,
    isLandmarkRow: isLandmarkRow,
    cmpArrival: cmpArrival,
    ordinalMap: ordinalMap,
    entriesOf: entriesOf,
    pagesOf: pagesOf,
    show: show,
    bind: ensureBound,
    state: state
  };
})();
