/* ============================================================
   Supabase 单例客户端 · js/client.js
   全站只在这里 createClient 一次；store.js / auth.js 都复用 window.WFSB。
   ============================================================ */
(function () {
  "use strict";
  var cfg = window.APP_CONFIG || {};
  var ok = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase && window.supabase.createClient);
  if (!ok) {
    window.WFSB = null;
    return;
  }
  try {
    window.WFSB = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  } catch (err) {
    console.error("[client] Supabase 初始化失败", err);
    window.WFSB = null;
  }
})();