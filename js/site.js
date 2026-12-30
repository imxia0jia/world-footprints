/* ============================================================
   世界足迹 · 全站通用脚本（js/site.js）
   导航、移动菜单、滚动入场、回到顶部、顶部搜索、toast、弹窗焦点管理
   ============================================================ */
(function () {
  "use strict";

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  /* ---- 减少动态偏好：尊重系统「减少动态效果」 ---- */
  var reduceMotion = (function () {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  })();
  function motionBehavior() { return reduceMotion ? "auto" : "smooth"; }

  /* ---- 共享 aria-live 区域 ---- */
  var liveRegionEl = null;
  function liveRegion() {
    if (liveRegionEl && document.contains(liveRegionEl)) return liveRegionEl;
    liveRegionEl = document.getElementById("wfLive");
    if (!liveRegionEl) {
      liveRegionEl = document.createElement("p");
      liveRegionEl.id = "wfLive";
      liveRegionEl.className = "sr-only";
      liveRegionEl.setAttribute("role", "status");
      liveRegionEl.setAttribute("aria-live", "polite");
      liveRegionEl.setAttribute("aria-atomic", "true");
      document.body.appendChild(liveRegionEl);
    }
    return liveRegionEl;
  }

  /* ---- 弹层 LIFO 栈：Esc 只交给栈顶那一层 ---- */
  var lockCount = 0;
  var modalStack = [];
  var escBound = false;
  function ensureGlobalEsc() {
    if (escBound) return;
    escBound = true;
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!modalStack.length) return;
      var top = modalStack[modalStack.length - 1];
      if (top && top.ctrl) { e.preventDefault(); top.ctrl.close(); }
    });
  }

  /* ---- 导航栏滚动态 ---- */
  function bindHeader() {
    var header = $("#siteHeader");
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---- 移动端菜单 ---- */
  function bindNav() {
    var toggle = $("#navToggle");
    var links = $("#navLinks");
    if (!toggle || !links) return;

    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });

    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        links.classList.remove("is-open");
        toggle.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860 && links.classList.contains("is-open")) {
        links.classList.remove("is-open");
        toggle.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---- 主导航注入「跨年接力」入口（各页 rail-nav 统一补齐，避免逐页改 HTML） ---- */
  function injectRail() {
    var nav = $(".rail-nav");
    if (!nav) return;
    if (nav.querySelector('a[data-nav="newyear"]')) return;
    var a = document.createElement("a");
    a.className = "rail-item";
    a.href = "newyear.html";
    a.setAttribute("data-nav", "newyear");
    if (/newyear\.html$/i.test(location.pathname)) {
      a.classList.add("is-active");
      a.setAttribute("aria-current", "page");
    }
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l1.9 5.4L19.5 10l-5.6 1.6L12 17l-1.9-5.4L4.5 10l5.6-1.6z" stroke-linejoin="round"/><circle cx="19" cy="18" r="1.6"/></svg><span>跨年接力</span>';
    var anchor = nav.querySelector('[data-nav="guides"]');
    if (anchor && anchor.nextSibling) nav.insertBefore(a, anchor.nextSibling);
    else nav.appendChild(a);
  }

  /* ---- 滚动入场 ---- */
  function bindReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    items.forEach(function (el) { io.observe(el); });
  }

  /* ---- 回到顶部 ---- */
  function bindToTop() {
    var btn = $("#toTop");
    if (!btn) return;
    var onScroll = function () {
      btn.classList.toggle("is-show", window.scrollY > 700);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: motionBehavior() });
    });
  }

  /* ---- 顶栏全站搜索 ---- */
  function bindTopSearch() {
    var form = $("#topSearch");
    var input = $("#topSearchInput");
    if (!form || !input) return;

    var onWall = /wall\.html$/i.test(location.pathname);
    var isMac = /Mac|iPhone|iPad|iPod/i.test(String((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || ""));
    var kbd = form.querySelector("kbd");
    if (kbd) {
      kbd.textContent = isMac ? "⌘K" : "Ctrl K";
      kbd.setAttribute("aria-hidden", "true");
    }
    input.setAttribute("aria-keyshortcuts", "Control+K Meta+K /");

    function isEditable(target) {
      if (!target || !target.tagName) return false;
      var tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable === true;
    }

    function shortcutBlocked() {
      if (modalStack.length) return true;
      if (document.body && document.body.classList.contains("is-locked")) return true;
      return false;
    }

    function focusSearch() {
      input.focus();
      try { input.select(); } catch (err) {}
    }

    input.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (e.isComposing || e.keyCode === 229) return;
      if (shortcutBlocked()) return;
      e.preventDefault();
      if (input.value) {
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      } else {
        input.blur();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      if (e.altKey || e.shiftKey) return;
      var key = e.key || "";
      var mod = e.ctrlKey || e.metaKey;
      var slash = key === "/" && !mod;
      var combo = mod && key.toLowerCase() === "k";
      if (!slash && !combo) return;
      if (shortcutBlocked()) return;
      if (slash) {
        if (e.repeat || isEditable(e.target)) return;
        e.preventDefault();
        focusSearch();
        return;
      }
      e.preventDefault();
      focusSearch();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var kw = (input.value || "").trim().slice(0, 30);

      if (onWall) {
        var feedSearch = $("#feedSearch");
        if (feedSearch) {
          feedSearch.value = kw;
          feedSearch.dispatchEvent(new Event("input", { bubbles: true }));
          var fw = document.querySelector(".feed-wrap");
          if (fw) fw.scrollIntoView({ behavior: motionBehavior(), block: "start" });
          return;
        }
      }
      location.href = "wall.html" + (kw ? "?q=" + encodeURIComponent(kw) : "");
    });
  }

  /* ---- 390 移动端快捷导航（JS 统一注入，不逐页改 html；样式由 S1 css 控制显隐） ---- */
  function injectQuickNav() {
    if (document.getElementById("quickNav")) return;
    var items = [
      { key: "home", href: "index.html", label: "首页", d: "M3 11l9-8 9 8M5 9.5V21h14V9.5" },
      { key: "wall", href: "wall.html", label: "足迹墙", d: "M4 4h16v16H4zM4 9h16M9 9v11" },
      { key: "passport", href: "passport.html", label: "护照", d: "M6 4h12v16H6zM9 8h6M9 12h6" },
      { key: "seal", href: "seal.html", label: "印章工坊", aria: "印章工坊", d: "M12 3a5 5 0 015 5c0 1.5-.7 2.8-1.8 3.6L15 14H9l-.2-2.4C7.7 10.8 7 9.5 7 8a5 5 0 015-5zM8 18h8" },
      { key: "me", href: "me.html", label: "我的", d: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" }
    ];
    var nav = document.createElement("nav");
    nav.id = "quickNav";
    nav.className = "quick-nav";
    nav.setAttribute("aria-label", "快捷导航");
    var cur = location.pathname.split("/").pop() || "index.html";
    items.forEach(function (it) {
      var a = document.createElement("a");
      a.className = "qn-item";
      a.setAttribute("data-qn", it.key);
      a.href = it.href;
      if (it.aria) a.setAttribute("aria-label", it.aria);
      if (cur === it.href) a.setAttribute("aria-current", "page");
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "1.6");
      svg.setAttribute("aria-hidden", "true");
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", it.d);
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.appendChild(path);
      var span = document.createElement("span");
      span.className = "qn-txt";
      span.textContent = it.label;
      a.appendChild(svg);
      a.appendChild(span);
      nav.appendChild(a);
    });
    var main = document.querySelector("main");
    if (main) main.insertBefore(nav, main.firstChild);
    else document.body.appendChild(nav);
    document.body.classList.add("has-quicknav");
  }

  /* ---- 页脚年份 ---- */
  function stampYear() {
    var el = $("#thisYear");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ================= 通用 UI 工具 window.WFUI ================= */
  var WFUI = {
    /* toast(text, { actionText, onAction, duration }) */
    toast: function (text, opts) {
      opts = opts || {};
      var stack = $("#toastStack");
      if (!stack) {
        stack = document.createElement("div");
        stack.id = "toastStack";
        stack.className = "toast-stack";
        stack.setAttribute("role", "status");
        stack.setAttribute("aria-live", "polite");
        document.body.appendChild(stack);
      }
      if (!stack.getAttribute("role")) {
        stack.setAttribute("role", "status");
        stack.setAttribute("aria-live", "polite");
      }
      var item = document.createElement("div");
      item.className = "toast";
      var span = document.createElement("span");
      span.textContent = text;
      item.appendChild(span);
      var dur = opts.duration || (opts.actionText ? 6000 : 2600);
      if (opts.actionText) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toast-action";
        btn.textContent = opts.actionText;
        btn.style.cssText = "margin-left:10px;background:none;border:none;color:var(--gold,#e3b56a);font:inherit;cursor:pointer;text-decoration:underline;padding:0";
        btn.addEventListener("click", function () {
          item.remove();
          if (typeof opts.onAction === "function") opts.onAction();
        });
        item.appendChild(btn);
      }
      stack.appendChild(item);
      setTimeout(function () {
        item.classList.add("is-out");
        setTimeout(function () { item.remove(); }, 380);
      }, dur);
      return item;
    },

    /* 轻量焦点圈定：给打开的容器装 Tab 循环 */
    trapFocus: function (container) {
      if (!container || container._wfTrap) return;
      container._wfTrap = function (e) {
        if (e.key !== "Tab") return;
        var list = Array.prototype.slice.call(
          container.querySelectorAll('a[href],button:not([disabled]):not([hidden]),input:not([disabled]):not([hidden]),textarea:not([disabled]):not([hidden]),select:not([disabled]):not([hidden]),[tabindex]:not([tabindex="-1"])')
        ).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
        if (!list.length) return;
        var first = list[0];
        var last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      };
      container.addEventListener("keydown", container._wfTrap);
    },

    /* 记忆触发元素，关闭弹窗后归还焦点 */
    rememberFocus: function () {
      return document.activeElement && document.activeElement.focus ? document.activeElement : null;
    },
    restoreFocus: function (el) {
      if (el && el.focus) { try { el.focus(); } catch (e) {} }
    },

    /* 切换页面内缓存条 */
    cacheBar: function (el, textEl, retryBtn, info, onRetry) {
      if (!el) return;
      if (!info) { el.hidden = true; return; }
      if (textEl) textEl.textContent = "当前显示的是 " + info.age + " 分钟前的缓存";
      el.hidden = false;
      if (retryBtn && !retryBtn._wfBound) {
        retryBtn._wfBound = true;
        retryBtn.addEventListener("click", function () {
          retryBtn.disabled = true;
          retryBtn.textContent = "重试中…";
          Promise.resolve().then(onRetry || function () {}).finally(function () {
            retryBtn.disabled = false;
            retryBtn.textContent = "重试";
          });
        });
      }
    },

    /* 创建带 id 的节点（弹窗内注入用） */
    el: function (tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    },

    /* 共享 aria-live 播报：polite / atomic，同一文本不重复播报 */
    live: function (text) {
      var el = liveRegion();
      var v = String(text == null ? "" : text);
      if (el.textContent === v) return;
      el.textContent = v;
    },

    /* body 滚动锁（引用计数）：嵌套弹层关闭一层不会误解锁 */
    lockBody: function () {
      lockCount++;
      document.body.classList.add("is-locked");
    },
    unlockBody: function () {
      if (lockCount > 0) lockCount--;
      if (lockCount === 0) document.body.classList.remove("is-locked");
    },

    /* 只读访问器：返回当前 body 锁引用计数（供探针 / 自检核对守恒，不修改状态） */
    lockCount: function () { return lockCount; },

    /* 通用弹层绑定：补齐 aria、焦点圈、焦点记忆/归还、Esc 栈顶优先、遮罩/关闭按钮关闭。
       opts: { mode: "hidden"|"class", panel, labelledBy, closeSelector, focusFirst, onOpen, onClose }
       返回 { open(opener), close(), isOpen() }；不抢占业务关闭回调，关闭时仅调用 onClose。 */
    bindModal: function (el, opts) {
      opts = opts || {};
      if (!el) return null;
      if (opts.aria !== false) {
        if (!el.getAttribute("role")) el.setAttribute("role", "dialog");
        if (!el.getAttribute("aria-modal")) el.setAttribute("aria-modal", "true");
        var lab0 = opts.labelledBy || el.getAttribute("aria-labelledby");
        if (lab0) el.setAttribute("aria-labelledby", lab0);
      }
      var panel = opts.panel ? (typeof opts.panel === "string" ? el.querySelector(opts.panel) : opts.panel) : el;
      function resolveFocusTarget() {
        if (typeof opts.focusFirst === "string") return el.querySelector(opts.focusFirst) || panel;
        return opts.focusFirst || panel;
      }
      var mode = opts.mode || "hidden";
      var wantTrap = opts.trap !== false;
      var wantFocus = opts.focus !== false;
      var wantRestore = opts.restore !== false;
      var wantStack = opts.stack !== false;
      var opener = null;
      var opened = false;
      var entry = null;

      function applyOpen() {
        el.hidden = false;
        if (mode === "class") { el.classList.add("is-open"); el.setAttribute("aria-hidden", "false"); }
        if (wantTrap && panel) WFUI.trapFocus(panel);
      }
      function applyClose() {
        el.hidden = true;
        if (mode === "class") { el.classList.remove("is-open"); el.setAttribute("aria-hidden", "true"); }
      }
      function onBackdrop(e) {
        if (opts.backdrop === false) return;
        var sel = opts.closeSelector || "[data-modal-close]";
        if (e.target === el || (e.target.closest && e.target.closest(sel))) ctrl.close();
      }

      var ctrl = {
        open: function (openerEl) {
          if (opened) return;
          opened = true;
          opener = openerEl || WFUI.rememberFocus();
          if (typeof opts.onOpen === "function") { try { opts.onOpen(); } catch (e) {} }
          applyOpen();
          WFUI.lockBody();
          if (wantStack) {
            entry = { el: el, ctrl: ctrl };
            modalStack.push(entry);
            ensureGlobalEsc();
          }
          if (opts.backdrop !== false) el.addEventListener("click", onBackdrop);
          var start = resolveFocusTarget();
          if (wantFocus && start) { try { start.focus(); } catch (e) {} }
        },
        close: function () {
          if (!opened) return;
          opened = false;
          if (entry) {
            var idx = modalStack.indexOf(entry);
            if (idx >= 0) modalStack.splice(idx, 1);
          }
          el.removeEventListener("click", onBackdrop);
          applyClose();
          WFUI.unlockBody();
          if (wantRestore) WFUI.restoreFocus(opener);
          opener = null;
          if (typeof opts.onClose === "function") { try { opts.onClose(); } catch (e) {} }
        },
        isOpen: function () { return opened; }
      };
      return ctrl;
    },

    /* 系统「减少动态效果」是否开启（供脚本侧判断动画行为） */
    reduceMotion: reduceMotion
  };

  window.WFUI = WFUI;

  document.addEventListener("DOMContentLoaded", function () {
    bindHeader();
    bindNav();
    injectRail();
    bindTopSearch();
    bindReveal();
    bindToTop();
    stampYear();
    injectQuickNav();
  });
})();
