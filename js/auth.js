/* ============================================================
   账号 · js/auth.js（v2）
   ------------------------------------------------------------
   · 复用 window.WFSB 单例（js/client.js），不再自行 createClient
   · 本地模式（localStorage 加盐散列）与云端模式（Supabase Auth）双轨
   · 注册需确认邮箱（确认面板 + 60s 重发冷却）、找回密码 / 重置密码
   · 登录注册按钮锁、错误中文映射、所有请求带超时
   · 退出立即生效（本地先清状态，云端 signOut 最多等 3 秒）
   · 导出：WFAuth.ready / init / mode / user / isIn / open / close /
           signOut / onChange / token / errText
   ============================================================ */
window.WFAuth = (function () {
  "use strict";

  const USERS_KEY = "wf_users_v1";
  const SESSION_KEY = "wf_session_v1";
  const NICK_KEY = "wf_nickname";
  const RESET_FLAG = "wf_reset_pending";

  const cfg = window.APP_CONFIG || {};

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }
  let mode = "local";
  let sb = null;
  let session = null;
  let isAdmin = false;        /* v2.9：仅 rpc('is_admin') 返回 true 时为 true，登出即重置 */
  let adminProbedFor = null;  /* 已核对过站长身份的会话 id，避免重复请求 */
  const listeners = [];
  let tab = "in";
  let busy = false;
  let modalBuilt = false;
  let readyResolve = null;
  let readyDone = false;
  const ready = new Promise(function (resolve) { readyResolve = resolve; });

  /* ---------------- 小工具 ---------------- */
  function $(sel) { return document.querySelector(sel); }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function withTimeout(p, ms, label) {
    if (window.WFNet && window.WFNet.timeout) return window.WFNet.timeout(p, ms, label);
    return Promise.race([
      Promise.resolve(p),
      new Promise(function (_, rej) {
        setTimeout(function () { const e = new Error("请求超时" + (label ? "：" + label : "")); e.isTimeout = true; rej(e); }, ms || 8000);
      })
    ]);
  }

  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 忽略 */ }
  }
  function uid() { return "u_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  async function hash(text) {
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      }
    } catch (err) { /* 走兜底 */ }
    let h1 = 0x811c9dc5, h2 = 0xc2b2ae35;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = (h1 ^ c) * 16777619 >>> 0;
      h2 = (h2 + c * 31) >>> 0;
    }
    return h1.toString(16) + h2.toString(16);
  }

  function toast(msg) {
    if (window.WFUI && window.WFUI.toast) { window.WFUI.toast(msg); return; }
    let el = $("#authToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "authToast";
      el.className = "auth-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("is-show"); }, 2400);
  }

  function errText(err, ctx) {
    const m = String((err && (err.message || err.error_description || err.error || err)) || "");
    const code = err && err.code ? String(err.code) : "";
    if (ctx === "local") return m || "出了点问题，再试一次";
    if (/Invalid login credentials/i.test(m)) return "邮箱或密码不对，再试一次";
    if (/Email not confirmed/i.test(m)) return "邮箱还没确认，先去收件箱点一下确认链接";
    if (/already registered|already been registered|User already registered/i.test(m)) return "这个邮箱已经注册过了，直接登录就行";
    if (/Password should be at least|password.*6/i.test(m)) return "密码至少 6 位";
    if (/rate limit|too many|429/i.test(m) || code === "over_email_send_rate_limit") return "试得太频繁了，等一分钟再来";
    if (/Unable to validate email|invalid.*email|Invalid email/i.test(m)) return "邮箱格式看着不太对，检查一下";
    if (/same.*old password|should be different/i.test(m)) return "新密码不能和旧密码一样";
    if (/Email link is invalid or has expired|invalid.*token|otp_expired/i.test(m)) return "链接过期或已失效，重新发一封吧";
    if (/Signups not allowed/i.test(m)) return "站内暂时关闭了新注册";
    if (/Failed to fetch|NetworkError|Load failed|fetch failed|timeout|timed out/i.test(m) || (err && err.isTimeout)) return "网络开小差了，检查网络后再试";
    if (/JWT|not authenticated|permission denied/i.test(m)) return "登录可能过期了，请重新登录";
    return m || "出了点问题，再试一次";
  }

  /* ---------------- 会话 ---------------- */
  function setSession(next, silent) {
    const prevId = session ? session.id : null;
    /* v2.9 找茬：换号（含跨标签页/回页签发现会话换人）时先清掉上一位的站长标记，避免入口串号闪现 */
    if (prevId !== (next ? next.id : null)) {
      isAdmin = false;
      adminProbedFor = null;
    }
    session = next;
    if (next) localStorage.setItem(NICK_KEY, next.nickname || "");
    else localStorage.removeItem(NICK_KEY);

    syncUI();
    if (!silent) {
      listeners.forEach(function (fn) {
        try { fn(session); } catch (err) { /* 忽略单个页面异常 */ }
      });
    }
    /* 登录态变化通知未读红点（inbox.js） */
    if (window.WFInbox && typeof window.WFInbox.onAuth === "function") {
      try { window.WFInbox.onAuth(session); } catch (e) {}
    }
    /* 登录后把 uid<->昵称 同步到 profiles（失败不阻塞） */
    if (next && window.WFStore && typeof window.WFStore.ensureProfile === "function") {
      window.WFStore.ensureProfile(next).catch(function () {});
    }
    /* 跨标签页登录态变化 */
    if (prevId !== (next ? next.id : null)) {
      try { localStorage.setItem("wf_auth_tick", String(Date.now())); } catch (e) {}
    }
  }

  function user() { return session; }
  function isIn() { return !!session; }

  async function token() {
    if (mode !== "cloud" || !sb) return null;
    try {
      const res = await withTimeout(sb.auth.getSession(), 4000, "读取登录状态");
      return (res.data && res.data.session && res.data.session.access_token) || null;
    } catch (e) { return null; }
  }

  /* ---------------- 本地账号 ---------------- */
  function localUsers() { return readJSON(USERS_KEY, []); }
  function saveLocalUsers(list) { writeJSON(USERS_KEY, list); }

  async function localSignUp(input) {
    const users = localUsers();
    const nick = input.nickname.trim();
    const email = input.email.trim().toLowerCase();
    if (users.some(function (u) { return u.nickname.toLowerCase() === nick.toLowerCase(); })) throw new Error("这个昵称已经有人用了，换一个吧");
    if (users.some(function (u) { return u.email === email; })) throw new Error("这个邮箱已经注册过了，直接登录就行");
    const salt = Math.random().toString(36).slice(2, 10);
    const pass = await hash(salt + input.password);
    const record = { id: uid(), nickname: nick, email: email, salt: salt, pass: pass, created_at: new Date().toISOString() };
    users.push(record);
    saveLocalUsers(users);
    return { id: record.id, nickname: record.nickname, email: record.email };
  }

  async function localSignIn(input) {
    const users = localUsers();
    const email = input.email.trim().toLowerCase();
    const record = users.find(function (u) { return u.email === email; });
    if (!record) throw new Error("没有找到这个邮箱注册的账号");
    const pass = await hash(record.salt + input.password);
    if (pass !== record.pass) throw new Error("密码不对，再试一次");
    return { id: record.id, nickname: record.nickname, email: record.email };
  }

  /* ---------------- 云端账号 ---------------- */
  function cloudNick(u) {
    const raw = (u.user_metadata && u.user_metadata.nickname) || String(u.email || "").split("@")[0] || "旅人";
    return (Array.from(String(raw).trim()).slice(0, 16).join("") || "旅人");
  }

  function sessionFromUser(u) {
    return { id: u.id, email: u.email || "", nickname: cloudNick(u) };
  }

  function confirmRedirectUrl() {
    if (location.protocol === "file:") return undefined;
    try { return new URL("index.html?auth=confirmed", location.href).href; }
    catch (e) { return location.origin + "/index.html?auth=confirmed"; }
  }

  async function cloudSignUp(input) {
    const res = await withTimeout(sb.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { data: { nickname: input.nickname.trim() }, emailRedirectTo: confirmRedirectUrl() }
    }), 12000, "注册");
    if (res.error) throw res.error;
    const u = res.data && res.data.user;
    if (res.data && res.data.session && u) return { kind: "in", session: sessionFromUser(u) };
    return { kind: "confirm", email: input.email.trim(), userId: u ? u.id : "" };
  }

  async function cloudSignIn(input) {
    const res = await withTimeout(sb.auth.signInWithPassword({ email: input.email.trim(), password: input.password }), 12000, "登录");
    if (res.error) throw res.error;
    const s = res.data && res.data.session;
    const u = (res.data && res.data.user) || (s && s.user);
    if (!s || !u) throw new Error("登录没有返回会话，再试一次");
    return sessionFromUser(u);
  }

  /* ---------------- 弹窗 DOM ---------------- */
  function ensureModal() {
    if (modalBuilt) return;
    modalBuilt = true;

    const html =
      '<div class="auth-mask" id="authMask" hidden>' +
      '<div class="auth-card" role="dialog" aria-modal="true" aria-labelledby="authTitle">' +
      '<button class="auth-close" type="button" data-auth-close aria-label="关闭">×</button>' +

      /* 主面板：登录 / 注册 / 忘记密码 */
      '<div class="auth-panel" data-panel="main">' +
      '<p class="auth-eyebrow" id="authEyebrow">WELCOME BACK</p>' +
      '<h2 id="authTitle">登录之后，你的足迹才跟着你</h2>' +
      '<p class="auth-sub" id="authSub">换个页面、换台电脑，用自己的名字继续往下走。</p>' +
      '<div class="auth-tabs" role="tablist">' +
      '<button type="button" data-auth-tab="in" class="is-active" role="tab">登录</button>' +
      '<button type="button" data-auth-tab="up" role="tab">注册</button>' +
      "</div>" +
      '<form id="authForm" novalidate>' +
      '<label class="auth-field" data-only="up" hidden><span>昵称</span>' +
      '<input id="authNick" type="text" maxlength="16" placeholder="2–16 个字，别人会看到" autocomplete="nickname" /></label>' +
      '<label class="auth-field"><span>邮箱</span>' +
      '<input id="authEmail" type="email" placeholder="you@example.com" autocomplete="email" /></label>' +
      '<label class="auth-field"><span>密码</span>' +
      '<input id="authPass" type="password" placeholder="至少 6 位" autocomplete="current-password" /></label>' +
      '<label class="auth-field" data-only="up" hidden><span>确认密码</span>' +
      '<input id="authPass2" type="password" placeholder="再输一次" autocomplete="new-password" /></label>' +
      '<p class="auth-err" id="authErr" role="alert" hidden></p>' +
      '<button class="btn btn-primary btn-block" type="submit" id="authSubmit">登录</button>' +
      "</form>" +
      '<p class="auth-note" id="authNote"></p>' +
      '<p class="auth-switch" id="authSwitch"></p>' +
      "</div>" +

      /* 确认邮箱面板 */
      '<div class="auth-panel" data-panel="confirm" hidden>' +
      '<p class="auth-eyebrow">ONE MORE STEP</p>' +
      '<h2>去邮箱点一下确认链接</h2>' +
      '<p class="auth-sub">确认信已经发到 <b id="authConfirmEmail"></b>。点开链接后再回来登录，你的足迹才会挂在这个名字下面。</p>' +
      '<p class="auth-note" id="authConfirmHint"></p>' +
      '<p class="auth-err" id="authConfirmErr" role="alert" hidden></p>' +
      '<button class="btn btn-primary btn-block" type="button" id="authResend">重新发送确认邮件</button>' +
      '<p class="auth-switch"><button type="button" id="authConfirmDone">我已经确认了，去登录</button></p>' +
      "</div>" +

      /* 忘记密码面板（演示站已停用邮件发送，只做说明，不再调用发信接口） */
      '<div class="auth-panel" data-panel="forgot" hidden>' +
      '<p class="auth-eyebrow">FORGOT PASSWORD</p>' +
      '<h2>找回密码</h2>' +
      '<p class="auth-sub">演示站暂未开放邮件找回密码。忘了密码的话，换一个邮箱重新注册一个账号就行（演示账号密码向作者索取）。</p>' +
      '<p class="auth-note" id="forgotNote"></p>' +
      '<p class="auth-err" id="forgotErr" role="alert" hidden></p>' +
      '<p class="auth-switch"><button type="button" class="btn btn-primary btn-block" data-panel-go="main">我知道了，回去登录</button></p>' +
      "</div>" +

      /* 重置密码面板 */
      '<div class="auth-panel" data-panel="reset" hidden>' +
      '<p class="auth-eyebrow">SET NEW PASSWORD</p>' +
      '<h2>换一个新密码</h2>' +
      '<p class="auth-sub">新密码至少 6 位。改好之后就可以用新密码登录了。</p>' +
      '<form id="resetForm" novalidate>' +
      '<label class="auth-field"><span>新密码</span>' +
      '<input id="resetPass" type="password" placeholder="至少 6 位" autocomplete="new-password" /></label>' +
      '<label class="auth-field"><span>确认新密码</span>' +
      '<input id="resetPass2" type="password" placeholder="再输一次" autocomplete="new-password" /></label>' +
      '<p class="auth-err" id="resetErr" role="alert" hidden></p>' +
      '<button class="btn btn-primary btn-block" type="submit" id="resetSubmit">保存新密码</button>' +
      "</form>" +
      '<p class="auth-switch"><button type="button" data-auth-close>先不改了，稍后再说</button></p>' +
      "</div>" +

      "</div></div>";

    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    const mask = wrap.firstChild;
    document.body.appendChild(mask);

    mask.addEventListener("click", function (e) {
      if (e.target === mask || e.target.closest("[data-auth-close]")) close();
    });
    mask.querySelectorAll("[data-auth-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { switchTab(btn.getAttribute("data-auth-tab")); });
    });
    mask.querySelectorAll("[data-panel-go]").forEach(function (btn) {
      btn.addEventListener("click", function () { showPanel(btn.getAttribute("data-panel-go")); });
    });

    $("#authForm").addEventListener("submit", onSubmit);
    $("#resetForm").addEventListener("submit", onReset);
    $("#authResend").addEventListener("click", onResend);
    $("#authConfirmDone").addEventListener("click", function () {
      showPanel("main");
      switchTab("in");
      var em = $("#authEmail");
      if (em) { em.value = ($("#authConfirmEmail").textContent || "").trim(); em.focus(); }
      var note = $("#authNote");
      if (note) note.innerHTML = "确认好了？输入密码登录吧。";
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mask.hidden) close();
    });

    if (window.WFUI && window.WFUI.trapFocus) window.WFUI.trapFocus(mask);
  }

  function showPanel(name) {
    const mask = $("#authMask");
    if (!mask) return;
    mask.querySelectorAll(".auth-panel").forEach(function (p) {
      p.hidden = p.getAttribute("data-panel") !== name;
    });
    if (name === "confirm") {
      const hint = $("#authConfirmHint");
      if (hint) {
        hint.innerHTML = "没收到？先看看垃圾箱；确认信可能在路上，等 1–2 分钟再试。";
        hint.hidden = false;
      }
      const e = $("#authConfirmErr"); if (e) e.hidden = true;
      updateResendCooldown();
    }
    if (name === "forgot") {
      const note = $("#forgotNote");
      if (note) {
        note.innerHTML = mode === "cloud"
          ? "提示：演示账号的密码向作者索取；也可以直接注册一个新账号。"
          : "本地演示模式：账号只存在这台电脑的浏览器里，重新注册一个即可。";
      }
      const err = $("#forgotErr"); if (err) err.hidden = true;
    }
    if (name === "reset") {
      const err = $("#resetErr"); if (err) err.hidden = true;
    }
  }

  function switchTab(next) {
    tab = next;
    const mask = $("#authMask");
    if (!mask) return;
    mask.querySelectorAll("[data-auth-tab]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-auth-tab") === next);
    });
    mask.querySelectorAll('[data-only="up"]').forEach(function (el) {
      el.hidden = next !== "up";
    });
    var nick = $("#authNick");
    if (nick) nick.required = next === "up";
    var pass2 = $("#authPass2");
    if (pass2) pass2.required = next === "up";

    if (next === "up") {
      $("#authEyebrow").textContent = "JOIN THE MAP";
      $("#authTitle").textContent = "注册一个名字，开始留足迹";
      $("#authSub").textContent = "注册之后，你发的每条足迹都会挂在这个名字下面。";
      $("#authSubmit").textContent = "注册并登录";
      $("#authPass").setAttribute("autocomplete", "new-password");
      $("#authPass").setAttribute("placeholder", "至少 6 位");
      $("#authSwitch").innerHTML = '已经有账号了？<button type="button" data-auth-go="in">直接登录</button>';
    } else {
      $("#authEyebrow").textContent = "WELCOME BACK";
      $("#authTitle").textContent = "登录之后，你的足迹才跟着你";
      $("#authSub").textContent = "换个页面、换台电脑，用自己的名字继续往下走。";
      $("#authSubmit").textContent = "登录";
      $("#authPass").setAttribute("autocomplete", "current-password");
      $("#authPass").setAttribute("placeholder", "至少 6 位");
      $("#authSwitch").innerHTML =
        '还没有账号？<button type="button" data-auth-go="up">花一分钟注册</button>' +
        (mode === "cloud" ? ' · <button type="button" data-auth-go="forgot">忘记密码？</button>' : "");
    }

    $("#authSwitch").querySelectorAll("[data-auth-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var go = b.getAttribute("data-auth-go");
        if (go === "forgot") { showPanel("forgot"); }
        else switchTab(go);
      });
    });

    $("#authErr").hidden = true;

    const note = $("#authNote");
    if (note) {
      if (mode === "cloud") {
        note.innerHTML = "云端模式：账号由 <b>Supabase Auth</b> 保存，注册完直接登录，换台设备也能用同一个账号。";
      } else {
        note.innerHTML = "本地演示模式：账号只保存在<b>这台电脑的浏览器</b>里，换个设备就登录不了。想多人共享，按 README 第二节接上 Supabase。";
      }
    }
  }

  function open(which, opts) {
    opts = opts || {};
    if (isIn() && which !== "reset") return;
    ensureModal();
    const mask = $("#authMask");
    if (which === "forgot" || which === "reset" || which === "confirm") {
      showPanel(which);
    } else {
      showPanel("main");
      switchTab(which || "in");
    }
    if (opts.email && which !== "forgot" && which !== "reset") {
      var em = $("#authEmail");
      if (em) em.value = opts.email;
    }
    const wasHidden = mask.hidden;
    mask.hidden = false;
    if (wasHidden) lockBody();
    setTimeout(function () {
      var first = null;
      if (which === "reset") first = $("#resetPass");
      else if (which === "forgot") first = mask.querySelector('[data-panel="forgot"] [data-panel-go="main"]');
      else if (which === "confirm") first = $("#authResend");
      else first = tab === "up" ? $("#authNick") : $("#authEmail");
      if (first) first.focus();
    }, 60);
  }

  function close() {
    const mask = $("#authMask");
    if (!mask) return;
    const wasOpen = !mask.hidden;
    mask.hidden = true;
    if (wasOpen) unlockBody();
    var f = $("#authForm"); if (f) f.reset();
    ["authErr", "forgotErr", "resetErr", "authConfirmErr"].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.hidden = true;
    });
  }

  function lockBtn(btn, text) {
    if (!btn) return;
    btn.disabled = true;
    btn.dataset.label = btn.textContent;
    btn.textContent = text;
  }
  function unlockBtn(btn) {
    if (!btn) return;
    btn.disabled = false;
    if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (busy) return;
    const errEl = $("#authErr");
    const btn = $("#authSubmit");
    const nick = ($("#authNick").value || "").trim();
    const email = ($("#authEmail").value || "").trim();
    const pass = $("#authPass").value || "";
    const pass2 = ($("#authPass2") && !$("#authPass2").closest("[hidden]")) ? $("#authPass2").value : pass;

    function fail(msg) { errEl.textContent = msg; errEl.hidden = false; }
    errEl.hidden = true;

    if (tab === "up") {
      /* 按码点计数，与 DB char_length 口径一致（老秦 P1-03）；全角空格也算空白（P2-24） */
      var nickLen = Array.from(nick).length;
      if (!nick || /^\s*$/.test(nick)) return fail("昵称不能只填空格");
      if (nickLen < 2 || nickLen > 16) return fail("昵称写 2–16 个字，别人要靠它认出你");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("邮箱格式看着不太对，检查一下");
    } else if (!email) {
      return fail("先填一下邮箱");
    }
    if (pass.length < 6) return fail("密码至少 6 位");
    if (pass.length > 72) return fail("密码最多 72 位");
    if (tab === "up" && pass !== pass2) return fail("两次输入的密码不一样，再核对一下");

    busy = true;
    lockBtn(btn, tab === "up" ? "注册中…" : "登录中…");

    try {
      if (mode === "cloud") {
        if (tab === "up") {
          const out = await cloudSignUp({ nickname: nick, email: email, password: pass });
          if (out.kind === "confirm") {
            $("#authConfirmEmail").textContent = out.email;
            showPanel("confirm");
            startResendCooldown();
            return;
          }
          setSession(out.session);
        } else {
          setSession(await cloudSignIn({ email: email, password: pass }));
        }
      } else {
        const next = tab === "up"
          ? await localSignUp({ nickname: nick, email: email, password: pass })
          : await localSignIn({ email: email, password: pass });
        writeJSON(SESSION_KEY, Object.assign({}, next, { at: new Date().toISOString() }));
        setSession(next);
      }

      const wasUp = tab === "up";
      close();
      toast(wasUp ? "注册好了，欢迎来到地图上" : "欢迎回来，" + (session.nickname || ""));
      afterSignIn();
    } catch (err) {
      fail(errText(err, mode));
    } finally {
      busy = false;
      unlockBtn(btn);
    }
  }

  /* ---------- 重发确认邮件（60s 冷却） ---------- */
  let cdTimer = null;
  function cdKey(email) { return "wf_confirm_cd:" + (email || "").toLowerCase(); }
  function cdLeft(email) {
    try {
      const at = Number(localStorage.getItem(cdKey(email)) || 0);
      return Math.max(0, Math.ceil((60000 - (Date.now() - at)) / 1000));
    } catch (e) { return 0; }
  }
  function startResendCooldown() {
    var email = ($("#authConfirmEmail").textContent || "").trim();
    try { localStorage.setItem(cdKey(email), String(Date.now())); } catch (e) {}
    updateResendCooldown();
  }
  function updateResendCooldown() {
    var btn = $("#authResend");
    if (!btn) return;
    var email = ($("#authConfirmEmail").textContent || "").trim();
    var left = cdLeft(email);
    clearInterval(cdTimer);
    if (left > 0) {
      btn.disabled = true;
      btn.textContent = "重新发送（" + left + "s）";
      cdTimer = setInterval(function () {
        var l = cdLeft(email);
        if (l <= 0) { clearInterval(cdTimer); btn.disabled = false; btn.textContent = "重新发送确认邮件"; }
        else btn.textContent = "重新发送（" + l + "s）";
      }, 1000);
    } else {
      btn.disabled = false;
      btn.textContent = "重新发送确认邮件";
    }
  }
  async function onResend() {
    var email = ($("#authConfirmEmail").textContent || "").trim();
    var errEl = $("#authConfirmErr");
    var btn = $("#authResend");
    if (errEl) errEl.hidden = true;
    if (!email) return;
    if (cdLeft(email) > 0) return;
    if (busy) return;
    busy = true;
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = "发送中…";
    try {
      const res = await withTimeout(sb.auth.resend({ type: "signup", email: email }), 12000, "重发确认邮件");
      if (res.error) throw res.error;
      startResendCooldown();
      toast("确认邮件已重新发送");
    } catch (err) {
      if (errEl) { errEl.textContent = errText(err, "cloud"); errEl.hidden = false; }
      btn.disabled = false;
      btn.textContent = old;
    } finally {
      busy = false;
      if (!cdLeft(email)) updateResendCooldown();
    }
  }

  /* ---------- 忘记密码 ---------- */
  /* 演示站已停用邮件发送（Supabase 默认邮件服务对无效邮箱退信过多会被限制）：
     忘记密码面板不再收集邮箱、也不再调用 resetPasswordForEmail，只展示说明。
     若以后接入自定义 SMTP，可恢复旧的「发重置邮件」流程。 */

  /* ---------- 重置密码 ---------- */
  async function onReset(e) {
    e.preventDefault();
    if (busy) return;
    var errEl = $("#resetErr");
    var btn = $("#resetSubmit");
    var p1 = $("#resetPass").value || "";
    var p2 = $("#resetPass2").value || "";
    errEl.hidden = true;
    if (p1.length < 6) { errEl.textContent = "密码至少 6 位"; errEl.hidden = false; return; }
    if (p1.length > 72) { errEl.textContent = "密码最多 72 位"; errEl.hidden = false; return; }
    if (p1 !== p2) { errEl.textContent = "两次输入的密码不一样，再核对一下"; errEl.hidden = false; return; }
    if (mode !== "cloud") { errEl.textContent = "本地演示模式不支持在线重置密码"; errEl.hidden = false; return; }
    busy = true;
    lockBtn(btn, "保存中…");
    try {
      const res = await withTimeout(sb.auth.updateUser({ password: p1 }), 12000, "保存新密码");
      if (res.error) throw res.error;
      try { localStorage.removeItem(RESET_FLAG); } catch (e) {}
      busy = false;
      close();
      toast("密码已更新，请用新密码登录");
      /* 重置后踢掉当前恢复会话，让用户用新密码登录 */
      try { await withTimeout(sb.auth.signOut(), 3000, "退出恢复会话"); } catch (e) {}
      setSession(null);
      clearPersistedAuth();
    } catch (err) {
      errEl.textContent = errText(err, "cloud");
      errEl.hidden = false;
    } finally {
      busy = false;
      unlockBtn(btn);
    }
  }

  /* initial=true 表示「打开页面时恢复的既有会话」；false/空 表示刚完成的交互式登录 */
  function afterSignIn(initial) {
    const path = location.pathname;
    const nick = session ? session.nickname : "";
    const uidv = session ? session.id : "";
    if (!nick) return;

    if (/passport\.html$/i.test(path)) {
      /* 初始打开护照页不自动跳转：无 nick 时显示门页（可切换旅人 / 用我的昵称翻开），避免「换个旅人」被弹回 */
      if (initial) return;
      if (!/[?&]nick=/.test(location.search)) {
        location.replace("passport.html?nick=" + encodeURIComponent(nick));
      }
      return;
    }
    if (/messages\.html$/i.test(path)) {
      /* 只有交互式登录后才刷新（让 messages.js 重新读会话并开始轮询）；
         初始恢复时会话已就绪，messages.js 自己会加载，刷新会造成死循环 */
      if (initial) return;
      location.reload();
      return;
    }
    if (/me\.html$/i.test(path) && !/[?&]nick=/.test(location.search)) {
      location.replace("me.html?nick=" + encodeURIComponent(nick));
      return;
    }
    void uidv;
  }

  /* ---------------- 界面同步 ---------------- */
  const SVG = {
    passport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4.5" y="3.5" width="15" height="17" rx="2.2"/><circle cx="12" cy="10" r="2.6"/><path d="M8 17h8" stroke-linecap="round"/></svg>',
    msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.2V16H6.5A2.5 2.5 0 0 1 4 13.5z" stroke-linejoin="round"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3.5h9.2L19 7.3V20a.8.8 0 0 1-.8.8H6a.8.8 0 0 1-.8-.8V4.3A.8.8 0 0 1 6 3.5z" stroke-linejoin="round"/><path d="M15 3.6V7.4h3.8" stroke-linejoin="round"/><path d="M9 12h6M9 15.6h6" stroke-linecap="round"/></svg>',
    follow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9.5" cy="9" r="3.2"/><path d="M3.8 19c.8-3.2 3.1-4.8 5.7-4.8 1.3 0 2.5.4 3.5 1.1" stroke-linecap="round"/><path d="M17.5 8.5v6M14.5 11.5h6" stroke-linecap="round"/></svg>',
    wall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 14l4-3.5 3.5 3 3-2.5 6 5"/></svg>',
    admin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3.5 5 6v5.2c0 4.3 2.9 7.6 7 9.3 4.1-1.7 7-5 7-9.3V6z" stroke-linejoin="round"/><path d="M9.2 12l2 2 3.6-4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7"/><path d="M17 8l4 4-4 4M21 12H10"/></svg>'
  };

  /* v2.9 站长后台入口：默认隐藏，只有云端模式下 rpc('is_admin') 返回 true 才显示 */
  function applyAdminEntry() {
    const link = $("#userMenuAdmin");
    if (link) link.hidden = !(session && isAdmin);
  }

  function refreshAdminEntry() {
    if (!session) {
      isAdmin = false;
      adminProbedFor = null;
      applyAdminEntry();
      return;
    }
    applyAdminEntry();
    if (mode !== "cloud" || !sb || typeof sb.rpc !== "function") return;
    if (adminProbedFor === session.id) return;
    adminProbedFor = session.id;
    const who = session.id;
    withTimeout(sb.rpc("is_admin"), 15000, "核对站长权限").then(function (res) {
      if (!session || session.id !== who) return;
      isAdmin = !!(res && res.data === true);
      applyAdminEntry();
    }).catch(function () {
      if (!session || session.id !== who) return;
      isAdmin = false;
      /* 线上冒烟补丁：超时/断网时不要整个会话都判为「非管理员」——清掉探测标记，打开菜单时还会再试一次 */
      adminProbedFor = null;
      applyAdminEntry();
    });
  }

  function bindUserMenu() {
    const btn = $("#userBtn");
    const menu = $("#userMenu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      const openNow = menu.hidden;
      menu.hidden = !openNow;
      const chip = $("#userChip");
      if (chip) chip.classList.toggle("is-open", openNow);
      btn.setAttribute("aria-expanded", String(openNow));
      /* 打开头像菜单时，如果之前站长身份没核对成功（或还没开始），顺手再核对一次 */
      if (openNow && session) refreshAdminEntry();
    });
    const out = menu.querySelector("[data-auth-out]");
    if (out) out.addEventListener("click", function () { signOut(); });
  }

  function syncUI() {
    const chip = $("#userChip");
    const railMe = $("#railMe");
    const nick = session ? session.nickname : "";

    if (chip) {
      chip.classList.toggle("is-in", !!session);
      if (session) {
        chip.innerHTML =
          '<button class="user-btn" type="button" id="userBtn" aria-haspopup="true" aria-expanded="false">' +
          '<span class="ub-avatar">' + esc(Array.from(nick || "")[0] || "") + "</span>" +
          '<span class="ub-name">' + esc(nick) + "</span>" +
          '<svg class="ub-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>' +
          "</button>" +
          '<div class="user-menu" id="userMenu" hidden>' +
          '<div class="um-head"><b>' + esc(nick) + "</b><span>" + esc(session.email || "") + "</span></div>" +
          '<a href="passport.html?nick=' + encodeURIComponent(nick) + '">' + SVG.passport + "我的护照</a>" +
          '<a href="report.html">' + SVG.report + "2026 旅人年鉴</a>" +
          '<a href="messages.html">' + SVG.msg + '我的消息<span class="um-badge" data-unread-badge hidden></span></a>' +
          '<a href="me.html?nick=' + encodeURIComponent(nick) + '">' + SVG.me + "我的足迹</a>" +
          '<a href="follows.html">' + SVG.follow + "我的关注</a>" +
          '<a href="wall.html">' + SVG.wall + "去足迹墙</a>" +
          '<a href="admin.html" id="userMenuAdmin"' + (isAdmin ? "" : " hidden") + ">" + SVG.admin + "站长后台</a>" +
          '<button type="button" data-auth-out>' + SVG.out + "退出登录</button>" +
          "</div>";
        bindUserMenu();
        refreshAdminEntry();
      } else {
        isAdmin = false;
        adminProbedFor = null;
        chip.innerHTML =
          '<button class="user-btn" type="button" data-auth-open>' +
          '<span class="ub-avatar">登</span><span class="ub-name">登录</span></button>';
        chip.querySelector("[data-auth-open]").addEventListener("click", function () { open("in"); });
      }
    }

    if (railMe) {
      railMe.classList.toggle("is-in", !!session);
      railMe.setAttribute("aria-label", session ? "我的足迹：" + nick : "登录");
      railMe.innerHTML = '<span class="rail-avatar">' + esc(session ? (Array.from(nick || "")[0] || "登") : "登") + "</span><span>我的</span>";
    }

    /* 发布表单：登录后昵称锁定，退出后解锁 */
    const nickInput = $("#nickname");
    if (nickInput) {
      const label = nickInput.closest(".field");
      const lock = label ? label.querySelector(".field-lock") : null;
      if (session) {
        if (document.activeElement !== nickInput) nickInput.value = nick;
        nickInput.readOnly = true;
        if (label && !lock) {
          const span = document.createElement("span");
          span.className = "field-lock";
          span.textContent = "已登录";
          const head = label.querySelector("span");
          if (head) head.appendChild(span);
        }
      } else {
        nickInput.readOnly = false;
        if (lock) lock.remove();
      }
    }
  }

  /* 清掉持久化的登录状态与读缓存（老秦 P1-10 / 找茬 P1-4）：退出 / 切号 / 重置后调用 */
  function clearPersistedAuth() {
    try {
      Object.keys(localStorage).filter(function (k) { return /^sb-.*-auth-token/.test(k); }).forEach(function (k) {
        localStorage.removeItem(k);
      });
      localStorage.removeItem("wf_unread_v1");
      localStorage.removeItem("wf_cache_v1");
    } catch (e) {}
    try { if (window.WFNet && window.WFNet.clearCache) window.WFNet.clearCache(); } catch (e) {}
    try { if (window.WFInbox && window.WFInbox.setCount) window.WFInbox.setCount(0); } catch (e) {}
  }

  async function signOut() {
    /* 立即清本地状态，UI 不等网络 */
    session = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    clearPersistedAuth();
    setSession(null);
    toast("已经退出了");
    if (mode === "cloud" && sb) {
      try {
        await withTimeout(sb.auth.signOut(), 3000, "退出登录");
      } catch (err) {
        /* 网络失败 / 超时：再试一次仅本地范围的 signOut；仍失败就靠下面的兜底清理 */
        try { await withTimeout(sb.auth.signOut({ scope: "local" }), 1500, "本地退出"); } catch (e2) {}
      }
      /* 无论服务端是否成功，持久化 key 必须已清（否则刷新后 getSession 又把会话读回来） */
      clearPersistedAuth();
    }
  }

  /* ---------------- 启动 ---------------- */
  async function init() {
    const booted = window.WFSB || null;
    mode = booted ? "cloud" : "local";
    sb = booted;

    if (mode === "cloud") {
      try {
        const res = await withTimeout(sb.auth.getSession(), 6000, "读取登录状态");
        const s = res && res.data && res.data.session;
        if (s && s.user) setSession(sessionFromUser(s.user), false);
      } catch (err) {
        /* 断网时按未登录处理 */
        if (window.WFNet) window.WFNet.noteError();
      }

      sb.auth.onAuthStateChange(function (event, s) {
        /* 回调里不做任何 await 的 supabase 调用，避免死锁 */
        setTimeout(function () {
          if (event === "SIGNED_OUT") {
            if (session) setSession(null);
          } else if (event === "PASSWORD_RECOVERY") {
            try { localStorage.setItem(RESET_FLAG, "1"); } catch (e) {}
            ensureModal();
            showPanel("reset");
            var rMask = $("#authMask");
            var rWasHidden = rMask.hidden;
            rMask.hidden = false;
            if (rWasHidden) lockBody();
          } else if (s && s.user) {
            setSession(sessionFromUser(s.user), !session);
          }
        }, 0);
      });

      /* 兜底：从重置链接回来（URL 带 type=recovery 或 mode=reset —— 发邮件时 redirectTo 用的就是 ?mode=reset） */
      try {
        const q = location.search + "&" + location.hash;
        if (/type=recovery|mode=reset/.test(q)) {
          try { localStorage.setItem(RESET_FLAG, "1"); } catch (e) {}
          /* 把 mode=reset 从地址栏清掉（保留其它参数），避免刷新后再次弹重置面板 */
          try {
            const u = new URL(location.href);
            if (u.searchParams.get("mode") === "reset") {
              u.searchParams.delete("mode");
              history.replaceState(null, "", u.pathname + (u.search || "") + (u.hash || ""));
            }
          } catch (e2) {}
          setTimeout(function () { ensureModal(); showPanel("reset"); var r2 = $("#authMask"); var r2Hidden = r2.hidden; r2.hidden = false; if (r2Hidden) lockBody(); }, 120);
        }
      } catch (e) {}

      /* 回到页签时核对会话（最多每 30 秒一次） */
      let lastVis = 0;
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState !== "visible") return;
        const now = Date.now();
        if (now - lastVis < 30000) return;
        lastVis = now;
        withTimeout(sb.auth.getSession(), 5000, "核对登录状态").then(function (res) {
          const s = res && res.data && res.data.session;
          if (s && s.user) {
            if (!session || session.id !== s.user.id) setSession(sessionFromUser(s.user), !session);
          } else if (session) {
            setSession(null);
          }
        }).catch(function () {});
      });
    } else {
      const saved = readJSON(SESSION_KEY, null);
      if (saved && saved.nickname) setSession(saved, true);
    }

    /* 顶栏头像菜单：点外部收起 */
    document.addEventListener("click", function (e) {
      const menu = $("#userMenu");
      if (menu && !menu.hidden && !e.target.closest("#userChip")) {
        menu.hidden = true;
        const chip2 = $("#userChip");
        if (chip2) chip2.classList.remove("is-open");
        const ub = $("#userBtn");
        if (ub) ub.setAttribute("aria-expanded", "false");
      }
    });

    /* 跨标签页登录态同步（本地模式） */
    window.addEventListener("storage", function (e) {
      if (mode !== "local") return;
      if (e.key === SESSION_KEY) {
        const saved = readJSON(SESSION_KEY, null);
        if (saved && saved.nickname) {
          if (!session || session.id !== saved.id) setSession(saved, false);
        } else if (session) {
          setSession(null, false);
        }
      }
    });

    const railMe = $("#railMe");
    if (railMe) {
      railMe.addEventListener("click", function () {
        if (session) location.href = "me.html?nick=" + encodeURIComponent(session.nickname);
        else open("in");
      });
    }

    syncUI();

    /* 已经登录的人打开「我的足迹 / 世界护照」，自动带上自己的昵称 */
    if (session) afterSignIn(true);

    readyDone = true;
    if (readyResolve) readyResolve(session);
    return session;
  }

  document.addEventListener("DOMContentLoaded", function () {
    init().catch(function (err) {
      console.warn("[auth] init 异常", err);
      readyDone = true;
      if (readyResolve) readyResolve(null);
    });
  });

  return {
    ready: ready,
    init: init,
    mode: function () { return mode; },
    user: user,
    isIn: isIn,
    open: open,
    close: close,
    signOut: signOut,
    token: token,
    errText: errText,
    onChange: function (fn) { if (typeof fn === "function") listeners.push(fn); }
  };
})();