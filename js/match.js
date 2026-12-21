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

  /* 共同地标 id → 中文名：按 LANDMARKS 顺序排，最多取 max 个（默认 3），其余用 more 计数
     返回 { names: [...], more: 未列出的个数, total: 去重后总数 } */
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

  return {
    match: match,
    landmarkSet: landmarkSet,
    commonNames: commonNames
  };
})();