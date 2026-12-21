/* ============================================================
   全局配置
   ------------------------------------------------------------
   想让大家都能看到彼此的照片，需要填下面两个值（Supabase）。
   不填也能正常运行：网站会自动降级为「本地演示模式」，
   照片存在浏览器 localStorage 里，只在本机可见。

   获取方式见 README.md「三步接入云端」。
   ============================================================ */
window.APP_CONFIG = {
  // 例：https://abcdefghijklmn.supabase.co
  supabaseUrl: "https://qathrxgzmlgcwnhyyqfx.supabase.co",

  // 例：eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....
  supabaseAnonKey: "sb_publishable_LbXxxmJfyuYOLvDdGPqYzQ_N_QyMzMk",

  // 数据库表名 & 存储桶名（与 supabase/schema.sql 保持一致）
  table: "footprints",
  bucket: "footprints",

  // 单张照片压缩后的最长边（像素）
  maxImageSize: 1440
};
