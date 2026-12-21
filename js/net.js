/* ============================================================
   网络韧性 · js/net.js（window.WFNet）
   ------------------------------------------------------------
   · timeout(p, ms, label)      超时包装（isTimeout = true）
   · retry(fn, opts)            仅对幂等读/幂等写自动重试
   · poll(fn, opts)             单飞轮询 + 页签隐藏暂停 + 失败退避
   · isNetworkError / friendlyError
   · 全局网络横幅 #netBanner（自动创建）、onOnline 回调
   · 只读缓存 wf_cache_v1（分区 { savedAt, data }）
   ============================================================ */
window.WFNet = (function () {
  "use strict";

  const CACHE_KEY = "wf_cache_v1";
  const CACHE_TTL_MS = 10 * 60 * 1000; /* 只读缓存最长 10 分钟（老秦 P2-02） */
  const BANNER_TEXT = "网络开小差了 · 正在自动重试";
  const onlineFns = [];
  let bannerTimer = null;
  let lastErrAt = 0;

  function sleep(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  /* timeout(p, ms, label[, opts])
     · p 可以是 Promise / thenable（supabase builder），也可以是 function(signal) → Promise/builder；
     · 超时会自动 abort 底层请求（AbortController），并把 signal 传给 function 以便接 .abortSignal(signal)（老秦 P2-08）；
     · opts.abort === false 可关闭自动 abort；opts.controller 可传入外部 controller；opts.onTimeout 在超时时回调。 */
  function timeout(promiseOrFn, ms, label, opts) {
    const ms2 = ms || 8000;
    opts = opts || {};
    let controller = opts.controller || null;
    if (!controller && opts.abort !== false && typeof AbortController !== "undefined") controller = new AbortController();
    const signal = controller ? controller.signal : null;
    let timer = null;
    let timerFired = false;
    const t = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        timerFired = true;
        if (controller) { try { controller.abort(); } catch (e) {} }
        if (typeof opts.onTimeout === "function") { try { opts.onTimeout(); } catch (e) {} }
        const e = new Error("请求超时" + (label ? "：" + label : ""));
        e.isTimeout = true;
        e.code = "TIMEOUT";
        reject(e);
      }, ms2);
    });
    const p = typeof promiseOrFn === "function"
      ? Promise.resolve().then(function () { return promiseOrFn(signal, controller); })
      : Promise.resolve(promiseOrFn);
    return Promise.race([p, t]).finally(function () { clearTimeout(timer); });
  }

  /* 超时但结果不确定（可能已生效）：给用户「可能已生效，请刷新确认」类文案（老秦 P2-08） */
  function uncertainError(action, cause) {
    const e = new Error("网络超时，" + (action || "操作") + "可能已生效，请刷新确认");
    e.isTimeout = true;
    e.uncertain = true;
    e.cause = cause || null;
    return e;
  }

  /* 时间解析与比较：解析失败（非法/空/NULL）一律排到末尾（老秦 P2-06）
     dir: -1 = 新的在前（降序，默认）；1 = 旧的在前（升序） */
  function tsOf(v) {
    if (v == null || v === "") return null;
    const t = new Date(v).getTime();
    return isNaN(t) ? null : t;
  }
  function cmpTime(a, b, dir) {
    const ta = tsOf(a), tb = tsOf(b);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1; /* a 非法 → 排末尾 */
    if (tb === null) return -1;
    return (ta - tb) * (dir === 1 ? 1 : -1);
  }

  function isNetworkError(err) {
    if (!err) return false;
    if (err.isTimeout) return true;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
    const msg = String(err.message || err.error_description || err || "");
    return /Failed to fetch|NetworkError|Load failed|fetch failed|timeout|network|aborted|abort/i.test(msg) ||
      err.name === "AbortError" || err.name === "TimeoutError";
  }

  function isAuthError(err) {
    const s = String((err && (err.code || err.message)) || "");
    return /401|403|JWT|not authenticated|permission denied|row-level security|PGRST301/i.test(s);
  }

  function friendlyError(err, action) {
    const act = action || "操作";
    if (isAuthError(err)) return "登录可能过期了，请重新登录";
    if (err && err.uncertain) return err.message || ("网络超时，" + act + "可能已生效，请刷新确认");
    if (err && err.isTimeout) return "网络超时，" + act + "可能已生效，请刷新确认";
    if (isNetworkError(err)) return "网络开小差了，" + act + "没成功，检查网络后再试";
    return act + "没成功" + (err && err.message ? "：" + err.message : "，稍后再试");
  }

  function noteError() {
    lastErrAt = Date.now();
    if (typeof navigator !== "undefined" && navigator.onLine === false) showBanner(true);
    else showBanner(true);
  }

  function noteSuccess() {
    if (typeof navigator === "undefined" || navigator.onLine !== false) showBanner(false);
  }

  /* 自动重试（只用于幂等操作） */
  async function retry(fn, opts) {
    opts = opts || {};
    const retries = opts.retries == null ? 2 : opts.retries;
    const base = opts.base == null ? 800 : opts.base;
    let lastErr = null;
    for (let i = 0; i <= retries; i++) {
      try {
        const res = await fn(i);
        noteSuccess();
        return res;
      } catch (err) {
        lastErr = err;
        const retriable = isNetworkError(err) && !opts.noRetry;
        if (!retriable || i >= retries) break;
        const wait = base * Math.pow(2.5, i) + Math.random() * 300;
        noteError();
        await sleep(wait);
      }
    }
    noteError();
    throw lastErr;
  }

  /* ---------- 只读缓存（云端模式） ---------- */
  function readCacheAll() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) || {} : {};
    } catch (e) { return {}; }
  }
  function writeCache(section, data) {
    try {
      const all = readCacheAll();
      all[section] = { savedAt: Date.now(), data: data };
      localStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (e) { /* 缓存写不进不影响主流程 */ }
  }
  function readCache(section) {
    const all = readCacheAll();
    const box = all && all[section];
    if (!box || !box.data) return null;
    const savedAt = box.savedAt || 0;
    /* 过期缓存（>10 分钟或无时间戳）：删掉该分区并当作没有，避免把陈旧数据当保底（老秦 P2-02） */
    if (!savedAt || Date.now() - savedAt > CACHE_TTL_MS) {
      try {
        delete all[section];
        if (Object.keys(all).length) localStorage.setItem(CACHE_KEY, JSON.stringify(all));
        else localStorage.removeItem(CACHE_KEY);
      } catch (e) {}
      return null;
    }
    return { savedAt: savedAt, data: box.data };
  }
  /* 写操作成功后清掉对应缓存分区（或全部）（老秦 P2-02） */
  function invalidateCache(section) {
    try {
      if (!section) { localStorage.removeItem(CACHE_KEY); return; }
      const all = readCacheAll();
      if (!all || !Object.prototype.hasOwnProperty.call(all, section)) return;
      delete all[section];
      if (Object.keys(all).length) localStorage.setItem(CACHE_KEY, JSON.stringify(all));
      else localStorage.removeItem(CACHE_KEY);
    } catch (e) {}
  }
  function cacheAgeMin(savedAt) {
    if (!savedAt) return 0;
    return Math.max(0, Math.round((Date.now() - savedAt) / 60000));
  }
  function clearCache() {
    try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  /* ---------- 全局网络横幅 ---------- */
  function bannerEl() {
    let el = document.getElementById("netBanner");
    if (!el) {
      el = document.createElement("div");
      el.className = "net-banner";
      el.id = "netBanner";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }

  function showBanner(show, text) {
    const el = bannerEl();
    if (!show) {
      el.hidden = true;
      if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
      return;
    }
    el.innerHTML =
      '<span class="net-banner-dot" aria-hidden="true"></span>' +
      "<span>" + escapeHtml(text || BANNER_TEXT) + "</span>" +
      '<button class="net-banner-retry" type="button">立即重试</button>';
    el.hidden = false;
    const btn = el.querySelector(".net-banner-retry");
    if (btn) {
      btn.addEventListener("click", function () {
        btn.disabled = true;
        btn.textContent = "重试中…";
        fireOnline();
        setTimeout(function () { if (!el.hidden) { btn.disabled = false; btn.textContent = "立即重试"; } }, 4000);
      });
    }
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fireOnline() {
    onlineFns.forEach(function (fn) {
      try { fn(); } catch (e) { /* ignore */ }
    });
  }

  function onOnline(fn) {
    if (typeof fn === "function") onlineFns.push(fn);
  }

  window.addEventListener("online", function () {
    showBanner(false);
    fireOnline();
  });
  window.addEventListener("offline", function () {
    showBanner(true, "现在没有网络 · 网络恢复后会自动继续");
  });

  /* ---------- 单飞轮询 ---------- */
  function poll(fn, opts) {
    opts = opts || {};
    const baseInterval = opts.interval || 15000;
    const maxBackoff = opts.maxBackoff || 30000;
    let timer = null;
    let stopped = true;
    let running = false;
    let fails = 0;
    let inFlight = null;

    function currentDelay() {
      if (!fails) return baseInterval;
      return Math.min(maxBackoff, Math.max(3000, baseInterval * Math.pow(2, fails)));
    }

    function tick() {
      if (stopped) return;
      if (document.visibilityState === "hidden" && opts.hiddenPause !== false) {
        schedule(baseInterval);
        return;
      }
      if (inFlight) return;
      inFlight = Promise.resolve()
        .then(fn)
        .then(function () { fails = 0; })
        .catch(function () { fails = Math.min(fails + 1, 6); })
        .finally(function () {
          inFlight = null;
          if (!stopped) schedule(currentDelay());
        });
    }

    function schedule(ms) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        tick();
      }, ms);
    }

    function onVis() {
      if (stopped) return;
      if (document.visibilityState === "visible") {
        fails = 0;
        tick();
      }
    }

    return {
      start: function () {
        if (!stopped) return;
        stopped = false;
        fails = 0;
        document.addEventListener("visibilitychange", onVis);
        tick();
      },
      stop: function () {
        stopped = true;
        if (timer) { clearTimeout(timer); timer = null; }
        document.removeEventListener("visibilitychange", onVis);
      },
      tickNow: function () { if (!stopped) tick(); },
      isRunning: function () { return !stopped; }
    };
  }

  /* ---------- 文本按「码点」截断 / 计数（避免截断 emoji 代理对，口径同 Postgres char_length） ---------- */
  function chars(str) {
    return Array.from(String(str == null ? "" : str));
  }
  function sliceChars(str, n) {
    var a = chars(str);
    return a.length > n ? a.slice(0, n).join("") : a.join("");
  }
  function charLen(str) {
    return chars(str).length;
  }
  function firstChar(str) {
    var a = chars(str);
    return a.length ? a[0] : "";
  }

  function genId() {
    try {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (e) {}
    return "c-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  /* ---------- 图片/视频 URL 协议白名单（老秦 P2-20） ----------
     只放行：https://、站内相对路径（不带协议）、data:image/*（常见位图/图标）；
     拒绝 javascript:、http:、data:text/html、vbscript:、blob:、file: 以及 // 协议相对外链 */
  function safeMediaUrl(url) {
    var s = String(url == null ? "" : url).trim();
    if (!s) return "";
    if (/[\u0000-\u001f\u007f]/.test(s)) return "";
    if (s.charAt(0) === "/" && s.charAt(1) === "/") return "";
    var m = /^([a-zA-Z][a-zA-Z0-9+.\-]*):/.exec(s);
    if (!m) {
      /* QA P3-3：无 scheme 的相对路径里混入反斜杠（浏览器会把它当 / 甚至 // 外链）一律拒绝 */
      if (s.indexOf("\\") !== -1) return "";
      return s;
    }
    var scheme = m[1].toLowerCase();
    if (scheme === "https") return s;
    if (scheme === "data") {
      return /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon|vnd\.microsoft\.icon)([;,]|$)/i.test(s) ? s : "";
    }
    return "";
  }

  /* v2.3 QA 复核：视频地址白名单 = 图片规则 + 放行本页自己用 URL.createObjectURL 生成的 blob:（IndexedDB 取出的本地演示视频）
     其它协议（http/javascript/data:text/html/file/协议相对 //）仍全部拒绝 */
  function safeVideoUrl(url) {
    var s = String(url == null ? "" : url).trim();
    if (/^blob:/i.test(s) && !/[\u0000-\u001f\u007f]/.test(s)) return s;
    return safeMediaUrl(s);
  }

  /* ---------- v2.3 实时：把 supabase.channel(...).on('postgres_changes') 包一层（wss 由 supabase-js 管） ----------
     opts: { channel, schema, table, onInsert(newRow, payload), onUpdate(newRow, payload), onDelete(oldRow, payload), onStatus(status, err) }
     返回取消订阅函数；没有实时能力（本地演示模式 / supabase.js 被拦截）时返回 no-op，并通过 onStatus("DISABLED") 告知上层静默降级 */
  function isCloud() {
    try { return !!(window.WFStore && typeof window.WFStore.isCloud === "function" && window.WFStore.isCloud()); } catch (e) { return false; }
  }
  function subscribeTable(opts) {
    opts = opts || {};
    var onStatus = typeof opts.onStatus === "function" ? opts.onStatus : function () {};
    var safeCall = function (fn) { return function (payload) { try { fn(payload || {}); } catch (e) {} }; };
    var client = window.WFSB;
    var table = opts.table || "footprints";
    var schema = opts.schema || "public";
    var name = opts.channel || ("wf:" + table);
    if (!client || typeof client.channel !== "function") {
      try { onStatus("DISABLED"); } catch (e) {}
      return function () {};
    }
    var channel = null;
    var cancelled = false;
    try {
      channel = client.channel(name);
      if (typeof opts.onInsert === "function" && channel && typeof channel.on === "function") {
        channel = channel.on("postgres_changes", { event: "INSERT", schema: schema, table: table }, safeCall(function (p) { opts.onInsert(p["new"] || null, p); }));
      }
      /* v2.5：UPDATE（例如私信已读回执 read_at 变更） */
      if (typeof opts.onUpdate === "function" && channel && typeof channel.on === "function") {
        channel = channel.on("postgres_changes", { event: "UPDATE", schema: schema, table: table }, safeCall(function (p) { opts.onUpdate(p["new"] || null, p); }));
      }
      if (typeof opts.onDelete === "function" && channel && typeof channel.on === "function") {
        channel = channel.on("postgres_changes", { event: "DELETE", schema: schema, table: table }, safeCall(function (p) { opts.onDelete(p.old || null, p); }));
      }
      channel = channel.subscribe(function (status, err) {
        if (cancelled) return;
        try { onStatus(String(status || ""), err || null); } catch (e) {}
      });
    } catch (err) {
      try { onStatus("CHANNEL_ERROR", err || null); } catch (e) {}
      return function () { cancelled = true; };
    }
    return function unsubscribe() {
      if (cancelled) return;
      cancelled = true;
      try {
        if (typeof client.removeChannel === "function") client.removeChannel(channel);
        else if (channel && typeof channel.unsubscribe === "function") channel.unsubscribe();
      } catch (e) {}
    };
  }

  /* ---------- v2.5 此刻在线：Supabase Realtime Presence（channel "wf:online"） ----------
     opts: { channel, key, state, onSync(count), onStatus(status, err) }
       · client.channel(name, { config: { presence: { key } } })
       · channel.on("presence", { event: "sync" }, ...) → count = presenceState() 中「有非空 meta 数组」的 key 数量
       · 订阅 SUBSCRIBED 后 channel.track(state)
       · 返回退订函数（先 try untrack 再 removeChannel）
       · 没有实时能力（本地演示 / supabase.js 被拦截）→ onStatus("DISABLED") + no-op；任何异常静默，不抛错 */
  function subscribePresence(opts) {
    opts = opts || {};
    var onStatus = typeof opts.onStatus === "function" ? opts.onStatus : function () {};
    var onSync = typeof opts.onSync === "function" ? opts.onSync : function () {};
    var client = window.WFSB;
    var name = opts.channel || "wf:online";
    var key = opts.key != null ? String(opts.key) : "";
    var stateObj = (opts.state && typeof opts.state === "object") ? opts.state : {};
    if (!client || typeof client.channel !== "function") {
      try { onStatus("DISABLED"); } catch (e) {}
      return function () {};
    }
    var channel = null;
    var cancelled = false;
    var subscribed = false;
    function countPresence() {
      var ps = {};
      try { if (channel && typeof channel.presenceState === "function") ps = channel.presenceState() || {}; } catch (e) { ps = {}; }
      var n = 0;
      Object.keys(ps || {}).forEach(function (k) {
        var arr = ps[k];
        if (arr && typeof arr.length === "number" && arr.length > 0) n += 1;
      });
      return n;
    }
    try {
      channel = client.channel(name, key ? { config: { presence: { key: key } } } : undefined);
      if (channel && typeof channel.on === "function") {
        channel = channel.on("presence", { event: "sync" }, function () {
          if (cancelled) return;
          try { onSync(countPresence()); } catch (e) {}
        });
      }
      channel = channel.subscribe(function (status, err) {
        if (cancelled) return;
        var st = String(status || "");
        if (st === "SUBSCRIBED" && !subscribed) {
          subscribed = true;
          try {
            if (channel && typeof channel.track === "function") {
              var pr = channel.track(stateObj);
              if (pr && typeof pr.catch === "function") pr.catch(function () {});
            }
          } catch (e) {}
        }
        try { onStatus(st, err || null); } catch (e) {}
      });
    } catch (err) {
      try { onStatus("CHANNEL_ERROR", err || null); } catch (e) {}
      return function () { cancelled = true; };
    }
    return function unsubscribe() {
      if (cancelled) return;
      cancelled = true;
      try {
        if (subscribed && channel && typeof channel.untrack === "function") {
          var ur = channel.untrack();
          if (ur && typeof ur.catch === "function") ur.catch(function () {});
        }
      } catch (e) {}
      try {
        if (typeof client.removeChannel === "function") client.removeChannel(channel);
        else if (channel && typeof channel.unsubscribe === "function") channel.unsubscribe();
      } catch (e) {}
    };
  }

  return {
    sleep: sleep,
    timeout: timeout,
    uncertainError: uncertainError,
    tsOf: tsOf,
    cmpTime: cmpTime,
    safeMediaUrl: safeMediaUrl,
    safeVideoUrl: safeVideoUrl,
    isCloud: isCloud,
    subscribeTable: subscribeTable,
    subscribePresence: subscribePresence,
    retry: retry,
    isNetworkError: isNetworkError,
    isAuthError: isAuthError,
    friendlyError: friendlyError,
    noteError: noteError,
    noteSuccess: noteSuccess,
    showBanner: showBanner,
    onOnline: onOnline,
    poll: poll,
    readCache: readCache,
    writeCache: writeCache,
    invalidateCache: invalidateCache,
    cacheAgeMin: cacheAgeMin,
    CACHE_TTL_MS: CACHE_TTL_MS,
    clearCache: clearCache,
    genId: genId,
    sliceChars: sliceChars,
    charLen: charLen,
    firstChar: firstChar,
    lastErrAt: function () { return lastErrAt; }
  };
})();