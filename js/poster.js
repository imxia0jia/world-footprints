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

    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest("[data-poster-close]")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (!modal.hidden && e.key === "Escape") close();
    });
    return modal;
  }

  var lastUrl = "";
  var lastFile = null;
  var openerEl = null;

  function close() {
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("is-locked");
    /* 关闭后把焦点还给触发按钮（老秦 P2-12） */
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

    m.hidden = false;
    document.body.classList.add("is-locked");
    /* 焦点圈定在海报弹层内（老秦 P2-12） */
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

  return {
    titleFor: titleFor,
    titleForCount: titleForCount,
    draw: drawPoster,
    generate: generate,
    download: download,
    close: close
  };
})();