/* ============================================================
   数据层：WFStore（v2）
   ------------------------------------------------------------
   一套 API，两种模式：
   · cloud —— window.WFSB 单例（js/client.js），读写都带超时/重试/缓存兜底
   · local —— localStorage 模拟（演示用）
   新增：setLike/setFavorite/setFollow 幂等写、client_id 幂等键、消息 API、
        statsFromRows、lastReadStale 缓存状态
   ============================================================ */
window.WFStore = (function () {
  "use strict";

  const LS_KEY = "wf_footprints_v2";
  const LS_COMMENTS = "wf_comments_v2";
  const SEED_KEY = "wf_seed_version";
  const SEED_VERSION = "4";
  const LS_LIKES = "wf_likes_v2";
  const LS_FAVS = "wf_favorites_v2";
  const LS_FOLLOWS = "wf_follows_v2";
  const LS_USERS = "wf_users_v1";
  const LS_MSG = "wf_messages_v1";
  const cfg = window.APP_CONFIG || {};
  const state = { mode: "local", reason: "" };
  let client = null;

  /* 各分区最近一次读是否落到过期内的缓存（{ rows, comments, likes, favs, follows }，老秦 P2-02） */
  const staleBySection = {};
  /* 最近一次读请求是否来自缓存（{ section, at, age, reason, stale:true } | null） */
  let lastReadStale = null;

  /* ---------- 文本工具：按「码点」截断 / 计数（不截断 emoji 代理对，老秦 P1-03） ---------- */
  function sliceChars(str, n) {
    var a = Array.from(String(str == null ? "" : str));
    return a.length > n ? a.slice(0, n).join("") : a.join("");
  }
  function charLen(str) {
    return Array.from(String(str == null ? "" : str)).length;
  }
  function firstChar(str) {
    var a = Array.from(String(str == null ? "" : str));
    return a.length ? a[0] : "";
  }
  function curUid() {
    try {
      var u = window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
      return u && u.id ? String(u.id) : null;
    } catch (e) { return null; }
  }

  /* ---------- 视频（本地模式存 IndexedDB，云端存 Storage） ---------- */
  const MEDIA_DB = "wf_media_v1";
  const MEDIA_STORE = "videos";
  const mediaCache = new Map();
  const MAX_VIDEO = 40 * 1024 * 1024; /* 40MB */

  function idbOpen() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error("这个浏览器不支持存视频"));
      const req = indexedDB.open(MEDIA_DB, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("本地视频库打不开")); };
    });
  }

  function idbPut(key, blob) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(MEDIA_STORE, "readwrite");
        tx.objectStore(MEDIA_STORE).put(blob, key);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error || new Error("视频没存进去，可能是空间不足")); };
      });
    });
  }

  function idbGet(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(MEDIA_STORE, "readonly");
        const req = tx.objectStore(MEDIA_STORE).get(key);
        req.onsuccess = function () { db.close(); resolve(req.result || null); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    });
  }

  function idbDel(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        const tx = db.transaction(MEDIA_STORE, "readwrite");
        tx.objectStore(MEDIA_STORE).delete(key);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); resolve(false); };
      });
    }).catch(function () { return false; });
  }

  async function hydrateVideos(rows) {
    const list = rows || [];
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (r.media_type !== "video") { r.video_src = ""; continue; }
      const url = r.video_url || "";
      if (!url) { r.video_src = ""; continue; }
      if (url.indexOf("idb:") !== 0) { r.video_src = url; continue; }
      const key = url.slice(4);
      if (mediaCache.has(key)) { r.video_src = mediaCache.get(key); continue; }
      try {
        const blob = await idbGet(key);
        if (blob) {
          const objUrl = URL.createObjectURL(blob);
          mediaCache.set(key, objUrl);
          r.video_src = objUrl;
        } else r.video_src = "";
      } catch (err) { r.video_src = ""; }
    }
    return list;
  }

  function dataURLToBlob(dataUrl) {
    const parts = String(dataUrl || "").split(",");
    if (parts.length < 2) return null;
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/jpeg";
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  /* ---------- 内置示例足迹（首次打开时铺一点内容） ---------- */
  const DEMO = [
    { id: "demo-1", landmark_id: "great-wall", kind: "landmark", place_name: null, continent: "亚洲", nickname: "阿柚", message: "爬到最后一个敌楼的时候腿在抖，可回头那一眼，值得。", mood: "震撼", photo_url: "assets/img/great-wall.jpg", visit_date: "2026-11-02", created_at: "2026-11-02T09:12:00+08:00" },
    { id: "demo-2", landmark_id: "fuji", kind: "landmark", place_name: null, continent: "亚洲", nickname: "Kevin", message: "清晨五点半的河口湖，风把云吹开了一分钟，刚好够按快门。", mood: "平静", photo_url: "assets/img/fuji.jpg", visit_date: "2026-10-18", created_at: "2026-10-18T06:40:00+08:00" },
    { id: "demo-3", landmark_id: "pyramids", kind: "landmark", place_name: null, continent: "非洲", nickname: "小满", message: "比想象中更高，也更安静。沙子进了鞋里，一直带到开罗。", mood: "震撼", photo_url: "assets/img/pyramids.jpg", visit_date: "2026-09-27", created_at: "2026-09-27T18:05:00+02:00" },
    { id: "demo-4", landmark_id: "colosseum", kind: "landmark", place_name: null, continent: "欧洲", nickname: "匿名旅人", message: "夜里路过，灯光从拱门里漏出来，像一场还没散的演出。", mood: "想念", photo_url: "assets/img/colosseum.jpg", visit_date: "2026-08-14", created_at: "2026-08-14T21:30:00+02:00" },
    { id: "demo-5", landmark_id: "machu-picchu", kind: "landmark", place_name: null, continent: "南美洲", nickname: "林一", message: "云雾散开的那三秒，整座城像从天上浮出来。", mood: "震撼", photo_url: "assets/img/machu-picchu.jpg", visit_date: "2026-07-03", created_at: "2026-07-03T07:15:00-05:00" },
    { id: "demo-6", landmark_id: "forbidden-city", kind: "landmark", place_name: null, continent: "亚洲", nickname: "周周", message: "下午四点的太和门广场没什么人，红墙被晒得很暖。", mood: "平静", photo_url: "assets/img/forbidden-city.jpg", visit_date: "2026-06-11", created_at: "2026-06-11T16:20:00+08:00" },
    { id: "demo-7", landmark_id: "santorini", kind: "landmark", place_name: null, continent: "欧洲", nickname: "Ivy", message: "蓝顶教堂下面坐了一整个下午，什么也没做。", mood: "自由", photo_url: "assets/img/santorini.jpg", visit_date: "2026-05-22", created_at: "2026-05-22T19:05:00+03:00" },
    { id: "demo-8", landmark_id: "sydney", kind: "landmark", place_name: null, continent: "大洋洲", nickname: "老陈", message: "在环形码头听了一场免费的街头演出，背景就是这艘“帆船”。", mood: "开心", photo_url: "assets/img/sydney.jpg", visit_date: "2026-04-09", created_at: "2026-04-09T20:10:00+10:00" },
    { id: "demo-9", landmark_id: "custom", kind: "custom", place_name: "外婆家后面的稻田", continent: "亚洲", lat: 40.6572, lng: 109.8403, nickname: "小北", message: "八月的稻子刚抽穗，风一过整片田都在响。外婆说今年会是个好年。", mood: "想念", photo_url: "assets/img/rice-field.jpg", visit_date: "2026-08-21", created_at: "2026-08-21T17:40:00+08:00" },
    { id: "demo-10", landmark_id: "custom", kind: "custom", place_name: "学校后山的观景台", continent: "亚洲", lat: 40.6433, lng: 109.8401, nickname: "阿柚", message: "考完最后一门跑上来，城市在脚下亮起来，突然就不慌了。", mood: "自由", photo_url: "assets/img/hill-night.jpg", visit_date: "2026-06-28", created_at: "2026-06-28T19:50:00+08:00" },
    { id: "demo-11", landmark_id: "eiffel", kind: "landmark", place_name: null, continent: "欧洲", nickname: "阿柚", message: "在战神广场等到整点亮灯，塔身闪的那一下，周围一圈人一起“哦”了一声。", mood: "震撼", photo_url: "assets/img/eiffel.jpg", visit_date: "2026-06-21", created_at: "2026-06-21T22:10:00+02:00" }
  ];

  const DEMO_COMMENTS = {
    "demo-1": [
      { id: "c-d1-1", nickname: "小满", content: "这段我也走过，秋天去最好看。", created_at: "2026-11-03T10:20:00+08:00" },
      { id: "c-d1-2", nickname: "Kevin", content: "这张构图绝了，是无人机拍的吗？", created_at: "2026-11-04T21:05:00+08:00" }
    ],
    "demo-3": [{ id: "c-d3-1", nickname: "林一", content: "日落那一刻真的会安静下来。", created_at: "2026-09-28T08:12:00+08:00" }],
    "demo-9": [
      { id: "c-d9-1", nickname: "周周", content: "看文字就闻到稻子的味道了。", created_at: "2026-08-22T09:30:00+08:00" },
      { id: "c-d9-2", nickname: "Ivy", content: "这种地方才最值得记下来。", created_at: "2026-08-23T14:02:00+08:00" }
    ],
    "demo-11": [{ id: "c-d11-1", nickname: "Kevin", content: "闪灯那一下真的会起鸡皮疙瘩。", created_at: "2026-06-22T09:05:00+08:00" }]
  };

  const DEMO_LIKES = [
    { id: "l-d1-1", footprint_id: "demo-1", nickname: "Kevin", created_at: "2026-11-03T09:10:00+08:00" },
    { id: "l-d1-2", footprint_id: "demo-1", nickname: "小满", created_at: "2026-11-03T12:40:00+08:00" },
    { id: "l-d1-3", footprint_id: "demo-1", nickname: "Ivy", created_at: "2026-11-05T20:10:00+08:00" },
    { id: "l-d9-1", footprint_id: "demo-9", nickname: "周周", created_at: "2026-08-22T09:35:00+08:00" },
    { id: "l-d9-2", footprint_id: "demo-9", nickname: "林一", created_at: "2026-08-24T18:20:00+08:00" },
    { id: "l-d11-1", footprint_id: "demo-11", nickname: "Kevin", created_at: "2026-06-22T09:06:00+08:00" },
    { id: "l-d11-2", footprint_id: "demo-11", nickname: "小满", created_at: "2026-06-25T21:30:00+08:00" },
    { id: "l-d3-1", footprint_id: "demo-3", nickname: "老陈", created_at: "2026-09-28T10:00:00+08:00" },
    { id: "l-d2-1", footprint_id: "demo-2", nickname: "阿柚", created_at: "2026-10-19T07:40:00+08:00" }
  ];

  /* ---------- 初始化 ---------- */
  function init() {
    client = window.WFSB || null;
    if (client) {
      state.mode = "cloud";
      state.reason = "";
    } else {
      state.mode = "local";
      state.reason = !window.supabase
        ? "Supabase SDK 未加载"
        : (!window.WFSB && cfg.supabaseUrl ? "云端初始化失败" : "尚未填写 Supabase 配置");
    }
    return state.mode;
  }

  function mode() { return state.mode; }
  function reason() { return state.reason; }
  function isCloud() { return state.mode === "cloud" && !!client; }
  /* staleInfo() 返回最近一次「读失败回退缓存」的信息；staleInfo("likes") 返回指定分区是否正处在 stale 状态 */
  function staleInfo(section) {
    if (section) return staleBySection[section] || null;
    return lastReadStale;
  }
  function refreshStale() {
    const keys = Object.keys(staleBySection);
    if (!keys.length) { lastReadStale = null; return; }
    let best = staleBySection[keys[0]];
    keys.forEach(function (k) {
      if ((staleBySection[k].at || 0) >= (best.at || 0)) best = staleBySection[k];
    });
    lastReadStale = best;
  }
  function clearStale(section) {
    if (section) delete staleBySection[section];
    else Object.keys(staleBySection).forEach(function (k) { delete staleBySection[k]; });
    refreshStale();
  }
  /* 写操作成功后：清掉对应分区缓存（下次读到的一定是云端新数据；不会回退到旧缓存）+ 清 stale 标记（老秦 P2-02） */
  function dropCache(section) {
    try { if (window.WFNet && window.WFNet.invalidateCache) window.WFNet.invalidateCache(section); } catch (e) {}
    clearStale(section);
  }

  /* v3.0 秒开：给 supabase 查询关掉 SDK 内置重试（否则它自带 3 次退避 ≈7s × 我们的 3 轮重试，弱网下要 20s+ 才报错），并接上超时 signal 真正中断请求 */
  function tuneRead(q, signal) {
    if (signal && typeof q.abortSignal === "function") q = q.abortSignal(signal);
    if (typeof q.retry === "function") q = q.retry(false);
    return q;
  }

  /* ---------- 云端读：超时 + 重试 + 过期内的缓存兜底 ---------- */
  async function cloudRead(section, label, fn) {
    try {
      /* v3.0 秒开：首轮给足 18s（弱网下 8s 常常刚好处在“快回来了”之前被掐断，白等重试）；后续两轮各 12s */
      const data = await window.WFNet.retry(function (attempt) {
        return window.WFNet.timeout(function (signal) { return fn(signal); }, attempt === 0 ? 18000 : 12000, label);
      }, { retries: 2 });
      window.WFNet.writeCache(section, data);
      delete staleBySection[section];
      refreshStale();
      return data;
    } catch (err) {
      const cached = window.WFNet.readCache(section);
      if (cached) {
        const info = {
          section: section,
          at: cached.savedAt,
          age: window.WFNet.cacheAgeMin(cached.savedAt),
          reason: err,
          stale: true /* 读失败回退缓存时的标记：调用方据此保留本地已确认状态（老秦 P2-02） */
        };
        staleBySection[section] = info;
        refreshStale();
        return cached.data;
      }
      delete staleBySection[section];
      refreshStale();
      throw err;
    }
  }

  /* ---------- 可中断的写/查请求（超时自动 abort 底层 fetch，老秦 P2-08） ---------- */
  function abortable(build, ms, label) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    return window.WFNet.timeout(function (signal) {
      let q = build(signal);
      if (signal && q && typeof q.abortSignal === "function") {
        try { q = q.abortSignal(signal); } catch (e) {}
      }
      return q;
    }, ms, label, ctrl ? { controller: ctrl } : undefined);
  }

  /* 超时后的回核：只查在不在（true=在 / false=不在 / null=查不清） */
  async function rowExists(build, label) {
    try {
      const res = await abortable(build, 6000, label || "核对");
      if (!res || res.error) return null;
      return (res.data || []).length > 0;
    } catch (e) { return null; }
  }
  function isTimeoutErr(err) {
    return !!(err && (err.isTimeout || err.name === "AbortError" || err.code === "TIMEOUT"));
  }

  /* ---------- 读取足迹 ---------- */
  async function list() {
    if (isCloud()) {
      const table = cfg.table || "footprints";
      const rows = await cloudRead("rows", "读取足迹", async function (signal) {
        const q = tuneRead(
          client
            .from(table)
            .select("id,landmark_id,kind,place_name,continent,lat,lng,mood,nickname,message,photo_url,video_url,media_type,visit_date,created_at,owner_id")
            .order("created_at", { ascending: false })
            .limit(600),
          signal
        );
        const res = await q;
        if (res.error) throw res.error;
        return (res.data || []).map(normalize);
      });
      return hydrateVideos(rows.map(normalize));
    }

    const raw = localStorage.getItem(LS_KEY);
    if (raw === null) {
      localStorage.setItem(LS_KEY, JSON.stringify(DEMO));
      localStorage.setItem(SEED_KEY, SEED_VERSION);
      writeList(LS_LIKES, DEMO_LIKES.slice());
      return DEMO.map(normalize);
    }
    try {
      let rows = JSON.parse(raw) || [];
      if (localStorage.getItem(SEED_KEY) !== SEED_VERSION) {
        const ids = new Set(rows.map(function (r) { return String(r.id); }));
        let changed = false;
        DEMO.forEach(function (d) {
          if (!ids.has(String(d.id))) { rows.push(d); changed = true; }
        });
        if (changed) localStorage.setItem(LS_KEY, JSON.stringify(rows));
        mergeSeedLikes();
        localStorage.setItem(SEED_KEY, SEED_VERSION);
      }
      return hydrateVideos(rows.map(normalize));
    } catch (e) {
      /* 本地足迹数据损坏：先备份到 _corrupt 键再返回空，避免下次写入静默覆盖（老秦 P2-04） */
      try { if (raw) localStorage.setItem(LS_KEY + "_corrupt", raw); } catch (e2) {}
      return [];
    }
  }

  function normalize(row) {
    if (!row) return row;
    row.kind = row.kind || (row.landmark_id === "custom" ? "custom" : "landmark");
    row.media_type = row.media_type === "video" ? "video" : "photo";
    row.video_url = row.video_url || "";
    if (!row.continent) {
      const lm = (window.LANDMARKS || []).find(function (x) { return x.id === row.landmark_id; });
      row.continent = lm ? lm.continent : "其他";
    }
    return row;
  }

  function urlsToPaths(row) {
    const out = [];
    [row && row.photo_url, row && row.video_url].forEach(function (u) {
      const m = String(u || "").match(/\/object\/public\/[^/]+\/(.+)$/);
      if (m) {
        try { out.push(decodeURIComponent(m[1].split("?")[0])); } catch (e) { out.push(m[1].split("?")[0]); }
      }
    });
    return out;
  }

  async function removeStoragePaths(paths, opts) {
    if (!isCloud() || !paths || !paths.length) return true;
    opts = opts || {};
    const tries = opts.tries || 2;
    for (let i = 0; i < tries; i++) {
      try {
        const res = await window.WFNet.timeout(
          client.storage.from(cfg.bucket || "footprints").remove(paths), 10000, "清理图片文件"
        );
        if (res && res.error) throw res.error;
        return true;
      } catch (e) {
        if (i < tries - 1) await new Promise(function (r) { setTimeout(r, 700); });
      }
    }
    return false;
  }

  async function findExistingFootprint(clientId, ownerId) {
    /* 只按 client_id 反查（owner 有就加上过滤）；owner 为空时也能核对（老秦 P2-01） */
    if (!clientId) return null;
    try {
      let q = client.from(cfg.table || "footprints")
        .select("id,landmark_id,kind,place_name,continent,lat,lng,mood,nickname,message,photo_url,video_url,media_type,visit_date,created_at,owner_id")
        .eq("client_id", clientId);
      if (ownerId) q = q.eq("owner_id", String(ownerId));
      const res = await q.limit(1);
      if (res.error) return null;
      return res.data && res.data[0] ? normalize(res.data[0]) : null;
    } catch (e) { return null; }
  }

  /* ---------- 新增一条足迹 ---------- */
  async function add(entry, file, opts) {
    opts = opts || {};
    const isVideo = !!opts.isVideo;
    const poster = opts.poster || "";
    const nickname = (entry.nickname || "").trim() || "匿名旅人";
    const message = (entry.message || "").trim();
    const kind = entry.kind === "custom" ? "custom" : "landmark";
    const placeName = kind === "custom" ? sliceChars((entry.place_name || "").trim(), 20) : null;
    const continent = sliceChars(entry.continent || "", 8) || null;
    const mood = sliceChars(entry.mood || "", 8) || null;
    const lat = typeof entry.lat === "number" ? entry.lat : null;
    const lng = typeof entry.lng === "number" ? entry.lng : null;
    const clientId = opts.clientId || entry.client_id || (window.WFNet ? window.WFNet.genId() : "c-" + Date.now());
    const ownerId = entry.owner_id || null;
    /* 分步进度回调：compress（压缩）→ upload（上传）→ insert（入库）（老秦 P2-15） */
    const stage = function (s) { try { if (typeof opts.onStage === "function") opts.onStage(s); } catch (e) {} };

    if (isCloud()) {
      let photoUrl = "";
      let videoUrl = "";
      const stem =
        (kind === "custom" ? "custom" : entry.landmark_id) + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
      const bucket = cfg.bucket || "footprints";
      const uploaded = [];

      try {
        if (file && isVideo) {
          if (file.size > MAX_VIDEO) throw new Error("视频请控制在 40MB 以内");
          stage("upload");
          const ext = (String(file.name || "").split(".").pop() || "mp4").toLowerCase();
          const up = await window.WFNet.timeout(
            client.storage.from(bucket).upload(stem + "." + ext, file, {
              contentType: file.type || "video/mp4", cacheControl: "31536000", upsert: false
            }),
            180000, "上传视频"
          );
          if (up.error) throw up.error;
          uploaded.push(stem + "." + ext);
          videoUrl = client.storage.from(bucket).getPublicUrl(stem + "." + ext).data.publicUrl;

          const posterBlob = poster ? dataURLToBlob(poster) : null;
          if (posterBlob) {
            const pUp = await window.WFNet.timeout(
              client.storage.from(bucket).upload(stem + "-poster.jpg", posterBlob, {
                contentType: "image/jpeg", cacheControl: "31536000", upsert: false
              }), 60000, "上传封面"
            );
            if (!pUp.error) {
              uploaded.push(stem + "-poster.jpg");
              photoUrl = client.storage.from(bucket).getPublicUrl(stem + "-poster.jpg").data.publicUrl;
            }
          }
        } else if (file) {
          if (!opts.processedBlob) stage("compress"); /* 第 1 步：本地压缩 */
          const prep = opts.processedBlob
            ? { blob: opts.processedBlob }
            : await prepareImage(file, cfg.maxImageSize || 1440, 0.82);
          const blob = prep.blob;
          stage("upload"); /* 第 2 步：上传到 Storage */
          const up = await window.WFNet.timeout(
            client.storage.from(bucket).upload(stem + ".jpg", blob, {
              contentType: "image/jpeg", cacheControl: "31536000", upsert: false
            }), 60000, "上传照片"
          );
          if (up.error) throw up.error;
          uploaded.push(stem + ".jpg");
          photoUrl = client.storage.from(bucket).getPublicUrl(stem + ".jpg").data.publicUrl;
        }
      } catch (err) {
        await removeStoragePaths(uploaded);
        throw err;
      }

      const payload = {
        landmark_id: entry.landmark_id || "custom",
        kind: kind,
        place_name: placeName,
        continent: continent,
        lat: lat,
        lng: lng,
        mood: mood,
        nickname: sliceChars(nickname, 16),
        message: sliceChars(message, 80),
        photo_url: photoUrl,
        video_url: videoUrl,
        media_type: isVideo ? "video" : "photo",
        visit_date: entry.visit_date || null,
        owner_id: ownerId,
        client_id: clientId
      };

      stage("insert"); /* 第 3 步：写入数据库 */
      let res;
      try {
        res = await window.WFNet.timeout(
          client.from(cfg.table || "footprints").insert(payload).select().single(), 15000, "写入足迹"
        );
      } catch (err) {
        /* 写请求超时/结果不确定：先核对是否已写入，绝不盲目重发 */
        const existed = await findExistingFootprint(clientId, ownerId);
        if (existed) { window.WFNet.noteSuccess(); dropCache("rows"); return existed; }
        await removeStoragePaths(uploaded);
        throw err;
      }
      if (res.error) {
        if (res.error.code === "23505" || /duplicate key/i.test(res.error.message || "")) {
          const existed = await findExistingFootprint(clientId, ownerId);
          if (existed) { dropCache("rows"); return existed; }
        }
        await removeStoragePaths(uploaded);
        throw res.error;
      }
      window.WFNet.noteSuccess();
      dropCache("rows"); /* 新增成功：清足迹缓存，下次读拿新数据（老秦 P2-02） */
      return normalize(res.data);
    }

    /* 本地模式 */
    let photoUrl = "";
    let videoUrl = "";
    let mediaType = "photo";

    if (file && isVideo) {
      if (file.size > MAX_VIDEO) throw new Error("视频请控制在 40MB 以内");
      stage("compress"); /* QA P3-2：本地视频也走第 1 步（不重编码，仅准备/校验），避免 1/3→3/3 跳号 */
      stage("upload");
      const key = "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
      await idbPut(key, file);
      videoUrl = "idb:" + key;
      photoUrl = poster || "";
      mediaType = "video";
    } else if (file) {
      stage("compress");
      const prep = opts.processedBlob
        ? { blob: opts.processedBlob }
        : await prepareImage(file, 1080, 0.72);
      stage("upload"); /* QA P3-2：本地照片补第 2 步（转 dataURL 存入本地），避免 1/3→3/3 跳号 */
      photoUrl = await blobToDataURL(prep.blob);
    }
    stage("insert");

    const row = {
      id: "local-" + Date.now(),
      landmark_id: entry.landmark_id || "custom",
      kind: kind,
      place_name: placeName,
      continent: continent,
      lat: lat,
      lng: lng,
      mood: mood,
      nickname: sliceChars(nickname, 16),
      message: sliceChars(message, 80),
      photo_url: photoUrl,
      video_url: videoUrl,
      media_type: mediaType,
      visit_date: entry.visit_date || null, /* 云端/本地统一：空日期写 null（老秦 P2-07） */
      owner_id: ownerId,
      client_id: clientId,
      created_at: new Date().toISOString()
    };

    const rows = await list();
    rows.unshift(row);
    try {
      const plain = rows.map(function (r) {
        const copy = Object.assign({}, r);
        delete copy.video_src;
        return copy;
      });
      localStorage.setItem(LS_KEY, JSON.stringify(plain));
    } catch (err) {
      if (videoUrl.indexOf("idb:") === 0) idbDel(videoUrl.slice(4));
      throw new Error("本地演示空间不足，建议切到云端模式（或清理浏览器数据后再试），这次没保存成功");
    }
    return row;
  }

  /* ---------- 评论 ---------- */
  async function allComments() {
    if (isCloud()) {
      return cloudRead("comments", "读取评论", async function (signal) {
        const q = tuneRead(
          client
            .from("comments")
            .select("id,footprint_id,nickname,content,created_at,owner_id")
            .order("created_at", { ascending: true })
            .limit(2000),
          signal
        );
        const res = await q;
        if (res.error) throw res.error;
        return res.data || [];
      });
    }

    const raw = localStorage.getItem(LS_COMMENTS);
    if (raw === null) {
      const seeded = {};
      Object.keys(DEMO_COMMENTS).forEach(function (id) {
        seeded[id] = DEMO_COMMENTS[id].map(function (c) {
          return Object.assign({ footprint_id: id }, c);
        });
      });
      localStorage.setItem(LS_COMMENTS, JSON.stringify(seeded));
      return flatten(seeded);
    }

    try {
      const map = JSON.parse(raw) || {};
      if (localStorage.getItem(SEED_KEY + "_c") !== SEED_VERSION) {
        let changed = false;
        Object.keys(DEMO_COMMENTS).forEach(function (id) {
          const listArr = map[id] || (map[id] = []);
          const ids = new Set(listArr.map(function (c) { return String(c.id); }));
          DEMO_COMMENTS[id].forEach(function (c) {
            if (!ids.has(String(c.id))) {
              listArr.push(Object.assign({ footprint_id: id }, c));
              changed = true;
            }
          });
        });
        if (changed) localStorage.setItem(LS_COMMENTS, JSON.stringify(map));
        localStorage.setItem(SEED_KEY + "_c", SEED_VERSION);
      }
      return flatten(map);
    } catch (e) {
      try { localStorage.setItem(LS_COMMENTS + "_corrupt", raw); } catch (e2) {}
      return [];
    }
  }

  function flatten(map) {
    const out = [];
    Object.keys(map).forEach(function (id) {
      (map[id] || []).forEach(function (c) {
        out.push(Object.assign({ footprint_id: c.footprint_id || id }, c));
      });
    });
    return out.sort(function (a, b) {
      /* 非法时间排末尾（老秦 P2-06） */
      return window.WFNet.cmpTime(a.created_at, b.created_at, 1);
    });
  }

  async function addComment(entry) {
    const footprintId = String(entry.footprint_id || "");
    const content = (entry.content || "").trim();
    const nickname = (entry.nickname || "").trim() || "匿名旅人";
    const clientId = entry.client_id || (window.WFNet ? window.WFNet.genId() : "c-" + Date.now());

    if (!footprintId) throw new Error("缺少足迹标识");
    if (!content) throw new Error("写点什么再发");
    if (charLen(content) > 120) throw new Error("评论最多 120 字");

    if (isCloud()) {
      let res;
      try {
        res = await abortable(function (signal) {
          return client.from("comments")
            .insert({ footprint_id: footprintId, nickname: sliceChars(nickname, 16), content: sliceChars(content, 120), client_id: clientId, owner_id: entry.owner_id || curUid() })
            .select().single();
        }, 15000, "发送评论");
      } catch (err) {
        const existed = await findExistingComment(clientId, entry.owner_id);
        if (existed) { dropCache("comments"); return existed; }
        throw err;
      }
      if (res.error) {
        if (res.error.code === "23505" || /duplicate key/i.test(res.error.message || "")) {
          const existed = await findExistingComment(clientId, entry.owner_id);
          if (existed) { dropCache("comments"); return existed; }
        }
        throw res.error;
      }
      window.WFNet.noteSuccess();
      dropCache("comments"); /* 新增评论成功：清评论缓存（老秦 P2-02） */
      return res.data;
    }

    const row = {
      id: "c-local-" + Date.now(),
      footprint_id: footprintId,
      nickname: sliceChars(nickname, 16),
      content: sliceChars(content, 120),
      owner_id: entry.owner_id || null,
      client_id: clientId,
      created_at: new Date().toISOString()
    };

    const raw = localStorage.getItem(LS_COMMENTS);
    let map = {};
    if (raw) {
      try { map = JSON.parse(raw) || {}; }
      catch (e) {
        /* 坏数据先备份再重建（老秦 P2-04） */
        try { localStorage.setItem(LS_COMMENTS + "_corrupt", raw); } catch (e2) {}
        map = {};
      }
    }
    map[footprintId] = map[footprintId] || [];
    /* 幂等：同 client_id 已存在则直接返回 */
    const dup = map[footprintId].find(function (c) { return c.client_id && c.client_id === clientId; });
    if (dup) return dup;
    map[footprintId].push(row);
    try {
      localStorage.setItem(LS_COMMENTS, JSON.stringify(map));
    } catch (err) {
      throw new Error("本地演示空间不足，建议切到云端模式（评论没保存成功）");
    }
    return row;
  }

  async function findExistingComment(clientId, ownerId) {
    /* 只按 client_id 反查；有 owner 时再加 owner 过滤（老秦 P2-01） */
    if (!isCloud() || !clientId) return null;
    try {
      let q = client.from("comments").select("id,footprint_id,nickname,content,created_at,owner_id,client_id")
        .eq("client_id", clientId);
      if (ownerId) q = q.eq("owner_id", ownerId);
      const res = await q.limit(1);
      return res.error ? null : (res.data && res.data[0]) || null;
    } catch (e) { return null; }
  }

  function mergeSeedLikes() {
    const cur = readList(LS_LIKES);
    const seen = new Set(cur.map(function (x) { return String(x.footprint_id) + "|" + x.nickname; }));
    let changed = false;
    DEMO_LIKES.forEach(function (l) {
      const key = String(l.footprint_id) + "|" + l.nickname;
      if (!seen.has(key)) { cur.push(l); seen.add(key); changed = true; }
    });
    if (changed) writeList(LS_LIKES, cur);
  }

  /* ---------- 点赞 / 收藏 / 关注 ---------- */
  function readList(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      return JSON.parse(raw) || [];
    } catch (err) {
      /* 坏数据先备份到 _corrupt，避免下次写入时被悄悄覆盖（老秦 P2-04） */
      try {
        const bad = localStorage.getItem(key);
        if (bad) localStorage.setItem(key + "_corrupt", bad);
      } catch (e2) {}
      return [];
    }
  }

  /* 页面关闭时撤销所有本地视频 objectURL（老秦 P2-05） */
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("beforeunload", function () {
      try { mediaCache.forEach(function (u) { if (u && u.indexOf("blob:") === 0) URL.revokeObjectURL(u); }); } catch (e) {}
    });
  }

  function writeList(key, listArr) {
    try {
      localStorage.setItem(key, JSON.stringify(listArr));
      return true;
    } catch (err) {
      /* 配额超限给出「本地演示空间不足，建议云端模式」提示（老秦 P2-04） */
      throw new Error("本地演示空间不足，建议切到云端模式（或清理浏览器数据后再试）");
    }
  }

  async function allLikes() {
    if (isCloud()) {
      return cloudRead("likes", "读取点赞", async function (signal) {
        const res = await tuneRead(client.from("likes").select("id,footprint_id,nickname,created_at,owner_id").limit(5000), signal);
        if (res.error) throw res.error;
        return res.data || [];
      });
    }
    return readList(LS_LIKES);
  }

  async function allFavorites() {
    if (isCloud()) {
      return cloudRead("favs", "读取收藏", async function (signal) {
        const res = await tuneRead(client.from("favorites").select("id,footprint_id,nickname,created_at,owner_id").limit(5000), signal);
        if (res.error) throw res.error;
        return res.data || [];
      });
    }
    return readList(LS_FAVS);
  }

  async function allFollows() {
    if (isCloud()) {
      return cloudRead("follows", "读取关注", async function (signal) {
        const res = await tuneRead(client.from("follows").select("id,follower,followee,created_at,owner_id").limit(5000), signal);
        if (res.error) throw res.error;
        return res.data || [];
      });
    }
    return readList(LS_FOLLOWS);
  }

  /* ---- 幂等写：on=true 插入（已存在则忽略），on=false 删除 ---- */
  async function setLike(footprintId, nickname, on) {
    const fid = String(footprintId);
    const nick = (nickname || "").trim();
    if (!nick) throw new Error("先登录再点赞");

    if (isCloud()) {
      /* 显式带 owner_id（= 当前登录 uid），与 RLS 口径一致（老秦 P1-02）；超时自动 abort + 回核（老秦 P2-08） */
      const me = curUid();
      if (on) {
        let res;
        try {
          res = await abortable(function () {
            return client.from("likes").upsert({ footprint_id: fid, nickname: nick, owner_id: me }, { onConflict: "footprint_id,nickname", ignoreDuplicates: true });
          }, 15000, "点赞");
        } catch (err) {
          if (isTimeoutErr(err)) {
            const exists = await rowExists(function () { return client.from("likes").select("id").eq("footprint_id", fid).eq("nickname", nick).limit(1); }, "核对点赞");
            if (exists === true) { window.WFNet.noteSuccess(); dropCache("likes"); return { liked: true, verified: true }; }
            if (exists === false) throw new Error("点赞没成功（已核对，服务器上没有），请稍后再试");
            throw window.WFNet.uncertainError("点赞", err);
          }
          throw err;
        }
        if (res.error && !/duplicate/i.test(res.error.message || "")) throw res.error;
        window.WFNet.noteSuccess();
        dropCache("likes"); /* 写成功清对应缓存分区（老秦 P2-02） */
        return { liked: true };
      }
      let res;
      try {
        res = await abortable(function () {
          return client.from("likes").delete().eq("footprint_id", fid).eq("nickname", nick).select("id");
        }, 15000, "取消点赞");
      } catch (err) {
        /* 取消类请求超时：补一次查询核对是否其实已删掉（老秦 P2-08） */
        if (isTimeoutErr(err)) {
          const still = await rowExists(function () { return client.from("likes").select("id").eq("footprint_id", fid).eq("nickname", nick).limit(1); }, "核对取消点赞");
          if (still === false) { window.WFNet.noteSuccess(); dropCache("likes"); return { liked: false, verified: true }; }
          if (still === true) throw new Error("取消点赞没成功（服务器上还在），请稍后再试");
          throw window.WFNet.uncertainError("取消点赞", err);
        }
        throw err;
      }
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error("这条是旧版互动数据（无归属），暂时无法在线撤回；可以刷新看看是否已取消");
      window.WFNet.noteSuccess();
      dropCache("likes");
      return { liked: false };
    }

    const listArr = readList(LS_LIKES);
    const idx = listArr.findIndex(function (x) { return String(x.footprint_id) === fid && x.nickname === nick; });
    if (on) {
      if (idx < 0) {
        listArr.push({ id: "l-" + Date.now() + Math.random().toString(36).slice(2, 6), footprint_id: fid, nickname: nick, created_at: new Date().toISOString() });
        writeList(LS_LIKES, listArr);
      }
      return { liked: true };
    }
    if (idx >= 0) { listArr.splice(idx, 1); writeList(LS_LIKES, listArr); }
    return { liked: false };
  }

  async function setFavorite(footprintId, nickname, on) {
    const fid = String(footprintId);
    const nick = (nickname || "").trim();
    if (!nick) throw new Error("先登录再收藏");

    if (isCloud()) {
      const me = curUid();
      if (on) {
        let res;
        try {
          res = await abortable(function () {
            return client.from("favorites").upsert({ footprint_id: fid, nickname: nick, owner_id: me }, { onConflict: "footprint_id,nickname", ignoreDuplicates: true });
          }, 15000, "收藏");
        } catch (err) {
          if (isTimeoutErr(err)) {
            const exists = await rowExists(function () { return client.from("favorites").select("id").eq("footprint_id", fid).eq("nickname", nick).limit(1); }, "核对收藏");
            if (exists === true) { window.WFNet.noteSuccess(); dropCache("favs"); return { saved: true, verified: true }; }
            if (exists === false) throw new Error("收藏没成功（已核对，服务器上没有），请稍后再试");
            throw window.WFNet.uncertainError("收藏", err);
          }
          throw err;
        }
        if (res.error && !/duplicate/i.test(res.error.message || "")) throw res.error;
        window.WFNet.noteSuccess();
        dropCache("favs");
        return { saved: true };
      }
      let res;
      try {
        res = await abortable(function () {
          return client.from("favorites").delete().eq("footprint_id", fid).eq("nickname", nick).select("id");
        }, 15000, "取消收藏");
      } catch (err) {
        if (isTimeoutErr(err)) {
          const still = await rowExists(function () { return client.from("favorites").select("id").eq("footprint_id", fid).eq("nickname", nick).limit(1); }, "核对取消收藏");
          if (still === false) { window.WFNet.noteSuccess(); dropCache("favs"); return { saved: false, verified: true }; }
          if (still === true) throw new Error("取消收藏没成功（服务器上还在），请稍后再试");
          throw window.WFNet.uncertainError("取消收藏", err);
        }
        throw err;
      }
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error("这条是旧版互动数据（无归属），暂时无法在线撤回；可以刷新看看是否已取消");
      window.WFNet.noteSuccess();
      dropCache("favs");
      return { saved: false };
    }

    const listArr = readList(LS_FAVS);
    const idx = listArr.findIndex(function (x) { return String(x.footprint_id) === fid && x.nickname === nick; });
    if (on) {
      if (idx < 0) {
        listArr.push({ id: "f-" + Date.now() + Math.random().toString(36).slice(2, 6), footprint_id: fid, nickname: nick, created_at: new Date().toISOString() });
        writeList(LS_FAVS, listArr);
      }
      return { saved: true };
    }
    if (idx >= 0) { listArr.splice(idx, 1); writeList(LS_FAVS, listArr); }
    return { saved: false };
  }

  async function setFollow(follower, followee, on) {
    const a = (follower || "").trim();
    const b = (followee || "").trim();
    if (!a) throw new Error("先登录再关注");
    if (!b) throw new Error("缺少要关注的人");
    if (a === b) throw new Error("不能关注自己");

    if (isCloud()) {
      const me = curUid();
      if (on) {
        let res;
        try {
          res = await abortable(function () {
            return client.from("follows").upsert({ follower: a, followee: b, owner_id: me }, { onConflict: "follower,followee", ignoreDuplicates: true });
          }, 15000, "关注");
        } catch (err) {
          if (isTimeoutErr(err)) {
            const exists = await rowExists(function () { return client.from("follows").select("id").eq("follower", a).eq("followee", b).limit(1); }, "核对关注");
            if (exists === true) { window.WFNet.noteSuccess(); dropCache("follows"); return { following: true, verified: true }; }
            if (exists === false) throw new Error("关注没成功（已核对，服务器上没有），请稍后再试");
            throw window.WFNet.uncertainError("关注", err);
          }
          throw err;
        }
        if (res.error && !/duplicate/i.test(res.error.message || "")) throw res.error;
        window.WFNet.noteSuccess();
        dropCache("follows");
        return { following: true };
      }
      let res;
      try {
        res = await abortable(function () {
          return client.from("follows").delete().eq("follower", a).eq("followee", b).select("id");
        }, 15000, "取消关注");
      } catch (err) {
        if (isTimeoutErr(err)) {
          const still = await rowExists(function () { return client.from("follows").select("id").eq("follower", a).eq("followee", b).limit(1); }, "核对取消关注");
          if (still === false) { window.WFNet.noteSuccess(); dropCache("follows"); return { following: false, verified: true }; }
          if (still === true) throw new Error("取消关注没成功（服务器上还在），请稍后再试");
          throw window.WFNet.uncertainError("取消关注", err);
        }
        throw err;
      }
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error("这条是旧版互动数据（无归属），暂时无法在线撤回；可以刷新看看是否已取消");
      window.WFNet.noteSuccess();
      dropCache("follows");
      return { following: false };
    }

    const listArr = readList(LS_FOLLOWS);
    const idx = listArr.findIndex(function (x) { return x.follower === a && x.followee === b; });
    if (on) {
      if (idx < 0) {
        listArr.push({ id: "fo-" + Date.now() + Math.random().toString(36).slice(2, 6), follower: a, followee: b, created_at: new Date().toISOString() });
        writeList(LS_FOLLOWS, listArr);
      }
      return { following: true };
    }
    if (idx >= 0) { listArr.splice(idx, 1); writeList(LS_FOLLOWS, listArr); }
    return { following: false };
  }

  /* 兼容旧调用：toggle（先读后写）——内部走 setX */
  async function toggleLike(footprintId, nickname) {
    const all = await allLikes();
    const on = !all.some(function (x) { return String(x.footprint_id) === String(footprintId) && x.nickname === (nickname || "").trim(); });
    return setLike(footprintId, nickname, on);
  }
  async function toggleFavorite(footprintId, nickname) {
    const all = await allFavorites();
    const on = !all.some(function (x) { return String(x.footprint_id) === String(footprintId) && x.nickname === (nickname || "").trim(); });
    return setFavorite(footprintId, nickname, on);
  }
  async function toggleFollow(follower, followee) {
    const all = await allFollows();
    const a = (follower || "").trim();
    const b = (followee || "").trim();
    const on = !all.some(function (x) { return x.follower === a && x.followee === b; });
    return setFollow(follower, followee, on);
  }

  /* ---------- 删除自己发的东西 ---------- */
  async function removeFootprint(id, requester) {
    const fid = String(id);
    const nick = (requester && requester.nickname) || "";
    const uid = (requester && requester.id) || "";
    const rowHint = requester && requester.row;

    if (isCloud()) {
      if (!uid) throw new Error("请先登录再删除");
      let res;
      try {
        res = await abortable(function () {
          return client.from("footprints").delete().eq("id", fid).eq("owner_id", String(uid)).select("id");
        }, 15000, "删除足迹");
      } catch (err) {
        /* 超时：回核这一行是否其实已经删掉（老秦 P2-08） */
        if (isTimeoutErr(err)) {
          const still = await rowExists(function () { return client.from("footprints").select("id").eq("id", fid).eq("owner_id", String(uid)).limit(1); }, "核对删除足迹");
          if (still === false) res = { data: [{ id: fid }] };
          else if (still === true) throw new Error("删除足迹没成功（已核对，服务器上还在），请稍后再试");
          else throw window.WFNet.uncertainError("删除足迹", err);
        } else throw err;
      }
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error("这条内容不属于你，或已经被删除了");
      window.WFNet.noteSuccess();
      /* 写后清对应缓存分区（老秦 P2-02） */
      dropCache("rows");
      dropCache("comments");
      dropCache("likes");
      dropCache("favs");
      /* best-effort：清评论、清存储（RLS 可能拒绝清理他人评论，不影响删除结果） */
      try { await client.from("comments").delete().eq("footprint_id", fid); } catch (e) {}
      let hint = rowHint;
      if (!hint) {
        try {
          const q = await client.from(cfg.table || "footprints").select("photo_url,video_url").eq("id", fid).maybeSingle();
          hint = q.data;
        } catch (e) {}
      }
      if (hint) {
        const paths = urlsToPaths(hint);
        const cleaned = await removeStoragePaths(paths);
        if (!cleaned) {
          /* 行已删，但 Storage 对象没清掉：稍后自动重试一次，并提示用户（找茬 P2-6） */
          setTimeout(function () { removeStoragePaths(paths, { tries: 1 }); }, 3000);
          if (window.WFUI) window.WFUI.toast("足迹已删除，照片文件还在清理中，稍后可再删一次旧记录");
        }
      }
      return true;
    }

    const rows = readList(LS_KEY);
    const idx = rows.findIndex(function (r) { return String(r.id) === fid; });
    if (idx < 0) throw new Error("这条内容不属于你，或已经被删除了");
    const row = rows[idx];
    const mine = (uid && String(row.owner_id) === String(uid)) || (nick && row.nickname === nick);
    if (!mine) throw new Error("只能删自己发的足迹");

    rows.splice(idx, 1);
    writeList(LS_KEY, rows);

    if (row.media_type === "video" && String(row.video_url || "").indexOf("idb:") === 0) {
      const key = row.video_url.slice(4);
      const oldUrl = mediaCache.get(key);
      if (oldUrl) { try { URL.revokeObjectURL(oldUrl); } catch (e) {} mediaCache.delete(key); /* 释放 objectURL（老秦 P2-05） */ }
      idbDel(key);
    }

    const cRaw = localStorage.getItem(LS_COMMENTS);
    if (cRaw) {
      try {
        const map = JSON.parse(cRaw);
        delete map[fid];
        localStorage.setItem(LS_COMMENTS, JSON.stringify(map));
      } catch (err) { /* 忽略 */ }
    }
    writeList(LS_LIKES, readList(LS_LIKES).filter(function (x) { return String(x.footprint_id) !== fid; }));
    writeList(LS_FAVS, readList(LS_FAVS).filter(function (x) { return String(x.footprint_id) !== fid; }));
    return true;
  }

  async function removeComment(id, requester) {
    const cid = String(id);
    const nick = (requester && requester.nickname) || "";

    if (isCloud()) {
      let res;
      try {
        res = await abortable(function () {
          return client.from("comments").delete().eq("id", cid).select("id");
        }, 15000, "删除评论");
      } catch (err) {
        if (isTimeoutErr(err)) {
          const still = await rowExists(function () { return client.from("comments").select("id").eq("id", cid).limit(1); }, "核对删除评论");
          if (still === false) res = { data: [{ id: cid }] };
          else if (still === true) throw new Error("删除评论没成功（已核对，服务器上还在），请稍后再试");
          else throw window.WFNet.uncertainError("删除评论", err);
        } else throw err;
      }
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error("只能删自己的评论，或它已经被删除了");
      window.WFNet.noteSuccess();
      dropCache("comments");
      return true;
    }

    const raw = localStorage.getItem(LS_COMMENTS);
    if (!raw) return true;
    let map;
    try {
      map = JSON.parse(raw) || {};
    } catch (e) {
      /* 坏数据先备份再返回（老秦 P2-04） */
      try { localStorage.setItem(LS_COMMENTS + "_corrupt", raw); } catch (e2) {}
      return true;
    }
    if (!nick) throw new Error("请先登录再删除评论"); /* 防止昵称为空时误删整串（老秦 P2-04） */
    let removed = false;
    Object.keys(map).forEach(function (fid) {
      map[fid] = (map[fid] || []).filter(function (c) {
        if (String(c.id) === cid && c.nickname === nick) { removed = true; return false; }
        return true;
      });
    });
    if (!removed) throw new Error("只能删自己的评论");
    try { localStorage.setItem(LS_COMMENTS, JSON.stringify(map)); } catch (e) { throw new Error("本地演示空间不足，建议切到云端模式（评论没删成）"); }
    return true;
  }

  /* ---------- 统计 ---------- */
  function statsFromRows(rows) {
    const listArr = rows || [];
    const travelers = new Set();
    const byLandmark = {};
    const customPlaces = new Set();
    let photos = 0;

    listArr.forEach(function (r) {
      if (r.nickname) travelers.add(r.nickname);
      /* 「真实留影」= 照片（视频的封面帧不计入，老秦 P2-07） */
      if (r.media_type !== "video" && r.photo_url) photos += 1;
      byLandmark[r.landmark_id] = (byLandmark[r.landmark_id] || 0) + 1;
      if (r.kind === "custom" && r.place_name) customPlaces.add(r.place_name.trim());
    });

    return {
      total: listArr.length,
      photos: photos,
      videos: listArr.filter(function (r) { return r.media_type === "video"; }).length,
      travelers: travelers.size,
      customPlaces: customPlaces.size,
      byLandmark: byLandmark
    };
  }

  async function stats() {
    return statsFromRows(await list());
  }

  /* ---------- 图片压缩（含 >1.2MB 自动二次降质） ---------- */
  function compressOnce(file, maxSize, quality) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("没有选择照片"));
      if (!/^image\//.test(file.type)) return reject(new Error("请选择图片文件"));
      if (file.size > 20 * 1024 * 1024) return reject(new Error("照片太大了，请选择 20MB 以内的图片"));

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = function () {
        URL.revokeObjectURL(objectUrl);
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          function (blob) {
            if (blob) resolve({ blob: blob, w: w, h: h });
            else reject(new Error("照片处理失败，请换一张试试"));
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("照片读取失败，请换一张试试（HEIC 请先导出为 JPG）"));
      };
      img.src = objectUrl;
    });
  }

  async function prepareImage(file, maxSize, quality) {
    const ms = maxSize || cfg.maxImageSize || 1440;
    const q = quality || 0.82;
    const first = await compressOnce(file, ms, q);
    let out = first;
    if (first.blob.size > 1.2 * 1024 * 1024 && q > 0.7) {
      try {
        const second = await compressOnce(file, ms, 0.7);
        if (second.blob.size < first.blob.size) out = second;
      } catch (e) { /* 保留第一次结果 */ }
    }
    return { blob: out.blob, w: out.w, h: out.h, origSize: file.size, size: out.blob.size };
  }

  function blobToDataURL(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error("照片读取失败")); };
      reader.readAsDataURL(blob);
    });
  }

  /* ============================================================
     消息 API（profiles / messages）· 云端 + 本地 wf_messages_v1
     ============================================================ */
  function localProfiles() {
    const users = readList(LS_USERS);
    return users.map(function (u) {
      return { id: u.id, nickname: u.nickname, updated_at: u.created_at || new Date(0).toISOString() };
    });
  }

  async function ensureProfile(user) {
    if (!user || !user.id) return null;
    const nickname = sliceChars(String(user.nickname || "").trim(), 16);
    if (!nickname) return null;
    if (!isCloud()) return { id: user.id, nickname: nickname };
    try {
      const res = await window.WFNet.timeout(
        client.from("profiles").upsert({ id: user.id, nickname: nickname }, { onConflict: "id" }).select().single(),
        12000, "同步昵称"
      );
      if (res.error) { console.warn("[profile] upsert 失败", res.error.message || res.error); return null; }
      return res.data;
    } catch (err) {
      console.warn("[profile] upsert 异常", err && err.message);
      return null;
    }
  }

  async function listProfiles() {
    if (isCloud()) {
      const res = await window.WFNet.retry(function () {
        return window.WFNet.timeout(
          function (signal) {
            return tuneRead(
              client.from("profiles").select("id,nickname,updated_at").order("updated_at", { ascending: false }).limit(500),
              signal
            );
          },
          12000, "读取旅人资料"
        );
      }, { retries: 2 });
      if (res.error) throw res.error;
      return res.data || [];
    }
    return localProfiles();
  }

  function readLocalMessages() {
    return readList(LS_MSG);
  }
  function writeLocalMessages(listArr, opts) {
    /* 最多保留最近 500 条防撑爆；被截断时告知调用方（老秦 P2-21） */
    const trimmed = listArr.length > 500 ? listArr.slice(listArr.length - 500) : listArr;
    writeList(LS_MSG, trimmed);
    if (opts && typeof opts.onTrim === "function" && listArr.length > 500) opts.onTrim(listArr.length - 500);
    return trimmed;
  }

  async function allMessages(uid) {
    if (!uid) return [];
    if (isCloud()) {
      const res = await window.WFNet.retry(function () {
        return window.WFNet.timeout(
          client.from("messages")
            .select("id,client_id,sender_id,receiver_id,sender_nickname,receiver_nickname,content,created_at,read_at")
            .or("sender_id.eq." + uid + ",receiver_id.eq." + uid)
            .order("created_at", { ascending: false })
            .limit(300),
          8000, "读取消息"
        );
      }, { retries: 2 });
      if (res.error) throw res.error;
      return res.data || [];
    }
    return readLocalMessages()
      .filter(function (m) { return m.sender_id === uid || m.receiver_id === uid; })
      .sort(function (a, b) { return window.WFNet.cmpTime(a.created_at, b.created_at, -1); })
      .slice(0, 300);
  }

  /* 单个会话：返回按时间升序的数组；before 为最早一条 created_at 时加载更早 */
  async function conversationMessages(uid, peerId, opts) {
    opts = opts || {};
    const limit = opts.limit || 30;
    if (!uid || !peerId) return [];
    if (isCloud()) {
      const res = await window.WFNet.retry(function () {
        /* builder 在每次重试时重新构造（老秦 P2-09） */
        let q = client.from("messages")
          .select("id,client_id,sender_id,receiver_id,sender_nickname,receiver_nickname,content,created_at,read_at")
          .or("and(sender_id.eq." + uid + ",receiver_id.eq." + peerId + "),and(sender_id.eq." + peerId + ",receiver_id.eq." + uid + ")");
        if (opts.before) q = q.lt("created_at", opts.before);
        q = q.order("created_at", { ascending: false }).limit(limit);
        return window.WFNet.timeout(q, 8000, "读取对话");
      }, { retries: 2 });
      if (res.error) throw res.error;
      return (res.data || []).slice().reverse();
    }
    let arr = readLocalMessages()
      .filter(function (m) {
        return (m.sender_id === uid && m.receiver_id === peerId) || (m.sender_id === peerId && m.receiver_id === uid);
      })
      .sort(function (a, b) { return window.WFNet.cmpTime(a.created_at, b.created_at, 1); });
    if (opts.before) {
      const t = new Date(opts.before).getTime();
      arr = arr.filter(function (m) { return new Date(m.created_at).getTime() < t; });
    }
    return arr.slice(-limit);
  }

  async function sendMessage(msg) {
    const payload = {
      client_id: msg.clientId || msg.client_id || (window.WFNet ? window.WFNet.genId() : "c-" + Date.now()),
      sender_id: msg.senderId,
      receiver_id: msg.receiverId,
      sender_nickname: sliceChars(String(msg.senderNickname || ""), 16),
      receiver_nickname: sliceChars(String(msg.receiverNickname || ""), 16),
      content: sliceChars(String(msg.content || "").trim(), 500)
    };
    if (!payload.content) throw new Error("写点什么再发");
    if (payload.sender_id === payload.receiver_id) throw new Error("不能给自己发消息");

    if (isCloud()) {
      let res;
      try {
        res = await window.WFNet.timeout(
          client.from("messages").insert(payload)
            .select("id,client_id,sender_id,receiver_id,sender_nickname,receiver_nickname,content,created_at,read_at").single(),
          15000, "发送消息"
        );
      } catch (err) {
        const existed = await findExistingMessage(payload.sender_id, payload.client_id);
        if (existed) { window.WFNet.noteSuccess(); return existed; }
        throw err;
      }
      if (res.error) {
        if (res.error.code === "23505" || /duplicate key/i.test(res.error.message || "")) {
          const existed = await findExistingMessage(payload.sender_id, payload.client_id);
          if (existed) return existed;
        }
        throw res.error;
      }
      window.WFNet.noteSuccess();
      return res.data;
    }

    const listArr = readLocalMessages();
    const dup = listArr.find(function (m) { return m.sender_id === payload.sender_id && m.client_id === payload.client_id; });
    if (dup) return dup;
    const row = Object.assign({ id: "lm-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6), read_at: null, created_at: new Date().toISOString() }, payload);
    listArr.push(row);
    writeLocalMessages(listArr, {
      onTrim: function () {
        /* 本地 500 条截断提示（老秦 P2-21） */
        if (window.WFUI && window.WFUI.toast) window.WFUI.toast("本地演示仅保留最近 500 条，接云端可保存全部");
      }
    });
    return row;
  }

  async function findExistingMessage(senderId, clientId) {
    if (!isCloud()) return null;
    try {
      const res = await window.WFNet.timeout(
        client.from("messages").select("id,client_id,sender_id,receiver_id,sender_nickname,receiver_nickname,content,created_at,read_at")
          .eq("sender_id", senderId).eq("client_id", clientId).limit(1),
        8000, "核对消息"
      );
      return res.error ? null : (res.data && res.data[0]) || null;
    } catch (e) { return null; }
  }

  async function markConversationRead(uid, peerId) {
    if (!uid || !peerId) return 0;
    if (isCloud()) {
      const res = await window.WFNet.timeout(
        client.from("messages").update({ read_at: new Date().toISOString() })
          .eq("receiver_id", uid).eq("sender_id", peerId).is("read_at", null).select("id"),
        15000, "标记已读"
      );
      if (res.error) throw res.error;
      window.WFNet.noteSuccess();
      return (res.data || []).length;
    }
    const listArr = readLocalMessages();
    let n = 0;
    listArr.forEach(function (m) {
      if (m.receiver_id === uid && m.sender_id === peerId && !m.read_at) { m.read_at = new Date().toISOString(); n += 1; }
    });
    if (n) writeLocalMessages(listArr);
    return n;
  }

  async function unreadCount(uid) {
    if (!uid) return 0;
    if (isCloud()) {
      const res = await window.WFNet.timeout(
        client.from("messages").select("id", { count: "exact", head: true }).eq("receiver_id", uid).is("read_at", null).retry(false),
        8000, "未读消息"
      );
      if (res.error) throw res.error;
      return res.count || 0;
    }
    return readLocalMessages().filter(function (m) { return m.receiver_id === uid && !m.read_at; }).length;
  }

  /* ---------- v2.3 实时订阅：footprints 表 INSERT / DELETE ----------
     仅云端模式生效（supabase.channel('wf:ticker').on('postgres_changes')）；
     本地演示模式 / 无实时能力：静默 no-op，通过 onStatus("DISABLED") 告知上层，不报错、不打扰。
     返回取消订阅函数（内部 removeChannel）。 */
  function subscribeFootprints(handlers) {
    handlers = handlers || {};
    var noop = function () {};
    var onInsert = typeof handlers.onInsert === "function" ? handlers.onInsert : noop;
    var onDelete = typeof handlers.onDelete === "function" ? handlers.onDelete : noop;
    var onStatus = typeof handlers.onStatus === "function" ? handlers.onStatus : noop;
    if (!isCloud() || !client) {
      try { onStatus("DISABLED"); } catch (e) {}
      return noop;
    }
    if (window.WFNet && typeof window.WFNet.subscribeTable === "function") {
      return window.WFNet.subscribeTable({
        channel: "wf:ticker",
        schema: "public",
        table: (cfg && cfg.table) || "footprints",
        onInsert: onInsert,
        onDelete: onDelete,
        onStatus: onStatus
      });
    }
    try { onStatus("DISABLED"); } catch (e) {}
    return noop;
  }

  /* ---------- v2.4 实时私信：messages 表 INSERT / UPDATE（v2.5 增已读回执） ----------
     仅云端模式生效：走 supabase.channel('wf:messages:<uid>').on('postgres_changes')（WFSB 已登录 client，频道自带登录态 JWT）；
     RLS（auth.uid() = sender_id or auth.uid() = receiver_id）保证只收到自己参与的私信，回调前再按 uid 过滤一遍（不信任 payload）；
     本地演示 / 未登录 / 无实时能力：静默 no-op，onStatus("DISABLED")，返回退订函数。 */
  function subscribeMessages(handlers) {
    handlers = handlers || {};
    var noop = function () {};
    var onInsert = typeof handlers.onInsert === "function" ? handlers.onInsert : noop;
    var onUpdate = typeof handlers.onUpdate === "function" ? handlers.onUpdate : noop;
    var onDelete = typeof handlers.onDelete === "function" ? handlers.onDelete : noop;
    var onStatus = typeof handlers.onStatus === "function" ? handlers.onStatus : noop;
    var uid = handlers.uid != null && handlers.uid !== "" ? String(handlers.uid) : (curUid() || "");
    if (!isCloud() || !client || !uid || !(window.WFNet && typeof window.WFNet.subscribeTable === "function")) {
      try { onStatus("DISABLED"); } catch (e) {}
      return noop;
    }
    var mine = function (row) {
      if (!row || typeof row !== "object") return false;
      return String(row.receiver_id || "") === uid || String(row.sender_id || "") === uid;
    };
    return window.WFNet.subscribeTable({
      channel: "wf:messages:" + uid,
      schema: "public",
      table: "messages",
      onInsert: function (row) { if (mine(row)) onInsert(row); },
      /* v2.5：UPDATE（已读回执 read_at 等）同样过滤后再回调 */
      onUpdate: typeof handlers.onUpdate === "function" ? function (row) { if (mine(row)) onUpdate(row); } : undefined,
      onDelete: typeof handlers.onDelete === "function" ? function (row) { if (mine(row)) onDelete(row); } : undefined,
      onStatus: onStatus
    });
  }

  /* ---------- v2.5 此刻在线：Supabase Realtime Presence（channel "wf:online"） ----------
     云端模式：key = 当前登录 uid；未登录用随机 tab id（sessionStorage 持久，同一标签页刷新不变）；
     state = { nick: 当前昵称或 "旅人", at: Date.now() }；透传 onSync(count) / onStatus(status)。
     本地演示 / 无实时能力：onStatus("DISABLED") 并返回 no-op。 */
  function tabPresenceId() {
    try {
      var k = "wf_presence_tab";
      var v = sessionStorage.getItem(k);
      if (!v) {
        v = "tab-" + (window.WFNet && window.WFNet.genId ? window.WFNet.genId() : (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8)));
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) {
      return "tab-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    }
  }
  function subscribePresence(handlers) {
    handlers = handlers || {};
    var noop = function () {};
    var onSync = typeof handlers.onSync === "function" ? handlers.onSync : noop;
    var onStatus = typeof handlers.onStatus === "function" ? handlers.onStatus : noop;
    if (!isCloud() || !(window.WFNet && typeof window.WFNet.subscribePresence === "function")) {
      try { onStatus("DISABLED"); } catch (e) {}
      return noop;
    }
    var uid = curUid();
    var key = uid || tabPresenceId();
    var nick = "";
    try {
      var u = window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
      nick = u && u.nickname ? String(u.nickname).trim() : "";
    } catch (e) {}
    if (!nick) { try { nick = String(localStorage.getItem("wf_nickname") || "").trim(); } catch (e) {} }
    return window.WFNet.subscribePresence({
      channel: "wf:online",
      key: key,
      state: { nick: nick || "旅人", at: Date.now() },
      onSync: function (count) { try { onSync(count); } catch (e) {} },
      onStatus: function (st, err) { try { onStatus(st, err || null); } catch (e) {} }
    });
  }

  return {
    init: init,
    list: list,
    subscribeFootprints: subscribeFootprints,
    subscribeMessages: subscribeMessages,
    subscribePresence: subscribePresence,
    add: add,
    allComments: allComments,
    addComment: addComment,
    allLikes: allLikes,
    allFavorites: allFavorites,
    allFollows: allFollows,
    setLike: setLike,
    setFavorite: setFavorite,
    setFollow: setFollow,
    toggleLike: toggleLike,
    toggleFavorite: toggleFavorite,
    toggleFollow: toggleFollow,
    removeFootprint: removeFootprint,
    removeComment: removeComment,
    hydrateVideos: hydrateVideos,
    MAX_VIDEO: MAX_VIDEO,
    stats: stats,
    statsFromRows: statsFromRows,
    prepareImage: prepareImage,
    mode: mode,
    reason: reason,
    isCloud: isCloud,
    staleInfo: staleInfo,
    clearStale: clearStale,
    ensureProfile: ensureProfile,
    listProfiles: listProfiles,
    allMessages: allMessages,
    conversationMessages: conversationMessages,
    sendMessage: sendMessage,
    markConversationRead: markConversationRead,
    unreadCount: unreadCount
  };
})();