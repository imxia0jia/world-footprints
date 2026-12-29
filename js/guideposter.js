/* ============================================================
   v3.9 · 「单站攻略分享海报」页面模块（js/guideposter.js）
   ------------------------------------------------------------
   入口：guide.html?lm=<id> 的「生成攻略海报」按钮
   内容：1080×1440 纯 Canvas 海报（封面 / 标题 / 3 项速览 / 6 段摘要 / 印章 / 网址）
         弹层预览 / 下载 PNG / 系统分享 / 复制本页链接
   依赖：window.WFGuide（取当前单站攻略数据与 canonical）、WFUI（toast / trapFocus）
   安全：画布只使用受控字段；弹层文本全部 esc()；封面走 WFGuide / WFNet 白名单
   测试钩子：window.WFGuidePoster = { W, H, state, openFor, drawPoster, buildPoster, fileName, posterSections }
   ============================================================ */
window.WFGuidePoster = (function () {
  "use strict";

  var W = 1080;
  var H = 1440;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var KAI = '"Kaiti SC","STKaiti","KaiTi","楷体","FangSong","STFangsong",serif';
  var SANS = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Segoe UI",sans-serif';
  var PUBLIC_BASE = "https://imxia0jia.github.io/world-footprints/";
  var CHAPTER_LABELS = [
    { key: "arrive", no: "01", zh: "怎么去", en: "GET THERE" },
    { key: "highlights", no: "02", zh: "亮点玩法", en: "HIGHLIGHTS" },
    { key: "tips", no: "03", zh: "实用贴士", en: "GOOD TO KNOW" },
    { key: "photo", no: "04", zh: "怎么拍", en: "PHOTO SPOT" },
    { key: "route", no: "05", zh: "推荐路线", en: "ROUTE" },
    { key: "nearby", no: "06", zh: "顺路去", en: "NEARBY" }
  ];

  var state = {
    open: false,
    busy: false,
    item: null,
    lastUrl: "",
    lastFile: null,
    opener: null,
    pendingOpener: null,
    copyTimer: null,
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
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function toast(text) {
    if (window.WFUI && typeof window.WFUI.toast === "function") window.WFUI.toast(text);
  }
  function live(msg) {
    var el = byId("gqLive");
    if (el) el.textContent = msg;
  }
  function hexRgba(hex, a) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-f]{6}$/i.test(h)) return "rgba(227,181,106," + a + ")";
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function noOf(lm) {
    var arr = typeof window.LANDMARKS !== "undefined" && Array.isArray(window.LANDMARKS) ? window.LANDMARKS : [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && lm && arr[i].id === lm.id) return "No." + pad2(i + 1);
    }
    return "No.--";
  }
  function daysText(n) {
    var v = Number(n);
    if (!isFinite(v)) return "—";
    return String(Math.round(v * 10) / 10);
  }
  function safeFileName(s) {
    var v = String(s == null ? "" : s).replace(/[\\/:*?"<>|\r\n\t]+/g, "_").replace(/\s+/g, " ").trim();
    v = Array.from(v).slice(0, 24).join("");
    return v || "地标";
  }
  function fileName(it) {
    var lm = it && it.lm ? it.lm : {};
    return "世界攻略-" + safeFileName(lm.name || "地标") + ".png";
  }

  /* ============================================================
     一、Canvas 绘制（1080×1440）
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

  function glow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function spaced(ctx, text, cx, y, gap) {
    var chars = Array.from(String(text == null ? "" : text));
    var widths = chars.map(function (c) {
      return ctx.measureText(c).width;
    });
    var total = widths.reduce(function (a, b) {
      return a + b;
    }, 0) + gap * Math.max(0, chars.length - 1);
    var x = cx - total / 2;
    var prev = ctx.textAlign;
    ctx.textAlign = "left";
    chars.forEach(function (c, i) {
      ctx.fillText(c, x, y);
      x += widths[i] + gap;
    });
    ctx.textAlign = prev;
  }

  function spacedLeft(ctx, text, x0, y, gap) {
    var chars = Array.from(String(text == null ? "" : text));
    var x = x0;
    var prev = ctx.textAlign;
    ctx.textAlign = "left";
    chars.forEach(function (c) {
      ctx.fillText(c, x, y);
      x += ctx.measureText(c).width + gap;
    });
    ctx.textAlign = prev;
  }

  function wrapText(ctx, text, maxWidth, maxLines) {
    var paras = String(text == null ? "" : text).replace(/\r/g, "").split(/\n+/);
    var lines = [];
    for (var p = 0; p < paras.length; p++) {
      var chars = Array.from(clean(paras[p]));
      if (!chars.length) continue;
      var cur = "";
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i];
        var probe = cur + ch;
        if (cur && ctx.measureText(probe).width > maxWidth) {
          lines.push(cur);
          cur = ch;
        } else {
          cur = probe;
        }
      }
      if (cur) lines.push(cur);
    }
    if (!lines.length) lines = [""];
    var truncated = false;
    if (maxLines && lines.length > maxLines) {
      truncated = true;
      lines = lines.slice(0, maxLines);
      var last = Array.from(lines[maxLines - 1]);
      while (last.length && ctx.measureText(last.join("") + "…").width > maxWidth) last.pop();
      lines[maxLines - 1] = last.join("") + "…";
    }
    return { lines: lines, truncated: truncated };
  }

  function fitSize(ctx, text, maxW, maxSize, minSize, fontFn) {
    var size = maxSize;
    while (size > minSize) {
      ctx.font = fontFn(size);
      if (ctx.measureText(String(text == null ? "" : text)).width <= maxW) break;
      size -= 2;
    }
    if (size < minSize) size = minSize;
    ctx.font = fontFn(size);
    return size;
  }

  function posterSections(it) {
    var g = it.g || {};
    var hl = Array.isArray(g.highlights) ? g.highlights : [];
    var tips = Array.isArray(g.tips) ? g.tips : [];
    function pair(arr) {
      return arr
        .slice(0, 2)
        .map(function (x, i) {
          return (i ? "② " : "① ") + clean(x);
        })
        .join("\n");
    }
    return {
      arrive: clean(g.transport),
      highlights: pair(hl),
      tips: pair(tips),
      photo: clean(g.photo) + (it.lm && it.lm.spot ? "  机位：" + clean(it.lm.spot) : ""),
      route: clean(g.route),
      nearby: clean(g.nearby)
    };
  }

  function drawSeal(ctx, cx, cy, r, ch) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(6,11,19,0.58)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(242,212,154,0.92)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(242,212,154,0.45)";
    ctx.stroke();
    ctx.fillStyle = "#f2d49a";
    ctx.font = "700 " + Math.round(r * 0.92) + "px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(ch || "游"), 0, Math.round(r * 0.02));
    ctx.restore();
  }

  function drawPoster(canvas, it, opts) {
    if (!canvas || !canvas.getContext || !it || !it.lm || !it.g) return false;
    opts = opts || {};
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;

    var lm = it.lm;
    var g = it.g;
    var meta = (window.WFGuide && window.WFGuide.CONTINENT_META && window.WFGuide.CONTINENT_META[lm.continent]) || {};
    var accent = meta.accent || "#e3b56a";
    var COVER_H = 610;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1627");
    bg.addColorStop(0.45, "#08111e");
    bg.addColorStop(1, "#060b13");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    glow(ctx, 120, 1220, 620, hexRgba(accent, 0.1));
    glow(ctx, 980, 1280, 560, "rgba(90,210,196,0.08)");

    ctx.save();
    for (var ci = 0; ci < 5; ci++) {
      ctx.beginPath();
      ctx.ellipse(1040, 1030, 260 + ci * 70, 340 + ci * 80, -0.4, 0, Math.PI * 2);
      ctx.strokeStyle = hexRgba(accent, 0.03 + ci * 0.008);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    for (var cj = 0; cj < 4; cj++) {
      ctx.beginPath();
      ctx.ellipse(30, 1330, 180 + cj * 60, 230 + cj * 70, 0.3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(90,210,196,0.03)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    var seed = 20261227;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (var si = 0; si < 60; si++) {
      var sx = Math.round(rnd() * W);
      var sy = Math.round(rnd() * H);
      var sr = 0.8 + rnd() * 1.6;
      var sa = 0.08 + rnd() * 0.24;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = si % 4 === 0 ? "rgba(227,181,106," + sa + ")" : "rgba(244,234,210," + sa + ")";
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, COVER_H);
    ctx.clip();
    if (opts.cover && opts.cover.naturalWidth > 0 && opts.cover.naturalHeight > 0) {
      var img = opts.cover;
      var ir = img.naturalWidth / img.naturalHeight;
      var tr = W / COVER_H;
      var sw, sh, sx0, sy0;
      if (ir > tr) {
        sh = img.naturalHeight;
        sw = sh * tr;
        sx0 = (img.naturalWidth - sw) / 2;
        sy0 = 0;
      } else {
        sw = img.naturalWidth;
        sh = sw / tr;
        sx0 = 0;
        sy0 = Math.max(0, (img.naturalHeight - sh) * 0.42);
      }
      ctx.drawImage(img, sx0, sy0, sw, sh, 0, 0, W, COVER_H);
    } else {
      var fg = ctx.createLinearGradient(0, 0, W, COVER_H);
      fg.addColorStop(0, "#1c2f4a");
      fg.addColorStop(0.55, "#12233a");
      fg.addColorStop(1, "#0a1424");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, COVER_H);
      glow(ctx, 880, 170, 360, hexRgba(accent, 0.35));
      ctx.fillStyle = hexRgba(accent, 0.12);
      ctx.font = "700 420px " + SERIF;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(lm.stamp || "游"), 860, 330);
    }
    var tg = ctx.createLinearGradient(0, 0, 0, 190);
    tg.addColorStop(0, "rgba(4,8,14,0.82)");
    tg.addColorStop(1, "rgba(4,8,14,0)");
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, W, 190);
    var bgGrad = ctx.createLinearGradient(0, 230, 0, COVER_H);
    bgGrad.addColorStop(0, "rgba(8,17,30,0)");
    bgGrad.addColorStop(0.5, "rgba(8,17,30,0.72)");
    bgGrad.addColorStop(0.82, "rgba(8,17,30,0.96)");
    bgGrad.addColorStop(1, "#08111e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 230, W, COVER_H - 230);
    var lineGrad = ctx.createLinearGradient(72, 0, 1008, 0);
    lineGrad.addColorStop(0, "rgba(227,181,106,0)");
    lineGrad.addColorStop(0.5, hexRgba(accent, 0.55));
    lineGrad.addColorStop(1, "rgba(227,181,106,0)");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(72, COVER_H - 2, 936, 2);
    ctx.restore();

    ctx.save();
    rrect(ctx, 30, 30, 1020, 1380, 30);
    ctx.strokeStyle = "rgba(227,181,106,0.34)";
    ctx.lineWidth = 2;
    ctx.stroke();
    rrect(ctx, 42, 42, 996, 1356, 22);
    ctx.strokeStyle = "rgba(227,181,106,0.12)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = "#e3b56a";
    ctx.font = "600 20px " + SANS;
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    spacedLeft(ctx, "WORLD FOOTPRINTS", 72, 86, 6);
    ctx.fillStyle = "rgba(244,234,210,0.86)";
    ctx.font = "500 18px " + SANS;
    ctx.fillText("世界足迹 · 单站攻略", 72, 116);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    var pillTxt = "GUIDE " + noOf(lm) + " / " + (window.LANDMARKS ? LANDMARKS.length : 36);
    ctx.font = "600 17px " + SANS;
    var pw = ctx.measureText(pillTxt).width + 36;
    var px = 1008 - pw;
    rrect(ctx, px, 64, pw, 38, 19);
    ctx.fillStyle = "rgba(6,11,19,0.58)";
    ctx.fill();
    ctx.strokeStyle = "rgba(227,181,106,0.42)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#f0cf95";
    ctx.textAlign = "center";
    ctx.fillText(pillTxt, px + pw / 2, 90);
    ctx.restore();

    drawSeal(ctx, 952, 158, 54, lm.stamp || "");

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    var titleSize = fitSize(ctx, lm.name, 760, 84, 48, function (s) {
      return "700 " + s + "px " + SERIF;
    });
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#f7efde";
    ctx.fillText(String(lm.name || ""), 72, 478);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    fitSize(ctx, lm.en || "", 760, 31, 19, function (s) {
      return "italic 400 " + s + "px " + SERIF;
    });
    ctx.fillStyle = "rgba(244,234,210,0.82)";
    ctx.fillText(String(lm.en || ""), 72, 520);

    fitSize(ctx, g.hook || "", 900, 30, 20, function (s) {
      return "500 " + s + "px " + KAI;
    });
    ctx.fillStyle = "#f0cf95";
    ctx.fillText(String(g.hook || ""), 72, 573);
    ctx.restore();

    var facts = [
      { label: "建议天数", val: daysText(g.days) + " 天", w: 190 },
      { label: "最佳季节", val: clean(g.season), w: 414 },
      { label: "图鉴机位", val: clean(lm.spot || "—"), w: 300 }
    ];
    var fy = 634;
    var fh = 84;
    var fx = 72;
    facts.forEach(function (f) {
      var x = fx;
      var fw = f.w;
      rrect(ctx, x, fy, fw, fh, 16);
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.fill();
      ctx.strokeStyle = "rgba(227,181,106,0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "rgba(154,164,178,0.95)";
      ctx.font = "600 14px " + SANS;
      ctx.fillText(f.label, x + 18, fy + 27);
      var val = String(f.val || "—");
      var maxW = fw - 36;
      var oneSize = 0;
      var sizes = [20, 19, 18, 17];
      for (var s = 0; s < sizes.length; s++) {
        ctx.font = "600 " + sizes[s] + "px " + SERIF;
        if (ctx.measureText(val).width <= maxW) {
          oneSize = sizes[s];
          break;
        }
      }
      ctx.fillStyle = "#f4ead2";
      if (oneSize) {
        ctx.font = "600 " + oneSize + "px " + SERIF;
        ctx.fillText(val, x + 18, fy + 60);
      } else {
        ctx.font = "500 17px " + SERIF;
        var wr = wrapText(ctx, val, maxW, 2);
        if (wr.lines.length === 1) {
          ctx.fillText(wr.lines[0], x + 18, fy + 60);
        } else {
          ctx.fillText(wr.lines[0], x + 18, fy + 48);
          ctx.fillText(wr.lines[1], x + 18, fy + 69);
        }
      }
      fx += fw + 16;
    });

    var sections = posterSections(it);
    var gridY = 738;
    var cw = 456;
    var ch = 160;
    var gx = 24;
    var gy = 14;
    CHAPTER_LABELS.forEach(function (c, i) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var x = 72 + col * (cw + gx);
      var y = gridY + row * (ch + gy);
      rrect(ctx, x, y, cw, ch, 18);
      ctx.fillStyle = "rgba(255,255,255,0.032)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.075)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      rrect(ctx, x, y + 20, 4, ch - 40, 2);
      ctx.fillStyle = hexRgba(accent, 0.85);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = accent;
      ctx.font = "700 16px " + SANS;
      ctx.fillText(c.no, x + 22, y + 32);
      ctx.fillStyle = "#f4ead2";
      ctx.font = "600 21px " + SERIF;
      ctx.fillText(c.zh, x + 50, y + 32);
      ctx.fillStyle = "rgba(154,164,178,0.55)";
      ctx.font = "600 11px " + SANS;
      ctx.textAlign = "right";
      ctx.fillText(c.en, x + cw - 18, y + 31);
      ctx.textAlign = "left";

      var maxW = cw - 40;
      var firstY = y + 62;
      var bottomLimit = y + ch - 14;
      var body = sections[c.key] || "";
      var chosen = null;
      var sizes = [20, 19, 18, 17, 16];
      for (var s = 0; s < sizes.length; s++) {
        var fs = sizes[s];
        var lh = Math.round(fs * 1.34);
        ctx.font = "500 " + fs + "px " + SANS;
        var wr = wrapText(ctx, body, maxW, 4);
        var lastY = firstY + (wr.lines.length - 1) * lh;
        if (wr.lines.length <= 4 && lastY + Math.round(fs * 0.25) <= bottomLimit) {
          chosen = { fs: fs, lh: lh, lines: wr.lines };
          break;
        }
      }
      if (!chosen) {
        ctx.font = "500 16px " + SANS;
        var fallback = wrapText(ctx, body, maxW, 3);
        chosen = { fs: 16, lh: 21, lines: fallback.lines };
      }
      ctx.fillStyle = "#e7e1d4";
      ctx.font = "500 " + chosen.fs + "px " + SANS;
      chosen.lines.forEach(function (line, idx) {
        ctx.fillText(line, x + 22, firstY + idx * chosen.lh);
      });
    });

    ctx.strokeStyle = "rgba(227,181,106,0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(72, 1272);
    ctx.lineTo(1008, 1272);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f4ead2";
    ctx.font = "600 23px " + SERIF;
    ctx.fillText("世界足迹 · World Footprints", 72, 1310);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(154,164,178,0.9)";
    ctx.font = "500 16px " + SANS;
    ctx.fillText("GUIDE " + noOf(lm) + " · " + lm.country + " · " + lm.continent, 1008, 1310);

    var urlTxt = PUBLIC_BASE.replace(/^https?:\/\//, "") + "guide.html?lm=" + encodeURIComponent(lm.id);
    fitSize(ctx, urlTxt, 936, 17, 12, function (s) {
      return "500 " + s + "px " + SANS;
    });
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(185,179,166,0.82)";
    ctx.fillText(urlTxt, 72, 1348);

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(227,181,106,0.6)";
    ctx.font = "600 12px " + SANS;
    spaced(ctx, "36 STATIONS · 6 CONTINENTS · ONE WORLD GUESTBOOK", W / 2, 1388, 5);
    return true;
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (!canvas || !canvas.toBlob) {
        reject(new Error("浏览器不支持 canvas.toBlob"));
        return;
      }
      try {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error("toBlob 失败"));
        }, "image/png");
      } catch (err) {
        reject(err);
      }
    });
  }

  function buildPoster(it, coverImg) {
    var canvas = document.createElement("canvas");
    if (!drawPoster(canvas, it, { cover: coverImg || null })) return Promise.reject(new Error("没有可绘制的攻略"));
    return canvasToBlob(canvas)
      .catch(function (err) {
        if (!coverImg) throw err;
        if (!drawPoster(canvas, it, { cover: null })) throw err;
        return canvasToBlob(canvas);
      })
      .then(function (blob) {
        return { canvas: canvas, blob: blob };
      });
  }

  function safeCover(u) {
    if (window.WFNet && typeof window.WFNet.safeMediaUrl === "function") return window.WFNet.safeMediaUrl(u);
    var s = String(u == null ? "" : u).trim();
    return /^\s*(javascript|vbscript|data:text)/i.test(s) ? "" : s;
  }

  function loadCover(src) {
    if (!src) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () {
        if (!done) {
          done = true;
          resolve(null);
        }
      }, 4500);
      function finish(ok) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok ? img : null);
      }
      img.onload = function () {
        finish(img.naturalWidth > 0);
      };
      img.onerror = function () {
        finish(false);
      };
      try {
        if (location.protocol === "http:" || location.protocol === "https:") img.crossOrigin = "anonymous";
      } catch (e) {}
      img.src = src;
    });
  }

  /* ============================================================
     二、弹层预览与动作
     ============================================================ */
  function ensureModal() {
    if (byId("gqPosterModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal gq-poster-modal" id="gqPosterModal" aria-hidden="true">' +
        '<div class="modal-backdrop" data-gq-poster-close></div>' +
        '<div class="gq-poster-card" role="dialog" aria-modal="true" aria-labelledby="gqPosterTitle">' +
          '<button class="modal-close" type="button" data-gq-poster-close aria-label="关闭攻略海报">×</button>' +
          '<div class="gq-poster-stage">' +
            '<img id="gqPosterImg" alt="" />' +
          '</div>' +
          '<div class="gq-poster-side">' +
            '<p class="modal-eyebrow">GUIDE POSTER · 把这一站寄给朋友</p>' +
            '<h2 id="gqPosterTitle">攻略海报</h2>' +
            '<p class="gq-poster-sub" id="gqPosterSub"></p>' +
            '<ul class="gq-poster-facts" id="gqPosterFacts"></ul>' +
            '<p class="gq-poster-tip">1080 × 1440 · 海报已浓缩六段攻略，手机端也可以长按图片保存到相册。</p>' +
            '<div class="gq-poster-actions">' +
              '<a class="btn btn-primary" id="gqPosterDl" href="#" download>下载海报 PNG</a>' +
              '<button class="btn btn-ghost" type="button" id="gqPosterShare" hidden>分享海报</button>' +
              '<button class="btn btn-ghost" type="button" id="gqPosterCopy">复制本页链接</button>' +
              '<button class="btn btn-ghost" type="button" data-gq-poster-close>先不发了</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
  }

  function copyFallback(url, done, fail) {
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
      try {
        ok = document.execCommand("copy");
      } catch (e2) {
        ok = false;
      }
      ta.remove();
      if (ok) done();
      else fail();
    } catch (e3) {
      fail();
    }
  }

  function copyModalLink() {
    var it = state.item;
    if (!it || !window.WFGuide) return;
    var url = window.WFGuide.canonicalUrl(it.lm.id);
    function done() {
      var btn = byId("gqPosterCopy");
      if (btn) {
        btn.textContent = "已复制 ✓";
        btn.classList.add("is-done");
        clearTimeout(state.copyTimer);
        state.copyTimer = setTimeout(function () {
          var b = byId("gqPosterCopy");
          if (b) {
            b.textContent = "复制本页链接";
            b.classList.remove("is-done");
          }
        }, 2200);
      }
      live("链接已复制，可以发给朋友了");
      toast("链接已复制，可以发给朋友了");
    }
    function fail() {
      live("没能自动复制，请手动复制地址栏链接");
      toast("没能自动复制，请手动复制地址栏链接");
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(url).then(done, function () {
        copyFallback(url, done, fail);
      });
    } else {
      copyFallback(url, done, fail);
    }
  }

  function openModal(it, blob) {
    ensureModal();
    var modal = byId("gqPosterModal");
    if (!modal) return false;
    if (state.lastUrl) {
      try {
        URL.revokeObjectURL(state.lastUrl);
      } catch (e) {}
      state.lastUrl = "";
    }
    var lm = it.lm;
    var g = it.g;
    var fname = fileName(it);
    state.item = it;
    state.lastUrl = URL.createObjectURL(blob);
    state.lastFile = new File([blob], fname, { type: "image/png" });

    var img = byId("gqPosterImg");
    if (img) {
      img.src = state.lastUrl;
      img.alt = "单站攻略海报 · " + (lm.name || "") + "（1080×1440）";
    }
    var dl = byId("gqPosterDl");
    if (dl) {
      dl.href = state.lastUrl;
      dl.setAttribute("download", fname);
    }
    var title = byId("gqPosterTitle");
    if (title) title.textContent = "攻略海报 · " + (lm.name || "");
    var sub = byId("gqPosterSub");
    if (sub) sub.textContent = [lm.country, lm.continent, "建议 " + daysText(g.days) + " 天"].filter(Boolean).join(" · ");

    var facts = byId("gqPosterFacts");
    if (facts) {
      var rows = [
        ["图鉴编号", noOf(lm) + " / " + (window.LANDMARKS ? LANDMARKS.length : 36)],
        ["国家 · 大洲", (lm.country || "—") + " · " + (lm.continent || "—")],
        ["最佳季节", g.season || "—"]
      ];
      facts.innerHTML = rows
        .map(function (r) {
          return "<li><span>" + esc(r[0]) + "</span><b>" + esc(r[1]) + "</b></li>";
        })
        .join("");
    }

    var copyBtn = byId("gqPosterCopy");
    if (copyBtn) {
      clearTimeout(state.copyTimer);
      copyBtn.textContent = "复制本页链接";
      copyBtn.classList.remove("is-done");
    }

    var shareBtn = byId("gqPosterShare");
    if (shareBtn) {
      shareBtn.hidden = true;
      shareBtn.onclick = null;
      if (navigator.canShare && navigator.share && state.lastFile) {
        var can = false;
        try {
          can = navigator.canShare({ files: [state.lastFile] });
        } catch (e) {
          can = false;
        }
        if (can) {
          shareBtn.hidden = false;
          shareBtn.onclick = function () {
            navigator
              .share({
                files: [state.lastFile],
                title: "世界足迹 · " + (lm.name || "") + "攻略",
                text: (lm.name || "") + "攻略 · " + (lm.country || "") + " · " + (lm.continent || "")
              })
              .catch(function () {});
          };
        }
      }
    }

    var wasOpen = state.open;
    if (!state.open) state.opener = state.pendingOpener || document.activeElement;
    state.pendingOpener = null;
    state.open = true;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    var card = modal.querySelector(".gq-poster-card");
    if (card && window.WFUI && typeof window.WFUI.trapFocus === "function") window.WFUI.trapFocus(card);
    var closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) {
      try {
        closeBtn.focus();
      } catch (e) {}
    }
    return true;
  }

  function closeModal() {
    var modal = byId("gqPosterModal");
    if (!state.open || !modal) return false;
    state.open = false;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (state.lastUrl) {
      try {
        URL.revokeObjectURL(state.lastUrl);
      } catch (e) {}
      state.lastUrl = "";
    }
    state.lastFile = null;
    unlockBody();
    var op = state.opener;
    state.opener = null;
    if (op && op.focus) {
      try {
        op.focus();
      } catch (e) {}
    }
    return true;
  }

  function setBusy(busy) {
    state.busy = busy;
    var btns = document.querySelectorAll("[data-gq-poster]");
    Array.prototype.forEach.call(btns, function (btn) {
      if (busy) {
        if (!btn.getAttribute("data-gq-label")) btn.setAttribute("data-gq-label", btn.textContent);
        btn.disabled = true;
        btn.textContent = "正在生成…";
      } else {
        btn.disabled = false;
        var lab = btn.getAttribute("data-gq-label");
        if (lab) btn.textContent = lab;
      }
    });
  }

  function openFor(id, opener) {
    var guide = window.WFGuide;
    if (!guide) return Promise.resolve(null);
    var key = id || (guide.state && guide.state.id) || "";
    var it = guide.byId(key);
    if (!it) {
      toast("先打开一份攻略，再生成海报");
      return Promise.resolve(null);
    }
    if (state.busy) return Promise.resolve(null);
    state.pendingOpener = opener || document.activeElement;
    state.busy = true;
    setBusy(true);
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return Promise.all([fontsReady, loadCover(safeCover(it.lm.cover))])
      .then(function (arr) {
        return buildPoster(it, arr[1]);
      })
      .then(function (res) {
        openModal(it, res.blob);
        live("攻略海报已生成，可以下载或分享");
        return res;
      })
      .catch(function (err) {
        toast("攻略海报生成失败了，请再试一次");
        if (window.console) console.warn("[WFGuidePoster]", err);
        return null;
      })
      .then(function (res) {
        setBusy(false);
        return res;
      });
  }

  /* ============================================================
     三、事件绑定与导出
     ============================================================ */
  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (state.open) {
      var modal = byId("gqPosterModal");
      if (modal && (t === modal || t.closest("#gqPosterModal [data-gq-poster-close]"))) {
        e.preventDefault();
        closeModal();
        return;
      }
      if (t.closest("#gqPosterCopy")) {
        e.preventDefault();
        copyModalLink();
        return;
      }
    }
    var trigger = t.closest("[data-gq-poster]");
    if (trigger) {
      e.preventDefault();
      var g = window.WFGuide;
      openFor(trigger.getAttribute("data-gq-poster") || (g && g.state && g.state.id) || "", trigger);
    }
  }

  function onKey(e) {
    if (!state.open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      else e.stopPropagation();
      closeModal();
    }
  }

  function init() {
    if (state.bound) return;
    state.bound = true;
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init);
  else init();

  return {
    W: W,
    H: H,
    state: state,
    init: init,
    openFor: openFor,
    openModal: openModal,
    closeModal: closeModal,
    buildPoster: buildPoster,
    drawPoster: drawPoster,
    fileName: fileName,
    posterSections: posterSections
  };
})();