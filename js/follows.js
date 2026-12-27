/* ============================================================
   关注列表页 · follows.js
   关注 / 粉丝 / 互相关注 三个名单 + 就地管理 + 跳个人页
   ============================================================ */
(function () {
  "use strict";

  const NICK_KEY = "wf_nickname";

  const state = {
    rows: [],
    likes: [],
    follows: [],
    profiles: [],
    tab: "following",
    ready: false
  };

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function meUser() {
    try {
      return window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
    } catch (err) {
      return null;
    }
  }

  function myNick() {
    const u = meUser();
    const authNick = u && u.nickname ? String(u.nickname).trim() : "";
    return authNick || (localStorage.getItem(NICK_KEY) || "").trim();
  }

  function findLandmark(id) {
    const list = typeof LANDMARKS !== "undefined" ? LANDMARKS : [];
    return list.find(function (x) {
      return x.id === id;
    });
  }

  /* ================= 关系集合 ================= */
  function followingSet() {
    const me = myNick();
    const set = new Set();
    if (!me) return set;
    state.follows.forEach(function (f) {
      if (f.follower === me) set.add(f.followee);
    });
    return set;
  }

  function fansSet() {
    const me = myNick();
    const set = new Set();
    if (!me) return set;
    state.follows.forEach(function (f) {
      if (f.followee === me) set.add(f.follower);
    });
    return set;
  }

  function mutualSet() {
    const fo = followingSet();
    const fa = fansSet();
    const set = new Set();
    fo.forEach(function (n) {
      if (fa.has(n)) set.add(n);
    });
    return set;
  }

  /* ================= 每个人的资料卡数据 ================= */
  function profileOf(nick) {
    const mine = state.rows
      .filter(function (r) {
        return String(r.nickname || "").trim() === nick;
      })
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.created_at, b.created_at, -1);
      });

    let likes = 0;
    mine.forEach(function (r) {
      likes += state.likes.filter(function (x) {
        return String(x.footprint_id) === String(r.id);
      }).length;
    });

    const shots = mine
      .filter(function (r) {
        return r.photo_url || findLandmark(r.landmark_id);
      })
      .slice(0, 3)
      .map(function (r) {
        const lm = findLandmark(r.landmark_id);
        return r.photo_url || (lm ? lm.cover : "");
      })
      .filter(Boolean);

    const fans = state.follows.filter(function (f) {
      return f.followee === nick;
    }).length;

    return { shots: mine.length, likes: likes, thumbs: shots, fans: fans };
  }

  /* ================= 渲染 ================= */
  function currentList() {
    const set =
      state.tab === "following" ? followingSet() :
      state.tab === "fans" ? fansSet() : mutualSet();
    const fo = followingSet();
    const fa = fansSet();

    return Array.from(set)
      .map(function (nick) {
        return {
          nick: nick,
          mutual: fo.has(nick) && fa.has(nick),
          iFollow: fo.has(nick),
          p: profileOf(nick)
        };
      })
      .sort(function (a, b) {
        if (a.mutual !== b.mutual) return a.mutual ? -1 : 1;
        return b.p.shots - a.p.shots || b.p.likes - a.p.likes;
      });
  }

  function renderFigs() {
    $("#figFollowing").textContent = String(followingSet().size);
    $("#figFans").textContent = String(fansSet().size);
    $("#figMutual").textContent = String(mutualSet().size);
    $("#folFigs").querySelectorAll(".fol-fig").forEach(function (b) {
      const on = b.getAttribute("data-ftab") === state.tab;
      b.classList.toggle("is-active", on);
      /* ARIA 选中态 + roving tabindex（老秦 P2-13） */
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
  }

  /* 图片地址协议白名单（老秦 P2-20）：只放行 https: / 站内相对路径 / data:image/ */
  function safeSrc(src) {
    try {
      if (window.WFNet && window.WFNet.safeMediaUrl) return window.WFNet.safeMediaUrl(src);
    } catch (e) {}
    const s = String(src == null ? "" : src).trim();
    if (!s || /^\/\//.test(s) || /[\u0000-\u001f]/.test(s)) return "";
    const m = /^([a-zA-Z][a-zA-Z0-9+.\-]*):/.exec(s);
    if (!m) return s;
    const sc = m[1].toLowerCase();
    if (sc === "https") return s;
    if (sc === "data") return /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon)([;,]|$)/i.test(s) ? s : "";
    return "";
  }

  function itemHTML(u) {
    const p = u.p;
    const sub =
      p.shots + " 张留影 · 收到 " + p.likes + " 个赞" +
      (p.fans ? " · " + p.fans + " 位关注" : "");

    const btn =
      u.iFollow
        ? '<button class="fol-btn is-on" type="button" data-toggle="' + esc(u.nick) + '">已关注</button>'
        : '<button class="fol-btn" type="button" data-toggle="' + esc(u.nick) + '">+ 关注</button>';

    /* 互关好友（有 profile → 有 uid）才显示「发消息」 */
    const prof = (state.profiles || []).find(function (p) {
      return String(p.nickname || "").trim().toLowerCase() === String(u.nick || "").trim().toLowerCase();
    });
    const msgBtn = u.mutual && prof
      ? '<a class="fol-btn fol-msg-btn" href="messages.html?with=' + encodeURIComponent(prof.id) + '">发消息</a>'
      : "";

    return (
      '<div class="fol-item" data-nick="' + esc(u.nick) + '">' +
      '<span class="fol-avatar">' + esc(Array.from(u.nick || "")[0] || "") + "</span>" +
      '<div class="fol-meta">' +
      '<button class="fol-name" type="button" data-goto="' + esc(u.nick) + '">' + esc(u.nick) +
      (u.mutual ? '<span class="fol-mutual">互相关注</span>' : "") +
      "</button>" +
      '<span class="fol-sub">' + esc(sub) + "</span>" +
      "</div>" +
      '<div class="fol-shots">' +
      p.thumbs
        .map(safeSrc)
        .filter(Boolean)
        .map(function (src) {
          return '<span><img src="' + esc(src) + '" alt="" loading="lazy"></span>';
        })
        .join("") +
      "</div>" +
      btn + msgBtn +
      "</div>"
    );
  }

  function render() {
    const list = $("#folList");
    const empty = $("#folEmpty");
    const login = $("#folLogin");
    if (!list) return;

    const me = myNick();
    $("#folTitle").textContent = me ? me + " 的关注名单" : "你的关注名单";

    if (!meUser()) {
      list.innerHTML = "";
      empty.hidden = true;
      login.hidden = false;
      renderFigs();
      renderSoulmates();
      return;
    }
    login.hidden = true;

    const users = currentList();
    renderFigs();

    if (!users.length) {
      list.innerHTML = "";
      empty.hidden = false;
      const title = $("#folEmptyTitle");
      const text = $("#folEmptyText");
      if (state.tab === "following") {
        title.textContent = "还没有关注任何人";
        text.textContent = "去足迹墙看看大家发的照片，遇到喜欢的就点一下「+ 关注」。";
      } else if (state.tab === "fans") {
        title.textContent = "还没有人关注你";
        text.textContent = "多发几张自己的留影，让别人在足迹墙上认识你。";
      } else {
        title.textContent = "还没有互相关注";
        text.textContent = "你关注的人回关你之后，就会出现在这里。";
      }
      renderSoulmates();
      return;
    }

    empty.hidden = true;
    list.innerHTML = users.map(itemHTML).join("");
    renderSoulmates();
  }

  /* ================= v2.3 同路人 · 足迹重合度 =================
     数据来源：与页面其它区块相同的全站公开 footprints（state.rows = WFStore.list()，本地/云端同一套读法）；
     口径：WFMatch 的 Jaccard 相似度；排除自己、已关注的人、匿名旅人、无地标 / 自由地点者；按 pct 降序取 Top 3。 */
  function soulCandidates() {
    const me = myNick();
    if (!me || !window.WFMatch) return [];
    const meRows = state.rows.filter(function (r) { return String(r.nickname || "").trim() === me; });
    const byNick = {};
    state.rows.forEach(function (r) {
      const n = String(r.nickname || "").trim();
      if (!n || n === "匿名旅人" || n === me) return;
      if (!r.landmark_id || r.landmark_id === "custom" || r.kind === "custom") return;
      (byNick[n] = byNick[n] || []).push(r);
    });
    const fo = followingSet();
    const out = [];
    Object.keys(byNick).forEach(function (n) {
      if (fo.has(n)) return;
      const m = window.WFMatch.match(meRows, byNick[n]);
      if (m.pct > 0) out.push({ nick: n, pct: m.pct, common: m.common });
    });
    out.sort(function (a, b) {
      return b.pct - a.pct || b.common.length - a.common.length || (a.nick < b.nick ? -1 : a.nick > b.nick ? 1 : 0);
    });
    return out.slice(0, 3);
  }

  function soulCardHTML(u, i) {
    const nm = window.WFMatch.commonNames(u.common, 3);
    const chips = nm.names.map(function (name) {
      return '<span class="soul-chip">' + esc(name) + "</span>";
    }).join("") + (nm.more > 0 ? '<span class="soul-chip soul-chip--more">+' + nm.more + "</span>" : "");
    return (
      '<article class="soul-card" data-nick="' + esc(u.nick) + '" aria-labelledby="soulName' + i + '">' +
        '<div class="soul-main">' +
          '<a class="soul-name" id="soulName' + i + '" href="passport.html?nick=' + encodeURIComponent(u.nick) + '">' + esc(u.nick) + "</a>" +
          '<span class="soul-pct" aria-label="足迹重合度 ' + u.pct + '%"><b>' + u.pct + "</b>% 重合</span>" +
        "</div>" +
        '<p class="soul-common">你们都去过：<span class="soul-chips">' + chips + "</span></p>" +
        '<div class="soul-actions">' +
          '<button type="button" class="soul-follow" data-soul-follow="' + esc(u.nick) + '" aria-label="关注 ' + esc(u.nick) + '">+ 关注</button>' +
          '<a class="soul-parallel" href="passport.html?nick=' + encodeURIComponent(u.nick) + '&parallel=1" aria-label="查看与 ' + esc(u.nick) + ' 的双色平行地图">看平行地图 →</a>' +
        "</div>" +
      "</article>"
    );
  }

  function renderSoulmates() {
    const box = $("#folSoulmates"), list = $("#soulList"), emptyEl = $("#soulEmpty");
    if (!box || !list) return;
    if (!meUser()) {
      box.hidden = true;
      list.innerHTML = "";
      if (emptyEl) emptyEl.hidden = true;
      return;
    }
    box.hidden = false;
    const cands = soulCandidates();
    if (!cands.length) {
      list.innerHTML = "";
      list.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    list.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    list.innerHTML = cands.map(soulCardHTML).join("");
  }

  /* ================= 交互 ================= */
  async function onToggle(nick, btn) {
    const me = myNick();
    if (!me || me === nick) return;
    btn.disabled = true;
    const following0 = state.follows.some(function (f) { return f.follower === me && f.followee === nick; });
    const want = !following0;
    try {
      await window.WFStore.setFollow(me, nick, want);
      state.follows = await window.WFStore.allFollows();
      render();
    } catch (err) {
      if (window.WFUI) window.WFUI.toast(window.WFNet ? window.WFNet.friendlyError(err, want ? "关注" : "取消关注") : "操作没成功，再试一次");
      /* 失败：按真实 state.follows 重新渲染，按钮文案 / 状态回滚（老秦 P1-07） */
      try { state.follows = await window.WFStore.allFollows(); } catch (e) {}
      render();
    }
  }

  function renderModeBadge(mode) {
    const el = $("#modeBadge");
    if (!el) return;
    if (mode === "cloud") {
      el.textContent = "云端共享 · 所有人可见";
      el.classList.add("is-cloud");
    } else {
      el.textContent = "本地演示 · 仅本机可见";
      if (window.WFStore.reason) el.title = window.WFStore.reason();
    }
  }

  document.addEventListener("DOMContentLoaded", async function () {
    renderModeBadge(window.WFStore.init());

    /* 先只等登录态就绪（最多 2.5s）：未登录立刻落「登录引导」，不要被云端数据请求拖住（找茬 A5） */
    if (window.WFAuth && window.WFAuth.ready && window.WFAuth.ready.then) {
      try {
        await Promise.race([
          window.WFAuth.ready,
          new Promise(function (resolve) { setTimeout(resolve, 2500); })
        ]);
      } catch (err) {}
    }
    if (!meUser()) render();

    try {
      const res0 = await Promise.all([
        window.WFStore.list(),
        window.WFStore.allLikes().catch(function () { return []; }),
        window.WFStore.allFollows().catch(function () { return []; }),
        window.WFStore.listProfiles().catch(function () { return []; })
      ]);
      state.rows = res0[0] || [];
      state.likes = res0[1] || [];
      state.follows = res0[2] || [];
      state.profiles = res0[3] || [];
    } catch (err) {
      state.rows = state.rows || [];
      if (window.WFUI) window.WFUI.toast(window.WFNet ? window.WFNet.friendlyError(err, "读取关注列表") : "读取数据失败，稍后再试");
    }

    /* ?tab=fans 之类的深链 */
    const t = new URLSearchParams(location.search).get("tab");
    if (t === "fans" || t === "mutual" || t === "following") state.tab = t;

    state.ready = true;
    render();

    if (window.WFAuth && window.WFAuth.onChange) {
      window.WFAuth.onChange(function () {
        if (state.ready) render();
      });
    }

    const figs = $("#folFigs");
    function pickTab(tab) {
      if (!tab) return;
      state.tab = tab.getAttribute("data-ftab");
      const url = new URL(location.href);
      url.searchParams.set("tab", state.tab);
      history.replaceState(null, "", url);
      render();
    }
    figs.addEventListener("click", function (e) {
      pickTab(e.target.closest("[data-ftab]"));
    });
    /* ↑↓←→ / Home / End 切换名单（老秦 P2-13） */
    figs.addEventListener("keydown", function (e) {
      const items = Array.prototype.slice.call(figs.querySelectorAll(".fol-fig")).filter(function (el) {
        return !el.hidden && !el.disabled;
      });
      if (!items.length) return;
      let idx = items.indexOf(document.activeElement);
      if (idx < 0) idx = items.findIndex(function (el) { return el.getAttribute("aria-selected") === "true"; });
      let next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = idx < 0 ? 0 : (idx + 1) % items.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = idx < 0 ? items.length - 1 : (idx - 1 + items.length) % items.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = items.length - 1;
      if (next < 0) return;
      e.preventDefault();
      const target = items[next];
      target.focus();
      pickTab(target);
    });

    $("#folList").addEventListener("click", function (e) {
      const toggle = e.target.closest("[data-toggle]");
      if (toggle) {
        onToggle(toggle.getAttribute("data-toggle"), toggle);
        return;
      }
      const go = e.target.closest("[data-goto]");
      if (go) {
        location.href = "me.html?nick=" + encodeURIComponent(go.getAttribute("data-goto"));
      }
    });

    /* 同路人卡片：点「+ 关注」复用同一套 onToggle（乐观禁用 → setFollow → 拉真实关系 → 重绘；失败 toast 回滚） */
    const soulList = $("#soulList");
    if (soulList) {
      soulList.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-soul-follow]");
        if (!btn) return;
        onToggle(btn.getAttribute("data-soul-follow"), btn);
      });
    }

    const loginBtn = $("#folLoginBtn");
    if (loginBtn) {
      loginBtn.addEventListener("click", function () {
        if (window.WFAuth && window.WFAuth.open) window.WFAuth.open("in");
      });
    }
  });
})();
