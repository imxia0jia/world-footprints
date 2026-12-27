/* ============================================================
   世界护照 · 集章共享模块（js/stamp.js · window.WFStamp）
   ------------------------------------------------------------
   纯派生：所有印章都从足迹实时算出来，不落库、不新增字段。
   API（PRD v1 §3.5）：
     isCollectible(row) / collect(rows, nick) / noOf(lm)
     passportNo(nick) / fmtDate(value) / sealHTML(lm, opts) / esc(str)
   ============================================================ */
window.WFStamp = (function () {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function landmarks() {
    return window.LANDMARKS || [];
  }

  function isCollectible(row) {
    if (!row) return false;
    if (row.kind === "custom" || row.landmark_id === "custom") return false;
    return landmarks().some(function (lm) { return lm.id === row.landmark_id; });
  }

  function noOf(lm) {
    var id = lm && typeof lm === "object" ? lm.id : lm;
    var idx = landmarks().findIndex(function (x) { return x.id === id; });
    return "No." + String(idx + 1).padStart(2, "0");
  }

  /* FNV-1a → base36 前 6 位大写；纯装饰，不参与逻辑 */
  function passportNo(nick) {
    var s = String(nick || "").trim().toLowerCase() || "traveler";
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    var code = (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6);
    return "WF-" + code;
  }

  /* YYYY.MM.DD；空值或非法日期返回 "" */
  function fmtDate(value) {
    if (value == null || value === "") return "";
    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) {
      var m = String(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (!m) return "";
      var mo = parseInt(m[2], 10), da = parseInt(m[3], 10);
      if (mo < 1 || mo > 12 || da < 1 || da > 31) return ""; /* 非法月/日不展示（老秦 P2-29） */
      return m[1] + "." + m[2].padStart(2, "0") + "." + m[3].padStart(2, "0");
    }
    return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  }

  function sealHTML(lm, opts) {
    opts = opts || {};
    var ch = (lm && (lm.stamp || lm.name)) || "章";
    ch = Array.from(String(ch))[0] || "";
    var cls = "pp-seal";
    if (opts.size === "sm") cls += " pp-seal--sm";
    else if (opts.size === "mini") cls += " pp-seal--mini";
    if (opts.on) cls += " is-on";
    if (opts.fresh) cls += " is-fresh";
    return '<span class="' + cls + '" aria-hidden="true"><i class="pp-seal-ring"></i><b>' + esc(ch) + "</b></span>";
  }

  function collect(rows, rawNick) {
    var nick = String(rawNick || "").trim();
    var key = nick.toLowerCase();
    var anonymous = !nick || nick === "匿名旅人";
    var stamps = new Map();
    var customCount = 0;
    var journey = Infinity;

    (rows || []).forEach(function (row) {
      var rnick = String(row.nickname || "匿名旅人").trim();
      if (anonymous || rnick.toLowerCase() !== key) return;
      var t = new Date(row.visit_date || row.created_at).getTime();
      if (!isNaN(t) && t < journey) journey = t;
      if (row.kind === "custom" || row.landmark_id === "custom") { customCount += 1; return; }
      var lm = landmarks().find(function (x) { return x.id === row.landmark_id; });
      if (!lm) return;
      var rec = stamps.get(lm.id);
      if (!rec) {
        rec = { lm: lm, rows: [], count: 0, firstDate: "", lastDate: "", firstTs: Infinity, lastTs: -Infinity };
        stamps.set(lm.id, rec);
      }
      rec.rows.push(row);
      rec.count += 1;
      if (!isNaN(t)) {
        if (t < rec.firstTs) { rec.firstTs = t; rec.firstDate = row.visit_date || row.created_at; }
        if (t > rec.lastTs) { rec.lastTs = t; rec.lastDate = row.visit_date || row.created_at; }
      }
    });

    stamps.forEach(function (rec) {
      rec.rows.sort(function (a, b) {
        return window.WFNet.cmpTime(a.visit_date || a.created_at, b.visit_date || b.created_at, -1);
      });
    });

    var ordered = landmarks().map(function (lm) {
      return { lm: lm, rec: stamps.get(lm.id) || null, on: stamps.has(lm.id) };
    });
    var count = stamps.size;
    var total = landmarks().length;
    var continents = {};
    var next = null;
    ordered.forEach(function (it) {
      var c = it.lm.continent || "其他";
      continents[c] = continents[c] || { got: 0, total: 0 };
      continents[c].total += 1;
      if (it.on) continents[c].got += 1;
      if (!it.on && !next) next = it.lm;
    });

    return {
      nick: nick,
      anonymous: anonymous,
      count: count,
      total: total,
      percent: total ? Math.round((count / total) * 100) : 0,
      ordered: ordered,
      stamps: stamps,
      continents: continents,
      customCount: customCount,
      next: next,
      journeyDate: isFinite(journey) ? new Date(journey) : null
    };
  }

  /* D4 旅人称号（纯派生，按已集章数；与 js/poster.js 的 titleForCount 同规则）
     v3.15 起按 36 枚体系标定：0 初来乍到 / 1–4 刚刚启程 / 5–11 跨洲旅人 / 12–20 远行者 / 21–29 环球候补 / 30–36 环球集章家 */
  function titleFor(count) {
    var n = Math.max(0, parseInt(count, 10) || 0);
    if (n <= 0) return "初来乍到";
    if (n <= 4) return "刚刚启程";
    if (n <= 11) return "跨洲旅人";
    if (n <= 20) return "远行者";
    if (n <= 29) return "环球候补";
    return "环球集章家";
  }

  return {
    esc: esc,
    titleFor: titleFor,
    isCollectible: isCollectible,
    collect: collect,
    noOf: noOf,
    passportNo: passportNo,
    fmtDate: fmtDate,
    sealHTML: sealHTML
  };
})();