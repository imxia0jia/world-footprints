/* ============================================================
   v3.4 · 「足迹盲盒 · 抽一张陌生人的车票」（js/blindbox.js）
   ------------------------------------------------------------
   · 零后端：只从已有 footprints 里随机抽一条经典地标足迹，
     像抽到一张陌生人用过的车票（自由地点不计入编号，不参与抽取）
   · 同一轮不重复；抽完一轮提示「今天的陌生人都看完了」→ 去足迹墙
     或「再抽一轮」重新洗牌
   · 车票内容：留影（失败回退地标封面）+ 地标名 + 心情 +
     那句话 +「第 N 位到达这里的人」；匿名显示「匿名旅人」
   · 按钮：「换一张」/「去这里打卡 →」直达 ?lm= 预选弹窗 /「看攻略 →」
   · 数据：app.js refresh() 拿到 rows 后调 WFBlindbox.update(rows)；
     没有任何可用足迹时整块隐藏
   ============================================================ */
(function () {
  "use strict";

  var MOOD_EMOJI = {
    "开心": "😄",
    "震撼": "😮",
    "平静": "😌",
    "想念": "🥹",
    "疲惫": "😮‍💨",
    "自由": "🕊️"
  };

  var state = {
    rows: [],
    pool: [],
    byId: {},
    ord: {},
    current: null,
    queue: [],
    seen: {},
    draws: 0,
    exhausted: false,
    ready: false,
    bound: false,
    rng: null,
    imgFallbackTried: false
  };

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

  function safe(url) {
    try {
      if (window.WFNet && typeof window.WFNet.safeMediaUrl === "function") return window.WFNet.safeMediaUrl(url);
    } catch (e) {}
    var s = String(url == null ? "" : url).trim();
    if (!s || /^\/\//.test(s)) return "";
    if (/^(https:\/\/|data:image\/)/i.test(s)) return s;
    if (!/^[a-zA-Z][a-zA-Z0-9+.\-]*:/.test(s) && s.indexOf("\\") === -1) return s;
    return "";
  }

  function landmarks() {
    return window.LANDMARKS || [];
  }

  function findLm(id) {
    var list = landmarks();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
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

  function nickOf(row) {
    var nick = clean(row && row.nickname);
    return !nick || nick === "匿名旅人" ? "匿名旅人" : nick;
  }

  function moodLabel(mood) {
    var m = clean(mood);
    if (!m) return "";
    var emoji = MOOD_EMOJI[m] || "";
    return (emoji ? emoji + " " : "") + m;
  }

  function serialOf(id) {
    var s = String(id || "");
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "WF · No." + ((h >>> 0) % 9000 + 1000);
  }

  function isLandmarkRow(r) {
    return !!(r && r.kind !== "custom" && r.landmark_id && r.landmark_id !== "custom");
  }

  /* 每座地标按到达时间升序编号：id → { ordinal, arrivals, landmarkId } */
  function ordinalMap(rows) {
    var groups = {};
    (Array.isArray(rows) ? rows : []).forEach(function (r) {
      if (!isLandmarkRow(r)) return;
      (groups[r.landmark_id] = groups[r.landmark_id] || []).push(r);
    });
    var out = {};
    Object.keys(groups).forEach(function (lmId) {
      var list = groups[lmId].slice().sort(cmpArrival);
      list.forEach(function (r, i) {
        if (r && r.id != null) {
          out[String(r.id)] = { ordinal: i + 1, arrivals: list.length, landmarkId: lmId };
        }
      });
    });
    return out;
  }

  /* 可抽取的足迹：24 地标里的真实留影，按 id 去重 */
  function poolOf(rows) {
    var seen = {};
    return (Array.isArray(rows) ? rows : []).filter(function (r) {
      if (!r || r.id == null) return false;
      var id = String(r.id);
      if (seen[id]) return false;
      if (!isLandmarkRow(r)) return false;
      if (!findLm(r.landmark_id)) return false;
      seen[id] = true;
      return true;
    });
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

  function takeNext() {
    while (state.queue.length) {
      var r = state.queue.shift();
      var id = String(r.id);
      if (state.seen[id]) continue;
      state.seen[id] = true;
      state.current = state.byId[id] || r;
      state.draws++;
      state.exhausted = false;
      state.imgFallbackTried = false;
      render();
      if (state.draws > 1) pulse();
      return state.current;
    }
    state.exhausted = true;
    render();
    return null;
  }

  function startRound() {
    state.seen = {};
    state.draws = 0;
    state.exhausted = false;
    state.current = null;
    state.imgFallbackTried = false;
    state.queue = shuffle(state.pool, state.rng);
    return takeNext();
  }

  /* 换一张：本轮内不重复；抽完进入「今天的陌生人都看完了」 */
  function next() {
    if (!state.pool.length || state.exhausted) return null;
    return takeNext();
  }

  /* 再抽一轮：重新洗牌，可再次抽到之前看过的 */
  function restart() {
    if (!state.pool.length) return null;
    var cur = startRound();
    if (cur) pulse();
    return cur;
  }

  /* 测试 / 调试：重置数据源并可注入确定性随机数 */
  function reset(rows, rng) {
    ensureBound();
    state.rng = typeof rng === "function" ? rng : null;
    state.ready = false;
    state.current = null;
    state.exhausted = false;
    state.seen = {};
    state.draws = 0;
    state.queue = [];
    state.imgFallbackTried = false;
    update(rows);
    return state.current;
  }

  /* app.js refresh() 拿到 rows 后调用（本地演示 / 云端同一份数据） */
  function update(rows) {
    ensureBound();
    var nextRows = Array.isArray(rows) ? rows : [];
    var firstReady = !state.ready;
    state.rows = nextRows;

    state.pool = poolOf(nextRows);
    state.byId = {};
    state.pool.forEach(function (r) { state.byId[String(r.id)] = r; });
    state.ord = ordinalMap(nextRows);
    state.ready = true;

    if (!state.pool.length) {
      state.current = null;
      state.queue = [];
      state.seen = {};
      state.draws = 0;
      state.exhausted = false;
      state.imgFallbackTried = false;
      render();
      return;
    }

    if (firstReady) {
      startRound();
      return;
    }

    if (state.current) {
      var curId = String(state.current.id);
      if (state.byId[curId]) state.current = state.byId[curId];
      else state.current = null;
    }

    /* 刷新时新出现的足迹（例如刚发布完）：排到本轮队尾，仍不重复；已在队列里的不重复入队 */
    var pending = {};
    state.queue.forEach(function (r) { pending[String(r.id)] = true; });
    var unseen = state.pool.filter(function (r) {
      var id = String(r.id);
      return !state.seen[id] && !pending[id] && (!state.current || id !== String(state.current.id));
    });

    if (state.exhausted) {
      if (unseen.length) {
        state.queue = shuffle(unseen, state.rng);
        state.exhausted = false;
        if (state.current) {
          /* 已经抽完一轮，新的这一位开启新一轮计数 */
          state.seen = {};
          state.draws = 0;
          state.current = null;
        }
        takeNext();
      } else {
        render();
      }
      return;
    }

    if (!state.current) {
      state.queue = shuffle(unseen, state.rng);
      if (state.queue.length) takeNext();
      else { state.exhausted = true; render(); }
      return;
    }

    if (unseen.length) state.queue = state.queue.concat(shuffle(unseen, state.rng));
    render();
  }

  function pulse() {
    if (reduceMotion()) return;
    var ticket = byId("bbTicket");
    if (!ticket) return;
    ticket.classList.remove("is-draw");
    void ticket.offsetWidth;
    ticket.classList.add("is-draw");
    setTimeout(function () { ticket.classList.remove("is-draw"); }, 520);
  }

  function renderImage(row, lm, nick) {
    var img = byId("bbImg");
    if (!img) return;
    var cover = safe(lm.cover);
    var photo = safe(row.photo_url);
    var want = photo || cover;
    var fallback = photo && cover && photo !== cover ? cover : "";
    img.dataset.fallback = fallback;
    if (img.getAttribute("src") !== want) {
      state.imgFallbackTried = false;
      img.setAttribute("src", want);
    }
    img.alt = (lm.name || "") + " · " + nick + " 的留影";
  }

  function render() {
    var sec = byId("blindbox");
    if (!sec) return;
    var card = byId("bbCard");
    var ticket = byId("bbTicket");
    var acts = byId("bbActs");
    var done = byId("bbDone");

    if (!state.pool.length) {
      sec.hidden = true;
      if (card) {
        card.setAttribute("data-state", "empty");
        card.setAttribute("data-id", "");
        card.setAttribute("data-lm", "");
      }
      return;
    }
    sec.hidden = false;

    if (state.exhausted) {
      if (ticket) ticket.hidden = true;
      if (acts) acts.hidden = true;
      if (done) done.hidden = false;
      if (card) {
        card.setAttribute("data-state", "done");
        card.setAttribute("data-id", "");
        card.setAttribute("data-lm", "");
      }
      return;
    }

    var row = state.current;
    if (!row) {
      sec.hidden = true;
      return;
    }
    var lm = findLm(row.landmark_id);
    if (!lm) {
      sec.hidden = true;
      return;
    }

    var id = String(row.id);
    var nick = nickOf(row);
    var info = state.ord[id];
    var quote = clean(row.message);
    var date = fmtDate(row.visit_date || row.created_at);
    var moodText = moodLabel(row.mood);

    if (ticket) ticket.hidden = false;
    if (acts) acts.hidden = false;
    if (done) done.hidden = true;
    if (card) {
      card.setAttribute("data-state", "ticket");
      card.setAttribute("data-id", id);
      card.setAttribute("data-lm", lm.id);
    }

    renderImage(row, lm, nick);

    var placeEl = byId("bbPlace");
    if (placeEl) placeEl.textContent = lm.name || "";

    var moodEl = byId("bbMood");
    if (moodEl) {
      if (moodText) {
        moodEl.textContent = moodText;
        moodEl.hidden = false;
      } else {
        moodEl.textContent = "";
        moodEl.hidden = true;
      }
    }

    var order = landmarks().indexOf(lm) + 1;
    var metaEl = byId("bbMeta");
    if (metaEl) {
      var metaParts = [];
      if (order > 0) metaParts.push("第 " + order + " 站");
      if (lm.country) metaParts.push(lm.country);
      if (lm.continent) metaParts.push(lm.continent);
      metaEl.textContent = metaParts.join(" · ");
    }

    var quoteEl = byId("bbQuote");
    if (quoteEl) {
      if (quote) {
        quoteEl.textContent = "“" + quote + "”";
        quoteEl.classList.remove("is-empty");
      } else {
        quoteEl.textContent = "（这位旅人没写什么，只留下一张照片。）";
        quoteEl.classList.add("is-empty");
      }
    }

    var byEl = byId("bbBy");
    if (byEl) {
      var by = "—— " + esc(nick);
      if (info) by += " · 第 <b>" + info.ordinal + "</b> 位到达这里的人";
      if (date) by += " · " + esc(date);
      byEl.innerHTML = by;
    }

    var serialEl = byId("bbSerial");
    if (serialEl) serialEl.textContent = serialOf(id);

    var progressEl = byId("bbProgress");
    if (progressEl) progressEl.textContent = "第 " + state.draws + " / " + state.pool.length + " 张";

    var guideEl = byId("bbGuide");
    if (guideEl) guideEl.setAttribute("href", "guide.html?lm=" + encodeURIComponent(lm.id));

    var checkinEl = byId("bbCheckin");
    if (checkinEl) {
      checkinEl.setAttribute("data-lm", lm.id);
      checkinEl.setAttribute("href", "index.html?lm=" + encodeURIComponent(lm.id) + "#checkin");
    }
  }

  function ensureBound() {
    if (state.bound) return;
    var sec = byId("blindbox");
    if (!sec) return;

    var drawBtn = byId("bbDraw");
    if (drawBtn) {
      drawBtn.addEventListener("click", function () {
        next();
      });
    }

    var restartBtn = byId("bbRestart");
    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        restart();
      });
    }

    var checkinLink = byId("bbCheckin");
    if (checkinLink) {
      checkinLink.addEventListener("click", function (e) {
        var lmId = checkinLink.getAttribute("data-lm");
        if (!lmId) return;
        if (window.WFApp && typeof window.WFApp.openCheckin === "function") {
          e.preventDefault();
          var logged = false;
          try { logged = !!(window.WFAuth && window.WFAuth.user && window.WFAuth.user()); } catch (err0) {}
          if (logged) {
            try {
              if (typeof window.WFApp.focusLandmark === "function") window.WFApp.focusLandmark(lmId);
            } catch (err) {}
          }
          try {
            window.WFApp.openCheckin(lmId);
          } catch (err2) {
            location.href = checkinLink.getAttribute("href") || "index.html";
          }
        }
      });
    }

    var img = byId("bbImg");
    if (img) {
      img.addEventListener("error", function () {
        var fb = img.getAttribute("data-fallback") || "";
        if (!fb || state.imgFallbackTried) return;
        if (img.getAttribute("src") === fb) return;
        state.imgFallbackTried = true;
        img.setAttribute("src", fb);
      });
    }

    state.bound = true;
  }

  function start() {
    ensureBound();
    if (!state.ready) render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.WFBlindbox = {
    update: update,
    reset: reset,
    next: next,
    restart: restart,
    render: render,
    poolOf: poolOf,
    ordinalMap: ordinalMap,
    moodLabel: moodLabel,
    nickOf: nickOf,
    serialOf: serialOf,
    state: state
  };
})();