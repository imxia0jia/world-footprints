/* ============================================================
   v2.3 · 「同路人 · 足迹重合度」纯函数模块（js/match.js）
   ------------------------------------------------------------
   口径（Jaccard 相似度）：
     · 把两组 footprints 里「有 landmark_id」的记录按 landmark_id 去重成集合
       （匿名 / 自由地点 / 无 landmark_id 的记录不计）；
     · pct = round(|A ∩ B| / |A ∪ B| × 100)；
     · 任一方没有地标足迹 → { pct: 0, common: [] }。
   纯函数：不读写 DOM、不发请求；挂 window.WFMatch，供护照页 / 关注页 / 单测复用。
   ============================================================ */
window.WFMatch = (function () {
  "use strict";

  /* 一条记录是否算「地标足迹」：自由地点（kind=custom / landmark_id=custom）与无 landmark_id 的不算 */
  function isLandmarkRow(r) {
    if (!r || typeof r !== "object") return false;
    if (r.kind === "custom") return false;
    var id = r.landmark_id;
    if (id == null) return false;
    id = String(id).trim();
    if (!id || id === "custom") return false;
    return true;
  }

  /* 一组 footprints → 去重后的 landmark_id 集合 */
  function landmarkSet(rows) {
    var set = new Set();
    (rows || []).forEach(function (r) {
      if (!isLandmarkRow(r)) return;
      set.add(String(r.landmark_id).trim());
    });
    return set;
  }

  /* 两组 footprints 的足迹重合度：{ pct, common: [landmarkId...] } */
  function match(a, b) {
    var A = landmarkSet(a);
    var B = landmarkSet(b);
    if (!A.size || !B.size) return { pct: 0, common: [] };
    var common = [];
    A.forEach(function (id) {
      if (B.has(id)) common.push(id);
    });
    var unionSize = A.size + B.size - common.length;
    var pct = unionSize > 0 ? Math.round((common.length / unionSize) * 100) : 0;
    return { pct: pct, common: common };
  }

  function nameOf(id) {
    var list = window.LANDMARKS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].name || id;
    }
    return String(id);
  }

  var CONTINENT_ORDER = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲", "其他"];
  var SEASON_ORDER = ["春", "夏", "秋", "冬"];

  /* 共同地标 id → 中文名：按 LANDMARKS 顺序排，最多取 max 个（默认 3），其余用 more 计数 */
  function commonNames(ids, max) {
    var limit = typeof max === "number" && max > 0 ? max : 3;
    var uniq = [];
    var seen = {};
    (ids || []).forEach(function (id) {
      var k = String(id == null ? "" : id).trim();
      if (!k || seen[k]) return;
      seen[k] = true;
      uniq.push(k);
    });
    var order = (window.LANDMARKS || []).map(function (l) { return l.id; });
    uniq.sort(function (a, b) {
      var ia = order.indexOf(a);
      var ib = order.indexOf(b);
      if (ia < 0) ia = 9999;
      if (ib < 0) ib = 9999;
      return ia - ib;
    });
    var names = uniq.slice(0, limit).map(nameOf);
    return { names: names, more: Math.max(0, uniq.length - names.length), total: uniq.length };
  }

  function findLandmark(id) {
    var list = window.LANDMARKS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  /* 一条足迹的大洲：行内 continent 优先，缺省回退地标表，再空归「其他」；自由地点不计 */
  function continentOf(row) {
    if (!isLandmarkRow(row)) return null;
    var c = String(row.continent || "").trim();
    if (c) return c;
    var lm = findLandmark(String(row.landmark_id).trim());
    if (lm && lm.continent) return String(lm.continent).trim();
    return "其他";
  }

  function continentSet(rows) {
    var set = new Set();
    (rows || []).forEach(function (r) {
      var c = continentOf(r);
      if (c) set.add(c);
    });
    return set;
  }

  /* 从 visit_date 取本地月份（yyyy-mm-dd 的 mm）；解析失败不计；不用 created_at 兜底 */
  function monthOf(row) {
    if (!row || typeof row.visit_date !== "string") return null;
    var m = /^(\d{4})-(\d{2})/.exec(row.visit_date.trim());
    if (!m) return null;
    var mo = Number(m[2]);
    if (mo < 1 || mo > 12) return null;
    return mo;
  }

  function monthSet(rows) {
    var set = new Set();
    (rows || []).forEach(function (r) {
      var mo = monthOf(r);
      if (mo != null) set.add(mo);
    });
    return set;
  }

  function seasonOf(month) {
    if (month == null) return null;
    if (month >= 3 && month <= 5) return "春";
    if (month >= 6 && month <= 8) return "夏";
    if (month >= 9 && month <= 11) return "秋";
    return "冬";
  }

  function seasonSet(rows) {
    var set = new Set();
    (rows || []).forEach(function (r) {
      var s = seasonOf(monthOf(r));
      if (s) set.add(s);
    });
    return set;
  }

  function intersect(a, b) {
    var out = [];
    a.forEach(function (v) { if (b.has(v)) out.push(v); });
    return out;
  }

  function sortByOrder(values, order) {
    return values.slice().sort(function (x, y) {
      var ix = order.indexOf(x), iy = order.indexOf(y);
      if (ix < 0) ix = order.length;
      if (iy < 0) iy = order.length;
      return ix - iy;
    });
  }

  /* 可解释理由信号：pct/common 与既有 match() 一致； continents/seasons/months 为交集 */
  function explain(meRows, theirRows) {
    var m = match(meRows, theirRows);
    var meCont = continentSet(meRows), thCont = continentSet(theirRows);
    var meSeas = seasonSet(meRows), thSeas = seasonSet(theirRows);
    var meMon = monthSet(meRows), thMon = monthSet(theirRows);
    return {
      pct: m.pct,
      common: m.common,
      commonCount: m.common.length,
      continents: sortByOrder(intersect(meCont, thCont), CONTINENT_ORDER),
      seasons: sortByOrder(intersect(meSeas, thSeas), SEASON_ORDER),
      months: intersect(meMon, thMon).sort(function (a, b) { return a - b; })
    };
  }

  function buildReasons(ex) {
    var reasons = [];
    if (ex.continents.length) {
      reasons.push({ label: "同在 " + ex.continents.join("、"), type: "continent" });
    }
    if (ex.seasons.length) {
      reasons.push({ label: "都在 " + ex.seasons.join("、") + " 出发", type: "season" });
    }
    return reasons.slice(0, 2);
  }

  /* 候选池：非自己 / 非匿名 / 非已关注 / 有 ≥1 有效地标足迹 / pct>0；逐级排序后取 topN */
  function recommend(meNick, meRows, allRows, opts) {
    opts = opts || {};
    var exclude = opts.exclude instanceof Set ? opts.exclude : new Set(opts.exclude || []);
    var topN = typeof opts.topN === "number" && opts.topN > 0 ? opts.topN : 3;
    var me = String(meNick || "").trim();
    var byNick = {};
    (allRows || []).forEach(function (r) {
      var n = String(r.nickname || "").trim();
      if (!n || n === "匿名旅人" || n === me || exclude.has(n)) return;
      if (!isLandmarkRow(r)) return;
      (byNick[n] = byNick[n] || []).push(r);
    });
    var out = [];
    Object.keys(byNick).forEach(function (n) {
      var theirRows = byNick[n];
      var ex = explain(meRows, theirRows);
      if (ex.pct === 0) return;
      out.push({
        nick: n,
        pct: ex.pct,
        common: ex.common,
        commonCount: ex.commonCount,
        continents: ex.continents,
        seasons: ex.seasons,
        months: ex.months,
        reasons: buildReasons(ex),
        myCount: landmarkSet(meRows).size,
        theirCount: landmarkSet(theirRows).size
      });
    });
    out.sort(function (a, b) {
      if (b.pct !== a.pct) return b.pct - a.pct;
      if (b.commonCount !== a.commonCount) return b.commonCount - a.commonCount;
      if (b.continents.length !== a.continents.length) return b.continents.length - a.continents.length;
      if (b.seasons.length !== a.seasons.length) return b.seasons.length - a.seasons.length;
      if (b.months.length !== a.months.length) return b.months.length - a.months.length;
      if (b.theirCount !== a.theirCount) return b.theirCount - a.theirCount;
      if (b.myCount !== a.myCount) return b.myCount - a.myCount;
      return a.nick.localeCompare(b.nick, "zh-Hans-CN");
    });
    return out.slice(0, topN);
  }

  return {
    match: match,
    landmarkSet: landmarkSet,
    commonNames: commonNames,
    continentSet: continentSet,
    monthSet: monthSet,
    seasonOf: seasonOf,
    seasonSet: seasonSet,
    explain: explain,
    recommend: recommend
  };
})();