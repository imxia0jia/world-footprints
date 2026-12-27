/* ============================================================
   v3.8 · 「单站攻略页」页面逻辑（js/guide.js）
   ------------------------------------------------------------
   入口：guide.html?lm=<地标 id>（36 份攻略共用一页，可单独分享 / 收录）
   数据：data/landmarks.js（LANDMARKS）+ data/guides.js（GUIDES）
   内容：面包屑 + hero（封面 / 简介 / 速览）+ 6 段正文（怎么去 / 亮点玩法 /
         实用贴士 / 怎么拍 / 推荐路线 / 顺路去）+ 速览侧栏 + 同洲相关攻略 +
         同洲上一站 / 下一站 + 复制链接 + 生成攻略海报 + 去打卡 / 看地标图鉴 / 回大洲
   兼容：不存在的 ?lm= 显示「没有找到这份攻略」空态；旧 guides.html#<id> 仍走弹层
   安全：所有字段 esc() 后拼 HTML；封面走 WFNet.safeMediaUrl；JSON-LD 走 \u003c 转义
   测试钩子：window.WFGuide = { state, items, byId, normalizeId, shareUrl, canonicalUrl, render, renderCurrent, jsonLd, CHAPTERS }
   ============================================================ */
window.WFGuide = (function () {
  "use strict";

  var CONTINENT_META = {
    "亚洲": { slug: "asia", en: "Asia", accent: "#e3b56a" },
    "欧洲": { slug: "europe", en: "Europe", accent: "#8fb8ec" },
    "非洲": { slug: "africa", en: "Africa", accent: "#e6a15f" },
    "北美洲": { slug: "north-america", en: "North America", accent: "#ec8b79" },
    "南美洲": { slug: "south-america", en: "South America", accent: "#84d3a0" },
    "大洋洲": { slug: "oceania", en: "Oceania", accent: "#5ad2c4" }
  };
  var COUNTRY_EN = {
    "中国": "China", "日本": "Japan", "印度": "India", "柬埔寨": "Cambodia", "阿联酋": "UAE",
    "意大利": "Italy", "法国": "France", "希腊": "Greece", "英国": "United Kingdom", "西班牙": "Spain", "德国": "Germany", "冰岛": "Iceland",
    "埃及": "Egypt", "赞比亚": "Zambia",
    "美国": "United States", "秘鲁": "Peru", "巴西": "Brazil",
    "澳大利亚": "Australia"
  };
  var CHAPTERS = [
    { key: "arrive", no: "01", zh: "怎么去", en: "HOW TO GET THERE" },
    { key: "highlights", no: "02", zh: "亮点玩法", en: "HIGHLIGHTS" },
    { key: "tips", no: "03", zh: "实用贴士", en: "GOOD TO KNOW" },
    { key: "photo", no: "04", zh: "怎么拍", en: "PHOTO SPOT" },
    { key: "route", no: "05", zh: "推荐路线", en: "ONE-DAY ROUTE" },
    { key: "nearby", no: "06", zh: "顺路去", en: "NEARBY" }
  ];

  var state = {
    id: null,
    rawId: "",
    item: null,
    missing: false,
    ready: false
  };
  var booted = false;
  var copyTimer = null;
  var shareBtnText = "复制本页链接";

  function $(sel, root) {
    return (root || document).querySelector(sel);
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
  function normalizeId(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    if (byId(s)) return s;
    var low = s.toLowerCase();
    var list = items();
    for (var i = 0; i < list.length; i++) if (list[i].lm.id.toLowerCase() === low) return list[i].lm.id;
    return "";
  }
  function contMeta(zh) {
    if (CONTINENT_META[zh]) return CONTINENT_META[zh];
    return { slug: "all", en: "World", accent: "#e3b56a" };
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
  function coordText(lm) {
    var lat = Number(lm.lat), lng = Number(lm.lng);
    if (!isFinite(lat) || !isFinite(lng)) return "—";
    var ns = lat >= 0 ? "N" : "S";
    var ew = lng >= 0 ? "E" : "W";
    return Math.abs(lat).toFixed(2) + "°" + ns + " · " + Math.abs(lng).toFixed(2) + "°" + ew;
  }
  function guideHref(id) {
    return "guide.html?lm=" + encodeURIComponent(id);
  }
  function absUrl(rel) {
    try { return new URL(rel, location.href).href; } catch (e) { return rel; }
  }
  function canonicalUrl(id) {
    var clean = String(id == null ? "" : id);
    if (location.origin && location.origin !== "null") {
      return location.origin + location.pathname + "?lm=" + encodeURIComponent(clean);
    }
    return location.href.split("?")[0].split("#")[0] + "?lm=" + encodeURIComponent(clean);
  }
  function shareUrl() {
    if (state.item) return canonicalUrl(state.item.lm.id);
    return location.href.split("#")[0];
  }
  function parseId() {
    var raw = "";
    try {
      var qs = new URLSearchParams(location.search);
      raw = String(qs.get("lm") || "");
    } catch (e) {
      raw = "";
    }
    return raw;
  }

  function setMeta(attr, key, val) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    if (el.getAttribute("content") !== val) el.setAttribute("content", val);
  }
  function setCanonical(href) {
    var el = document.getElementById("gqCanonical");
    if (!el) {
      el = document.createElement("link");
      el.rel = "canonical";
      el.id = "gqCanonical";
      document.head.appendChild(el);
    }
    el.setAttribute("href", href);
  }

  function safeJsonLd(it) {
    var lm = it.lm, g = it.g;
    var cont = contMeta(lm.continent);
    var url = canonicalUrl(lm.id);
    var cover = safeUrl(lm.cover);
    var img = cover ? absUrl(cover) : "";
    var attraction = {
      "@type": "TouristAttraction",
      "@id": url + "#attraction",
      "name": lm.name,
      "alternateName": lm.en || "",
      "description": String(g.hook || "") + " " + String(lm.desc || ""),
      "image": img,
      "url": url,
      "address": { "@type": "PostalAddress", "addressCountry": lm.country || "" },
      "geo": { "@type": "GeoCoordinates", "latitude": Number(lm.lat), "longitude": Number(lm.lng) }
    };
    var breadcrumb = {
      "@type": "BreadcrumbList",
      "@id": url + "#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "世界攻略", "item": absUrl("guides.html") },
        { "@type": "ListItem", "position": 2, "name": lm.continent + "攻略", "item": absUrl("guides.html?c=" + cont.slug) },
        { "@type": "ListItem", "position": 3, "name": lm.name, "item": url }
      ]
    };
    return { "@context": "https://schema.org", "@graph": [attraction, breadcrumb] };
  }
  function jsonLd(it) {
    return JSON.stringify(safeJsonLd(it)).replace(/</g, "\\u003c");
  }

  function chaptersFor(it) {
    var g = it.g;
    var hl = Array.isArray(g.highlights) ? g.highlights : [];
    var tips = Array.isArray(g.tips) ? g.tips : [];
    return {
      arrive: '<p class="gq-lede">' + esc(g.transport) + "</p>",
      highlights: '<ol class="gq-hl-grid">' +
        hl.map(function (x, i) {
          return '<li><span class="gq-hl-no" aria-hidden="true">' + String(i + 1).padStart(2, "0") + '</span><p>' + esc(x) + "</p></li>";
        }).join("") +
      "</ol>",
      tips: '<ul class="gq-tip-list">' +
        tips.map(function (x) {
          return '<li><span class="gq-tip-mark" aria-hidden="true">✓</span><p>' + esc(x) + "</p></li>";
        }).join("") +
      "</ul>",
      photo: '<p class="gq-lede">' + esc(g.photo) + "</p>" +
        '<p class="gq-spot-chip"><span>图鉴机位</span><b>' + esc(it.lm.spot || "—") + "</b></p>",
      route: '<div class="gq-route-box"><span class="gq-route-badge">' + esc(dayTag(g.days)) + '</span><p>' + esc(g.route) + "</p></div>",
      nearby: '<p class="gq-lede">' + esc(g.nearby) + "</p>"
    };
  }

  function relCardHTML(it) {
    var lm = it.lm, g = it.g;
    var cover = safeUrl(lm.cover);
    var href = guideHref(lm.id);
    return (
      '<article class="gd-card" data-guide="' + esc(lm.id) + '" data-continent="' + esc(lm.continent) + '">' +
        '<a class="gd-card-btn" href="' + esc(href) + '" data-guide-link="' + esc(lm.id) + '" aria-label="打开 ' + esc(lm.name) + " 的攻略（" + esc(lm.country) + "，" + esc(dayTag(g.days)) + '）">' +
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
      "</article>"
    );
  }

  function relatedFor(it) {
    var all = items();
    var cur = it.lm;
    var sameCountry = all.filter(function (x) { return x.lm.country === cur.country && x.lm.id !== cur.id; });
    var sameCont = all.filter(function (x) { return x.lm.continent === cur.continent && x.lm.id !== cur.id && x.lm.country !== cur.country; });
    return sameCountry.concat(sameCont).slice(0, 4);
  }
  function pagerFor(it) {
    var sameCont = items().filter(function (x) { return x.lm.continent === it.lm.continent; });
    var idx = -1;
    for (var i = 0; i < sameCont.length; i++) if (sameCont[i].lm.id === it.lm.id) { idx = i; break; }
    return {
      list: sameCont,
      idx: idx,
      prev: idx > 0 ? sameCont[idx - 1] : null,
      next: idx >= 0 && idx < sameCont.length - 1 ? sameCont[idx + 1] : null
    };
  }

  function pagerHTML(it) {
    var lm = it.lm;
    var cont = contMeta(lm.continent);
    var pg = pagerFor(it);
    var prev = pg.prev;
    var next = pg.next;
    var prevHTML = prev
      ? '<a class="gq-pager-card is-prev" id="gqPrev" href="' + esc(guideHref(prev.lm.id)) + '" data-guide-link="' + esc(prev.lm.id) + '">' +
          '<span class="gq-pager-k">← ' + esc(lm.continent) + "上一站</span>" +
          "<b>" + esc(prev.lm.name) + "</b>" +
          "<em>" + esc(prev.lm.country) + " · " + esc(dayTag(prev.g.days)) + "</em>" +
        "</a>"
      : '<span class="gq-pager-card is-edge"><span class="gq-pager-k">已经是' + esc(lm.continent) + "第一站</span></span>";
    var nextHTML = next
      ? '<a class="gq-pager-card is-next" id="gqNext" href="' + esc(guideHref(next.lm.id)) + '" data-guide-link="' + esc(next.lm.id) + '">' +
          '<span class="gq-pager-k">' + esc(lm.continent) + "下一站 →</span>" +
          "<b>" + esc(next.lm.name) + "</b>" +
          "<em>" + esc(next.lm.country) + " · " + esc(dayTag(next.g.days)) + "</em>" +
        "</a>"
      : '<span class="gq-pager-card is-edge is-next"><span class="gq-pager-k">已经是' + esc(lm.continent) + "最后一站</span></span>";
    return (
      '<nav class="gq-pager" id="gqPager" aria-label="同洲上一站与下一站">' +
        prevHTML +
        '<a class="gq-pager-home" href="guides.html?c=' + esc(cont.slug) + '">回' + esc(lm.continent) + " " + pg.list.length + ' 份攻略 <span aria-hidden="true">→</span></a>' +
        nextHTML +
      "</nav>"
    );
  }

  function articleHTML(it) {
    var lm = it.lm, g = it.g;
    var cont = contMeta(lm.continent);
    var cover = safeUrl(lm.cover);
    var enCountry = COUNTRY_EN[lm.country] || "";
    var href = guideHref(lm.id);
    var secs = chaptersFor(it);
    var related = relatedFor(it);
    var pg = pagerFor(it);
    var chapterHTML = CHAPTERS.map(function (c) {
      return (
        '<section class="gq-chapter" id="gqSec-' + esc(c.key) + '" data-gq-sec="' + esc(c.key) + '" aria-labelledby="gqSecTitle-' + esc(c.key) + '">' +
          '<header class="gq-ch-head">' +
            '<span class="gq-ch-no" aria-hidden="true">' + esc(c.no) + "</span>" +
            "<div>" +
              '<p class="gq-ch-eyebrow">' + esc(c.en) + "</p>" +
              '<h2 id="gqSecTitle-' + esc(c.key) + '">' + esc(c.zh) + "</h2>" +
            "</div>" +
          "</header>" +
          '<div class="gq-ch-body">' + (secs[c.key] || "") + "</div>" +
        "</section>"
      );
    }).join("");
    return (
      '<header class="gq-hero">' +
        '<div class="gq-hero-glow" aria-hidden="true"></div>' +
        '<div class="container">' +
          '<nav class="gq-crumb" id="gqCrumb" aria-label="面包屑导航">' +
            '<a href="guides.html">世界攻略</a><span aria-hidden="true">/</span>' +
            '<a href="guides.html?c=' + esc(cont.slug) + '">' + esc(lm.continent) + "</a><span aria-hidden=\"true\">/</span>" +
            '<a href="guides.html?c=' + esc(cont.slug) + '#gdCountryChips">' + esc(lm.country) + "</a><span aria-hidden=\"true\">/</span>" +
            '<span class="gq-crumb-cur" aria-current="page">' + esc(lm.name) + "</span>" +
          "</nav>" +
          '<div class="gq-hero-grid">' +
            '<div class="gq-hero-copy">' +
              '<p class="eyebrow"><span class="eyebrow-dot"></span>GUIDE ' + esc(noOf(lm)) + " · " + esc(lm.country) + " · " + esc(cont.en.toUpperCase()) + "</p>" +
              '<h1 id="gqTitle">' + esc(lm.name) + ' <em id="gqEn">' + esc(lm.en) + "</em></h1>" +
              '<p class="gq-hook" id="gqHook">' + esc(g.hook) + "</p>" +
              '<p class="gq-desc" id="gqDesc">' + esc(lm.desc) + "</p>" +
              '<div class="gq-actions">' +
                '<a class="btn btn-primary" id="gqCheckin" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">去这里打卡 →</a>' +
                '<button type="button" class="btn btn-ghost gq-poster-btn" id="gqPoster" data-gq-poster="' + esc(lm.id) + '">生成攻略海报</button>' +
                '<button type="button" class="btn btn-ghost" id="gqShare" aria-label="复制这一页的链接">复制本页链接</button>' +
                '<a class="btn btn-ghost" id="gqAtlas" href="landmarks.html#' + encodeURIComponent(lm.id) + '">看地标图鉴</a>' +
              "</div>" +
              '<dl class="gq-facts" id="gqFacts">' +
                '<div><dt>建议天数</dt><dd>' + esc(daysText(g.days)) + " 天</dd></div>" +
                '<div><dt>最佳季节</dt><dd>' + esc(g.season) + "</dd></div>" +
                '<div><dt>图鉴机位</dt><dd>' + esc(lm.spot || "—") + "</dd></div>" +
              "</dl>" +
            "</div>" +
            '<figure class="gq-figure">' +
              '<div class="gq-figure-frame">' +
                (cover
                  ? '<img id="gqCover" src="' + esc(cover) + '" alt="' + esc(lm.name) + '" fetchpriority="high" decoding="async" />'
                  : '<span class="gq-figure-fallback" aria-hidden="true">' + esc(lm.stamp || "游") + "</span>") +
                '<span class="gq-figure-shade" aria-hidden="true"></span>' +
                '<span class="gq-figure-no"><span>GUIDE</span> ' + esc(noOf(lm)) + "</span>" +
                '<span class="gq-stamp" aria-hidden="true">' + esc(lm.stamp || "") + "</span>" +
              "</div>" +
            "</figure>" +
          "</div>" +
        "</div>" +
      "</header>" +

      '<nav class="gq-nav" id="gqNav" aria-label="本页章节">' +
        '<div class="container gq-nav-inner">' +
          '<div class="gq-nav-links">' +
            CHAPTERS.map(function (c) {
              return '<a href="#gqSec-' + esc(c.key) + '" data-gq-jump="' + esc(c.key) + '"><i aria-hidden="true">' + esc(c.no) + "</i>" + esc(c.zh) + "</a>";
            }).join("") +
          "</div>" +
          '<a class="gq-nav-back" href="guides.html?c=' + esc(cont.slug) + '">← 回' + esc(lm.continent) + "攻略</a>" +
        "</div>" +
      "</nav>" +

      '<div class="container gq-layout">' +
        '<div class="gq-main">' +
          chapterHTML +
          '<p class="gd-notice gq-notice" role="note"><span class="gd-notice-mark" aria-hidden="true">!</span><span><b>出行前请以官方最新公告为准</b>——开放时间、预约方式、门票与签证政策都可能临时调整，出发前请再核对一次景区与使领馆的官方发布。</span></p>' +
          '<div class="gq-end-actions">' +
            '<a class="btn btn-primary" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">去这里打卡 →</a>' +
            '<button type="button" class="btn btn-ghost gq-poster-btn" id="gqPosterEnd" data-gq-poster="' + esc(lm.id) + '">生成攻略海报</button>' +
            '<a class="btn btn-ghost" href="guides.html?c=' + esc(cont.slug) + '">回' + esc(lm.continent) + "全部 " + pg.list.length + " 份攻略</a>" +
            '<a class="btn btn-ghost" href="guides.html?c=all">看全部 36 份攻略</a>' +
          "</div>" +
          pagerHTML(it) +
        "</div>" +
        '<aside class="gq-side" aria-label="这一站速览与接着排">' +
          '<section class="gq-side-card gq-side-facts" id="gqSideFacts" aria-labelledby="gqSideFactsTitle">' +
            '<p class="gq-side-kicker">AT A GLANCE · 这一站档案</p>' +
            '<h2 id="gqSideFactsTitle">' + esc(lm.name) + " · 速览</h2>" +
            '<dl class="gq-profile">' +
              "<div><dt>图鉴编号</dt><dd>" + esc(noOf(lm)) + " / " + (window.LANDMARKS ? LANDMARKS.length : 36) + "</dd></div>" +
              "<div><dt>所在国家</dt><dd>" + esc(lm.country) + (enCountry ? " · " + esc(enCountry) : "") + "</dd></div>" +
              "<div><dt>所属大洲</dt><dd>" + esc(lm.continent) + " · " + esc(cont.en) + "</dd></div>" +
              "<div><dt>建议天数</dt><dd>" + esc(daysText(g.days)) + " 天</dd></div>" +
              "<div><dt>图鉴坐标</dt><dd>" + esc(coordText(lm)) + "</dd></div>" +
            "</dl>" +
          "</section>" +
          '<section class="gq-side-card gq-side-plan" id="gqSidePlan" aria-labelledby="gqSidePlanTitle">' +
            '<p class="gq-side-kicker">KEEP PLANNING · 接着往下排</p>' +
            '<h2 id="gqSidePlanTitle">把这一站放进一条线</h2>' +
            "<p>这一站建议 " + esc(daysText(g.days)) + " 天。想连着走几站，可以回" + esc(lm.continent) + "攻略让行程拼盘替你排一排。</p>" +
            '<div class="gq-side-actions">' +
              '<a class="gq-side-link is-primary" id="gqBackContinent" href="guides.html?c=' + esc(cont.slug) + '">回' + esc(lm.continent) + " " + pg.list.length + ' 份攻略 <span aria-hidden="true">→</span></a>' +
              '<a class="gq-side-link" href="guides.html?c=' + esc(cont.slug) + '#planner">用行程拼盘排' + esc(lm.continent) + '行程 <span aria-hidden="true">↗</span></a>' +
              '<a class="gq-side-link" href="guides.html?c=all">看全部 36 份攻略 <span aria-hidden="true">→</span></a>' +
            "</div>" +
          "</section>" +
        "</aside>" +
      "</div>" +

      '<section class="gq-related" id="gqRelated" aria-labelledby="gqRelTitle">' +
        '<div class="container">' +
          '<div class="gq-sec-head">' +
            "<div>" +
              '<p class="section-index">KEEP READING · 同国 / 同洲更多</p>' +
              '<h2 id="gqRelTitle">' + (related.length ? "顺着这条线，再读几站" : "这一洲的攻略都在这里了") + "</h2>" +
            "</div>" +
            '<a class="gd-all-link" href="guides.html?c=' + esc(cont.slug) + '">看' + esc(lm.continent) + "全部 " + pg.list.length + ' 份 <span aria-hidden="true">→</span></a>' +
          "</div>" +
          '<div class="gq-rel-grid" id="gqRelGrid">' + related.map(relCardHTML).join("") + "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function applySeo(it) {
    var lm = it.lm, g = it.g;
    var cont = contMeta(lm.continent);
    var url = canonicalUrl(lm.id);
    var cover = safeUrl(lm.cover);
    var img = cover ? absUrl(cover) : "";
    var title = lm.name + "攻略 · " + lm.country + " · " + lm.continent + " · 世界足迹";
    var desc = String(g.hook || "") + "。" + String(lm.desc || "") + " 怎么去、亮点玩法、实用贴士、拍照机位与推荐路线一站读完。";
    document.title = title;
    setMeta("name", "description", desc);
    setMeta("name", "robots", "index,follow");
    setMeta("property", "og:type", "article");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", url);
    if (img) setMeta("property", "og:image", img);
    setMeta("name", "twitter:card", img ? "summary_large_image" : "summary");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", desc);
    if (img) setMeta("name", "twitter:image", img);
    setCanonical(url);
    var ld = document.getElementById("gqJsonLd");
    if (ld) ld.textContent = jsonLd(it);
    var meta = document.head.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#070c14");
  }

  function applyMissingSeo() {
    document.title = "没有找到这份攻略 · 世界足迹";
    setMeta("name", "description", "这份世界攻略可能还没收录，或链接里的地标编号写错了。回到世界攻略，按六大洲、三十个国家找那一站。");
    setMeta("name", "robots", "noindex,follow");
    setMeta("property", "og:title", "没有找到这份攻略 · 世界足迹");
    setMeta("property", "og:description", "回到世界攻略，按六大洲、三十个国家找那一站。");
    setMeta("property", "og:url", location.href.split("#")[0]);
    var ld = document.getElementById("gqJsonLd");
    if (ld) ld.textContent = "";
    setCanonical(absUrl("guides.html"));
  }

  function markJump(key) {
    var links = document.querySelectorAll("#gqNav [data-gq-jump]");
    Array.prototype.forEach.call(links, function (a) {
      var on = a.getAttribute("data-gq-jump") === key;
      a.classList.toggle("is-on", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  function updateSpy() {
    var nav = document.getElementById("gqNav");
    if (!nav) return;
    var links = nav.querySelectorAll("[data-gq-jump]");
    if (!links.length) return;
    var head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hd-h")) || 68;
    var offset = head + nav.getBoundingClientRect().height + 26;
    var cur = links[0].getAttribute("data-gq-jump");
    Array.prototype.forEach.call(links, function (a) {
      var sec = document.getElementById("gqSec-" + a.getAttribute("data-gq-jump"));
      if (sec && sec.getBoundingClientRect().top <= offset) cur = a.getAttribute("data-gq-jump");
    });
    markJump(cur);
  }

  function live(msg) {
    var el = document.getElementById("gqLive");
    if (el) el.textContent = msg;
  }
  function toast(msg) {
    if (window.WFUI && typeof window.WFUI.toast === "function") window.WFUI.toast(msg);
  }
  function copied() {
    var btn = document.getElementById("gqShare");
    live("链接已复制，可以发给朋友了");
    toast("链接已复制，可以发给朋友了");
    if (btn) {
      if (!copyTimer) shareBtnText = btn.textContent;
      btn.textContent = "已复制 ✓";
      btn.classList.add("is-done");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyTimer = null;
        var b = document.getElementById("gqShare");
        if (b) { b.textContent = shareBtnText; b.classList.remove("is-done"); }
      }, 2200);
    }
  }
  function copyFailed() {
    live("没能自动复制，请手动复制地址栏链接");
    toast("没能自动复制，请手动复制地址栏链接");
  }
  function fallbackCopy(url) {
    try {
      var ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      ta.remove();
      if (ok) copied(); else copyFailed();
    } catch (e3) {
      copyFailed();
    }
  }
  function copyShare() {
    var url = shareUrl();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(url).then(copied, function () { fallbackCopy(url); });
    } else {
      fallbackCopy(url);
    }
  }

  var bound = false;
  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener("click", function (e) {
      var share = e.target.closest ? e.target.closest("#gqShare") : null;
      if (share) {
        e.preventDefault();
        copyShare();
        return;
      }
      var jump = e.target.closest ? e.target.closest("#gqNav [data-gq-jump]") : null;
      if (jump) markJump(jump.getAttribute("data-gq-jump"));
    });
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      var run = function () { ticking = false; updateSpy(); };
      if (window.requestAnimationFrame) window.requestAnimationFrame(run); else setTimeout(run, 60);
    }, { passive: true });
    window.addEventListener("resize", updateSpy);
    window.addEventListener("hashchange", function () {
      var m = /^#gqSec-(\w+)$/.exec(location.hash || "");
      if (m) markJump(m[1]);
    });
  }

  function render(it) {
    if (!it) return false;
    state.item = it;
    state.id = it.lm.id;
    state.missing = false;
    state.ready = true;
    var article = document.getElementById("gqArticle");
    var missing = document.getElementById("gqMissing");
    var loading = document.getElementById("gqLoading");
    if (loading) loading.hidden = true;
    if (!article) return false;
    var cont = contMeta(it.lm.continent);
    article.style.setProperty("--gq-accent", cont.accent);
    article.innerHTML = articleHTML(it);
    article.hidden = false;
    article.setAttribute("aria-busy", "false");
    article.setAttribute("data-lm", it.lm.id);
    article.setAttribute("data-continent", it.lm.continent);
    if (missing) missing.hidden = true;
    applySeo(it);
    updateSpy();
    return true;
  }
  function renderCurrent() {
    if (!state.item) return false;
    return render(state.item);
  }
  function renderMissing() {
    state.item = null;
    state.id = null;
    state.missing = true;
    state.ready = true;
    var article = document.getElementById("gqArticle");
    var missing = document.getElementById("gqMissing");
    var loading = document.getElementById("gqLoading");
    if (loading) loading.hidden = true;
    if (article) { article.hidden = true; article.innerHTML = ""; }
    if (missing) missing.hidden = false;
    applyMissingSeo();
    return true;
  }

  function init() {
    if (booted) return;
    booted = true;
    state.rawId = parseId();
    var id = normalizeId(state.rawId);
    bind();
    if (!id) {
      renderMissing();
      return;
    }
    var it = byId(id);
    if (String(state.rawId).trim() !== id) {
      try { history.replaceState(null, "", canonicalUrl(id) + (location.hash || "")); } catch (e) {}
    }
    render(it);
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init);
  else init();

  return {
    state: state,
    CHAPTERS: CHAPTERS,
    CONTINENT_META: CONTINENT_META,
    items: items,
    byId: byId,
    normalizeId: normalizeId,
    relatedFor: relatedFor,
    pagerFor: pagerFor,
    shareUrl: shareUrl,
    canonicalUrl: canonicalUrl,
    jsonLd: jsonLd,
    render: render,
    renderCurrent: renderCurrent,
    init: init
  };
})();