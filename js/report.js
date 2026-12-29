/* ============================================================
   2026 旅人年鉴 · js/report.js（v2.7）
   ------------------------------------------------------------
   零新 SQL、零新表：只读 WFStore 已有的 footprints / likes / comments，
   把「某个昵称在 2026 年的足迹」现场算成一本年度年鉴。
   本地演示模式与云端模式共用同一套纯派生逻辑（buildModel 不碰 DOM）。

   导出 window.WFReport：
     state / YEAR / CONTINENTS / KEYWORDS
     buildModel(allRows, nick, { year, likes, comments })  纯派生
     render() / refresh() / loadAndRender()                 渲染与取数
     openPoster() / closePoster() / poster(canvas)          年鉴海报弹层
     yearbookUrl()                                          年鉴链接
   ============================================================ */
window.WFReport = (function () {
  "use strict";

  var YEAR = 2026;
  var CONTINENTS = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var CONTINENT_CODES = { 亚洲: "AS", 欧洲: "EU", 非洲: "AF", 北美洲: "NA", 南美洲: "SA", 大洋洲: "OC" };
  /* 年度关键词：按当年「盖章最多的大洲」映射（并列按 CONTINENTS 固定顺序取先） */
  var KEYWORDS = {
    亚洲: "东方漫游者",
    欧洲: "欧陆漫步者",
    非洲: "旷野远行者",
    北美洲: "新大陆探索者",
    南美洲: "云端寻城者",
    大洋洲: "南半球追风者"
  };
  var KEYWORD_NONE = "待启程的人";
  var HIGHLIGHT_FALLBACK = "这一站，你没有留下文字，但照片替你记住了。";

  var PW = 750;
  var PH = 1334;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var SANS = '"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';

  var state = {
    rows: [],        /* 全站足迹（WFStore.list） */
    likes: [],       /* 全站点赞（WFStore.allLikes） */
    comments: [],    /* 全站评论（WFStore.allComments） */
    me: null,        /* WFAuth.user() */
    nick: "",        /* 当前这本年鉴的主角昵称 */
    paramNick: "",   /* URL ?nick= 原样值（空 = 没指定） */
    viewMode: "",    /* "own" | "other" | ""（门页） */
    model: null,
    loaded: false,
    booted: false,
    lastError: null,
    loadingTimer: null,
    _stillLoading: false,
    posterOpener: null,
    posterUrl: "",
    posterBlobPending: false,
    spy: null
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  /* ---------------- 小工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function byId(id) { return document.getElementById(id); }
  function textOf(el, v) { if (el) el.textContent = v == null ? "" : String(v); }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function trimNick(v) { return String(v == null ? "" : v).trim(); }
  function landmarks() { return Array.isArray(window.LANDMARKS) ? window.LANDMARKS : []; }
  function toast(msg) { if (window.WFUI && window.WFUI.toast) window.WFUI.toast(msg); }
  function announce(msg) { var live = byId("rpLive"); if (live) live.textContent = msg || ""; }
  function safeUrl(u) {
    var s = String(u == null ? "" : u).trim();
    if (!s) return "";
    if (window.WFNet && typeof window.WFNet.safeMediaUrl === "function") return window.WFNet.safeMediaUrl(s);
    return /^(https?:\/\/|blob:|data:image\/|\/|assets\/|\.\/)/i.test(s) ? s : "";
  }
  function fmtDate(v) {
    if (window.WFStamp && window.WFStamp.fmtDate) return window.WFStamp.fmtDate(v);
    return String(v || "");
  }
  function titleOf(count) {
    if (window.WFStamp && window.WFStamp.titleFor) return window.WFStamp.titleFor(count);
    var n = Math.max(0, parseInt(count, 10) || 0);
    if (n <= 0) return "初来乍到";
    if (n <= 4) return "刚刚启程";
    if (n <= 11) return "跨洲旅人";
    if (n <= 20) return "远行者";
    if (n <= 29) return "环球候补";
    return "环球集章家";
  }

  /* 一条足迹的归属日期：优先 visit_date，缺失取 created_at 前 10 位（YYYY-MM-DD） */
  function dateOf(row) {
    if (!row) return "";
    var d = trimNick(row.visit_date);
    if (!d) d = trimNick(row.created_at).slice(0, 10);
    return d.slice(0, 10);
  }

  /* 时间戳（排序用）：优先 created_at，其次 visit_date */
  function tsOf(row) {
    if (!row) return 0;
    var t = Date.parse(trimNick(row.created_at));
    if (!isNaN(t)) return t;
    var d = dateOf(row);
    t = Date.parse(d + "T00:00:00");
    return isNaN(t) ? 0 : t;
  }

  /* 自由地点（无地标可归）：kind=custom / landmark_id 为空或 "custom" */
  function rowIsCustom(row) {
    if (!row) return true;
    if (row.kind === "custom") return true;
    var id = trimNick(row.landmark_id);
    return !id || id === "custom";
  }

  /* ============================================================
     一、纯派生模型 buildModel(allRows, nick, { year, likes, comments })
     ============================================================ */
  function buildModel(allRows, rawNick, data) {
    data = data || {};
    var year = parseInt(data.year, 10) || YEAR;
    var ys = String(year);
    var nick = trimNick(rawNick);
    var nickKey = nick.toLowerCase();
    var rows = Array.isArray(allRows) ? allRows : [];
    var likes = Array.isArray(data.likes) ? data.likes : [];
    var comments = Array.isArray(data.comments) ? data.comments : [];

    var lms = landmarks();
    var lmMap = {};
    lms.forEach(function (lm) { lmMap[lm.id] = lm; });
    var totalLandmarks = lms.length || 36;

    /* 本人累计足迹 / 2026 年足迹（nickname 相等，忽略首尾空格与大小写；空昵称不算任何人） */
    var mineAll = [];
    if (nick) {
      mineAll = rows.filter(function (r) {
        return r && trimNick(r.nickname).toLowerCase() === nickKey;
      });
    }
    var yearRows = mineAll.filter(function (r) { return dateOf(r).slice(0, 4) === ys; });

    /* ---- 1. 盖章 / 足迹 / 自由地点 / 大洲 / 月份 ---- */
    var stampSet = new Set();
    var customCount = 0;
    var contRowCount = {};
    var monthCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    yearRows.forEach(function (r) {
      var custom = rowIsCustom(r);
      var lm = custom ? null : lmMap[trimNick(r.landmark_id)] || null;
      if (custom) customCount += 1;
      else if (lm) stampSet.add(lm.id);
      var cont = lm ? lm.continent : trimNick(r.continent);
      if (CONTINENTS.indexOf(cont) >= 0) contRowCount[cont] = (contRowCount[cont] || 0) + 1;
      var mo = parseInt(dateOf(r).slice(5, 7), 10);
      if (mo >= 1 && mo <= 12) monthCounts[mo - 1] += 1;
    });

    var continentList = CONTINENTS.map(function (name) {
      var c = contRowCount[name] || 0;
      return { name: name, code: CONTINENT_CODES[name] || "", on: c > 0, count: c };
    });
    var continents = {};
    continentList.forEach(function (c) { if (c.on) continents[c.name] = c.count; });
    var continentsCount = continentList.filter(function (c) { return c.on; }).length;

    var topMonth = 0, topMonthCount = 0;
    monthCounts.forEach(function (c, i) {
      if (c > topMonthCount) { topMonthCount = c; topMonth = i + 1; }
    });
    var months = monthCounts.map(function (c, i) {
      return { month: i + 1, count: c, peak: topMonth === i + 1 && topMonthCount > 0 };
    });

    /* ---- 2. 获赞 / 回话（只算当年足迹收到的） ---- */
    var yearIds = {};
    yearRows.forEach(function (r) { yearIds[String(r.id)] = true; });
    var likeMap = {}, commentMap = {};
    var likesGot = 0, commentsGot = 0;
    likes.forEach(function (l) {
      var k = String(l && l.footprint_id);
      if (!yearIds[k]) return;
      likeMap[k] = (likeMap[k] || 0) + 1;
      likesGot += 1;
    });
    comments.forEach(function (c) {
      var k = String(c && c.footprint_id);
      if (!yearIds[k]) return;
      commentMap[k] = (commentMap[k] || 0) + 1;
      commentsGot += 1;
    });

    /* ---- 3. 年度高光：当年获赞 + 回话最多；并列取较新一条；全 0 取最新一条 ---- */
    var highlight = null;
    if (yearRows.length) {
      var best = null, bestScore = -1, bestTs = -1, bestKey = "";
      yearRows.forEach(function (r) {
        var k = String(r.id);
        var score = (likeMap[k] || 0) + (commentMap[k] || 0);
        var t = tsOf(r);
        var key = trimNick(r.created_at) || dateOf(r) || k;
        if (score > bestScore || (score === bestScore && (t > bestTs || (t === bestTs && key > bestKey)))) {
          best = r; bestScore = score; bestTs = t; bestKey = key;
        }
      });
      if (best) {
        var hCustom = rowIsCustom(best);
        var hLm = hCustom ? null : lmMap[trimNick(best.landmark_id)] || null;
        var hPlace = hLm ? hLm.name : trimNick(best.place_name) || "自由地点";
        var hRealPhoto = safeUrl(best.photo_url);
        var hCover = hRealPhoto || (hLm ? "assets/img/" + hLm.id + ".jpg" : "");
        var hDate = dateOf(best);
        highlight = {
          id: best.id,
          row: best,
          lm: hLm,
          place: hPlace,
          date: hDate,
          dateText: fmtDate(hDate),
          message: trimNick(best.message),
          hasMessage: !!trimNick(best.message),
          quote: trimNick(best.message) || HIGHLIGHT_FALLBACK,
          cover: hCover,
          realPhoto: hRealPhoto,
          likes: likeMap[String(best.id)] || 0,
          comments: commentMap[String(best.id)] || 0,
          link: "wall.html?q=" + encodeURIComponent(hPlace)
        };
      }
    }

    /* ---- 4. 同路人：全站有地标章的其它昵称（排除自己与匿名旅人）按 Jaccard 口径 ---- */
    var othersMap = {};
    rows.forEach(function (r) {
      var n = trimNick(r && r.nickname);
      if (!n || n === "匿名旅人" || n.toLowerCase() === nickKey) return;
      if (!othersMap[n]) othersMap[n] = [];
      othersMap[n].push(r);
    });
    var mates = [];
    if (window.WFMatch && mineAll.length) {
      Object.keys(othersMap).forEach(function (n) {
        var mt = window.WFMatch.match(mineAll, othersMap[n]);
        if (!mt || !(mt.pct > 0) || !mt.common || !mt.common.length) return;
        var cn = window.WFMatch.commonNames(mt.common, 3);
        mates.push({ nick: n, pct: mt.pct, common: cn.names, more: cn.more, total: cn.total });
      });
      mates.sort(function (a, b) {
        if (b.pct !== a.pct) return b.pct - a.pct;
        if (b.total !== a.total) return b.total - a.total;
        return a.nick < b.nick ? -1 : a.nick > b.nick ? 1 : 0;
      });
      mates = mates.slice(0, 3);
    }

    /* ---- 5. 下一站：排除本人「累计已盖章」的地标，按其他旅人到访人数 → 全站热度 → 图鉴顺序 ---- */
    var stampedAll = new Set();
    mineAll.forEach(function (r) {
      if (rowIsCustom(r)) return;
      var id = trimNick(r.landmark_id);
      if (lmMap[id]) stampedAll.add(id);
    });
    var rowById = {};
    rows.forEach(function (r) { rowById[String(r.id)] = r; });
    var visitorsById = {}, heatById = {};
    rows.forEach(function (r) {
      if (!r) return;
      var n = trimNick(r.nickname);
      if (!n || n === "匿名旅人" || n.toLowerCase() === nickKey) return;
      if (rowIsCustom(r)) return;
      var id = trimNick(r.landmark_id);
      if (!lmMap[id]) return;
      if (!visitorsById[id]) visitorsById[id] = {};
      visitorsById[id][n] = true;
    });
    likes.forEach(function (l) {
      var r = rowById[String(l && l.footprint_id)];
      if (!r || rowIsCustom(r)) return;
      var id = trimNick(r.landmark_id);
      if (lmMap[id]) heatById[id] = (heatById[id] || 0) + 1;
    });
    comments.forEach(function (c) {
      var r = rowById[String(c && c.footprint_id)];
      if (!r || rowIsCustom(r)) return;
      var id = trimNick(r.landmark_id);
      if (lmMap[id]) heatById[id] = (heatById[id] || 0) + 1;
    });
    var candidates = [];
    lms.forEach(function (lm, idx) {
      if (stampedAll.has(lm.id)) return;
      candidates.push({
        lm: lm,
        visitors: visitorsById[lm.id] ? Object.keys(visitorsById[lm.id]).length : 0,
        heat: heatById[lm.id] || 0,
        order: idx
      });
    });
    candidates.sort(function (a, b) {
      return (b.visitors - a.visitors) || (b.heat - a.heat) || (a.order - b.order);
    });
    var nextStops = candidates.slice(0, 3).map(function (c) {
      return {
        id: c.lm.id,
        name: c.lm.name,
        en: c.lm.en || "",
        country: c.lm.country || "",
        continent: c.lm.continent || "",
        cover: c.lm.cover || "assets/img/" + c.lm.id + ".jpg",
        visitors: c.visitors,
        heat: c.heat,
        guideHref: "guide.html?lm=" + encodeURIComponent(c.lm.id),
        checkinHref: "index.html?lm=" + encodeURIComponent(c.lm.id) + "#checkin"
      };
    });
    var allDone = stampedAll.size >= totalLandmarks;

    /* ---- 6. 年度关键词：当年盖章最多的大洲（只计地标章，去重；并列按固定顺序取先） ---- */
    var contStamps = {}, yearStampSeen = {};
    yearRows.forEach(function (r) {
      if (rowIsCustom(r)) return;
      var id = trimNick(r.landmark_id);
      var lm = lmMap[id];
      if (!lm || yearStampSeen[id]) return;
      yearStampSeen[id] = true;
      if (CONTINENTS.indexOf(lm.continent) >= 0) contStamps[lm.continent] = (contStamps[lm.continent] || 0) + 1;
    });
    var keywordContinent = "", kwMax = 0;
    CONTINENTS.forEach(function (c) {
      if ((contStamps[c] || 0) > kwMax) { kwMax = contStamps[c]; keywordContinent = c; }
    });
    var keyword = keywordContinent ? KEYWORDS[keywordContinent] : KEYWORD_NONE;

    /* ---- 7. 年度心情：当年 mood 出现最多；并列取最近一条 ---- */
    var moodCount = {}, moodLast = {};
    yearRows.forEach(function (r) {
      var mo = trimNick(r.mood);
      if (!mo) return;
      moodCount[mo] = (moodCount[mo] || 0) + 1;
      var t = tsOf(r);
      if (!(mo in moodLast) || t >= moodLast[mo]) moodLast[mo] = t;
    });
    var mood = "", moodMax = 0, moodTs = -1;
    Object.keys(moodCount).forEach(function (mo) {
      if (moodCount[mo] > moodMax || (moodCount[mo] === moodMax && moodLast[mo] > moodTs)) {
        mood = mo; moodMax = moodCount[mo]; moodTs = moodLast[mo];
      }
    });

    /* ---- 8. 称号：仍按「累计已盖章（不限当年）」口径 ---- */
    var title = titleOf(stampedAll.size);

    return {
      year: year,
      nick: nick,
      hasData: yearRows.length > 0,
      yearRows: yearRows,
      footprints: yearRows.length,
      stamps: stampSet.size,
      stampIds: Array.from(stampSet),
      customCount: customCount,
      totalLandmarks: totalLandmarks,
      title: title,
      stampedAllCount: stampedAll.size,
      continents: continents,
      continentList: continentList,
      continentsCount: continentsCount,
      months: months,
      topMonth: topMonth,
      topMonthCount: topMonthCount,
      likesGot: likesGot,
      commentsGot: commentsGot,
      highlight: highlight,
      mates: mates,
      nextStops: nextStops,
      allDone: allDone,
      keyword: keyword,
      keywordContinent: keywordContinent,
      keywordContinentStamps: keywordContinent ? contStamps[keywordContinent] || 0 : 0,
      mood: mood,
      moodCount: moodMax
    };
  }

  /* ============================================================
     二、渲染
     ============================================================ */
  var PANELS = ["rpLoading", "rpGate", "rpMissing", "rpErrorWrap", "rpView"];

  function showPanel(which) {
    PANELS.forEach(function (id) {
      var el = byId(id);
      if (el) el.hidden = id !== which;
    });
  }

  function setModeBadge(mode) {
    var el = byId("modeBadge");
    if (!el) return;
    var m = mode || (window.WFStore && window.WFStore.mode ? window.WFStore.mode() : "local");
    var cloud = m === "cloud";
    el.textContent = cloud ? "云端模式" : "本地演示模式";
    el.classList.toggle("is-cloud", cloud);
  }

  function setLoading(show) {
    if (show) {
      clearTimeout(state.loadingTimer);
      state._stillLoading = true;
      state.loadingTimer = setTimeout(function () {
        if (!state._stillLoading) return;
        var l = byId("rpLoading");
        if (l) { l.hidden = false; l.setAttribute("aria-hidden", "false"); }
      }, 200);
    } else {
      state._stillLoading = false;
      clearTimeout(state.loadingTimer);
      var l = byId("rpLoading");
      if (l) { l.hidden = true; l.setAttribute("aria-hidden", "true"); }
    }
  }

  function showCacheBar() {
    var info = null;
    try { info = window.WFStore && typeof window.WFStore.staleInfo === "function" ? window.WFStore.staleInfo() : null; } catch (e) { info = null; }
    if (!info) { var bar0 = byId("rpCacheBar"); if (bar0) bar0.hidden = true; return; }
    if (window.WFUI && window.WFUI.cacheBar) {
      window.WFUI.cacheBar(byId("rpCacheBar"), byId("rpCacheText"), byId("rpCacheRetry"), info, function () { return loadAndRender(); });
    }
  }

  function showGate() {
    state.model = null;
    showPanel("rpGate");
    showCacheBar();
  }

  function showMissing() {
    textOf(byId("rpMissingNick"), state.nick);
    var mine = byId("rpMissingMine"), login = byId("rpMissingLogin");
    if (mine) mine.hidden = !state.me;
    if (login) login.hidden = !!state.me;
    showPanel("rpMissing");
  }

  function showError() {
    showPanel("rpErrorWrap");
  }

  /* 其余人/自己的提示条 */
  function fillOtherBar(m) {
    var bar = byId("rpOtherBar");
    if (!bar) return;
    if (state.viewMode !== "other") {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    var txt = byId("rpOtherText");
    if (txt) txt.innerHTML = "你正在看 <b>" + esc(m.nick) + "</b> 的 " + esc(m.year) + " 年鉴";
    var back = byId("rpBackMine");
    if (back) {
      if (state.me) {
        back.href = "report.html";
        back.textContent = "回到我的年鉴 →";
      } else {
        back.href = "report.html";
        back.textContent = "我也要一份 →";
      }
    }
  }

  function fillHero(m) {
    var yearEl = byId("rpYear");
    if (yearEl) yearEl.textContent = String(m.year);
    textOf(byId("rpNick"), m.nick || "世界旅人");
    var av = byId("rpAvatar");
    if (av) av.textContent = Array.from(m.nick || "旅")[0] || "旅";
    var badge = byId("rpTitleBadge");
    if (badge) {
      badge.textContent = m.title;
      badge.hidden = false;
    }
    var lead = byId("rpHeroLead");
    if (lead) {
      var html = "";
      if (!m.hasData) {
        html = esc(m.year) + " 年，你的地图还留着第一枚章的位置。";
      } else if (m.continentsCount >= 2) {
        html = "这一年，你把足迹留在了 <b>" + m.continentsCount + "</b> 个大洲，盖下 <b>" + m.stamps + "</b> 枚章，一共 <b>" + m.footprints + "</b> 段旅程。";
      } else if (m.continentsCount === 1) {
        var only = "";
        m.continentList.forEach(function (c) { if (c.on) only = c.name; });
        html = "这一年，你的脚步落在 <b>" + esc(only) + "</b>，盖下 <b>" + m.stamps + "</b> 枚章，留下 <b>" + m.footprints + "</b> 段足迹。";
      } else {
        html = "这一年，你留下了 <b>" + m.footprints + "</b> 段足迹，还没落进六大洲——下一站，去盖一枚地标章吧。";
      }
      lead.innerHTML = html;
    }
    fillOtherBar(m);
  }

  function fillStats(m) {
    textOf(byId("rpStatStamps"), m.stamps + " / " + m.totalLandmarks);
    textOf(byId("rpStatFoot"), String(m.footprints));
    textOf(byId("rpStatConts"), m.continentsCount + " / 6");
    textOf(byId("rpStatCustom"), String(m.customCount));
    textOf(byId("rpLikesGot"), String(m.likesGot));
    textOf(byId("rpCommentsGot"), String(m.commentsGot));
  }

  function fillContinents(m) {
    var box = byId("rpConts");
    if (box) {
      box.innerHTML = m.continentList.map(function (c) {
        return (
          '<li class="rp-cont' + (c.on ? " is-on" : "") + '" data-continent="' + esc(c.name) + '" data-on="' + (c.on ? "1" : "0") + '">' +
          '<span class="rp-cont-ico" aria-hidden="true">' + esc(c.code) + "</span>" +
          '<span class="rp-cont-name">' + esc(c.name) + "</span>" +
          '<p class="rp-cont-n">' + (c.on ? c.count + " 条足迹" : "未点亮") + "</p>" +
          "</li>"
        );
      }).join("");
    }
    var lead = byId("rpContLead");
    if (lead) {
      var on = m.continentList.filter(function (c) { return c.on; }).map(function (c) { return c.name; });
      var html;
      if (!m.hasData) {
        html = "六大洲都还静悄悄的，等你点亮第一处。";
      } else if (!on.length) {
        html = "这一年的足迹还没落进六大洲——下一站，去盖一枚地标章吧。";
      } else if (on.length >= 6) {
        html = "六大洲全部点亮，世界地图被你走成了整页。";
      } else {
        html = "<b>" + on.map(esc).join("</b>、<b>") + "</b> 已经亮起，还有 <b>" + (6 - on.length) + "</b> 个大洲在等你。";
      }
      lead.innerHTML = html;
    }
  }

  function fillMonths(m) {
    var box = byId("rpMonths");
    if (box) {
      box.innerHTML = m.months.map(function (mo) {
        var pct = mo.count > 0 ? Math.round((mo.count / (m.topMonthCount || 1)) * 100) : 6;
        var cls = "rp-month" + (mo.count > 0 ? " is-on" : "") + (mo.peak ? " is-peak" : "");
        return (
          '<li class="' + cls + '" data-month="' + mo.month + '" aria-label="' + mo.month + " 月：" + mo.count + ' 条足迹">' +
          '<span class="rp-month-bar" aria-hidden="true" style="--rp-h:' + pct + '%"></span>' +
          '<b class="rp-month-n">' + mo.count + "</b>" +
          '<span class="rp-month-label">' + mo.month + "月</span>" +
          "</li>"
        );
      }).join("");
    }
    var lead = byId("rpMonthLead");
    if (lead) {
      var html;
      if (m.topMonthCount > 0) {
        var peakName = m.topMonth + " 月";
        html = "你的旅行高峰在 <b>" + peakName + "</b>，留下 <b>" + m.topMonthCount + "</b> 条足迹。";
      } else {
        html = "十二个月都还静悄悄的，下一段旅程会让某个月亮起来。";
      }
      lead.innerHTML = html;
    }
  }

  function fillHighlight(m) {
    var card = byId("rpHlCard"), empty = byId("rpHlEmpty");
    var h = m.highlight;
    if (!h) {
      if (card) card.hidden = true;
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    if (card) card.hidden = false;
    var img = byId("rpHlCover"), fb = byId("rpHlFallback");
    if (img) {
      if (h.cover) {
        img.hidden = false;
        img.setAttribute("src", h.cover);
        img.setAttribute("alt", h.place + " 留影");
        img.onerror = function () { img.hidden = true; if (fb) fb.hidden = false; };
      } else {
        img.hidden = true;
        img.removeAttribute("src");
      }
    }
    if (fb) fb.hidden = !!h.cover;
    var q = byId("rpHlMessage");
    if (q) {
      q.textContent = h.quote;
      q.classList.toggle("empty", !h.hasMessage);
    }
    textOf(byId("rpHlPlace"), h.place);
    textOf(byId("rpHlDate"), h.dateText);
    var time = byId("rpHlDate");
    if (time && time.tagName === "TIME" && h.date) time.setAttribute("datetime", h.date);
    textOf(byId("rpHlLikes"), String(h.likes));
    textOf(byId("rpHlComments"), String(h.comments));
    var link = byId("rpHlLink");
    if (link) link.href = h.link;
  }

  function fillMates(m) {
    var list = byId("rpMates"), empty = byId("rpMatesEmpty");
    if (!m.mates.length) {
      if (list) { list.innerHTML = ""; list.hidden = true; }
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    if (list) {
      list.hidden = false;
      list.innerHTML = m.mates.map(function (mt) {
        var chips = mt.common.map(function (n) { return '<span class="rp-chip">' + esc(n) + "</span>"; }).join("");
        if (mt.more > 0) chips += '<span class="rp-chip rp-chip--more">+' + mt.more + "</span>";
        return (
          '<li class="rp-mate" data-nick="' + esc(mt.nick) + '" data-pct="' + mt.pct + '">' +
          '<div class="rp-mate-top">' +
          '<span class="rp-mate-ava" aria-hidden="true">' + esc(Array.from(mt.nick)[0] || "旅") + "</span>" +
          '<b class="rp-mate-name">' + esc(mt.nick) + "</b>" +
          '<span class="rp-mate-pct">' + mt.pct + "<i>%</i></span>" +
          "</div>" +
          '<div class="rp-mate-common">' + chips + "</div>" +
          '<div class="rp-mate-foot">' +
          '<span class="rp-mate-more">共同盖章 ' + mt.total + " 枚</span>" +
          '<a class="rp-mate-link" href="passport.html?nick=' + encodeURIComponent(mt.nick) + '">看看 TA 的护照 →</a>' +
          "</div>" +
          "</li>"
        );
      }).join("");
    }
  }

  function fillNext(m) {
    var list = byId("rpNext"), done = byId("rpNextDone");
    if (!m.nextStops.length) {
      if (list) { list.innerHTML = ""; list.hidden = true; }
      if (done) done.hidden = false;
      return;
    }
    if (done) done.hidden = true;
    if (list) {
      list.hidden = false;
      list.innerHTML = m.nextStops.map(function (s, i) {
        var no = "NEXT " + (i < 9 ? "0" : "") + (i + 1);
        var loc = [s.country, s.continent].filter(Boolean).join(" · ");
        var visitTxt = s.visitors > 0 ? "<b>" + s.visitors + "</b>位旅人去过" : "还没有旅人留下足迹";
        return (
          '<li class="rp-next-card" data-id="' + esc(s.id) + '">' +
          '<div class="rp-next-cover"><img src="' + esc(s.cover) + '" alt="' + esc(s.name) + '" loading="lazy" /></div>' +
          '<div class="rp-next-body">' +
          '<p class="rp-next-no">' + no + "</p>" +
          '<h3 class="rp-next-name">' + esc(s.name) + "</h3>" +
          '<p class="rp-next-loc">' + esc(loc) + "</p>" +
          '<p class="rp-next-visitors">' + visitTxt + "</p>" +
          '<div class="rp-next-actions">' +
          '<a class="btn btn-ghost btn-sm" href="' + esc(s.guideHref) + '">看攻略</a>' +
          '<a class="btn btn-primary btn-sm" href="' + esc(s.checkinHref) + '">去打卡</a>' +
          "</div>" +
          "</div>" +
          "</li>"
        );
      }).join("");
    }
  }

  function fillFinale(m) {
    textOf(byId("rpKeyword"), m.keyword);
    var moodRow = byId("rpMoodRow");
    if (moodRow) {
      moodRow.hidden = !m.mood;
      textOf(byId("rpMood"), m.mood || "");
    }
    var cta = byId("rpEmptyCta");
    if (cta) cta.hidden = m.hasData;
  }

  function bindDots() {
    var dots = document.querySelectorAll("#rpDots .rp-dot");
    if (!dots.length) return;
    var map = {};
    Array.prototype.forEach.call(dots, function (a) {
      var id = a.getAttribute("data-dot");
      if (id) map[id] = a;
    });
    function setOn(id) {
      Array.prototype.forEach.call(dots, function (a) {
        a.classList.toggle("is-on", a.getAttribute("data-dot") === id);
      });
    }
    if (state.spy) { try { state.spy.disconnect(); } catch (e) {} state.spy = null; }
    if (typeof IntersectionObserver === "function") {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && en.target && map[en.target.id]) setOn(en.target.id);
        });
      }, { rootMargin: "-46% 0px -50% 0px", threshold: 0 });
      Object.keys(map).forEach(function (id) { var el = byId(id); if (el) io.observe(el); });
      state.spy = io;
    } else {
      var onScroll = function () {
        var y = window.scrollY + window.innerHeight * 0.4;
        var cur = Object.keys(map)[0];
        Object.keys(map).forEach(function (id) { var el = byId(id); if (el && el.offsetTop <= y) cur = id; });
        setOn(cur);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  function render() {
    if (!state.nick) return null;
    var m = buildModel(state.rows, state.nick, { year: YEAR, likes: state.likes, comments: state.comments });
    state.model = m;

    /* 查无此人 / 匿名旅人：指定了别人的昵称，但 TA 在 2026 没有任何足迹（或对方就是「匿名旅人」）→ 「查无此人」 */
    if (state.viewMode === "other" && (!m.hasData || state.nick === "匿名旅人")) {
      showMissing();
      return m;
    }

    showPanel("rpView");
    fillHero(m);
    fillStats(m);
    fillContinents(m);
    fillMonths(m);
    fillHighlight(m);
    fillMates(m);
    fillNext(m);
    fillFinale(m);
    bindDots();
    showCacheBar();
    announce("已翻开 " + m.nick + " 的 " + m.year + " 旅人年鉴");
    return m;
  }

  /* 取数并重绘：Promise<{ ok, model }> */
  async function loadAndRender() {
    if (!window.WFStore) { showError(); return { ok: false }; }
    setLoading(true);
    state.lastError = null;
    try {
      var res = await Promise.all([
        window.WFStore.list(),
        typeof window.WFStore.allLikes === "function" ? window.WFStore.allLikes() : Promise.resolve([]),
        typeof window.WFStore.allComments === "function" ? window.WFStore.allComments() : Promise.resolve([])
      ]);
      state.rows = res[0] || [];
      state.likes = res[1] || [];
      state.comments = res[2] || [];
      state.loaded = true;
    } catch (err) {
      state.lastError = err;
      setLoading(false);
      showError();
      return { ok: false, error: String((err && err.message) || err) };
    }
    setLoading(false);
    var model = render();
    return { ok: true, model: model };
  }

  /* ============================================================
     三、年鉴海报（Canvas 750 × 1334）
     ============================================================ */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* 文本超宽时自动缩小字号，最多缩到 minSize（与 js/poster.js 的 fitText 同思路） */
  function fitText(ctx, text, maxWidth, baseSize, minSize) {
    var size = baseSize;
    var min = minSize || Math.max(14, Math.round(baseSize * 0.55));
    ctx.font = ctx.font.replace(/\d+px/, size + "px");
    while (size > min && ctx.measureText(String(text)).width > maxWidth) {
      size -= 2;
      ctx.font = ctx.font.replace(/\d+px/, size + "px");
    }
    return size;
  }

  function hairline(ctx, x1, y1, x2, y2, color) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawPoster(canvas) {
    var cv = canvas || byId("rpPosterCanvas");
    if (!cv) return null;
    var m = state.model;
    if (!m) return null;
    cv.width = PW;
    cv.height = PH;
    var ctx = cv.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, PW, PH);

    /* 底色：深夜蓝 + 顶部暖光 */
    var bg = ctx.createLinearGradient(0, 0, 0, PH);
    bg.addColorStop(0, "#111f35");
    bg.addColorStop(0.46, "#0a1424");
    bg.addColorStop(1, "#070c14");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, PW, PH);

    var glow = ctx.createRadialGradient(PW / 2, 250, 20, PW / 2, 250, 560);
    glow.addColorStop(0, "rgba(227,181,106,0.28)");
    glow.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, PW, PH);

    var glow2 = ctx.createRadialGradient(PW - 80, PH - 160, 10, PW - 80, PH - 160, 420);
    glow2.addColorStop(0, "rgba(90,210,196,0.1)");
    glow2.addColorStop(1, "rgba(90,210,196,0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, PW, PH);

    /* 双层细金框 */
    ctx.strokeStyle = "rgba(227,181,106,0.52)";
    ctx.lineWidth = 2;
    rr(ctx, 24, 24, PW - 48, PH - 48, 30);
    ctx.stroke();
    ctx.strokeStyle = "rgba(227,181,106,0.16)";
    ctx.lineWidth = 1;
    rr(ctx, 38, 38, PW - 76, PH - 76, 22);
    ctx.stroke();

    /* 四角小菱点 */
    [[54, 54], [PW - 54, 54], [54, PH - 54], [PW - 54, PH - 54]].forEach(function (p) {
      ctx.beginPath();
      ctx.fillStyle = "rgba(227,181,106,0.6)";
      ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /* 顶部英文眉题 */
    ctx.fillStyle = "#b99457";
    ctx.font = "600 17px " + SANS;
    ctx.fillText("W O R L D   F O O T P R I N T S", PW / 2, 100);
    ctx.fillStyle = "rgba(185,148,87,0.82)";
    ctx.font = "500 16px " + SANS;
    ctx.fillText("A N N U A L   R E P O R T", PW / 2, 130);

    /* 大年份 2026（金色渐变） */
    var goldYear = ctx.createLinearGradient(0, 180, 0, 350);
    goldYear.addColorStop(0, "#f8e0b0");
    goldYear.addColorStop(0.55, "#e3b56a");
    goldYear.addColorStop(1, "#bf883a");
    ctx.save();
    ctx.fillStyle = goldYear;
    ctx.font = "600 176px " + SERIF;
    ctx.shadowColor = "rgba(227,181,106,0.35)";
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 10;
    ctx.fillText(String(m.year), PW / 2, 272);
    ctx.restore();

    ctx.fillStyle = "#e9eff8";
    ctx.font = "600 40px " + SERIF;
    ctx.fillText("旅 人 年 鉴", PW / 2, 386);

    /* 昵称 */
    var nm = String(m.nick || "旅人");
    ctx.fillStyle = "#e9eff8";
    ctx.font = "600 46px " + SERIF;
    fitText(ctx, nm, PW - 160, 46, 24);
    ctx.fillText(nm, PW / 2, 462);

    /* 称号胶囊 */
    var title = String(m.title || "初来乍到");
    ctx.font = "600 22px " + SANS;
    var tw = ctx.measureText(title).width;
    var pillW = tw + 56, pillH = 42, pillX = (PW - pillW) / 2, pillY = 504;
    ctx.fillStyle = "rgba(227,181,106,0.13)";
    ctx.strokeStyle = "rgba(227,181,106,0.55)";
    ctx.lineWidth = 1.5;
    rr(ctx, pillX, pillY, pillW, pillH, 21);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e3b56a";
    ctx.font = "600 22px " + SANS;
    ctx.fillText(title, PW / 2, pillY + pillH / 2 + 1);

    hairline(ctx, 130, 588, 620, 588, "rgba(227,181,106,0.3)");

    /* 四格数字 */
    var stats = [
      ["盖章", m.stamps + " / " + m.totalLandmarks],
      ["足迹", m.footprints + " 条"],
      ["点亮", m.continentsCount + " / 6"],
      ["自由地点", m.customCount + " 处"]
    ];
    var colW = (PW - 96) / 4;
    stats.forEach(function (s, i) {
      var cx = 48 + colW * i + colW / 2;
      ctx.fillStyle = "#f0d29b";
      ctx.font = "600 52px " + SERIF;
      fitText(ctx, s[1], colW - 10, 52, 24);
      ctx.fillText(s[1], cx, 652);
      ctx.fillStyle = "#8794a8";
      ctx.font = "500 19px " + SANS;
      ctx.fillText(s[0], cx, 706);
    });

    hairline(ctx, 130, 756, 620, 756, "rgba(227,181,106,0.2)");

    /* 年度关键词 */
    ctx.fillStyle = "#8794a8";
    ctx.font = "500 18px " + SANS;
    ctx.fillText("年 度 关 键 词", PW / 2, 804);

    var goldKw = ctx.createLinearGradient(0, 828, 0, 906);
    goldKw.addColorStop(0, "#f8e0b0");
    goldKw.addColorStop(1, "#d7a453");
    ctx.save();
    ctx.fillStyle = goldKw;
    ctx.font = "600 78px " + SERIF;
    ctx.shadowColor = "rgba(227,181,106,0.3)";
    ctx.shadowBlur = 30;
    fitText(ctx, m.keyword, PW - 110, 78, 40);
    ctx.fillText(m.keyword, PW / 2, 866);
    ctx.restore();

    /* 年度心情 / 一句话 */
    var subline = m.mood ? "年度心情 · " + m.mood : (m.hasData ? "这一年，每一步都算数" : "下一站，等你出发");
    ctx.fillStyle = "#b9c6d8";
    ctx.font = "500 24px " + SANS;
    ctx.fillText(subline, PW / 2, 944);

    /* 年度高光 */
    if (m.highlight) {
      ctx.fillStyle = "#8794a8";
      ctx.font = "500 18px " + SANS;
      ctx.fillText("年 度 高 光", PW / 2, 1012);

      var hlMeta = m.highlight.place + " · " + m.highlight.dateText;
      ctx.fillStyle = "#e3b56a";
      ctx.font = "600 28px " + SERIF;
      fitText(ctx, hlMeta, PW - 140, 28, 18);
      ctx.fillText(hlMeta, PW / 2, 1050);

      var msg = String(m.highlight.quote || "").replace(/\s+/g, " ").trim();
      if (msg.length > 24) msg = msg.slice(0, 24) + "…";
      msg = "“" + msg + "”";
      ctx.fillStyle = "#c9d4e4";
      ctx.font = "500 24px " + SERIF;
      fitText(ctx, msg, PW - 130, 24, 16);
      ctx.fillText(msg, PW / 2, 1096);
    } else {
      ctx.fillStyle = "#8794a8";
      ctx.font = "500 22px " + SANS;
      ctx.fillText("你的第一条高光，还没出现", PW / 2, 1052);
    }

    hairline(ctx, 130, 1150, 620, 1150, "rgba(227,181,106,0.22)");

    /* 落款 */
    ctx.fillStyle = "#e9eff8";
    ctx.font = "600 27px " + SERIF;
    ctx.fillText("世界足迹 World Footprints", PW / 2, 1200);
    ctx.fillStyle = "#b99457";
    ctx.font = "500 18px " + SANS;
    ctx.fillText("把 走 过 的 路 ， 留 在 地 图 上 。", PW / 2, 1240);
    ctx.fillStyle = "rgba(135,148,168,0.82)";
    ctx.font = "500 15px " + SANS;
    ctx.fillText(m.year + " 旅人年鉴 · 世界留言簿", PW / 2, 1274);

    return cv;
  }

  function makePosterBlob() {
    var cv = byId("rpPosterCanvas");
    return new Promise(function (resolve, reject) {
      if (!cv) { reject(new Error("找不到海报画布")); return; }
      if (cv.toBlob) {
        cv.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error("toBlob 失败")); }, "image/png");
      } else {
        reject(new Error("浏览器不支持 canvas.toBlob"));
      }
    });
  }

  function posterFileName() {
    var y = state.model ? state.model.year : YEAR;
    var n = String(state.nick || "旅人").replace(/[\\/:*?"<>|\s]+/g, "").slice(0, 16) || "旅人";
    return y + "旅人年鉴-" + n + ".png";
  }

  function openPoster() {
    var modal = byId("rpPosterModal");
    if (!modal) return false;
    if (!state.model) render();
    if (!state.model) return false;
    var wasOpen = modal.classList.contains("is-open");
    state.posterOpener = window.WFUI ? window.WFUI.rememberFocus() : document.activeElement;
    drawPoster();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI && window.WFUI.trapFocus) window.WFUI.trapFocus(modal);
    var closeBtn = byId("rpPosterClose");
    var focusClose = function () {
      if (!closeBtn) return;
      try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} }
    };
    focusClose();
    setTimeout(function () {
      if (!modal.classList.contains("is-open")) return;
      var a = document.activeElement;
      if (!a || !a.closest || !a.closest("#rpPosterPanel")) focusClose();
    }, 40);

    /* 准备下载用的 PNG（blob: 链接 + download 属性） */
    state.posterBlobPending = true;
    makePosterBlob().then(function (blob) {
      state.posterBlobPending = false;
      if (state.posterUrl) { try { URL.revokeObjectURL(state.posterUrl); } catch (e) {} }
      state.posterUrl = URL.createObjectURL(blob);
      var dl = byId("rpPosterDl");
      if (dl) {
        dl.href = state.posterUrl;
        dl.setAttribute("download", posterFileName());
        dl.removeAttribute("aria-disabled");
      }
    }).catch(function () {
      state.posterBlobPending = false;
      toast("海报生成没成功，换个浏览器再试试");
    });
    announce("已打开 " + (state.nick || "") + " 的 " + YEAR + " 旅人年鉴海报");
    return true;
  }

  function closePoster() {
    var modal = byId("rpPosterModal");
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    unlockBody();
    if (window.WFUI && window.WFUI.restoreFocus) window.WFUI.restoreFocus(state.posterOpener);
    else if (state.posterOpener && state.posterOpener.focus) { try { state.posterOpener.focus(); } catch (e) {} }
    state.posterOpener = null;
  }

  /* ============================================================
     四、链接复制 / 事件 / 启动
     ============================================================ */
  function yearbookUrl() {
    var base = location.href.replace(/[?#].*$/, "");
    if (state.viewMode === "other" && state.nick) return base + "?nick=" + encodeURIComponent(state.nick);
    return base;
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

  function copyLink() {
    var url = yearbookUrl();
    var done = function () { toast("年鉴链接已复制"); announce("年鉴链接已复制"); };
    var fail = function () { toast("复制没成功，可以手动复制地址栏里的链接"); };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(url).then(done).catch(function () {
        if (legacyCopy(url)) done(); else fail();
      });
    } else if (legacyCopy(url)) done();
    else fail();
  }

  function bindEvents() {
    var gateLogin = byId("rpGateLogin");
    if (gateLogin) gateLogin.addEventListener("click", function () { if (window.WFAuth) window.WFAuth.open("in"); });
    var missLogin = byId("rpMissingLogin");
    if (missLogin) missLogin.addEventListener("click", function () { if (window.WFAuth) window.WFAuth.open("in"); });
    var retry = byId("rpRetry");
    if (retry) retry.addEventListener("click", function () { loadAndRender(); });
    var posterBtn = byId("rpPosterBtn");
    if (posterBtn) posterBtn.addEventListener("click", function () { openPoster(); });
    var copyBtn = byId("rpCopyLink");
    if (copyBtn) copyBtn.addEventListener("click", copyLink);
    var copyBtn2 = byId("rpPosterCopy");
    if (copyBtn2) copyBtn2.addEventListener("click", copyLink);

    var modal = byId("rpPosterModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal || (e.target.closest && e.target.closest("[data-rp-close]"))) closePoster();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (modal && modal.classList.contains("is-open")) { closePoster(); return; }
    });
  }

  function waitAuth() {
    if (!window.WFAuth) return Promise.resolve(null);
    try {
      return Promise.race([
        window.WFAuth.ready.then(function () { return window.WFAuth.user(); }),
        new Promise(function (resolve) { setTimeout(function () { resolve(window.WFAuth.user()); }, 2500); })
      ]).catch(function () { return window.WFAuth.user(); });
    } catch (e) { return Promise.resolve(window.WFAuth.user()); }
  }

  function handleAuthChange(s) {
    state.me = s;
    if (!state.booted) return;
    if (state.viewMode === "own") {
      if (!s) {
        /* 退出登录：自己的年鉴收回门页 */
        state.viewMode = ""; state.nick = ""; state.model = null;
        showGate();
        return;
      }
      if (s.nickname !== state.nick) {
        state.nick = s.nickname;
        loadAndRender();
        return;
      }
      render();
      return;
    }
    if (state.viewMode === "other") {
      /* 看别人的年鉴：登录态变化只影响「回到我的年鉴 / 我也要一份」 */
      render();
      return;
    }
    /* 停在门页时登录成功 → 自动翻开自己的 */
    if (s) {
      state.viewMode = "own";
      state.nick = s.nickname;
      loadAndRender();
    }
  }

  async function boot() {
    var mode = "local";
    try { if (window.WFStore && typeof window.WFStore.init === "function") mode = window.WFStore.init(); } catch (e) { mode = "local"; }
    setModeBadge(mode);
    bindEvents();

    var p = new URLSearchParams(location.search);
    state.paramNick = trimNick(p.get("nick"));

    var me = await waitAuth();
    state.me = me;
    if (window.WFAuth && typeof window.WFAuth.onChange === "function") window.WFAuth.onChange(handleAuthChange);

    if (state.paramNick) {
      state.nick = state.paramNick;
      state.viewMode = me && me.nickname === state.paramNick ? "own" : "other";
    } else if (me) {
      state.nick = me.nickname;
      state.viewMode = "own";
    } else {
      state.booted = true;
      showGate();
      return;
    }

    await loadAndRender();
    state.booted = true;
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  return {
    state: state,
    YEAR: YEAR,
    CONTINENTS: CONTINENTS,
    KEYWORDS: KEYWORDS,
    HIGHLIGHT_FALLBACK: HIGHLIGHT_FALLBACK,
    buildModel: buildModel,
    render: render,
    refresh: render,
    loadAndRender: loadAndRender,
    openPoster: openPoster,
    closePoster: closePoster,
    poster: drawPoster,
    posterFileName: posterFileName,
    yearbookUrl: yearbookUrl
  };
})();