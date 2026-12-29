/* ============================================================
   v3.10 · 「同路人 · 双色平行地图」模块（js/parallel.js）
   ------------------------------------------------------------
   入口：passport.html?nick=<TA> 已登录看别人护照时的「看平行地图 →」
        follows.html 同路人卡片「看平行地图 →」
        passport.html?nick=<TA>&parallel=1 深链自动展开
   内容：Leaflet 双色地图（金=我 / 青=TA / 双色光圈=重合）
        + 重合度与判词 + 共同坐标列表 + 1080×1440 同路人证书 PNG
   依赖：WFMatch、LANDMARKS、Leaflet、WFUI
   测试钩子：window.WFParallel = { W, H, state, open, close, closeCert, compute, verdict, verdictLines, fileName, shareUrl, drawCertificate, buildCertificate, serial }
   ============================================================ */
window.WFParallel = (function () {
  "use strict";

  var W = 1080;
  var H = 1440;
  var PUBLIC_BASE = "https://imxia0jia.github.io/world-footprints/";
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var KAI = '"Kaiti SC","STKaiti","KaiTi","楷体","FangSong","STFangsong",serif';
  var SANS = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Segoe UI",sans-serif';
  var GOLD = "#e3b56a";
  var CYAN = "#5fd0c8";
  var TILE_BASE = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  var TILE_LABEL = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
  var TILE_ATTR = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> · OpenStreetMap contributors';

  var state = {
    open: false,
    busy: false,
    certOpen: false,
    info: null,
    opener: null,
    certOpener: null,
    map: null,
    mapTimer: null,
    copyTimer: null,
    lastCertUrl: "",
    lastCertFile: null,
    bound: false
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  function byId(id) {
    return document.getElementById(id);
  }
  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function clean(v) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  }
  function clampText(s, max) {
    return Array.from(String(s == null ? "" : s)).slice(0, max).join("");
  }
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function toast(text) {
    if (window.WFUI && typeof window.WFUI.toast === "function") window.WFUI.toast(text);
  }
  function live(msg) {
    var el = byId("ppParLive");
    if (el) el.textContent = msg;
  }
  function landmarkMap() {
    var map = {};
    (window.LANDMARKS || []).forEach(function (lm) {
      if (lm && lm.id) map[lm.id] = lm;
    });
    return map;
  }
  function landmarkOrder() {
    var order = {};
    (window.LANDMARKS || []).forEach(function (lm, i) {
      if (lm && lm.id) order[lm.id] = i;
    });
    return order;
  }
  function sortIds(ids) {
    var order = landmarkOrder();
    return ids.slice().sort(function (a, b) {
      var ia = order[a] == null ? 9999 : order[a];
      var ib = order[b] == null ? 9999 : order[b];
      return ia - ib;
    });
  }

  /* ============================================================
     一、纯函数：集合、重合度、判词、文件名、分享链接
     ============================================================ */
  function landmarkSetOf(rows) {
    if (window.WFMatch && typeof window.WFMatch.landmarkSet === "function") return window.WFMatch.landmarkSet(rows);
    var set = new Set();
    (rows || []).forEach(function (r) {
      if (!r || typeof r !== "object") return;
      if (r.kind === "custom") return;
      var id = r.landmark_id;
      if (id == null) return;
      id = String(id).trim();
      if (!id || id === "custom") return;
      set.add(id);
    });
    return set;
  }

  function compute(myRows, theirRows) {
    var A = landmarkSetOf(myRows);
    var B = landmarkSetOf(theirRows);
    var common = [];
    var onlyMe = [];
    var onlyThem = [];
    A.forEach(function (id) {
      if (B.has(id)) common.push(id);
      else onlyMe.push(id);
    });
    B.forEach(function (id) {
      if (!A.has(id)) onlyThem.push(id);
    });
    common = sortIds(common);
    onlyMe = sortIds(onlyMe);
    onlyThem = sortIds(onlyThem);
    var union = A.size + B.size - common.length;
    var pct = union > 0 ? Math.round((common.length / union) * 100) : 0;
    return {
      meIds: sortIds(Array.from(A)),
      themIds: sortIds(Array.from(B)),
      commonIds: common,
      onlyMe: onlyMe,
      onlyThem: onlyThem,
      pct: pct,
      unionSize: union,
      meCount: A.size,
      themCount: B.size
    };
  }

  function verdictLines(n) {
    var c = Number(n) || 0;
    if (c <= 0) return ["你们还没有重合的坐标", "去同一个地方吧，下一次也许就擦肩了。"];
    if (c === 1) return ["你们在 1 个坐标上擦肩而过", "看过同一片风景。"];
    return ["你们在 " + c + " 个坐标上，看过同一片风景。"];
  }
  function verdict(n) {
    return verdictLines(n).join(" —— ");
  }

  function safeFileName(s) {
    var v = String(s == null ? "" : s).replace(/[\\/:*?"<>|\r\n\t]+/g, "_").replace(/\s+/g, " ").trim();
    v = Array.from(v).slice(0, 24).join("");
    return v || "旅人";
  }
  function fileName(info) {
    var d = infoFromInput(info);
    if (!d) return "同路人证书.png";
    return "同路人证书-" + safeFileName(d.meNick) + "-与-" + safeFileName(d.themNick) + ".png";
  }

  function pageBase() {
    return String(location.href || "").split("#")[0].split("?")[0];
  }
  function shareUrl(themNick) {
    return pageBase() + "?nick=" + encodeURIComponent(clean(themNick)) + "&parallel=1";
  }

  function infoFromInput(input) {
    if (!input) return null;
    var meNick = clean(input.meNick || (input.me && input.me.nick) || "");
    var themNick = clean(input.themNick || (input.them && input.them.nick) || "");
    if (!meNick || !themNick) return null;
    var myRows = input.myRows || (input.me && input.me.rows) || [];
    var theirRows = input.theirRows || (input.them && input.them.rows) || [];
    var cmp = input.cmp || compute(myRows, theirRows);
    return { meNick: meNick, themNick: themNick, myRows: myRows, theirRows: theirRows, cmp: cmp };
  }

  function fnv(str) {
    var h = 2166136261;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function serial(info) {
    var d = infoFromInput(info);
    if (!d) return "0000";
    var s = [d.meNick, d.themNick, d.cmp.commonIds.slice().sort().join(","), d.cmp.pct].join("|");
    return ("0000" + fnv(s).toString(16).toUpperCase()).slice(-4);
  }
  function todayStr() {
    var dt = new Date();
    return dt.getFullYear() + "." + pad2(dt.getMonth() + 1) + "." + pad2(dt.getDate());
  }
  function commonNames(cmp) {
    var lmMap = landmarkMap();
    var out = [];
    (cmp && cmp.commonIds ? cmp.commonIds : []).forEach(function (id) {
      if (lmMap[id]) out.push(lmMap[id].name || id);
    });
    return out;
  }
  function setsOf(cmp) {
    var me = {}, them = {};
    (cmp && cmp.meIds ? cmp.meIds : []).forEach(function (id) { me[id] = true; });
    (cmp && cmp.themIds ? cmp.themIds : []).forEach(function (id) { them[id] = true; });
    return { me: me, them: them };
  }

  /* ============================================================
     二、同路人证书 Canvas（1080×1440）
     ============================================================ */
  function rrect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function radial(ctx, cx, cy, r, color) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  function fitFont(ctx, text, maxWidth, start, min, weight, family) {
    var size = start;
    while (size > min) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 1;
    }
    ctx.font = weight + " " + size + "px " + family;
    return size;
  }
  function wrapText(ctx, text, maxWidth, maxLines) {
    var chars = Array.from(String(text == null ? "" : text));
    var lines = [];
    var cur = "";
    var limit = typeof maxLines === "number" && maxLines > 0 ? maxLines : 2;
    for (var i = 0; i < chars.length; i++) {
      var test = cur + chars[i];
      if (cur && ctx.measureText(test).width > maxWidth) {
        if (lines.length === limit - 1) {
          var rest = chars.slice(i).join("");
          while (rest.length && ctx.measureText(cur + rest + "…").width > maxWidth) rest = Array.from(rest).slice(0, -1).join("");
          lines.push(cur + rest + "…");
          cur = "";
          break;
        }
        lines.push(cur);
        cur = chars[i];
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < limit) lines.push(cur);
    return lines;
  }
  function drawSpaced(ctx, text, cx, y, gap) {
    var chars = Array.from(String(text || ""));
    var total = 0;
    chars.forEach(function (ch) { total += ctx.measureText(ch).width + gap; });
    total -= gap;
    var x = cx - total / 2;
    ctx.textAlign = "left";
    chars.forEach(function (ch) {
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + gap;
    });
    ctx.textAlign = "center";
  }

  function drawCertificate(canvas, input) {
    var info = infoFromInput(input);
    if (!info || !canvas || !canvas.getContext) return false;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;
    var cmp = info.cmp;
    var lmMap = landmarkMap();
    var sets = setsOf(cmp);
    var commonCnt = cmp.commonIds.length;
    var commonNm = commonNames(cmp);

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0b1829");
    bg.addColorStop(0.52, "#0a1525");
    bg.addColorStop(1, "#060e19");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    radial(ctx, 120, 150, 480, "rgba(227,181,106,0.16)");
    radial(ctx, 960, 1180, 520, "rgba(95,208,200,0.13)");
    for (var si = 0; si < 46; si++) {
      var sx = (si * 173 + 37) % W;
      var sy = (si * 97 + 61) % H;
      ctx.fillStyle = "rgba(220,232,248," + (si % 3 === 0 ? 0.07 : 0.04) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, si % 4 === 0 ? 2 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(227,181,106,0.78)";
    rrect(ctx, 28, 28, W - 56, H - 56, 30);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(227,181,106,0.28)";
    rrect(ctx, 40, 40, W - 80, H - 80, 22);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = GOLD;
    ctx.font = "600 19px " + SANS;
    drawSpaced(ctx, "WORLD FOOTPRINTS", 540, 84, 6);
    ctx.fillStyle = "#f8f0e2";
    ctx.font = "700 72px " + SERIF;
    ctx.fillText("同路人证书", 540, 148);
    ctx.fillStyle = "rgba(176,232,224,0.86)";
    ctx.font = "500 17px " + SANS;
    drawSpaced(ctx, "PARALLEL MAP · SAME SKY, SAME PLACES", 540, 200, 3);
    ctx.strokeStyle = "rgba(227,181,106,0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(140, 228);
    ctx.lineTo(940, 228);
    ctx.stroke();

    ctx.font = "600 18px " + SANS;
    ctx.fillStyle = GOLD;
    ctx.fillText("我", 300, 264);
    ctx.fillStyle = CYAN;
    ctx.fillText("TA", 780, 264);
    var meLabel = clampText(info.meNick, 16);
    var themLabel = clampText(info.themNick, 16);
    fitFont(ctx, meLabel, 320, 42, 26, "700", SERIF);
    ctx.fillStyle = "#f7ecd6";
    ctx.fillText(meLabel, 300, 310);
    fitFont(ctx, themLabel, 320, 42, 26, "700", SERIF);
    ctx.fillStyle = "#d9f6f1";
    ctx.fillText(themLabel, 780, 310);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.font = "400 32px " + SANS;
    ctx.fillText("×", 540, 308);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(227,181,106,0.38)";
    ctx.beginPath();
    ctx.moveTo(170, 342);
    ctx.lineTo(430, 342);
    ctx.stroke();
    ctx.strokeStyle = "rgba(95,208,200,0.38)";
    ctx.beginPath();
    ctx.moveTo(650, 342);
    ctx.lineTo(910, 342);
    ctx.stroke();

    var mx = 84, my = 384, mw = 912, mh = 514;
    rrect(ctx, mx, my, mw, mh, 20);
    ctx.fillStyle = "rgba(5,12,22,0.74)";
    ctx.fill();
    ctx.strokeStyle = "rgba(227,181,106,0.24)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    function proj(lat, lng) {
      var u = (Number(lng) + 180) / 360;
      var v = (72 - Number(lat)) / 130;
      return [mx + 24 + u * (mw - 48), my + 26 + v * (mh - 92)];
    }

    ctx.save();
    rrect(ctx, mx, my, mw, mh, 20);
    ctx.clip();
    ctx.strokeStyle = "rgba(155,185,220,0.11)";
    ctx.lineWidth = 1;
    for (var lng = -150; lng <= 150; lng += 30) {
      var gx = proj(0, lng)[0];
      ctx.beginPath();
      ctx.moveTo(gx, my + 8);
      ctx.lineTo(gx, my + mh - 48);
      ctx.stroke();
    }
    for (var lat = -45; lat <= 60; lat += 15) {
      var gy = proj(lat, 0)[1];
      ctx.beginPath();
      ctx.moveTo(mx + 8, gy);
      ctx.lineTo(mx + mw - 8, gy);
      ctx.stroke();
    }

    (window.LANDMARKS || []).forEach(function (lm) {
      if (!lm || typeof lm.lat !== "number" || typeof lm.lng !== "number") return;
      var p = proj(lm.lat, lm.lng);
      ctx.fillStyle = "rgba(220,236,252,0.16)";
      ctx.beginPath();
      ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    var commonPts = [];
    (window.LANDMARKS || []).forEach(function (lm) {
      if (!lm) return;
      if (sets.me[lm.id] && sets.them[lm.id] && typeof lm.lat === "number" && typeof lm.lng === "number") {
        commonPts.push(proj(lm.lat, lm.lng));
      }
    });
    if (commonPts.length >= 2) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      commonPts.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();
      ctx.restore();
    }

    function drawDot(p, color, r, glow) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = glow || 0;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var showLabels = commonCnt <= 8;
    var labelItems = [];
    (window.LANDMARKS || []).forEach(function (lm) {
      if (!lm || typeof lm.lat !== "number" || typeof lm.lng !== "number") return;
      var isMe = !!sets.me[lm.id];
      var isThem = !!sets.them[lm.id];
      if (!isMe && !isThem) return;
      var p = proj(lm.lat, lm.lng);
      if (isMe && isThem) {
        ctx.save();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawDot(p, "#ffffff", 4.4, 12);
        if (showLabels) labelItems.push({ p: p, nm: lm.name || lm.id });
      } else if (isMe) {
        ctx.save();
        ctx.strokeStyle = "rgba(227,181,106,0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawDot(p, GOLD, 7.2, 14);
      } else {
        ctx.save();
        ctx.strokeStyle = "rgba(95,208,200,0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawDot(p, CYAN, 7.2, 14);
      }
    });
    if (showLabels && labelItems.length) {
      labelItems.sort(function (a, b) { return a.p[1] - b.p[1] || a.p[0] - b.p[0]; });
      var placed = [];
      ctx.font = "600 21px " + SERIF;
      ctx.lineJoin = "round";
      labelItems.forEach(function (it) {
        var tw = ctx.measureText(it.nm).width;
        var lx = Math.max(mx + 56, Math.min(mx + mw - 56, it.p[0]));
        var lyy = it.p[1] - 28;
        if (lyy < my + 22) lyy = it.p[1] + 30;
        var box = { x: lx - tw / 2 - 6, y: lyy - 13, w: tw + 12, h: 26 };
        var guard = 0;
        while (guard < 6 && placed.some(function (b) {
          return !(box.x + box.w < b.x || box.x > b.x + b.w || box.y + box.h < b.y || box.y > b.y + b.h);
        })) {
          lyy -= 28;
          if (lyy < my + 22) lyy = it.p[1] + 30 + guard * 26;
          box = { x: lx - tw / 2 - 6, y: lyy - 13, w: tw + 12, h: 26 };
          guard++;
        }
        placed.push(box);
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(5,12,22,0.92)";
        ctx.strokeText(it.nm, lx, lyy);
        ctx.fillStyle = "#f8efdc";
        ctx.fillText(it.nm, lx, lyy);
      });
      ctx.textAlign = "center";
    }
    ctx.restore();

    var ly = my + mh - 24;
    ctx.textAlign = "left";
    ctx.font = "500 17px " + SANS;
    drawDot([mx + 34, ly], GOLD, 6, 8);
    ctx.fillStyle = "rgba(226,236,248,0.86)";
    ctx.fillText("我", mx + 48, ly + 1);
    drawDot([mx + 110, ly], CYAN, 6, 8);
    ctx.fillText("TA", mx + 124, ly + 1);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx + 198, ly, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx + 198, ly, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(226,236,248,0.86)";
    ctx.fillText("重合", mx + 214, ly + 1);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(150,175,205,0.7)";
    ctx.font = "500 15px " + SANS;
    ctx.fillText("36 STATIONS · 6 CONTINENTS", mx + mw - 28, ly + 1);
    ctx.textAlign = "center";

    ctx.fillStyle = GOLD;
    ctx.font = "700 74px " + SERIF;
    ctx.fillText(cmp.pct + "%", 540, 960);
    ctx.fillStyle = "rgba(190,208,230,0.78)";
    ctx.font = "500 17px " + SANS;
    drawSpaced(ctx, "足迹重合度 · FOOTPRINT OVERLAP", 540, 1012, 2);

    var lines = verdictLines(commonCnt);
    ctx.fillStyle = "#f5edde";
    ctx.font = "600 30px " + SERIF;
    var vy = lines.length === 1 ? 1068 : 1052;
    lines.forEach(function (ln, i) {
      ctx.fillText(ln, 540, vy + i * 38);
    });

    ctx.font = "500 22px " + SANS;
    ctx.fillStyle = "rgba(214,226,242,0.9)";
    var ctext;
    if (commonCnt > 0) {
      var shown = commonNm.slice(0, 12);
      ctext = "共同坐标：" + shown.join("、") + (commonNm.length > shown.length ? " 等 " + commonNm.length + " 个" : "");
    } else {
      ctext = "共同坐标：还没有 —— 去同一个地方吧";
    }
    var clines = wrapText(ctx, ctext, 840, 2);
    var listTop = lines.length === 1 ? 1124 : 1144;
    clines.forEach(function (ln, i) {
      ctx.fillText(ln, 540, listTop + i * 32);
    });

    ctx.strokeStyle = "rgba(227,181,106,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(130, 1214);
    ctx.lineTo(950, 1214);
    ctx.stroke();
    ctx.fillStyle = "#e9ddc6";
    ctx.font = "500 23px " + KAI;
    ctx.fillText("把走过的路叠在一起，才知道我们看过同一片风景。", 540, 1252);

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.moveTo(84, 1296);
    ctx.lineTo(996, 1296);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#efe3cd";
    ctx.font = "600 22px " + SERIF;
    ctx.fillText("世界足迹 · World Footprints", 84, 1336);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(190,208,230,0.82)";
    ctx.font = "500 17px " + SANS;
    ctx.fillText("PARALLEL No." + serial(info) + " · " + todayStr(), 996, 1336);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(150,175,205,0.66)";
    ctx.font = "400 15px " + SANS;
    ctx.fillText(PUBLIC_BASE.replace(/^https?:\/\//, "") + "passport.html", 84, 1372);
    ctx.textAlign = "right";
    ctx.fillText("36 STATIONS · 6 CONTINENTS · ONE WORLD GUESTBOOK", 996, 1372);
    ctx.textAlign = "center";
    return true;
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error("canvas toBlob 返回空"));
        }, "image/png");
        return;
      }
      try {
        var dataUrl = canvas.toDataURL("image/png");
        var bin = atob(dataUrl.split(",")[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], { type: "image/png" }));
      } catch (err) {
        reject(err);
      }
    });
  }

  function buildCertificate(input) {
    var info = infoFromInput(input);
    if (!info) return Promise.reject(new Error("缺少同行旅人信息"));
    var canvas = document.createElement("canvas");
    if (!drawCertificate(canvas, info)) return Promise.reject(new Error("同路人证书绘制失败"));
    return canvasToBlob(canvas);
  }

  /* ============================================================
     三、双色平行地图（Leaflet）
     ============================================================ */
  function markerIcon(kind, label) {
    var both = kind === "both";
    var html = '<span class="pplm-pin pplm-pin--' + kind + '">' +
      (both ? '<i class="pplm-dot"></i>' + (label ? '<span class="pplm-label">' + esc(label) + "</span>" : "") : '<i class="pplm-dot"></i>') +
      "</span>";
    return L.divIcon({
      className: "pplm-wrap",
      html: html,
      iconSize: both ? [24, 24] : [18, 18],
      iconAnchor: both ? [12, 12] : [9, 9]
    });
  }

  function destroyMap() {
    if (state.map) {
      try { state.map.remove(); } catch (e) {}
      state.map = null;
    }
  }

  function initMap(cmp) {
    clearTimeout(state.mapTimer);
    state.mapTimer = null;
    destroyMap();
    var el = byId("ppParMap");
    var fb = byId("ppParMapFallback");
    if (!el) return false;
    if (typeof window.L === "undefined") {
      el.hidden = true;
      if (fb) fb.hidden = false;
      return false;
    }
    if (fb) fb.hidden = true;
    el.hidden = false;
    var map = L.map(el, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      minZoom: 1,
      maxZoom: 5,
      worldCopyJump: true
    });
    state.map = map;
    L.tileLayer(TILE_BASE, { attribution: TILE_ATTR, maxZoom: 16, minZoom: 1 }).addTo(map);
    L.tileLayer(TILE_LABEL, { maxZoom: 16, minZoom: 1, opacity: 0.9 }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);

    var sets = setsOf(cmp);
    var pts = [];
    (window.LANDMARKS || []).forEach(function (lm) {
      if (!lm || typeof lm.lat !== "number" || typeof lm.lng !== "number") return;
      var isMe = !!sets.me[lm.id];
      var isThem = !!sets.them[lm.id];
      if (!isMe && !isThem) return;
      var kind = isMe && isThem ? "both" : (isMe ? "me" : "them");
      var tip = lm.name + " · " + (kind === "both" ? "重合坐标" : (kind === "me" ? "我的足迹" : "TA 的足迹"));
      L.marker([lm.lat, lm.lng], {
        icon: markerIcon(kind, kind === "both" ? lm.name : ""),
        title: tip,
        riseOnHover: true,
        keyboard: false
      }).addTo(map);
      pts.push([lm.lat, lm.lng]);
    });

    var fit = function () {
      if (!state.map) return;
      try {
        if (!pts.length) map.setView([20, 8], 2);
        else if (pts.length === 1) map.setView(pts[0], 4);
        else map.fitBounds(L.latLngBounds(pts), { padding: [46, 46], maxZoom: 4 });
      } catch (e) {
        try { map.setView([20, 8], 2); } catch (e2) {}
      }
    };
    fit();
    state.mapTimer = setTimeout(function () {
      if (!state.open || state.map !== map) return;
      try { map.invalidateSize(); fit(); } catch (e) {}
    }, 150);
    return true;
  }

  /* ============================================================
     四、平行地图弹层 + 证书弹层 + 复制链接
     ============================================================ */
  function ensureModal() {
    if (byId("ppParallelModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal pp-par-modal" id="ppParallelModal" aria-hidden="true">' +
        '<div class="modal-backdrop" data-pp-par-close></div>' +
        '<div class="pp-par-card" role="dialog" aria-modal="true" aria-labelledby="ppParTitle">' +
          '<button class="modal-close" type="button" data-pp-par-close aria-label="关闭双色平行地图">×</button>' +
          '<p class="sr-only" id="ppParLive" aria-live="polite"></p>' +
          '<div class="pp-par-stage">' +
            '<div class="pp-par-map-head">' +
              '<div>' +
                '<p class="pp-par-kicker">PARALLEL MAP · 同路人</p>' +
                '<h2 id="ppParTitle">双色平行地图</h2>' +
              '</div>' +
              '<div class="pp-par-legend" aria-label="地图图例">' +
                '<span class="pp-par-lg"><i class="pp-par-lg-dot pp-par-lg-dot--me"></i>我</span>' +
                '<span class="pp-par-lg"><i class="pp-par-lg-dot pp-par-lg-dot--them"></i>TA</span>' +
                '<span class="pp-par-lg"><i class="pp-par-lg-dot pp-par-lg-dot--both"></i>重合</span>' +
              '</div>' +
            '</div>' +
            '<div class="pp-par-map-wrap">' +
              '<div class="pp-par-map" id="ppParMap" role="img" aria-label="双色平行足迹地图"></div>' +
              '<p class="pp-par-map-fallback" id="ppParMapFallback" hidden>地图底图暂时不可用，你仍然可以查看重合坐标并生成证书。</p>' +
            '</div>' +
            '<p class="pp-par-map-note">金色是你的足迹，青色是 TA 的足迹，双色光圈是你们都到过的地方。</p>' +
          '</div>' +
          '<div class="pp-par-side">' +
            '<p class="pp-par-eyebrow">SAME SKY · SAME PLACES</p>' +
            '<div class="pp-par-names" id="ppParNames"></div>' +
            '<div class="pp-par-score"><strong id="ppParPct">0%</strong><span>足迹重合度</span></div>' +
            '<p class="pp-par-verdict" id="ppParVerdict"></p>' +
            '<p class="pp-par-counts" id="ppParCounts"></p>' +
            '<div class="pp-par-common">' +
              '<h3>你们都去过</h3>' +
              '<div class="pp-par-chips" id="ppParChips"></div>' +
            '</div>' +
            '<div class="pp-par-actions">' +
              '<button class="btn btn-primary" type="button" id="ppParCert">生成同路人证书</button>' +
              '<button class="btn btn-ghost" type="button" id="ppParCopy">复制平行地图分享链接</button>' +
              '<button class="btn btn-ghost" type="button" data-pp-par-close>先不看了</button>' +
            '</div>' +
            '<p class="pp-par-hint">证书为 1080×1440 PNG；分享链接打开后会直接展开这张双色地图。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t === modal || t.closest("[data-pp-par-close]")) {
        e.preventDefault();
        close();
        return;
      }
      if (t.closest("#ppParCert")) {
        e.preventDefault();
        generateCert();
        return;
      }
      if (t.closest("#ppParCopy")) {
        e.preventDefault();
        copyLink();
      }
    });
  }

  function ensureCertModal() {
    if (byId("ppCertModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal pp-cert-modal" id="ppCertModal" aria-hidden="true">' +
        '<div class="modal-backdrop" data-pp-cert-close></div>' +
        '<div class="pp-cert-card" role="dialog" aria-modal="true" aria-labelledby="ppCertTitle">' +
          '<button class="modal-close" type="button" data-pp-cert-close aria-label="关闭同路人证书">×</button>' +
          '<div class="pp-cert-stage"><img id="ppCertImg" alt="" /></div>' +
          '<div class="pp-cert-side">' +
            '<p class="modal-eyebrow">PARALLEL MAP · 同路人证书</p>' +
            '<h2 id="ppCertTitle">同路人证书</h2>' +
            '<p class="pp-cert-sub" id="ppCertSub"></p>' +
            '<ul class="pp-cert-facts" id="ppCertFacts"></ul>' +
            '<div class="pp-cert-actions">' +
              '<a class="btn btn-primary" id="ppCertDl" href="#" download>下载证书 PNG</a>' +
              '<button class="btn btn-ghost" type="button" id="ppCertShare" hidden>分享证书</button>' +
              '<button class="btn btn-ghost" type="button" data-pp-cert-close>先不保存</button>' +
            '</div>' +
            '<p class="pp-cert-hint">1080×1440 · PNG · 全部在本机生成，不读取新数据。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t === modal || t.closest("[data-pp-cert-close]")) {
        e.preventDefault();
        closeCert();
      }
    });
  }

  function fillModal(info) {
    var cmp = info.cmp;
    var names = byId("ppParNames");
    if (names) {
      names.innerHTML =
        '<span class="pp-par-who pp-par-who--me"><i>我</i><b>' + esc(info.meNick) + "</b></span>" +
        '<span class="pp-par-x" aria-hidden="true">×</span>' +
        '<span class="pp-par-who pp-par-who--them"><i>TA</i><b>' + esc(info.themNick) + "</b></span>";
    }
    var pct = byId("ppParPct");
    if (pct) pct.textContent = cmp.pct + "%";
    var verdictEl = byId("ppParVerdict");
    if (verdictEl) verdictEl.textContent = verdict(cmp.commonIds.length);
    var counts = byId("ppParCounts");
    if (counts) {
      counts.textContent = "共同坐标 " + cmp.commonIds.length + " 个 · 我的足迹 " + cmp.meCount + " 个地标 · TA 的足迹 " + cmp.themCount + " 个地标";
    }
    var chips = byId("ppParChips");
    if (chips) {
      var nm = commonNames(cmp);
      if (nm.length) {
        var shown = nm.slice(0, 8);
        chips.innerHTML = shown.map(function (name) {
          return '<span class="pp-par-chip">' + esc(name) + "</span>";
        }).join("") + (nm.length > shown.length ? '<span class="pp-par-chip pp-par-chip--more">+' + (nm.length - shown.length) + "</span>" : "");
      } else {
        chips.innerHTML = '<p class="pp-par-empty-common">还没有共同坐标 —— 下一次在同一个地方见。</p>';
      }
    }
    var copyBtn = byId("ppParCopy");
    if (copyBtn) {
      clearTimeout(state.copyTimer);
      copyBtn.textContent = "复制平行地图分享链接";
      copyBtn.classList.remove("is-done");
    }
    var certBtn = byId("ppParCert");
    if (certBtn) {
      certBtn.disabled = false;
      certBtn.textContent = "生成同路人证书";
    }
    var liveEl = byId("ppParLive");
    if (liveEl) liveEl.textContent = "";
  }

  function copyFallback(text, done, fail) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (ok) done();
    else fail();
  }

  function copyText(text, done, fail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { copyFallback(text, done, fail); });
    } else {
      copyFallback(text, done, fail);
    }
  }

  function copyLink() {
    if (!state.open || !state.info) return;
    var btn = byId("ppParCopy");
    var url = shareUrl(state.info.themNick);
    copyText(url, function () {
      if (!state.open || !btn) return;
      btn.textContent = "已复制 ✓";
      btn.classList.add("is-done");
      live("平行地图链接已复制，可以发给朋友了");
      clearTimeout(state.copyTimer);
      state.copyTimer = setTimeout(function () {
        if (!btn) return;
        btn.textContent = "复制平行地图分享链接";
        btn.classList.remove("is-done");
      }, 2200);
    }, function () {
      toast("复制没成功，请手动复制地址栏链接");
    });
  }

  function openCertModal(blob, fname) {
    ensureCertModal();
    var modal = byId("ppCertModal");
    if (!modal || !state.info) return false;
    if (state.lastCertUrl) {
      try { URL.revokeObjectURL(state.lastCertUrl); } catch (e) {}
      state.lastCertUrl = "";
    }
    var info = state.info;
    var cmp = info.cmp;
    state.lastCertUrl = URL.createObjectURL(blob);
    state.lastCertFile = new File([blob], fname, { type: "image/png" });
    var img = byId("ppCertImg");
    if (img) {
      img.src = state.lastCertUrl;
      img.alt = "同路人证书 · " + info.meNick + " × " + info.themNick + "（1080×1440）";
    }
    var dl = byId("ppCertDl");
    if (dl) {
      dl.href = state.lastCertUrl;
      dl.setAttribute("download", fname);
    }
    var sub = byId("ppCertSub");
    if (sub) sub.textContent = info.meNick + " × " + info.themNick + " · 足迹重合度 " + cmp.pct + "%";
    var facts = byId("ppCertFacts");
    if (facts) {
      var nm = commonNames(cmp);
      var rows = [
        ["重合度", cmp.pct + "% · " + cmp.commonIds.length + " 个共同坐标"],
        ["我的足迹", cmp.meCount + " 个地标"],
        ["TA 的足迹", cmp.themCount + " 个地标"]
      ];
      facts.innerHTML = rows.map(function (r) {
        return "<li><span>" + esc(r[0]) + "</span><b>" + esc(r[1]) + "</b></li>";
      }).join("");
      if (nm.length) facts.setAttribute("data-common", nm.slice(0, 6).join("、") + (nm.length > 6 ? " 等 " + nm.length + " 个" : ""));
      else facts.setAttribute("data-common", "还没有共同坐标");
    }
    var shareBtn = byId("ppCertShare");
    if (shareBtn) {
      shareBtn.hidden = true;
      shareBtn.onclick = null;
      if (navigator.canShare && navigator.share && state.lastCertFile) {
        var can = false;
        try { can = navigator.canShare({ files: [state.lastCertFile] }); } catch (e) { can = false; }
        if (can) {
          shareBtn.hidden = false;
          shareBtn.onclick = function () {
            navigator.share({
              files: [state.lastCertFile],
              title: "同路人证书 · " + info.meNick + " × " + info.themNick,
              text: info.meNick + " 与 " + info.themNick + " 的双色平行地图"
            }).catch(function () {});
          };
        }
      }
    }
    state.certOpener = byId("ppParCert") || document.activeElement;
    var wasCertOpen = state.certOpen;
    state.certOpen = true;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasCertOpen) lockBody();
    var card = modal.querySelector(".pp-cert-card");
    if (card && window.WFUI && typeof window.WFUI.trapFocus === "function") window.WFUI.trapFocus(card);
    var closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) {
      try { closeBtn.focus(); } catch (e) {}
    }
    return true;
  }

  function closeCert(silent) {
    if (!state.certOpen) return false;
    var modal = byId("ppCertModal");
    state.certOpen = false;
    if (modal) {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }
    unlockBody();
    if (state.lastCertUrl) {
      try { URL.revokeObjectURL(state.lastCertUrl); } catch (e) {}
      state.lastCertUrl = "";
    }
    state.lastCertFile = null;
    var op = state.certOpener;
    state.certOpener = null;
    if (!silent && op && op.focus) {
      try { op.focus(); } catch (e) {}
    }
    return true;
  }

  function generateCert() {
    if (state.busy || !state.info) return Promise.resolve(null);
    state.busy = true;
    var info = state.info;
    var btn = byId("ppParCert");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "正在生成证书…";
    }
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return fontsReady
      .then(function () { return buildCertificate(info); })
      .then(function (blob) {
        if (!state.open || state.info !== info) return null;
        openCertModal(blob, fileName(info));
        live("同路人证书已生成，可以保存了");
        return blob;
      })
      .catch(function (err) {
        toast("同路人证书生成失败了，请再试一次");
        if (window.console) console.warn("[WFParallel]", err);
        return null;
      })
      .then(function (blob) {
        state.busy = false;
        if (btn) {
          btn.disabled = false;
          btn.textContent = "生成同路人证书";
        }
        return blob;
      });
  }

  function open(input) {
    var info = infoFromInput(input);
    if (!info) {
      toast("缺少同行旅人的信息");
      return false;
    }
    if (info.meNick.toLowerCase() === info.themNick.toLowerCase()) {
      toast("平行地图要留给另一个人 —— 选一位旅人再看吧");
      return false;
    }
    if (state.open) return false;
    ensureModal();
    var modal = byId("ppParallelModal");
    if (!modal) return false;
    state.info = info;
    state.opener = input.opener || document.activeElement;
    fillModal(info);
    state.open = true;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    lockBody();
    var card = modal.querySelector(".pp-par-card");
    if (card && window.WFUI && typeof window.WFUI.trapFocus === "function") window.WFUI.trapFocus(card);
    var closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) {
      try { closeBtn.focus(); } catch (e) {}
    }
    clearTimeout(state.mapTimer);
    var curInfo = info;
    state.mapTimer = setTimeout(function () {
      if (state.open && state.info === curInfo) initMap(curInfo.cmp);
    }, 70);
    return true;
  }

  function close() {
    if (!state.open) return false;
    if (state.certOpen) closeCert(true);
    clearTimeout(state.mapTimer);
    state.mapTimer = null;
    clearTimeout(state.copyTimer);
    state.copyTimer = null;
    destroyMap();
    var modal = byId("ppParallelModal");
    state.open = false;
    if (modal) {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }
    var op = state.opener;
    state.opener = null;
    state.info = null;
    unlockBody();
    if (op && op.focus) {
      try { op.focus(); } catch (e) {}
    }
    return true;
  }

  function init() {
    if (state.bound) return;
    state.bound = true;
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (state.certOpen) {
        e.preventDefault();
        closeCert();
        return;
      }
      if (state.open) {
        e.preventDefault();
        close();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  return {
    W: W,
    H: H,
    PUBLIC_BASE: PUBLIC_BASE,
    state: state,
    init: init,
    open: open,
    close: close,
    closeCert: closeCert,
    compute: compute,
    verdict: verdict,
    verdictLines: verdictLines,
    fileName: fileName,
    shareUrl: shareUrl,
    serial: serial,
    drawCertificate: drawCertificate,
    buildCertificate: buildCertificate
  };
})();