(function () {
  "use strict";

  var CONT = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var MOODS = ["开心", "震撼", "平静", "想念", "疲惫", "自由"];

  var state = { year: 0, snap: null };

  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  function parseDate(row) {
    var s = String((row && (row.visit_date || row.created_at)) || "");
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y <= 0 || mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, mo: mo, key: m[1] + "-" + m[2] };
  }

  function landmarkMap(landmarks) {
    var map = {};
    (Array.isArray(landmarks) ? landmarks : []).forEach(function (lm) {
      if (lm && lm.id) map[lm.id] = lm;
    });
    return map;
  }

  function emptyModel() {
    return {
      empty: true, year: 0, footprints: 0, travelers: 0, destinations: 0, continents: 0,
      topLandmark: null, topMonth: null, topMood: null
    };
  }

  function derive(rows, opts) {
    opts = opts || {};
    var landmarks = opts.landmarks;
    if (landmarks == null && typeof window !== "undefined" && Array.isArray(window.LANDMARKS)) landmarks = window.LANDMARKS;
    var lmMap = landmarkMap(landmarks);
    if (!Array.isArray(rows)) return emptyModel();

    var entries = [];
    rows.forEach(function (row) {
      if (!row) return;
      var dt = parseDate(row);
      if (dt) entries.push({ row: row, y: dt.y, mo: dt.mo, monthKey: dt.key });
    });
    if (!entries.length) return emptyModel();

    var yearSet = {};
    entries.forEach(function (e) { yearSet[e.y] = true; });
    var years = Object.keys(yearSet).map(Number).sort(function (a, b) { return b - a; });
    var want = opts.year;
    var wantNum = typeof want === "string" && want.trim() !== "" ? Number(want) : want;
    var year = (typeof wantNum === "number" && Number.isInteger(wantNum) && wantNum > 0 && years.indexOf(wantNum) >= 0) ? wantNum : years[0];

    var mine = entries.filter(function (e) { return e.y === year; });
    if (!mine.length) return emptyModel();

    var travelers = {};
    var dests = {};
    var conts = {};
    var lmCount = {};
    var lmPlace = {};
    var lmOrder = {};
    var monthCount = {};
    var moodCount = {};

    mine.forEach(function (e, idx) {
      var row = e.row;
      var lid = clean(row.landmark_id);
      var isCustom = row.kind === "custom" || lid === "custom";
      travelers[clean(row.nickname) || "匿名旅人"] = true;

      if (!isCustom && lid) dests["lm:" + lid] = true;
      else dests["custom:" + (clean(row.place_name) || "自由地点")] = true;

      var cont = clean(row.continent);
      if (!cont && lmMap[lid]) cont = clean(lmMap[lid].continent);
      if (CONT.indexOf(cont) >= 0) conts[cont] = true;

      if (!isCustom && lid) {
        lmCount[lid] = (lmCount[lid] || 0) + 1;
        if (!(lid in lmPlace)) lmPlace[lid] = "";
        if (!lmPlace[lid]) {
          var rowPlace = clean(row.place_name);
          if (rowPlace) lmPlace[lid] = rowPlace;
        }
        if (!(lid in lmOrder)) lmOrder[lid] = landmarks ? landmarks.indexOf(lmMap[lid]) : -1;
      }
      monthCount[e.monthKey] = (monthCount[e.monthKey] || 0) + 1;
      var mood = clean(row.mood);
      if (MOODS.indexOf(mood) >= 0) moodCount[mood] = (moodCount[mood] || 0) + 1;
    });

    var topLandmark = null;
    var lmIds = Object.keys(lmCount);
    if (lmIds.length) {
      lmIds.sort(function (a, b) {
        if (lmCount[b] !== lmCount[a]) return lmCount[b] - lmCount[a];
        var oa = lmOrder[a], ob = lmOrder[b];
        if (oa !== ob) return oa - ob;
        return a < b ? -1 : (a > b ? 1 : 0);
      });
      var topId = lmIds[0];
      var lm = lmMap[topId];
      var name = (lm && clean(lm.name)) || lmPlace[topId] || topId;
      topLandmark = { id: topId, name: name, count: lmCount[topId] };
    }

    var topMonth = null;
    var mKeys = Object.keys(monthCount);
    if (mKeys.length) {
      mKeys.sort(function (a, b) {
        if (monthCount[b] !== monthCount[a]) return monthCount[b] - monthCount[a];
        return a < b ? -1 : 1;
      });
      var tk = mKeys[0];
      topMonth = { key: tk, year: year, month: +tk.slice(5, 7), count: monthCount[tk] };
    }

    var topMood = null;
    var bestMood = null, bestCount = 0;
    MOODS.forEach(function (m) {
      if ((moodCount[m] || 0) > bestCount) { bestCount = moodCount[m]; bestMood = m; }
    });
    if (bestMood) topMood = { mood: bestMood, count: bestCount };

    return {
      empty: false,
      year: year,
      footprints: mine.length,
      travelers: Object.keys(travelers).length,
      destinations: Object.keys(dests).length,
      continents: Object.keys(conts).length,
      topLandmark: topLandmark,
      topMonth: topMonth,
      topMood: topMood
    };
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function fact(k, v, n) {
    var li = el("li", "wb-fact");
    li.appendChild(el("span", "wb-fact-k", k));
    li.appendChild(el("b", "wb-fact-v", v));
    li.appendChild(el("span", "wb-fact-n", n));
    return li;
  }

  function render(box, snap) {
    var inner = el("div", "container wb-inner");

    var head = el("header", "wb-head");
    head.appendChild(el("p", "wb-eyebrow", "OUR YEARBOOK · 世界年鉴"));
    var title = el("h2", "wb-title");
    title.id = "wbTitle";
    title.appendChild(document.createTextNode("这一年，我们一起点亮了 "));
    var em = el("em", null, String(snap.year));
    em.id = "wbYear";
    title.appendChild(em);
    head.appendChild(title);
    head.appendChild(el("p", "wb-sub", "不是一个人的年鉴，是所有公开足迹拼起来的这一年。"));
    inner.appendChild(head);

    var stats = el("dl", "wb-stats");
    var statsData = [
      [snap.travelers, "位", "旅人写下抵达"],
      [snap.footprints, "条", "足迹被记下"],
      [snap.destinations, "个", "去处被点亮"],
      [snap.continents, "个", "大洲被一起走过"]
    ];
    statsData.forEach(function (s) {
      var stat = el("div", "wb-stat");
      var dt = el("dt", "wb-stat-v");
      dt.appendChild(el("b", null, String(s[0])));
      dt.appendChild(el("i", null, s[1]));
      stat.appendChild(dt);
      stat.appendChild(el("dd", "wb-stat-k", s[2]));
      stats.appendChild(stat);
    });
    inner.appendChild(stats);

    var facts = el("ul", "wb-facts");
    if (snap.topLandmark) {
      facts.appendChild(fact("最热地标", snap.topLandmark.name, "共 " + snap.topLandmark.count + " 条足迹"));
    } else {
      facts.appendChild(fact("最热地标", "—", "还没有地标打卡"));
    }
    if (snap.topMonth) {
      facts.appendChild(fact("最忙月份", snap.topMonth.year + " 年 " + snap.topMonth.month + " 月", snap.topMonth.count + " 条足迹"));
    } else {
      facts.appendChild(fact("最忙月份", "—", "还没有足迹"));
    }
    if (snap.topMood) {
      facts.appendChild(fact("最常心情", snap.topMood.mood, snap.topMood.count + " 次被写下"));
    } else {
      facts.appendChild(fact("最常心情", "—", "还没人写心情"));
    }
    inner.appendChild(facts);

    inner.appendChild(el("p", "wb-note", "只统计 " + snap.year + " 年公开足迹 · 只读派生，不落库"));
    box.appendChild(inner);
  }

  function mount(boxOrSelector, rows, opts) {
    var box = typeof boxOrSelector === "string" ? document.querySelector(boxOrSelector) : boxOrSelector;
    try {
      if (!box) return false;
      var snap = derive(rows, opts);
      while (box.firstChild) box.removeChild(box.firstChild);
      if (snap.empty) {
        state.year = 0;
        state.snap = null;
        box.hidden = true;
        return false;
      }
      state.year = snap.year;
      state.snap = snap;
      render(box, snap);
      box.hidden = false;
      return true;
    } catch (e) {
      if (box) {
        while (box.firstChild) box.removeChild(box.firstChild);
        box.hidden = true;
      }
      state.year = 0;
      state.snap = null;
      return false;
    }
  }

  window.WFWorldbook = { derive: derive, mount: mount, state: state };
})();
