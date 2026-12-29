/* ============================================================
   D4 · 旅人称号 + 集章海报（js/poster.js · window.WFPoster）
   ------------------------------------------------------------
   · titleFor(pp) / titleForCount(n)  纯派生称号（v3.15 起按 36 枚体系标定：
     0 初来乍到 / 1–4 刚刚启程 / 5–11 跨洲旅人 / 12–20 远行者 / 21–29 环球候补 / 30–36 环球集章家）
   · download({ nick, pp })  Canvas 750×1334 纯绘制 → PNG → 弹层预览 + 下载 / 分享
   全部图形 Canvas 直接画，不加载外域图片（不污染 canvas，离线也能生成）。
   ============================================================ */
window.WFPoster = (function () {
  "use strict";

  var W = 750;
  var H = 1334;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var SANS = '"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';

  /* ---------- 称号规则（PRD v2 §6 D4；v3.15 随 36 枚印章扩容重新标定档位） ---------- */
  function titleForCount(n) {
    n = Math.max(0, parseInt(n, 10) || 0);
    /* 0 初来乍到 / 1–4 刚刚启程 / 5–11 跨洲旅人 / 12–20 远行者 / 21–29 环球候补 / 30–36 环球集章家 */
    if (n <= 0) return "初来乍到";
    if (n <= 4) return "刚刚启程";
    if (n <= 11) return "跨洲旅人";
    if (n <= 20) return "远行者";
    if (n <= 29) return "环球候补";
    return "环球集章家";
  }

  function titleFor(pp) {
    if (!pp) return "";
    return titleForCount(pp.count);
  }

  var TIER_STARTS = [0, 1, 5, 12, 21, 30];
  var TIER_TITLES = ["初来乍到", "刚刚启程", "跨洲旅人", "远行者", "环球候补", "环球集章家"];
  var CONT_ORDER = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];

  function contGot(pp) {
    var conts = (pp && pp.continents) || {};
    return CONT_ORDER.filter(function (c) { return conts[c] && conts[c].got > 0; }).length;
  }

  function totalOf(pp) {
    if (pp && pp.total != null) return pp.total;
    var ordered = (pp && pp.ordered) || [];
    return ordered.length || (window.LANDMARKS && LANDMARKS.length) || 36;
  }

  function achievements(pp) {
    pp = pp || {};
    var count = pp.count != null ? pp.count : 0;
    var ordered = pp.ordered || [];
    var cGot = contGot(pp);
    var total = totalOf(pp);
    var repeat = ordered.some(function (it) { return it.on && it.rec && it.rec.count >= 2; });
    return [
      { id: "first", name: "启程之印", desc: "盖下第一枚汉字印章", got: count >= 1 },
      { id: "repeat", name: "故地重游", desc: "同一处地标打卡 2 次以上", got: repeat },
      { id: "three-continents", name: "跨洲旅人", desc: "集齐 3 个大洲的印章", got: cGot >= 3 },
      { id: "six-continents", name: "六洲同辉", desc: "六大洲全部点亮", got: cGot >= 6 },
      { id: "half", name: "半程远征", desc: "集满 18 枚印章", got: count >= 18 },
      { id: "full", name: "环球集章家", desc: "36 枚全部集齐", got: count >= total },
      { id: "free", name: "自由留影", desc: "留下第一张自由地点留影", got: (pp.customCount || 0) > 0 }
    ];
  }

  function shareText(nick, pp) {
    pp = pp || (window.WFStamp ? window.WFStamp.collect([], nick) : null) || {};
    var name = String(nick || "旅人").trim() || "旅人";
    var count = pp.count != null ? pp.count : 0;
    var total = totalOf(pp);
    var title = titleFor(pp);
    var cGot = contGot(pp);
    return "我是「" + name + "」，在世界足迹集了 " + count + "/" + total + " 枚世界印章，当前称号「" + title + "」，点亮 " + cGot + "/6 大洲。来世界足迹，把你的脚印也盖成一枚章。";
  }

  function nextTier(count) {
    var idx = 0;
    for (var i = 0; i < TIER_STARTS.length; i++) if (count >= TIER_STARTS[i]) idx = i;
    if (idx >= TIER_TITLES.length - 1) return null;
    return { title: TIER_TITLES[idx + 1], need: TIER_STARTS[idx + 1] - count };
  }

  function pad2(n) { return String(n).padStart(2, "0"); }

  /* 文件名净化：去掉系统保留字符与控制符，避免下载/分享失败（老秦 P1-11） */
  function safeFileName(nick) {
    var s = String(nick == null ? "" : nick).replace(/[\\/:*?"<>|\r\n\t]+/g, "_").replace(/\s+/g, " ").trim();
    s = Array.from(s).slice(0, 24).join("");
    return s || "旅人";
  }

  /* 文本超宽时自动缩小字号，最多缩到 minSize（老秦 P2-27） */
  function fitText(ctx, text, maxWidth, baseSize, minSize) {
    var size = baseSize;
    var min = minSize || Math.max(14, Math.round(baseSize * 0.55));
    ctx.font = ctx.font.replace(/\d+px/, size + "px");
    while (size > min && ctx.measureText(text).width > maxWidth) {
      size -= 2;
      ctx.font = ctx.font.replace(/\d+px/, size + "px");
    }
    return size;
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
  }

  /* 圆角矩形路径（不依赖 ctx.roundRect，旧浏览器也能跑） */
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

  function drawSeal(ctx, cx, cy, r, ch, on, idx) {
    ctx.save();
    ctx.translate(cx, cy);
    /* 轻微随机倾斜，像手盖的章 */
    var tilt = ((idx * 37) % 11 - 5) * 0.012;
    ctx.rotate(tilt);

    if (on) {
      /* 朱砂圆环 */
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#b5342a";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(181,52,42,0.55)";
      ctx.stroke();
      /* 汉字 */
      ctx.fillStyle = "#b5342a";
      ctx.font = "700 " + Math.round(r * 0.92) + "px " + SERIF;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ch, 0, 2);
    } else {
      /* 虚线空环 */
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(160,144,116,0.75)";
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(160,144,116,0.32)";
      ctx.font = "600 " + Math.round(r * 0.8) + "px " + SERIF;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ch, 0, 2);
    }
    ctx.restore();
  }

  function drawPoster(canvas, nick, pp) {
    var ctx = canvas.getContext("2d");
    /* 高清屏按设备像素比出图（最高 2x，1x 设备仍是 750×1334 逻辑像素） */
    var dpr = Math.max(1, Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1));
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    /* 纸底 */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#f8f3e7");
    bg.addColorStop(1, "#f1e9d8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* 外框 + 内框 */
    ctx.strokeStyle = "rgba(160,132,84,0.7)";
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, W - 76, H - 76);
    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(50, 50, W - 100, H - 100);

    ctx.textAlign = "center";

    /* 顶部品牌行 */
    ctx.fillStyle = "#a08454";
    ctx.font = "600 22px " + SANS;
    ctx.fillText("世 界 留 言 簿  ·  W O R L D  G U E S T B O O K", W / 2, 118);

    /* 主标题 */
    ctx.fillStyle = "#2a241c";
    ctx.font = "700 66px " + SERIF;
    ctx.fillText("世 界 护 照", W / 2, 206);
    ctx.fillStyle = "#a08454";
    ctx.font = "500 20px " + SANS;
    ctx.fillText("W O R L D   P A S S P O R T", W / 2, 244);

    /* 分隔线 */
    ctx.strokeStyle = "rgba(160,132,84,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(170, 270);
    ctx.lineTo(W - 170, 270);
    ctx.stroke();

    /* 昵称 */
    var name = String(nick || "旅人").trim() || "旅人";
    ctx.fillStyle = "#2a241c";
    ctx.font = "700 46px " + SERIF;
    fitText(ctx, name, W - 160, 46, 24);
    ctx.fillText(name, W / 2, 342);

    /* 称号徽章 */
    var title = titleFor(pp);
    ctx.font = "600 24px " + SANS;
    var tw = ctx.measureText(title).width;
    var pillW = tw + 56;
    var pillH = 46;
    var pillX = W / 2 - pillW / 2;
    var pillY = 372;
    rr(ctx, pillX, pillY, pillW, pillH, 23);
    ctx.fillStyle = "#b5342a";
    ctx.fill();
    ctx.fillStyle = "#fbf4e4";
    ctx.textBaseline = "middle";
    ctx.fillText(title, W / 2, pillY + pillH / 2 + 1);
    ctx.textBaseline = "alphabetic";

    /* v3.15：36 枚章 6×6（24 枚时代为 6×4，12 枚时代为 4×3）。
       列宽 = 6 × 106，圆心半径 r = 32；6 行行高 100：cy = 452 / 552 / 652 / 752 / 852 / 952，
       最末行编号落在 cy + r + 42 = 1026，与下方进度区（py = 1070）留出 ~44px，不溢出不重叠。 */
    var ordered = (pp && pp.ordered) || [];
    var cols = ordered.length > 12 ? 6 : 4;
    var cellW = cols === 6 ? 106 : 148;
    var gridW = cols * cellW;
    var startX = (W - gridW) / 2;
    var topY = cols === 6 ? 452 : 478;
    var rowH = cols === 6 ? 100 : 176;
    var r = cols === 6 ? 32 : 50;
    var nameSize = cols === 6 ? 14 : 20;
    var nameGap = cols === 6 ? 26 : 34;
    var noGap = cols === 6 ? 42 : 54;

    ordered.forEach(function (it, i) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var cx = startX + cellW * col + cellW / 2;
      var cy = topY + row * rowH;
      var ch = Array.from(String((it.lm && (it.lm.stamp || it.lm.name)) || "章"))[0] || "章";

      drawSeal(ctx, cx, cy, r, ch, !!it.on, i);

      ctx.textAlign = "center";
      ctx.fillStyle = it.on ? "#3a3127" : "rgba(90,78,60,0.55)";
      ctx.font = "500 " + nameSize + "px " + SANS;
      var lmName = (it.lm && it.lm.name) || "";
      if (lmName) {
        fitText(ctx, lmName, cellW - (cols === 6 ? 8 : 12), nameSize, cols === 6 ? 10 : 12);
        ctx.fillText(lmName, cx, cy + r + nameGap);
      }

      ctx.fillStyle = "rgba(160,132,84,0.75)";
      ctx.font = "500 " + (cols === 6 ? 11 : 14) + "px " + SANS;
      ctx.fillText("No." + pad2(i + 1), cx, cy + r + noGap);
    });

    /* 进度区 */
    var py = 1070;
    var count = pp && pp.count != null ? pp.count : 0;
    var total = pp && pp.total != null ? pp.total : ordered.length || (window.LANDMARKS && LANDMARKS.length) || 36;

    ctx.textAlign = "left";
    ctx.fillStyle = "#a08454";
    ctx.font = "600 22px " + SANS;
    ctx.fillText("已 集 印 章", 112, py);

    ctx.textAlign = "right";
    ctx.fillStyle = "#2a241c";
    ctx.font = "700 64px " + SERIF;
    ctx.fillText(count + " / " + total, W - 112, py + 10);

    /* 进度条 */
    var barX = 112;
    var barY = py + 40;
    var barW = W - 224;
    var barH = 12;
    rr(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = "rgba(160,132,84,0.22)";
    ctx.fill();
    if (count > 0) {
      rr(ctx, barX, barY, Math.max(barH, barW * Math.min(1, count / total)), barH, 6);
      var g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      g.addColorStop(0, "#d9ab5d");
      g.addColorStop(1, "#b5342a");
      ctx.fillStyle = g;
      ctx.fill();
    }

    /* 大洲 */
    var contOrder = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
    var got = [];
    contOrder.forEach(function (c) {
      var box = pp && pp.continents && pp.continents[c];
      if (box && box.got > 0) got.push(c);
    });
    ctx.textAlign = "center";
    ctx.fillStyle = "#3a3127";
    var contLine = "已点亮 " + got.length + " / 6 大洲" + (got.length ? " · " + got.join(" · ") : " · 还没有大洲亮起");
    /* v2.6 修（QA P2-1）：6 洲全亮时整行 24px 约 699px，会穿出内框（可用宽 W-224=526）；
       用 fitText 按 24→16 档自动降字号（6 洲实测落 18px），2/6 与 36/36 两版都不穿框 */
    ctx.font = "600 24px " + SANS;
    fitText(ctx, contLine, W - 224, 24, 16);
    ctx.fillText(contLine, W / 2, barY + 62);

    /* 底部：站点 + 日期 */
    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(170, 1212);
    ctx.lineTo(W - 170, 1212);
    ctx.stroke();

    ctx.fillStyle = "#2a241c";
    ctx.font = "700 24px " + SERIF;
    ctx.fillText("世界足迹 World Footprints", W / 2, 1250);
    ctx.fillStyle = "#a08454";
    ctx.font = "500 18px " + SANS;
    /* v2.6 视觉走查：原 y=1294 落在内框线 (y=1284) 之下，整行上移到 1276，字脚 1281 仍留 3px 余量 */
    ctx.fillText("一本会生长的世界留言簿 · " + todayStr(), W / 2, 1276);
  }

  function drawAchievement(canvas, nick, pp) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.max(1, Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1));
    var W = 1080;
    var H = 1440;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    var name = String(nick || "旅人").trim() || "旅人";
    pp = pp || {};
    var count = pp.count != null ? pp.count : 0;
    var total = totalOf(pp);
    var cGot = contGot(pp);
    var list = achievements(pp);
    var title = titleFor(pp);

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#f8f3e7");
    bg.addColorStop(1, "#f1e9d8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(160,132,84,0.7)";
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, W - 76, H - 76);
    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(50, 50, W - 100, H - 100);

    ctx.textAlign = "center";

    ctx.fillStyle = "#a08454";
    ctx.font = "600 24px " + SANS;
    ctx.fillText("世 界 足 迹  ·  世 界 留 言 簿", W / 2, 120);

    ctx.fillStyle = "#2a241c";
    ctx.font = "700 66px " + SERIF;
    ctx.fillText("集 章 成 就", W / 2, 210);
    ctx.fillStyle = "#a08454";
    ctx.font = "500 20px " + SANS;
    ctx.fillText("WORLD FOOTPRINTS · ACHIEVEMENTS", W / 2, 250);

    ctx.strokeStyle = "rgba(160,132,84,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(170, 282);
    ctx.lineTo(W - 170, 282);
    ctx.stroke();

    ctx.fillStyle = "#2a241c";
    ctx.font = "700 48px " + SERIF;
    fitText(ctx, name, W - 160, 48, 24);
    ctx.fillText(name, W / 2, 360);

    var tw = ctx.measureText(title).width;
    var pillW = tw + 56;
    var pillH = 46;
    var pillX = W / 2 - pillW / 2;
    var pillY = 396;
    rr(ctx, pillX, pillY, pillW, pillH, 23);
    ctx.fillStyle = "#b5342a";
    ctx.fill();
    ctx.fillStyle = "#fbf4e4";
    ctx.textBaseline = "middle";
    ctx.font = "600 24px " + SANS;
    ctx.fillText(title, W / 2, pillY + pillH / 2 + 1);
    ctx.textBaseline = "alphabetic";

    ctx.textAlign = "left";
    ctx.fillStyle = "#a08454";
    ctx.font = "600 24px " + SANS;
    ctx.fillText("已 集 印 章", 112, 500);
    ctx.textAlign = "right";
    ctx.fillStyle = "#2a241c";
    ctx.font = "700 60px " + SERIF;
    ctx.fillText(count + " / " + total, W - 112, 510);

    var barX = 112, barY = 540, barW = W - 224, barH = 12;
    rr(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = "rgba(160,132,84,0.22)";
    ctx.fill();
    if (count > 0) {
      rr(ctx, barX, barY, Math.max(barH, barW * Math.min(1, count / total)), barH, 6);
      var g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      g.addColorStop(0, "#d9ab5d");
      g.addColorStop(1, "#b5342a");
      ctx.fillStyle = g;
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#3a3127";
    var contLine = "已点亮 " + cGot + " / 6 大洲" + (cGot ? " · " + CONT_ORDER.filter(function (c) { return (pp.continents && pp.continents[c].got > 0); }).join(" · ") : " · 还没有大洲亮起");
    ctx.font = "600 26px " + SANS;
    fitText(ctx, contLine, W - 224, 26, 16);
    ctx.fillText(contLine, W / 2, 612);

    var cols = 4;
    var d = 150;
    var gapX = (barW - cols * d) / (cols - 1);
    var startX = 112;
    var row1 = 760;
    var row2 = 960;
    list.forEach(function (a, i) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var cx = startX + col * (d + gapX) + d / 2;
      var cy = row === 0 ? row1 : row2;
      var glyph = Array.from(a.name)[0] || "章";
      if (a.got) {
        ctx.beginPath();
        ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#b5342a";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, d / 2 - 9, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(181,52,42,0.5)";
        ctx.stroke();
        ctx.fillStyle = "#b5342a";
        ctx.font = "700 " + Math.round(d * 0.36) + "px " + SERIF;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyph, cx, cy + 2);
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "rgba(160,144,116,0.75)";
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(160,144,116,0.32)";
        ctx.font = "600 " + Math.round(d * 0.32) + "px " + SERIF;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyph, cx, cy + 2);
      }
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = a.got ? "#2a241c" : "rgba(90,78,60,0.55)";
      ctx.font = "700 26px " + SERIF;
      ctx.textAlign = "center";
      ctx.fillText(a.name, cx, cy + d / 2 + 34);
      ctx.fillStyle = a.got ? "#6f5c43" : "rgba(90,78,60,0.45)";
      ctx.font = "500 18px " + SANS;
      fitText(ctx, a.desc, d + 40, 18, 14);
      ctx.fillText(a.desc, cx, cy + d / 2 + 62);
    });

    var nt = nextTier(count);
    var hint;
    if (!nt) hint = "36 枚已集齐 · 环球集章家";
    else hint = "再集 " + nt.need + " 枚晋升「" + nt.title + "」";
    ctx.fillStyle = "#a08454";
    ctx.font = "600 26px " + SANS;
    ctx.textAlign = "center";
    fitText(ctx, hint, W - 224, 26, 16);
    ctx.fillText(hint, W / 2, 1130);

    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(170, 1210);
    ctx.lineTo(W - 170, 1210);
    ctx.stroke();

    ctx.fillStyle = "#2a241c";
    ctx.font = "700 24px " + SERIF;
    ctx.fillText("世界足迹 World Footprints", W / 2, 1250);
    ctx.fillStyle = "#a08454";
    ctx.font = "500 18px " + SANS;
    ctx.fillText("一本会生长的世界留言簿 · " + todayStr(), W / 2, 1286);
  }

  /* ---------- 弹层 ---------- */
  var modal = null;

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "poster-modal";
    modal.id = "posterModal";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="poster-dialog" role="dialog" aria-modal="true" aria-labelledby="posterTitle">' +
        '<div class="poster-head">' +
          '<b id="posterTitle">我的集章海报</b>' +
          '<button type="button" class="poster-close" data-poster-close aria-label="关闭">×</button>' +
        "</div>" +
        '<div class="poster-body">' +
          '<div class="poster-preview"><img id="posterImg" alt="世界护照集章海报预览" /></div>' +
        "</div>" +
        '<p class="poster-tip" id="posterTip">移动端也可以长按图片保存到相册</p>' +
        '<div class="poster-actions">' +
          '<a class="btn btn-primary poster-dl" id="posterDl" download>保存海报 PNG</a>' +
          '<button type="button" class="btn btn-ghost" id="posterShare" hidden>分享</button>' +
          '<button type="button" class="btn btn-ghost" id="posterNewTab">新窗口打开</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);

    posterCtrl = window.WFUI && window.WFUI.bindModal ? window.WFUI.bindModal(modal, {
      aria: false,
      mode: "hidden",
      panel: ".poster-dialog",
      closeSelector: "[data-poster-close]",
      focusFirst: modal.querySelector(".poster-close"),
      onClose: function () { openerEl = null; }
    }) : null;
    return modal;
  }

  var lastUrl = "";
  var lastFile = null;
  var openerEl = null;
  var posterCtrl = null;

  function close() {
    if (posterCtrl) { posterCtrl.close(); return; }
    if (!modal) return;
    modal.hidden = true;
    if (openerEl && window.WFUI && window.WFUI.restoreFocus) { try { window.WFUI.restoreFocus(openerEl); } catch (e) {} }
    openerEl = null;
  }

  function openModal(canvas, blob, nick) {
    var m = ensureModal();
    if (m.hidden && window.WFUI && window.WFUI.rememberFocus) { try { openerEl = window.WFUI.rememberFocus(); } catch (e) { openerEl = null; } }
    if (lastUrl) { try { URL.revokeObjectURL(lastUrl); } catch (e) {} }
    lastUrl = URL.createObjectURL(blob);
    var safeNick = safeFileName(nick);
    lastFile = new File([blob], "世界护照-" + safeNick + ".png", { type: "image/png" });

    var img = m.querySelector("#posterImg");
    img.src = lastUrl;
    img.alt = "世界护照集章海报 · " + nick;

    var dl = m.querySelector("#posterDl");
    dl.href = lastUrl;
    dl.download = "世界护照-" + safeNick + ".png";

    var openBtn = m.querySelector("#posterNewTab");
    openBtn.onclick = function () {
      window.open(lastUrl, "_blank", "noopener");
    };

    var shareBtn = m.querySelector("#posterShare");
    if (navigator.canShare && navigator.share && lastFile) {
      var can = false;
      try { can = navigator.canShare({ files: [lastFile] }); } catch (e) { can = false; }
      shareBtn.hidden = !can;
      shareBtn.onclick = function () {
        navigator.share({ files: [lastFile], title: "世界护照 · " + nick, text: "我的世界留言簿集章海报" }).catch(function () {});
      };
    } else {
      shareBtn.hidden = true;
    }

    if (posterCtrl) { posterCtrl.open(openerEl); return; }
    m.hidden = false;
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else { document.body.classList.add("is-locked"); }
    var dlg = m.querySelector(".poster-dialog");
    if (window.WFUI && window.WFUI.trapFocus && dlg) { try { window.WFUI.trapFocus(dlg); } catch (e) {} }
    var closeBtn = m.querySelector(".poster-close");
    if (closeBtn) closeBtn.focus();
  }

  /* ---------- 生成并弹出 ---------- */
  function generate(nick, pp) {
    var name = String(nick || "旅人").trim() || "旅人";
    var canvas = document.createElement("canvas");
    drawPoster(canvas, name, pp);
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve({ canvas: canvas, blob: blob });
          else reject(new Error("toBlob 失败"));
        }, "image/png");
      } else {
        reject(new Error("浏览器不支持 canvas.toBlob"));
      }
    });
  }

  function download(opts) {
    opts = opts || {};
    var nick = String(opts.nick || "").trim() || "旅人";
    var pp = opts.pp;
    if (!pp && window.WFStamp) pp = window.WFStamp.collect([], nick);

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return fontsReady
      .then(function () { return generate(nick, pp); })
      .then(function (res) {
        openModal(res.canvas, res.blob, nick);
        return res;
      })
      .catch(function (err) {
        if (window.WFUI && window.WFUI.toast) window.WFUI.toast("海报生成失败了，请再试一次");
        if (window.console) console.warn("[WFPoster]", err);
      });
  }

  /* ---------- 成就分享卡弹层 ---------- */
  var achModal = null;
  var achCtrl = null;
  var achLastUrl = "";
  var achLastFile = null;
  var achOpener = null;
  var achShareText = "";

  function ensureAchModal() {
    if (achModal) return achModal;
    achModal = document.createElement("div");
    achModal.className = "poster-modal";
    achModal.id = "achModal";
    achModal.hidden = true;
    achModal.setAttribute("role", "dialog");
    achModal.setAttribute("aria-modal", "true");
    achModal.setAttribute("aria-labelledby", "achTitle");
    achModal.innerHTML =
      '<div class="poster-dialog ach-dialog">' +
        '<div class="poster-head">' +
          '<b id="achTitle">我的集章成就</b>' +
          '<button type="button" class="poster-close" data-ach-close aria-label="关闭">×</button>' +
        "</div>" +
        '<div class="poster-body">' +
          '<div class="poster-preview"><img id="achImg" alt="集章成就分享卡预览" /></div>' +
        "</div>" +
        '<p class="poster-tip" id="achLive" role="status" aria-live="polite"></p>' +
        '<div class="poster-actions">' +
          '<a class="btn btn-primary poster-dl" id="achDl" download>保存成就卡 PNG</a>' +
          '<button type="button" class="btn btn-ghost" id="achCopy">复制分享文案</button>' +
          '<button type="button" class="btn btn-ghost" id="achShare" hidden>分享</button>' +
          '<button type="button" class="btn btn-ghost" id="achNewTab">新窗口打开</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(achModal);
    achCtrl = window.WFUI && window.WFUI.bindModal ? window.WFUI.bindModal(achModal, {
      aria: true,
      mode: "hidden",
      panel: ".ach-dialog",
      labelledBy: "achTitle",
      closeSelector: "[data-ach-close]",
      focusFirst: achModal.querySelector("[data-ach-close]"),
      onClose: function () {
        if (achLastUrl) { try { URL.revokeObjectURL(achLastUrl); } catch (e) {} }
        achLastUrl = "";
        achLastFile = null;
        achOpener = null;
      }
    }) : null;
    return achModal;
  }

  function closeAch() {
    if (achCtrl) { achCtrl.close(); return; }
    if (!achModal) return;
    achModal.hidden = true;
    if (achLastUrl) { try { URL.revokeObjectURL(achLastUrl); } catch (e) {} }
    achLastUrl = "";
    achLastFile = null;
    if (achOpener && window.WFUI && window.WFUI.restoreFocus) { try { window.WFUI.restoreFocus(achOpener); } catch (e) {} }
    achOpener = null;
  }

  function openAch(canvas, blob, nick) {
    var m = ensureAchModal();
    if (m.hidden && window.WFUI && window.WFUI.rememberFocus) { try { achOpener = window.WFUI.rememberFocus(); } catch (e) { achOpener = null; } }
    if (achLastUrl) { try { URL.revokeObjectURL(achLastUrl); } catch (e) {} }
    achLastUrl = URL.createObjectURL(blob);
    var safeNick = safeFileName(nick);
    achLastFile = new File([blob], "成就分享-" + safeNick + ".png", { type: "image/png" });

    var img = m.querySelector("#achImg");
    img.src = achLastUrl;
    img.alt = "集章成就分享卡 · " + nick;

    var dl = m.querySelector("#achDl");
    dl.href = achLastUrl;
    dl.download = "成就分享-" + safeNick + ".png";

    var live = m.querySelector("#achLive");
    if (live) live.textContent = "";

    var copyBtn = m.querySelector("#achCopy");
    copyBtn.onclick = function () {
      var done = function () {
        if (live) live.textContent = "分享文案已复制";
        if (window.WFUI && window.WFUI.toast) window.WFUI.toast("分享文案已复制");
      };
      var fail = function () {
        if (live) live.textContent = "复制失败，请长按文案手动复制";
        if (window.WFUI && window.WFUI.toast) window.WFUI.toast("复制失败，请长按文案手动复制");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(achShareText).then(done).catch(fail);
      } else {
        try {
          var ta = document.createElement("textarea");
          ta.value = achShareText;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          if (ok) done(); else fail();
        } catch (e) { fail(); }
      }
    };

    var shareBtn = m.querySelector("#achShare");
    if (navigator.canShare && navigator.share && achLastFile) {
      var can = false;
      try { can = navigator.canShare({ files: [achLastFile] }); } catch (e) { can = false; }
      shareBtn.hidden = !can;
      shareBtn.onclick = function () {
        navigator.share({ files: [achLastFile], title: "集章成就 · " + nick, text: achShareText }).catch(function () {});
      };
    } else {
      shareBtn.hidden = true;
    }

    var newTab = m.querySelector("#achNewTab");
    newTab.onclick = function () { window.open(achLastUrl, "_blank", "noopener"); };

    if (achCtrl) { achCtrl.open(achOpener); return; }
    m.hidden = false;
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else { document.body.classList.add("is-locked"); }
    var dlg = m.querySelector(".ach-dialog");
    if (window.WFUI && window.WFUI.trapFocus && dlg) { try { window.WFUI.trapFocus(dlg); } catch (e) {} }
    var closeBtn = m.querySelector("[data-ach-close]");
    if (closeBtn) closeBtn.focus();
  }

  function generateAchievement(nick, pp) {
    var canvas = document.createElement("canvas");
    drawAchievement(canvas, nick, pp);
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve({ canvas: canvas, blob: blob });
          else reject(new Error("toBlob 失败"));
        }, "image/png");
      } else {
        reject(new Error("浏览器不支持 canvas.toBlob"));
      }
    });
  }

  function shareAchievement(opts) {
    opts = opts || {};
    var nick = String(opts.nick || "").trim() || "旅人";
    var pp = opts.pp;
    if (!pp && window.WFStamp) pp = window.WFStamp.collect([], nick);
    pp = pp || {};
    achShareText = shareText(nick, pp);
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return fontsReady
      .then(function () { return generateAchievement(nick, pp); })
      .then(function (res) {
        openAch(res.canvas, res.blob, nick);
        return res;
      })
      .catch(function (err) {
        if (window.WFUI && window.WFUI.toast) window.WFUI.toast("成就卡生成失败了，请再试一次");
        if (window.console) console.warn("[WFPoster]", err);
      });
  }

  /* ---------- v3.23 我的足迹年鉴海报（1080×1440，独立闭包变量，不与 ach/poster 互扰） ---------- */
  var ybModal = null;
  var ybCtrl = null;
  var ybLastUrl = "";
  var ybLastFile = null;
  var ybOpener = null;

  function cleanText(v) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  }

  function ybPlace(row) {
    var custom = row.kind === "custom" || row.landmark_id === "custom";
    var lm = null;
    if (!custom && row.landmark_id) {
      var arr = window.LANDMARKS || [];
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === row.landmark_id) { lm = arr[i]; break; }
      }
    }
    if (lm) return { name: cleanText(lm.name) || "未知地标", continent: cleanText(lm.continent) || "其他" };
    return { name: cleanText(row.place_name) || (custom ? "自由地点" : "未知地点"), continent: cleanText(row.continent) || "其他" };
  }

  function ybYear(row) {
    var d = new Date(row.visit_date || row.created_at);
    if (isNaN(d.getTime())) return "";
    return String(d.getFullYear());
  }

  function ybStats(rows, nick) {
    var placeMap = new Map();
    var contSet = new Set();
    var years = [];
    (rows || []).forEach(function (r) {
      var p = ybPlace(r);
      placeMap.set(p.name, (placeMap.get(p.name) || 0) + 1);
      contSet.add(p.continent);
      var y = ybYear(r);
      if (y) years.push(y);
    });
    var pp = window.WFStamp && window.WFStamp.collect ? window.WFStamp.collect(rows || [], nick) : null;
    var top = Array.from(placeMap.entries())
      .sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], "zh"); })
      .slice(0, 5);
    years.sort(function (a, b) { return Number(a) - Number(b); });
    var range = "";
    if (years.length) range = years[0] === years[years.length - 1] ? years[0] : years[0] + " — " + years[years.length - 1];
    return {
      photos: (rows || []).length,
      places: placeMap.size,
      continents: contSet.size,
      seals: pp ? pp.count : 0,
      title: titleFor(pp),
      top: top,
      range: range
    };
  }

  function drawYearbook(canvas, nick, data) {
    var rows = Array.isArray(data) ? data : (data && data.rows) || [];
    var name = String(nick || "").trim() || "旅人";
    var st = ybStats(rows, name);
    var ctx = canvas.getContext("2d");
    var dpr = Math.max(1, Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1));
    var W = 1080, H = 1440;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0c1624");
    bg.addColorStop(0.55, "#08111d");
    bg.addColorStop(1, "#0f1c2e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(150, 120, 20, 150, 120, 460);
    glow.addColorStop(0, "rgba(227,181,106,0.2)");
    glow.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(227,181,106,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, W - 76, H - 76);
    ctx.strokeStyle = "rgba(227,181,106,0.2)";
    ctx.lineWidth = 1;
    ctx.strokeRect(50, 50, W - 100, H - 100);

    ctx.textAlign = "center";

    ctx.fillStyle = "#c8a35e";
    ctx.font = "600 24px " + SANS;
    ctx.fillText("世界足迹 · WORLD FOOTPRINTS", W / 2, 118);

    ctx.fillStyle = "#efe3cb";
    ctx.font = "700 68px " + SERIF;
    fitText(ctx, "我的足迹年鉴", W - 160, 68, 34);
    ctx.fillText("我的足迹年鉴", W / 2, 208);

    ctx.fillStyle = "#e3b56a";
    ctx.font = "500 20px " + SANS;
    ctx.fillText("MY FOOTPRINT YEARBOOK", W / 2, 250);

    ctx.fillStyle = "#efe3cb";
    ctx.font = "700 46px " + SERIF;
    fitText(ctx, name, W - 160, 46, 24);
    ctx.fillText(name, W / 2, 340);

    ctx.fillStyle = "#c8a35e";
    ctx.font = "500 22px " + SANS;
    ctx.fillText(st.range || "这一年走过的路", W / 2, 388);

    if (st.title) {
      ctx.font = "600 24px " + SANS;
      var tw = ctx.measureText(st.title).width;
      var pillW = tw + 56, pillH = 46, pillX = W / 2 - pillW / 2, pillY = 420;
      rr(ctx, pillX, pillY, pillW, pillH, 23);
      ctx.fillStyle = "#b5342a";
      ctx.fill();
      ctx.fillStyle = "#fbf4e4";
      ctx.textBaseline = "middle";
      ctx.fillText(st.title, W / 2, pillY + pillH / 2 + 1);
      ctx.textBaseline = "alphabetic";
    }

    var stats = [
      { n: st.photos, label: "张留影" },
      { n: st.places, label: "个地方" },
      { n: st.continents, label: "个大洲" },
      { n: st.seals, label: "枚印章" }
    ];
    var gx = 112, gy = 540, gw = W - 224, gh = 190;
    var cellW = (gw - 32) / 2, cellH = (gh - 32) / 2;
    stats.forEach(function (s, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = gx + col * (cellW + 32);
      var y = gy + row * (cellH + 32);
      rr(ctx, x, y, cellW, cellH, 14);
      ctx.fillStyle = "rgba(227,181,106,0.1)";
      ctx.fill();
      ctx.strokeStyle = "rgba(227,181,106,0.25)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#efe3cb";
      ctx.font = "700 64px " + SERIF;
      ctx.textAlign = "center";
      ctx.fillText(String(s.n), x + cellW / 2, y + cellH / 2 - 6);
      ctx.fillStyle = "#c8a35e";
      ctx.font = "500 24px " + SANS;
      ctx.fillText(s.label, x + cellW / 2, y + cellH / 2 + 40);
    });

    if (st.top.length) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#e3b56a";
      ctx.font = "600 26px " + SANS;
      ctx.fillText("走过的地方", 112, 830);
      ctx.strokeStyle = "rgba(227,181,106,0.3)";
      ctx.beginPath();
      ctx.moveTo(112, 852);
      ctx.lineTo(W - 112, 852);
      ctx.stroke();
      st.top.forEach(function (entry, i) {
        var y = 910 + i * 78;
        ctx.fillStyle = "#c8a35e";
        ctx.font = "600 26px " + SERIF;
        ctx.fillText(pad2(i + 1), 112, y);
        ctx.fillStyle = "#efe3cb";
        ctx.font = "500 28px " + SANS;
        fitText(ctx, entry[0], W - 260, 28, 18);
        ctx.fillText(entry[0], 160, y);
        ctx.fillStyle = "#c8a35e";
        ctx.font = "500 22px " + SANS;
        ctx.textAlign = "right";
        ctx.fillText(entry[1] + " 次", W - 112, y);
        ctx.textAlign = "left";
      });
    }

    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(170, 1250);
    ctx.lineTo(W - 170, 1250);
    ctx.stroke();

    ctx.fillStyle = "#efe3cb";
    ctx.font = "700 26px " + SERIF;
    ctx.textAlign = "center";
    ctx.fillText("世界足迹 · World Footprints", W / 2, 1296);
    ctx.fillStyle = "#c8a35e";
    ctx.font = "500 18px " + SANS;
    ctx.fillText("一本会生长的世界留言簿 · " + todayStr(), W / 2, 1336);
    return canvas;
  }

  function ensureYearbookModal() {
    if (ybModal) return ybModal;
    ybModal = document.createElement("div");
    ybModal.className = "poster-modal";
    ybModal.id = "yearbookModal";
    ybModal.hidden = true;
    ybModal.setAttribute("role", "dialog");
    ybModal.setAttribute("aria-modal", "true");
    ybModal.setAttribute("aria-labelledby", "yearbookTitle");
    ybModal.innerHTML =
      '<div class="poster-dialog ach-dialog" id="yearbookPanel">' +
        '<div class="poster-head">' +
          '<b id="yearbookTitle">我的足迹年鉴</b>' +
          '<button type="button" class="poster-close" id="ybClose" data-yb-close aria-label="关闭年鉴海报">×</button>' +
        "</div>" +
        '<div class="poster-body">' +
          '<div class="poster-preview"><img id="ybImg" alt="我的足迹年鉴预览" /></div>' +
        "</div>" +
        '<p class="poster-tip" id="ybLive" role="status" aria-live="polite"></p>' +
        '<div class="poster-actions">' +
          '<a class="btn btn-primary poster-dl" id="ybDl" download>保存为图片 →</a>' +
          '<button type="button" class="btn btn-ghost" id="ybNewTab">新窗口打开</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(ybModal);
    ybCtrl = window.WFUI && window.WFUI.bindModal ? window.WFUI.bindModal(ybModal, {
      aria: true,
      mode: "hidden",
      panel: ".ach-dialog",
      labelledBy: "yearbookTitle",
      closeSelector: "[data-yb-close]",
      focusFirst: ybModal.querySelector("[data-yb-close]"),
      onClose: function () {
        if (ybLastUrl) { try { URL.revokeObjectURL(ybLastUrl); } catch (e) {} }
        ybLastUrl = "";
        ybLastFile = null;
        ybOpener = null;
      }
    }) : null;
    return ybModal;
  }

  function openYearbook(canvas, blob, nick) {
    var m = ensureYearbookModal();
    if (m.hidden && window.WFUI && window.WFUI.rememberFocus) { try { ybOpener = window.WFUI.rememberFocus(); } catch (e) { ybOpener = null; } }
    if (ybLastUrl) { try { URL.revokeObjectURL(ybLastUrl); } catch (e) {} }
    ybLastUrl = URL.createObjectURL(blob);
    var safeNick = safeFileName(nick);
    ybLastFile = new File([blob], "足迹年鉴-" + safeNick + ".png", { type: "image/png" });

    var img = m.querySelector("#ybImg");
    img.src = ybLastUrl;
    img.alt = "我的足迹年鉴 · " + nick;

    var dl = m.querySelector("#ybDl");
    dl.href = ybLastUrl;
    dl.download = "足迹年鉴-" + safeNick + ".png";

    var newTab = m.querySelector("#ybNewTab");
    newTab.onclick = function () { window.open(ybLastUrl, "_blank", "noopener"); };

    if (ybCtrl) { ybCtrl.open(ybOpener); return; }
    m.hidden = false;
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else { document.body.classList.add("is-locked"); }
    var closeBtn = m.querySelector("[data-yb-close]");
    if (closeBtn) closeBtn.focus();
  }

  function generateYearbook(nick, data) {
    var canvas = document.createElement("canvas");
    drawYearbook(canvas, nick, data);
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve({ canvas: canvas, blob: blob });
          else reject(new Error("toBlob 失败"));
        }, "image/png");
      } else {
        reject(new Error("浏览器不支持 canvas.toBlob"));
      }
    });
  }

  function shareYearbook(opts) {
    opts = opts || {};
    var nick = String(opts.nick || "").trim() || "旅人";
    var data = opts.data || [];
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return fontsReady
      .then(function () { return generateYearbook(nick, data); })
      .then(function (res) {
        openYearbook(res.canvas, res.blob, nick);
        return res;
      })
      .catch(function (err) {
        if (window.WFUI && window.WFUI.toast) window.WFUI.toast("年鉴海报生成失败了，请再试一次");
        if (window.console) console.warn("[WFPoster] yearbook", err);
      });
  }

  function closeYearbook() {
    if (ybCtrl) { ybCtrl.close(); return; }
    if (!ybModal) return;
    ybModal.hidden = true;
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} } else { document.body.classList.remove("is-locked"); }
    if (ybLastUrl) { try { URL.revokeObjectURL(ybLastUrl); } catch (e) {} }
    ybLastUrl = "";
    ybLastFile = null;
    if (ybOpener && window.WFUI && window.WFUI.restoreFocus) { try { window.WFUI.restoreFocus(ybOpener); } catch (e) {} }
    ybOpener = null;
  }

  return {
    titleFor: titleFor,
    titleForCount: titleForCount,
    achievements: achievements,
    shareText: shareText,
    drawAchievement: drawAchievement,
    generateAchievement: generateAchievement,
    shareAchievement: shareAchievement,
    closeAch: closeAch,
    drawYearbook: drawYearbook,
    generateYearbook: generateYearbook,
    shareYearbook: shareYearbook,
    closeYearbook: closeYearbook,
    draw: drawPoster,
    generate: generate,
    download: download,
    close: close
  };
})();