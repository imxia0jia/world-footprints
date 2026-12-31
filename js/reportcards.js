(function () {
  "use strict";

  var W = 1080;
  var H = 1440;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var SANS = '"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';

  var CHAPTERS = [
    { key: "stats", name: "数字", label: "01 · 数字", title: "这一年，走了这些路" },
    { key: "continents", name: "大洲", label: "02 · 大洲", title: "脚步落在这些大洲" },
    { key: "months", name: "月份", label: "03 · 月份", title: "这一年，哪个月走得最远" },
    { key: "highlight", name: "高光", label: "04 · 高光", title: "这一站，被记住了" },
    { key: "mates", name: "同路人", label: "05 · 同路人", title: "和这些人，去过同一处" },
    { key: "next", name: "下一站", label: "06 · 下一站", title: "还没去的，下一站见" },
    { key: "keyword", name: "关键词", label: "07 · 关键词", title: "这一年的名字" }
  ];

  var state = {
    open: false,
    chapter: null,
    opener: null,
    lastUrl: "",
    lastFile: null,
    busy: false,
    bound: false,
    caption: ""
  };

  var blobSeq = 0;

  function $(id) { return document.getElementById(id); }

  function num(v) {
    var n = parseInt(v, 10);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  function modelOf(model) { return model && typeof model === "object" ? model : {}; }

  function chapterMeta(key) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].key === key) return CHAPTERS[i];
    return null;
  }

  function nickOf(model) {
    var n = clean(model.nick);
    return n || "旅人";
  }

  function readModel() {
    try { return (window.WFReport && window.WFReport.state && window.WFReport.state.model) || null; }
    catch (e) { return null; }
  }

  function toast(msg) { if (window.WFUI && window.WFUI.toast) { try { window.WFUI.toast(msg); } catch (e) {} } }
  function announce(msg) { var live = $("rpLive"); if (live) live.textContent = msg || ""; }

  function continentNames(model) {
    var on = (model.continentList || []).filter(function (c) { return c.on; }).map(function (c) { return c.name; });
    return on.join("、");
  }

  function commonPlaces(model) {
    var seen = {};
    var list = [];
    var overflow = false;
    (model.mates || []).forEach(function (mt) {
      (mt.common || []).forEach(function (p) {
        var name = clean(p);
        if (!name) return;
        if (seen[name]) return;
        seen[name] = true;
        list.push(name);
      });
      if (mt.more) overflow = true;
    });
    if (list.length > 3) overflow = true;
    var head = list.slice(0, 3).join("、");
    return head + (overflow ? " 等" : "");
  }

  function captionOf(chapter, model) {
    var m = modelOf(model);
    var meta = chapterMeta(chapter);
    if (!meta) return "";
    switch (meta.key) {
      case "stats":
        if (m.hasData === false) return "今年我还没出发——先挑一个想去的地方，把第一枚章盖下去。";
        return "今年我盖了 " + num(m.stamps) + " 枚章，走了 " + num(m.footprints) + " 段路，到过 " + num(m.continentsCount) + " 个大洲；" + num(m.customCount) + " 处是只属于我的坐标。";
      case "continents":
        if (num(m.continentsCount) === 0) return "今年我还没走出太远，下个春天，挑一个大洲出发。";
        return "今年我走到了 " + continentNames(m) + "，一共 " + num(m.continentsCount) + " 个大洲；每一枚章都盖在不同的地方。";
      case "months":
        if (num(m.topMonthCount) === 0) return "今年的月份簿还空着，留一个月份，给第一次出发。";
        return "这一年最忙的是 " + num(m.topMonth) + " 月，走了 " + num(m.topMonthCount) + " 段路；其余的月份，也都各有各的节奏。";
      case "highlight":
        if (!m.highlight) return "今年还没有选出高光的一站，先去盖下第一枚章。";
        if (m.highlight.hasMessage) return "今年最被记住的一站是 " + clean(m.highlight.place) + "：“" + clean(m.highlight.quote) + "”（" + clean(m.highlight.dateText) + "）";
        return "今年最被记住的一站是 " + clean(m.highlight.place) + "，那天的照片替我记住了。";
      case "mates":
        if (!(m.mates && m.mates.length)) return "今年还没遇到同路人，多走几站，总会有人和你到过同一个地方。";
        return "今年有 " + m.mates.length + " 位同路人，我们在 " + commonPlaces(m) + " 留下过重合的脚印。";
      case "next":
        if (m.allDone === true) return "36 枚章都盖齐了，回头翻翻图鉴，或者去帮别人指路吧。";
        if (!(m.nextStops && m.nextStops.length)) return "今年还没走到下一站，先去图鉴挑一个想去的地方。";
        return "今年还没走到 " + clean(m.nextStops[0].name) + "，它排在我的下一站名单上。";
      case "keyword":
        if (m.keyword === "待启程的人" || !m.keywordContinent) return "今年还没攒出一个关键词，等走过第一站，名字自然会来。";
        if (m.mood) return "如果给这一年起个名字，我想叫它「" + clean(m.keyword) + "」；心情多半是" + clean(m.mood);
        return "如果给这一年起个名字，我想叫它「" + clean(m.keyword) + "」。";
      default:
        return "";
    }
  }

  function dataOf(chapter, model) {
    var m = modelOf(model);
    var meta = chapterMeta(chapter);
    if (!meta) return null;
    var snap = {
      key: meta.key,
      name: meta.name,
      label: meta.label,
      title: meta.title,
      caption: captionOf(meta.key, m),
      year: num(m.year) || 2026,
      nick: nickOf(m),
      empty: false,
      emptyText: ""
    };
    switch (meta.key) {
      case "stats":
        snap.empty = m.hasData === false;
        snap.emptyText = "这一年还没有留下足迹，下一站，等你出发。";
        snap.stamps = num(m.stamps);
        snap.totalLandmarks = num(m.totalLandmarks) || 36;
        snap.footprints = num(m.footprints);
        snap.continentsCount = num(m.continentsCount);
        snap.customCount = num(m.customCount);
        snap.likesGot = num(m.likesGot);
        snap.commentsGot = num(m.commentsGot);
        snap.title = clean(m.title) || "初来乍到";
        break;
      case "continents":
        snap.empty = num(m.continentsCount) === 0;
        snap.emptyText = "大洲还没被点亮，先从离你最近的一站开始。";
        snap.continentsCount = num(m.continentsCount);
        snap.continentList = Array.isArray(m.continentList) ? m.continentList : [];
        break;
      case "months":
        snap.empty = num(m.topMonthCount) === 0;
        snap.emptyText = "还没有哪个月份被足迹点亮。";
        snap.topMonth = num(m.topMonth);
        snap.topMonthCount = num(m.topMonthCount);
        snap.months = Array.isArray(m.months) ? m.months : [];
        break;
      case "highlight":
        snap.empty = !m.highlight;
        snap.emptyText = "你的第一条高光，还没出现。";
        if (m.highlight) {
          snap.place = clean(m.highlight.place);
          snap.dateText = clean(m.highlight.dateText);
          snap.quote = clean(m.highlight.quote);
          snap.hasMessage = !!m.highlight.hasMessage;
          snap.likes = num(m.highlight.likes);
          snap.comments = num(m.highlight.comments);
        }
        break;
      case "mates":
        snap.empty = !(m.mates && m.mates.length);
        snap.emptyText = "你的足迹还很独特，暂时没有重合的同路人。";
        snap.mates = Array.isArray(m.mates) ? m.mates : [];
        break;
      case "next":
        snap.allDone = m.allDone === true;
        snap.stops = Array.isArray(m.nextStops) ? m.nextStops : [];
        if (snap.allDone) { snap.empty = true; snap.emptyText = "36 枚印章已全部集齐。"; }
        else if (!snap.stops.length) { snap.empty = true; snap.emptyText = "下一站名单还在整理中。"; }
        break;
      case "keyword":
        snap.empty = m.keyword === "待启程的人" || !m.keywordContinent;
        snap.emptyText = "今年还没攒出一个关键词，等走过第一站，名字自然会来。";
        snap.keyword = clean(m.keyword) || "待启程的人";
        snap.keywordContinent = clean(m.keywordContinent);
        snap.keywordContinentStamps = num(m.keywordContinentStamps);
        snap.mood = clean(m.mood);
        break;
    }
    return snap;
  }

  function fileName(chapter, model) {
    var m = modelOf(model);
    var meta = chapterMeta(chapter);
    var year = num(m.year) || 2026;
    var raw = clean(m.nick);
    var safe = raw.replace(/[\\/:*?"<>|\r\n\t]+/g, "_").replace(/\s+/g, " ").trim();
    safe = Array.from(safe).slice(0, 24).join("");
    if (!safe) safe = "旅人";
    return year + "旅人年鉴-" + (meta ? meta.name : "小卡") + "-" + safe + ".png";
  }

  function fitSize(ctx, text, maxWidth, base, min) {
    var size = base;
    ctx.font = ctx.font.replace(/\d+px/, size + "px");
    while (size > min && ctx.measureText(String(text)).width > maxWidth) {
      size -= 2;
      ctx.font = ctx.font.replace(/\d+px/, size + "px");
    }
    return size;
  }

  function wrapLines(ctx, text, maxWidth) {
    var chars = Array.from(String(text || ""));
    var lines = [];
    var cur = "";
    chars.forEach(function (ch) {
      if (cur && ctx.measureText(cur + ch).width > maxWidth) { lines.push(cur); cur = ch; }
      else cur += ch;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function paintBackground(ctx) {
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#111f35");
    bg.addColorStop(0.46, "#0a1424");
    bg.addColorStop(1, "#070c14");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(W / 2, 220, 20, W / 2, 220, 560);
    glow.addColorStop(0, "rgba(227,181,106,0.24)");
    glow.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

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

  function paintFrame(ctx) {
    ctx.strokeStyle = "rgba(227,181,106,0.52)";
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, W - 60, H - 60);
    ctx.strokeStyle = "rgba(227,181,106,0.16)";
    ctx.lineWidth = 1;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]].forEach(function (p) {
      ctx.beginPath();
      ctx.fillStyle = "rgba(227,181,106,0.6)";
      ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function paintHeader(ctx, snap) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b99457";
    ctx.font = "600 22px " + SANS;
    ctx.fillText(snap.label, W / 2, 120);
    ctx.fillStyle = "#e9eff8";
    ctx.font = "600 52px " + SERIF;
    fitSize(ctx, snap.title, W - 160, 52, 28);
    ctx.fillText(snap.title, W / 2, 190);
    ctx.strokeStyle = "rgba(227,181,106,0.3)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(150, 250);
    ctx.lineTo(W - 150, 250);
    ctx.stroke();
  }

  function paintFooter(ctx, snap) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e9eff8";
    ctx.font = "600 28px " + SERIF;
    ctx.fillText("世界足迹 World Footprints", W / 2, H - 150);
    ctx.fillStyle = "#b99457";
    ctx.font = "500 20px " + SANS;
    ctx.fillText(snap.year + " 旅人年鉴 · " + snap.nick, W / 2, H - 104);
  }

  function paintEmpty(ctx, snap) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#c9d4e4";
    ctx.font = "500 34px " + SERIF;
    var lines = wrapLines(ctx, snap.emptyText, W - 220);
    lines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, 620 + i * 52);
    });
  }

  function drawStats(ctx, snap) {
    if (snap.empty) { paintEmpty(ctx, snap); return; }
    var cells = [
      { label: "盖章", value: snap.stamps + " / " + snap.totalLandmarks },
      { label: "足迹", value: snap.footprints + " 条" },
      { label: "点亮", value: snap.continentsCount + " / 6" },
      { label: "自由地点", value: snap.customCount + " 处" }
    ];
    var colX = [120, 580];
    var rowY = [360, 560];
    cells.forEach(function (c, i) {
      var x = colX[i % 2];
      var y = rowY[Math.floor(i / 2)];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f0d29b";
      ctx.font = "600 56px " + SERIF;
      fitSize(ctx, c.value, 380, 56, 26);
      ctx.fillText(c.value, x + 190, y);
      ctx.fillStyle = "#8794a8";
      ctx.font = "500 22px " + SANS;
      ctx.fillText(c.label, x + 190, y + 64);
    });
    if (snap.likesGot + snap.commentsGot > 0) {
      ctx.fillStyle = "#b9c6d8";
      ctx.font = "500 24px " + SANS;
      ctx.fillText("收到 " + snap.likesGot + " 个赞 · " + snap.commentsGot + " 条回话", W / 2, 760);
    }
    var pill = snap.title;
    ctx.font = "600 24px " + SANS;
    var pw = ctx.measureText(pill).width + 56;
    ctx.fillStyle = "rgba(227,181,106,0.13)";
    ctx.strokeStyle = "rgba(227,181,106,0.55)";
    ctx.lineWidth = 1.5;
    rr(ctx, (W - pw) / 2, 840, pw, 48, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e3b56a";
    ctx.fillText(pill, W / 2, 865);
  }

  function drawContinents(ctx, snap) {
    if (snap.empty) { paintEmpty(ctx, snap); return; }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f0d29b";
    ctx.font = "600 84px " + SERIF;
    ctx.fillText(snap.continentsCount + " / 6", W / 2, 360);
    ctx.textAlign = "left";
    var y = 480;
    snap.continentList.forEach(function (c) {
      ctx.fillStyle = c.on ? "#e3b56a" : "#5d6a7e";
      ctx.font = "600 30px " + SANS;
      ctx.fillText(c.name, 180, y);
      ctx.textAlign = "right";
      ctx.fillStyle = c.on ? "#f0d29b" : "#5d6a7e";
      ctx.font = "500 26px " + SANS;
      ctx.fillText(c.on ? (c.count + " 枚") : "未点亮", W - 180, y);
      ctx.textAlign = "left";
      y += 86;
    });
  }

  function drawMonths(ctx, snap) {
    if (snap.empty) { paintEmpty(ctx, snap); return; }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f0d29b";
    ctx.font = "600 56px " + SERIF;
    ctx.fillText(snap.topMonth + " 月 · " + snap.topMonthCount + " 段", W / 2, 360);
    var max = snap.topMonthCount || 1;
    var y = 480;
    snap.months.forEach(function (mo) {
      var w = Math.round(((mo.count || 0) / max) * 520);
      ctx.fillStyle = mo.peak ? "#e3b56a" : "rgba(227,181,106,0.22)";
      ctx.fillRect(180, y - 16, Math.max(w, 12), 32);
      ctx.fillStyle = "#8794a8";
      ctx.font = "500 22px " + SANS;
      ctx.textAlign = "left";
      ctx.fillText(mo.month + " 月", 640, y);
      ctx.fillStyle = "#c9d4e4";
      ctx.textAlign = "right";
      ctx.fillText(String(mo.count || 0), 600, y);
      y += 64;
    });
  }

  function drawHighlight(ctx, snap) {
    if (snap.empty) { paintEmpty(ctx, snap); return; }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e3b56a";
    ctx.font = "600 32px " + SERIF;
    fitSize(ctx, snap.place + " · " + snap.dateText, W - 160, 32, 20);
    ctx.fillText(snap.place + " · " + snap.dateText, W / 2, 380);
    ctx.fillStyle = "#e9eff8";
    ctx.font = "500 38px " + SERIF;
    var lines = wrapLines(ctx, snap.quote, W - 200);
    lines.slice(0, 4).forEach(function (line, i) {
      ctx.fillText(line, W / 2, 500 + i * 56);
    });
    ctx.fillStyle = "#b9c6d8";
    ctx.font = "500 24px " + SANS;
    ctx.fillText(snap.likes + " 个赞 · " + snap.comments + " 条回话", W / 2, 820);
  }

  function drawMates(ctx, snap) {
    if (snap.empty) { paintEmpty(ctx, snap); return; }
    var y = 380;
    snap.mates.slice(0, 3).forEach(function (mt) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#e9eff8";
      ctx.font = "600 32px " + SERIF;
      fitSize(ctx, clean(mt.nick), 500, 32, 22);
      ctx.fillText(clean(mt.nick), 150, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#e3b56a";
      ctx.font = "600 30px " + SANS;
      ctx.fillText(num(mt.pct) + "%", W - 150, y);
      ctx.textAlign = "left";
      ctx.fillStyle = "#b9c6d8";
      ctx.font = "500 24px " + SANS;
      var chips = (mt.common || []).slice(0, 3).map(clean).filter(Boolean).join(" · ");
      if (mt.more) chips += " 等";
      var lines = wrapLines(ctx, chips, W - 300);
      lines.slice(0, 2).forEach(function (line, i) { ctx.fillText(line, 150, y + 52 + i * 34); });
      y += 180;
    });
  }

  function drawNext(ctx, snap) {
    if (snap.empty) { paintEmpty(ctx, snap); return; }
    var y = 380;
    snap.stops.slice(0, 3).forEach(function (s, i) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#8794a8";
      ctx.font = "500 22px " + SANS;
      ctx.fillText("NEXT " + (i < 9 ? "0" : "") + (i + 1), 150, y);
      ctx.fillStyle = "#e9eff8";
      ctx.font = "600 34px " + SERIF;
      fitSize(ctx, clean(s.name), 700, 34, 22);
      ctx.fillText(clean(s.name), 150, y + 44);
      ctx.fillStyle = "#b9c6d8";
      ctx.font = "500 24px " + SANS;
      var loc = [clean(s.country), clean(s.continent)].filter(Boolean).join(" · ");
      ctx.fillText(loc, 150, y + 92);
      ctx.textAlign = "right";
      ctx.fillStyle = "#e3b56a";
      ctx.font = "500 24px " + SANS;
      ctx.fillText(num(s.visitors) + " 位旅人去过", W - 150, y + 44);
      y += 200;
    });
  }

  function drawKeyword(ctx, snap) {
    if (snap.empty) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f0d29b";
      ctx.font = "600 76px " + SERIF;
      ctx.fillText("待启程的人", W / 2, 560);
      paintEmpty(ctx, snap);
      return;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f0d29b";
    ctx.font = "600 84px " + SERIF;
    fitSize(ctx, snap.keyword, W - 160, 84, 40);
    ctx.fillText(snap.keyword, W / 2, 480);
    ctx.fillStyle = "#b9c6d8";
    ctx.font = "500 26px " + SANS;
    ctx.fillText(snap.keywordContinent + " · " + snap.keywordContinentStamps + " 枚章", W / 2, 600);
    if (snap.mood) {
      ctx.fillStyle = "#e3b56a";
      ctx.font = "600 28px " + SANS;
      ctx.fillText("年度心情 · " + snap.mood, W / 2, 680);
    }
  }

  function drawCard(canvas, chapter, model) {
    try {
      var snap = dataOf(chapter, model);
      if (!snap) return false;
      var cv = canvas || $("rpCardCanvas");
      if (!cv) return false;
      cv.width = W;
      cv.height = H;
      var ctx = cv.getContext("2d");
      if (!ctx) return false;
      paintBackground(ctx);
      paintFrame(ctx);
      paintHeader(ctx, snap);
      switch (snap.key) {
        case "stats": drawStats(ctx, snap); break;
        case "continents": drawContinents(ctx, snap); break;
        case "months": drawMonths(ctx, snap); break;
        case "highlight": drawHighlight(ctx, snap); break;
        case "mates": drawMates(ctx, snap); break;
        case "next": drawNext(ctx, snap); break;
        case "keyword": drawKeyword(ctx, snap); break;
      }
      paintFooter(ctx, snap);
      return true;
    } catch (e) {
      return false;
    }
  }

  function lockBody() { if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else document.body.classList.add("is-locked"); }
  function unlockBody() { if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} } else document.body.classList.remove("is-locked"); }

  function revokeOld() {
    if (state.lastUrl) { try { URL.revokeObjectURL(state.lastUrl); } catch (e) {} }
    state.lastUrl = "";
    state.lastFile = null;
  }

  function resetDownload() {
    var dl = $("rpCardDl");
    if (dl) {
      dl.href = "#";
      dl.setAttribute("download", "");
      dl.setAttribute("aria-disabled", "true");
    }
  }

  function queueBlob(snap) {
    var cv = $("rpCardCanvas");
    var seq = ++blobSeq;
    state.busy = true;
    new Promise(function (resolve, reject) {
      if (!cv || !cv.toBlob) { reject(new Error("no canvas")); return; }
      cv.toBlob(function (b) { b ? resolve(b) : reject(new Error("blob")); }, "image/png");
    }).then(function (blob) {
      if (seq !== blobSeq) return;
      state.busy = false;
      if (!state.open) { return; }
      revokeOld();
      state.lastUrl = URL.createObjectURL(blob);
      state.lastFile = blob;
      var dl = $("rpCardDl");
      if (dl) {
        dl.href = state.lastUrl;
        dl.setAttribute("download", fileName(state.chapter, readModel()));
        dl.removeAttribute("aria-disabled");
      }
    }).catch(function () {
      if (seq !== blobSeq) return;
      state.busy = false;
      toast("小卡生成没成功，换个浏览器再试试");
    });
  }

  function fillModal(snap, model) {
    var title = $("rpCardTitle");
    var sub = $("rpCardSub");
    var cap = $("rpCardCaption");
    if (title) title.textContent = snap.year + " 旅人年鉴 · " + snap.name + "小卡";
    if (sub) sub.textContent = snap.label + " · " + snap.nick;
    if (cap) cap.textContent = snap.caption;
    resetDownload();
  }

  function open(chapter, opener) {
    ensureBound();
    var m = readModel();
    if (!m) return false;
    var snap = dataOf(chapter, m);
    if (!snap) return false;
    var canvas = $("rpCardCanvas");
    if (!canvas) return false;
    if (state.open) revokeOld();
    state.chapter = snap.key;
    state.caption = snap.caption;
    state.opener = opener || (window.WFUI && window.WFUI.rememberFocus ? window.WFUI.rememberFocus() : document.activeElement);
    var ok = drawCard(canvas, snap.key, m);
    if (!ok) { toast("小卡暂时没生成，请再试一次"); return false; }
    fillModal(snap, m);
    var modal = $("rpCardModal");
    var wasOpen = modal.classList.contains("is-open");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI && window.WFUI.trapFocus) { try { window.WFUI.trapFocus($("rpCardPanel")); } catch (e) {} }
    var closeBtn = $("rpCardClose");
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} } }
    state.open = true;
    announce(snap.caption);
    queueBlob(snap);
    return true;
  }

  function close() {
    var modal = $("rpCardModal");
    if (!state.open && (!modal || !modal.classList.contains("is-open"))) return;
    revokeOld();
    resetDownload();
    if (modal) {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }
    unlockBody();
    if (window.WFUI && window.WFUI.restoreFocus) { try { window.WFUI.restoreFocus(state.opener); } catch (e) {} }
    else if (state.opener && state.opener.focus) { try { state.opener.focus(); } catch (e) {} }
    state.opener = null;
    state.open = false;
    state.chapter = null;
    state.caption = "";
    state.busy = false;
    blobSeq++;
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

  function copyCaption() {
    var text = state.caption || "";
    if (!text) return Promise.resolve(false);
    var done = function () { toast("口语文案已复制"); announce("口语文案已复制"); return true; };
    var fail = function () { toast("复制没成功，可以手动选中文案复制"); return false; };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(done).catch(function () { return legacyCopy(text) ? done() : fail(); });
    }
    return Promise.resolve(legacyCopy(text) ? done() : fail());
  }

  function onKey(e) {
    if (!state.open) return;
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    close();
  }

  function ensureBound() {
    if (state.bound) return;
    state.bound = true;
    document.addEventListener("click", function (e) {
      var t = e.target;
      var btn = t && t.closest ? t.closest("[data-rp-card]") : null;
      if (btn) {
        var k = btn.getAttribute("data-rp-card");
        if (k) open(k, btn);
        return;
      }
      var closeEl = t && t.closest ? t.closest("[data-rp-card-close]") : null;
      if (closeEl) close();
      var copyBtn = t && t.closest ? t.closest("#rpCardCopy") : null;
      if (copyBtn) copyCaption();
    });
    document.addEventListener("keydown", onKey, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensureBound);
  else ensureBound();

  window.WFReportCards = {
    W: W,
    H: H,
    CHAPTERS: CHAPTERS,
    dataOf: dataOf,
    captionOf: captionOf,
    fileName: fileName,
    drawCard: drawCard,
    open: open,
    close: close,
    copyCaption: copyCaption,
    bind: ensureBound,
    state: state
  };
})();
