/* ============================================================
   给下一位旅人的便签 · notes.js（v3.3）
   从已有足迹的 message 派生「前人便签」（零后端、零新表、零新请求）：
   图鉴详情便签叠 / 翻一张不重复 / 1080×1440 便签卡 / 空态兜底
   ============================================================ */
(function () {
  "use strict";

  var CARD_W = 1080;
  var CARD_H = 1440;
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  var KAI = '"Kaiti SC","STKaiti","KaiTi","楷体","FangSong","STFangsong",serif';
  var SANS = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Segoe UI",sans-serif';

  var state = {
    lm: null,
    notes: [],
    current: null,
    queue: [],
    draws: 0,
    ready: false,
    modalOpen: false,
    lastUrl: "",
    lastFile: null,
    opener: null,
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
    if (window.WFUI && window.WFUI.toast) window.WFUI.toast(text);
  }

  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function tsOf(v) {
    if (!v) return null;
    var t = new Date(v).getTime();
    return isFinite(t) ? t : null;
  }

  function cmpArrival(a, b) {
    var fa = (a && (a.created_at || a.visit_date)) || "";
    var fb = (b && (b.created_at || b.visit_date)) || "";
    if (window.WFNet && window.WFNet.cmpTime) return window.WFNet.cmpTime(fa, fb, 1);
    var ta = tsOf(fa), tb = tsOf(fb);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1;
    if (tb === null) return -1;
    return ta - tb;
  }

  function fmtDate(v) {
    if (!v) return "";
    var d = new Date(v);
    if (isNaN(d.getTime())) return String(v).slice(0, 10).replace(/-/g, ".");
    return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
  }

  /* ============================================================
     一、派生：只读复用 footprints.message
     ============================================================ */
  function notesOf(rows, landmarkId) {
    var arrivals = (Array.isArray(rows) ? rows : [])
      .filter(function (r) {
        return r && r.kind !== "custom" && r.landmark_id === landmarkId;
      })
      .slice()
      .sort(cmpArrival);
    var out = [];
    arrivals.forEach(function (r, i) {
      var text = clean(r.message);
      if (!text) return;
      var nick = clean(r.nickname);
      var anon = !nick || nick === "匿名旅人";
      out.push({
        id: String(r.id == null ? "note-" + (i + 1) : r.id),
        text: text,
        nick: anon ? "一位匿名旅人" : nick,
        anon: anon,
        date: fmtDate(r.visit_date || r.created_at),
        dateRaw: r.visit_date || r.created_at || "",
        ordinal: i + 1,
        arrivals: arrivals.length,
        landmarkId: landmarkId
      });
    });
    return out;
  }

  function shuffle(arr, rng) {
    var a = arr.slice();
    var r = typeof rng === "function" ? rng : Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.min(i, Math.floor(r() * (i + 1)));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function buildQueue(notes, excludeId, rng) {
    return shuffle(
      notes.filter(function (n) {
        return n.id !== excludeId;
      }),
      rng
    );
  }

  /* ============================================================
     二、状态与渲染
     ============================================================ */
  function show(lm, rows) {
    if (!lm) return null;
    ensureBound();
    state.lm = lm;
    state.notes = notesOf(rows, lm.id);
    state.current = state.notes.length ? state.notes[state.notes.length - 1] : null;
    state.queue = buildQueue(state.notes, state.current ? state.current.id : null);
    state.draws = 0;
    state.ready = true;
    render();
    return state.current;
  }

  function next() {
    if (!state.notes.length) return null;
    if (state.notes.length === 1) return state.current;
    if (!state.queue.length) state.queue = buildQueue(state.notes, state.current ? state.current.id : null);
    if (!state.queue.length) return state.current;
    state.current = state.queue.shift();
    state.draws++;
    render();
    bump(false);
    return state.current;
  }

  function flip() {
    if (!state.notes.length) return null;
    if (state.notes.length === 1) {
      bump(true);
      toast("这里目前只有这一张便签，等更多人来写吧");
      return state.current;
    }
    return next();
  }

  function bump(shake) {
    if (reduceMotion()) return;
    var stage = byId("amNoteStage");
    if (!stage) return;
    var card = stage.querySelector(".am-note-card");
    if (!card) return;
    card.classList.remove("is-flip", "is-shake");
    void card.offsetWidth;
    card.classList.add(shake ? "is-shake" : "is-flip");
    setTimeout(function () {
      card.classList.remove("is-flip", "is-shake");
    }, 480);
  }

  function cardHTML(note) {
    var lm = state.lm || {};
    return (
      '<article class="am-note-card" data-note-id="' + esc(note.id) + '">' +
      '<span class="am-note-tape" aria-hidden="true"></span>' +
      '<span class="am-note-stamp" aria-hidden="true">' + esc(lm.stamp || "") + "</span>" +
      '<blockquote class="am-note-quote">' + esc(note.text) + "</blockquote>" +
      '<footer class="am-note-foot">' +
      '<span class="am-note-who">' + esc(note.nick) + "</span>" +
      (note.date ? '<span class="am-note-date">' + esc(note.date) + "</span>" : "") +
      '<span class="am-note-no">第 ' + note.ordinal + " 位到达这里的人</span>" +
      "</footer>" +
      "</article>"
    );
  }

  function render() {
    var box = byId("amNotes");
    if (!box) return;
    var count = state.notes.length;
    box.setAttribute("data-count", String(count));
    box.classList.toggle("is-empty", count === 0);

    var countEl = byId("amNotesCount");
    if (countEl) countEl.textContent = count ? "共 " + count + " 张" : "还没有";

    var stage = byId("amNoteStage");
    if (stage) {
      stage.innerHTML = state.current ? cardHTML(state.current) : "";
      stage.classList.toggle("has-note", !!state.current);
    }

    var acts = byId("amNotesActs");
    if (acts) acts.hidden = count === 0;

    var flipBtn = byId("amNoteFlip");
    if (flipBtn) {
      flipBtn.disabled = count <= 1;
      flipBtn.title = count <= 1 ? (count ? "这里目前只有这一张便签" : "还没有便签") : "";
    }

    var saveBtn = byId("amNoteSave");
    if (saveBtn) saveBtn.disabled = count === 0;

    var empty = byId("amNotesEmpty");
    if (empty) empty.hidden = count > 0;

    var first = byId("amNoteFirst");
    if (first && state.lm) first.setAttribute("href", "index.html?lm=" + encodeURIComponent(state.lm.id) + "#checkin");
  }

  /* ============================================================
     三、便签卡（纯 Canvas 1080×1440）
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
    var chars = Array.from(String(text));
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

  function wrapText(ctx, text, maxWidth) {
    var chars = Array.from(String(text == null ? "" : text));
    var lines = [];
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
    return lines.length ? lines : [""];
  }

  function noOf(lm) {
    var arr = typeof LANDMARKS !== "undefined" && Array.isArray(LANDMARKS) ? LANDMARKS : [];
    var idx = arr.findIndex(function (x) {
      return x && lm && x.id === lm.id;
    });
    return idx >= 0 ? "No." + pad2(idx + 1) : "No.--";
  }

  function safeFileName(s) {
    var v = String(s == null ? "" : s).replace(/[\\/:*?"<>|\r\n\t]+/g, "_").replace(/\s+/g, " ").trim();
    v = Array.from(v).slice(0, 24).join("");
    return v || "地标";
  }

  function cardFileName(note, lm) {
    var name = safeFileName(lm && lm.name ? lm.name : "地标");
    var digits = String((note && (note.dateRaw || note.date)) || "").replace(/\D/g, "").slice(0, 8);
    return "前人便签-" + name + (digits ? "-" + digits : "") + ".png";
  }

  function drawStamp(ctx, cx, cy, r, ch, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt || 0);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(5, r * 0.1);
    ctx.strokeStyle = "#b5342a";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r - Math.max(9, r * 0.16), 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, r * 0.025);
    ctx.strokeStyle = "rgba(181,52,42,0.55)";
    ctx.stroke();
    ctx.fillStyle = "#b5342a";
    ctx.font = "700 " + Math.round(r * 0.94) + "px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(ch || ""), 0, Math.round(r * 0.03));
    ctx.restore();
  }

  function drawCard(canvas, note, lm) {
    if (!canvas || !canvas.getContext || !note || !lm) return false;
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;
    var W = CARD_W, H = CARD_H;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0f1a29");
    bg.addColorStop(0.52, "#0a121e");
    bg.addColorStop(1, "#060b13");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    glow(ctx, 180, 140, 560, "rgba(227,181,106,0.16)");
    glow(ctx, 900, 1290, 640, "rgba(90,210,196,0.10)");

    var seed = 20261224;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (var i = 0; i < 64; i++) {
      var sx = Math.round(rnd() * W), sy = Math.round(rnd() * H);
      var sr = 0.8 + rnd() * 1.8, sa = 0.1 + rnd() * 0.32;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 === 0 ? "rgba(227,181,106," + sa + ")" : "rgba(244,234,210," + sa + ")";
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(227,181,106,0.92)";
    ctx.font = "600 22px " + SANS;
    spaced(ctx, "前人便签 · NOTE TO THE NEXT TRAVELER", W / 2, 108, 7);

    ctx.fillStyle = "#f4ead2";
    ctx.font = "700 76px " + SERIF;
    ctx.fillText(String(lm.name || ""), W / 2, 206);

    var sub = [lm.country, lm.continent].filter(Boolean).join(" · ");
    ctx.fillStyle = "rgba(233,226,208,0.68)";
    ctx.font = "500 25px " + SANS;
    ctx.fillText(noOf(lm) + (sub ? " · " + sub : ""), W / 2, 256);

    var PX = 96, PY = 312, PW = 888, PH = 900;
    var pcx = W / 2, pcy = PY + PH / 2;

    ctx.save();
    ctx.translate(pcx, pcy);
    ctx.rotate((2.2 * Math.PI) / 180);
    rrect(ctx, -PW / 2, -PH / 2, PW, PH, 14);
    ctx.fillStyle = "rgba(247,240,220,0.10)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(pcx, pcy);
    ctx.rotate((-1.4 * Math.PI) / 180);
    rrect(ctx, -PW / 2, -PH / 2, PW, PH, 14);
    ctx.fillStyle = "rgba(247,240,220,0.18)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 64;
    ctx.shadowOffsetY = 26;
    rrect(ctx, PX, PY, PW, PH, 14);
    var paperG = ctx.createLinearGradient(PX, PY, PX + PW, PY + PH);
    paperG.addColorStop(0, "#faf4e4");
    paperG.addColorStop(1, "#efe4c9");
    ctx.fillStyle = paperG;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "rgba(160,132,84,0.42)";
    ctx.lineWidth = 2;
    rrect(ctx, PX + 26, PY + 26, PW - 52, PH - 52, 8);
    ctx.stroke();
    ctx.strokeStyle = "rgba(160,132,84,0.18)";
    ctx.lineWidth = 1;
    rrect(ctx, PX + 36, PY + 36, PW - 72, PH - 72, 6);
    ctx.stroke();

    ctx.save();
    ctx.translate(pcx, PY + 2);
    ctx.rotate((-2.4 * Math.PI) / 180);
    ctx.fillStyle = "rgba(227,181,106,0.62)";
    ctx.fillRect(-118, -24, 236, 48);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(-118, -24, 236, 10);
    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(-118, -24, 236, 48);
    ctx.setLineDash([]);
    ctx.restore();

    drawStamp(ctx, 872, 468, 56, lm.stamp || "", -0.12);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#a08454";
    ctx.font = "600 25px " + SANS;
    ctx.fillText("留给下一位旅人", PX + 70, PY + 124);
    ctx.strokeStyle = "rgba(160,132,84,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PX + 70, PY + 142);
    ctx.lineTo(PX + 218, PY + 142);
    ctx.stroke();

    var text = clean(note.text);
    var maxW = 700;
    var presets = [72, 64, 58, 52, 48, 44, 40];
    var pick = null;
    for (var p = 0; p < presets.length; p++) {
      var fs = presets[p];
      ctx.font = "500 " + fs + "px " + KAI;
      var lines = wrapText(ctx, text, maxW);
      var lh = Math.round(fs * 1.62);
      var total = lines.length * lh;
      if (lines.length <= 6 && total <= 486) {
        pick = { size: fs, lines: lines, lh: lh, total: total };
        break;
      }
    }
    if (!pick) {
      ctx.font = "500 40px " + KAI;
      var more = wrapText(ctx, text, maxW);
      if (more.length > 6) {
        more = more.slice(0, 6);
        more[5] = more[5].slice(0, -1) + "…";
      }
      pick = { size: 40, lines: more, lh: 64, total: more.length * 64 };
    }

    var qTop = 524, qBottom = 1010;
    var startY = qTop + Math.max(0, (qBottom - qTop - pick.total) / 2);
    ctx.fillStyle = "#c59a52";
    rrect(ctx, 152, startY + 12, 6, Math.max(20, pick.total - 24), 3);
    ctx.fill();

    ctx.fillStyle = "#2b2218";
    ctx.font = "500 " + pick.size + "px " + KAI;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    pick.lines.forEach(function (line, idx) {
      ctx.fillText(line, 180, startY + idx * pick.lh + pick.lh / 2);
    });

    ctx.strokeStyle = "rgba(160,132,84,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(180, PY + 722);
    ctx.lineTo(900, PY + 722);
    ctx.stroke();

    var mY = PY + 788;
    var sign = "—— " + String(note.nick || "一位匿名旅人");
    var fs2 = 32;
    ctx.font = "600 " + fs2 + "px " + KAI;
    while (fs2 > 20 && ctx.measureText(sign).width > 520) {
      fs2 -= 2;
      ctx.font = "600 " + fs2 + "px " + KAI;
    }
    ctx.fillStyle = "#4b3a22";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillText(sign, 180, mY);

    ctx.font = "500 25px " + SANS;
    ctx.fillStyle = "#8a7452";
    ctx.textAlign = "right";
    ctx.fillText(String(note.date || ""), 900, mY);
    ctx.textAlign = "left";
    ctx.fillStyle = "#a08454";
    ctx.font = "600 24px " + SANS;
    ctx.fillText("第 " + note.ordinal + " 位到达这里的人", 180, mY + 52);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f4ead2";
    ctx.font = "600 30px " + SERIF;
    ctx.fillText("世界足迹 · World Footprints", W / 2, 1310);
    ctx.fillStyle = "rgba(233,226,208,0.64)";
    ctx.font = "500 22px " + SANS;
    ctx.fillText("一本会生长的世界留言簿 · 把这句话留给下一位", W / 2, 1352);
    ctx.fillStyle = "rgba(227,181,106,0.75)";
    ctx.font = "600 18px " + SANS;
    spaced(ctx, "WORLD FOOTPRINTS · NOTE CARD", W / 2, 1396, 6);
    return true;
  }

  function buildCard(note, lm) {
    var canvas = document.createElement("canvas");
    var ok = drawCard(canvas, note, lm);
    if (!ok) return Promise.reject(new Error("没有可绘制的便签"));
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

  /* ============================================================
     四、便签卡弹层
     ============================================================ */
  function openModal(note, lm, blob) {
    var m = byId("noteModal");
    if (!m) return;
    if (state.lastUrl) {
      try {
        URL.revokeObjectURL(state.lastUrl);
      } catch (e) {}
    }
    state.lastUrl = URL.createObjectURL(blob);
    var fname = cardFileName(note, lm);
    state.lastFile = new File([blob], fname, { type: "image/png" });

    var img = byId("notePosterImg");
    if (img) {
      img.src = state.lastUrl;
      img.alt = "前人便签卡 · " + (lm.name || "") + " · " + (note.nick || "") + "（1080×1440）";
    }
    var dl = byId("notePosterDl");
    if (dl) {
      dl.href = state.lastUrl;
      dl.download = fname;
    }
    var title = byId("noteModalTitle");
    if (title) title.textContent = "前人便签卡 · " + (lm.name || "");
    var tip = byId("notePosterTip");
    if (tip) tip.textContent = "1080 × 1440 · 移动端也可以长按图片保存到相册";

    var shareBtn = byId("notePosterShare");
    if (shareBtn) {
      if (navigator.canShare && navigator.share && state.lastFile) {
        var can = false;
        try {
          can = navigator.canShare({ files: [state.lastFile] });
        } catch (e) {
          can = false;
        }
        shareBtn.hidden = !can;
        shareBtn.onclick = function () {
          navigator
            .share({
              files: [state.lastFile],
              title: "前人便签 · " + (lm.name || ""),
              text: "世界足迹 · 来自" + (lm.name || "") + "的一张便签"
            })
            .catch(function () {});
        };
      } else {
        shareBtn.hidden = true;
      }
    }
    var openBtn = byId("notePosterNewTab");
    if (openBtn) {
      openBtn.onclick = function () {
        window.open(state.lastUrl, "_blank", "noopener");
      };
    }

    var wasOpen = state.modalOpen;
    state.opener = document.activeElement;
    m.hidden = false;
    state.modalOpen = true;
    if (!wasOpen) lockBody();
    var dlg = m.querySelector(".poster-dialog");
    if (dlg && window.WFUI && window.WFUI.trapFocus) window.WFUI.trapFocus(dlg);
    var closeBtn = byId("noteModalClose");
    if (closeBtn) {
      try {
        closeBtn.focus();
      } catch (e) {}
    }
  }

  function closeModal() {
    var m = byId("noteModal");
    if (!m || m.hidden) return false;
    m.hidden = true;
    state.modalOpen = false;
    unlockBody();
    if (state.opener && state.opener.focus) {
      try {
        state.opener.focus();
      } catch (e) {}
    }
    state.opener = null;
    return true;
  }

  function openCard() {
    var note = state.current, lm = state.lm;
    if (!note || !lm) {
      toast("先翻出一张便签，再存成便签卡");
      return Promise.resolve(null);
    }
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    return fontsReady
      .then(function () {
        return buildCard(note, lm);
      })
      .then(function (res) {
        openModal(note, lm, res.blob);
        return res;
      })
      .catch(function (err) {
        toast("便签卡生成失败了，请再试一次");
        if (window.console) console.warn("[WFNotes]", err);
        return null;
      });
  }

  /* ============================================================
     五、事件与导出
     ============================================================ */
  function onKey(e) {
    if (!state.modalOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      else e.stopPropagation();
      closeModal();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      else e.stopPropagation();
    }
  }

  function ensureBound() {
    if (state.bound) return;
    state.bound = true;
    var box = byId("amNotes");
    if (box) {
      box.addEventListener("click", function (e) {
        if (e.target.closest("#amNoteFlip")) {
          e.preventDefault();
          flip();
        } else if (e.target.closest("#amNoteSave")) {
          e.preventDefault();
          openCard();
        }
      });
    }
    var modal = byId("noteModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal || e.target.closest("[data-note-close]")) closeModal();
      });
    }
    document.addEventListener("keydown", onKey, true);
  }

  window.WFNotes = {
    CARD_W: CARD_W,
    CARD_H: CARD_H,
    state: state,
    init: ensureBound,
    notesOf: notesOf,
    shuffle: shuffle,
    buildQueue: buildQueue,
    show: show,
    next: next,
    flip: flip,
    render: render,
    drawCard: drawCard,
    buildCard: buildCard,
    openCard: openCard,
    openModal: openModal,
    closeModal: closeModal,
    cardFileName: cardFileName,
    fmtDate: fmtDate
  };
})();