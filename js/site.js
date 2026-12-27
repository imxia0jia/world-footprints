/* ============================================================
   世界足迹 · 全站通用脚本（js/site.js）
   导航、移动菜单、滚动入场、回到顶部、顶部搜索、toast、弹窗焦点管理
   ============================================================ */
(function () {
  "use strict";

  function $(sel, root) {
    return (root || document).querySelector(sel);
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
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---- 顶栏全站搜索 ---- */
  function bindTopSearch() {
    var form = $("#topSearch");
    var input = $("#topSearchInput");
    if (!form || !input) return;

    var onWall = /wall\.html$/i.test(location.pathname);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var kw = (input.value || "").trim().slice(0, 30);

      if (onWall) {
        var feedSearch = $("#feedSearch");
        if (feedSearch) {
          feedSearch.value = kw;
          feedSearch.dispatchEvent(new Event("input", { bubbles: true }));
          var fw = document.querySelector(".feed-wrap");
          if (fw) fw.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      location.href = "wall.html" + (kw ? "?q=" + encodeURIComponent(kw) : "");
    });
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
    }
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
  });
})();