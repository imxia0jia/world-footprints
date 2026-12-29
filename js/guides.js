/* ============================================================
   v3.7–v3.8 · 「世界攻略」页面逻辑（js/guides.js）
   ------------------------------------------------------------
   导航：大洲入口（guides.html）→ 大洲页（guides.html?c=asia，按国家分组）→ 卡片 / 总目录 / 拼盘步骤真链到
         单站攻略页（guide.html?lm=<id>）；「速览」按钮与旧 guides.html#<id> 深链仍打开快捷预览弹层
         guides.html?c=all 保留 36 份攻略卡片的全部索引视图
   数据：data/landmarks.js（LANDMARKS：id / name / en / country / continent / cover / stamp …）
         data/guides.js（GUIDES[<id>]：hook / days / season / transport / highlights[3] / tips[3] / photo / route / nearby）
   功能：6 张大洲入口卡 + 各大洲按国家分组卡片（国家 chip 可跳转）
         关键词搜索（名称 / 英文名 / 国家，在大洲页自动收窄到本洲）
         攻略详情弹层（Esc 关、焦点圈定 / 归还、aria-modal、可分享的 #<id> 深链）
         「行程拼盘」：按 GUIDES[id].days 做确定性装箱（同一大洲优先连排、不重复、尽量刚好用满天数）
         大洲页里拼盘只从本洲攻略里挑；大洲入口 / 全部索引页仍是全站 36 份
   安全：注入的每个字段一律 esc() 后才拼进 HTML；封面走 WFNet.safeMediaUrl 协议白名单；不信任任何数据里的 HTML
   降级：纯前端，本地演示 / 云端模式都能完整使用；不依赖登录态
   测试钩子：window.WFGuides = { state, items, filtered, planTrip, openGuide, closeGuide, setView, render, refresh, … }
   ============================================================ */
window.WFGuides = (function () {
  "use strict";

  var CONTINENTS = ["全部", "亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var CONTINENT_META = [
    {
      zh: "亚洲", slug: "asia", en: "Asia",
      slogan: "十处目的地，按国家慢慢读",
      desc: "从中国的四座古建，到日本的雪顶与清水舞台，再到印度、柬埔寨、阿联酋与约旦——十份攻略按六个国家收好，先挑一个国家，再翻开具体那一站。",
      picks: ["great-wall", "fuji", "angkor-wat"], accent: "#e3b56a"
    },
    {
      zh: "欧洲", slug: "europe", en: "Europe",
      slogan: "九座旧大陆，按国家换着读",
      desc: "意大利的斗兽场、法国的铁塔、希腊的白墙、英国的大本钟、西班牙的圣家堂、德国的古堡、冰岛的极光，再到瑞士的雪峰与捷克的古桥——九个国家，九份攻略，按国家排成一册旧大陆旅行手册。",
      picks: ["colosseum", "eiffel", "iceland-aurora"], accent: "#8fb8ec"
    },
    {
      zh: "非洲", slug: "africa", en: "Africa",
      slogan: "五处旷野，从金字塔到红沙",
      desc: "埃及的金字塔、赞比亚的维多利亚瀑布、摩洛哥的蓝白小城、肯尼亚的草原迁徙与纳米比亚的红沙——五站五个国家，一边是四千五百年的石头，一边是雷霆般的水雾与野性的旷野。",
      picks: ["pyramids", "victoria-falls"], accent: "#e6a15f"
    },
    {
      zh: "北美洲", slug: "north-america", en: "North America",
      slogan: "四处辽阔，港口、高原与雨林古迹",
      desc: "美国的自由女神像与大峡谷，一份在港口，一份在高原；加拿大的尼亚加拉瀑布与墨西哥的奇琴伊察，再添两处水声与古迹——四份攻略分属三个国家。",
      picks: ["liberty", "grand-canyon"], accent: "#ec8b79"
    },
    {
      zh: "南美洲", slug: "south-america", en: "South America",
      slogan: "四处秘境，山脊、海湾、冰川与镜面",
      desc: "秘鲁的马丘比丘在山脊，巴西的里约基督像张开双臂抱住海湾，阿根廷的莫雷诺冰川悬在湖上，玻利维亚的乌尤尼盐沼铺成镜面——四份攻略分属四个国家。",
      picks: ["machu-picchu", "christ-redeemer"], accent: "#84d3a0"
    },
    {
      zh: "大洋洲", slug: "oceania", en: "Oceania",
      slogan: "四处蔚蓝，白帆、珊瑚海与峡湾",
      desc: "澳大利亚的悉尼歌剧院与大堡礁，一处是人工的白帆，一处是自然的珊瑚海；新西兰的峡湾与波利尼西亚的海岛再添两处蓝——四份攻略分属三个国家。",
      picks: ["sydney", "great-barrier-reef"], accent: "#5ad2c4"
    }
  ];
  var COUNTRY_EN = {
    "中国": "China", "日本": "Japan", "印度": "India", "柬埔寨": "Cambodia", "阿联酋": "UAE",
    "意大利": "Italy", "法国": "France", "希腊": "Greece", "英国": "United Kingdom", "西班牙": "Spain", "德国": "Germany", "冰岛": "Iceland",
    "埃及": "Egypt", "赞比亚": "Zambia",
    "美国": "United States", "秘鲁": "Peru", "巴西": "Brazil",
    "澳大利亚": "Australia"
  };
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  var EPS = 1e-9;

  var state = {
    view: "hub", /* hub = 大洲入口；continent = 大洲页；all = 全部攻略索引 */
    active: "全部",
    keyword: "",
    seasonFilter: "all", /* all | spring | summer | autumn | winter | mild */
    daysFilter: "all", /* all | short | d2 | d3 */
    current: null, /* 当前打开的攻略 id */
    planDays: 3,
    planRound: 0,
    plan: null /* 最近一次 planTrip 的结果 */
  };
  var lastFocus = null;
  var booted = false;
  var bound = false;
  var searchTimer = null;

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function setText(el, txt) {
    if (el && el.textContent !== txt) el.textContent = txt;
  }
  function setHTML(el, html) {
    if (el && el.innerHTML !== html) el.innerHTML = html;
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    if (window.WFNet && typeof window.WFNet.safeMediaUrl === "function") return window.WFNet.safeMediaUrl(u);
    var s = String(u == null ? "" : u).trim();
    return /^\s*(javascript|vbscript|data:text)/i.test(s) ? "" : s;
  }
  function landmarks() {
    return Array.isArray(window.LANDMARKS) ? window.LANDMARKS : [];
  }
  function guidesMap() {
    return window.GUIDES && typeof window.GUIDES === "object" ? window.GUIDES : {};
  }
  function contMeta(zh) {
    for (var i = 0; i < CONTINENT_META.length; i++) if (CONTINENT_META[i].zh === zh) return CONTINENT_META[i];
    return null;
  }
  function contMetaBySlug(slug) {
    var s = String(slug || "").toLowerCase();
    for (var i = 0; i < CONTINENT_META.length; i++) if (CONTINENT_META[i].slug === s) return CONTINENT_META[i];
    return null;
  }
  function guideHref(id) {
    return "guide.html?lm=" + encodeURIComponent(id);
  }

  /* ---------- 视图解析与地址栏同步 ---------- */
  function queryParams() {
    try { return new URLSearchParams(location.search); } catch (e) { return null; }
  }
  function viewFromLocation() {
    var qs = queryParams();
    var raw = qs ? String(qs.get("c") || "").trim() : "";
    if (!raw) return { view: "hub", active: "全部" };
    var low = raw.toLowerCase();
    if (low === "all" || raw === "全部") return { view: "all", active: "全部" };
    var m = contMetaBySlug(low) || contMeta(raw);
    if (m) return { view: "continent", active: m.zh };
    return { view: "hub", active: "全部" };
  }
  function viewUrl(view, active, keepHash) {
    var base = location.pathname;
    var qs = queryParams();
    var extra = "";
    if (qs) {
      qs.delete("c");
      if (view === "continent") {
        var m = contMeta(active);
        if (m) qs.set("c", m.slug);
      } else if (view === "all") {
        qs.set("c", "all");
      }
      var q = qs.toString();
      extra = q ? "?" + q : "";
    } else if (view === "continent") {
      var m2 = contMeta(active);
      extra = "?c=" + encodeURIComponent(m2 ? m2.slug : "all");
    } else if (view === "all") {
      extra = "?c=all";
    }
    return base + extra + (keepHash && location.hash ? location.hash : "");
  }
  function syncUrl(mode, keepHash) {
    var url = viewUrl(state.view, state.active, keepHash);
    try {
      if (mode === "push") history.pushState(null, "", url);
      else history.replaceState(null, "", url);
    } catch (e) {}
  }

  /* LANDMARKS × GUIDES 配对（没有攻略的地标不进列表；36 条应一一对应） */
  function items() {
    var G = guidesMap();
    var out = [];
    landmarks().forEach(function (lm) {
      if (!lm || !lm.id) return;
      var g = G[lm.id];
      if (!g || typeof g !== "object") return;
      out.push({ lm: lm, g: g });
    });
    return out;
  }
  function byId(id) {
    var key = String(id == null ? "" : id);
    if (!key) return null;
    var list = items();
    for (var i = 0; i < list.length; i++) if (list[i].lm.id === key) return list[i];
    return null;
  }
  function noOf(lm) {
    var i = landmarks().indexOf(lm);
    return "No." + String(i + 1).padStart(2, "0");
  }
  function daysText(n) {
    var v = Number(n);
    if (!isFinite(v)) return "—";
    return String(Math.round(v * 10) / 10);
  }
  function dayTag(n) {
    return "建议 " + daysText(n) + " 天";
  }
  function sumDays(list) {
    var sum = 0;
    list.forEach(function (it) { sum += Number(it.g.days) || 0; });
    return sum;
  }
  function groupByCountry(list) {
    var groups = [];
    var map = {};
    list.forEach(function (it) {
      var c = String(it.lm.country || "—");
      if (!map[c]) {
        map[c] = { country: c, items: [] };
        groups.push(map[c]);
      }
      map[c].items.push(it);
    });
    return groups;
  }
  function countryCount(list) {
    return groupByCountry(list).length;
  }

  /* ---------- v3.18 季节标签解析（从 season 自由文本确定性提取） ---------- */
  var SEASON_MONTH = { 1: "winter", 2: "winter", 3: "spring", 4: "spring", 5: "spring", 6: "summer", 7: "summer", 8: "summer", 9: "autumn", 10: "autumn", 11: "autumn", 12: "winter" };
  function seasonTagsText(text) {
    var raw = String(text || "");
    var tags = [];
    function add(t) { if (tags.indexOf(t) === -1) tags.push(t); }
    if (/全年|四季|常年|皆宜/.test(raw)) add("mild");
    var norm = raw.replace(/[–—~]/g, "-").replace(/（/g, "(").replace(/）/g, ")");
    function expand(a, b, nextYear) {
      var months = [];
      if (nextYear && b < a) {
        for (var x = a; x <= 12; x++) months.push(x);
        for (var y = 1; y <= b; y++) months.push(y);
      } else {
        for (var z = a; z <= b; z++) months.push(z);
      }
      months.forEach(function (mo) { var t = SEASON_MONTH[mo]; if (t) add(t); });
    }
    var reA = /(\d{1,2})\s*月\s*-\s*(次年\s*)?(\d{1,2})\s*月/g;
    var reB = /(\d{1,2})\s*-\s*(\d{1,2})\s*月/g;
    var m;
    while ((m = reA.exec(norm))) expand(+m[1], +m[3], !!m[2]);
    while ((m = reB.exec(norm))) expand(+m[1], +m[2], false);
    if (!tags.length) add("mild");
    return tags;
  }
  function seasonTags(id) {
    var it = byId(id);
    return it ? seasonTagsText(it.g.season) : [];
  }

  function daysBucket(g) {
    var d = Number(g.days) || 0;
    if (d <= 1 + EPS) return "short";
    if (Math.abs(d - 2) < EPS) return "d2";
    return "d3";
  }
  function quickActive() {
    return state.seasonFilter !== "all" || state.daysFilter !== "all";
  }

  /* ---------- 筛选（大洲 + 关键词 + 季节 + 天数，取交集） ---------- */
  function baseList() {
    var kw = String(state.keyword || "").trim().toLowerCase();
    return items().filter(function (it) {
      if (state.active !== "全部" && it.lm.continent !== state.active) return false;
      if (!kw) return true;
      var hay = [it.lm.name, it.lm.en, it.lm.country].join(" ").toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
  }
  function filtered() {
    return baseList().filter(function (it) {
      if (state.seasonFilter !== "all" && seasonTagsText(it.g.season).indexOf(state.seasonFilter) === -1) return false;
      if (state.daysFilter !== "all" && daysBucket(it.g) !== state.daysFilter) return false;
      return true;
    });
  }
  function quickCounts() {
    var base = baseList();
    var seasons = { all: base.length, spring: 0, summer: 0, autumn: 0, winter: 0, mild: 0 };
    var days = { all: base.length, short: 0, d2: 0, d3: 0 };
    base.forEach(function (it) {
      seasonTagsText(it.g.season).forEach(function (t) { if (seasons[t] != null) seasons[t]++; });
      days[daysBucket(it.g)]++;
    });
    return { season: seasons, days: days };
  }
  function renderQuick() {
    var sBox = $("#gdqSeasonChips"), dBox = $("#gdqDaysChips");
    if (sBox) Array.prototype.forEach.call(sBox.querySelectorAll("[data-gdq-season]"), function (b) {
      var on = b.getAttribute("data-gdq-season") === state.seasonFilter;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (dBox) Array.prototype.forEach.call(dBox.querySelectorAll("[data-gdq-days]"), function (b) {
      var on = b.getAttribute("data-gdq-days") === state.daysFilter;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var clear = $("#gdqQuickClear");
    if (clear) clear.hidden = !quickActive();
    var count = $("#gdQuickCount");
    if (count) count.textContent = quickActive() ? "速查命中 " + filtered().length + " / " + items().length + " 份" : "";
  }
  function applyQuick() {
    renderChrome();
    renderGrid();
    renderQuick();
    var live = $("#gdLive");
    if (live) live.textContent = "速查筛选：命中 " + filtered().length + " 份攻略";
  }
  function setQuickFilter(opts) {
    opts = opts || {};
    if (opts.season) state.seasonFilter = String(opts.season);
    if (opts.days) state.daysFilter = String(opts.days);
    render();
    return state;
  }

  function continentCounts() {
    var all = items();
    var counts = { "全部": all.length };
    all.forEach(function (it) {
      var c = String(it.lm.continent || "");
      counts[c] = (counts[c] || 0) + 1;
    });
    return counts;
  }

  /* ================= 大洲入口卡 ================= */
  function continentCardHTML(m, idx) {
    var list = items().filter(function (it) { return it.lm.continent === m.zh; });
    var picks = (m.picks || []).map(byId).filter(Boolean);
    if (!picks.length) picks = list.slice(0, 3);
    var tiles = picks.slice(0, 3).map(function (it) {
      var cover = safeUrl(it.lm.cover);
      return (
        '<span class="gd-cont-tile">' +
          (cover
            ? '<img src="' + esc(cover) + '" alt="" loading="lazy" decoding="async" />'
            : '<span class="gd-cont-fallback" aria-hidden="true">' + esc(it.lm.stamp || "游") + "</span>") +
        "</span>"
      );
    }).join("");
    var preview = list.slice(0, 3).map(function (it) { return it.lm.name; }).join(" · ") + (list.length > 3 ? " 等" : "");
    return (
      '<a class="gd-cont-card" href="guides.html?c=' + esc(m.slug) + '" data-cont-slug="' + esc(m.slug) + '" data-continent="' + esc(m.zh) + '" style="--cont-accent:' + esc(m.accent || "#e3b56a") + '">' +
        '<span class="gd-cont-mosaic' + (tiles && picks.length < 3 ? " is-two" : "") + '" aria-hidden="true">' +
          tiles +
          '<span class="gd-cont-shade"></span>' +
          '<span class="gd-cont-index">' + String(idx + 1).padStart(2, "0") + " / 06</span>" +
          '<span class="gd-cont-badge">' + esc(m.en) + "</span>" +
        "</span>" +
        '<span class="gd-cont-body">' +
          '<span class="gd-cont-kicker">' + esc(m.en.toUpperCase()) + "</span>" +
          '<span class="gd-cont-name"><b>' + esc(m.zh) + "</b></span>" +
          '<span class="gd-cont-desc">' + esc(m.desc) + "</span>" +
          '<span class="gd-cont-meta">' +
            "<span><b>" + list.length + "</b> 份攻略</span>" +
            "<span><b>" + countryCount(list) + "</b> 个国家</span>" +
            "<span><b>" + esc(daysText(sumDays(list))) + "</b> 天</span>" +
          "</span>" +
          '<span class="gd-cont-preview">' + esc(preview) + "</span>" +
          '<span class="gd-cont-go">进入' + esc(m.zh) + ' <span aria-hidden="true">→</span></span>' +
        "</span>" +
      "</a>"
    );
  }

  function renderHub() {
    var box = $("#gdContGrid");
    if (!box) return;
    if (!box.childNodes.length) box.innerHTML = CONTINENT_META.map(continentCardHTML).join("");
  }

  /* ---------- 大洲切换 tab（链接式，支持新标签打开；点击时无刷新切换） ---------- */
  function renderTabs() {
    var box = $("#gdTabs");
    if (!box) return;
    var counts = continentCounts();
    box.innerHTML = CONTINENTS.map(function (c) {
      var n = counts[c] || 0;
      var on = state.active === c;
      var target = c === "全部" ? "all" : contMeta(c).slug;
      var href = "guides.html?c=" + target;
      return (
        '<a class="gd-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-cont="' + esc(c) + '" href="' + esc(href) + '">' +
          esc(c) + '<span class="gd-tab-n" aria-hidden="true">' + n + "</span>" +
        "</a>"
      );
    }).join("");
  }

  function cardHTML(it) {
    var lm = it.lm, g = it.g;
    var cover = safeUrl(lm.cover);
    return (
      '<article class="gd-card" data-guide="' + esc(lm.id) + '" data-continent="' + esc(lm.continent) + '">' +
        '<a class="gd-card-btn" href="' + esc(guideHref(lm.id)) + '" data-guide-link="' + esc(lm.id) + '" aria-label="打开 ' + esc(lm.name) + " 的完整攻略（" + esc(lm.country) + "，" + esc(dayTag(g.days)) + '）">' +
          '<span class="gd-card-cover">' +
            (cover ? '<img src="' + esc(cover) + '" alt="' + esc(lm.name) + '" loading="lazy" decoding="async" />' : '<span class="gd-card-nocover" aria-hidden="true">' + esc(lm.stamp || "游") + "</span>") +
            '<span class="gd-card-shade" aria-hidden="true"></span>' +
            '<span class="gd-card-no"><span>GUIDE</span> ' + esc(noOf(lm)) + "</span>" +
            '<span class="gd-card-stamp" aria-hidden="true">' + esc(lm.stamp || "") + "</span>" +
            '<span class="gd-card-days">' + esc(dayTag(g.days)) + "</span>" +
          "</span>" +
          '<span class="gd-card-body">' +
            '<span class="gd-card-title"><b>' + esc(lm.name) + "</b><em>" + esc(lm.en) + "</em></span>" +
            '<span class="gd-card-loc"><span class="gd-card-country">' + esc(lm.country) + '</span><span class="gd-card-dot" aria-hidden="true">·</span><span>' + esc(lm.continent) + "</span></span>" +
            '<span class="gd-card-hook">' + esc(g.hook) + "</span>" +
            '<span class="gd-card-season"><span class="gd-card-season-k">最佳季节</span><span>' + esc(g.season) + "</span></span>" +
            '<span class="gd-card-more">翻开攻略 <span aria-hidden="true">→</span></span>' +
          "</span>" +
        "</a>" +
        '<button type="button" class="gd-card-peek" data-open-guide="' + esc(lm.id) + '" aria-label="速览 ' + esc(lm.name) + ' 的攻略（弹层预览）">速览</button>' +
      "</article>"
    );
  }

  /* ================= 大洲入口的 36 份总目录 ================= */
  function directoryHTML() {
    return (
      '<div class="gd-directory">' +
        CONTINENT_META.map(function (m, i) {
          var list = items().filter(function (it) { return it.lm.continent === m.zh; });
          return (
            '<section class="gd-dir-col" data-dir-cont="' + esc(m.zh) + '" aria-label="' + esc(m.zh) + '攻略目录">' +
              '<header class="gd-dir-head">' +
                '<a href="guides.html?c=' + esc(m.slug) + '" aria-label="进入' + esc(m.zh) + '">' +
                  '<span class="gd-dir-no" aria-hidden="true">' + String(i + 1).padStart(2, "0") + "</span>" +
                  '<span class="gd-dir-title"><b>' + esc(m.zh) + '</b><em>' + esc(m.en) + "</em></span>" +
                  '<span class="gd-dir-count" aria-hidden="true">' + list.length + "</span>" +
                "</a>" +
              "</header>" +
              '<ul class="gd-dir-list">' +
                list.map(function (it) {
                  var num = String(landmarks().indexOf(it.lm) + 1).padStart(2, "0");
                  return (
                    '<li><a class="gd-dir-item" href="' + esc(guideHref(it.lm.id)) + '" data-guide-link="' + esc(it.lm.id) + '" aria-label="打开 ' + esc(it.lm.name) + " 的完整攻略（" + esc(it.lm.country) + "）\">" +
                      '<span class="gd-dir-item-no" aria-hidden="true">' + num + "</span>" +
                      '<span class="gd-dir-item-name">' + esc(it.lm.name) + "</span>" +
                      '<span class="gd-dir-item-country">' + esc(it.lm.country) + "</span>" +
                    "</a></li>"
                  );
                }).join("") +
              "</ul>" +
              '<a class="gd-dir-go" href="guides.html?c=' + esc(m.slug) + '">进入' + esc(m.zh) + ' <span aria-hidden="true">→</span></a>' +
            "</section>"
          );
        }).join("") +
      "</div>"
    );
  }

  /* ================= 大洲页：按国家分组 ================= */
  function groupedHTML(list) {
    var groups = groupByCountry(list);
    var multi = [], singles = [];
    groups.forEach(function (gr, i) {
      gr.idx = i + 1;
      if (gr.items.length === 1) singles.push(gr);
      else multi.push(gr);
    });
    function head(gr) {
      var en = COUNTRY_EN[gr.country] || "";
      return (
        '<header class="gd-country-head">' +
          '<div class="gd-country-name">' +
            '<span class="gd-country-no" aria-hidden="true">' + String(gr.idx).padStart(2, "0") + "</span>" +
            "<h3>" + esc(gr.country) + "</h3>" +
            (en ? "<em>" + esc(en) + "</em>" : "") +
          "</div>" +
          '<p class="gd-country-meta">' + gr.items.length + " 份攻略 · 建议 " + esc(daysText(sumDays(gr.items))) + " 天</p>" +
        "</header>"
      );
    }
    var out = multi.map(function (gr) {
      return (
        '<section class="gd-country-group" data-country="' + esc(gr.country) + '" data-country-idx="' + gr.idx + '" data-count="' + gr.items.length + '" aria-label="' + esc(gr.country) + '">' +
          head(gr) +
          '<div class="gd-country-grid">' + gr.items.map(cardHTML).join("") + "</div>" +
        "</section>"
      );
    }).join("");
    if (singles.length) {
      out += (
        '<div class="gd-country-singles">' +
          singles.map(function (gr) {
            return (
              '<section class="gd-country-group is-single" data-country="' + esc(gr.country) + '" data-country-idx="' + gr.idx + '" data-count="1" aria-label="' + esc(gr.country) + '">' +
                head(gr) +
                '<div class="gd-country-grid">' + cardHTML(gr.items[0]) + "</div>" +
              "</section>"
            );
          }).join("") +
        "</div>"
      );
    }
    return out;
  }

  function countryChipsHTML(list) {
    return groupByCountry(list).map(function (gr, i) {
      return (
        '<button type="button" class="gd-country-chip" data-country-jump="' + (i + 1) + '" data-country="' + esc(gr.country) + '" aria-label="跳到' + esc(gr.country) + "，" + gr.items.length + " 份攻略\">" +
          "<span>" + esc(gr.country) + '</span><em aria-hidden="true">' + gr.items.length + "</em>" +
        "</button>"
      );
    }).join("");
  }

  /* ---------- 顶部 hero / 面包屑 / 栏位显隐随视图变化 ---------- */
  function renderChrome() {
    var kw = String(state.keyword || "").trim();
    var hub = state.view === "hub";
    var meta = state.view === "continent" ? contMeta(state.active) : null;
    var all = items();
    var total = all.length;
    var hubEl = $("#gdHub");
    if (hubEl) hubEl.hidden = !(hub && !kw);
    var crumb = $("#gdBreadcrumb");
    if (crumb) crumb.hidden = hub;
    var tabs = $("#gdTabs");
    if (tabs) tabs.hidden = hub;
    var hint = $("#gdBarHint");
    if (hint) hint.hidden = !hub;
    var bar = $("#gdBarWrap");
    if (bar) bar.classList.toggle("is-hub", hub);
    var allLink = $("#gdAllLink");
    if (allLink) allLink.hidden = !(hub && !kw);
    renderHub();

    var eyebrow = $("#gdHeroEyebrow"), title = $("#gdHeroTitle"), desc = $("#gdHeroDesc");
    var crumbCur = $("#gdCrumbCur");
    var docTitle = "世界攻略 · 世界留言簿 · 世界足迹";
    if (hub) {
      setHTML(eyebrow, '<span class="eyebrow-dot"></span>GUIDEBOOK · 世界攻略 · ' + CONTINENT_META.length + " 大洲 " + total + " 份");
      setHTML(title, '先选一个大洲，<br />再把这一站<span class="gold">读薄</span>');
      setHTML(desc, "三十六座地标，三十六个<a class=\"gd-hero-inline\" href=\"landmarks.html\">图鉴里的地方</a>，按六大洲、" + countryCount(all) + " 个国家收好。先挑一个洲进门，再按国家找到那一站——打开就是怎么去、怎么玩、怎么拍的一整份攻略。想连着走几站，就让下面的「行程拼盘」替你排一排。");
    } else if (meta) {
      var list = all.filter(function (it) { return it.lm.continent === meta.zh; });
      setHTML(eyebrow, '<span class="eyebrow-dot"></span>GUIDEBOOK · ' + esc(meta.zh) + "攻略 · " + list.length + " 份");
      setHTML(title, esc(meta.zh) + ' · <span class="gold">' + esc(meta.slogan) + "</span>");
      setHTML(desc, esc(meta.desc));
      setText(crumbCur, meta.zh);
      docTitle = meta.zh + "攻略 · " + list.length + " 份 · 世界攻略 · 世界足迹";
    } else {
      setHTML(eyebrow, '<span class="eyebrow-dot"></span>GUIDEBOOK · 全部攻略 · ' + total + " 份");
      setHTML(title, "全部 " + total + ' 份攻略，<br /><span class="gold">一次翻完</span>');
      setHTML(desc, "三十六份攻略一次摊开，还是按大洲筛选或搜地标、国家；点开任意一张卡片，就是完整攻略。想连着走几站，也可以让下面的「行程拼盘」替你排一排。");
      setText(crumbCur, "全部攻略");
      docTitle = "全部攻略 · " + total + " 份 · 世界足迹";
    }
    if (document.title !== docTitle) document.title = docTitle;

    var search = $("#gdSearch");
    if (search) {
      var ph = meta ? "在" + meta.zh + "里搜地标或国家" : "搜地标名或国家，比如：吴哥窟 / 日本";
      if (search.getAttribute("placeholder") !== ph) search.setAttribute("placeholder", ph);
    }
  }

  function renderGrid() {
    var grid = $("#gdGrid");
    if (!grid) return;
    var none = $("#gdNone"), noneSub = $("#gdNoneSub"), reset = $("#gdReset");
    var countEl = $("#gdCount"), clear = $("#gdSearchClear"), chips = $("#gdCountryChips");
    var kw = String(state.keyword || "").trim();
    var isSearch = !!kw;
    var all = items();
    var list = filtered();
    var meta = state.view === "continent" ? contMeta(state.active) : null;
    if (clear) clear.hidden = !kw;

    if (state.view === "hub" && !isSearch && !quickActive()) {
      grid.className = "gd-grid is-directory";
      grid.innerHTML = directoryHTML();
      grid.hidden = false;
      if (none) none.hidden = true;
      if (chips) { chips.hidden = true; chips.innerHTML = ""; }
      setText($("#gdListEyebrow"), "FULL INDEX · 攻略总目录");
      setText($("#gdListTitle"), all.length + " 份攻略总目录");
      if (countEl) countEl.textContent = CONTINENT_META.length + " 大洲 · " + countryCount(all) + " 个国家 · " + all.length + " 份攻略";
      if (reset) reset.textContent = "看全部 " + all.length + " 份攻略";
      return;
    }

    var grouped = state.view === "continent" && !isSearch;
    if (grouped) {
      grid.className = "gd-grid is-grouped";
      grid.innerHTML = groupedHTML(list);
      if (chips) {
        chips.hidden = list.length === 0;
        chips.innerHTML = countryChipsHTML(list);
      }
    } else {
      grid.className = "gd-grid is-cards";
      grid.innerHTML = list.map(cardHTML).join("");
      if (chips) { chips.hidden = true; chips.innerHTML = ""; }
    }
    grid.hidden = list.length === 0;
    if (none) none.hidden = list.length > 0;

    if (meta && !isSearch) {
      setText($("#gdListEyebrow"), "CONTINENT · " + meta.en.toUpperCase());
      setText($("#gdListTitle"), meta.zh + "的 " + list.length + " 份攻略");
      if (countEl) countEl.textContent = groupByCountry(list).length + " 个国家 · " + list.length + " 份攻略 · 建议 " + daysText(sumDays(list)) + " 天";
      if (reset) reset.textContent = "看" + meta.zh + "全部 " + list.length + " 份攻略";
      if (noneSub) setText(noneSub, "换个关键词（地标名或国家），或者回到" + meta.zh + "全部 " + list.length + " 份攻略看看。");
      return;
    }

    var baseList = meta ? all.filter(function (it) { return it.lm.continent === meta.zh; }) : all;
    if (isSearch) {
      setText($("#gdListEyebrow"), meta ? "SEARCH · " + meta.en.toUpperCase() : "SEARCH · 搜索结果");
      setText($("#gdListTitle"), meta ? "在" + meta.zh + "里搜索" : "搜索结果");
      if (countEl) countEl.textContent = "找到 " + list.length + " 份攻略（共 " + baseList.length + " 份）";
      if (reset) reset.textContent = meta ? "看" + meta.zh + "全部 " + baseList.length + " 份攻略" : "看全部 " + all.length + " 份攻略";
      if (noneSub) setText(noneSub, meta ? "换个关键词，或者回到" + meta.zh + "全部 " + baseList.length + " 份攻略看看。" : "换个关键词（地标名或国家），或者回到全部 " + all.length + " 份攻略看看。");
    } else {
      setText($("#gdListEyebrow"), "ALL GUIDES · 全部攻略");
      setText($("#gdListTitle"), "全部 " + all.length + " 份攻略");
      if (countEl) countEl.textContent = "共 " + all.length + " 份攻略 · " + countryCount(all) + " 个国家";
      if (reset) reset.textContent = "看全部 " + all.length + " 份攻略";
      if (noneSub) setText(noneSub, "换个关键词（地标名或国家），或者回到全部 " + all.length + " 份攻略看看。");
    }
    if (noneSub && quickActive()) setText(noneSub, "按这个季节和天数，暂时没有匹配的攻略，换个组合试试。");
    renderQuick();
  }

  function renderFigures() {
    var all = items();
    var scope = state.view === "continent" ? state.active : null;
    var list = scope ? all.filter(function (it) { return it.lm.continent === scope; }) : all;
    var totalEl = $("#gdTotal");
    if (totalEl) totalEl.textContent = String(list.length);
    var sumEl = $("#gdDaysSum");
    if (sumEl) sumEl.textContent = daysText(sumDays(list));
    var daysLabel = $("#gdDaysLabel");
    if (daysLabel) daysLabel.textContent = scope ? "本洲建议天数" : "合计建议天数";
    var northEl = $("#gdNorth");
    if (northEl) northEl.textContent = String(scope ? countryCount(list) : CONTINENT_META.length);
    var northLabel = $("#gdNorthLabel");
    if (northLabel) northLabel.textContent = scope ? "个国家" : "个大洲";
  }

  /* ================= 行程拼盘：确定性装箱（纯函数） =================
   - 池子 = items()（LANDMARKS 顺序）；第 round 组把池子轮换 round*5 位作起点（「换一组」= round+1，确定性可复现）
   - 可选第 3 个参数 continent：只在该洲攻略里装箱（大洲页使用）；不传则池子为全部 36 份
   - 每步：在「未选过 && 建议天数 ≤ 剩余天数」的候选里，
       ① 同一大洲优先连排（有上一站时先看同大洲候选；没有就跨洲）
       ② 能刚好填满剩余天数的优先，其次建议天数大的优先，再同则按池中顺序
   - 不重复（按地标 id 去重）；凑不满（剩余 < 0.5 天）就收手
   返回 { days, round, used, full, items:[{lm,g}], ids:[...] } */
  function rotate(arr, n) {
    if (!arr.length) return arr.slice();
    var k = ((n % arr.length) + arr.length) % arr.length;
    return arr.slice(k).concat(arr.slice(0, k));
  }
  function currentScope() {
    return state.view === "continent" ? state.active : null;
  }
  function scopedItems(scope) {
    var all = items();
    if (!scope || scope === "全部") return all;
    return all.filter(function (it) { return it.lm.continent === scope; });
  }
  function planTrip(days, round, continent) {
    var budget = Number(days);
    round = Math.max(0, Math.floor(Number(round) || 0));
    if (!isFinite(budget) || budget <= 0) return { days: 0, round: round, used: 0, full: false, items: [], ids: [] };
    var all = scopedItems(continent);
    var pool = rotate(all, round * 5);
    var picked = [];
    var taken = {};
    var used = 0;
    var guard = 0;
    while (guard++ < 64) {
      var remain = budget - used;
      if (remain < 0.5 - EPS) break;
      var cands = pool.filter(function (it) {
        return !taken[it.lm.id] && Number(it.g.days) <= remain + EPS;
      });
      if (!cands.length) break;
      var last = picked.length ? picked[picked.length - 1].lm.continent : null;
      var same = last ? cands.filter(function (it) { return it.lm.continent === last; }) : [];
      var list = same.length ? same : cands;
      var best = list.slice().sort(function (a, b) {
        var da = Number(a.g.days), db = Number(b.g.days);
        var fa = Math.abs(da - remain) < EPS ? 0 : 1;
        var fb = Math.abs(db - remain) < EPS ? 0 : 1;
        if (fa !== fb) return fa - fb;
        if (db !== da) return db - da;
        return pool.indexOf(a) - pool.indexOf(b);
      })[0];
      taken[best.lm.id] = true;
      picked.push(best);
      used = Math.round((used + Number(best.g.days)) * 100) / 100;
    }
    return {
      days: budget,
      round: round,
      used: used,
      full: Math.abs(used - budget) < EPS,
      items: picked,
      ids: picked.map(function (it) { return it.lm.id; })
    };
  }

  function renderPlanner() {
    var out = $("#gdPlannerOut");
    var sumEl = $("#gdPlannerSum");
    var chips = $("#gdDaysChips");
    if (!out) return;
    var scope = currentScope();
    var meta = scope ? contMeta(scope) : null;
    var pool = scopedItems(scope);
    setText($("#gdPlannerEyebrow"), meta ? "TRIP PLATTER · " + meta.zh + "行程拼盘" : "TRIP PLATTER · 行程拼盘");
    setHTML($("#gdPlannerTitle"), meta ? '给我几天，<br />拼一组<span class="gold">' + esc(meta.zh) + "</span>行程" : "给我几天，<br />拼一组想去的");
    setHTML($("#gdPlannerSub"), meta
      ? "只从<b>" + esc(meta.zh) + "</b>的 " + pool.length + " 份攻略里装箱：<b>同一国家优先连排</b>、不重复、尽量刚好用满你给的天数。同一组天数结果固定，不满意就「换一组」。"
      : "按每份攻略里的「建议天数」做装箱：<b>同一大洲优先连排</b>、不重复、尽量刚好用满你给的天数。同一组天数每次得到的结果是固定的，不满意就「换一组」。");
    if (chips) {
      Array.prototype.forEach.call(chips.querySelectorAll(".gd-day-chip"), function (b) {
        var on = Number(b.getAttribute("data-days")) === Number(state.planDays);
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    var plan = planTrip(state.planDays, state.planRound, scope);
    state.plan = plan;
    if (!plan.items.length) {
      out.innerHTML = '<p class="gd-plan-empty">' + (meta ? "这组天数在" + esc(meta.zh) + "里暂时拼不出行程，换一个天数试试。" : "这组天数暂时拼不出行程，换一个天数试试。") + "</p>";
      if (sumEl) sumEl.textContent = "";
      return;
    }
    out.innerHTML =
      '<ol class="gd-plan-steps" aria-label="推荐行程顺序">' +
      plan.items.map(function (it, i) {
        var lm = it.lm, g = it.g;
        return (
          '<li class="gd-plan-step" data-id="' + esc(lm.id) + '" data-days="' + esc(daysText(g.days)) + '">' +
            '<a class="gd-plan-item" href="' + esc(guideHref(lm.id)) + '" data-guide-link="' + esc(lm.id) + '" aria-label="第 ' + (i + 1) + ' 站 ' + esc(lm.name) + "，打开完整攻略\">" +
              '<span class="gd-plan-no" aria-hidden="true">' + (i + 1) + "</span>" +
              '<span class="gd-plan-main">' +
                '<span class="gd-plan-name">' + esc(lm.name) + "</span>" +
                '<span class="gd-plan-meta">' + esc(lm.country) + " · " + esc(lm.continent) + "</span>" +
              "</span>" +
              '<span class="gd-plan-days">' + esc(dayTag(g.days)) + "</span>" +
            "</a>" +
            (i < plan.items.length - 1 ? '<span class="gd-plan-arrow" aria-hidden="true">→</span>' : "") +
          "</li>"
        );
      }).join("") +
      "</ol>";
    if (sumEl) {
      var rest = Math.round((plan.days - plan.used) * 10) / 10;
      sumEl.innerHTML =
        "合计 <b>" + esc(daysText(plan.used)) + " 天</b> · " + plan.items.length + " 站" +
        (rest > 0
          ? '<span class="gd-plan-rest">（还差 ' + esc(daysText(rest)) + " 天没排满，可以换一组或换个天数）</span>"
          : '<span class="gd-plan-ok"> · 刚好用满 ' + esc(daysText(plan.days)) + " 天</span>") +
        '<span class="gd-plan-round">第 ' + (plan.round + 1) + " 组</span>";
    }
  }

  /* 「换一组」：确定性轮换到下一组；若结果与当前完全相同就继续轮（最多转一圈） */
  function nextPlan() {
    var scope = currentScope();
    var total = Math.max(1, scopedItems(scope).length);
    var cur = state.plan && state.plan.ids ? state.plan.ids.join(",") : "";
    for (var k = 0; k < total; k++) {
      state.planRound = (state.planRound + 1) % total;
      var p = planTrip(state.planDays, state.planRound, scope);
      if (p.ids.join(",") !== cur) break;
    }
    renderPlanner();
  }

  /* ================= 攻略详情弹层 ================= */
  function modalHTML(it) {
    var lm = it.lm, g = it.g;
    var cover = safeUrl(lm.cover);
    var hl = (Array.isArray(g.highlights) ? g.highlights : []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    var tips = (Array.isArray(g.tips) ? g.tips : []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    return (
      '<div class="gdm-cover">' +
        (cover ? '<img src="' + esc(cover) + '" alt="' + esc(lm.name) + '" />' : "") +
        '<span class="gdm-cover-shade" aria-hidden="true"></span>' +
        '<span class="gdm-stamp" aria-hidden="true">' + esc(lm.stamp || "") + "</span>" +
        '<span class="gdm-cover-tags"><span class="gdm-tag">' + esc(dayTag(g.days)) + '</span><span class="gdm-tag gdm-tag--ghost">' + esc(lm.continent) + "</span></span>" +
      "</div>" +
      '<div class="gdm-body">' +
        '<p class="gdm-index">GUIDE ' + esc(noOf(lm)) + " · " + esc(lm.country) + " · " + esc(lm.continent) + "</p>" +
        '<h2 class="gdm-title" id="gdmTitle">' + esc(lm.name) + " <em>" + esc(lm.en) + "</em></h2>" +
        '<p class="gdm-hook" id="gdmHook">' + esc(g.hook) + "</p>" +
        '<dl class="gdm-facts">' +
          "<div><dt>建议天数</dt><dd>" + esc(daysText(g.days)) + " 天</dd></div>" +
          "<div><dt>最佳季节</dt><dd>" + esc(g.season) + "</dd></div>" +
          "<div><dt>图鉴机位</dt><dd>" + esc(lm.spot || "—") + "</dd></div>" +
        "</dl>" +
        '<section class="gdm-sec"><h3><span>01</span>怎么去</h3><p>' + esc(g.transport) + "</p></section>" +
        '<section class="gdm-sec"><h3><span>02</span>亮点玩法</h3><ol class="gdm-list">' + hl + "</ol></section>" +
        '<section class="gdm-sec"><h3><span>03</span>实用贴士</h3><ol class="gdm-list">' + tips + "</ol></section>" +
        '<div class="gdm-pair">' +
          '<section class="gdm-sec"><h3><span>04</span>怎么拍</h3><p>' + esc(g.photo) + "</p></section>" +
          '<section class="gdm-sec"><h3><span>05</span>推荐路线</h3><p>' + esc(g.route) + "</p></section>" +
        "</div>" +
        '<section class="gdm-sec"><h3><span>06</span>顺路去</h3><p>' + esc(g.nearby) + "</p></section>" +
        '<p class="gdm-notice"><span aria-hidden="true">※</span> 出行前请以官方最新公告为准（开放时间 / 预约 / 门票以景区官方发布为准）。</p>' +
        '<div class="gdm-actions">' +
          '<a class="btn btn-primary" id="gdmFull" href="' + esc(guideHref(lm.id)) + '">打开完整攻略页 →</a>' +
          '<a class="btn btn-ghost" id="gdmCheckin" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">去打卡 →</a>' +
          '<a class="btn btn-ghost" id="gdmAtlas" href="landmarks.html#' + encodeURIComponent(lm.id) + '">看地标详情 →</a>' +
          '<button type="button" class="btn btn-ghost" id="gdmCloseBtn" data-gd-close>收起攻略</button>' +
        "</div>" +
      "</div>"
    );
  }

  function focusCardOf(id) {
    var links = document.querySelectorAll("#gdGrid [data-guide-link]");
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute("data-guide-link") === id) return links[i];
    }
    var btns = document.querySelectorAll("#gdGrid [data-open-guide]");
    for (var j = 0; j < btns.length; j++) {
      if (btns[j].getAttribute("data-open-guide") === id) return btns[j];
    }
    return null;
  }

  function openGuide(id, opts) {
    var it = byId(id);
    if (!it) return false;
    var modal = $("#gdModal"), body = $("#gdmBody");
    if (!modal || !body) return false;
    opts = opts || {};
    if (!opts.fromHash) lastFocus = document.activeElement;
    state.current = it.lm.id;
    body.innerHTML = modalHTML(it);
    body.scrollTop = 0;
    var wasOpen = modal.classList.contains("is-open");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    var hashBase = location.pathname + location.search;
    try { history.replaceState(null, "", hashBase + "#" + encodeURIComponent(it.lm.id)); } catch (e) {}
    var closeBtn = $("#gdmClose");
    var focusClose = function () {
      if (!closeBtn) return;
      try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} }
    };
    focusClose();
    /* 弹层刚加上 is-open，个别情况下首帧样式还没落到 visibility:visible → 下一拍确认一次焦点仍在弹层内 */
    setTimeout(function () {
      if (state.current !== it.lm.id) return;
      var a = document.activeElement;
      if (!a || !a.closest || !a.closest("#gdmPanel")) focusClose();
    }, 40);
    var live = $("#gdLive");
    if (live) live.textContent = "已打开攻略：" + it.lm.name + "，" + it.lm.country + "，建议 " + daysText(it.g.days) + " 天。按 Esc 关闭。";
    return true;
  }

  function closeGuide() {
    var modal = $("#gdModal");
    if (!modal || !modal.classList.contains("is-open")) return;
    var id = state.current;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    unlockBody();
    state.current = null;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    var back = lastFocus && document.contains(lastFocus) ? lastFocus : (id ? focusCardOf(id) : null);
    lastFocus = null;
    if (back && typeof back.focus === "function") {
      try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
    }
  }

  function openFromHash() {
    var raw = String(location.hash || "").replace(/^#/, "");
    if (!raw) return false;
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (e) { id = raw; }
    var it = byId(id);
    if (!it) return false;
    /* 当前视图里找不到这张卡的入口（例如在亚洲页深链欧洲地标）→ 切到全部索引，保证关闭后焦点有归处 */
    if (!focusCardOf(it.lm.id)) {
      state.view = "all";
      state.active = "全部";
      state.keyword = "";
      var s = $("#gdSearch");
      if (s) s.value = "";
      syncUrl("replace", true);
      render();
    }
    return openGuide(it.lm.id, { fromHash: true });
  }

  function render() {
    renderChrome();
    renderFigures();
    renderTabs();
    renderGrid();
    renderPlanner();
  }

  /* 切换视图：cont = "hub" | "全部" | "asia" | "亚洲" | "欧洲" … */
  function setView(cont, opts) {
    opts = opts || {};
    var target;
    if (!cont || cont === "hub") target = { view: "hub", active: "全部" };
    else if (cont === "全部" || cont === "all") target = { view: "all", active: "全部" };
    else {
      var m = contMeta(cont) || contMetaBySlug(cont);
      if (!m) return false;
      target = { view: "continent", active: m.zh };
    }
    var changed = state.view !== target.view || state.active !== target.active;
    state.view = target.view;
    state.active = target.active;
    if (!opts.keepKeyword) {
      state.keyword = "";
      var s = $("#gdSearch");
      if (s) s.value = "";
    }
    clearTimeout(searchTimer);
    if (opts.history !== false && changed) syncUrl(opts.replace ? "replace" : "push", false);
    state.planRound = 0;
    render();
    if (opts.scroll && changed) {
      var main = $("#gdMain");
      if (main && typeof window.scrollY === "number" && window.scrollY > main.offsetTop) {
        var top = Math.max(0, main.offsetTop - 110);
        try { window.scrollTo({ top: top, behavior: "smooth" }); } catch (e) { window.scrollTo(0, top); }
      }
    }
    return true;
  }

  function applyKeyword() {
    renderChrome();
    renderGrid();
    var kw = String(state.keyword || "").trim();
    var live = $("#gdLive");
    if (live) live.textContent = kw ? "搜索：" + kw + "，找到 " + filtered().length + " 份攻略" : "已清空搜索";
  }

  /* ---------- 事件绑定（只绑一次） ---------- */
  function bind() {
    if (bound) return;
    bound = true;

    var tabs = $("#gdTabs");
    if (tabs) {
      tabs.addEventListener("click", function (e) {
        var a = e.target.closest("[data-cont]");
        if (!a) return;
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var c = a.getAttribute("data-cont");
        if (CONTINENTS.indexOf(c) === -1) return;
        e.preventDefault();
        if (setView(c === "全部" ? "all" : c, { scroll: true })) {
          var live = $("#gdLive");
          if (live) live.textContent = "已切换到：" + c + "，" + filtered().length + " 份攻略";
        }
      });
    }

    var search = $("#gdSearch");
    if (search) {
      search.addEventListener("input", function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.keyword = search.value || "";
          applyKeyword();
        }, 120);
      });
      search.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && search.value) {
          e.stopPropagation();
          search.value = "";
          state.keyword = "";
          clearTimeout(searchTimer);
          applyKeyword();
        }
      });
    }

    var clear = $("#gdSearchClear");
    if (clear) {
      clear.addEventListener("click", function () {
        if (search) { search.value = ""; try { search.focus(); } catch (e) {} }
        state.keyword = "";
        clearTimeout(searchTimer);
        applyKeyword();
      });
    }

    var reset = $("#gdReset");
    if (reset) {
      reset.addEventListener("click", function () {
        state.keyword = "";
        if (search) search.value = "";
        clearTimeout(searchTimer);
        applyKeyword();
        if (search) { try { search.focus(); } catch (e) {} }
      });
    }

    var chips = $("#gdCountryChips");
    if (chips) {
      chips.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-country-jump]");
        if (!btn) return;
        var idx = btn.getAttribute("data-country-jump");
        var target = document.querySelector('#gdGrid .gd-country-group[data-country-idx="' + idx + '"]');
        if (!target) return;
        Array.prototype.forEach.call(chips.querySelectorAll(".gd-country-chip"), function (b) {
          b.classList.toggle("is-on", b === btn);
        });
        try { target.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e2) { try { target.scrollIntoView(); } catch (e3) {} }
        var live = $("#gdLive");
        if (live) live.textContent = "已跳到国家分组：" + btn.getAttribute("data-country") + "，看该国的攻略卡片。";
      });
    }

    var sBox = $("#gdqSeasonChips");
    if (sBox) sBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-gdq-season]");
      if (!b) return;
      state.seasonFilter = b.getAttribute("data-gdq-season") || "all";
      applyQuick();
    });

    var dBox = $("#gdqDaysChips");
    if (dBox) dBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-gdq-days]");
      if (!b) return;
      state.daysFilter = b.getAttribute("data-gdq-days") || "all";
      applyQuick();
    });

    var qClear = $("#gdqQuickClear");
    if (qClear) qClear.addEventListener("click", function () {
      state.seasonFilter = "all";
      state.daysFilter = "all";
      applyQuick();
    });

    var grid = $("#gdGrid");
    if (grid) {
      grid.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-open-guide]");
        if (!btn) return;
        openGuide(btn.getAttribute("data-open-guide"));
      });
    }

    var dayChips = $("#gdDaysChips");
    if (dayChips) {
      dayChips.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-days]");
        if (!btn) return;
        var d = Number(btn.getAttribute("data-days"));
        if (!(d > 0)) return;
        state.planDays = d;
        state.planRound = 0;
        renderPlanner();
      });
    }

    var shuffle = $("#gdShuffle");
    if (shuffle) shuffle.addEventListener("click", nextPlan);

    var out = $("#gdPlannerOut");
    if (out) {
      out.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-open-guide]");
        if (!btn) return;
        openGuide(btn.getAttribute("data-open-guide"));
      });
    }

    var modal = $("#gdModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target.closest("[data-gd-close]")) closeGuide();
      });
    }

    document.addEventListener("keydown", function (e) {
      var m = $("#gdModal");
      if (!m || !m.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeGuide();
        return;
      }
      if (e.key === "Tab") {
        var panel = $("#gdmPanel") || m;
        var nodes = Array.prototype.filter.call(panel.querySelectorAll(FOCUSABLE), function (el) {
          return el.offsetParent !== null || el === document.activeElement;
        });
        if (!nodes.length) return;
        var first = nodes[0], last = nodes[nodes.length - 1];
        var inside = panel.contains(document.activeElement);
        if (e.shiftKey && (document.activeElement === first || !inside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener("hashchange", function () {
      if (location.hash) openFromHash();
      else closeGuide();
    });

    window.addEventListener("popstate", function () {
      var v = viewFromLocation();
      state.view = v.view;
      state.active = v.active;
      state.keyword = "";
      clearTimeout(searchTimer);
      var s = $("#gdSearch");
      if (s) s.value = "";
      state.planRound = 0;
      render();
    });
  }

  function boot() {
    if (booted) return;
    booted = true;
    var v = viewFromLocation();
    state.view = v.view;
    state.active = v.active;
    /* 中文参数或未知参数统一成规范 slug（不新增历史记录） */
    var qs = queryParams();
    var raw = qs ? String(qs.get("c") || "").trim() : "";
    if (raw) {
      var canonical = state.view === "all" ? "all" : state.view === "continent" && contMeta(state.active) ? contMeta(state.active).slug : "";
      if (raw !== canonical) syncUrl("replace", true);
    }
    bind();
    render();
    /* guides.html#<landmark-id> 深链：直接打开这份攻略 */
    if (!openFromHash()) {
      /* 允许在渲染后稍等一下再试一次（极端情况下脚本先于节点解析完毕） */
      setTimeout(function () { if (!state.current) openFromHash(); }, 60);
    }
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  return {
    state: state,
    CONTINENTS: CONTINENTS,
    CONTINENT_META: CONTINENT_META,
    items: items,
    byId: byId,
    filtered: filtered,
    continentCounts: continentCounts,
    groupByCountry: groupByCountry,
    planTrip: planTrip,
    nextPlan: nextPlan,
    setView: setView,
    viewFromLocation: viewFromLocation,
    render: render,
    refresh: render,
    renderPlanner: renderPlanner,
    renderGrid: renderGrid,
    openGuide: openGuide,
    closeGuide: closeGuide,
    daysText: daysText,
    dayTag: dayTag,
    seasonTags: seasonTags,
    setQuickFilter: setQuickFilter,
    quickCounts: quickCounts
  };
})();