/* ============================================================
   v2.3 · 「今日一景 · 世界日历」（js/daily.js）
   ------------------------------------------------------------
   · 每天按本地日期确定性选一座地标：同一天全站一致，跨日轮换
       idx = (y * 372 + (m + 1) * 31 + d) % LANDMARKS.length
   · 展示：封面（safeMediaUrl）、中英文名、国家 · 大洲、desc、
     「已有 N 位旅人在这里留影」（由 footprints 统计，加载完成后补数字）
   · CTA「去这里打卡 →」：复用首页 WFApp.focusLandmark + WFApp.openCheckin
   · 余力：本周最热地标 TOP3（近 7 天 footprints 按地标计数，没数据就隐藏）
   数据：app.js refresh() 后用同一份 WFStore.list() 结果调 WFDaily.update(rows)；
         本地演示 / 云端两种模式走同一套；拿不到 rows 时只隐藏人数与 TOP3，不报错。
   ============================================================ */
window.WFDaily = (function () {
  "use strict";

  var DAY_MS = 24 * 60 * 60 * 1000;
  var state = { rows: null, lm: null };

  function $(sel) { return document.querySelector(sel); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safe(url) {
    try {
      if (window.WFNet && typeof window.WFNet.safeMediaUrl === "function") return window.WFNet.safeMediaUrl(url);
    } catch (e) {}
    var s = String(url == null ? "" : url).trim();
    if (!s || /^\/\//.test(s)) return "";
    if (/^(https:\/\/|data:image\/)/i.test(s)) return s;
    if (!/^[a-zA-Z][a-zA-Z0-9+.\-]*:/.test(s) && s.indexOf("\\") === -1) return s;
    return "";
  }
  function landmarks() { return window.LANDMARKS || []; }
  function findLm(id) {
    var list = landmarks();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* 今日一景：按本地日期确定性选取（same day → same landmark） */
  function pickFor(date) {
    var list = landmarks();
    if (!list.length) return null;
    var d = date instanceof Date ? date : (date ? new Date(date) : new Date());
    if (isNaN(d.getTime())) d = new Date();
    var y = d.getFullYear();
    var m = d.getMonth() + 1; /* 1–12 */
    var day = d.getDate();
    var idx = Math.abs((y * 372 + m * 31 + day) % list.length);
    return list[idx];
  }

  function dateLabel(date) {
    var d = date instanceof Date ? date : new Date();
    var wd = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
    return (d.getMonth() + 1) + " 月 " + d.getDate() + " 日 · 星期" + wd;
  }

  function isLandmarkRow(r) {
    return !!(r && r.kind !== "custom" && r.landmark_id && r.landmark_id !== "custom");
  }

  /* 这座地标已有多少旅人留影（按记录数；rows 还没到位时返回 null → 人数行先隐藏） */
  function countFor(lmId) {
    if (!state.rows) return null;
    var n = 0;
    state.rows.forEach(function (r) { if (isLandmarkRow(r) && r.landmark_id === lmId) n++; });
    return n;
  }

  /* 本周最热地标 TOP3：近 7 天 footprints 按地标计数，没数据返回 []（UI 隐藏） */
  function hotTop3(rows, now) {
    var t = (now instanceof Date ? now : new Date()).getTime();
    var from = t - 7 * DAY_MS;
    var bucket = {};
    (rows || []).forEach(function (r) {
      if (!isLandmarkRow(r)) return;
      var ts = new Date(r.created_at || r.visit_date || 0).getTime();
      if (isNaN(ts) || ts < from || ts > t + 60000) return;
      bucket[r.landmark_id] = (bucket[r.landmark_id] || 0) + 1;
    });
    return Object.keys(bucket).map(function (id) { return { id: id, n: bucket[id] }; })
      .filter(function (x) { return x.n > 0; })
      .sort(function (a, b) {
        if (b.n !== a.n) return b.n - a.n;
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      })
      .slice(0, 3);
  }

  function renderHot(rows) {
    var box = $("#dailyHot"), list = $("#dailyHotList"), card = $("#dailyCard");
    if (!box || !list) return;
    var top = hotTop3(rows);
    if (!top.length) {
      box.hidden = true;
      list.innerHTML = "";
      if (card) card.classList.remove("has-hot");
      return;
    }
    list.innerHTML = top.map(function (x, i) {
      var lm = findLm(x.id);
      return '<li><span class="hot-rank" aria-hidden="true">' + (i + 1) + "</span>" +
        '<span class="hot-name">' + esc(lm ? lm.name : x.id) + "</span>" +
        '<span class="hot-n">' + x.n + " 张</span></li>";
    }).join("");
    box.hidden = false;
    if (card) card.classList.add("has-hot");
  }

  function render() {
    var sec = $("#daily"), card = $("#dailyCard");
    if (!sec || !card) return;
    var lm = state.lm || (state.lm = pickFor(new Date()));
    if (!lm) { sec.hidden = true; return; }
    var list = landmarks();
    var order = list.indexOf(lm) + 1;

    card.setAttribute("data-lm", lm.id);
    var img = $("#dailyCover");
    if (img) {
      var src = safe(lm.cover);
      if (src && img.getAttribute("src") !== src) img.src = src;
      img.alt = (lm.name || "") + "（" + (lm.en || "") + "）封面";
    }
    var nameEl = $("#dailyName"); if (nameEl) nameEl.textContent = lm.name || "";
    var enEl = $("#dailyEn"); if (enEl) enEl.textContent = lm.en || "";
    var metaEl = $("#dailyMeta"); if (metaEl) metaEl.textContent = "第 " + order + " 站 · " + (lm.country || "") + " · " + (lm.continent || "");
    var descEl = $("#dailyDesc"); if (descEl) descEl.textContent = lm.desc || "";
    var dateEl = $("#dailyDate"); if (dateEl) dateEl.textContent = dateLabel(new Date());

    var cnt = countFor(lm.id);
    var countEl = $("#dailyCount");
    if (countEl) {
      if (cnt == null) { countEl.hidden = true; countEl.textContent = ""; }
      else { countEl.hidden = false; countEl.innerHTML = "已有 <b>" + cnt + "</b> 位旅人在这里留影"; }
    }
    var hot = $("#dailyHot");
    if (state.rows) renderHot(state.rows);
    else if (hot) { hot.hidden = true; if (card) card.classList.remove("has-hot"); }
    /* v3.8：CTA 旁的「看攻略 →」直达 guide.html?lm=<今日地标 id> 单站攻略页 */
    var guideEl = $("#dailyGuide");
    if (guideEl) guideEl.setAttribute("href", "guide.html?lm=" + encodeURIComponent(lm.id));
    sec.hidden = false;
  }

  /* app.js refresh() 拿到 rows 后调用（本地演示 / 云端同一份数据） */
  function update(rows) {
    state.rows = Array.isArray(rows) ? rows : [];
    render();
  }

  function bindCta() {
    var btn = $("#dailyCta");
    if (!btn || btn._wfBound) return;
    btn._wfBound = true;
    btn.addEventListener("click", function () {
      var lm = state.lm || pickFor(new Date());
      if (!lm) return;
      var selected = false;
      try {
        if (window.WFApp && typeof window.WFApp.focusLandmark === "function") {
          window.WFApp.focusLandmark(lm.id);
          selected = true;
        }
      } catch (e) {}
      try {
        if (window.WFApp && typeof window.WFApp.openCheckin === "function") {
          window.WFApp.openCheckin(lm.id);
          return;
        }
      } catch (e) {}
      if (!selected) location.href = "index.html?lm=" + encodeURIComponent(lm.id) + "#checkin";
    });
  }

  function start() {
    bindCta();
    render();
  }
  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", start);
  else start();

  return {
    pickFor: pickFor,
    hotTop3: hotTop3,
    update: update,
    render: render,
    dateLabel: dateLabel,
    state: state
  };
})();