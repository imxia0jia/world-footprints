(function () {
  "use strict";

  var VALID_CONT = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var VALID_MOOD = ["开心", "震撼", "平静", "想念", "疲惫", "自由"];

  var TYPES = [
    { key: "stamp-hunter", label: "集章派", verdict: "{nick} 把世界当成一册章谱，每到一处先想：这枚章盖在哪。" },
    { key: "roamer", label: "漫游派", verdict: "脚步不挑目的地，地图上哪里亮了，就往哪里走走。" },
    { key: "off-map", label: "自留地派", verdict: "地图上藏着不少没被收录的地方，那是只属于你的坐标。" },
    { key: "note-writer", label: "留句派", verdict: "每到一处都想写两句，留言簿里，你的话比照片多。" },
    { key: "mood-traveler", label: "心情派", verdict: "出行先带心情，风景好不好，全看那天心里是什么天气。" },
    { key: "seasonal", label: "节令派", verdict: "路集中在几个月份里，像跟着季节出发的候鸟。" },
    { key: "long-haul", label: "长跑派", verdict: "走得不算快，但年头拉得长，世界是慢慢逛完的。" },
    { key: "starter", label: "启程派", verdict: "第一页刚落笔，后面的地方还长。" }
  ];

  var state = { nick: "", snap: null, busy: false };

  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  function normalizeNick(v) {
    var s = clean(v);
    if (!s) return "旅人";
    var arr = Array.from(s);
    if (arr.length > 24) s = arr.slice(0, 23).join("") + "…";
    return s;
  }

  function landmarkMap(landmarks) {
    var map = {};
    (Array.isArray(landmarks) ? landmarks : []).forEach(function (lm) {
      if (lm && lm.id) map[lm.id] = lm;
    });
    return map;
  }

  function parseDate(row) {
    var s = String((row && (row.visit_date || row.created_at)) || "");
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    var y = +m[1], mo = +m[2];
    if (y <= 0 || mo < 1 || mo > 12) return null;
    return { y: y, mo: mo };
  }

  function pctText(x) { return isFinite(x) ? Math.round(x * 100) + "%" : "—"; }

  function trait(label, value, pct) {
    var safe = (pct == null || !isFinite(pct)) ? null : Math.max(0, Math.min(100, pct));
    return { label: label, value: value, pct: safe };
  }

  function emptyCounts() {
    return { n: 0, classic: 0, customs: 0, conts: 0, moodCount: 0, topMood: 0, activeMonths: 0, peakMonthShare: 0, spanYears: 0, wrote: 0, long: 0, classicRatio: 0, customRatio: 0, contRatio: 0, writeRatio: 0, longRatio: 0, moodRatio: 0, topMoodShare: 0, monthSpread: 0 };
  }

  function derive(rows, opts) {
    opts = opts || {};
    var nick = normalizeNick(opts.nick);
    var landmarks = opts.landmarks;
    if (landmarks == null && typeof window !== "undefined" && Array.isArray(window.LANDMARKS)) landmarks = window.LANDMARKS;
    if (!Array.isArray(rows)) return emptySnapshot(nick);

    var lmMap = landmarkMap(landmarks);
    var n = 0, classic = 0, customs = 0;
    var contSet = {}, moodMap = {}, monthSet = {}, yearSet = {}, monthCounts = {};
    var wrote = 0, long = 0, moodCount = 0;

    rows.forEach(function (row) {
      if (!row) return;
      n += 1;
      var lid = clean(row.landmark_id);
      var isCustom = row.kind === "custom" || lid === "custom";
      var lm = !isCustom && lmMap[lid] ? lmMap[lid] : null;
      if (isCustom) customs += 1;
      else if (lm) classic += 1;

      var cont = lm ? lm.continent : row.continent;
      if (VALID_CONT.indexOf(cont) >= 0) contSet[cont] = true;

      var mo = clean(row.mood);
      if (VALID_MOOD.indexOf(mo) >= 0) {
        moodCount += 1;
        moodMap[mo] = (moodMap[mo] || 0) + 1;
      }

      var dt = parseDate(row);
      if (dt) {
        monthSet[dt.mo] = true;
        yearSet[dt.y] = true;
        monthCounts[dt.mo] = (monthCounts[dt.mo] || 0) + 1;
      }

      var msg = clean(row.message);
      if (msg) {
        wrote += 1;
        if (Array.from(msg).length >= 20) long += 1;
      }
    });

    var topMood = 0;
    Object.keys(moodMap).forEach(function (k) { if (moodMap[k] > topMood) topMood = moodMap[k]; });
    var peakMonthCount = 0;
    Object.keys(monthCounts).forEach(function (k) { if (monthCounts[k] > peakMonthCount) peakMonthCount = monthCounts[k]; });

    var classicRatio = n ? classic / n : 0;
    var customRatio = n ? customs / n : 0;
    var conts = Object.keys(contSet).length;
    var contRatio = conts / 6;
    var writeRatio = n ? wrote / n : 0;
    var longRatio = n ? long / n : 0;
    var moodRatio = n ? moodCount / n : 0;
    var topMoodShare = moodCount ? topMood / moodCount : 0;
    var activeMonths = Object.keys(monthSet).length;
    var spanYears = Object.keys(yearSet).length;
    var monthSpread = activeMonths / 12;
    var peakMonthShare = n ? peakMonthCount / n : 0;

    var c = {
      n: n, classic: classic, customs: customs, conts: conts, moodCount: moodCount, topMood: topMood,
      activeMonths: activeMonths, peakMonthShare: peakMonthShare, spanYears: spanYears, wrote: wrote, long: long,
      classicRatio: classicRatio, customRatio: customRatio, contRatio: contRatio, writeRatio: writeRatio, longRatio: longRatio,
      moodRatio: moodRatio, topMoodShare: topMoodShare, monthSpread: monthSpread
    };

    var picked = pickType(n, c);
    var meta = TYPES.find(function (t) { return t.key === picked; }) || TYPES[TYPES.length - 1];
    var verdict = meta.verdict.replace("{nick}", nick);
    var traits = traitsFor(picked, c);

    return {
      empty: false,
      nick: nick,
      type: { key: meta.key, label: meta.label },
      verdict: verdict,
      traits: traits,
      counts: c
    };
  }

  function emptySnapshot(nick) {
    return {
      empty: true,
      nick: "",
      type: { key: "", label: "" },
      verdict: "",
      traits: [],
      counts: emptyCounts()
    };
  }

  function pickType(n, c) {
    if (n <= 1) return "starter";
    var gap = Math.abs(c.classicRatio - c.customRatio);
    var rules = [
      { key: "stamp-hunter", ok: c.classic >= 1 && c.classicRatio >= c.customRatio, score: 60 * c.classicRatio + 20 * (1 - c.customRatio) + 20 * c.contRatio },
      { key: "roamer", ok: c.conts >= 3 && gap <= 0.35 && n >= 3, score: 50 * c.contRatio + 30 * (1 - gap) + 20 * (n >= 4 ? 1 : 0) },
      { key: "off-map", ok: c.customRatio >= 0.5, score: 70 * c.customRatio + 30 * (n >= 2 ? 1 : 0) },
      { key: "note-writer", ok: c.writeRatio >= 0.6, score: 70 * c.writeRatio + 30 * c.longRatio },
      { key: "mood-traveler", ok: c.moodRatio >= 0.6 && c.topMoodShare >= 0.5, score: 50 * c.moodRatio + 50 * c.topMoodShare },
      { key: "seasonal", ok: n >= 2 && c.activeMonths >= 1 && c.activeMonths <= 3, score: 50 * c.peakMonthShare + 30 * (1 - c.activeMonths / 12) + 20 * (n >= 3 ? 1 : 0) },
      { key: "long-haul", ok: c.spanYears >= 2 || c.activeMonths >= 6, score: 40 * Math.min(c.spanYears / 3, 1) + 40 * c.monthSpread + 20 * c.classicRatio }
    ];
    var best = null;
    rules.forEach(function (r) {
      if (!r.ok || r.score < 30) return;
      if (!best || r.score > best.score) best = r;
    });
    return best ? best.key : "starter";
  }

  function traitsFor(key, c) {
    var spanPct = Math.min(c.spanYears / 3, 1) * 100;
    switch (key) {
      case "stamp-hunter":
        return [
          trait("地标执念", pctText(c.classicRatio), c.classicRatio * 100),
          trait("广度", pctText(c.contRatio), c.contRatio * 100),
          trait("自留地", pctText(c.customRatio), c.customRatio * 100)
        ];
      case "roamer":
        return [
          trait("广度", pctText(c.contRatio), c.contRatio * 100),
          trait("地标", pctText(c.classicRatio), c.classicRatio * 100),
          trait("自留地", pctText(c.customRatio), c.customRatio * 100)
        ];
      case "off-map":
        return [
          trait("自留地", pctText(c.customRatio), c.customRatio * 100),
          trait("广度", pctText(c.contRatio), c.contRatio * 100),
          trait("地标", pctText(c.classicRatio), c.classicRatio * 100)
        ];
      case "note-writer":
        return [
          trait("留句", pctText(c.writeRatio), c.writeRatio * 100),
          trait("长句", pctText(c.longRatio), c.longRatio * 100),
          trait("沉默", pctText((c.n - c.wrote) / c.n), ((c.n - c.wrote) / c.n) * 100)
        ];
      case "mood-traveler":
        return [
          trait("心情标注", pctText(c.moodRatio), c.moodRatio * 100),
          trait("常心情", pctText(c.topMoodShare), c.topMoodShare * 100),
          trait("其余", pctText((c.n - c.moodCount) / c.n), ((c.n - c.moodCount) / c.n) * 100)
        ];
      case "seasonal":
        return [
          trait("集中月份", c.activeMonths + "/12", c.activeMonths / 12 * 100),
          trait("当季倾向", pctText(c.peakMonthShare), c.peakMonthShare * 100),
          trait("年头跨度", c.spanYears + " 年", spanPct)
        ];
      case "long-haul":
        return [
          trait("年头跨度", c.spanYears + " 年", spanPct),
          trait("月份分布", pctText(c.monthSpread), c.monthSpread * 100),
          trait("地标", pctText(c.classicRatio), c.classicRatio * 100)
        ];
      default:
        return [
          trait("起步", c.n + " 条", 0),
          trait("待出发", "—", null),
          trait("待出发", "—", null)
        ];
    }
  }

  function captionOf(snap) { return snap && snap.verdict ? snap.verdict : ""; }

  function shareText(snap) {
    if (!snap || snap.empty || !snap.type || !snap.type.label) return "";
    var parts = snap.traits.map(function (t) { return t.label + " " + t.value; });
    return "【旅人成分】" + snap.type.label + "\n" + snap.verdict + "\n成分：" + parts.join(" · ") + "\n仅供娱乐 · 依据公开足迹统计，不读取隐私数据";
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function notify(msg) {
    if (window.WFUI && window.WFUI.toast) { try { window.WFUI.toast(msg); } catch (e) {} }
    var live = document.querySelector("#mePersona .me-persona-live");
    if (live) live.textContent = msg;
  }

  function mount(box, rows, opts) {
    try {
      if (!box) return false;
      var snap = derive(rows, opts);
      state.nick = snap.nick;
      state.snap = snap;
      while (box.firstChild) box.removeChild(box.firstChild);
      if (snap.empty || snap.counts.n === 0) { box.hidden = true; return false; }

      box.appendChild(el("div", "me-persona-eyebrow", "PERSONA · 旅人成分"));
      box.appendChild(el("h2", "me-persona-title", "你的旅人成分"));
      box.appendChild(el("p", "me-persona-sub", "按你公开的足迹算出来的一份娱乐画像，仅供参考。"));

      var head = el("div", "me-persona-head");
      head.appendChild(el("span", "me-persona-glyph", ""));
      head.lastChild.setAttribute("aria-hidden", "true");
      var typeEl = el("strong", "me-persona-type", snap.type.label);
      typeEl.id = "mePersonaType";
      typeEl.setAttribute("data-type-key", snap.type.key);
      head.appendChild(typeEl);
      box.appendChild(head);

      var verdictEl = el("p", "me-persona-verdict", snap.verdict);
      verdictEl.id = "mePersonaVerdict";
      box.appendChild(verdictEl);

      var ul = el("ul", "me-persona-traits");
      ul.id = "mePersonaTraits";
      ul.setAttribute("aria-label", "三项成分占比");
      snap.traits.forEach(function (t) {
        var li = el("li", "me-persona-trait");
        li.setAttribute("aria-label", t.label + " " + t.value);
        li.appendChild(el("span", "me-persona-trait-lab", t.label));
        li.appendChild(el("span", "me-persona-trait-val", t.value));
        var bar = el("span", "me-persona-bar");
        bar.setAttribute("aria-hidden", "true");
        var fill = el("i");
        fill.style.width = t.pct == null ? "0%" : t.pct + "%";
        bar.appendChild(fill);
        li.appendChild(bar);
        ul.appendChild(li);
      });
      box.appendChild(ul);

      box.appendChild(el("p", "me-persona-note", "仅供娱乐 · 依据你公开的足迹统计，不读取隐私数据"));

      var copyBtn = el("button", "me-persona-copy", "复制我的旅人判词");
      copyBtn.type = "button";
      copyBtn.id = "mePersonaCopy";
      copyBtn.setAttribute("aria-label", "复制我的旅人判词");
      copyBtn.addEventListener("click", function () { copy(snap); });
      box.appendChild(copyBtn);

      var live = el("span", "me-persona-live sr-only");
      live.id = "mePersonaLive";
      live.setAttribute("role", "status");
      live.setAttribute("aria-live", "polite");
      box.appendChild(live);

      box.hidden = false;
      return true;
    } catch (e) {
      if (box) box.hidden = true;
      return false;
    }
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
      return ok;
    } catch (e) { return false; }
  }

  function copy(snap) {
    if (state.busy) return Promise.resolve(false);
    var text = shareText(snap || state.snap);
    if (!text) return Promise.resolve(false);
    state.busy = true;
    var done = function () { state.busy = false; notify("旅人判词已复制"); return true; };
    var fail = function () { state.busy = false; notify("复制没成功，可以手动选中文字复制"); return false; };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(done).catch(function () { return legacyCopy(text) ? done() : fail(); });
    }
    return Promise.resolve(legacyCopy(text) ? done() : fail());
  }

  window.WFPersona = {
    TYPES: TYPES,
    derive: derive,
    captionOf: captionOf,
    shareText: shareText,
    mount: mount,
    copy: copy,
    state: state
  };
})();
