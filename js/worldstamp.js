/* ============================================================
   v3.5 · 「世界邮票」——把一张留影做成带面值的邮票（js/worldstamp.js）
   ------------------------------------------------------------
   · 零后端：读 footprints 的 photo_url（视频用封面）/ mood / visit_date /
     nickname + 地标数据，前端 Canvas 现印，不新增表、不改护照 36 格
   · 6 种心情 = 6 种面值：平静 2 / 开心 4 / 自由 6 / 想念 8 / 震撼 12 / 疲惫 20
   · 票面：方形裁切照片 + 齿孔边 + 地标印章 + 地名 + 日期 + 编号
     WF-YYYY-NNNN + 邮戳（经纬度 + 年份）
   · 入口：发布完成弹层「领取这张邮票」、me.html / passport.html「我的邮票」
     （最多 12 枚 + 展开全部）、弹层可下载 wf-stamp-{id}.png
   ============================================================ */
(function () {
  "use strict";

  var W = 720;
  var H = 860;
  var EDGE = 22;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var SANS = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Segoe UI",sans-serif';
  var MONO = '"Cascadia Mono","Consolas","SFMono-Regular","Menlo",monospace';

  var MOODS = {
    "平静": { face: 2, color: "#3f6b8a", soft: "#e3edf3", service: "平邮" },
    "开心": { face: 4, color: "#bf7823", soft: "#f6e7cf", service: "" },
    "自由": { face: 6, color: "#23877d", soft: "#dbefeb", service: "" },
    "想念": { face: 8, color: "#a34f62", soft: "#f3dfe4", service: "" },
    "震撼": { face: 12, color: "#aa7620", soft: "#f5e7c9", service: "" },
    "疲惫": { face: 20, color: "#66548a", soft: "#e8e2f1", service: "加急" }
  };
  var DEFAULT_MOOD = { face: 2, color: "#7a6950", soft: "#eee6d6", service: "" };

  var state = {
    open: false,
    row: null,
    token: 0,
    lastUrl: "",
    lastFile: null,
    opener: null,
    keyBound: false
  };
  var imgCache = {};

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

  function clean(v) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toast(text) {
    if (window.WFUI && window.WFUI.toast) window.WFUI.toast(text);
  }

  function hexA(hex, a) {
    var h = String(hex || "#000000").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return "rgba(122,105,80," + a + ")";
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  function dateParts(v) {
    if (v == null || v === "") return null;
    if (v instanceof Date) {
      if (isNaN(v.getTime())) return null;
      return { y: v.getFullYear(), m: v.getMonth() + 1, d: v.getDate() };
    }
    var m = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) {
      var mo = parseInt(m[2], 10);
      var da = parseInt(m[3], 10);
      if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) return { y: parseInt(m[1], 10), m: mo, d: da };
    }
    var d = new Date(v);
    if (isNaN(d.getTime())) return null;
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  }

  function fmtDate(v) {
    var p = dateParts(v);
    return p ? p.y + "." + pad2(p.m) + "." + pad2(p.d) : "";
  }

  function yearOf(row) {
    var p = dateParts(row && (row.visit_date || row.created_at));
    return p ? p.y : new Date().getFullYear();
  }

  function moodInfo(raw) {
    var name = clean(raw);
    if (name && MOODS[name]) {
      var m = MOODS[name];
      return { name: name, face: m.face, color: m.color, soft: m.soft, service: m.service };
    }
    return { name: name || "留影", face: DEFAULT_MOOD.face, color: DEFAULT_MOOD.color, soft: DEFAULT_MOOD.soft, service: "" };
  }

  function faceOf(raw) {
    return moodInfo(raw).face;
  }

  function serialOf(row) {
    var year = yearOf(row);
    var seed = String(row && row.id != null ? row.id : "") + "|" + String((row && row.nickname) || "") + "|" + String((row && (row.visit_date || row.created_at)) || "");
    var h = 0x811c9dc5;
    for (var i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    var no = (h >>> 0) % 10000;
    return "WF-" + year + "-" + String(no).padStart(4, "0");
  }

  function fileNameOf(row) {
    var id = String(row && row.id != null ? row.id : "stamp").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
    return "wf-stamp-" + (id || "stamp") + ".png";
  }

  function numberOrNull(v) {
    if (v == null || v === "") return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function placeOf(row) {
    var custom = !row || row.kind === "custom" || row.landmark_id === "custom";
    var arr = window.LANDMARKS || [];
    var lm = null;
    if (!custom) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].id === row.landmark_id) {
          lm = arr[i];
          break;
        }
      }
    }
    if (lm) {
      return {
        id: lm.id,
        name: clean(lm.name) || "未知地标",
        en: clean(lm.en),
        country: clean(lm.country),
        continent: clean(lm.continent),
        stamp: Array.from(clean(lm.stamp) || clean(lm.name) || "章")[0],
        custom: false,
        cover: lm.cover || "",
        lat: numberOrNull(lm.lat),
        lng: numberOrNull(lm.lng)
      };
    }
    var pname = clean(row && row.place_name) || (row && row.landmark_id === "custom" ? "自由地点" : "未知地点");
    return {
      id: "custom",
      name: pname,
      en: "A PLACE OF MY OWN",
      country: clean(row && row.continent) || "世界",
      continent: "",
      stamp: Array.from(pname)[0] || "旅",
      custom: true,
      cover: "",
      lat: numberOrNull(row && row.lat),
      lng: numberOrNull(row && row.lng)
    };
  }

  function coordOf(row, place) {
    var p = place || placeOf(row);
    var lat = numberOrNull(row && row.lat);
    var lng = numberOrNull(row && row.lng);
    if (lat === null) lat = p.lat;
    if (lng === null) lng = p.lng;
    if (lat === null || lng === null) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { lat: lat, lng: lng };
  }

  function coordLines(row) {
    var c = coordOf(row);
    if (!c) return ["—", "EARTH"];
    var lat = Math.abs(c.lat).toFixed(2) + "°" + (c.lat >= 0 ? "N" : "S");
    var lng = Math.abs(c.lng).toFixed(2) + "°" + (c.lng >= 0 ? "E" : "W");
    return [lat, lng];
  }

  function sourceOf(row) {
    var p = placeOf(row);
    return clean(row && row.photo_url) || p.cover || "";
  }

  function cropRect(iw, ih, dw, dh) {
    if (!iw || !ih || !dw || !dh) return { sx: 0, sy: 0, sw: iw || 1, sh: ih || 1 };
    var srcRatio = iw / ih;
    var dstRatio = dw / dh;
    if (srcRatio > dstRatio) {
      var sw = ih * dstRatio;
      return { sx: (iw - sw) / 2, sy: 0, sw: sw, sh: ih };
    }
    var sh = iw / dstRatio;
    return { sx: 0, sy: (ih - sh) / 2, sw: iw, sh: sh };
  }

  function loadImage(url) {
    if (!url) return Promise.resolve(null);
    if (imgCache[url]) return imgCache[url];
    var p = new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        resolve(v);
      }
      try {
        if (/^(https?:)?\/\//i.test(url)) img.crossOrigin = "anonymous";
      } catch (e) {}
      img.onload = function () {
        finish(img.naturalWidth ? img : null);
      };
      img.onerror = function () {
        finish(null);
      };
      img.src = url;
      setTimeout(function () {
        finish(null);
      }, 8000);
    });
    imgCache[url] = p;
    return p;
  }

  function loadForRow(row) {
    var src = sourceOf(row);
    var cover = placeOf(row).cover;
    return loadImage(src).then(function (img) {
      if (img) return img;
      if (cover && cover !== src) return loadImage(cover);
      return null;
    });
  }

  /* ============================================================
     一、Canvas 绘制
     ============================================================ */
  function rrect(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function spacedText(ctx, text, x, y, spacing, align, font, color) {
    var chars = Array.from(String(text == null ? "" : text));
    ctx.save();
    if (font) ctx.font = font;
    if (color) ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    var widths = chars.map(function (ch) {
      return ctx.measureText(ch).width;
    });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + spacing * Math.max(0, chars.length - 1);
    var cur = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    chars.forEach(function (ch, i) {
      ctx.fillText(ch, cur, y);
      cur += widths[i] + spacing;
    });
    ctx.restore();
    return total;
  }

  function drawArcText(ctx, text, cx, cy, radius, font, color, opts) {
    opts = opts || {};
    var chars = Array.from(String(text == null ? "" : text));
    if (!chars.length) return;
    var spacing = opts.spacing == null ? 1.4 : opts.spacing;
    var bottom = !!opts.bottom;
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var widths = chars.map(function (ch) {
      return ctx.measureText(ch).width + spacing;
    });
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    var totalAngle = total / radius;
    var cur = bottom ? Math.PI / 2 + totalAngle / 2 : -Math.PI / 2 - totalAngle / 2;
    chars.forEach(function (ch, i) {
      var step = widths[i] / radius;
      var angle = cur + (bottom ? -step / 2 : step / 2);
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate(bottom ? angle - Math.PI / 2 : angle + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      cur += (bottom ? -1 : 1) * step;
    });
    ctx.restore();
  }

  function wrapChars(ctx, text, maxW) {
    var chars = Array.from(String(text == null ? "" : text));
    var lines = [];
    var cur = "";
    chars.forEach(function (ch) {
      var probe = cur + ch;
      if (cur && ctx.measureText(probe).width > maxW) {
        lines.push(cur);
        cur = ch;
      } else {
        cur = probe;
      }
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [""];
  }

  function fitPlaceName(ctx, name, maxW) {
    var text = clean(name) || "世界角落";
    var singles = [56, 52, 48, 44, 40, 36, 34];
    for (var i = 0; i < singles.length; i++) {
      ctx.font = "700 " + singles[i] + "px " + SERIF;
      if (ctx.measureText(text).width <= maxW) {
        return { size: singles[i], lines: [text], single: true, lineH: 0 };
      }
    }
    var pairs = [42, 38, 34, 32, 30];
    for (var j = 0; j < pairs.length; j++) {
      var size = pairs[j];
      ctx.font = "700 " + size + "px " + SERIF;
      var lines = wrapChars(ctx, text, maxW);
      if (lines.length <= 2) {
        return { size: size, lines: lines, single: false, lineH: Math.round(size * 1.16) };
      }
    }
    var fs = 30;
    ctx.font = "700 " + fs + "px " + SERIF;
    var out = wrapChars(ctx, text, maxW).slice(0, 2);
    var last = Array.from(out[1] || "");
    while (last.length > 1 && ctx.measureText(last.join("") + "…").width > maxW) last.pop();
    out[1] = last.join("") + "…";
    return { size: fs, lines: out, single: false, lineH: Math.round(fs * 1.16) };
  }

  function drawSeal(ctx, cx, cy, r, ch, color, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt || 0);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = "#faf3e3";
    ctx.fill();
    ctx.lineWidth = Math.max(2.4, r * 0.11);
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = hexA(color, 0.55);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = "700 " + Math.round(r * 1.04) + "px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(ch || "旅"), 0, 1);
    ctx.restore();
  }

  function drawPlaceholder(ctx, x, y, w, h, place, accent) {
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, accent);
    g.addColorStop(0.55, "#28405a");
    g.addColorStop(1, "#122033");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    ctx.beginPath();
    ctx.arc(x + w * 0.76, y + h * 0.24, w * 0.085, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,248,230,0.78)";
    ctx.fill();

    ctx.fillStyle = "rgba(255,248,230,0.15)";
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w * 0.26, y + h * 0.52);
    ctx.lineTo(x + w * 0.48, y + h * 0.78);
    ctx.lineTo(x + w * 0.66, y + h * 0.5);
    ctx.lineTo(x + w, y + h * 0.82);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255,248,230,0.2)";
    ctx.font = "700 172px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(place.stamp || "旅"), x + w / 2, y + h * 0.56);

    ctx.fillStyle = "rgba(255,248,230,0.8)";
    ctx.font = "600 16px " + SANS;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("没有照片，只留下一句话", x + w / 2, y + h - 22);
  }

  function drawStampBase(canvas, row, img, opts) {
    opts = opts || {};
    if (!canvas || !canvas.getContext) return false;
    var scale = opts.scale || 1;
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;

    var place = placeOf(row);
    var mi = moodInfo(row && row.mood);
    var accent = mi.color;
    var soft = mi.soft;
    var date = fmtDate(row && (row.visit_date || row.created_at));
    var year = yearOf(row);
    var serial = serialOf(row);
    var coords = coordLines(row);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.34)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    rrect(ctx, EDGE, EDGE, W - EDGE * 2, H - EDGE * 2, 10);
    var paper = ctx.createLinearGradient(0, EDGE, 0, H - EDGE);
    paper.addColorStop(0, soft);
    paper.addColorStop(0.32, "#fbf5e6");
    paper.addColorStop(1, "#efe2c8");
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.restore();

    ctx.save();
    rrect(ctx, EDGE, EDGE, W - EDGE * 2, H - EDGE * 2, 10);
    ctx.clip();
    var tint = ctx.createLinearGradient(0, EDGE, 0, 330);
    tint.addColorStop(0, hexA(accent, 0.15));
    tint.addColorStop(1, hexA(accent, 0));
    ctx.fillStyle = tint;
    ctx.fillRect(EDGE, EDGE, W - EDGE * 2, 320);
    ctx.strokeStyle = hexA(accent, 0.055);
    ctx.lineWidth = 1;
    for (var xx = -H; xx < W; xx += 18) {
      ctx.beginPath();
      ctx.moveTo(xx, EDGE);
      ctx.lineTo(xx + 520, H - EDGE);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = hexA(accent, 0.78);
    ctx.lineWidth = 2.2;
    rrect(ctx, 46, 46, W - 92, H - 92, 6);
    ctx.stroke();
    ctx.strokeStyle = hexA(accent, 0.28);
    ctx.lineWidth = 1;
    rrect(ctx, 52, 52, W - 104, H - 104, 4);
    ctx.stroke();

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    var hr = 10.5;
    var nx = Math.max(12, Math.round((W - EDGE * 2) / 34));
    var ny = Math.max(14, Math.round((H - EDGE * 2) / 34));
    var i;
    for (i = 0; i <= nx; i++) {
      var hx = EDGE + ((W - EDGE * 2) * i) / nx;
      ctx.beginPath();
      ctx.arc(hx, EDGE, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, H - EDGE, hr, 0, Math.PI * 2);
      ctx.fill();
    }
    for (i = 0; i <= ny; i++) {
      var hy = EDGE + ((H - EDGE * 2) * i) / ny;
      ctx.beginPath();
      ctx.arc(EDGE, hy, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W - EDGE, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    spacedText(ctx, "WORLD FOOTPRINTS · 世界邮票", 62, 80, 2, "left", "700 15px " + SANS, hexA(accent, 0.95));

    rrect(ctx, 566, 58, 92, 86, 10);
    ctx.fillStyle = "rgba(255,252,244,0.5)";
    ctx.fill();
    ctx.strokeStyle = hexA(accent, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = hexA(accent, 0.9);
    ctx.font = "600 12px " + SANS;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("面值", 612, 77);
    ctx.fillStyle = "#1b2430";
    ctx.font = "700 44px " + SERIF;
    ctx.fillText(String(mi.face), 612, 122);

    var fit = fitPlaceName(ctx, place.name, 470);
    ctx.fillStyle = "#1b2430";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "700 " + fit.size + "px " + SERIF;
    if (fit.single) {
      ctx.fillText(fit.lines[0], 62, 164);
      ctx.fillStyle = hexA(accent, 0.85);
      ctx.fillRect(62, 178, 58, 3);
    } else {
      ctx.fillText(fit.lines[0], 62, 132);
      ctx.fillText(fit.lines[1], 62, 132 + fit.lineH);
    }

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.26)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    rrect(ctx, 112, 194, 496, 496, 4);
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
    ctx.restore();

    ctx.save();
    rrect(ctx, 122, 204, 476, 476, 2);
    ctx.clip();
    if (img) {
      var iw = img.naturalWidth || img.width || 1;
      var ih = img.naturalHeight || img.height || 1;
      var cr = cropRect(iw, ih, 476, 476);
      ctx.drawImage(img, cr.sx, cr.sy, cr.sw, cr.sh, 122, 204, 476, 476);
    } else {
      drawPlaceholder(ctx, 122, 204, 476, 476, place, accent);
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(27,36,48,0.34)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(122, 204, 476, 476);

    drawSeal(ctx, 164, 248, 34, place.stamp, place.custom ? "#1f7f78" : "#b5342a", -0.14);

    ctx.save();
    ctx.translate(594, 716);
    ctx.rotate((-10 * Math.PI) / 180);
    var ink = hexA(accent, 0.72);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    [-26, -10, 6, 22].forEach(function (off, idx) {
      ctx.beginPath();
      for (var wx = -300; wx <= -68; wx += 4) {
        var wy = off + Math.sin((wx + 300) / 13 + idx * 0.65) * 4;
        if (wx === -300) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 43, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = hexA(accent, 0.46);
    ctx.stroke();

    drawArcText(ctx, "WORLD POSTMARK", 0, 0, 51.5, "700 9.5px " + SANS, ink, { spacing: 1.4 });
    drawArcText(ctx, "世界足迹 · " + year, 0, 0, 51.5, "700 9.5px " + SANS, ink, { spacing: 1.4, bottom: true });

    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 8px " + SANS;
    spacedText(ctx, "POSTED", 0, -25, 2, "center", "700 8px " + SANS, ink);
    ctx.font = "700 12px " + MONO;
    ctx.fillText(coords[0], 0, -7);
    ctx.fillText(coords[1], 0, 9);
    ctx.font = "700 9px " + SANS;
    ctx.fillText(String(year), 0, 27);
    ctx.restore();

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    var region = place.custom ? "自由地点 · " + (place.country || "世界") : [place.country, place.continent].filter(Boolean).join(" · ");
    spacedText(ctx, region || "世界角落", 62, 704, 1.2, "left", "600 16px " + SANS, hexA("#1b2430", 0.62));
    ctx.fillStyle = "#1b2430";
    ctx.font = "700 27px " + SANS;
    ctx.fillText(date || "未填日期", 62, 736);
    ctx.fillStyle = accent;
    ctx.font = "700 20px " + MONO;
    ctx.fillText(serial, 62, 767);
    ctx.fillStyle = hexA("#1b2430", 0.72);
    ctx.font = "600 16px " + SANS;
    var moodLine = "面值 " + mi.face + " · " + mi.name + (mi.service ? " · " + mi.service : "");
    ctx.fillText(moodLine, 62, 797);

    return true;
  }

  function paintInto(canvas, row, opts) {
    if (!canvas) return Promise.reject(new Error("没有画布"));
    canvas._wsSeq = (canvas._wsSeq || 0) + 1;
    var seq = canvas._wsSeq;
    return loadForRow(row).then(function (img) {
      if (canvas._wsSeq !== seq) return canvas;
      try {
        drawStampBase(canvas, row, img, opts || {});
      } catch (e) {
        drawStampBase(canvas, row, null, opts || {});
      }
      if (img) img._wsUsed = true;
      canvas.setAttribute("data-ws-ready", "1");
      return canvas;
    });
  }

  function buildCanvas(row, opts) {
    var canvas = document.createElement("canvas");
    return paintInto(canvas, row, opts).then(function () {
      return canvas;
    });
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
      } catch (e) {
        reject(e);
      }
    });
  }

  /* ============================================================
     二、弹层：预览 + 下载 + 分享
     ============================================================ */
  function ensureModal() {
    if (!state.keyBound) {
      state.keyBound = true;
      document.addEventListener(
        "keydown",
        function (e) {
          if (!state.open) return;
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopImmediatePropagation();
            close();
          }
        },
        true
      );
    }
    if (byId("wsModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal ws-modal" id="wsModal" aria-hidden="true">' +
      '<div class="modal-backdrop" data-ws-close></div>' +
      '<div class="ws-modal-card" role="dialog" aria-modal="true" aria-labelledby="wsModalTitle">' +
      '<button class="modal-close" type="button" data-ws-close aria-label="关闭">×</button>' +
      '<div class="ws-stage" id="wsStage">' +
      '<div class="ws-stage-loading" id="wsLoading"><span class="ws-loading-ring" aria-hidden="true"></span><p>正在把这张留影印成邮票…</p></div>' +
      '<canvas class="ws-preview" id="wsPreview" width="720" height="860" hidden aria-label="世界邮票预览"></canvas>' +
      "</div>" +
      '<div class="ws-info">' +
      '<p class="ws-eyebrow">WORLD STAMPS · 世界邮票</p>' +
      '<h2 id="wsModalTitle">世界邮票</h2>' +
      '<p class="ws-sub" id="wsModalSub"></p>' +
      '<blockquote class="ws-quote" id="wsModalQuote" hidden></blockquote>' +
      '<dl class="ws-facts" id="wsFacts"></dl>' +
      '<p class="ws-tip" id="wsTip">720 × 860 · 透明齿孔边 PNG。印章是「到了」，邮票是「寄出」。</p>' +
      '<div class="ws-actions">' +
      '<a class="btn btn-primary" id="wsDownload" href="#" download>下载邮票 PNG</a>' +
      '<button class="btn btn-ghost" type="button" id="wsShare" hidden>分享</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>";
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-ws-close]")) {
        close();
        return;
      }
      var dlLink = e.target.closest("#wsDownload");
      if (dlLink && dlLink.getAttribute("aria-disabled") === "true") {
        e.preventDefault();
        toast("正在生成邮票，请稍等…");
      }
    });
    var shareBtn = byId("wsShare");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        if (!state.lastFile || !navigator.share) return;
        var row = state.row || {};
        navigator
          .share({
            files: [state.lastFile],
            title: "世界邮票 · " + placeOf(row).name,
            text: "我在世界足迹留下一枚邮票：" + placeOf(row).name + " · " + moodInfo(row.mood).name + " · 面值 " + moodInfo(row.mood).face
          })
          .catch(function () {});
      });
    }
  }

  function factsHTML(row) {
    var p = placeOf(row);
    var mi = moodInfo(row && row.mood);
    var c = coordOf(row, p);
    var coord = c ? Math.abs(c.lat).toFixed(2) + "°" + (c.lat >= 0 ? "N" : "S") + " " + Math.abs(c.lng).toFixed(2) + "°" + (c.lng >= 0 ? "E" : "W") : "世界邮戳";
    var items = [
      ["发行地", p.custom ? "自由地点 · " + p.country : [p.country, p.continent].filter(Boolean).join(" · ")],
      ["编号", serialOf(row)],
      ["邮戳", coord],
      ["心情面值", mi.face + " · " + mi.name + (mi.service ? "（" + mi.service + "）" : "")]
    ];
    return items
      .map(function (it) {
        return "<div><dt>" + esc(it[0]) + "</dt><dd>" + esc(it[1]) + "</dd></div>";
      })
      .join("");
  }

  function open(row, opts) {
    if (!row) return false;
    ensureModal();
    var modal = byId("wsModal");
    if (!modal) return false;
    opts = opts || {};
    var wasOpen = state.open;
    state.open = true;
    state.row = row;
    state.token += 1;
    var token = state.token;
    state.opener = opts.opener || (window.WFUI ? window.WFUI.rememberFocus() : document.activeElement);
    if (state.lastUrl) {
      try {
        URL.revokeObjectURL(state.lastUrl);
      } catch (e) {}
      state.lastUrl = "";
    }
    state.lastFile = null;

    var p = placeOf(row);
    var mi = moodInfo(row.mood);
    var date = fmtDate(row.visit_date || row.created_at) || "未填日期";
    var title = byId("wsModalTitle");
    if (title) title.textContent = "世界邮票 · " + p.name;
    var sub = byId("wsModalSub");
    if (sub) sub.textContent = "面值 " + mi.face + " · " + mi.name + (mi.service ? "（" + mi.service + "）" : "") + " · " + date;
    var quote = byId("wsModalQuote");
    if (quote) {
      var msg = clean(row.message);
      if (msg) {
        quote.textContent = "“" + msg + "”";
        quote.hidden = false;
      } else {
        quote.textContent = "";
        quote.hidden = true;
      }
    }
    var facts = byId("wsFacts");
    if (facts) facts.innerHTML = factsHTML(row);
    var tip = byId("wsTip");
    if (tip) tip.textContent = "720 × 860 · 透明齿孔边 PNG。印章是「到了」，邮票是「寄出」。";
    var dl = byId("wsDownload");
    if (dl) {
      dl.setAttribute("href", "#");
      dl.setAttribute("aria-disabled", "true");
      dl.setAttribute("download", fileNameOf(row));
    }
    var shareBtn = byId("wsShare");
    if (shareBtn) shareBtn.hidden = true;

    var cv = byId("wsPreview");
    if (cv) {
      cv.hidden = true;
      cv.removeAttribute("data-ws-ready");
    }
    var loading = byId("wsLoading");
    if (loading) {
      loading.hidden = false;
      loading.innerHTML = '<span class="ws-loading-ring" aria-hidden="true"></span><p>正在把这张留影印成邮票…</p>';
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI) {
      var card = modal.querySelector(".ws-modal-card");
      if (card) window.WFUI.trapFocus(card);
      var closeBtn = modal.querySelector(".modal-close");
      var focusClose = function () {
        if (!state.open || !closeBtn) return;
        try {
          closeBtn.focus({ preventScroll: true });
        } catch (e) {
          try {
            closeBtn.focus();
          } catch (e2) {}
        }
      };
      focusClose();
      setTimeout(focusClose, 80);
    }

    paintInto(cv, row, { scale: 1 })
      .then(function () {
        if (token !== state.token) return null;
        if (cv) cv.hidden = false;
        if (loading) loading.hidden = true;
        return canvasToBlob(cv).catch(function () {
          return null;
        });
      })
      .then(function (blob) {
        if (token !== state.token) return;
        if (!blob) {
          if (tip) tip.textContent = "预览已生成，但当前浏览器无法直接导出 PNG，可长按预览图保存。";
          return;
        }
        var fname = fileNameOf(row);
        state.lastUrl = URL.createObjectURL(blob);
        state.lastFile = typeof File !== "undefined" ? new File([blob], fname, { type: "image/png" }) : null;
        if (dl) {
          dl.setAttribute("href", state.lastUrl);
          dl.setAttribute("download", fname);
          dl.removeAttribute("aria-disabled");
        }
        if (shareBtn && state.lastFile && navigator.canShare && navigator.share) {
          try {
            shareBtn.hidden = !navigator.canShare({ files: [state.lastFile] });
          } catch (e) {
            shareBtn.hidden = true;
          }
        }
      })
      .catch(function () {
        if (token !== state.token) return;
        if (loading) {
          loading.hidden = false;
          loading.innerHTML = "<p>这张邮票没能印出来，请稍后再试。</p>";
        }
      });
    return true;
  }

  function openById(id, rows, opts) {
    var list = Array.isArray(rows) ? rows : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && String(list[i].id) === String(id)) return open(list[i], opts);
    }
    return false;
  }

  function close() {
    var modal = byId("wsModal");
    if (!modal || !state.open) return;
    state.open = false;
    state.token += 1;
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
    if (window.WFUI) window.WFUI.restoreFocus(state.opener);
    state.opener = null;
  }

  /* ============================================================
     三、邮票架：me.html / passport.html
     ============================================================ */
  function rowsOfNick(rows, nick) {
    var key = clean(nick).toLowerCase();
    if (!key || key === "匿名旅人") return [];
    return (Array.isArray(rows) ? rows : []).filter(function (r) {
      return r && clean(r.nickname || "匿名旅人").toLowerCase() === key;
    });
  }

  function sortRows(rows) {
    return rows.slice().sort(function (a, b) {
      if (window.WFNet && window.WFNet.cmpTime) {
        return window.WFNet.cmpTime(a.visit_date || a.created_at, b.visit_date || b.created_at, -1);
      }
      var ta = new Date(a.visit_date || a.created_at || 0).getTime() || 0;
      var tb = new Date(b.visit_date || b.created_at || 0).getTime() || 0;
      return tb - ta;
    });
  }

  function cardHTML(row, idx, limit) {
    var p = placeOf(row);
    var mi = moodInfo(row.mood);
    var hidden = idx >= limit ? " hidden" : "";
    return (
      '<button class="ws-thumb" type="button" role="listitem" data-ws-thumb="' +
      idx +
      '" data-ws-id="' +
      esc(row.id) +
      '"' +
      hidden +
      ' aria-label="查看 ' +
      esc(p.name) +
      " 的世界邮票，面值 " +
      mi.face +
      '">' +
      '<canvas class="ws-thumb-canvas" width="360" height="430" aria-hidden="true"></canvas>' +
      '<span class="ws-thumb-meta"><b>' +
      esc(p.name) +
      "</b><em>" +
      esc(mi.name) +
      " · 面值 " +
      mi.face +
      "</em></span>" +
      "</button>"
    );
  }

  function paintCard(card, row) {
    if (!card || card.getAttribute("data-ws-painted") === "1") return;
    var canvas = card.querySelector(".ws-thumb-canvas");
    if (!canvas) return;
    card.setAttribute("data-ws-painted", "1");
    paintInto(canvas, row, { scale: 0.5 })
      .then(function () {
        card.setAttribute("data-ws-ready", "1");
      })
      .catch(function () {
        card.setAttribute("data-ws-ready", "1");
      });
  }

  function mount(container, rows, opts) {
    if (!container) return false;
    opts = opts || {};
    var list = Array.isArray(rows) ? rows.filter(Boolean) : [];
    if (opts.nick != null) list = rowsOfNick(list, opts.nick);
    list = sortRows(list);
    if (!list.length) {
      container.innerHTML = "";
      container.hidden = true;
      return false;
    }
    var limit = opts.limit || 12;
    container.hidden = false;
    container._wsState = { rows: list, limit: limit, expanded: false, opts: opts };

    if (!container._wsClick) {
      container._wsClick = function (e) {
        var st = container._wsState;
        if (!st) return;
        var more = e.target.closest(".ws-more");
        if (more) {
          st.expanded = !st.expanded;
          var cards = container.querySelectorAll(".ws-thumb");
          for (var i = 0; i < cards.length; i++) {
            if (i >= st.limit) cards[i].hidden = !st.expanded;
            if (!cards[i].hidden) paintCard(cards[i], st.rows[i]);
          }
          more.setAttribute("aria-expanded", st.expanded ? "true" : "false");
          more.textContent = st.expanded ? "收起邮票 ↑" : "展开全部 " + st.rows.length + " 枚 ↓";
          return;
        }
        var thumb = e.target.closest(".ws-thumb");
        if (!thumb) return;
        var idx = parseInt(thumb.getAttribute("data-ws-thumb"), 10);
        var row = st.rows[idx];
        if (row) open(row, { opener: thumb });
      };
      container.addEventListener("click", container._wsClick);
    }

    var nick = clean(opts.nick) || "";
    var headSub = nick ? nick + " 的 " + list.length + " 枚邮票 · 每一张留影都有面值" : list.length + " 枚邮票 · 每一张留影都有面值";
    var cards = list
      .map(function (row, i) {
        return cardHTML(row, i, limit);
      })
      .join("");
    container.innerHTML =
      '<div class="ws-shelf">' +
      '<div class="ws-shelf-head">' +
      '<div class="ws-shelf-titles"><p class="ws-shelf-kicker">WORLD STAMPS · 我的邮票</p>' +
      '<h2 class="ws-shelf-title">把走过的路，寄给世界</h2></div>' +
      '<p class="ws-shelf-sub">' +
      esc(headSub) +
      "</p>" +
      "</div>" +
      '<div class="ws-grid" role="list">' +
      cards +
      "</div>" +
      (list.length > limit
        ? '<button class="ws-more" type="button" aria-expanded="false">展开全部 ' + list.length + " 枚 ↓</button>"
        : "") +
      "</div>";

    var all = container.querySelectorAll(".ws-thumb");
    for (var i = 0; i < all.length; i++) {
      if (!all[i].hidden) paintCard(all[i], list[i]);
    }
    return true;
  }

  window.WFStamps = {
    W: W,
    H: H,
    MOODS: MOODS,
    DEFAULT_MOOD: DEFAULT_MOOD,
    moodInfo: moodInfo,
    faceOf: faceOf,
    serialOf: serialOf,
    fileNameOf: fileNameOf,
    placeOf: placeOf,
    coordOf: coordOf,
    coordLines: coordLines,
    sourceOf: sourceOf,
    cropRect: cropRect,
    fitPlaceName: fitPlaceName,
    drawStampBase: drawStampBase,
    paintInto: paintInto,
    buildCanvas: buildCanvas,
    open: open,
    openById: openById,
    close: close,
    mount: mount,
    rowsOfNick: rowsOfNick,
    state: state
  };
})();