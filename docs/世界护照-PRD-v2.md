# 世界足迹 v2 · 最强版总方案（PRD v2）

| 项目 | 内容 |
| --- | --- |
| 所属工程 | 世界足迹 World Footprints（纯原生 HTML / CSS / JS + Leaflet + Supabase，**不引入 npm 构建**） |
| 文档版本 | v2.9 · 2026-12-23 已验收（新增 v2.9「站长后台」功能口径与变更记录；验收：语法 **27/27**（js 24 + data 3；新增 `js/admin.js`）、本地 E2E **165/165**（§15 站长后台 11 条，15.1–15.8）、console error 0；QA 通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 条备忘）、视觉走查整体通过（1 P1 + 4 P2 已修，对比度 70/70 PASS）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；v2.0 方案原文保留，现状以文首「变更记录（2026-12-21 更新）」、v2.3–v2.9 变更记录、各处「现状」注记与附录 C 为准） |
| 作者 | 产品亮点官「拾光」 |
| 前序文档 | `docs/世界护照-PRD.md`（v1，保留不动；v2 沿用其中「世界护照」全部规则） |
| 交付对象 | 青墨（视觉）、阿码（前端）、找茬（QA）、言姐（答辩），由拾光做需求守门与验收 |
| 当前状态 | 方案已进入落地：v2 代码、SQL 与演示数据已在云端上线并通过自动化验收（详见文首变更记录）；**本文档只写方案与口径，不包含页面代码** |
| 决策背景 | 用户拍板：「要做到最好的一版，创意可以多加，但应有的基本必须有，基础必须十分扎实」 |

---

## 变更记录（2026-12-21 更新）

> 本节记录 2026-12-21 下午起与 v2.0 初稿不同的真实口径。阅读 v2.0 正文时，凡涉及「邮件确认 / 忘记密码重置 / 演示账号」的段落，以本节与正文就地注记（`> 2026-12-21 现状`）为准。**2026-12-21 晚 v2.3「世界在发生」、v2.4「私信秒达」、v2.5「实时收官」与 v2.6「24 地标 + 世界攻略」的上线口径及验收数字见下方对应变更记录（v2.6 口径为语法 23/23、本地 E2E 119/119、控制台错误 0、打包 120 文件 / 8.14MB；云端 E2E 仍为 v2 阶段旧数据）。v2.7/v2.8/v2.9 最新数字以文首注记与对应变更记录为准。**
>
> **2026-12-23 已验收：v2.9「站长后台」已验收通过（`admin.html` 三态 + 概览 6 卡 + 足迹 / 评论 / 用户三 tab + 删除确认弹层；`supabase/schema-v2.9-admin.sql` 已在云端执行：`admins` / `is_admin()` / 三条管理员删除 RLS / RPC `admin_overview`、`admin_list_users`、`admin_delete_footprint`；头像菜单「站长后台」入口默认隐藏、仅管理员可见；不改旧表结构）；功能口径见下方 v2.9 变更记录。验收：语法 27/27（js 24 + data 3）、本地 E2E 165/165（§15 站长后台 11 条：15.1–15.8）、console error 0；QA 通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 条备忘；独立探针 21/21 分组通过）、视觉走查整体通过、与全站是一家（1 P1 + 4 P2 已全部只改 `css/admin.css` 修复，对比度 70/70 PASS，P3 9 条备忘）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。GitHub 仓库（https://github.com/imxia0jia/world-footprints）与 GitHub Pages（https://imxia0jia.github.io/world-footprints/）已上线，v2.7（`a5b5bbc`）→ v2.8（`0fc5fd4`）已推送，v2.9 已推送上线（`3c1a816` → 线上冒烟补丁 `0ce0a8b` / `c5bb02a`）。**
>
> **2026-12-23 已验收（历史）：v2.8「世界节日」已验收通过（首页 `#festivalStrip` 三态 + 15 地区 + `global` 共 113 条 + 贺卡 1080×1440；零新 SQL/新表/新请求）；功能口径见下方 v2.8 变更记录。验收：语法 26/26（js 23 + data 3）、本地 E2E 154/154（§14 新增 14 条，14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；QA 通过（P1/P2 已关闭；唯一 P1 为 E2E 断言硬耦合真实日期的测试代码修复，产品代码 0 改动；另有 7 条 P3 备忘）、视觉走查整体可用、与全站设计语言协调（2 P1 + 2 P2 已修，P3 保留建议）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。GitHub 仓库（https://github.com/imxia0jia/world-footprints）与 GitHub Pages（https://imxia0jia.github.io/world-footprints/）已上线，v2.8 已推送（`0fc5fd4`）。**
>
> **2026-12-22 已验收（历史）：v2.7「2026 旅人年鉴」已验收通过（`report.html` 纯派生七章年度报告 + 海报）；功能口径见下方 v2.7 变更记录。验收：语法 24/24（js 22 + data 2；`data/holidays.js` 属 v2.8 数据，不计入 v2.7 口径）、本地 E2E 140/140（§13 新增 21 条，13.0–13.13）、console error 0；QA 通过（P1/P2 已关闭）；视觉走查无 P1、整体可用；v2.7 已推送；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。**

### 1. 邮件策略调整（重要）

- **起因**：Supabase 项目因批量注册使用虚拟邮箱，退信率过高收到警告。
- **处置（MainAgent 已完成）**：
  1. Supabase Dashboard → Authentication **关闭 Confirm email**：注册即登录、不发确认邮件（实测注册直接返回会话）；
  2. 删除假账号 `wfqa*`；
  3. 前端「忘记密码？」面板改为**纯说明、不再发信**（`onForgot` / `resetPasswordForEmail` 调用已移除），面板文案：「演示站暂未开放邮件找回密码。忘了密码的话，换一个邮箱重新注册一个账号就行（演示账号密码向作者索取）。」
  4. `auth.js` 登录弹窗云端提示改为：「云端模式：账号由 Supabase Auth 保存，注册完直接登录，换台设备也能用同一个账号。」
- **对 A1 验收口径的影响**：v2.0 §3.1 的「确认邮件提示面板 / 重新发送 / 忘记密码重置」流程**已实现但因退信风险停用**；当前验收取「**注册即登录（不发信）+ 忘记密码只出说明 + 任何路径都不调用发信接口**」。如需恢复，必须先在 Supabase 配置自定义 SMTP（Authentication → Emails → SMTP Settings），再重新打开 Confirm email 开关并恢复 `auth.js` 的重置邮件代码（原流程见 §3.1）。
- **答辩口径**：不要说「注册要去邮箱确认」；正确说法：「演示站关闭了邮件确认，注册即登录；忘记密码目前给的是重新注册的说明，避免给不存在的邮箱发信——这是考虑到测试成本与退信风险做的取舍，要恢复就接自定义 SMTP。」

### 2. 演示账号与数据已落库（密码已脱敏，向作者索取）

| 角色 | 邮箱 | 密码 | 昵称 | 已落库数据 / 用途 |
| --- | --- | --- | --- | --- |
| 主演示 | `footprint.ayou@gmail.com` | 已脱敏（向作者索取） | 阿柚 | 长城 + 埃菲尔铁塔 2 条带图足迹（护照 2/24）；与 Kevin 互关；与 Kevin 有 3 条私信，其中 1 条未读（红点演示） |
| 副演示 | `footprint.kevin@gmail.com` | 已脱敏（向作者索取） | Kevin | 富士山 1 条带图足迹；与阿柚互关；给阿柚点赞、收藏、评论 |
| 非互关演示 | `footprint.zhouzhou@gmail.com` | 已脱敏（向作者索取） | 周周 | 故宫 1 条带图足迹；单向关注阿柚 → 演示「未互关不能私信」 |
| QA 回归（不对外展示） | `footprint.tester1@gmail.com` / `footprint.tester2@gmail.com` | 已脱敏（向作者索取） | 小满 / 阿岩 | 云端自动化 E2E 用；内容带 `[QA]`；跑完云端残留 `[QA]` 私信属预期，清理：`delete from public.messages where content like '[QA]%';` |

- 说明：演示邮箱为虚构地址、不会真的收到邮件；因 Confirm email 已关闭，三个演示账号可正常登录。密码已脱敏，不写入公开文档，对外口径统一为「演示账号密码向作者索取」。
- 答辩现场若需演示注册：用**真实邮箱**（任意格式正确的邮箱 + 密码 ≥6 位即可，注册即登录），不要用 `@example.com` 类明显不存在的域名，也不要在现场发邮件。
- 周周已有故宫不影响「阿柚去盖故宫」的演示：阿柚的护照仍是 2/24（故宫未收集）。

### 3. 自动化工作流上线（`scripts/`，MainAgent 维护，不进提交包）

- `node scripts/verify.mjs`：**一键验收**（语法检查 21 个文件 + 本地 E2E 95 项）；`--cloud` 加云端 E2E 79 项（v2 阶段数据）；`--syntax` 只查语法；`--json` 输出机器可读摘要。
- `node scripts/pack.mjs --sync-desktop`：**一键打包** `../世界足迹-期末作业.zip` + 同步桌面干净副本 `C:\Users\lenovo\Desktop\世界足迹`（排除 `.qa` / `scripts` / `.git` / `node_modules` / `*.zip`）。
- `node scripts/healthcheck.mjs`：**云端只读巡检** 7 项（REST 可达 / 5 张公开表 / RLS（messages、profiles 匿名不可读）/ 演示数据 / 4 条演示足迹 / 演示照片 HTTP 200 / Confirm email 已关闭 `mailer_autoconfirm=true`）；`--quiet` 只输出一行结论。
- **定时任务**：「世界足迹·云端巡检」每天 **20:17（Asia/Shanghai）** 云端只读巡检；正常只回 1–2 行简报，异常才列问题。
- **自动部署**（GitHub + Vercel，push 即上线）：尚未配置，等用户授权。
- 完整说明见 `docs/自动化工作流说明.md`。

### 4. 校验与交付结果（2026-12-21）

- 验收（2026-12-21 v2.4 口径）：语法检查 **21/21**；本地 E2E **95/95**；控制台错误 **0**；打包 **100 文件**。云端 E2E 为 v2 阶段旧数据（**77 PASS / 0 FAIL / 2 SKIP**，共 79 项；补充 23/23），v2.3 / v2.4 未重跑；Realtime 另做实测（此刻世界 INSERT 261ms / DELETE 772ms；v2.4 私信 354ms 到达对方页面）。
- 打包：`世界足迹-期末作业.zip` 已重打（约 4.97MB、100 个文件，不含 `.qa/`、`scripts/`）；桌面副本 `C:\Users\lenovo\Desktop\世界足迹` 同步为 100 个文件。
- 阿码的 v2.2 打磨轮已完成，QA P3 三项修正（超时回核文案 / 本地上传三段编号 / `safeMediaUrl` 拒绝反斜杠）+ 统一 `safeVideoUrl` 见下方 v2.3 变更记录第 3 条。
- 详见 `docs/回归报告-找茬.md`、`docs/代码审查报告-老秦.md`。

---

## 变更记录（v2.3 · 世界在发生）

> 2026-12-21 晚，v2.3「世界在发生 · 实时与连接」与 v2.4「私信秒达」均已上线并验收通过。本节记录 v2.3 的新增能力、云端 SQL 与验收数字；此前文档中的旧数字（19/19、70/70、55/55、95/96 文件）与 87/87 一律以 **21/21、95/95、100 文件** 为准（v2.4 见下方「变更记录（v2.4 · 私信秒达）」；**v2.5/v2.6 最新口径为 23/23、119/119、120 文件 / 8.14MB，见下方 v2.5/v2.6 变更记录**）。云端 E2E 的 79 项 / 77 PASS / 2 SKIP 保留，但注明为 **v2 阶段** 旧数据。

### 1. 新功能三件（全部零新表；新增 `js/daily.js`、`js/match.js`，升级 `js/ticker.js`）

| 功能 | 落点 | 口径 |
| --- | --- | --- |
| ① 「此刻世界」接入 Supabase Realtime | `js/ticker.js` + `js/store.js`（`WFStore.subscribeFootprints`）+ `js/net.js` | 云端模式在 30s 轮询兜底之上叠加 `postgres_changes` 订阅（`public.footprints` 的 INSERT / DELETE）：新留影秒级出现在最前面并带「新」高亮（约 5s），`#tickerLive`（`aria-live="polite"`）无障碍播报，点击条目打开详情；**断线 / 超时 / 本地演示一律静默降级**为 30s 轮询（`WFNet.poll`），不弹窗不打扰；Realtime payload 字段一律 `esc()` 后才进 DOM。 |
| ② 「今日一景 · 世界日历」 | `js/daily.js`（`WFDaily`），`index.html` 加载 | 每天按本地日期确定性选一座地标：`idx = (y * 372 + (m + 1) * 31 + d) % LANDMARKS.length`（同一天全站一致、跨日轮换）；展示封面（`safeMediaUrl`）、中英文名、国家 · 大洲、简介、「已有 N 位旅人在这里留影」；CTA「去这里打卡 →」复用首页 `focusLandmark + openCheckin`；附「本周最热地标 TOP3」（近 7 天 footprints 按地标计数，无数据隐藏）。本地 / 云端同一套，复用同一份 `WFStore.list()` 结果；拿不到 rows 时只隐藏人数与 TOP3、不报错。 |
| ③ 「同路人 · 足迹重合度」 | `js/match.js`（`WFMatch` 纯函数），`passport.html` / `follows.html` 加载 | **Jaccard 相似度**：两组 footprints 中有 `landmark_id` 的记录按 `landmark_id` 去重成集合（匿名 / 自由地点 / 无 `landmark_id` 的记录不计），`pct = round(\|A ∩ B\| / \|A ∪ B\| × 100)`；任一方没有地标足迹返回 `{ pct: 0, common: [] }`。护照页 / 关注页展示重合度与共同地标。不读写 DOM、不发请求。 |

### 2. 云端 SQL：`supabase/schema-v2.3-realtime.sql`

- 作用：把 `public.footprints` 加入 `supabase_realtime` publication（`alter publication supabase_realtime add table public.footprints`），供前端 `postgres_changes` 订阅；整文件幂等（已在发布中会 Notice 跳过，可重复执行）。
- 执行顺序：`schema.sql` → `schema-v2.sql` → `schema-v2.1.sql` → **`schema-v2.3-realtime.sql`**；**已在云端执行**（项目 `qathrxgzmlgcwnhyyqfx`）。
- 实测（云端，console 0 错误）：INSERT **261ms** 到达「此刻世界」页面，DELETE **772ms** 到达页面。
- 未执行本脚本也不会报错：频道订阅静默失败 / 退回 30s 轮询兜底，「此刻世界」仍可用，只是不是秒级。

### 3. QA P3 修正与统一视频校验

- **P3-1**：超时回核「已确认未生效」时给出明确文案（不再笼统一句失败）。
- **P3-2**：本地上传进度三段编号补齐（与云端压缩 / 上传 / 写入三段编号对齐）。
- **P3-3**：`safeMediaUrl` 拒绝含反斜杠的串（`\` 一律判不安全）。
- **统一 `safeVideoUrl`**：视频地址校验统一走 `safeVideoUrl`，放行本页 `blob:`（本地上传视频预览不被误杀；三处视频播放点均走 `safeVideo` / `safeVideoSrc`）。
- 抽查结论见 `docs/回归报告-找茬.md`「v2.2/v2.3/v2.4 抽查结论（找茬）」（含 v2.4 私信真机探针）。

### 4. 最新验收与交付结果（2026-12-21 晚 · v2.3）

- 语法检查 **21/21**（`js/` + `data/` 共 21 个 `.js`）；本地 E2E **95/95**（v2.4 口径；v2.3 上线时为 87/87）；控制台错误 **0**。
- 云端 E2E 保留 v2 阶段旧数据（v2.3 / v2.4 未重跑）：主脚本 **77 PASS / 0 FAIL / 2 SKIP**（共 79 项）+ 补充 **23/23**；v2.3 的 Realtime 另做实测：INSERT 261ms / DELETE 772ms，console 0 错误。
- 打包：`node scripts/pack.mjs --sync-desktop` → `世界足迹-期末作业.zip` 约 **4.97MB、100 个文件**（不含 `.qa/`、`scripts/`）；桌面副本 `C:\Users\lenovo\Desktop\世界足迹` 同步为 **100 个文件**。
- 变更记录：`v2.3 · 2026-12-21 · 拾光 · 文档对齐：新增本变更记录；D2 升级 Realtime + 降级口径；新增 D2+ 今日一景 / 同路人；补 schema-v2.3-realtime.sql；数字统一 21/21、95/95、100 文件`。

---

## 变更记录（v2.4 · 私信秒达）

> 2026-12-21 晚，v2.4「私信秒达」已完成并真机验证。私信页与未读红点接入 Supabase Realtime；`messages` 表本来就在 `supabase_realtime` publication 里（`schema-v2.sql` 已加入，**无需新增 SQL**），RLS 只投递收发双方的消息。最新验收数字：**语法 21/21、本地 E2E 95/95（新增 §10 共 8 条）、控制台错误 0、打包 100 文件（约 4.97MB）**。

### 1. 功能口径（私信 Realtime 加速 + 3s 轮询兜底）

| 项 | 口径 |
| --- | --- |
| 订阅 | `js/store.js` 新增 `WFStore.subscribeMessages({ uid, onInsert, onDelete?, onStatus })`：云端频道 `wf:messages:<uid>` 订阅 `postgres_changes` INSERT，回调前按 uid 再过滤一次（不信任 payload）；本地演示 / 未登录 / 无实时能力 → `onStatus("DISABLED")` 并返回 no-op 退订函数。 |
| 消息页（`js/messages.js`） | 登录后订阅（**与 3s 轮询并存**）：对方新消息立刻上屏，按 `id` 去重、按 `client_id + sender_id` 与本地乐观气泡原地替换（不出现两条、不残留「发送中」）；当前会话在底部时自动滚动，不在底部提示「有新消息 ↓」；窗口可见时自动标已读；`#msgLive`（`sr-only`，`aria-live="polite"`）播报「新私信 · 昵称 · 摘要（≤40 字）」；非当前会话实时更新左栏会话列表并带未读。 |
| 未读红点（`js/inbox.js`） | 登录后订阅 messages INSERT，发给自己的新私信到达即刷新未读数字（保留 15s 轮询兜底）。 |
| 生命周期与降级 | 登出 / 切号 / `pagehide` 退订（`removeChannel`）；断线 / 超时 / 本地演示静默降级回轮询，不弹窗、不报错。 |
| 安全 | Realtime payload 不信任：只挑白名单字段（`id` / `client_id` / 昵称 / 正文等）当纯字符串，渲染仍走 `esc()` / `textContent`；RLS（`auth.uid() = sender_id or auth.uid() = receiver_id`）保证只收到自己参与的私信。 |
| HTML | `messages.html` 新增 `#msgLive`（`sr-only`，`aria-live="polite"`）。 |

### 2. 真机实测（云端，`.qa/_probe-msg-realtime.cjs`，tester1 小满 → tester2 阿岩）

- 页面登录成功、频道 `SUBSCRIBED`；发送接口耗时 **919ms**；**私信从接口返回到对方页面出现仅 354ms**（实时推送，不是 3s 轮询），页面只出现 **1 条**；`#msgLive` 实时播报「新私信 · 小满 · …」；`read_at` 已自动标已读；console **0** 错误。
- 探针新建的关注与 `[QA]` 私信已清理（`follows` 回到 3 行演示数据，`qa_left=0`）。

### 3. 附带文案调整

- 关于页首屏文案改为「**一个人的小小念头 · 后来成了所有人的世界留言簿**」（`about.html`）；不进答辩稿引用也可以。

### 4. 最新验收与交付结果（2026-12-21 · v2.4）

- `node scripts/verify.mjs` → 语法 **21/21**、本地 E2E **95/95**（新增 §10 共 8 条：本地降级 / 模拟 INSERT 上屏 / 去重 / 转义 / 轮询合并 / 退订等）、控制台错误 **0**。
- 打包：`node scripts/pack.mjs --sync-desktop` → `世界足迹-期末作业.zip` 约 **4.97MB、100 个文件**；桌面副本 `C:\Users\lenovo\Desktop\世界足迹` 同步为 **100 个文件**。
- 云端 E2E 仍为 v2 阶段旧数据（79 项 / 77 PASS / 0 FAIL / 2 SKIP + 补充 23/23），v2.4 未重跑（按约束不跑云端 E2E）；Realtime 以真机探针为准（私信 354ms；此刻世界 INSERT 261ms / DELETE 772ms）。
- 旧数字（87/87 等）统一为 **21/21、95/95、100 文件**；抽查结论见 `docs/回归报告-找茬.md` §17。
- 变更记录：`v2.4 · 2026-12-21 · 拾光 · 文档对齐：新增本变更记录；§5.3 / §5.4 / §5.8 补私信 Realtime 口径与真机实测数字；数字统一 21/21、95/95、100 文件`。

## 变更记录（v2.5 · 实时收官）

> 2026-12-21 晚，v2.5「实时收官」完成并真机验证：私信已读秒回 + 首页此刻在线（Presence）。最新验收：**语法 23/23（js 21 + data 2）、本地 E2E 119/119（新增 §11 v2.5；后补 390 横向溢出与 12.6b 称号档位断言）、控制台错误 0、打包 120 文件 / 8.14MB**；云端 E2E 保留 v2 阶段旧数据（79 项 / 77 PASS / 0 FAIL / 2 SKIP + 补充 23/23，v2.5/v2.6 未重跑）。

### 1. 功能口径

| 项 | 口径 |
| --- | --- |
| `js/net.js` | `subscribeTable` 增 `onUpdate`（订阅 `postgres_changes` 的 UPDATE）；新增 `subscribePresence`（channel `wf:online`，presence sync 统计有非空 meta 的连接数） |
| `js/store.js` | `subscribeMessages` 增 `onUpdate`（仅回传 `mine(row)` 的 `read_at` 等更新）；新增 `subscribePresence`（channel `wf:online`；本地 / 未云端 / 无实时能力 → `DISABLED`） |
| `js/messages.js` | 已读秒回：订阅消息 UPDATE，对方标已读后发送方气泡 `.msg-state` 从「送达」秒变「已读」，只改该气泡、不整段重绘；导出 `simulateUpdate` 供本地 E2E 断言 |
| 首页此刻在线 | `js/ticker.js` 读取 `#nowOnline` / `#nowOnlineNum`（`index.html` 首屏，初始 `hidden`）；云端订阅 `wf:online`，`count > 0` 显示「N 位旅人在线」，`count = 0` 隐藏；本地 / `DISABLED` / 异常保持 hidden，重连后重订阅 |
| 统一文案 | 私信气泡状态「送达 / 已读」；在线人数「N 位旅人在线」，本地/断线自动隐藏，不伪造在线 |

### 2. 真机实测（2026-12-21）

- 发送 → 对方收到约 **0.1–0.2s**；对方已读 → 我方气泡「送达」→「已读」约 **1s**。
- 在线人数：双窗口在线显示 **2 人**；关闭其中一个页面后 **3 秒内**回落，全部关闭后隐藏。
- console 错误 0；本地 / 断线自动降级（已读回轮询、在线保持隐藏）。

### 3. 验收与文件

- `node scripts/verify.mjs` → 语法 **23/23**（js 21 + data 2）、本地 E2E **119/119**（其中 §11 v2.5 用例覆盖 `onUpdate` 已读秒回、Presence 在线人数、本地/断线隐藏与重连）。
- 修改文件：`js/net.js`、`js/store.js`、`js/messages.js`、`js/ticker.js`、`index.html`（`#nowOnline`）；无新增 SQL（Presence 不建表）。
- 变更记录：`v2.5 · 2026-12-21 · 拾光 · 文档对齐：新增本变更记录；§5.4 / §5.8 / 附录 C 补已读秒回与此刻在线口径；数字统一 23/23、119/119、120 文件 / 8.14MB（与 v2.6 同批）`。

---

## 变更记录（v2.6 · 24 地标 + 世界攻略）

> 2026-12-21 晚，v2.6 完成并封版：地标 **12→24**、新增「世界攻略 + 行程拼盘」；内容数据 `data/guides.js` 与 `docs/地标扩容文案-v2.6.md` 已接入。最新验收：**语法 23/23、本地 E2E 119/119（新增 §12 v2.6；后补 390 横向溢出与 12.6b 称号档位断言）、控制台错误 0、打包 120 文件 / 8.14MB**；云端 E2E 保留 v2 阶段旧数据（79 项 / 77 PASS / 0 FAIL / 2 SKIP + 补充 23/23，v2.6 未重跑）。新增 QA 文档 `docs/回归报告-v2.6-找茬.md`（结论：通过，P1/P2 已关闭）与 `docs/视觉走查-v2.6-青墨.md`（含 360 顶栏补修记录）已生成。

### 1. 地标扩容 12→24

- `data/landmarks.js` 追加 12 条（id：`angkor-wat` / `potala-palace` / `kiyomizu-dera` / `burj-khalifa` / `big-ben` / `sagrada-familia` / `neuschwanstein` / `iceland-aurora` / `grand-canyon` / `christ-redeemer` / `victoria-falls` / `great-barrier-reef`），共 24 地标，覆盖 6 大洲：亚洲 9、欧洲 7、非洲 2、北美洲 2、南美洲 2、大洋洲 2；文案（`desc` 40–60 字、`spot`、`best`）见 `docs/地标扩容文案-v2.6.md`。
- 新增 12 张封面 `assets/img/<id>.jpg`（1400×1050，Wikimedia Commons；作者/许可见 `docs/图片来源-v2.6.md`）；`assets/img/` 共 29 张（24 地标 + 2 自由地点示例 + 3 关于页配图）。
- 全站硬编码 12 → 动态 `LANDMARKS.length`（静态回退 24）：地图 24 点、图鉴 24 卡（4:5）、护照 24 枚章（6×4）、`passport.html`「PAGE 01 · 24 STAMPS」「COMPLETE 24/24」、`css/passport.css` 网格与旋转角扩到 24、集章海报 `js/poster.js` 6×4 排布；`js/app.js` 集满文案动态化。
- 称号档位说明：v2.6 起按 24 枚体系重标定——0「初来乍到」/ 1–3「刚刚启程」/ 4–8「跨洲旅人」/ 9–14「远行者」/ 15–20「环球候补」/ 21–24「环球集章家」；`js/stamp.js` 的 `titleFor` 与 `js/poster.js` 的 `titleForCount` 同规则。

### 2. 世界攻略 + 行程拼盘

| 项 | 口径 |
| --- | --- |
| 页面 | 新增 `guides.html` + `css/guides.css` + `js/guides.js`（`window.WFGuides`）；数据 `data/guides.js`（`window.GUIDES`，24 个地标 key，每项 9 字段：`hook` / `days` / `season` / `transport` / `highlights[3]` / `tips[3]` / `photo` / `route` / `nearby`） |
| 攻略卡 | 24 张：封面（`WFNet.safeMediaUrl`）、GUIDE No.、建议天数、最佳季节、一句话 hook；大洲筛选 chips（全部 24 · 亚洲 9 · 欧洲 7 · 非洲 2 · 北美洲 2 · 南美洲 2 · 大洋洲 2，动态计数）+ 搜索（地标名 / 英文名 / 国家） |
| 详情弹层 | 怎么去 / 亮点玩法×3 / 实用贴士×3 / 拍照机位与时间 / 半日或一日路线 / 顺路周边；底部「看地标详情」「去打卡」；支持 `guides.html#<id>` 深链、Esc 关闭、焦点圈定/归还、`aria-modal` |
| 行程拼盘 | 按 2 / 3 / 5 / 7 天装箱：按 `GUIDES[id].days` 确定性挑选，同大洲优先连排、不重复、尽量用满，可「换一组」（同一组输入可复现） |
| 空态与提示 | 搜索无结果空态；首屏固定提示「出行前请以官方最新公告为准」；全文不写具体票价、不写精确开放时间（稳定事实与体验建议为主） |
| 入口 | 全站 `rail-nav` 增「攻略」（8 个旧页 + 新页，共 9 页）；index 今日一景旁「看攻略 →」、landmarks 图鉴入口、`app.js` 详情弹窗「看这份攻略」 |

### 3. 验收与文件

- `node scripts/verify.mjs` → 语法 **23/23**（js 21 + data 2）、本地 E2E **119/119**（§12 v2.6 覆盖：24 地标、24 张攻略卡、大洲筛选计数、搜索、详情弹层与 `#<id>` 深链、行程拼盘、空态；另有 390 视口横向溢出断言与 12.6b 称号档位断言）；控制台错误 0。
- `node scripts/pack.mjs` → `世界足迹-期末作业.zip` **8.14MB / 120 文件**；桌面副本同步 120 文件。
- 新增文件：`guides.html`、`css/guides.css`、`js/guides.js`、`data/guides.js`、12 张新封面、`docs/图片来源-v2.6.md`、`docs/地标扩容文案-v2.6.md`；修改：`data/landmarks.js`、全站 9 页 rail、`index.html` / `landmarks.html` / `js/app.js`、`passport.html` / `css/passport.css` / `js/poster.js`、README、答辩讲稿/PPT 大纲、文案包、视觉交付说明、自动化工作流说明等。
- QA 与走查文档：`docs/回归报告-v2.6-找茬.md`（结论：通过，P1/P2 已关闭）、`docs/视觉走查-v2.6-青墨.md`（含 360 顶栏补修记录）；图片来源见 `docs/图片来源-v2.6.md`。
- 变更记录：`v2.6 · 2026-12-21 · 拾光 · 文档对齐：新增本变更记录；地标口径 12→24；新增世界攻略/行程拼盘口径；当前验收数字统一 23/23、119/119、120 文件 / 8.14MB；称号档位按 24 枚重标定；历史 v2.3/v2.4 段落保留`。

### 4. 收尾同步（2026-12-21 晚）

- 复测：`node scripts/verify.mjs` → 语法 **23/23**、本地 E2E **119/119**（较上轮新增 390 视口横向溢出断言 + 12.6b 称号档位断言）、console error 0；`node scripts/pack.mjs` → `世界足迹-期末作业.zip` **8.14MB / 120 文件**（`docs/` 新增两份 v2.6 QA 文档后 120 文件）；桌面副本 120 文件。
- 称号档位随 24 枚体系重标定（`js/poster.js:18-26`、`js/stamp.js`）：0「初来乍到」/ 1–3「刚刚启程」/ 4–8「跨洲旅人」/ 9–14「远行者」/ 15–20「环球候补」/ 21–24「环球集章家」。
- 新增文档纳入目录/清单：`docs/回归报告-v2.6-找茬.md`（QA 结论：通过，P1/P2 已关闭）、`docs/视觉走查-v2.6-青墨.md`（含 360 顶栏补修记录）、`docs/图片来源-v2.6.md`。
- 已修项：guides 窄屏筛选条溢出（`css/guides.css`）、海报大洲行 `fitText` + 底部两行上移（`js/poster.js`）、`guides.html` `<noscript>`、集满 COMPLETE 钢印不再压格（`css/passport.css`）、to-top 避让发布 FAB（`css/guides.css` / `css/about.css`）、搜索框 `focus-visible` 金色描边（`css/guides.css`）、6 张弹层封面取景上移（`css/guides.css`）、360 顶栏微调（`css/shell.css`）。
- 云端 E2E 仍为 v2 阶段旧数据（79 项 / 77 PASS / 0 FAIL / 2 SKIP + 补充 23/23），v2.6–v2.8 未重跑。

---

## 变更记录（v2.7 · 2026 旅人年鉴）

> 2026-12-22 已验收：新增「2026 旅人年鉴」页面（`report.html`）——把既有足迹数据纯派生为可逐屏翻开的年度报告。**零新 SQL、零新表、零新请求**；本地演示模式与云端模式都可用。**验收：语法 24/24（js 22 + data 2；`data/holidays.js` 属 v2.8 数据，不计入 v2.7 口径）、本地 E2E 140/140（§13 新增 21 条，13.0–13.13）、console error 0；QA 通过（P1/P2 已关闭）；视觉走查无 P1、整体可用；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）**。

### 1. 功能口径

| 项 | 口径 |
| --- | --- |
| 页面与文件 | 新增 `report.html` + `css/report.css` + `js/report.js`（`window.WFReport = { state, buildModel, render, openPoster, closePoster, … }`）；`report.html?nick=<昵称>` 看别人的年鉴，未知 / 匿名给友好空态；切换昵称用 `history.replaceState`；**不改变 rail 主导航项数量** |
| 七章结构 | 封面 Hero（eyebrow `WORLD FOOTPRINTS · ANNUAL REPORT`；大标题 `2026` + `旅人年鉴`；昵称 + 称号；开场白）→ 第一章数字（盖章 N/24、足迹 N、大洲 N/6、自由地点、获赞/回话）→ 第二章大洲（6 项固定顺序：亚洲 → 欧洲 → 非洲 → 北美洲 → 南美洲 → 大洋洲）→ 第三章月份（1–12 月热力 + 最高月份高亮）→ 第四章年度高光（获赞+评论最高足迹，展示封面 / message / 地点 / 日期）→ 第五章同路人（Jaccard 重合度 > 0 TOP3，链 `passport.html?nick=`）→ 第六章下一站（排除累计已盖章 TOP3，带「看攻略」`guides.html#<id>` 与「去打卡」`index.html?lm=<id>#checkin`；24 枚已集满显示「24 枚已集满」）→ 结尾年度关键词 + 年鉴海报 |
| 数据口径 | 年份 = 当前本地年份（2026）；`yearRows` 按目标昵称与日期（`visit_date` 优先，缺失取 `created_at` 的 `YYYY-MM-DD`）过滤；年度盖章按 `landmark_id` 去重计数（分母 `LANDMARKS.length` = 24）；大洲、月份、高光（score=赞+评论，并列取最新，全 0 取最新一条）、同路人（`WFMatch` 口径：共同盖章数 ÷ 并集，TOP3）、下一站（其他旅人去过次数 → 全站热度 → `LANDMARKS` 顺序，TOP3）、年度关键词、心情、称号均复用既有接口 / 常量（`WFStore`、`LANDMARKS`、`WFStamp.titleFor`、`WFMatch`、`WFDaily`）；全站称号仍按累计数；`hasData=false` 时照常渲染并给空态，不报错 |
| 年度关键词 | 按年度盖章最多的大洲映射：亚洲「东方漫游者」/ 欧洲「欧陆漫步者」/ 非洲「旷野远行者」/ 北美洲「新大陆探索者」/ 南美洲「云端寻城者」/ 大洋洲「南半球追风者」；无盖章 →「待启程的人」；并列按 亚洲 → 欧洲 → 非洲 → 北美洲 → 南美洲 → 大洋洲 取先；6 个关键词释义见 `docs/旅人年鉴-v2.7-文案.md` |
| 入口 | `js/auth.js` 头像菜单新增「2026 年鉴」；`me.html` 护照入口旁「翻开我的 2026 年鉴 →」；`passport.html` 操作区（自己的护照 → `report.html`；看别人 → `report.html?nick=<昵称>`）；不改 `index.html` rail 主导航项数量、不改全站页脚 |
| 海报 | Canvas 750×1334 纯本地绘制（不加载外域图片、离线可生成）：深底 + 金线边框 +「2026 旅人年鉴」+ 昵称 + 称号 + 年度关键词 + 四格数字（盖章 N/24、足迹 N、大洲 N/6、自由地点 N）+ 高光地标名与 `message` 摘录（`fitText` 截断、不得穿框）+ `世界足迹 · World Footprints` + `wf · 2026`；弹层 `#rpPosterModal` 支持 `aria-modal`、Esc 关闭、遮罩点击关闭、焦点圈定/归还、「下载 PNG」「复制年鉴链接」；文案见文案包 §四 |
| 门页与空态 | 未登录门页「登录后翻开你的 2026 旅人年鉴」+「登录 / 注册」+「先看看 阿柚 的 2026 年鉴 →」；查无此人 / 匿名「没找到这位旅人的年鉴」；加载 200ms 延迟显示；失败重试块；新账号 0 足迹整页可看、各章空态、结尾 CTA「去盖下第一枚章 →」；六档空态与补充态见文案包 §二 |

### 2. 验收与文档（2026-12-22 已回填）

- `node scripts/verify.mjs`：语法 **24/24**（js 22 + data 2；`data/holidays.js` 属 v2.8 数据，不计入 v2.7 口径）、本地 E2E **140/140**（§13 新增 21 条，13.0–13.13，覆盖阿柚视图/数字、大洲 6 格、12 月热力、高光卡、同路人空态、下一站 3 卡不含 great-wall / eiffel、年度关键词「东方漫游者」、`?nick=Kevin` 与查无此人、海报 canvas 750×1334 + 下载按钮 + Esc、三处入口、390×844 无横向溢出、新账号 0 足迹空态等）、console error **0**。
- `node scripts/pack.mjs --sync-desktop`：打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- 视觉走查：`docs/视觉走查-v2.7-青墨.md` 结论 **无 P1、整体可用**；P2 三项已修（月份柱状条固定高度 156/122/108px 并 `calc(var(--rp-h,8%)*0.42)`；圆点 `:focus-visible` 金色描边 2px；圆点导航隐藏断点 1360→1439px）；P3 一项已修（海报关闭按钮 40×40）；其余 P3 建议未改（eyebrow 折行、海报引文截断「值得。…」、me.html 360 按钮宽窄、小字偏小）。QA：`docs/回归报告-v2.7-找茬.md` 结论 **通过，P1/P2 已关闭**（2 个 P2 已修：`?nick=匿名旅人` 走空态；空账号 Hero 开场白改为「2026 年，你的地图还留着第一枚章的位置。」；另有 P3 备忘）。
- 文案与文档：`docs/旅人年鉴-v2.7-文案.md` 已落地（各章标题与开场白模板、六档空态、6 个年度关键词释义、海报文案、答辩一句话介绍）；README、本 PRD、答辩讲稿、答辩 PPT 大纲、自动化工作流说明、视觉交付说明已按 v2.7 实测口径回填；QA / 视觉走查文档已生成；v2.6 实测 23/23、119/119、120 文件 / 8.14MB 保留为上一版本记录。
- 变更记录：v2.7 · 2026-12-22 · 拾光 · 收尾回填：统一回填 v2.7 实测口径（语法 24/24、本地 E2E 140/140、console 0、QA 通过、视觉走查无 P1）、GitHub 仓库与 Pages 部署信息；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；未改代码、未 commit。

---

## 变更记录（v2.8 · 2026-12-23 世界节日）

> 2026-12-23 已验收：新增「世界节日 · 节日祝福与提醒」——首页 `#festivalStrip` 位于「此刻世界」之后、「今日一景」之前，按本地日期展示三态节日提醒，支持 15 个地区 + `global` 切换与 1080×1440 节日贺卡。**零新 SQL、零新表、零新请求**；本地演示模式与云端模式都可用。**验收：语法 26/26（js 23 + data 3）、本地 E2E 154/154（§14 新增 14 条：14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；QA 通过（P1/P2 已关闭；唯一 P1 为 E2E 断言硬耦合真实日期的测试代码修复，产品代码 0 改动；另有 7 条 P3 备忘）；视觉走查整体可用、与全站设计语言协调（2 P1 + 2 P2 已在 `css/festival.css` 修复，P3 保留建议）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）**。

### 1. 功能口径

| 项 | 口径 |
| --- | --- |
| 页面与文件 | 新增 `data/holidays.js`（`window.WFHolidays`）+ `js/festival.js`（`window.WFFestival`）+ `css/festival.css`（`fs-` 前缀）；`index.html` 只新增样式、`<section id="festivalStrip" hidden>` 占位与脚本，位于「此刻世界」`#nowStrip` 之后、「今日一景」`#daily` 之前；**不改其它页面与 rail 主导航项数量** |
| 数据口径 | 15 个地区 + `global`，共 **113 条**节日；每地区 6–10 个，`global` 3 个；每条 `md` 或 `dates` 二选一；`greeting` / `wish` 均 ≤36 字；文件顶部注明「仅作祝福/提醒，不代表官方放假安排」；2026/2027 日期与来源链接见 `docs/世界节日-v2.8-文案与日期.md` |
| 三态与地区 | 三态：`today`（今天过节 → 祝福语 +「生成节日贺卡」）/ `soon`（≤14 天 → 预祝提醒 +「提前写张贺卡」）/ `later`（其余日子 →「下个节日」紧凑行）；地区探测 `localStorage wf_region_v1` → 浏览器时区 → `cn` 三级回退；地区弹层 `#fsRegionPop` 支持键盘 / Esc / 点外部关闭；`otherToday` 非空提示「同一天，世界另一端也在过节」 |
| 贺卡 | 弹层 `#fsCardModal`（`aria-modal`、Esc / 遮罩关闭、焦点圈定/归还）；Canvas **1080×1440** 纯本地绘制（深底金线 + 节日信息 + 祝福语/预祝语 + 昵称与品牌落款，`fitText` 防溢出）；「下载 PNG」文件名 `wf-festival-{id}-{YYYYMMDD}.png`、「复制祝福语」 |
| 失败与降级 | 数据缺失 / 解析异常 / 本地日期异常时静默隐藏 `#festivalStrip`，不阻塞首页其它模块；不请求外部接口、不写云端、不新增 SQL / 表 / SSR / 构建步骤 |

### 2. 验收与文档（2026-12-23 已回填）

- `node scripts/verify.mjs`：语法 **26/26**（`js/` 23 + `data/` 3）、本地 E2E **154/154**（§14 新增 14 条：14.1–14.11 + 14.4b/14.5b/14.6b，覆盖三态、地区切换与回退、贺卡 canvas 1080×1440 / 下载 / 复制 / Esc、`#festivalStrip` 位于 `#nowStrip` 与 `#daily` 之间、390/360 无横向溢出等）、console error **0**。
- `node scripts/pack.mjs --sync-desktop`：打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- QA：`docs/回归报告-v2.8-找茬.md` 结论 **通过，P1/P2 已关闭**；唯一 P1 为 `.qa/e2e-v2-local.js` §14 断言硬耦合真实日期的测试代码修复，**产品代码 0 改动**；另有 7 条 P3 备忘。
- 视觉走查：`docs/视觉走查-v2.8-青墨.md` 结论 **整体可用、与全站设计语言协调**；2 P1 + 2 P2 均在 `css/festival.css` 修复：P1-1 地区弹层被 `#daily` 盖住（`.fs-card` animation `both`→`backwards`）；P1-2 ≤520px 地区弹层溢出；P2-1 ≤1023 弹层 `max-height:min(260px,30dvh)`；P2-2 `.fs-note` 对比度 3.36→5.17；P3 保留建议（如 Windows 下国旗 emoji 显示两字母）。
- 文案与文档：`docs/世界节日-v2.8-PRD.md` 与 `docs/世界节日-v2.8-文案与日期.md` 已按实测回填；README、本 PRD、答辩讲稿、答辩 PPT 大纲、自动化工作流说明、视觉交付说明已同步 v2.8 口径；v2.7 实测 24/24、140/140 保留为上一版本记录。

---
## 变更记录（v2.9 · 2026-12-23 站长后台）

> 2026-12-23 已验收：新增「站长后台」——把管理员角色绑定到站长账号，登录一次后会话长期保持；`admin.html` 三态（未登录门页 / 非管理员无权限页 / 管理员视图），管理员视图 = 概览 6 卡 +「足迹 / 评论 / 用户」三 tab + 删除确认弹层；头像菜单新增默认隐藏的「站长后台」入口，仅管理员登录后显示；`supabase/schema-v2.9-admin.sql` 已在云端执行（`admins` 表 / `is_admin()` / 三条管理员删除 RLS / RPC `admin_overview`、`admin_list_users`、`admin_delete_footprint`）；不新增 rail 主导航项，不改旧表结构与 v2.7 / v2.8 功能。**验收：语法 27/27（js 24 + data 3）、本地 E2E 165/165（§15 站长后台 11 条：15.1–15.8）、console error 0；QA 通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 条备忘；独立探针 21/21 分组通过）；视觉走查整体通过、与全站是一家（1 P1 + 4 P2 已全部只改 `css/admin.css` 修复，对比度 70/70 PASS，P3 9 条备忘）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）**。

### 1. 功能口径

| 项 | 口径 |
| --- | --- |
| 页面与文件 | 新增 `admin.html` + `css/admin.css` + `js/admin.js`（`window.WFAdmin`）；`js/auth.js` 头像菜单新增「站长后台」入口（`#userMenuAdmin`，默认 `hidden`，异步 `rpc('is_admin')` 后仅管理员显示）；`admin.html` 带 `noindex,nofollow`；不新增 rail 主导航项 |
| 三态 | ① 未登录（无会话或本地演示模式）→ 门页「站长后台 / 仅站长可见 · 请用站长账号登录」+「登录」，不渲染任何管理数据；本地演示模式提示仅在云端模式可用；② 已登录非管理员 → 无权限页「这里没有你要找的东西」+ 返回首页；③ 管理员 → 问候语取当前会话昵称（不写死）+ 概览 6 卡 + 三 tab |
| 管理员视图 | 概览 6 卡（用户 / 足迹 / 评论 / 点赞 / 关注 / 私信，来自 `admin_overview`）；三 tab「足迹 / 评论 / 用户」：足迹最新 100 条、评论最新 100 条、用户表来自 `admin_list_users`（昵称 / 邮箱 / 注册时间 / 最近登录 / 足迹数，按注册倒序）；顶部「刷新」重拉概览 + 当前 tab；加载骨架 / 空态 / 失败态行内提示不崩溃 |
| 删除确认弹层 | 显式二次确认（`role="dialog"`、`aria-modal`），默认焦点在「取消」；Esc / 遮罩 / X 取消并归还焦点；删足迹先 `rpc('admin_delete_footprint', { p_id })`，成功后再尽力 `storage.from('footprints').remove([...paths])`，storage 失败不阻塞并 toast「记录已删，文件清理失败」；删评论走 `from('comments').delete().eq('id', id)`；失败保留弹层并显示错误、忙碌态防重复 |
| 权限与安全 | 真正防线是服务端 `is_admin()` + RLS + RPC；`admins` 表开启 RLS 并 `revoke all from anon, authenticated`，前端读不到管理员名单；前端不写死站长邮箱 / uid / token；`admin.html` 不出现真实账号信息，文档统一脱敏为「站长账号（已脱敏）」/ `<站长邮箱>` / `<站长 uid>`；换号 / 登出时先清旧视图并重置 `isAdmin`，确认弹层开着时登出会关闭弹层并解除滚动锁 |
| 失败与降级 | `is_admin` 报错 / 超时 → 门页提示，不渲染管理数据、不抛全局 console.error；`admin_overview` 报错 / 超时 → 概览卡显示「—」+ 行内提示，列表照常；非管理员即使强行调 RPC 也会被数据库拒绝 |

### 2. 验收与文档（2026-12-23 已回填）

- `node scripts/verify.mjs`：语法 **27/27**（`js/` 24 + `data/` 3；新增 `js/admin.js`）、本地 E2E **165/165**（§15 站长后台 11 条：15.1–15.8，覆盖未登录门页、本地/非管理员无权限、三 tab 渲染、删除足迹确认与取消 / 确认 / storage 失败、删除评论、390 无横向溢出、头像菜单仅 admin 出现入口）、console error **0**。
- `node scripts/pack.mjs --sync-desktop`：打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- QA：`docs/回归报告-v2.9-找茬.md` 结论 **通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 条备忘）**——P2-1 换号窗口串号（`js/auth.js` 1 处 + `js/admin.js` 6 处：换号 / 登出先清旧视图、重置 `isAdmin`）；P2-2 确认弹层开着时登出 / 会话失效（登出时关闭弹层并解锁 `body.is-locked`）；独立探针 **21/21 分组通过**。
- 视觉走查：`docs/视觉走查-v2.9-青墨.md` 结论 **整体通过、与全站是一家**；1 项 P1 + 4 项 P2 已全部只改 `css/admin.css` 修掉并复测：P1-1 `admin` 页 `.to-top` 缺样式（补整节固定圆形按钮）；P2-1 ≤760 列表行折行错位；P2-2 危险按钮对比度 3.51→6.15；P2-3 禁用态 1.9→4.85；P2-4 用户表 `th.ad-num` 右对齐；P2-5 骨架行高 84px；对比度 **70/70 PASS**；P3 9 条备忘（tab 方向键、删除后焦点、忙碌宽度抖动等未改）。
- 文档：`docs/站长后台-v2.9-PRD.md` 已回填验收；README、本 PRD、答辩讲稿、答辩 PPT 大纲、自动化工作流说明、视觉交付说明已同步 v2.9 口径；`v2.8` 部署口径更新为已推送（`0fc5fd4`）。

---
## 0. 一页速览（给赶时间的人）

- **新版一句话定位**：世界足迹 2.0，一本会生长的《世界留言簿》——把足迹钉上地图，把地标盖成护照，把同路的人聊成朋友。
- **答辩卖点（79 字）**：我们把打卡做成一本会生长的《世界留言簿》：24 枚汉字印章集满世界护照，互相关注即可私信同行；账号、弱网、安全全部按上线标准打磨。记录、收集、相遇，一次讲完。
- **四大模块与优先级**：

| 模块 | 定位 | 优先级 | 结论 |
| --- | --- | --- | --- |
| **A 基础加固** | 账号、弱网、写操作、校验、状态、无障碍、RLS、数据、性能 | **P0 · 最高** | 必须十分扎实；先做，其他模块都建在它上面 |
| **B 世界护照 · 地标集章** | 主线亮点（v1 方案沿用，v2.6 扩为 24 枚） | **P0** | 24 枚印章 + 落章动效 + 新章入册提示条 |
| **E 24 地标 + 世界攻略（v2.6 已上线）** | 内容扩容与出行工具 | **已上线** | 地标 12→24（地图/图鉴/护照/海报全同步）；`guides.html` 24 张攻略卡 + 大洲筛选/搜索 + 详情弹层 + 行程拼盘（2/3/5/7 天）+ 首屏「出行前请以官方最新公告为准」 |
| **F 2026 旅人年鉴（v2.7 已验收）** | 年度报告与传播 | **P1** | `report.html` 纯派生七章年度报告（数字 / 大洲 / 月份 / 高光 / 同路人 / 下一站 / 年度关键词）+ 750×1334 海报；零新 SQL、零新表、零新请求；验收 语法 24/24、本地 E2E 140/140（§13 新增 21 条，13.0–13.13）、console error 0；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23） |
| **G 世界节日（v2.8 已验收）** | 节日祝福与提醒 | **P1** | 首页 `#festivalStrip`（此刻世界之后、今日一景之前）三态 today/soon≤14/later + 15 地区 + `global` 共 113 条 + 1080×1440 贺卡 Canvas；零新 SQL、零新表、零新请求；验收 语法 **26/26**、本地 E2E **154/154**（§14 新增 14 条，14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23） |
| **H 站长后台（v2.9 已验收）** | 管理全站内容 | **P1** | `admin.html` 三态 + 概览 6 卡 + 足迹 / 评论 / 用户三 tab + 删除确认弹层；`admins` / `is_admin()` / 三条管理员删除 RLS / RPC（`schema-v2.9-admin.sql` 已执行）；头像菜单入口仅管理员可见；验收 语法 **27/27**、本地 E2E **165/165**（§15 站长后台 11 条，15.1–15.8）、console error 0；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23） |
| **C 好友 + 私信聊天** | 用户点名要的社交闭环 | **P0** | 互关即好友（不做好友申请表）；P0 用短轮询，Realtime 为 P1 增配（v2.4 已接私信 Realtime；v2.5 已接已读秒回与首页此刻在线 Presence，轮询/隐藏兜底） |
| **D 创意加分项** | 叙事包装与传播彩蛋 | **P1 / P2** | 做 D1 概念包装 + D2 此刻世界 + D3 地图连线；有余力再上 D4 集章海报；AI 不做进主线 |

- **关键结论（不用再讨论）**：
  1. 好友 = 互相关注，不新增好友申请表；取关后历史会话只读、不能再发。
  2. 私信实时方案：**P0 短轮询**（当前会话 3s、列表 15s，隐藏暂停、失败退避）；**P1 再加 Supabase Realtime 作加速层、轮询兜底**（v2.4 已上线：私信与未读红点接 Realtime，3s 轮询保留兜底，断线静默降级）。
  3. 身份映射新增 `profiles` 表（uid ↔ 昵称）与 `messages` 表（uid 权限），全部写进 `supabase/schema-v2.sql`，旧 `schema.sql` 不动。
  4. 安全：现行 `footprints` 删除策略有 **`owner_id is null` 可被任何人删除** 的高危漏洞，`comments_delete_own using(true)`、`likes/favorites/follows using(true)` 均须收紧（§3.7）。
  5. 网络不稳：所有读请求加超时 + 重试 + 过期缓存兜底；写请求不盲目自动重试，改用幂等键与「状态核对」。
  6. 不为新功能加 npm / 框架 / 外链 CDN；所有新增能力仍是一个 HTML + 一个 CSS + 一个 JS 的站点风格（v2.6 攻略页同样如此：`guides.html` + `css/guides.css` + `js/guides.js` + `data/guides.js`）。
  7. **v2.5–v2.9 增量已上线**：v2.5 实时收官（已读秒回、首页 `#nowOnline`「N 位旅人在线」Presence）；v2.6 地标 12→24、世界攻略 + 行程拼盘；v2.7 `report.html` 七章年度报告 + 海报；v2.8 首页世界节日三态 + 15 地区 + 贺卡；v2.9 站长后台（三态 + 概览 6 卡 + 足迹 / 评论 / 用户三 tab + 删除确认弹层，管理员角色绑定站长账号，RLS + RPC 双防线）；当前验收语法 **27/27**（js 24 + data 3）、本地 E2E **165/165**（§11–§15）、console error 0；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；称号档位按 24 枚重标定（0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家）。

---

## 1. 定位升级

### 1.1 一句话定位

> **世界足迹 2.0 · 一本会生长的《世界留言簿》**：把足迹钉上地图，把地标盖成护照，把同路的人聊成朋友。

### 1.2 答辩卖点（≤100 字）

> 我们把打卡做成一本会生长的《世界留言簿》：24 枚汉字印章集满世界护照，互相关注即可私信同行；账号、弱网、安全全部按上线标准打磨。记录、收集、相遇，一次讲完。

*（共 79 字，含标点与数字，可直接放进 PPT 亮点页。）*

### 1.3 产品叙事：三层闭环

| 层 | 用户要什么 | 站内落点 | 页面/能力 | 与 v1 的关系 |
| --- | --- | --- | --- | --- |
| **记录 · 共享** | 把美好瞬间留下来，让大家看见 | 世界留言簿的「留言页」 | 首页地图打卡、足迹墙、地标图鉴、我的足迹、关注、世界攻略 | 现有六页 + v2.6 攻略页，v2 做基础加固与概念包装 |
| **收集 · 成就** | 我的旅行有迹可循、有东西可晒 | 留言簿里的「纪念页」 | **世界护照 · 24 枚地标印章**、集章海报、称号、地图连线 | v1 亮点，v2 沿用规则并补衔接；v2.6 扩为 24 枚 |
| **相遇 · 关系** | 和同路的人说上话 | 留言簿页脚的「悄悄话」 | **好友（互关）+ 私信聊天**、未读红点 | v2 新增核心模块 |

一句话讲清产品：**记录是入口，护照是留下来的理由，私信是再回来的理由；而账号、弱网、安全是让这三件事在答辩现场不出丑的底座。**

### 1.4 三条产品原则

1. **基础优先**：任何亮点都不能建立在「网络好、状态干净、用户不犯错」的假设上。A 模块不完成，不上 B/C。
2. **零新依赖**：不引入 npm、构建工具、UI 框架、第三方聊天 SDK；只多用已有的 Supabase Auth / Database / Storage /（可选）Realtime。新增时优先复用现有模型（如互关即好友）。
3. **现场可演**：每个功能都必须有「云端 + 本地」「成功 + 失败」两条可演示路径；答辩前准备录屏兜底。

---

## 2. 模块全景与优先级

### 2.1 总览

| 模块 | 子项 | 优先级 | 预估（人时） | 依赖 | 必做 / 余力 |
| --- | --- | --- | --- | --- | --- |
| **A 基础加固** | A1 账号全链路 | P0 | 2.5h | 无 | 必做 |
| | A2 网络韧性（超时/重试/缓存/横幅） | P0 | 1.5h | 无 | 必做 |
| | A3 写操作失败提示与重试 | P0 | 2h | A2 | 必做 |
| | A4 表单与文件校验、上传进度 | P0 | 1.5h | 无 | 必做 |
| | A5 空 / 加载 / 错误 / 断网 四态 | P0 | 1.5h | A2 | 必做 |
| | A6 移动端响应式与无障碍 | P0 | 1.5h | 入口改版 | 必做 |
| | A7 RLS 复核与收紧 | P0 | 2h | 无 | 必做（至少修复越权删除） |
| | A8 测试数据清理与种子数据 | P0 | 1h | A7 | 必做 |
| | A9 性能（首屏 / 图片 / 请求） | P0 | 1h | 无 | 必做 |
| | QA 回归（A 部分） | P0 | 2h | A1–A9 | 必做 |
| **B 世界护照** | v1 护照页 + 集章规则 + 落章动效 | P0 | 9h（阿码 4 + 青墨 5） | A2/A5/A6 | 必做 |
| | 详情弹层、集满弹层、me 摘要卡 | P1 | 3.5h | B 核心 | 余力再做 |
| **C 好友 + 私信** | SQL（profiles/messages/RLS） | P0 | 1.5h | A7 同批执行 | 必做 |
| | Store API（云端 + 本地） | P0 | 2h | SQL | 必做 |
| | `inbox.js` 未读红点 + 身份同步 | P0 | 1.5h | A1/A2 | 必做 |
| | 消息页（列表 + 聊天窗 + 移动端） | P0 | 4.5h（阿码 2 + 青墨 2.5） | SQL/Store | 必做 |
| | 入口打通（rail 消息、互关列表、用户菜单） | P0 | 1h | 消息页 | 必做 |
| | QA 双账号 / 越权 / 弱网测试 | P0 | 1.5h | C 全部 | 必做 |
| | Realtime 增配（v2.4 已上线）、已读回执（v2.5 已上线：气泡「送达」→「已读」）、消息搜索、加载更早 | P1 | 2.5h | C P0 | 已读回执/实时已上线；搜索、加载更早仍未做 |
| | v2.5 此刻在线 Presence（`wf:online`）+ v2.6 24 地标 / 攻略 / 行程拼盘 | 追加已上线 | — | — | 见文首 v2.5 / v2.6 变更记录 |
| **D 创意项** | D1 「世界留言簿」概念包装 | P1 | 1h | 无 | 建议做（便宜） |
| | D2 「此刻世界」实时足迹滚动条 | P1 | 1.5h | A2 轮询底座 | 建议做 |
| | D3 个人地图连线 + 六大洲点亮 | P1 | 1.5h | 无 | 建议做 |
| | D4 旅人称号 + 集章海报生成 | P1/P2 | 3h | B 核心 | 有余力再做 |
| | D5 「世界足迹周报」 | P2 | 1.5h | 无 | 可选 |
| | D6 AI 猜地标 / AI 文案 | P2（不建议） | 4h+ | 外部 API + key | 不进入答辩主线 |

> **v2.3–v2.6 追加说明**：v2.3 今日一景 / 同路人、v2.4 私信 Realtime、v2.5 已读秒回 / 此刻在线、v2.6 24 地标扩容 / 世界攻略 / 行程拼盘均为计划外或追加上线项，不在下方最初人时估算内，口径见文首对应变更记录。
> **人时说明**：以上为净开发 + 自测估算。「必做（P0）」＝ A + B + C 合计约 37.5 人时（不含 P1 与 D），为便于阅读拆在表里各行；靠四个人并行（阿码写 JS、青墨出 CSS、找茬测、言姐备答辩）压在约 18h 墙钟、2 个波次日（§7.3）完成；若只剩一夜或一天，严格按 §7.4 砍单。总量汇总见 §10.5。

### 2.2 必做 vs 有余力再做

**必做（P0，答辩必须能演、经得起点）**

- A 全部（A1–A9 + QA 回归）；其中 A7 的**越权删除修复**与 A1 的**注册/登录/忘记密码完整链路**是红线。
- B 护照核心：门页、护照页 24 格（6×4）、进度、未点亮、下一枚、新章入册提示条（四分支）、`?stamp=` 落章动画。
- C 私信 P0：互关好友判定、`profiles` + `messages` + RLS、消息页收发、未读红点、发送失败重试、双账号验收。
- 回归：现有六页 + 云端 + 本地全部正常；测试数据清理干净、演示账号准备好。

**有余力再做（P1，做完加分，不做不扣主线分）**

- 护照详情弹层、集满庆祝弹层、`me.html` 摘要卡（v1 的 P1）。
- 私信 Realtime 加速（**v2.4 已上线**：`subscribeMessages` + 3s 轮询兜底，真机实测 354ms）；已读回执（**v2.5 已上线**：`subscribeMessages` 增 `onUpdate`，对方已读后发送方气泡「送达」→「已读」约 1s）与首页此刻在线 Presence（**v2.5 已上线**）；历史消息分页、消息搜索（仍未做）。
- D1–D4（概念包装 → 此刻世界 → 地图连线 → 称号+海报）；**v2.6 追加**：24 地标扩容 + 世界攻略 + 行程拼盘（均已上线，见变更记录）。

**不建议 / 只写进「未来规划」（P2）**

- D5 周报（真实但锦上添花）、D6 AI 能力（需外部 API 与 key，现场断网直接翻车）。

---

## 3. A. 基础加固（P0 · 最高优先，必须十分扎实）

### 3.0 现状核对（基于当前代码，不是猜测）

| 领域 | 现状（文件 / 行为） | 风险 |
| --- | --- | --- |
| 注册 / 邮箱确认 | `auth.js` cloudSignUp 在无 session 时直接 `throw new Error("注册成功，请去邮箱点确认链接，再回来登录")`，界面当作红色错误展示；Confirm email 开着 | 用户以为注册失败；无重发入口 |
| 忘记密码 | 全站没有「忘记密码 / 重置密码」 | 一旦忘密码只能重注册；答辩被问「账号体系完整吗」会失分 |
| 登录 / 会话 | `persistSession` + `autoRefreshToken` 已开；但 `auth.js` 与 `store.js` **各自 `createClient`**，同一 storageKey 下存在两个 GoTrue 实例；`auth.js` 初始化的 `setSession(..., true)` 是静默的，不触发 `onChange` | 网络慢时 token 刷新竞争；子页面读取登录态存在竞态 |
| 退出 | `signOut()` 调了 `sb.auth.signOut()` 但未 `await`，随后本地立即清会话 | 断网时退出体验不一致、服务端会话可能未撤销 |
| 网络 | 无超时、无重试、无 Abort；首页 `refresh()` **串行** await 6 个请求（其中 `stats()` 内部又调了一次 `list()`，等于 `list` 请求两次）；失败时首页只弹一条 toast，`me.js` / `follows.js` 把异常吞成空数组 | supabase.co 间歇超时时：首屏慢、页面像「没数据」而不是「加载失败」 |
| 写操作 | 点赞 / 收藏 / 关注是「先 select 再 insert/delete」的 toggle，非幂等；按钮无 in-flight 锁（`wall.js` 的 like/fav/follow、`follows.js` 的 onToggle）；删除未检查影响行数；评论失败只把按钮改为「失败了」1.4s；发布上传如果存储成功而数据库写入失败会留下孤儿文件 | 双击/弱网重试产生重复、错乱；越权删除被 RLS 静默 0 行时前端以为成功 |
| 表单与文件 | 登录：昵称 2–12 / 密码 ≥6 / 邮箱正则；发布：地标/地名/文件必填、图片 ≤20MB、视频 ≤40MB、有 Canvas 压缩、有字数计数；昵称选填；`file.type` 判断文件类型；`visitDate` 无上限；无视频时长校验；上传只有按钮「正在上传…」无步骤/进度 | HEIC 等格式提示不清；未来日期成数据脏点；弱网不知道卡在哪一步 |
| 四态 | 空状态基本齐全；**没有加载骨架**；**没有真正的错误态**（`me.js` 571–581、`follows.js` 255–261 catch 后置空数组 → 显示成「没有留影 / 没有关注」）；无断网横幅 | 网络不好时用户误以为数据丢了 |
| 移动端 / 无障碍 | 移动底栏已用隐藏 `[data-nav="me"]` 的方式留位；全站无统一 `:focus-visible` 规则，多处 `outline:none` 无替代；`prefers-reduced-motion` 只在 `style.css` 有两处；弹窗无焦点圈定与返还；无 `aria-current`；部分图片 `alt` 为空或写死；底栏加入「护照 + 消息」后 7 格会挤 | 键盘用户、动效敏感用户、小屏用户体验破碎 |
| RLS | `schema.sql:129` footprints 删除策略含 `or owner_id is null` → 任何人可删所有旧数据；`comments_delete_own` 是 `using(true)`（:134）；`likes/favorites/follows` 是 `for all using(true) with check(true)`（:117–119）；storage insert 对所有角色开放（:159–161）；footprints/comments 允许匿名投稿 | 数据可被任意篡改/删除；答辩演示账号可能被清 |
| 测试数据 | 本地首次 seed 11 条 DEMO（`store.js:149`）；云端 `.qa/e2e-cloud.js` 会留下昵称/内容含「云端联调测试 <时间戳>」的足迹；没有清理和云端种子脚本 | 答辩现场足迹墙混入测试垃圾 |
| 性能 | 首页 6 个串行请求 + 重复 `list`；地标封面原 12 张约 150–220KB（总计约 3.1MB；v2.6 扩为 24 张，新增 12 张 1400×1050，整体体积待复测）；about 三张图最大 310KB；`supabase.js` 223KB、`leaflet.js` 148KB 本地化；`wall.js` 卡片图已 lazy；hero 跑马灯未降采样 | 弱网首屏慢；4G 下流量偏大 |

### 3.1 A1 账号全链路（注册 → 邮箱确认提示 → 登录 → 忘记密码/重置 → 会话保持 → 退出）

> **2026-12-21 现状（以本注记为准）**：以下 ①「确认邮件提示面板 / 重新发送」与 ③「忘记密码邮件重置」**已实现但因虚拟邮箱退信风险停用**——Supabase 已关闭 Confirm email，注册路径改为**注册即登录**（注册直接返回会话、不发确认信）；前端「忘记密码？」面板改为**纯说明、不再发重置邮件**（文案：「演示站暂未开放邮件找回密码。忘了密码的话，换一个邮箱重新注册一个账号就行（演示账号密码向作者索取）。」）；登录弹窗云端提示为「云端模式：账号由 Supabase Auth 保存，注册完直接登录，换台设备也能用同一个账号。」当前验收取「**注册即登录 + 忘记密码只出说明 + 不调用发信接口**」；若要恢复原流程，须先接自定义 SMTP 再重新打开 Confirm email。② 登录中文错误映射、④ 会话保持与单例 client、⑤ 退出登录仍按原文执行。详见文首「变更记录（2026-12-21 更新）」第 1 条。

#### ① 注册与「确认邮件」提示

- **现状**：`auth.js:176–207`，Confirm email 开启时 `signUp` 没有 session，代码抛红字「注册成功，请去邮箱点确认链接，再回来登录」；没有重发按钮。
- **改法**：
  1. `cloudSignUp()` 改为返回对象：有 session → `{ user, needsConfirm: false }`；无 session → `{ needsConfirm: true, email }`，不再 `throw`。
  2. 弹窗新增「确认邮件已发送」成功态面板（不是红色报错）：`✓ 确认邮件已发送至 xxx@xx.com` + 三步提示（打开邮箱 → 点击确认链接 → 回来登录）+ 两个按钮：**「重新发送确认邮件」**（`sb.auth.resend({ type: "signup", email })`，60s 冷却，冷却时间写入内存 + `localStorage.wf_confirm_cooldown` 防刷新绕过）、**「我已确认，去登录」**（切到登录 tab 并预填邮箱）。
  3. 防枚举文案：不提示「该邮箱已注册」细节，统一「如果这是一个新邮箱，确认邮件马上到；如果是已注册邮箱，请直接登录或使用忘记密码」。
  4. 登录返回 `Email not confirmed` 时，在错误行下追加「没收到确认邮件？重新发送」按钮（同一个 resend 函数）。
  5. 提醒：Supabase 内置邮件服务有严格频率限制（免费额度每个邮箱地址每小时约 2–4 封，且发往第三方邮箱可能延迟/进垃圾箱）。**答辩账号必须提前注册并完成邮箱确认**；现场不演示「等邮件」。
  6. 本地模式（未配 Supabase）：注册即登录，不需要确认邮件，保持现状；面板文案换成「本地演示账号已创建」。
- **验收标准**：
  - 云端注册新邮箱 → 弹窗出现绿色/中性「确认邮件已发送」面板，不出现红色报错；按钮可点、60s 内再次点击置灰并显示倒计时。
  - 未确认邮箱直接登录 → 显示中文提示「邮箱还没确认」+ 「重新发送确认邮件」按钮。
  - 用户点邮件确认后回站登录 → 登录成功、顶栏显示昵称、弹窗关闭。
  - 本地模式注册 → 直接登录成功，无报错。

#### ② 登录与错误文案

- **现状**：`cloudSignIn` 直接把 Supabase 的 `error.message`（英文）抛给界面；`onSubmit` 校验昵称 2–12、邮箱正则、密码 ≥6，按钮有 `disabled`。
- **改法**：
  1. `auth.js` 增加 `authErrText(err)` 映射：
     | Supabase 错误（code / message） | 中文文案 | 附带动作 |
     | --- | --- | --- |
     | `invalid_credentials` / Invalid login credentials | 邮箱或密码不太对，再试一次 | 忘记密码？ |
     | `email_not_confirmed` | 邮箱还没确认，去收件箱点一下确认链接 | 重新发送确认邮件 |
     | `over_email_send_rate_limit` / rate limit | 发送太频繁了，等 60 秒再试 | 倒计时 |
     | `weak_password` | 密码太简单，至少 6 位，建议字母 + 数字 | — |
     | `user_already_exists` / `email_exists` | 这个邮箱已经注册过了，直接登录吧 | 去登录 |
     | 网络类（Failed to fetch / NetworkError / AbortError / timeout） | 网络开小差了，检查一下网络再试 | 重试 |
     | 其他 | 登录没成功，稍后再试（console 打印原始错误） | 重试 |
  2. 注册表单加「确认密码」一栏（防止手误设错密码），注册与重置共用校验：密码 6–72 位、两次一致。
  3. 所有输入 `trim()`；昵称去空格后 2–12 字；邮箱统一 `toLowerCase()`；密码不 trim。
  4. 提交中加 `state.authBusy` 防双提交（除了 `btn.disabled` 再加逻辑锁，防回车重复触发）。
  5. 登录成功：保持现有 `afterSignIn()` 行为；新增 `await WFAuth.ready` 供其它页面等待云端会话恢复。
- **验收标准**：
  - 错误密码 / 未确认邮箱 / 断网 三种情况分别显示对应中文文案与动作按钮，不出现英文报错。
  - 注册时两次密码不一致有行内提示且不发请求。
  - 连续回车或快速点击提交只发 1 次请求。

#### ③ 忘记密码 / 重置密码

- **现状**：无。
- **改法**：
  1. 登录 tab 的密码输入框下方加「忘记密码？」文字按钮 → 切换弹窗到「找回密码」视图：`输入注册邮箱` + 「发送重置邮件」+ 「返回登录」。
  2. 云端调用：`sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + "?mode=reset" })`。发送成功统一提示「如果该邮箱已注册，重置邮件会在 1–2 分钟内到达」，同样 60s 冷却；失败按 `authErrText` 映射。
  3. 用户点邮件链接回到站点时，Supabase 会产生 recovery 会话（URL hash 带 `type=recovery` 或触发 `PASSWORD_RECOVERY` 事件）。`auth.js` 监听 `onAuthStateChange` 的 `PASSWORD_RECOVERY`，并检查 URL `?mode=reset` / `type=recovery`：自动打开弹窗的「设置新密码」视图（新密码 + 确认新密码，≥6 位且一致）。
  4. 提交调用 `sb.auth.updateUser({ password })` → 成功 toast「密码已更新，已为你登录」→ 清理 URL 上的 `type=recovery` / `mode=reset` 参数 → 关闭弹窗，按原页面逻辑继续（`afterSignIn`）。
  5. 本地模式：本地账号没有邮箱系统。点「忘记密码？」提示「本地演示账号只存在这台电脑的浏览器里，忘记密码请用新邮箱重新注册；云端模式支持邮箱重置」。
  6. **配置要求（写进 README）**：Supabase Dashboard → Authentication → URL Configuration：`Site URL` 填部署/本地地址；`Redirect URLs` 加入 `http://localhost:<端口>/*`（或实际部署域名）；回调必须是 **http(s) 地址**，不要用 `file://` 演示注册/重置。
- **验收标准**：
  - 登录弹窗有「忘记密码？」入口；提交已知邮箱 → 出现已发送提示 + 60s 冷却；未知邮箱提示一致（不泄露邮箱是否注册）。
  - 点击重置邮件链接进入站点 → 自动出现设置新密码面板；弱密码/两次不一致有行内提示；成功后能用新密码登录、旧密码失效。
  - 本地模式点击「忘记密码？」出现说明，不报错。

#### ④ 会话保持与「单例 Supabase Client」

- **现状**：`auth.js:502` 与 `store.js:333` 各自 `window.supabase.createClient(url, key, { persistSession: true, autoRefreshToken: true })`；同一浏览器同一存储键，两个 GoTrue 实例并存；页面脚本顺序是先 `store.js` 后 `auth.js`。
- **改法**：
  1. 新增 `js/client.js`（加载顺序：`config.js` → `client.js` → `store.js` → `auth.js`），创建唯一实例并挂到 `window.WFSB`：
     ```js
     window.WFSB = (window.APP_CONFIG && APP_CONFIG.supabaseUrl && APP_CONFIG.supabaseAnonKey && window.supabase)
       ? supabase.createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey, {
           auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
         })
       : null;
     ```
  2. `auth.js` 与 `store.js` 都优先使用 `window.WFSB`，不再各自 `createClient`。`store.js` 的 `init()` 判断 `window.WFSB` 是否存在来决定 cloud / local。
  3. `WFAuth.init()` 末尾暴露 `WFAuth.ready`（Promise）：等首次 `getSession()` 完成（含 `detectSessionInUrl` 的确认/重置回调）再 resolve；页面（passport、messages、inbox）用 `WFAuth.ready.then(...)` 代替 `setTimeout` 猜测。
  4. 切回前台时保持会话：`document.addEventListener("visibilitychange", ...)` 在可见时调用一次 `sb.auth.getSession()`（SDK 会顺带刷新将过期 token）；监听 `TOKEN_REFRESHED` / `SIGNED_OUT` / `USER_UPDATED` / `PASSWORD_RECOVERY`。
  5. 断网时不把「暂时读不到会话」当成退出登录：`getSession()` 失败保留本地会话，待 `online` 事件后再校验；只有 `SIGNED_OUT` 或 refresh token 明确失效才清会话并 toast「登录已过期，请重新登录」。
  6. 同步修正 v1 中 passport 对登录态的等待方式：不再依赖静默 `setSession` 触发 `onChange`，统一 `WFAuth.ready` + `WFAuth.onChange`。
- **验收标准**：
  - 全站只有 1 个 Supabase client（控制台检查或代码审查：`createClient` 只出现在 `client.js`）。
  - 登录后刷新任意页面、在页面间跳转、关闭标签重开：仍保持登录，不闪回未登录。
  - 模拟 `*.supabase.co` 超时后恢复：会话不丢失，不需要重新登录。
  - 点击确认邮件 / 重置邮件链接回来后，`WFAuth.ready` resolve 时用户已登录，页面一次渲染到正确状态。

#### ⑤ 退出登录

- **现状**：`auth.js:489–495`：`if (mode === "cloud" && sb) sb.auth.signOut();` 未 await；随后清 `wf_session_v1` 并 `setSession(null)`、toast。
- **改法**：
  1. 先立即本地清会话、更新 UI（顶栏/菜单/表单昵称解锁），同时停止 `inbox` 轮询、清内存中的用户态数据与未读缓存（`wf_unread_v1` 等）。
  2. 再 `await Promise.race([sb.auth.signOut(), delay(3000)])`，失败也不阻塞退出（本地已退出）；console 记录即可。
  3. 若当前在受保护视图（`messages.html` 聊天、`passport.html` 自己的护照）：退出后分别回到「请登录后查看私信」门页 / 保留只读或回门页（按 v1 规则），不留在空白聊天窗。
  4. 其他标签页同步：监听 `storage` 里会话键变化（或 `onAuthStateChange`）刷新登录态。
- **验收标准**：
  - 点击退出：1 秒内顶栏变回「登录」，菜单消失，消息红点消失，轮询停止（Network 无继续请求）。
  - 断网时点击退出也能本地退出，不卡死。
  - 退出后刷新页面仍是未登录；另一个已登录账号登录后看不到上一个账号的未读/草稿。

### 3.2 A2 网络韧性（针对 supabase.co 间歇超时）

- **现状**：所有 `WFStore` 请求直调 supabase-js；无超时/重试/Abort；console 里偶发 `Failed to fetch` / `timeout` 时页面直接 toast 或空白。
- **改法**：
  1. **新增 `js/net.js`（`window.WFNet`）**，所有云端请求统一走它：
     - `timeout(p, ms, label)`：优先 `.abortSignal(AbortSignal.timeout(ms))`（supabase-js 支持时），否则 `Promise.race` 超时拒绝，错误标记 `isTimeout = true`。
     - `retry(fn, { retries, base, factor, jitter })`：只对**幂等读**与幂等写（upsert / delete）自动重试；默认 2 次，延迟 0.8s、2s + 随机抖动。
     - `isNetworkError(err)`：`navigator.onLine === false`、`AbortError`、`TimeoutError`、消息含 `Failed to fetch / NetworkError / Load failed / fetch failed / timeout`。
     - `friendlyError(err, action)`：返回「网络开了小差，{动作}没成功」等中文，不暴露英文。
     - `poll(fn, { interval, hiddenPause, backoff })`：单飞轮询器（见 C 模块），页签隐藏暂停、失败退避。
  2. **分场景超时**：读请求（list / comments / likes / favs / follows / messages）8s，重试 2 次；登录 / 注册 / 重置 10s，不自动重试（防重复发邮件）；普通写（insert / update / delete）15s，不自动重试；图片上传 60s；视频上传 180s。
  3. **只读缓存兜底**：
     - 云端模式：每次 `list / allComments / allLikes / allFavorites / allFollows` 成功后，把结果与 `savedAt` 写入 `localStorage["wf_cache_v1"]`（单个 JSON，分区存，控制体积；本地模式不写，避免双份）。
     - 读取失败且超时重试仍失败：**返回缓存**，同时置 `WFStore.lastReadStale = { at: timestamp, reason }`；页面顶部显示黄色细条「当前显示的是 {n} 分钟前的缓存 · 点击重试」；绝不把失败伪装成空数据。
     - 写操作绝不使用缓存伪造成功；写失败保留表单/输入，提示重试。
  4. **全局网络状态横幅**（`site.js` 初始化，或在 `WFNet.init()` 里做，所有页面可用）：
     - `offline` 事件 / 请求判定为网络错误：`<div class="net-banner">网络开小差了 · 正在自动重试 <button>立即重试</button></div>` 固定在顶栏下方，不挡内容。
     - 任意一次请求成功 + `navigator.onLine`：横幅自动收起；`online` 事件触发一次当前页刷新回调（页面注册 `WFNet.onOnline(fn)`，例如重拉列表）。
  5. **防请求堆叠**：页面 `refresh()` 加 single-flight（正在加载时复用同一个 Promise）；轮询同一时间只允许 1 个在途；重试按钮点击后进入 loading 态防连点。
  6. **写请求的「结果不确定」处理**：
     - 发布足迹 / 发评论 / 发消息：请求超时后**不自动重发**，先调用一次刷新核对（按 `client_id` 或最新列表比对）；若确实没写进去，再把按钮变成「重试」让用户手动重发（带同一个 `client_id` 保证幂等，见 A3/C）。
     - 点赞 / 收藏 / 关注：改成显式 `setX(on)` + `upsert/delete` 幂等写法，可安全自动重试 1 次。
  7. **现场保底建议（写进答辩手册）**：提前 10 分钟打开所有演示页（用一次缓存 + 会话）；演示电脑准备手机热点；关键流程录 2 分钟备用视频。
- **验收标准**：
  - DevTools → Network → 自定义节流/阻断 `*.supabase.co`：页面不空白，10 秒内出现缓存内容或错误态 + 重试按钮，并出现网络横幅；解除阻断后点「重试」或自动恢复，数据刷新成功。
  - 首次无缓存且云端不可达：显示错误态（「留影加载失败 · 重试」），不显示「还没有人留影」。
  - 首页 `/rest/v1/footprints` 请求次数从 2 次降为 1 次；6 个初始化请求并发（Waterfall 重叠）。
  - 发布时阻断网络 → 15–60 秒内（按类型）返回中文超时提示，表单内容与已选文件/预览都还在，按钮可再次提交；恢复网络后不会出现重复足迹。
  - 登录页在阻断网络时点登录 → 10 秒内提示「网络开小差了，再试一次」，按钮恢复可点。

### 3.3 A3 发布 / 删除 / 评论 / 点赞 / 收藏 / 关注：失败提示、重试、防重

| 动作 | 现状 | 改法 | 验收标准 |
| --- | --- | --- | --- |
| **发布足迹** | 上传存储 → insert；失败仅 `setFormNote(err.message)`；存储成功而 insert 失败会留孤儿文件；无进度步骤；提交中可关闭弹窗 | ① 生成 `client_id`（`crypto.randomUUID()`，本地模式也写入行）；② 顺序：校验 → 压缩/截帧 → 上传（记下 storage path）→ insert（带 `client_id`，`schema-v2.sql` 加列 + `(owner_id, client_id)` 唯一索引；重试走 `upsert` + `ignoreDuplicates`）；③ 展示步骤进度（见 A4）；④ insert 失败时 best-effort `storage.remove([path])` 清孤儿文件；⑤ 提交中禁用关闭按钮/遮罩/Esc，提示「正在上传，完成后会自动打开」；⑥ 失败后保留表单、预览、文案，按钮文本变「重新上传」；⑦ 成功后清空并走原「发布完成」流程 | 断网/超时失败后：表单数据与图片预览仍在、无重复发布、无孤儿文件堆积（Storage 列表核对）；成功时进度步骤依次出现；上传中无法误关弹窗 |
| **删除足迹 / 评论** | `removeFootprint` / `removeComment` 直接 delete，未检查实际删除行数；失败 toast；评论删除无二次确认以外的反馈 | ① `.delete().eq(...).select("id")` 检查返回行数：0 行 → 抛「这条内容不属于你，或已经被删除了」并刷新列表；② 操作中禁用按钮 + 文案「删除中…」；③ 失败 toast 增加「重试」按钮（保留 6 秒）；④ 删除足迹时同步清理本地 `state`（已有），云端额外 best-effort 删除 Storage 图片（解析 `photo_url` 中 `/object/public/footprints/` 后路径；视频与封面同理）；⑤ 评论删除后按 `owner_id` 鉴权（见 A7），前端对 `owner_id` 非本人且非昵称匹配的旧数据不显示删除按钮 | 用自己的账号删别人内容：前端不显示按钮；绕过 UI 调接口返回 0 行并提示「不属于你」；删除失败有重试；成功刷新后计数与列表一致 |
| **评论** | `wall.js:706–739`：按钮「发送中」→ 失败变「失败了」1.4s 后复原，输入框内容仍在；无重试文案 | ① 保留输入；失败时在输入框下方显示行内错误「没发出去，检查网络后点发送重试」（红字，`role="alert"`），按钮恢复「发送」；② 为每条评论生成 `client_id`（可选列 `comments.client_id`）防超时重发重复；③ 成功后滚到新评论并保留滚动位置；④ 无登录态且保持游客评论时写「匿名旅人」；若采用方案 A（全部登录），未登录点发送直接弹登录框 | 断网发送：输入内容不丢、出现行内错误、按钮可重试；恢复后重试只生成 1 条评论；连点只发 1 次 |
| **点赞 / 收藏 / 关注** | `store.js:717–840` toggle 为 select→insert/delete，非幂等；`wall.js` 的 onLike/onFav/onFollow 与 `follows.js:223–238` 无 in-flight 锁；`follows.js` 不登录也能用本地昵称尝试写入（云端正则会被新 RLS 拒） | ① 新增 `setLike(id, on)` / `setFavorite(id, on)` / `setFollow(follower, followee, on)`：on → `upsert(..., { onConflict: ... })`（唯一索引已有），off → `delete().eq(...).select("id")`；本地模式同步改；② 按钮请求期间 `disabled` + `aria-busy="true"`，失败回滚图标/数字并 toast「操作没成功，点这里重试」；③ 三个入口（首页详情 / 足迹墙 / 关注页 / 我的页关注按钮）统一调用新 API；④ `follows.js` 与 `wall.js` 一样加 `needAuth()`：未登录先弹登录框；⑤ 关注失败时 `follows.js` 文案统一为「没成功，再试一次」并恢复原标签 | 快速双击点赞只产生 1 条记录（DB 核对唯一约束）；断网点赞 → 状态回滚 + 可重试；未登录点关注/点赞 → 弹登录框；恢复网络后状态正确 |
| **关注关系（关注页）** | 数据加载失败被吞成空数组（`follows.js:255–261`）；点关注失败仅按钮文字变化 | 加加载/错误态（A5）；关注/取关走 `setFollow`；成功后同时刷新本地 `state.follows`，失败保留原按钮文案 | 见上；断网进入关注页显示错误 + 重试，不显示「没有关注」 |

- **统一错误提示规范**：所有用户可见错误为中文、说清「什么没成功 + 怎么做」；成功 toast 2s、普通提示 2.5s、带重试的失败提示 5–6s；真实错误详情 `console.error("[动作]", err)` 保留给 QA。

### 3.4 A4 表单校验、文件校验与上传进度

#### 字段校验总表

| 表单 | 字段 | 规则 | 现状 → 改动 |
| --- | --- | --- | --- |
| 登录 / 注册 / 重置 | 昵称 | trim 后 2–12 字，不能纯空格 | 已有 2–12；补 trim、纯空格拒绝、云端与本地统一 |
| | 邮箱 | trim + 小写 + 正则；最大 254 | 已有正则；补 toLowerCase |
| | 密码 | 6–72 位；注册/重置加「确认密码」且一致 | 已有 ≥6 与 disabled；补确认密码与 72 上限 |
| 发布足迹 | 地标 | 必选且存在于 `LANDMARKS` | 已有；JS 再校验一次 id 合法性 |
| | 自由地点名 | trim 后 1–20 字 | 已有必填；补 trim 与长度校验 |
| | 大洲 | 6 大洲或「其他」之一 | 下拉已限制；JS 校验 |
| | 媒体文件 | 必选；图片 JPG/PNG/WebP ≤20MB；视频 MP4/WebM ≤40MB 且时长 ≤60s | 现有仅看 `file.type`/大小；见下方文件校验 |
| | 昵称 | 选填；trim 后 ≤16 字；登录后锁定 | 已有 maxlength；补 trim；未登录选填 |
| | 抵达日期 | 可选；格式 YYYY-MM-DD；不得晚于今天（按本地时区）；不早于 1900-01-01 | 现状无限制 → 加 `max` 与 JS 校验 |
| | 感受 | ≤80 字，计数实时显示 | 已有；补 trim 后提交 |
| | 心情 | 6 选 1 或空 | 已有 |
| 评论 | 内容 | trim 后 1–120 字 | 已有 maxlength 120；补 trim 后空拒绝提示「写点什么再发」 |
| 私信 | 内容 | trim 后 1–500 字，保留换行 | 新增（见 C） |
| 搜索框 | 关键词 | 长度 ≤30，防抖 200ms（已有防抖） | 保持 |

#### 文件校验（图片 / 视频）

- **现状**：`handleFile()` 只判断 `file.type` 前缀与大小；`store.js compress()` 只判断 `/^image\//` 与 20MB；未做魔数校验；视频只有 40MB 上限；HEIC 等浏览器不可解码格式会在压缩时失败并提示「照片读取失败」。
- **改法**：
  1. 白名单：图片 `image/jpeg`、`image/png`、`image/webp`；视频 `video/mp4`、`video/webm`。其它类型（含 HEIC/HEIF、GIF）直接拒绝并给明确提示：「仅支持 JPG / PNG / WebP 图片、MP4 / WebM 视频；iPhone 的 HEIC 请先在相册导出为 JPG」。
  2. **魔数校验**（读文件前 12 字节）：
     - JPEG：`FF D8 FF`
     - PNG：`89 50 4E 47 0D 0A 1A 0A`
     - WebP：`52 49 46 46`（RIFF）+ 第 8–11 字节 `57 45 42 50`（WEBP）
     - MP4：第 4–7 字节 `66 74 79 70`（ftyp）
     - WebM：`1A 45 DF A3`
     不匹配 → 提示「文件内容和格式对不上，换一个文件试试」。
  3. 图片压缩后反馈：压缩完成把最终尺寸与体积显示在预览下方，如「已压缩：3.2MB → 218KB · 1440×1080」；若压缩结果 > 1.2MB，自动降质量到 0.7 再压一次。
  4. 视频时长校验：用临时 `<video>` 读 `duration`，>60s 拒绝并提示「短视频控制在 1 分钟以内」；截帧失败沿用现状（回退地标封面）。
  5. 校验不通过时聚焦回上传区，错误文案同时走 `role="alert"`。
- **验收标准**：分别上传 `.heic`、改后缀的 `.txt`、>20MB 图片、>40MB 视频、>60s 视频、正常 JPG/PNG/WebP/MP4/WebM，各自提示正确且不产生脏数据；压缩反馈显示前后大小。

#### 上传进度与提交状态

- **现状**：只有按钮文字「正在上传…」。
- **改法（P0，步骤式进度）**：
  - 弹窗表单在提交按钮上方新增 `#uploadSteps`（`role="status" aria-live="polite"`）：三段步骤条 **① 压缩处理 → ② 上传文件 → ③ 写入地图**，当前步骤高亮 + 进度条（`role="progressbar"`）。
  - 阶段映射：压缩 0–15%（同步/异步 Canvas 压缩时文案「正在压缩照片…」）；上传 15–80%（文案「正在上传照片…（约 1–3 秒）」；视频提示「视频较大，请保持网络畅通」）；写入 80–100%（「正在写入地图…」）。这是**诚实的步骤进度**，不伪装成精确字节百分比。
  - P1 可选：用 XHR 替换 storage upload 以获得真实 `upload.onprogress` 字节进度（仅在时间富余时做）。
  - 提交期间：按钮 disabled 且文案跟随步骤（「压缩中… / 上传中… / 写入中…」），关闭按钮/遮罩/Esc 禁用并 toast 提示；超过设定超时（图片 60s / 视频 180s）则中止并报「上传超时」。
- **验收标准**：上传 1440px 图片可看到三段步骤依次高亮；上传中断网 60s 内超时退出并保留表单；`aria-live` 能读到当前步骤。

### 3.5 A5 空状态 / 加载态 / 错误态 / 断网降级（逐页）

**统一规则**：先区分「请求失败」与「数据为空」——请求失败只能显示错误态，不得显示空状态文案；加载中延迟 200ms 后才显示骨架，避免闪烁；任何错误态都有「重试」按钮并调用本页 `refresh()`；断网时若已有缓存，显示缓存 + 顶部缓存条 + 网络横幅。

| 页面 | 数据依赖 | 现状问题 | 改法 | 验收标准 |
| --- | --- | --- | --- | --- |
| `index.html` | rows/comments/likes/favs/follows/stats + 地图 | 串行请求；失败只 toast，精选区空白；无骨架 | 请求并发（A9）；精选区 3 张卡片骨架；失败显示错误卡「留影加载失败 · 重试」；hero 数字显示 `—` 直到加载或缓存；地图仍用本地 `LANDMARKS` 正常显示 | 断网+无缓存：精选区错误卡 + 重试；地图与地标数据仍可见；恢复后重试成功 |
| `wall.html` | rows/comments/likes/favs/follows | 失败空列表；无骨架 | 4 张消息卡骨架；错误卡 + 重试；空状态保留现有文案；单条操作失败按 A3 处理 | 断网：错误卡而非「还没有留言」；恢复后可重试 |
| `landmarks.html` | `LANDMARKS`（本地）+ rows/comments/likes/favs | 卡片纯本地不受影响；统计数字失败时显示 0 | 统计数字加载前显示 `—`，失败时保持在 `—` + 小字「留影数暂不可用 · 重试」；详情弹窗里的留影带失败显示「留影加载失败 · 重试」 | 断网：24 张图鉴卡片仍完整可看可搜；仅留影数显示占位 |
| `me.html` | rows/comments/likes/follows | catch 置空 → 显示「这个名字还没有留下足迹」（误判） | 新增 `state.loadError`；加载失败显示错误卡「足迹加载失败 · 重试」，绝不走空状态；首次未输入昵称时保持 idle 引导；加载中骨架 | 断网查询昵称：显示错误卡而非「没有留影」；重试恢复 |
| `follows.html` | rows/likes/follows | catch 置空 → 显示各 tab 空状态；未登录状态提示弱 | 加载失败 → 错误卡 + 重试；未登录 → 显示「登录后查看你的关注与粉丝」+ 登录按钮（不显示三张空名单）；已登录且为空 → 现有空状态 | 未登录打开：看到登录引导；断网：错误卡 |
| `about.html` | 无数据（仅 auth 用户区） | 正常 | 保持；图片 alt 与懒加载核查 | 静态内容不依赖云端，断网仍完整 |
| `passport.html`（v2 新） | rows（1 个请求） | v1 已有加载/空/错误/匿名门页 | 复用缓存条；请求失败显示「护照暂时翻不开 · 重试」+ 门页仍可用 | 断网 + 有缓存：显示缓存护照 + 黄色缓存条 |
| `messages.html`（v2 新） | profiles/messages/follows | — | 未登录门页、好友为空、会话加载骨架、错误卡 + 重试、发送中/失败气泡（见 §5.5/5.6） | 断网打开消息页：显示最近缓存会话 + 网络横幅；发送失败气泡可重试 |

**通用组件建议**：在 `css/style.css` 或新 `css/states.css` 统一定义 `.sk`（骨架块，`linear-gradient` 微光扫过，reduced-motion 下静态灰块）、`.state-box`（错误/空状态容器 + 重试按钮）、`.net-banner`、`.cache-bar`，各页只加最小 HTML 容器（或 JS 动态插入）。

### 3.6 A6 移动端响应式与无障碍

#### 移动端与底栏改版（因新增「护照」「消息」）

- 桌面端（≥1024px）左侧 rail 新增两项后的顺序：**首页 / 地图 / 足迹墙 / 图鉴 / 护照 / 消息 / 我的**（`rail-nav` 共 7 项），底部为「关于」+ 头像。7 项约 636px 总高（含 logo 与底部），**≥700px 视口高度可完整显示**；`@media (max-height: 720px)` 时给 `.rail` 加 `overflow-y: auto; scrollbar-width: none;` 并收紧 `.rail-item` 的上下 padding（10px→7px）。
- 移动端（≤1023px）底栏只能有 **6 格**，定案：
  - 隐藏：`[data-nav="me"]`（原本就隐藏）、`[data-nav="map"]`（地图本来就在首页 `#explore` 里）。
  - 可见：**首页 / 足迹墙 / 图鉴 / 护照 / 消息** + 右侧头像按钮（`rail-me`）。
  - 需在 `css/shell.css` 的移动媒体查询中增加一条 `.rail-nav .rail-item[data-nav="map"] { display: none; }`；`.rail-nav` 5 项 + `rail-me` 50px，360px 宽每格约 60px，不拥挤；320px 做一次实机/模拟检查，必要时把标签字号从 0.6rem 降到 0.56rem、图标 20→19px。
  - `rail-me` 在 `me.html` 时也要有 active 视觉（金色文字），因为「我的」入口在移动端由它承担。
- 新增/改版页面移动端断点：`messages.html` ≤768px 单栏切换（列表 ↔ 聊天，顶部返回按钮）；`passport.html` 按 v1 规则（3 列网格、隐藏封面）；表单输入字号 ≥16px，避免 iOS 聚焦放大（检查 `.modal input/textarea/select`，目前多处 <1rem，统一在移动媒体查询里设 `font-size: 16px`）。
- 弹窗：≤640px 改为底部抽屉/全屏 sheet（`max-height: 92vh; overflow-y: auto; border-radius: 18px 18px 0 0`），关闭按钮触控区 ≥44×44px；`body.is-locked` 防背景滚动。
- 触控区：图标按钮、三个点/删除、分页箭头等全部 ≥40×40px（CSS 可用 `::after` 扩大点击区）。

#### 无障碍清单

- [ ] **焦点可见**：`css/style.css` 全局加 `:where(a, button, input, textarea, select, [tabindex]):focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }`；逐条清理 `outline: none` 无替代的规则（`auth.css:141`、`atlas.css:153`、`me.css:147/649`、`shell.css:205`、`wall.css:329/755`、`style.css:789/1641/2664`）。
- [ ] **弹窗焦点**：打开时聚焦第一个可交互元素或关闭按钮；Tab 在弹窗内循环（轻量 trap）；Esc 关闭；关闭后焦点回到触发元素。涉及 auth 弹窗、打卡弹窗、详情弹窗、图鉴弹窗、灯箱、护照详情、集满弹层、消息发送失败重试。
- [ ] **语义与状态**：当前页 rail 链接加 `aria-current="page"`；点赞/收藏按钮 `aria-pressed`；关注按钮 `aria-pressed`；消息红点 `aria-label="消息，N 条未读"`；toast 容器 `role="status" aria-live="polite"`；错误文案 `role="alert"`；纯图标按钮都有 `aria-label`。
- [ ] **图片 alt**：内容图 `alt="{地点/留影说明}"`（如 `alt="阿柚在长城留下的留影"`）；灯箱图 `alt` 动态等于 caption；装饰图（条纹、卡片缩略装饰）`alt=""` + `aria-hidden="true"`；`amCover`、`detailImg` 动态更新 alt，移除写死的 `alt="留影"`。
- [ ] **对比度**：正文与次要文字在深底上 ≥4.5:1（`--muted #8794a8` on `#070c14` 抽查通过；新做金底黑字气泡、纸面墨字、红点白字逐一用 DevTools 校验）；错误红字 `#ff8e7a` 级别，不用纯深红；禁用态不要低到看不清。
- [ ] **减少动态效果**：新增/补全 `@media (prefers-reduced-motion: reduce)`：关闭 hero 跑马灯滚动（改为静态图片带）、停止「此刻世界」ticker 动画（改为静态列表）、印章落章与光晕、地图飞行动画（`flyTo`→`setView`）、骨架微光、呼吸圆点；视频不自动播放；平滑滚动改 `auto`。
- [ ] **键盘操作**：上传框 Enter/Space 已有（`app.js:951`）；补齐：图鉴卡片/足迹墙卡片均可 Tab 聚焦 + Enter 打开（当前 `article` 若仅 click 需加 `tabindex="0" role="button"` 或改 button 语义）、灯箱左右方向键、消息发送 Enter/Shift+Enter 且 IME 组词中不误发（`e.isComposing`）、收藏/点赞空格触发。
- [ ] **表单可达**：每个 input 有 `<label for>` 或包裹 label；错误文案用 `aria-describedby` 关联；必填提示不只用红色星号。
- **验收标准**：只用键盘完成「登录 → 打开护照 → 打卡发布 → 打开消息并发送一条消息 → Esc 关闭弹窗」；开启系统「减少动态效果」后无跑马灯/落章/骨架闪烁；移动端 360×780 与 390×844 全流程无横向滚动、无底栏遮挡输入框；axe/DevTools Lighthouse Accessibility ≥90（目标，若个别装饰性对比不达标需记录）。

### 3.7 A7 RLS 复核与收紧（现状风险 + 建议 + 风险说明）

> 复核对象：`supabase/schema.sql` v2/v3/v4 汇总后的实际策略。

#### 现状逐条复核

| # | 表 / 策略 | 现状（`schema.sql`） | 风险 | 建议 | 优先级 |
| --- | --- | --- | --- | --- | --- |
| 1 | `footprints` DELETE | `footprints_delete_own`：`(owner_id is not null and owner_id = auth.uid()::text) or owner_id is null`（L125–130） | **高危**：任何持有 anon key 的人（含未登录）都能删除所有 `owner_id is null` 的旧数据/匿名投稿；策略未限定 `to authenticated` | 改为 `for delete to authenticated using (owner_id is not null and owner_id = auth.uid()::text)` | **P0 立刻修** |
| 2 | `comments` DELETE | `comments_delete_own`：`using (true)`（L132–134） | **高危**：任何客户端可删除任意评论 | 加 `owner_id uuid default auth.uid()`；策略改为 `for delete to authenticated using (owner_id is not null and owner_id = auth.uid())`；旧评论（owner_id 为空）不再可删 | **P0 立刻修** |
| 3 | `footprints` INSERT | `footprints_insert_all`：仅校验长度，所有角色可写，且可任意填 `owner_id`（L55–62） | 匿名/恶意刷屏；可伪造 `owner_id` 为他人 | 方案 A：`for insert to authenticated with check (owner_id = auth.uid()::text and ...原长度限制)`；列默认 `auth.uid()::text`；客户端未登录不允许发布（弹登录框） | **P0/P1（推荐 P0）** |
| 4 | `comments` INSERT | `comments_insert_all`（L71–77） | 匿名刷评论；可伪造署名 | 方案 A：`for insert to authenticated with check (owner_id = auth.uid() and ...原长度限制)`；列默认 `auth.uid()` | P1（方案 A 一并做） |
| 5 | `likes` / `favorites` / `follows` | 三张表均为 `for all using (true) with check (true)`（L113–119） | **高危**：任意人可增删改他人的赞/收藏/关注；可伪造关注关系 | 各加 `owner_id uuid default auth.uid()`；拆成三条策略：`select using (true)`（公开展示计数）；`insert to authenticated with check (owner_id = auth.uid() 且长度/非自关注)`；`delete to authenticated using (owner_id is not null and owner_id = auth.uid())`；不设 update 策略 | **P1 强烈建议；至少答辩前做** |
| 6 | Storage `objects` INSERT | `photos_insert_all`：`with check (bucket_id = 'footprints')`（L159–161） | 任意人可上传任意文件（最多 50MB）刷爆桶 | `for insert to authenticated with check (bucket_id = 'footprints')`；可选进一步限制路径以 `auth.uid()/` 开头（上传路径改 `<uid>/<原路径>`）；在 Dashboard Storage 设置桶 `allowed_mime_types = image/jpeg,image/png,image/webp,video/mp4,video/webm` | P1 |
| 7 | 公共读 | footprints/comments/likes/favorites/follows 的 select 均为 `true` | 公开站点可接受；注意昵称与留言公开可见 | 保持；在关于页隐私说明写明公开范围 | 保持 |
| 8 | 新表 `profiles` / `messages` | 本方案新增 | — | 策略见 §5.3 与附录 A | P0（随 C） |

#### 结论：采用「方案 A：写操作全部要求登录」；时间不够时的最小集

- **方案 A（推荐，彻底且好讲）**：所有写操作（发布足迹、评论、点赞、收藏、关注、发消息）都要求已登录；未登录只读。好处：`owner_id` 100% 可归属，RLS 真正闭环，答辩时可说「数据库层做了行级安全，前端改不了也删不掉别人的东西」；副作用：游客不能匿名投稿与评论——需同步改打卡提交、评论表单的未登录拦截（弹登录框），并在 README/答辩口径里说明「浏览公开、互动需登录」。
- **最小集（若只剩几小时，也必须做 #1、#2）**：立刻修 footprints / comments 删除越权；#3/#4 匿名投稿暂留并作为已知让步记录在风险表；#5/#6 尽量做。
- **执行顺序与迁移风险**：
  1. 执行前先备份数据：Supabase Dashboard → Table Editor → Export CSV（footprints/comments/likes/favorites/follows）；或在 SQL Editor `create table backup_xxx as select * from ...`。
  2. `supabase/schema-v2.sql` 幂等、可重复执行，**在原有 `schema.sql` 之后运行**；旧 `schema.sql` 不删不改，README 注明执行顺序。
  3. 老数据：`likes/favorites/follows/comments` 的 `owner_id` 为 NULL，仍可读、计入数字，但不能被任何用户删除/取消；不再显示删除按钮（前端以 `owner_id === myId || (无 owner_id 时按昵称兜底仅用于本地模式)` 判定）。这是已知且可接受的迁移代价，写进交付说明。
  4. 客户端必须同步改：`store.js` 的三个 toggle 改显式 `setX`；插入评论/点赞/关注依赖列默认 `auth.uid()`（或显式传 `owner_id`）；`removeFootprint / removeComment / likes delete` 用 `.select("id")` 检查影响行数；`wall.js` 的 `isMine()` 优先 `owner_id`，云端旧数据 `owner_id` 为空时不再显示删除按钮；`follows.js` 加登录拦截。
  5. 本地模式（localStorage）不受 RLS 影响，但为保持一致，本地模式同样只在登录后允许写操作（`needAuth()`）。
  6. 回滚：附录 A 末尾附「旧策略恢复 SQL」；如收紧后出现阻断性 bug，可先恢复旧策略再排查（但 #1 删除漏洞必须保留修复）。
- **验收（双账号 + 控制台越权测试，详见 §8.3）**：账号 A 登录后尝试删 B 的足迹/评论/点赞/关注 → 影响行数 0 或报错；尝试伪造 `owner_id` 发足迹 → RLS 拒绝；`storage.upload` 未登录被拒；`messages` 只能看到自己参与的。

### 3.8 A8 测试数据清理与示例种子数据

- **现状**：local 首次打开写入 11 条 DEMO（`store.js:149`，seed 版本 4）；`.qa/e2e-cloud.js` 每次运行用 QA 账号写 `云端联调测试 <timestamp>` / `[QA]` 内容。**2026-12-21 更新**：云端假账号 `wfqa*` 已删除、测试数据已清理、演示账号与数据已落库（见文首变更记录第 2 条与本小节第 3 条）；相关清理已并入 `supabase/cleanup-test-data.sql` 与 `docs/回归报告-找茬.md`。
- **改法**：
  1. 新增 `supabase/cleanup-test-data.sql`（手工在 SQL Editor 执行，顶部注释「先备份、先看 SELECT 再 DELETE」，默认整段包在 `begin; ... rollback;` 里让人确认后再改 `commit`）：
     ```sql
     -- 删除 QA 足迹前先预览
     select id, nickname, landmark_id, message, created_at
     from public.footprints
     where nickname ilike 'qa\_%' or nickname = 'footprint.tester1'
        or message like '云端联调测试%';

     -- 正式清理（把上面的 rollback 改成 commit 或单独执行）
     delete from public.messages  where sender_nickname ilike 'qa\_%' or receiver_nickname ilike 'qa\_%';
     delete from public.comments  where nickname ilike 'qa\_%' or content like '云端联调测试%'
        or footprint_id not in (select id::text from public.footprints);
     delete from public.likes     where nickname ilike 'qa\_%'
        or footprint_id not in (select id::text from public.footprints);
     delete from public.favorites where nickname ilike 'qa\_%'
        or footprint_id not in (select id::text from public.footprints);
     delete from public.follows   where follower ilike 'qa\_%' or followee ilike 'qa\_%';
     delete from public.footprints where nickname ilike 'qa\_%' or nickname = 'footprint.tester1'
        or message like '云端联调测试%';
     ```
  2. **QA 命名约定**：之后所有测试账号昵称以 `qa_` 开头、内容带 `[QA]`；`.qa/e2e-cloud.js` 的测试账号昵称改为 `qa_tester` 并在收尾调用清理（或 QA 每次测试后跑清理 SQL 的相关行）。Storage 里 `qa_` 测试上传的图片在 Dashboard → Storage → footprints 手工删除或保留（孤儿文件不影响展示）。
  3. **云端演示种子（2026-12-21 已落库，以文首变更记录第 2 条为准）**：真实演示账号 3 个，密码已脱敏（向作者索取），均已通过真实 UI 操作造好数据（Confirm email 已关闭，注册即登录、无需邮箱确认）：
     - `footprint.ayou@gmail.com`（阿柚 · 主演示）：长城 + 埃菲尔铁塔 2 条带图足迹 → 护照 **2/24**；与 Kevin **互关**；与 Kevin 有 **3 条私信，其中 1 条未读**（用于消息红点演示）。
     - `footprint.kevin@gmail.com`（Kevin · 副演示）：富士山 1 条带图足迹 → 护照 1/24；与阿柚互关；给阿柚的足迹**点赞、收藏、评论**（用于互动计数演示）。
     - `footprint.zhouzhou@gmail.com`（周周 · 非互关演示）：故宫 1 条带图足迹；**单向关注**阿柚（阿柚未回关）→ 用来演示「未互关不能私信」；周周已有故宫不影响阿柚的护照仍为 2/24（阿柚未收集故宫，可直接现场盖第 3 枚）。
     - QA 回归账号（不对外展示）：`footprint.tester1@gmail.com` / `footprint.tester2@gmail.com`（昵称 小满 / 阿岩，密码已脱敏，向作者索取），云端自动化 E2E 用；内容带 `[QA]`，跑完会残留 `[QA]` 私信（messages 无 DELETE 策略，属预期），清理：`delete from public.messages where content like '[QA]%';`。
     - 演示账号与脱敏说明已写入 `README.md`，对外口径统一为「演示账号密码向作者索取」；演示邮箱为虚构地址、收不到邮件，现场不要用它们点「忘记密码？」以外的邮件相关演示；若需现场注册演示，用真实邮箱（注册即登录）。
  4. **本地演示数据**：保持 `DEMO` 不删；答辩前用无痕窗口验证 local 模式 demo（阿柚 2/24）可复现。
  5. **2026-12-21 清理与核对结果**：云端假账号 `wfqa*` 已删除，测试数据已清理，演示数据已按上文落库；后续测试产生的 `[QA]` 数据由 `supabase/cleanup-test-data.sql` 与 `docs/回归报告-找茬.md` 中的清理 SQL 处理；日常由 `scripts/healthcheck.mjs` 巡检演示数据是否在位。
- **验收标准**：执行清理 SQL 后，足迹墙无「云端联调测试」/`qa_` 数据；三个演示账号（密码已脱敏，向作者索取）均可直接登录且数据符合上文剧本（阿柚 2/24 且与 Kevin 互关 + 1 条未读；Kevin 互关 + 对阿柚点赞/收藏/评论；周周单向关注阿柚）；本地模式全新浏览器打开仍是 11 条 seed；README 写明清理、演示账号与种子步骤。

### 3.9 A9 性能（首屏、图片、请求）

- **现状**：首页 `refresh()` 串行 await `list → allComments → stats(list) → allLikes → allFavorites → allFollows`（其中 list 被调 2 次，实际 7 次串行等待）；`me.js` 加载 4 个接口、`wall.js` 5 个接口、`follows.js` 3 个接口，全部串行；地标封面原 12 张总计约 3.1MB（150–220KB/张；v2.6 扩为 24 张，新增 12 张 1400×1050，整体体积待复测）；about 3 张 220–310KB；`wall.js` 图片已 lazy；supabase.js 223KB、leaflet.js 148KB（本地加载，可接受）；hero 跑马灯用原图；无缓存（每次刷新重拉全部）。
- **改法**：
  1. **请求并发化**：所有页面的初始化改成 `Promise.all`（或 `Promise.allSettled` 作局部降级）；首页去掉重复的 `stats()` 请求——改为 `WFStore.statsFromRows(rows)` 纯函数在本地算（`stats()` 保留兼容，内部复用同一函数）；me/follows 只取页面真正用到的数据：
     - 首页：rows、comments、likes、favorites、follows（5 个并发，去掉 stats 请求）。
     - 足迹墙：rows、comments、likes、favorites、follows（5 个并发）。
     - 地标图鉴：rows、comments、likes、favorites（4 个并发）。
     - 我的足迹：rows、comments、likes、follows（4 个并发，去掉未使用的 favorites）。
     - 关注列表：rows、likes、follows（3 个并发）。
     - 护照页：仅 rows（1 个请求）；消息列表页：profiles、follows、messages（3 个并发）。
  2. **图片**：
     - 所有非首屏 `<img>`（动态卡片、图鉴封面、精选）统一加 `loading="lazy" decoding="async"` 并设置 `aspect-ratio`/宽高防抖动；当前 `app.js` 动态卡片与 hero 跑马灯需要核查补齐；`about.html` 三张图保持 lazy。
     - hero 跑马灯：只取前 8–10 张图并重复平铺，不加载全部 29 张；首屏关键图不需要 `loading=lazy`。
     - 压缩（青墨负责出图，不改文件名）：24 张地标封面导出 WebP（质量 78、长边 960px，v2.6 新增 12 张同样适用）作为 `<picture>` 优先源或直接替换，目标单张 ≤120KB、总计 ≤1.5MB；about 三张大图同样压到 ≤120KB。（不改 `landmarks.js` 结构，仅替换/新增文件；若不想动图，可跳过此条，不改验收红线。）
  3. **缓存**：配合 A2 的 `wf_cache_v1`，二次进入先在缓存上的渲染（stale-while-revalidate：先显示缓存，同时后台拉新，成功后替换；仅在云端模式启用，显示「更新于 HH:mm」小字）。
  4. **渲染**：列表渲染用 DocumentFragment 或一次 `innerHTML`（现状已是字符串拼接，OK）；图片解码属性；事件委托（现状多是委托，OK）。
  5. **长任务**：Leaflet 地图初始化延后到数据加载后（现状 `initial` 后才 init，保持）；hero 跑马灯 CSS transform 动画（已有）。
- **验收标准**（Edge DevTools，Fast 3G + 4× CPU 粗测）：
  - 首页 Network Waterfall：`footprints` 只出现 1 次；各 REST 请求并发重叠；DOMContentLoaded 后数据区 3 秒内可用（缓存命中 ≤1 秒）。
  - 首屏总传输量：无缓存首次 ≤ 4MB（压图后 ≤ 2.5MB）；二次访问走缓存请求数明显减少。
  - 所有非首屏图片有 `loading="lazy"`；滚动前后 Network 看到图片按需加载；CLS 无明显跳动（≤0.1）。
  - Lighthouse（桌面/移动）Performance ≥70、Accessibility ≥90（记录基线，不作为唯一门禁）。

### 3.10 A 部分完成定义（DoD）

- [ ] 上述每条「验收标准」由找茬按 §8.1 勾选；有缺陷须登记并在答辩前修复或有明确豁免说明。
- [ ] 双账号云端全流程 + 本地模式全流程各走通一遍，无 console error / pageerror（`pageerror`、未捕获 Promise 拒绝为 0）。
- [ ] RLS 越权测试全部符合预期（附录 B 测试矩阵）。
- [ ] README 更新：Supabase 配置（Redirect URLs、schema 执行顺序、Storage 桶 MIME、清理脚本、演示账号说明）。

---

## 4. B. 世界护照 · 地标集章（P0 · 主线亮点）

### 4.1 与 v1 的关系：规则全部沿用，不重复设计

v1 文档 `docs/世界护照-PRD.md` 是护照模块的唯一详细规格，以下规则**原样沿用**：

- 24 枚印章、6 大洲、顺序与图鉴 No.01–No.24 一致（v2.6 起 24 枚，6 大洲：亚洲 9 / 欧洲 7 / 非洲 2 / 北美洲 2 / 南美洲 2 / 大洋洲 2）；`stamp` 重字「塔」（No.06 与 No.08）用编号 + 名称 + 国家 + 旋转/色相区分。
- 零新表、零新字段、零新 localStorage key：护照由 `WFStore.list()` 按昵称 + `landmark_id` 去重派生；本地/云端通用。
- 看护照不强制登录（`?nick=` 可直接看）；「匿名旅人」不生成护照；自由地点不算章；重复打卡只显示 `×N` 不增章；删除最后一条足迹后该章实时回退。
- 4 个 P0 入口：全站 rail「护照」、用户下拉菜单「我的护照」、`me.html` 护照摘要卡、首页发布完成提示条 `#detailFresh`；图鉴「已收集」为 P2。
- 页面文件：`passport.html`、`css/passport.css`、`js/stamp.js`（`window.WFStamp`）、`js/passport.js`；视觉与动效参数（米白纸面 + 朱砂章 + 落章动画 + reduced-motion 降级）见 v1 §2.3–2.5。
- 核心链路：发布新地标 → 提示条「发布完成 · 新章入册」→ `passport.html?nick=…&stamp=<id>` → 落章动画 → 清 `stamp` 参数；重复/自由/匿名走各自文案分支。

### 4.2 v2 差异补充（只写 v1 没覆盖的部分）

1. **与「写操作全部登录」对齐（A7 方案 A）**：
   - v1 的「匿名地标发布 → 提示未署名不入章」分支在方案 A 下不会发生（未登录无法发布，直接弹登录框）。**保留该文案分支作为兜底**（例如历史匿名数据或方案 B 保留游客投稿时仍生效），逻辑不变。
   - 未登录用户点「去盖这枚章」→ 进入发布页 → 提交时被 `needAuth()` 拦住弹登录框；登录成功后昵称自动锁定，再发布即正常集章。
   - 本地模式（未接 Supabase）：本地「登录」仍走本地账号，行为一致；未登录在本地模式同样先登录再发布（`needAuth()` 统一判断 `WFAuth.user()`）。
2. **与 A2 网络韧性对齐**：
   - 护照页展示缓存时，顶部沿用全局 `.cache-bar`「当前显示的是 n 分钟前的缓存 · 重试」；新章提示条跳转过去即使云端抖动，也能用缓存看到刚盖的章（发布成功后 `WFStore.list()` 已刷新缓存）。
   - `WFAuth.ready` 替代 v1 里对 `afterSignIn()` 的隐式等待：护照页初始化顺序为 `await WFAuth.ready → 读 ?nick= → WFStore.list()`；登录态与昵称不再竞态。
3. **与导航改版对齐**：
   - 桌面上 v2 时护照在 rail 第 5 位、消息第 6 位，**v2.6 在护照前插入「攻略」**（现 rail：首页 / 地图 / 足迹墙 / 图鉴 / 攻略 / 护照 / 消息 / 我的）；移动端底栏顺序：首页 / 足迹墙 / 图鉴 / **攻略** / **护照** / **消息** / 我的（头像）；`passport.html` 自身把「护照」置 `is-active`，移动端同样可见。
   - `passport.html` 的脚本顺序统一为：`config.js → client.js → landmarks.js → store.js → auth.js → site.js → net.js → stamp.js → inbox.js（未读红点，共享） → passport.js`（`client.js` / `net.js` / `inbox.js` 为 v2 新增共享脚本）。
4. **与私信 & 好友的联动（低成本加分，P1）**：
   - 护照持照人条旁在「查看他人护照」且与对方是**互关好友**时，显示一个次按钮「发消息 →」`messages.html?with=<对方 uid>`（非好友/未登录不显示）。复用 `WFInbox` 的好友解析，约 20 行代码，不单独做「分享护照」功能。
   - 不在护照页做「送给好友一枚章」之类的复杂互动，避免范围膨胀。
5. **与集章海报（D4）的衔接**：`js/poster.js` 读取 `WFStamp.collect(rows, nick)` 即可绘制 24 枚章（6×4）+ 昵称 + 日期，不改护照数据层。

### 4.3 B 部分验收补充（配合 v1 §5）

- [ ] 在 A7 方案 A 生效后：未登录点任何「去盖这枚章」→ 发布提交 → 弹登录框；登录后昵称锁定并正常发布、提示条显示「新章入册」。
- [ ] 断网时打开刚发布过新章的 `passport.html?nick=…&stamp=…`：页面能借助缓存展示已点亮的新章；解除断网后点重试，进度/大洲/脚注按真实数据刷新。
- [ ] 登录后直接访问裸 `passport.html`：在 `WFAuth.ready` 后自动落到 `?nick=<自己的昵称>`，无「先闪门页再跳」的竞态闪烁（或最多一次静态门页占位 <200ms）。
- [ ] 移动端底栏「护照」高亮正常，与「攻略」「消息」不重叠；360px 宽 24 格（6×4）不换行/不溢出。
- [ ] v2.6：24 格（6×4）/ 24 枚章、`passport.html`「PAGE 01 · 24 STAMPS」「COMPLETE 24/24」、集满 24 枚弹层、海报 24 枚 6×4；称号档位按 24 枚体系（0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家），本地 E2E 12.6b 通过
- [ ] v1 §5 全部清单仍然通过（回归时逐项过一遍）。

---

## 5. C. 好友 + 私信聊天（P0 · 用户点名要的社交闭环）

### 5.1 产品定义与结论

**结论 1：好友关系 = 互相关注，不新增好友申请表、不新增好友关系表。**

- 定义：`follows` 中同时存在 `A → B` 与 `B → A` 两条记录，即 A、B 互为好友。复用 `follows.js` 现有的 `mutualSet()` 逻辑。
- 为什么不做「好友申请」：现有站内关系只有单向关注（`follows(follower, followee)`），关注页已有「互相关注」tab；再造一套申请/同意/拒绝/通知的状态机，会增加表、UI、未读与测试成本，对答辩没有增量收益。互关即好友符合「你关注我、我也关注你」的直觉，且天然形成「先关注、再回关、就能聊」的社交路径。
- **结论 2：只有互关好友可以发起对话与发送消息**；单向关注不可私信（界面不出现入口，直达 `?with=` 也显示「还不是好友」空态）。
- **结论 3：取关后的会话只读保留**：历史消息还能看（双方均为参与者，RLS 仍允许读），但输入框禁用并提示「你们已不是好友，无法继续发送消息」；重新互关后恢复发送。
- **结论 4：消息类型仅文字**，单条 1–500 字；不做群聊、图片/语音、撤回、删除会话、拉黑举报（写入「未来规划」）。范围克制才能按时交付。

### 5.2 身份与数据模型

#### 为什么必须有 `profiles` 表

现有全站关系（`follows`/`likes`/`comments`）都以**昵称**为键，但私信权限必须用 `auth.uid()`（昵称可重名、可改，不能做权限依据）。因此新增一张极轻的 `profiles` 表只做「uid ↔ 昵称」映射；`follows` 表结构不动。

#### 表 1：`profiles`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | uuid | PK，`references auth.users(id) on delete cascade` | 即 `auth.uid()` |
| `nickname` | text | not null，`char_length(btrim(nickname)) between 1 and 16` | 与 `auth.users.user_metadata.nickname` 同步（展示用） |
| `created_at` | timestamptz | not null default now() | — |
| `updated_at` | timestamptz | not null default now() | 触发器自动更新 |

- 索引：`profiles_nickname_lower_idx on profiles (lower(nickname))`。
- 维护：`js/inbox.js` 在登录就绪后调用 `ensureProfile(user)`：`upsert({ id: user.id, nickname: user.nickname }, { onConflict: "id" })`（同一会话只跑一次；昵称改了下次登录自动更新）。
- 解析好友：云端拉一次 `profiles` 全量（课程规模几十行，非常轻），在内存里建 `lower(nickname) → profile` 映射；`follows` 的昵称做 `trim().toLowerCase()` 匹配。
- 边界：① 对方还没在新版登录过 → 没有 profile → 好友列表里显示「TA 尚未开启私信」，不可点；② 允许重名（现有系统未强制唯一昵称）→ 同昵称命中多条时取 `updated_at` 最新一条，作为已知限制写入风险（长期方案是唯一昵称，本期不做）；③ 本地模式：从 `wf_users_v1` 本地注册账号直接构造 profile 映射，不需要表。

#### 表 2：`messages`

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | uuid | PK default `gen_random_uuid()` | 消息 id |
| `client_id` | text | 可空，`char_length(client_id) <= 64` | 客户端幂等键（`crypto.randomUUID()`）；唯一索引 `(sender_id, client_id)`（NULL 不冲突） |
| `sender_id` | uuid | not null，`references auth.users(id) on delete cascade` | 发送者 uid（权限依据） |
| `receiver_id` | uuid | not null，`references auth.users(id) on delete cascade` | 接收者 uid（权限依据） |
| `sender_nickname` | text | not null default `''`，`char_length <= 16` | 展示快照（不作为权限依据） |
| `receiver_nickname` | text | not null default `''`，`char_length <= 16` | 同上 |
| `content` | text | not null，`char_length(content) between 1 and 500` | 纯文本，前端转义后渲染；保留换行 |
| `created_at` | timestamptz | not null default now() | 服务端时间，排序依据 |
| `read_at` | timestamptz | 可空 | 接收者已读时间 |

- 约束：`messages_no_self check (sender_id <> receiver_id)`。
- 索引：
  - `messages_sender_idx (sender_id, receiver_id, created_at desc)`
  - `messages_receiver_idx (receiver_id, sender_id, created_at desc)`
  - `messages_unread_idx (receiver_id, created_at desc) where read_at is null`
  - `messages_client_unique (sender_id, client_id)`（普通唯一索引；`client_id` 为 NULL 的行互不冲突）
- **会话（conversation）不建表**：由一对 uid `(A, B)` 派生；会话列表从「我参与的最近 300 条消息」客户端聚合出每个对端的最新一条 + 未读数（课程数据量足够）；单个会话首屏拉最近 30 条，向上「加载更早消息」用 `created_at < 当前最早` 再拉 30 条。
- 本地模式：`localStorage["wf_messages_v1"]` 存数组（字段同上，`id`/`client_id` 用本机生成 UUID；最多保留最近 500 条防撑爆 5MB）；只支持同一浏览器内的本地账号互聊（用于离线/兜底演示，跨设备聊天必须云端）。

### 5.3 权限与 RLS（只允许收发双方读写）

| 表 | 操作 | 策略（`to authenticated`） | 说明 |
| --- | --- | --- | --- |
| `profiles` | SELECT | `using (true)` | 登录用户可查昵称来找到好友（不向匿名开放） |
| | INSERT | `with check (id = auth.uid())` | 只能建自己的资料 |
| | UPDATE | `using (id = auth.uid()) with check (id = auth.uid())` | 只能改自己的昵称；不设 DELETE（随 auth.users 级联） |
| `messages` | SELECT | `using (auth.uid() = sender_id or auth.uid() = receiver_id)` | **只有收发双方能读到** |
| | INSERT | `with check (auth.uid() = sender_id and sender_id <> receiver_id and char_length(content) between 1 and 500 and char_length(sender_nickname) <= 16 and char_length(receiver_nickname) <= 16)` | 不能伪造发送者；不能给自己发；长度在库里也有兜底 |
| | UPDATE | `using (auth.uid() = receiver_id and read_at is null) with check (auth.uid() = receiver_id and read_at is not null)` | 只允许接收者把未读标为已读 |
| | DELETE | 不建策略 → 一律拒绝 | 本期不支持删除消息 |
| 列级权限 | — | `revoke insert, update, delete on public.messages from anon;` `revoke update on public.messages from authenticated;` `grant update (read_at) on public.messages to authenticated;` | **关键**：防止 UPDATE 策略误放行改 `content`/`receiver_id`；只允许改 `read_at` |

- **互关校验的位置**：在客户端（`js/messages.js` / `store.js`）发送前检查「是否互关好友 + 有 profile + 非自己 + 内容合法」。RLS 无法优雅校验互关（`follows` 以昵称为键、且 profile 可能重名），所以「只能发给好友」属于 UI 门禁；RLS 保证的是**数据隔离**：即使有人拿到对方 uid 绕过 UI 发送，也只有收发双方能读。课程项目风险可接受，写进已知限制；彻底方案是追加一个 `security definer` SQL 函数做互关校验（P2/未来规划，答辩前不做）。
- **安全细节**：所有消息内容在前端 `esc()` 转义后用 `textContent`/安全拼接；不把消息缓存进 URL；退出登录立即清 `wf_unread_v1`、内存中的会话列表；不缓存他人消息到 localStorage（仅内存持有，刷新重拉）。
- **Realtime（P1 可选）**：`alter publication supabase_realtime add table public.messages;`（附录 A），RLS 同样作用于 Realtime 订阅；不开 Realtime 时无需该步。**2026-12-21 v2.4 现状**：`schema-v2.sql` 已把 `public.messages` 加入 `supabase_realtime` 发布，无需新增 SQL；前端已在私信页与未读红点上线 Realtime 订阅（与 3s 轮询并存，断线静默降级），见文首「变更记录（v2.4 · 私信秒达）」。

### 5.4 实时方案对比与结论

> **2026-12-21 v2.4 现状（已上线）**：私信已接 Supabase Realtime 作加速层（`WFStore.subscribeMessages`，`messages` 表本来就在 `supabase_realtime` publication 里，RLS 只投递收发双方），**3s 轮询保留兜底**。对方新消息立刻上屏（`id` / `client_id` 去重）、底部自动滚动否则提示「有新消息 ↓」、自动标已读、`#msgLive` 播报「新私信 · 昵称 · 摘要」；非当前会话实时更新左栏，未读红点实时刷新；登出 / 切页退订，断线 / 本地演示静默降级回轮询。真机实测（tester1 小满 → tester2 阿岩）：频道 `SUBSCRIBED`、发送接口 919ms、私信从接口返回到对方页面出现仅 **354ms**、只出现 1 条、`read_at` 已自动标已读、console 0 错误。**v2.5 追加**：`subscribeTable` / `subscribeMessages` 增 `onUpdate`（私信已读 UPDATE），新增 `subscribePresence`（channel `wf:online`）：对方已读后发送方气泡「送达」→「已读」约 **1s**；首页 `#nowOnline` 显示「N 位旅人在线」（实测 2 人、关页 3 秒内回落；本地 / 断线保持 hidden）。以下为 v2.0 原文保留。

| 维度 | Supabase Realtime（`postgres_changes`） | 短轮询（REST 定时拉取） |
| --- | --- | --- |
| 实时性 | 极佳，推送 <1 秒 | 3 秒内（当前会话 3s；列表/未读 15s） |
| 实现成本 | 中高：publication、channel 订阅、`SUBSCRIBED` / `CHANNEL_ERROR` / `TIMED_OUT` 状态处理、断开重连重订阅、token 刷新后重订阅、退出/切会话时 `removeChannel` | 低：纯 HTTP，复用现有 supabase-js 与 A2 的超时/重试/轮询器 |
| 不稳定的 supabase.co 网络 | **风险高**：长连接 websocket 被校园网/代理掐断后消息静默不更新，很难察觉；断网重连期间消息延迟不确定 | **稳**：每次都是普通请求，失败重试 / 退避 / 缓存 / 全局横幅 A2 全部生效；网络恢复后下一轮自动拉齐 |
| 服务端配置 | 需开 publication（+ 可选 replica identity）；需确认 Realtime 授权 | 无需额外配置 |
| 调试难度 | 高（连接状态、重复事件、订阅泄漏） | 低（看 Network 即可） |
| 扩展性 | 用户多时省请求 | 课程作业（个位数同时在线）完全够用；若未来用户多，把间隔放宽或切 Realtime |
| 额外工期 | +2～2.5h（阿码）+ 联调测试 1h | 已包含在 C 的 P0 估算内 |

**结论（定案）**

1. **P0 主方案 = 短轮询**：当前会话 3s 拉一次（最近 50 条按 `id` 去重合并）；会话列表 + 未读数 15s 一次；全局未读红点 30s 一次（仅登录、仅页面可见、只调 `count`）；页签隐藏暂停（`visibilitychange`），回到前台立刻刷一次；使用 `WFNet.poll` 单飞 + 失败退避（3s → 6s → 12s → 封顶 30s），恢复成功后重置回正常间隔。
2. **P1 增配 = Supabase Realtime 加速层，且轮询永不关闭**：Realtime `SUBSCRIBED` 成功后，把当前会话轮询放宽到 15s 作健康检查；通道 `CHANNEL_ERROR` / `TIMED_OUT` / `CLOSED` 时自动恢复 3s 轮询并尝试重连；退出登录或切会话时 `removeChannel`。这样现场即使 websocket 被掐，3–15 秒内也能收到消息。
3. **不做「只上 Realtime、不做轮询」**：在本地网络环境下等于把答辩稳定性交给一条长连接。
4. 自己发的消息不依赖轮询：发送成功后直接把接口返回的行乐观追加到气泡（`pending → sent`）；对端消息靠轮询 / Realtime 合并去重。

### 5.5 页面结构与入口

#### 入口（P0 四个 + P1 两个）

| # | 入口 | 实现 | 优先级 |
| --- | --- | --- | --- |
| 1 | 全站 rail 新增「消息」`data-nav="messages"` | 位于「护照」与「我的」之间（桌面第 6 项；移动底栏 5 项之一，见 A6）；图标为双气泡；带未读红点 `[data-unread-badge]`（0 隐藏，>99 显示 `99+`，`aria-label="消息，N 条未读"`） | P0 |
| 2 | 用户下拉菜单「我的消息」 | `auth.js syncUI()` 加一项，带未读数；点击 `messages.html` | P0 |
| 3 | 关注页「互相关注」好友旁「发消息」 | `follows.js` 每个互关且有 profile 的好友行增加小按钮 → `messages.html?with=<uid>`；没有 profile 的好友显示「暂未开启私信」灰字 | P0 |
| 4 | `messages.html?with=<uid>` 深链 | 直接打开与某好友的会话（校验好友关系；不满足给空态） | P0 |
| 5 | `me.html` 查看他人主页（互关时）「发消息」按钮 | 排在关注按钮旁 | P1 |
| 6 | 看好友的护照页「发消息 →」 | 排在持照人条操作区 | P1 |

#### 页面 `messages.html`

```
┌ rail ──────────────────────────────────────────────────────────────────────────┐
│ [顶栏]                                                                          │
│  MESSAGES · 旅人私信                                                            │
│  和同路的旅人，说句话。                       只有互相关注的好友才能互发消息。       │
│  ┌ 左栏 .msg-side (300px) ────────┐  ┌ 右栏 .msg-pane（flex 1） ──────────────────┐ │
│  │ [搜索好友昵称…]                 │  │ (K) Kevin        [查看主页]                │ │
│  │ ── 最近对话 ──                  │  │ ──────────────────────────────────────── │ │
│  │ (柚) 阿柚              14:02 ① │  │      [Kevin] 你好呀，故宫那枚章真好看        │ │
│  │   故宫那枚章真好看             │  │  [阿柚·金] 当然！下次一起去 ✈         已读 │ │
│  │ (K) Kevin              昨天    │  │               ── 今天 ──                  │ │
│  │   下次一起去长城吧             │  │      （消息气泡，按日期分隔）               │ │
│  │ ── 好友 ──                      │  ├───────────────────────────────────────────┤ │
│  │ (周) 周周   未开启私信          │  │ [写点什么…（最多 500 字）        ] 0/500 [发送]│ │
│  └─────────────────────────────────┘  │ Enter 发送 · Shift+Enter 换行               │ │
│                                       └───────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────────┘
```

**左栏（会话列表）**

- 顶部：搜索框（按昵称即时过滤本地列表，最多 30 字）。
- 「最近对话」：有消息的所有好友（含已是好友但最近无消息的不在此区），按最后一条消息时间倒序；每项：首字圆形头像、昵称、最新消息预览（1 行省略，失败/发送中不显示）、时间（今天 `HH:mm`、昨天、`MM.DD`）、未读 pill（红底白字数字，0 隐藏，99+ 封顶）；有草稿/未读时加粗。
- 「好友」：所有互关好友（有 profile 可点、无 profile 灰显 +「暂未开启私信」），无历史也可点开空白会话直接说第一句。
- 状态：未登录 → 整页门页（不显示两栏）；无互关好友 → 空状态「还没有互关好友」+「去足迹墙认识新旅人 →」；加载 → 4 行骨架；失败 → 错误卡 + 重试；断网有缓存 → 顶部 `.cache-bar` + 会话列表仍可看、发送禁用并提示。

**右栏（聊天窗）状态机**

| 状态 | 展示 |
| --- | --- |
| 未选择会话 | 空态引导：「从左侧选一位好友，或从「好友」里说第一句」 |
| 选中好友但无 profile | 「TA 还没有开启私信，等 TA 登录一次新版就能聊了」 |
| 非好友 / 取关 | 「你们还不是好友，互相关注后才能私信」+（已登录）「去关注 TA →」`follows.html`；取关后已有历史：消息可读，输入区替换为只读提示「你们已不是好友，无法继续发送消息」 |
| 正常会话 | 顶部：头像、昵称、`查看主页` 链接（`me.html?nick=`）；消息区按日期分隔（今天 / 昨天 / `YYYY.MM.DD`）；顶部有「加载更早消息」；底部 `role="log" aria-live="polite"` 消息记录 |
| 气泡 | 对方：左对齐，深色卡片底 `--bg-card` + 浅字；自己：右对齐，金色渐变底 + 深色字（对比度 ≥4.5:1）；`white-space: pre-wrap; overflow-wrap: anywhere; max-width: min(78%, 460px)`；时间小字在气泡外下侧 |
| 自己消息状态 | `sending`：半透明 + 「发送中…」；`sent`：正常 + 时间（P1 可显示「已读」）；`failed`：红描边 + 「没发出去 · 点击重试」（点击用同一 `client_id` 重发） |
| 新消息 | 若消息区原本在底部附近（距底 <80px）→ 自动滚到底；否则显示浮按钮「有新消息 ↓」，不打断向上翻旧消息 |
| 加载更早 | 顶部按钮「加载更早消息」→ 拉 30 条 → 保持当前滚动位置（记录 `scrollHeight` 差值） |
| 空会话 | 「和 阿柚 说第一句话吧」居中淡字，不显示日期分隔 |

**输入区（Composer）**

- `<textarea>` 1–4 行自动增高，`maxlength="500"`，`trim()` 后为空则发送禁用；字数 >400 显示 
 / 500`（超 0 不允许）。
- 发送：Enter 发送、Shift+Enter 换行；**中文输入法组词中（`e.isComposing` 或 keyCode 229）按 Enter 不发送**；移动端键盘「发送」按钮等价提交。
- 发送按钮：`disabled` 条件 = 空 / 超长 / 发送中（允许连续发多条：每条写入队列串行，前一条返回即可发下一条，不做整段锁死，但同一条不重复提交）；发送频繁保护：同一连接 600ms 内最多发 1 条，超出提示「慢一点点，稍后再发」。
- 发送流程：生成 `client_id` → 乐观追加 `sending` 气泡并滚动到底 → 若本地/云端 `upsert` 写入成功（按 `(sender_id, client_id)` 唯一索引，超时重试不会重复）→ 标记 `sent` 并替换为服务端行 → 更新左栏最新消息与时间 → 更新当前会话缓存。失败：标记 `failed`，toast「没发出去，点击气泡重试」，输入框已清空但内容保留在气泡里，点击气泡重试。

**移动端（≤768px）**

- 单栏切换：默认显示会话列表；点会话/好友 → 加 `.is-chat` 类并 `history.pushState({ with: uid }, "", "?with=" + uid)`，隐藏列表显示聊天窗（顶部左侧「‹ 消息」返回按钮）；返回时 `history.back()` 或清参数并恢复列表；浏览器返回键行为正确。
- 深链 `messages.html?with=<uid>` 直接进入聊天窗（带返回按钮）。
- 输入区固定在底栏之上（`bottom: 64px` 或页面布局 sticky），`padding-bottom: env(safe-area-inset-bottom)`，确保键盘弹起/底部栏都不遮挡；输入字号 16px 防 iOS 缩放；发送按钮 ≥44px 触控区。
- 桌面端 `?with=` 变化直接切换右栏，不刷新整页。

**未读红点（全局 `js/inbox.js`）**

- 登录后：立即查一次未读总数 `select count(*) from messages where receiver_id = uid and read_at is null`（`{ count: "exact", head: true }`），更新所有 `[data-unread-badge]`（rail 消息、用户菜单「我的消息」）；之后每 30s 轮询一次（仅在 `document.visibilityState === "visible"`；切回前台立即查），缓存最近计数到 `localStorage["wf_unread_v1"]`（退出登录清除）。
- 打开某会话并标记已读成功后：本地立即把该会话未读清零、总数减去对应数量并刷新 badge；下一次轮询校正。
- 跨页面：所有 9 个页面（含 v2.6 `guides.html`）都加载 `js/inbox.js`（放在 `auth.js` 之后、`site.js` 之前或之后均可，内部通过 `WFAuth.ready` 等待）；未登录不轮询、不显示红点。

### 5.6 核心交互流程

**流程 1：已登录用户首次打开消息页（互关好友已有，但无聊天）**

1. 顶部 rail 点「消息」→ `messages.html`；`await WFAuth.ready` 得到用户 → `ensureProfile(user)`。
2. 并行拉 `profiles`、`allFollows()`、`messages`（我的最近 300 条）；算出互关好友与每个好友的 profile 映射。
3. 左栏「最近对话」为空 → 显示轻提示「还没有聊过的旅人」；「好友」区列出互关好友。
4. 点好友「发消息」→ 右栏进入空会话「和 Kevin 说第一句话吧」；URL 变 `?with=<Kevin uid>`。
5. 输入第一条消息发送 → 气泡出现 → 左栏出现会话项，按时间排到最前。

**流程 2：发送消息（成功 / 失败重试 / 超时核对）**

1. 内容校验（trim 1–500）→ 生成 `client_id` → 乐观气泡 `sending` → 清空输入框。
2. 调 `sendMessage({ senderId, receiverId, senderNickname, receiverNickname, content, clientId })`（云端：`upsert` 到 `messages`，`onConflict: "sender_id,client_id"`，`ignoreDuplicates` 或返回行；本地：写 `wf_messages_v1`）。
3. 成功 → 气泡 `sent`，用返回行替换临时行（拿到服务端 `id/created_at`）；左栏预览/时间更新。
4. 失败（网络/RLS 拒绝）→ 气泡 `failed` + toast「没发出去，点击气泡重试」；区分 401/403（「登录可能过期了，请重新登录」）与网络错误（「网络开小差了，点击重试」）。
5. 点失败气泡重试 → 用同一 `client_id` 再发；若上次其实已写入（幂等索引冲突）→ 视为成功，刷新该会话去重，不出现两条。

**流程 3：接收消息、未读与已读（轮询 / Realtime）**

1. 对端在另一窗口发送 → 本端当前会话轮询（3s）拉到新行 → 按 `id` 去重合并 → 追加到消息区底部（若用户贴近底部则自动滚底，否则浮按钮提示）。
2. 若当前不在该会话（在别的会话或别的页面）：`inbox.js` 30s 轮询查出未读数变化 → rail「消息」红点与菜单数字 +N；会话列表项出现未读 pill。
3. 用户点开会话 → `markConversationRead(peerId)`：云端 `update({ read_at: new Date().toISOString() }).eq("receiver_id", uid).eq("sender_id", peerId).is("read_at", null)`；本地同步修改；成功后本地清零该会话未读并重算 badge；失败则保留未读并在下次轮询重试。
4. 30s/15s 轮询作为兜底校正；P1 开启 Realtime 后到达更快，逻辑不变（同一合并函数）。

**流程 4：加载更早消息**

- 会话首屏只拉最近 30 条（`order created_at desc, limit 30`，前端反转为正序展示）；有 30 条且最早时间 > 首条时间时显示「加载更早消息」→ 以 `created_at < 最早时间` 拉 30 条 → 前插并保持滚动位置；没有更早则隐藏按钮。

**流程 5：取消关注导致非好友 / 直接访问非好友会话**

- `follows.html` 取消关注（或对方取关）→ 下一次轮询/刷新时该好友从「好友」区消失；已存在会话进入「最近对话」但只读（输入区替换为「你们已不是好友，无法继续发送消息」）。
- 未互关用户访问 `messages.html?with=<uid>` → 显示「你们还不是好友」空态；不会发起任何消息请求（也不泄露该 uid 的昵称，除非 profile 可查——按设计登录用户可查昵称，可接受）。

**流程 6：未登录 / 退出登录**

- 未登录打开 `messages.html` → 门页「登录后查看私信」+ 登录/注册按钮（登录成功后 `afterSignIn` 支持 `messages.html`：`location.replace("messages.html" + location.search)` 或直接重载当前 URL）。
- 退出登录（A1-⑤）→ 停掉本页轮询、清空内存消息与 `wf_unread_v1`、回到门页；其他页红点消失。

**流程 7：断网与缓存**

- 断网时消息页：若有上次会话缓存（仅内存/可选 `sessionStorage` 缓存，不跨会话持久）→ 展示只读缓存 + 顶部 `.cache-bar` + 网络横幅；输入框禁用并提示「网络恢复后继续发送」，草稿保留在 textarea 里不丢。
- 恢复网络（`online` 事件或重试成功）→ 立即拉一次会话与未读，草稿仍在，可继续发送。

### 5.7 文案表

| 位置 | 文案 |
| --- | --- |
| `<title>` | `消息 · 世界足迹` |
| 页眉 eyebrow / H1 / 副标题 | `MESSAGES · 旅人私信` / `和同路的旅人，说句话。` / `只有互相关注的好友才能互发消息。` |
| 未登录门页 | `登录后查看私信` + 按钮 `登录 / 注册`（副文 `和互相关注的旅人聊聊下一站去哪儿。`） |
| 最近对话为空 | `还没有聊过的旅人`；副文 `从右侧「好友」里选一位，发第一句「你好」` |
| 无互关好友 | `还没有互关好友`；按钮 `去足迹墙认识新旅人 →`（`wall.html`） |
| 好友暂未开启私信 | `TA 还没有开启私信，等 TA 登录一次新版就能聊了` |
| 非好友 / 取关 | `你们还不是好友，互相关注后才能私信` / `你们已不是好友，无法继续发送消息`；按钮 `去关注 TA →` |
| 未选择会话 | `从左侧选一位好友，或者从「好友」开始第一句` |
| 空会话 | `和 {昵称} 说第一句话吧` |
| 输入框 placeholder | `写点什么…（最多 500 字）`；提示 `Enter 发送 · Shift+Enter 换行` |
| 发送按钮 | `发送`；发送中 `发送中…` |
| 字数 | `{n} / 500`（>400 显示）；超限提示 `一次最多 500 字` |
| 失败气泡 | `没发出去 · 点击重试` |
| 已读（P1） | `已读` |
| 新消息浮钮 | `有新消息 ↓` |
| 加载更早 | `加载更早消息` |
| 搜索框 | `搜索好友昵称` |
| rail / 菜单 / aria | `消息` / `我的消息` / `消息，{n} 条未读`（99+：`消息，超过 99 条未读`） |
| 列表错误 | `消息加载失败 · 重试` |
| 页面错误 | `消息暂时连不上 · 重试` |
| 缓存条 | `当前显示的是 {n} 分钟前的缓存 · 重试` |
| 频率保护 | `慢一点点，稍后再发` |
| 保存/登录过期 | `登录可能过期了，请重新登录`（401/403 时） |

### 5.8 验收标准、工期与文件

**验收标准**

- [ ] 互关判定：A、B 互关 → 双方好友列表出现彼此、可发起会话；仅 A 关注 B → A 端显示的不是好友、不能发；取关后历史可读、输入区禁用并显示只读提示；重新互关恢复发送。
- [ ] `profiles`：任一账号登录后自动出现自己的 profile；改了昵称再登录会更新；从没登录过新版的好友显示「暂未开启私信」且不可点。
- [ ] 发消息基本盘：发送后自己气泡由 `sending → sent`；对端 3–5 秒内出现（P0 轮询）；左栏顺序/预览/时间同步；刷新页面消息仍在；向上翻历史正常。**v2.4**：云端实时到达实测 **354ms**（接口返回到对端页面出现），与轮询合并后只出现 1 条；`#msgLive` 播报「新私信 · 昵称 · 摘要」。**v2.5**：对方标已读后，发送方气泡「送达」秒变「已读」（Realtime UPDATE `onUpdate`，实测约 **1s**；真机发送→对方收到约 0.1–0.2s）；本地/断线回退轮询，不报错。
- [ ] 输入规则：空/纯空格不可发；500 字上限且计数正确（>400 显示）；Enter 发送、Shift+Enter 换行；中文输入法组词时按 Enter 不误发；600ms 内重复点发送只发 1 条。
- [ ] 失败与重试：屏蔽 `*.supabase.co` 后发送 → 气泡 `failed` + toast；恢复网络点气泡重试 → 只出现 1 条（同 `client_id` 幂等）；发送超时不自动重复写入。
- [ ] 未读：对端未看会话时 rail「消息」与用户菜单出现红点数字；打开会话后变为已读、红点清零且 DB `read_at` 非空；刷新后不回弹；99+ 封顶；退出登录红点消失；未登录打开不显示红点。
- [ ] 轮询行为：Network 面板可见当前会话 3s 一次、列表/未读 15–30s 一次；页签隐藏期间无请求；切回前台立即请求；断网时请求退避（间隔变长）且不刷屏报错；恢复后自动回到正常间隔。
- [ ] 移动端 360×780 / 390×844：列表 ↔ 聊天单栏切换正常；返回键行为正确；输入框不被底栏遮挡；字号 ≥16px；无横向滚动；触控区 ≥40px。
- [ ] 无障碍：会话列表、消息气泡、发送按钮可用键盘完成收发；消息区 `role="log" aria-live="polite"`；未读 badge 有 `aria-label`；颜色不是唯一未读信号（未读数字 + 加粗）。
- [ ] 本地模式：两个本地账号可在同一浏览器互发（列表、气泡、未读基本可用），不产生控制台报错；与云端共用同一份页面逻辑（store 内分支）。
- [ ] 双账号云端实测：账号 A ↔ 账号 B 完整走通「互关 → 发消息 → 未读红点 → 已读清零 → 取关只读 → 重关恢复」，且全程在 3 秒内到达（P0 轮询）。
- [ ] 越权测试（见 §8.3）：A 读不到 A 不参与的 messages；A 不能以 B 名义发送；A 不能改消息内容；匿名读不到任何消息。
- [ ] 回归：现有六页、护照、登录/注册/忘记密码在引入 `client.js` / `inbox.js` 后全部正常。

**P1（有余力）**：Realtime 加速层（`SUBSCRIBED` 后把会话轮询降到 15s、异常恢复 3s 轮询 + 重连）；已读回执「已读」小字；消息内按关键词搜索；`me.html` / 护照页的「发消息」入口。P2：群聊、图片消息、撤回、消息删除、互关 RLS 函数化、拉黑举报。**v2.4 现状**：Realtime 加速层已上线（`subscribeMessages`，与 3s 轮询并存，断线 / 本地演示静默降级回轮询；真机实测私信 354ms 到达对方页面）。**v2.5 现状**：已读回执已上线（气泡「送达」→「已读」秒回，约 1s）并新增首页此刻在线 Presence（`wf:online`）；消息内搜索、加载更早、me/护照「发消息」入口等仍未做。

**工期（人时）**

| 任务 | 负责 | 工时 |
| --- | --- | --- |
| `supabase/schema-v2.sql`（profiles/messages/RLS/索引/列权限/清理测试） | 阿码 + 找茬执行验证 | 1.5h + 0.5h |
| `store.js` 消息 API（云端 + 本地，幂等 upsert、未读/已读、会话聚合） | 阿码 | 2h |
| `js/inbox.js`（`ensureProfile`、未读轮询、badge、`online` 刷新） | 阿码 | 1.5h |
| `messages.html` + `css/messages.css`（桌面双栏 + 移动单栏 + 空/错/骨架/气泡） | 青墨 2.5h + 阿码结构 1h | 3.5h |
| `js/messages.js`（列表、聊天渲染、悲观/乐观发送、轮询合并、标记已读、加载更早） | 阿码 | 3h |
| 入口打通（rail 消息 + 红点、用户菜单、关注页互关「发消息」、登录后跳转） | 阿码 0.75h + 青墨 0.25h | 1h |
| QA：双账号全流程 + 越权 + 弱网 + 移动端 + 回归 | 找茬 | 1.5h |
| **P0 合计** | — | **约 14.5h**（并行墙钟约 5–6h） |
| P1：Realtime 增配 + 健康轮询 + 已读回执 | 阿码 | +2.5h |

**文件**：新增 `messages.html`、`css/messages.css`、`js/messages.js`、`js/inbox.js`、`supabase/schema-v2.sql`；修改 `js/store.js`、`js/auth.js`、`js/wall.js`（写操作统一）、`js/follows.js`（互关发消息/登录拦截）、`css/shell.css`（消息入口/红点/底栏）、全站 9 个页面的 rail 与脚本引用（`client.js`、`net.js`、`inbox.js`；v2.6 新页 `guides.html` 同样加载）。

### 5.9 追加执行的 SQL 文件建议：`supabase/schema-v2.sql`

- 位置：`supabase/schema-v2.sql`（与现有 `supabase/schema.sql` 同级；**不改旧文件**，README 写明「先在 SQL Editor 跑 `schema.sql`，再跑 `schema-v2.sql`」）。
- 特性：整文件幂等（`if not exists` / `drop policy if exists` 再 `create` / `do $$ ... exception when duplicate_object`），可重复执行；按「profiles → messages → 权限 → 现有表加固 → Realtime（可选）→ 回滚参考（注释）」分段；**全文见附录 A**。
- 执行方式：Supabase Dashboard → SQL Editor → New query → 粘贴全文 Run；执行后用附录 B 的检查查询确认表、索引、策略齐全。
- 提醒：先跑 `SELECT` 备份/导出再执行加固段；`schema-v2.sql` 中「现有表加固」段与 `schema.sql` 的旧策略同名覆盖，不会报错；若曾手工建过同名策略，也会被 `drop policy if exists` 覆盖。
- **2026-12-21 v2.3 追加**：实时（Realtime）增量 SQL 为 `supabase/schema-v2.3-realtime.sql`——把 `public.footprints` 加入 `supabase_realtime` publication（幂等、可重复执行；已在云端执行）；完整执行顺序为 `schema.sql` → `schema-v2.sql` → `schema-v2.1.sql` → `schema-v2.3-realtime.sql`。

---

## 6. D. 其他创意加分项（P1 / P2，选 5 个 + 1 个不建议）

> 选取标准：**纯前端派生、零新表、低成本、答辩可讲、现场不翻车**。推荐组合见本节末尾。

### D1 「世界留言簿」概念包装（P1 · 1h · 建议必做）

| 项 | 内容 |
| --- | --- |
| 做法 | 全站统一叙事：① 所有 `<title>` 与页脚加入副标「世界足迹 World Footprints · 世界留言簿」；② 首页 hero 的 eyebrow 改 `WORLD GUESTBOOK · 世界留言簿`，保留原主标题，副标题加一句「每一张留影都是一页留言，每一枚印章都是一次回信」；③ `about.html` 增加一段「为什么叫世界留言簿？」（把足迹墙=留言页、护照=纪念页、私信=悄悄话三件事串起来）；④ README 顶部加同名副标；⑤ 答辩 PPT 封面同步。 |
| 成本 | 言姐写文案 0.5h + 阿码改 HTML/标题 0.5h（青墨审风格） |
| 收益 | 所有亮点立刻有了统一母品牌，答辩开场 20 秒就能立住概念；零技术风险 |
| 风险 | 文案过长破坏首屏节奏（控制在 2 行内）；改 `<title>` 时别漏页面（grep 检查 9 个页面，含 `guides.html`） |
| 验收 | 9 个页面 title/页脚一致；关于页有「世界留言簿」段落；演示口播能一句话解释三层闭环 |

### D2 「此刻世界」实时足迹滚动条（P1 · 1.5h · 建议做）

> **2026-12-21 v2.3 现状（已上线）**：在 30s 轮询底座之上接入 **Supabase Realtime**（`WFStore.subscribeFootprints`，`postgres_changes` INSERT / DELETE）：新留影秒级置顶并带「新」高亮（约 5s），`#tickerLive`（`aria-live="polite"`）无障碍播报，点击条目打开详情；**断线 / 超时 / 本地演示静默降级回 30s 轮询**，不弹窗不打扰；需云端执行 `supabase/schema-v2.3-realtime.sql`（`public.footprints` 加入 `supabase_realtime` 发布）；实测 INSERT 261ms、DELETE 772ms 到达页面，console 0 错误。以下 v2.0 原文保留。

| 项 | 内容 |
| --- | --- |
| 做法 | 首页 hero 下方（或精选区上方）新增横向 ticker `.now-strip`：`刚刚 · 阿柚 在长城盖下「墙」`、`2 分钟前 · Kevin 在富士山钉下一张留影`。数据取现有 rows 按 `created_at` 倒序前 8–10 条（地标名/自由地点名 + 印章字）；每 30s 用 `WFNet.poll` 刷新（复用 A2，不新增接口）；CSS `transform: translateX` 无限滚动，hover/focus 暂停；`prefers-reduced-motion` 下变静态两行；点击条目打开对应留影详情（复用 `openDetail`）。无数据整条隐藏；时间显示「刚刚 / n 分钟前 / n 小时前 / MM.DD」。 |
| 成本 | 阿码 1h（JS + 复用轮询）+ 青墨 0.5h（样式/静动） |
| 收益 | 首屏「活起来」，一眼看出是多人共享的留言簿；截图/录屏有动态感 |
| 风险 | 动画分心或性能（仅 CSS transform，条目 ≤10 个）；隐私（仅展示本就公开的昵称与地标）；网络差时用缓存 rows 渲染，无数据隐藏即可 |
| 验收 | 新发布一条足迹 30s 内（或点击刷新后）出现在 ticker；hover 暂停；reduced-motion 静态显示；无数据时无空白占位。**v2.3 追加**：云端新发 / 删一条足迹秒级到达页面（实测 INSERT 261ms / DELETE 772ms），新条目带「新」高亮并由 `#tickerLive` 播报；断网 / 超时 / 本地演示静默降级为 30s 轮询且不报错。**v2.5 追加**：`js/ticker.js` 同时负责首页 `#nowOnline`「N 位旅人在线」（Presence channel `wf:online`，实测 2 人 / 关页 3 秒内回落；本地 / 断线保持 hidden）。 |

### D2+（v2.3 追加上线）「今日一景 · 世界日历」与「同路人 · 足迹重合度」

> 2026-12-21 v2.3 新增的两件纯派生彩蛋，均**零新表、零新接口**，本地 / 云端走同一套逻辑；两项不在 v2.0 原方案清单内，以下为落地口径。

| 项 | 今日一景 · 世界日历（`js/daily.js`） | 同路人 · 足迹重合度（`js/match.js`） |
| --- | --- | --- |
| 做法 | 每天按本地日期确定性选一座地标：`idx = (y * 372 + (m + 1) * 31 + d) % LANDMARKS.length`（同一天全站一致、跨日轮换）；展示封面（`safeMediaUrl`）、中英文名、国家 · 大洲、简介、「已有 N 位旅人在这里留影」；CTA「去这里打卡 →」复用首页 `focusLandmark + openCheckin`；附「本周最热地标 TOP3」（近 7 天 footprints 按地标计数，无数据隐藏）。 | 纯函数 `WFMatch`：两组 footprints 中有 `landmark_id` 的记录按 `landmark_id` 去重成集合（匿名 / 自由地点 / 无 `landmark_id` 不计），`pct = round(\|A ∩ B\| / \|A ∪ B\| × 100)`（Jaccard 相似度）；任一方没有地标足迹返回 `{ pct: 0, common: [] }`；护照页 / 关注页展示重合度与共同地标。不读写 DOM、不发请求。 |
| 验收 | 同一天刷新地标不变、跨日切换；人数与 TOP3 复用同一份 `WFStore.list()` 结果，拿不到 rows 时只隐藏数字与 TOP3、不报错；点击 CTA 打开对应地标的打卡弹窗；已打卡状态与护照口径一致。 | 按集合公式计算重合度；任一方为空或无交集时显示 0% 且不报错；自由地点 / 匿名记录不参与集合；护照页与关注页展示口径一致。 |

### D3 个人足迹地图连线 + 六大洲点亮（P1 · 1.5h · 建议做）

| 项 | 内容 |
| --- | --- |
| 做法 | ① `me.html` 地图：把该昵称有坐标的足迹按时间先后升序（优先 `visit_date`，没有就用 `created_at`；地标用 `LANDMARKS` 坐标，自由地点用行内 `lat/lng`）用 Leaflet `polyline`（金色虚线 `#e3b56a`，weight 2，dashArray `6 8`，opacity .8）连接；相邻重复坐标去重；只有 1 个有效点不画线；点 > 20 时全画但降透明度。地图右上加一个小开关「路线 · 开/关」（默认开，状态存内存即可）。② 六大洲点亮：直接用 `WFStamp.collect(rows, nick).continents` 派生「已点亮 x / 6 大洲」，在 `me.html` 统计条下方显示 6 个小徽标（已点亮金底墨字、未点亮细线框）；护照页 v1 已有大洲 chips，不重复做。 |
| 成本 | 阿码 1.5h（Leaflet 已有，无新依赖） |
| 收益 | 把「点」连成「旅程路线」，与护照的收集感互补；答辩时点开「阿柚」主页一眼看到路线 |
| 风险 | 无坐标自由地点跳过（正常）；连线跨日期跳跃看着乱可改按时间顺序已是最合理；只做个人地图，不做全站地图（全站已有首页点位，避免重复）；reduced-motion 无影响 |
| 验收 | `me.html?nick=阿柚` 看到长城 → 埃菲尔铁塔（按时间）连线；开关即时生效；无坐标用户无报错；单点不画线；大洲徽标数量与护照一致 |

### D4 旅人称号 + 集章海报生成分享（P1/P2 · 3h · 有余力再做）

| 项 | 内容 |
| --- | --- |
| 称号规则（纯派生，放 `js/stamp.js`） | 按已集章数：0「初来乍到」、1–3「刚刚启程」、4–8「跨洲旅人」、9–14「远行者」、15–20「环球候补」、21–24「环球集章家」（v2.6 起按 24 枚体系重新标定，`js/stamp.js` 与 `js/poster.js` 同规则）。展示：护照页持照人条旁小徽章 + `me.html` 摘要卡；不做后台、不做升级通知。 |
| 集章海报（`js/poster.js`，Canvas 750×1334） | 内容：米白纸底 + 顶部「世界留言簿 · 世界护照」+ 昵称 + 称号 + 24 枚章（按 6×4 排布；已收集：朱砂圆环+汉字；未收集：虚线空环）+ 进度 `x / 24` + 点亮大洲 + 日期 + 站点名（`世界足迹 World Footprints`）。**所有图形用 Canvas 直接绘制，不加载地标封面图片**（避免跨域污染 canvas）；`await document.fonts.ready` 后绘制 serif 字体栈（回退系统宋体）；`canvas.toBlob("image/png")` → 弹层预览 + `<a download="世界护照-阿柚.png">` 下载按钮；移动端提示「长按图片保存」；支持 `navigator.canShare({ files })` 时加「分享」按钮。入口：护照页进度卡下方「生成我的集章海报」（0 章也可生成，但按钮旁小字「先去盖第一枚章更有排面」）。 |
| 降级 | 时间不够先只做称号（0.5h）；海报整个砍掉不影响主线。 |
| 成本 | 阿码 2h + 青墨 1h（海报版式定稿） |
| 收益 | 最强传播物料：现场一键出图，可当 PPT 结尾图，答辩记忆点最高 |
| 风险 | Canvas 字体未加载导致字形回退（要 `document.fonts.ready`）；中文换行需手工测量；移动端部分内置浏览器 `<a download>` 无效（提供长按保存 + 新窗口打开图片）；不要引用外域图片 |
| 验收 | 阿柚生成海报显示 2 枚实心章 + 22 枚空环 + 「2 / 24」+ 称号「刚刚启程」；24/24 账号显示「环球集章家」（按 24 枚体系：21–24 枚）；下载图片清晰无跨域报错；无网络也能生成（纯本地） |

### D7（v2.6 追加上线）「世界攻略 · 行程拼盘」

> 不在 v2.0 原方案内，v2.6 新增的出行辅助模块；核心仍为记录 / 收集 / 相遇，攻略定位为「出发前的顺手工具」，不是种草社区。

| 项 | 内容 |
| --- | --- |
| 数据 | `data/guides.js`（`window.GUIDES`，24 key，每项 9 字段：`hook` / `days` / `season` / `transport` / `highlights[3]` / `tips[3]` / `photo` / `route` / `nearby`）；不写具体票价与精确开放时间 |
| 页面与控制器 | `guides.html` + `css/guides.css` + `js/guides.js`（`window.WFGuides`）；脚本顺序：`supabase.js → config.js → client.js → data/landmarks.js → data/guides.js → store.js → auth.js → net.js → inbox.js → site.js → guides.js` |
| 攻略卡与筛选 | 24 张攻略卡（封面走 `WFNet.safeMediaUrl`、GUIDE No.、建议天数、最佳季节、hook）；大洲 chips：全部 24 · 亚洲 9 · 欧洲 7 · 非洲 2 · 北美洲 2 · 南美洲 2 · 大洋洲 2（动态计数）；搜索地标名 / 英文名 / 国家；空态 |
| 详情弹层 | 怎么去 / 亮点玩法×3 / 实用贴士×3 / 拍照机位与时间 / 路线 / 顺路周边 + 「看地标详情」「去打卡」；`guides.html#<id>` 深链；Esc 关闭、焦点圈定 / 归还、`aria-modal`；字段统一 `esc()` |
| 行程拼盘 | 2 / 3 / 5 / 7 天装箱：按 `days` 确定性挑选，同大洲优先连排、不重复、尽量用满，可「换一组」（同一组输入可复现）；首屏提示「出行前请以官方最新公告为准」 |
| 入口 | 全站 rail「攻略」（8 个旧页 + 新页，共 9 页）；首页今日一景旁「看攻略 →」、图鉴入口、`app.js` 详情弹窗「看这份攻略」 |
| 验收 | 本地 E2E §12（24 地标、24 卡、chips 计数、搜索、详情弹层 / 深链 / Esc、行程拼盘、空态）全绿；全站 119/119；`node --check data/guides.js` 通过 |
### D5 「世界足迹周报」（P2 · 1.5h · 可选）

| 项 | 内容 |
| --- | --- |
| 做法 | `me.html` 顶部（个人资料与统计之间）一张可折叠卡片「你的本周足迹」：本周（周一 00:00 本地时区起）新增足迹数、新增印章数、收到赞数、收到评论数、新互关好友数、足迹最多的大洲；全部从已加载的 rows/comments/likes/follows 本地派生，无新接口；本周无新增则整卡隐藏（或显示上周回顾）。 |
| 成本 | 阿码 1h + 青墨 0.5h |
| 收益 | 展示「已有数据被二次利用」，让个人主页更像一个年度/周度报告；答辩可讲「数据派生」思路的复用 |
| 风险 | 时间边界与时区（以本地周一 00:00 为准并写纯函数单测）；周报数字若与统计条口径不一致易被问住（明确口径：收到赞/评论=该昵称足迹下他人产生的赞/评论中本周新增） |
| 验收 | 构造本周与上周数据验证只计本周；跨周边界正确；无数据隐藏；不增加网络请求 |

### D6 AI 相关（P2 · 不建议进入本期主线）

| 方案 | 说明 | 成本 | 风险 |
| --- | --- | --- | --- |
| AI 猜地标（多模态识图） | 上传照片，让外部模型猜是哪个地标，给趣味反馈 | 4h+（需 Edge Function 代理 + 外部 API + key + 额度） | **高**：key 绝不能放前端；函数部署/冷启动/网络超时；现场无网直接失败；内容审核与费用 |
| AI 一句话文案 | 为发布内容生成文艺短句 | 3h+ | 同上；且非核心价值 |

- **结论**：**本期不把 AI 做进答辩主线**。若想要一个零风险彩蛋，用「**每日旅人寄语**」替代：静态 30 句文案按日期哈希取一条，显示在关于页/护照页小卡片（0.5h，无外部依赖）。
- 答辩被问「为什么不用 AI」时的话术：「AI 是锦上添花，我们先保证账号、弱网、数据安全这些基本盘；架构上护照和历史数据都是纯函数派生，后面可以通过 Supabase Edge Function 安全接入，不需要动前端结构。」

### 推荐组合（按剩余时间挑）

| 组合 | 包含 | 总人时 | 适用 |
| --- | --- | --- | --- |
| 必选 | D1 | 1h | 任何情况都做（尤其言姐，可与其他开发并行） |
| 标准（推荐） | D1 + D2 + D3 | 4h | 距答辩 ≥ 24h |
| 豪华 | D1 + D2 + D3 + D4 | 7h | 距答辩 ≥ 36h 且 A/B/C 已验收通过 |
| 可选 | + D5 | +1.5h | 豪华后再加，不要为了它推迟冻结 |
| 不做 | D6 AI | — | 写进「未来规划」即可 |

---

## 7. 总排期与并行分工

### 7.1 时间假设（T0 = 12/19 深夜，答辩具体时间待定）

| 版本 | 剩余时间 | 策略 |
| --- | --- | --- |
| **标准版** | 距答辩 ≥ 36h | 六波全流程，墙钟约 18h，留出睡眠与至少 2 次彩排 |
| **紧凑版** | 12–24h | 按 §7.4 砍掉 Realtime、D4/D5、护照 P1、消息 P1；保留 A 全部 + B 核心 + C 核心 + D1（+D3 可选） |
| **极限版** | < 8h | 见 §7.4 表格「极限版」行：只保止血 + 关键提示 + 基础重试 + 护照核心 + 私信最小闭环 + 演示数据/回归/录屏 |

**全局原则**：① 先止血（删除越权、schema-v2）再做新功能；② 阿码同一时刻只做一条链路，避免半成品文件冲突；③ 每完成一个可验证小块立刻让找茬测；④ 答辩前 4 小时代码冻结。

### 7.2 四个角色 + 守门的任务包

| 角色 | 负责范围 | 任务包（按顺序） | 交付物 |
| --- | --- | --- | --- |
| **阿码（前端）** | JS / 数据 / SQL / 联调 | ① `schema-v2.sql`（含备份）+ `cleanup-test-data.sql`；② `js/client.js` 单例（store/auth 改用它）；③ `js/net.js`（timeout/retry/poll/banner/缓存）+ 首页并发与去重 `stats`；④ `auth.js` 全链路（确认面板、错误映射、忘记/重置、`WFAuth.ready`、退出 await）；⑤ `store.js` 写操作幂等、删除行数校验、`allMessages/sendMessage/markRead/unreadCount` 本地+云端；⑥ 校验与上传步骤进度；⑦ 四态 JS（错误卡/骨架注入）；⑧ `js/stamp.js` + `js/passport.js` + `passport.html` 逻辑；⑨ `js/inbox.js`；⑩ `js/messages.js` + `messages.html` 逻辑；⑪ D1–D3（D4 有余力）；⑫ README 更新 | client/net/auth/store 改造、stamp/passport/inbox/messages.js、两份 SQL、README |
| **青墨（视觉）** | CSS / 版式 / 动效 | ① 先在 Wave 1 出「护照纸面 + 印章」视觉稿（照 v1 §2.4）与「消息页双栏 + 气泡 + 未读红点」视觉稿（给阿码对齐类名，15 分钟同步）；② `css/passport.css`；③ `css/messages.css`；④ 底栏与 rail 改版（`shell.css`；v2.6 现状 rail 8 项含「攻略」）+ 红点样式；⑤ 骨架 / 错误卡 / 空状态 / 网络横幅 / 缓存条 / `.state-box` 样式组件；⑥ `:focus-visible` 全局规则与 `outline:none` 清理、`prefers-reduced-motion` 补全、弹窗移动端抽屉、输入框 16px；⑦ 图片压缩（WebP，可选）；⑧ D2 ticker / D4 海报版式 | `passport.css`、`messages.css`、shell/state 样式改造、视觉稿（可截屏放 docs） |
| **找茬（QA）** | 测试与验收 | ① Wave 0 先跑现有六页基线（本地 + 云端），记录缺陷清单；② 按 §8 总验收清单逐项勾；③ 重点专项：断网/弱网（DevTools block `*.supabase.co`、Fast 3G）、双账号私信、RLS 越权矩阵（§8.3）、移动端 360/390、键盘走查、reduced-motion、刷新/多标签会话；④ 执行 `cleanup-test-data.sql` 并核对演示数据；⑤ 出「回归报告」（通过/失败/豁免）签字 | 基线缺陷清单、总验收勾选表、RLS 越权测试记录、回归报告 |
| **言姐（答辩）** | 文案 / PPT / 演示 | ① 读 §1/§9，写 D1 概念包装文案（各页副标、关于页段落）；② PPT 骨架（定位 → 功能 → 基础可信 → 亮点护照/私信 → 创意 → 架构与安全 → 未来规划），占 40% 工作量；③ 准备演示账号与数据（见 §3.8）并记好账号密码；④ 按 §9 演练脚本、计时、写口播词；⑤ 录 2:30 备用视频；⑥ 至少 2 次全流程彩排（含 1 次掐表 + 1 次故意断网预演） | 答辩 PPT、口播稿、演示账号表、备用录屏、彩排记录 |
| **拾光（产品）** | 需求守门 | 维护本 PRD、答疑口径一致、砍单裁决、终验复核 | 本文件、变更记录（只在文末追加） |

### 7.3 波次排期（标准版，时间相对 T0）

| 波次 | 时段 | 阿码（前端） | 青墨（视觉） | 找茬（QA） | 言姐（答辩） |
| --- | --- | --- | --- | --- | --- |
| **Wave 0 · 止血** | T0 ~ +1.5h | 备份并执行 `schema-v2.sql`（先 A7 删除漏洞 + 三表收紧 + profiles/messages）；`client.js` 单例 | 读 v1 §2 + 本文 5.5，确认底栏 6 格 / 消息双栏线框，给阿码 class 命名 | 基线回归（六页×本地/云端），记缺陷 | 读文档，写 D1 文案，注册/确认演示账号 |
| **Wave 1 · 基础加固** | +1.5 ~ +5.5h | `net.js`、首页并发；auth 全链路（确认面板/错误映射/忘记重置/ready/退出）；store 幂等与删除校验；上传步骤进度与校验 | 骨架/错误卡/横幅/缓存条样式；focus-visible 与 reduced-motion；底栏/rail 改版与红点样式；护照与消息视觉稿细化 | 随提交滚动测试 A1–A4（每块完成即测） | 写 PPT 骨架；准备演示账号数据剧本 |
| **Wave 2 · 护照核心** | +5.5 ~ +10h | `stamp.js` + `passport.js`（依赖 `WFAuth.ready` 与 `list`）；`store` 消息 API + `inbox.js` | `passport.html` 结构 + `passport.css`（24 格 6×4、落章、响应式；v2.6 扩容） | 测 v1 §5 全部清单 + v2 §4.3 增量 | 完成 PPT 前半；口播初稿 |
| **Wave 3 · 消息页** | +10 ~ +14h | `messages.js`（列表/气泡/乐观发送/轮询合并/已读/移动切换）+ 入口打通（rail、菜单、关注页） | `messages.html` + `messages.css`（双栏/单栏/气泡/未读） | **双账号全流程**、RLS 越权矩阵、弱网断网、移动端 | 彩排第 1 遍（护照 + 私信）；调台词 |
| **Wave 4 · 创意与打磨** | +14 ~ +17h | D1/D2/D3（D4 若时间够）；性能收尾（A9 清单） | 创意项样式、海报版式（如做 D4）、整体视觉走查 | 回归全量 + 无障碍/键盘/reduced-motion 走查 | 录 2:30 备用视频；PPT 完稿 |
| **Wave 5 · 冻结与彩排** | +17 ~ +18h | **代码冻结**（只修 P0 缺陷）；`cleanup-test-data.sql` 执行核对、打 zip | 只做 CSS 缺陷修复 | 总验收清单签字、出回归报告 | 彩排第 2 遍掐表 + 断网应急演练；交付 PPT/录屏 |

**依赖顺序（关键路径）**

```
schema-v2.sql + 备份 ─┬─▶ client.js 单例 ─▶ auth（确认/重置/ready）─▶ inbox.js（未读红点）─▶ messages.js（聊天页）
                      ├─▶ net.js ─▶ store 幂等/缓存 ─▶ 首页并发/四态
                      └─▶ profiles/messages 表 ─▶ store 消息 API ─▶ messages.js
net.js + auth.ready ─▶ stamp.js + passport.js（可与 store 消息 API 并行）
passport.html/css（青墨）与 passport.js（阿码）按 v1 类名对齐并行；messages 同理
所有入口（rail / 菜单 / 关注页）在 messages.html 完成后 1h 内打通
```

### 7.4 时间不够先砍什么（砍单顺序，从最先砍到最后）

| 顺序 | 砍掉的东西 | 省时 | 影响 | 何时砍 |
| --- | --- | --- | --- | --- |
| 1 | D6 AI（本就不做） | — | 无（进未来规划） | 一开始就砍 |
| 2 | D5 周报、D4 海报 | 4.5h | 少传播彩蛋，称号可保留（0.5h） | 距答辩 < 24h |
| 3 | D2 此刻世界、D3 地图连线 | 3h | 首页少动态条、主页少连线，主线不受影响 | 距答辩 < 16h |
| 4 | Realtime 加速层 | 2.5h | 仍 3s 轮询可用，现场略慢 | 一开始就可决定不做 |
| 5 | 消息 P1（搜索、已读回执、加载更早、me/护照入口） | 2h | 列表与聊天核心仍完整 | 距答辩 < 20h |
| 6 | 护照 P1（详情弹层、集满弹层、me 摘要卡）、图鉴已收集 | 3.5h | 护照核心仍在，少一个入口摘要 | 距答辩 < 20h |
| 7 | 本地模式私信 | 1.5h | 断网演示改用录屏兜底；本地模式消息页显示「私信需云端登录」 | 距答辩 < 12h |
| 8 | A9 图片压 WebP 与部分骨架（降级为文字「加载中…」） | 1.5h | 首屏稍重、观感略降 | 只用文字 loading 降级，不删 A9 并发化 |
| 9 | A7 中三表收紧 / 匿名限制暂缓（**只保留删除漏洞修复**） | 1.5h | 记录为已知风险并在答辩如实说明 | 距答辩 < 8h |

**绝不砍（红线，砍了就失分或被安全问题击穿）**

1. A7 的 `footprints` / `comments` 删除越权修复（5 分钟 SQL 的事）。
2. A1 的注册路径体验（现为**注册即登录、不抛红色报错**）、登录中文错误、忘记密码入口说明面板（原确认邮件 / 重置邮件流程已实现但因退信风险停用，见文首变更记录第 1 条）。
3. A2 的超时 + 重试 + 缓存兜底（首页弱网不空白、不误显示空状态）。
4. A3 的写操作防重与失败提示（至少发布/评论/点赞/关注一键失败回滚）。
5. B 护照核心：24 格（6×4）+ 进度 + 未点亮 + 新章入册提示条 + 落章动画（`reduced-motion` 静态版）。
6. C 私信核心：互关好友 + 收发 + 未读红点 + 已读清零 + RLS 双方隔离。
7. A8 测试数据清理 + 演示账号数据就绪。
8. 现有六页 + 登录 + 本地/云端全流程回归通过。
9. 备用录屏 + PPT。

**极限版（< 8h）最小执行清单**：止血 SQL 0.5h → 注册/登录关键提示 + 忘记密码入口 1h → 首页并发 + 重试 + 错误态 0.75h → 护照核心 2.5h（阿码 1.25 + 青墨 1.25）→ 私信最小闭环（SQL + inbox + 简版消息页）2h（可两人并行压缩）→ 清理数据/演示账号/回归/PPT/录屏 1.25h。总计约 8h，**只保红线，不碰 D 模块和 Realtime**。

### 7.5 风险清单与预案

| 风险 | 触发表现 | 预案 |
| --- | --- | --- |
| supabase.co 间歇超时 | 请求偶发 `Failed to fetch` / 转圈 | A2 缓存 + 重试 + 横幅；演示前 10 分钟预热；手机热点备用；关键流程有录屏；演示时不要在现场反复刷新等网络 |
| 邮件退信 / 频控（2026-12-21 已处置） | 虚拟邮箱批量注册导致退信率过高、项目被警告或收不到邮件 | **现状：Confirm email 已关闭、忘记密码不调用发信接口**，注册即登录；演示账号已提前落库（密码已脱敏，向作者索取）；若日后恢复邮件功能，须先接自定义 SMTP 并提前确认演示账号 |
| 密码重置链接跳回失败（仅恢复邮件功能时适用） | 点了邮件链接回到登录页而无重置面板 | 现状已停用重置邮件；恢复时须先在 Dashboard 配好 Redirect URLs（http(s)，不要用 `file://`）并彩排实测一次 |
| 两个 `createClient` 导致会话错乱 | 页面间登录态闪退、token 竞争 | Wave 0 即合并为 `client.js` 单例；找茬做「多页面切换 + 刷新 + 多标签」回归 |
| RLS 收紧误伤旧流程 / 旧数据不可删 | 游客点赞失败、旧评论无删除按钮、旧 follows 没法取关 | 执行前备份；前端同步 `needAuth` 与 `setX`；旧数据只读属预期并写入交付说明；附回滚 SQL（附录 A 末尾） |
| 双账号演示现场翻车（窗口串号、被登出） | 两个浏览器 profile 串会话 | 用两个不同浏览器/一个普通窗口 + 一个无痕窗口；提前各自登录；准备第二组备用账号；录屏兜底 |
| 时间不够 | 任务堆积 | 严格按 §7.4 砍单；阿码不接新需求；拾光裁决 |
| 代码改崩 | 冻结前一次大改导致回归挂 | 每波结束打 zip 备份（`世界足迹-备份-WaveN.zip`）；答辩前 4h 冻结；缺陷只做最小修复 |

---

## 8. 总验收清单（可直接勾选）

> 验收人：找茬；复核：拾光。每项均需在云端模式与本地模式各验证一次（另有注明除外）。验收环境：Windows + Edge/Chrome 最新，DevTools 可控制网络。测试记录写进回归报告。

### 8.1 A 基础加固（P0）

**A1 账号全链路**
> **2026-12-21 现状**：Confirm email 已关闭、忘记密码不再发信。以下第 1–3 条与第 7–8 条（确认邮件面板 / 重发 / 重置邮件走通）为**原设计，已实现但停用**；当前验收改为：① 云端注册新邮箱（建议真实邮箱）→ **直接登录成功、不发确认邮件、不报红字**；② 点「忘记密码？」→ 只出现说明面板（换邮箱重新注册、演示账号密码向作者索取），**不调用 `resetPasswordForEmail`**；③ 密码错误 / 网络失败 / 弱密码 / 邮箱已注册仍给中文文案；④ 其余（确认密码字段、`createUser` 单例、`WFAuth.ready`、退出、多标签、防双提交）照常验收。
- [ ] 云端注册新邮箱 → 出现「确认邮件已发送」成功面板（非红色报错），显示邮箱、三步指引、重发按钮
- [ ] 「重新发送确认邮件」可触发，60s 冷却倒计时期间不可点；刷新页面冷却仍生效
- [ ] 未确认邮箱登录 → 中文提示 + 「重新发送确认邮件」入口
- [ ] 密码错误、网络失败、弱密码、邮箱已注册 → 对应中文文案与动作，不出现英文报错
- [ ] 注册含「确认密码」字段，不一致时行内报错且不发请求
- [ ] 登录弹窗有「忘记密码？」；提交邮箱后显示统一提示 + 60s 冷却
- [ ] 本地模式点「忘记密码？」出现说明文字，不报错
- [ ] 走通重置邮件链接 → 自动出现「设置新密码」面板 → 改密成功 → 新密码可登录、旧密码失效（需配置 Redirect URLs，彩排时实测一次）
- [ ] `createClient` 全站只出现一次（`js/client.js`）；刷新/切页/关标签重开保持登录
- [ ] `WFAuth.ready` resolve 时登录态已恢复（passport/messages/inbox 无竞态）
- [ ] 退出登录：1 秒内 UI 变未登录、红点消失、轮询停止；断网时仍能本地退出；退出后刷新仍未登录
- [ ] 多标签页：一个标签退出，另一标签刷新后为未登录
- [ ] 连续回车/快速点击登录、注册只发 1 次请求

**A2 网络韧性**
- [ ] 首页 `footprints` 请求只有 1 次；初始化请求并发发出
- [ ] DevTools 阻断 `*.supabase.co` 后刷新首页：10s 内出现缓存内容 + `.cache-bar` + 网络横幅（无缓存则错误卡 + 重试），不空白
- [ ] 恢复网络点「重试」或自动恢复：数据刷新成功，横幅/缓存条消失
- [ ] 阻断网络后登录：10s 内中文「网络开小差了」提示，按钮恢复
- [ ] 发布/评论/消息在阻塞网络下按类型超时（读 8s / 写 15s / 图 60s / 视频 180s）并给中文提示与重试；不自动重复写入
- [ ] 同一时间同类轮询/刷新不会并发堆叠（single-flight）
- [ ] 断网时不把「读不到会话」误判为退出登录

**A3 写操作失败处理**
- [ ] 发布：上传中不能误关弹窗（关闭/遮罩/Esc 被禁并提示）；失败后表单、预览、文案保留，按钮变「重新上传」；不产生重复足迹、不留下孤儿存储文件（Storage 核对）
- [ ] 删除足迹/评论：操作中禁用按钮；失败 toast 带「重试」；用他人账号或已删记录调用返回 0 行 → 提示「不属于你或已删除」并刷新
- [ ] 评论：发送失败保留输入 + 行内错误 + 按钮恢复「发送」；重试不产生重复评论
- [ ] 点赞 / 收藏 / 关注：快速双击只产生一条（DB 唯一约束核对）；请求中按钮禁用 + `aria-busy`；失败回滚图标与计数并给可点击重试
- [ ] 未登录点关注、点赞、收藏、评论、发布 → 统一弹登录框（`needAuth()`），不发起写入
- [ ] 关注页加载失败显示错误卡 + 重试，不显示「没有关注」空状态

**A4 校验与文件**
- [ ] 图片白名单：`.heic`、`.gif`、改后缀的 `.txt` 被拒并给明确中文提示；JPG/PNG/WebP 通过
- [ ] 魔数校验：把 txt 改名为 `.jpg` 上传被拒（「文件内容和格式对不上」）
- [ ] 图片 >20MB 被拒；压缩后显示「已压缩：xMB → yKB · 宽×高」；结果 >1.2MB 自动二次降质
- [ ] 视频 >40MB 被拒；>60s 被拒并提示；MP4/WebM ≤40MB ≤60s 通过
- [ ] 地标必选/存在于 `LANDMARKS`；自由地点名 trim 后 1–20；感受 ≤80 有计数；昵称 trim 后 ≤16
- [ ] 抵达日期不能选未来日期（UI `max` + JS 校验；改系统日期无效）
- [ ] 上传步骤条三段依次显示（压缩 → 上传 → 写入），`role="status"`/`aria-live` 可读，按钮文案同步
- [ ] 视频上传超时（180s）可中止并恢复表单

**A5 四态**
- [ ] 各页加载：延迟约 200ms 才出现骨架，不闪；数据到达后骨架移除
- [ ] `me.html` 断网查询 → 错误卡「足迹加载失败 · 重试」，不显示「还没有留下足迹」
- [ ] `follows.html` 未登录 → 登录引导（非空名单）；断网 → 错误卡；登录且为空 → 空状态
- [ ] `wall.html` 断网 → 错误卡；`landmarks.html` 断网仍显示 24 张图鉴卡片（留影数显示 `—`）
- [ ] `index.html` 断网有缓存 → 缓存内容 + 缓存条；无缓存 → 错误卡 + 重试；地图与地标数据仍正常
- [ ] `passport.html` / `messages.html` 按各自门页 / 骨架 / 错误 / 空状态呈现（见 8.2、8.3）
- [ ] 所有错误态重试按钮点击后有 loading 态且只发 1 个请求

**A6 移动端与无障碍**
- [ ] 桌面 ≥1024px：rail 8 项（首页 / 地图 / 足迹墙 / 图鉴 / 攻略 / 护照 / 消息 / 我的）+ 关于 + 头像完整显示；窗口高 ≤700px 时 rail 可滚动不截断
- [ ] 移动 ≤1023px：底栏＝首页 / 足迹墙 / 图鉴 / 攻略 / 护照 / 消息 + 右侧头像（`map`、`me`、`about` 隐藏）；360px 宽不换行、不溢出；当前页高亮（含移动端头像在 `me.html` 时高亮）
- [ ] 全站 Tab 键可达所有交互元素，`:focus-visible` 金色描边可见；无裸 `outline:none`
- [ ] 弹窗：打开聚焦、Tab 不逃逸、Esc 关闭（上传中除外）、关闭后焦点回到触发按钮；移动端 ≤640px 抽屉式且可滚动
- [ ] `aria-current="page"` 在 rail 当前项；点赞/收藏/关注有 `aria-pressed`；红点 `aria-label`；toast `role="status"`；错误 `role="alert"`
- [ ] 内容图 alt 动态且有意义；装饰图 `alt="" aria-hidden`；灯箱 alt 同 caption
- [ ] 新气泡/红点/纸面文字对比度 ≥4.5:1（DevTools 抽查）
- [ ] 开启 `prefers-reduced-motion`：跑马灯、「此刻世界」ticker、落章/光晕、骨架微光、地图 flyTo 全部静态/瞬时；视频不自动播放
- [ ] 键盘走查：登录 → 打开护照 → 上传照片发布 → 打开消息发一条 → Esc 关闭弹窗，全程无鼠标
- [ ] 移动端输入框字号 ≥16px（登录、打卡、评论、聊天）

**A7 RLS 收紧**
- [ ] `supabase/schema-v2.sql` 已执行且可重复执行不报错；`pg_policies` 核对符合附录 A
- [ ] 附录 B 越权测试矩阵 1–15 全部通过（找茬记录实际返回）
- [ ] 客户端同步改完：`setLike/setFavorite/setFollow`、`owner_id` 默认值、删除行数校验、`needAuth()` 拦截
- [ ] 旧数据（无 `owner_id`）仍可读可展示，删除/取消按钮不显示且不报错
- [ ] 回滚 SQL 保留在附录 A 末尾（注释）并在 README 指明

**A8 测试数据**
- [ ] `supabase/cleanup-test-data.sql` 已执行；足迹墙无 `云端联调测试`、`qa_` 数据
- [ ] 演示账号就绪且可直接登录（密码已脱敏，向作者索取）：`footprint.ayou@gmail.com` 阿柚（2 枚章、与 Kevin 互关、3 条私信含 1 条未读）、`footprint.kevin@gmail.com` Kevin（1 枚章、互关、给阿柚点赞/收藏/评论）、`footprint.zhouzhou@gmail.com` 周周（故宫 1 枚、单向关注阿柚）；QA 账号 `tester1/tester2`（小满/阿岩，密码已脱敏，向作者索取）不对外展示
- [ ] 阿柚 ↔ Kevin 互关、有至少 3 条消息（保留 1 条未读用于演示红点）
- [ ] 本地模式全新浏览器仍 seed 11 条 DEMO；阿柚本地 2/24 可复现
- [ ] `.qa/` 脚本的测试昵称改为 `qa_tester`、内容带 `[QA]`，并注明测试后清理
- [ ] README 写明清理脚本、种子步骤、schema 执行顺序

**A9 性能**
- [ ] 各页初始化请求并发（Waterfall 重叠）；首页/我的/关注/护照页请求数量符合 §3.9 设计
- [ ] 首页无缓存首次可用 ≤3s、有缓存 ≤1s（Fast 3G 粗测）；CLS 无明显跳动
- [ ] 非首屏图片均 `loading="lazy" decoding="async"`；hero 跑马灯不加载全部地标图
- [ ] 二次访问命中 `wf_cache_v1`，先渲染缓存再后台刷新
- [ ] （可选）24 张地标封面压至 WebP ≤120KB（v2.6 新增 12 张 1400×1050 同样适用）；Lighthouse 桌面/移动记录基线（P ≥70，A11y ≥90）

### 8.2 B 世界护照 · 地标集章（P0）

- [ ] v1 §5 验收清单全部通过（24 格、顺序、重字区分、进度、未点亮、下一枚、大洲 chips、文案分支、`?stamp=` 一次性落章 + `replaceState`、落章失败兜底、reduced-motion 静态、图鉴/自我不显示「去盖这枚章」、链接复制等）
- [ ] 未登录点「去盖这枚章」→ 发布提交 → 弹登录框；登录后昵称锁定、发布正常、提示条显示「新章入册」
- [ ] 匿名旅人兜底分支仍在（若历史数据存在匿名足迹则不集章）；本地模式登录后发布正常
- [ ] 断网 + 有缓存时打开刚得新章的 `passport.html?nick=…&stamp=…`：能借缓存展示已点亮的新章；恢复后重试与真实数据一致
- [ ] `passport.html` 直接访问时 `WFAuth.ready` 后落到 `?nick=<自己>`，无长时间闪门页
- [ ] 移动端底栏「护照」可见且高亮正确；360px 宽 24 格（6×4）不换行
- [ ] （P1）护照详情弹层、集满庆祝弹层、「我的护照」菜单入口、`me.html` 摘要卡按 v1 验收（若做）
- [ ] 非互关查看他人护照时没有「发消息」按钮；互关时有（若做 P1 入口）

### 8.3 C 好友 + 私信（P0）

**功能**
- [ ] 互关（A ↔ B）→ 双方关注页「互相关注」出现彼此且带「发消息」；单向关注不显示私信入口，`?with=<非好友>` 显示「你们还不是好友」空态
- [ ] 从回关页/rail/菜单三种入口进入消息页均正常
- [ ] 发送消息：`sending → sent`，左栏预览/时间/顺序同步；对端 3–5s 内收到；刷新不丢；空/空格不可发；500 字上限与计数；>400 显示计数
- [ ] Enter 发送、Shift+Enter 换行；中文输入法组词按 Enter 不误发；600ms 内连点只发 1 条
- [ ] 失败重试：断网发送 → 气泡 `failed` + toast；恢复点气泡重试 → 只出现 1 条（`client_id` 幂等）；超时不自动重复写入
- [ ] 未读：对端未打开会话时 rail「消息」与菜单出现红点数字（99+ 封顶）；打开会话后清零且 DB `read_at` 非空；刷新不回弹；退出登录红点消失；未登录不显示红点
- [ ] 轮询：当前会话约 3s 一次、列表/未读 15–30s 一次；页签隐藏无请求；回前台立刻请求；断网退避不刷错误；恢复后回到正常间隔
- [ ] 会话列表：「最近对话」与「好友」分区正确；搜索过滤可用；无 profile 好友显示「暂未开启私信」不可点
- [ ] 加载更早消息（≥30 条历史时）：前插且滚动位置保持；不足 30 条不显示按钮
- [ ] 取关（任一方取消关注）→ 会话进入只读，输入区禁用并显示只读提示；历史可看；互关恢复后可再发送
- [ ] 未登录打开 `messages.html` → 门页 + 登录；登录后跳回消息页；`?with=` 参数保留
- [ ] 本地模式：两个本地账号互发可用、无控制台报错；未接入 Supabase 时消息页正常降级
- [ ] 移动端 360×780 / 390×844：单栏切换、返回、`?with=` 深链、输入框不被底栏遮挡、字号 ≥16px、无横向滚动
- [ ] 无障碍：键盘完成收/发；消息区 `role="log" aria-live="polite"`；未读数字 + 加粗不只靠颜色；发送按钮有 `aria-label`
- [ ] 两个浏览器窗口 3 分钟内完整走通：互关 → 发消息 → 红点 → 已读清零 → 取关只读 → 重关恢复
- [ ] Realtime（v2.4 已上线）：新消息 <1s 到达（实测 354ms）；断掉 websocket 后轮询兜底生效、重连后恢复；退出/切会话无订阅泄漏
- [ ] v2.5 已读秒回与此刻在线：对方打开会话标已读后，发送方气泡「送达」秒变「已读」（约 1s，本地可用 `simulateUpdate` 复现）；首页 `#nowOnline` 显示「N 位旅人在线」（Presence `wf:online`，双窗口 2 人、关页 3 秒内回落；本地 / 断线保持 hidden）

**RLS 越权测试矩阵（Supabase SQL Editor / 浏览器控制台用账号 A、账号 B、C 的 JWT 实测）**

| # | 测试用例 | 操作 | 期望结果 |
| --- | --- | --- | --- |
| 1 | A 删 B 的足迹 | A 的会话 `from('footprints').delete().eq('id', B足迹id).select('id')` | 返回空（0 行），B 足迹仍在 |
| 2 | A 删无主旧足迹 | A 对 `owner_id is null` 的足迹 id 执行 delete | 0 行，数据仍在 |
| 3 | A 删 B 的评论 | A 删 B 的评论 id | 0 行，评论仍在 |
| 4 | A 伪造 owner_id 发足迹 | A insert `owner_id = B的uid` | 失败（RLS with check 违反，42501） |
| 5 | 匿名发足迹 / 发评论 | 用 anon key、无会话 insert | 失败 |
| 6 | 匿名上传图片 | 无会话 `storage.upload` 到 footprints 桶 | 失败 |
| 7 | 匿名写点赞/收藏/关注 | 无会话 insert likes/follows | 失败 |
| 8 | A 伪造 follower 关注 | A insert follows `follower = 'B的昵称'`（owner_id 默认 A） | 写入行的 `owner_id = A`；若策略为加强版（带 profiles.nickname 匹配校验）则被拒。见下方备注 |
| 9 | 给自己发消息 | A insert `sender_id = A, receiver_id = A` | 失败（`messages_no_self`） |
| 10 | 超长消息 | A insert 501 字 content | 失败（check 违反） |
| 11 | A 读与自己无关的会话 | A `select * from messages`（B↔C 之间有消息） | 看不到任何 B↔C 行 |
| 12 | A 冒充 B 发消息 | A insert `sender_id = B, receiver_id = C` | 失败（RLS with check 违反） |
| 13 | A 改自己的消息内容 | A `update messages set content='改' where id=自己消息` | 权限拒绝（列级权限只允许 read_at） |
| 14 | A 标 B↔C 的已读 | A `update messages set read_at=now() where id=B↔C消息` | 0 行 |
| 15 | 匿名读 messages / profiles | 无会话 select | 失败或 0 行 |

> 备注：#8 的说明——`follows` 的 follower 用昵称字段，RLS 只能基于 `owner_id = auth.uid()` 限制「只能写自己拥有的行」；若要在数据库层强制 follower 必须等于自己的 profiles.nickname，可在 insert 策略追加 `exists (select 1 from public.profiles p where p.id = auth.uid() and lower(p.nickname) = lower(follower))`（前提：客户端已 `ensureProfile`；作为可选加强，写入附录 A 注释）。
> #15 结果若为「返回 0 行」也视为通过（RLS select 对 anon 无策略返回空集）；写入类被拒不通过则失败。

### 8.4 D 创意加分项（按选取项勾）

- [ ] D1：9 页 title/页脚统一「世界足迹 World Footprints · 世界留言簿」；首页 eyebrow 更新；`about.html` 有「为什么叫世界留言簿」段落；README 顶部副标
- [ ] D2（如做）：首页「此刻世界」显示最近 8–10 条；30s 内新足迹出现；hover/focus 暂停；reduced-motion 静态两行；无数据整条隐藏；点击打开对应详情；使用缓存数据时不报错
- [ ] D3（如做）：`me.html?nick=阿柚` 足迹按时间连线；单点不画线；相邻同坐标去重；无坐标跳过；开关有效；六大洲徽标 `x/6` 与护照一致
- [ ] D4（已做）：海报 750×1334 正确显示 24 枚章（按收集状态、6×4）、进度 `x / 24`、称号（24 枚体系：0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家，12.6b 通过）、日期；`document.fonts.ready` 后绘制；下载/长按保存可用；无跨域报错；无网络也能生成
- [ ] v2.5 实时收官：已读秒回（`onUpdate`）与此刻在线（`subscribePresence`，`wf:online`）在本地 E2E §11 通过；本地/断网不报错、不伪造在线
- [ ] v2.6 地标扩容与攻略：24 地标（地图 24 点 / 图鉴 24 卡 / 护照 24 枚 / 海报 6×4）、`guides.html` 24 张攻略卡、大洲 chips 计数、搜索、详情弹层 / `#<id>` 深链 / Esc、行程拼盘 2/3/5/7 天、首屏「出行前请以官方最新公告为准」；本地 E2E §12 通过
- [ ] D5（如做）：周报只统计本地周一 00:00 后数据；无数据隐藏；不新增网络请求
- [ ] D6：未进入本期主线，README「未来规划」有一句说明

### 8.5 回归（现有六页与云端流程不能被破坏）

- [ ] `about.html`：静态内容（含 3 张图）完整显示；断网可看；登录态用户区正常
- [ ] `index.html`：地图加载、24 地标点位/筛选/搜索正常；hero 正常；「发布留影」→ 详情 → 灯箱 → 评论/点赞/收藏/关注/删除全通；`?lm=<id>#checkin` 深链打开对应地标打卡
- [ ] `wall.html`：推荐/关注/最新 tab 正常；筛选正常；卡片灯箱/详情正常；评论、删除评论、点赞、收藏、关注、删除自己足迹全通；视频播放/封面正常
- [ ] `landmarks.html`：24 张图鉴卡片、搜索、详情弹窗、`去这里打卡` 深链正常
- [ ] `guides.html`：24 张攻略卡、大洲筛选 / 搜索、详情弹层（Esc / 深链 / 焦点归还）、行程拼盘（换一组可复现）、空态正常；无 console error
- [ ] `me.html`：搜索他人/自己昵称、统计条、地图、时间线、删除自己足迹（若该页有）正常；未输入时 idle 引导正常
- [ ] `follows.html`：「关注 / 粉丝 / 互相关注」三 tab、深链 `?tab=`、关注/回关/取关正常
- [ ] 云端全流程：注册新邮箱（预确认）→ 登录 → 发布带图足迹 → 可见 → 互动 → 退出 → 重新登录，无 console error / pageerror / 未处理 Promise 拒绝
- [ ] 本地全流程：无 Supabase（或 `config.js` 留空）时 seed 11 条、登录注册、发布（含视频 IndexedDB）、点赞收藏关注评论、护照、本地消息均正常（本地消息若被砍按 §7.4 说明降级）
- [ ] 脚本加载顺序：9 个页面（含 `guides.html`）都按约定加载 `client.js` / `net.js` / `inbox.js`，无 404、无 `xxx is not defined`
- [ ] 数据完整性：执行清理与种子后，足迹墙只有演示数据；DB 无重复点赞/关注（唯一索引生效）

### 8.6 交付物与文档

- [ ] 代码已打包备份 zip（时间戳命名）且可解压直接打开首页
- [ ] `README.md` 含：执行顺序（`schema.sql` → `schema-v2.sql` → `schema-v2.1.sql` → `schema-v2.3-realtime.sql`）、Redirect URLs、Storage 桶 MIME、清理脚本、演示账号说明、本地模式说明，以及 v2.5 / v2.6 功能与验收数字
- [ ] `docs/世界护照-PRD.md`（v1）与 `docs/世界护照-PRD-v2.md`（本文）均在 docs 目录
- [ ] 答辩 PPT、口播稿、2:30 备用录屏、演示账号密码表（离线）就绪
- [x] 找茬回归报告已出：通过（P1/P2 已关闭，P3-3 保留设计、P3-7 为 PRD 既定设计），拾光签字；`docs/回归报告-v2.6-找茬.md`（结论：通过）、`docs/视觉走查-v2.6-青墨.md`（含 360 顶栏补修记录）已生成

| 签署 | 姓名 | 结论 | 日期 |
| --- | --- | --- | --- |
| 验收人 | 找茬 | ☐ 通过 ☐ 有条件通过（附豁免） | |
| 复核 | 拾光 | ☐ 通过 | |

---

## 9. 答辩演示脚本（2:30，含操作余量 ≤3:00）

### 9.1 演示前 10 分钟准备（言姐/找茬共同）

1. **双窗口**：窗口 L（普通 Edge）= 演示账号「阿柚」，已登录；窗口 R（无痕或另一浏览器）= 演示账号「Kevin」，已登录。两账号互关、已有 3 条聊天（留 1 条 Kevin 发给阿柚的未读消息）。
2. 窗口 L 预先打开并等待：`index.html`（首页，数据已加载）与 `passport.html?nick=阿柚`（2/24）各一个标签；窗口 R 预先打开 `messages.html`（不打开与阿柚的会话，保留未读红点）。
3. 演示数据：阿柚已有长城 + 埃菲尔铁塔（2 枚章，亚洲已点亮），**故宫（No.02）尚未打卡**；准备一张手机里预压缩好的故宫照片在桌面 `demo/故宫.jpg`（或使用已经放好的示例图）供上传；Kevin 已有富士山。
4. 手机热点已开、备用手机可扫码演示；不现场等邮件；如需现场注册用**真实邮箱**（Confirm email 已关闭，注册即登录）；「忘记密码？」只展示说明面板（不再发信）；演示账号为阿柚 / Kevin / 周周（密码已脱敏，向作者索取）。
5. 备用录屏 2:30 已在本机播放器就绪；PPT 中放有：① 三层闭环图 ② 数据模型与 RLS 一页 ③ 海报图（如做）。
6. 网络预热：开场前 5 分钟依次点开首页/护照/消息，让缓存与连接预热；**关掉无关标签页**。

### 9.2 时间轴与口播稿（约 2 分 30 秒）

| 时间 | 画面/操作 | 口播（言姐） |
| --- | --- | --- |
| **0:00–0:15 · 开场定位** | 窗口 L 停在 `index.html` 首页（hero + 此刻世界，如做） | 「这是我们做的《世界足迹 2.0》——一本会生长的世界留言簿：把足迹钉上地图，把地标盖成护照，把同路的人聊成朋友。记录、收集、相遇，一次讲完。」 |
| **0:15–0:45 · 基础可信（30s）** | ① 点顶栏「登录」弹窗 → 指一下「忘记密码？」→ 弹出说明面板（换邮箱重新注册 / 演示账号密码向作者索取，**不发邮件**）→ 关闭；② 若时间允许：断网口述或翻 PPT 截图「弱网下先显示缓存 + 重试，不会显示成没有数据」；③ 一句带过安全：「写操作全部登录，数据库行级安全，改不了也删不掉别人的东西」 | 「在讲亮点前，先讲基本盘：注册即登录、不发确认信，忘了密码有明确的重新注册说明；网络不稳时读请求自动超时重试、用缓存兜底，写失败会保留内容让你重试；点赞关注防重复，上传有步骤进度；数据库层收紧了 RLS，删别人的、伪造身份的写操作全部会被拒。」 |
| **0:45–1:30 · 世界护照高光（45s）** | ① 窗口 L 切到 `passport.html?nick=阿柚`：「目前 2/24，亚洲已点亮」；② 回首页 → 地图/图鉴选 **故宫** → 打卡弹窗并入照片 → 填一句感受 → 点「发布留影」→ 进度步骤走完 →「发布完成 · 新章入册」提示条；③ 点击提示条 → `passport.html?nick=阿柚&stamp=forbidden-city` → **落章动画**「宫」→ 3/24、下一枚、状态更新 | 「亮点一：世界护照。每打卡一个地标就集到一枚汉字印章，24 枚章对应 6 大洲、24 个地标，和图鉴一一对应。阿柚已经集了 2 枚，进度 2/24。现在她去盖第 3 枚——故宫。」（操作）「发布完成，它识别到这是一枚新章，直接带我去护照落章。」（落章）「3/24，下一枚是兵马俑。护照零新表，是从足迹实时派生的，所以不会出现数据不一致。」 |
| **1:30–2:05 · 好友 + 私信（35s）** | ① 切到窗口 R（Kevin）`messages.html`：指 rail「消息」红点「1」→ 点开与阿柚的会话 → 已读清零；② 输入并发送「故宫拍得真好看！」；③ 切回窗口 L → 点 rail「消息」红点 → 点开会话，几条气泡已到（约 3 秒内，v2.4 实测 354ms）；输入回复「下次一起去！」发送；④ 窗口 R 侧可见新消息到达（若时间足），阿柚读完会话后 Kevin 气泡由「送达」变「已读」（v2.5 已读秒回） | 「亮点二：同路的人能聊起来。我们复用关注关系——互相关注就是好友，不用再搞一套好友申请。Kevin 看到消息红点，点开已读清零，发一句。」（切窗口）「阿柚这边秒到并亮红点，她读完 Kevin 的气泡就变成『已读』。数据库层只允许收发双方读写，别人查不到、也冒充不了。」 |
| **2:05–2:25 · 创意彩蛋（20s）** | ① 窗口 L 回到首页指一下「此刻世界」滚动条与「N 位旅人在线」（如做）；② 切 `guides.html` 看 24 份攻略与 3 天行程拼盘（如做）；③ 切 `me.html?nick=阿柚` 看地图连线与大洲徽标；④ 翻到 PPT 上的 24 枚章集章海报/称号截图 | 「加分项：首页的『此刻世界』实时滚动大家的足迹，旁边显示此刻有多少旅人在线；24 份世界攻略选 3 天还能拼出一条不重复的行程；个人主页把足迹按时间连成路线、点亮大洲；还能一键生成 24 枚章的护照海报。全部零新表。」 |
| **2:25–2:35 · 收尾回扣** | 停在护照页或 PPT 尾页 | 「记录、收集、相遇，这就是我们的世界留言簿。基础按上线标准打磨，亮点一眼能看懂——谢谢。」（若有超时风险，此段压缩为一句「记录、收集、相遇，这就是世界留言簿，谢谢」） |

### 9.3 备用方案

- **被压缩到 60–90 秒**：开场 10s → 直接切 `passport.html?nick=阿柚`（口述 2/24）→ 发布故宫 → 落章（35s）→ 窗口 R 发一条消息、窗口 L 收到（25s）→ 收尾 10s。不展示忘记密码/断网/创意项，用 PPT 一页带过「基础与安全」。
- **现场网络断了/落章没出来**：
  - 不原地刷新硬等：口播「这里断了也没关系，我们的页面会显示缓存并提供重试」→ 点「重试」一次；仍失败则切本地模式或直接播备用录屏对应片段（说「我放一下刚才的实时录屏」）。
  - 若窗口 R 收不到消息：口述「如果网络抖，页面会在 3 秒轮询和失败退避之间自动切换」→ 切备用录屏私信片段。
- **演示节拍提醒**：每一步操作后留 1–2 秒给评委看结果；落章动画期间不要说话太快遮掉音效/口号；讲「基础」时不要陷入细节，控制在 30 秒内，把时间留给护照和私信。

---

## 10. 文件命名与改动总表（v2）

### 10.1 新增文件

| 文件 | 作用 | 负责 | 优先级 |
| --- | --- | --- | --- |
| `supabase/schema-v2.sql` | profiles / messages / 权限 / RLS 加固（幂等，见附录 A） | 阿码 | P0 |
| `supabase/schema-v2.3-realtime.sql` | v2.3：把 `public.footprints` 加入 `supabase_realtime` publication（幂等，已在云端执行） | 阿码 | P1 |
| `supabase/cleanup-test-data.sql` | 清理 QA/测试数据（先预览后删） | 找茬 | P0 |
| `js/client.js` | 唯一 Supabase client（`window.WFSB`） | 阿码 | P0 |
| `js/net.js` | `WFNet`：超时、重试、退避、单飞、轮询、错误映射、横幅、缓存时序 | 阿码 | P0 |
| `js/stamp.js` | `WFStamp`（v1 已定：`collect/isCollectible/noOf/passportNo/fmtDate/sealHTML/esc` + v2 增加 `titleOf` 称号） | 阿码 | P0 |
| `js/passport.js` | 护照页逻辑 + 落章动画 | 阿码 | P0 |
| `passport.html` / `css/passport.css` | 护照页结构与视觉（v1 已定命名） | 阿码 / 青墨 | P0 |
| `js/inbox.js` | `ensureProfile`、好友解析、未读计数与红点、`online` 刷新 | 阿码 | P0 |
| `js/messages.js` | 消息页全部逻辑 | 阿码 | P0 |
| `messages.html` / `css/messages.css` | 消息页结构与视觉 | 阿码 / 青墨 | P0 |
| `js/ticker.js` | D2「此刻世界」滚动条（v2.3：Supabase Realtime + 30s 轮询兜底、「新」高亮、`#tickerLive` 播报） | 阿码 | P1 |
| `js/daily.js` | v2.3：「今日一景 · 世界日历」（每日一景确定性、去这里打卡、本周最热 TOP3） | 阿码 | P1 |
| `js/match.js` | v2.3：「同路人 · 足迹重合度」纯函数（Jaccard 相似度，护照页 / 关注页复用） | 阿码 | P1 |
| `js/poster.js`（可选） | D4 集章海报 Canvas（v2.6 起 24 枚章 6×4 排布） | 阿码 | P1/P2 |
| `guides.html` / `css/guides.css` / `js/guides.js` | v2.6：世界攻略页（24 张攻略卡、大洲 chips、搜索、详情弹层、`#<id>` 深链、行程拼盘 2/3/5/7 天；`window.WFGuides`） | 阿码 / 青墨 | P1 |
| `data/guides.js` | v2.6：24 地标攻略数据（`window.GUIDES`；hook / days / season / transport / highlights×3 / tips×3 / photo / route / nearby） | 拾光 / 阿码 | P1 |
| `docs/世界护照-PRD-v2.md` | 本文件 | 拾光 | — |

### 10.2 修改文件

| 文件 | 改动 |
| --- | --- |
| 全部 9 个 HTML（index/wall/landmarks/guides/me/follows/about/passport/messages） | rail 加「攻略」「护照」「消息」（含未读红点容器）；移动端结构；脚本顺序统一（见 10.4）；`<title>`/页脚加「世界留言簿」副标；`me.html`/`follows.html`/`passport.html` 的「发消息」入口（P1）；`about.html` 加概念段落；`index.html` 增 `#nowOnline`（v2.5）与今日一景旁攻略入口、`app.js` 详情弹窗攻略入口（v2.6） |
| `js/auth.js` | 改用 `WFSB`；错误映射、`WFAuth.ready`、退出 await、`afterSignIn` 支持消息页、`syncUI` 菜单加「我的消息」与红点；注册确认面板 / 重置流程已实现但因退信风险停用（**2026-12-21：Confirm email 已关闭 → 注册即登录；忘记密码为纯说明面板、不调用发信接口**） |
| `js/store.js` | 改用 `WFSB`；`wf_cache_v1` 读写与 `lastReadStale`；`statsFromRows`；带超时的请求包装；写操作改幂等 `setLike/setFavorite/setFollow`、删除校验、`client_id`；消息 API（`allMessages/sendMessage/markConversationRead/unreadCount`，云端 + 本地 `wf_messages_v1`）；v2.4/v2.5 增 `subscribeMessages`（含 `onUpdate`）与 `subscribePresence`（`wf:online`，本地/断线 `DISABLED`） |
| `js/app.js` | `refresh()` 并发化 + 去重；发布流程 client_id、幂等 upsert、孤儿清理、步骤进度、提交锁；日期/类型/时长校验；详情/精选接入缓存与错误态；「发消息」等新交互（如 P1）；v2.6 详情「看这份攻略」入口、集满文案动态化 |
| `js/wall.js` | 新写 API、按钮 in-flight、失败回滚与重试、删除行数判断、评论失败文案、错误态/骨架、登录拦截统一 |
| `js/follows.js` | 加载失败错误态、`needAuth()`、`setFollow`、互关好友「发消息」/「暂未开启私信」、新文案 |
| `js/me.js` | 区分错误与空状态、并发加载（去掉多余 favorites）、加载骨架；D3 连线与徽标、D5 周报（如做） |
| `js/atlas.js` | 并发加载、统计 `—` 占位；留影读取失败提示；P2 已收集标识；v2.6 攻略入口 |
| `js/net.js` | 超时 / 重试 / 轮询 / 缓存 / 横幅；v2.3 `subscribeTable`；v2.4 `subscribeMessages`；v2.5 `subscribeTable` / `subscribeMessages` 增 `onUpdate`、新增 `subscribePresence`（`wf:online`） |
| `js/messages.js` | 消息页控制器（列表/气泡/乐观发送/轮询/已读/重试/移动单栏）；v2.4 订阅 INSERT 秒达；v2.5 订阅 UPDATE 实现已读秒回（只改 `.msg-state`，导出 `simulateUpdate`） |
| `js/ticker.js` | 此刻世界滚动条（v2.3 Realtime + 30s 轮询兜底）；v2.5 兼管首页 `#nowOnline` / `#nowOnlineNum`「N 位旅人在线」（Presence，本地/断线 hidden） |
| `js/stamp.js` / `js/passport.js` | v2.6：24 格（6×4）/ 24 枚章、`PAGE 01 · 24 STAMPS` / `COMPLETE 24/24`、称号档位按 24 枚体系（0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家） |
| `js/poster.js` | v2.6：24 枚章 6×4 排布（Canvas 750×1334）；大洲行 `fitText` + 底部两行上移 |
| `js/site.js` | 可能加入通用 UI 小工具（toast 带重试按钮、弹窗焦点管理辅助）；网络横幅也可放 `net.js` |
| `css/shell.css` | rail 8 项（新增「攻略」）适配（矮屏滚动）；移动底栏隐藏 `map` / `me` / `about`；红点 `.rail-badge` 样式；`rail-me` active；v2.6 收尾 360 顶栏微调（`@media (max-width:380px)` 收紧 gap/内边距，user-btn 不溢出） |
| `css/style.css` | 全局 `:focus-visible`、骨架 `.sk`、`.state-box`、`.net-banner`、`.cache-bar`、清理裸 `outline:none`、reduced-motion 补全 |
| `css/auth.css` `css/wall.css` `css/atlas.css` `css/me.css` `css/follows.css` `css/about.css` | 输入框 16px 移动端、弹窗抽屉、对比度、reduced-motion、焦点样式 |
| `README.md` | 执行顺序、Redirect URLs、Storage MIME、清理/种子、演示账号、v2 功能说明；v2.5/v2.6 功能表、版本日志、目录树、图片 29 张、验收 23/23、119/119、120 文件 / 8.14MB |
| `.qa/*` | 测试账号命名、双账号私信用例、越权/弱网脚本更新 |

### 10.3 不动文件

- `data/landmarks.js`（v2 阶段未动；**v2.6 已扩容至 24 地标**：追加 12 条与 12 张封面，后续新增地标只需扩此数组；见 v2.6 变更记录）。
- `supabase/schema.sql`（历史基线，保留；v2 只追加文件）。
- `assets/vendor/*`（leaflet / supabase-js 保持本地版本）。
- `docs/世界护照-PRD.md`（v1 保持不动；v2.6 扩到 24 地标后，v1 的 12 枚规则由 v2 变更记录覆盖）。
- `js/config.js`（除非项目 URL/key 变更；不引入新配置项）。

### 10.4 页面脚本加载顺序（全站统一）

- 通用规则：在现有顺序上，**`config.js` 之后插入 `client.js`**；**`auth.js` 之后插入 `net.js`，再插 `inbox.js`**；其余保持现状。
- `index.html`：leaflet.css → style/shell → …；脚本：`supabase.js → config.js → client.js → data/landmarks.js → store.js → map.js → auth.js → net.js → inbox.js → site.js → app.js`（若 `ticker.js` 做 D2，放 `app.js` 后或前均可，需在 `site.js` 后）。**v2.3 现状**：`index.html` 已加载 `js/daily.js`（今日一景）与 `js/ticker.js`（此刻世界）；`passport.html`、`follows.html` 已加载 `js/match.js`（同路人重合度）。**v2.5 现状**：`store.js` / `net.js` 已导出 `subscribePresence`；**v2.6 现状**：`guides.html` 脚本顺序为 `supabase.js → config.js → client.js → data/landmarks.js → data/guides.js → store.js → auth.js → net.js → inbox.js → site.js → guides.js`。
- `wall.html`：`supabase.js → config.js → client.js → data/landmarks.js → store.js → auth.js → net.js → inbox.js → site.js → wall.js`
- `landmarks.html`：`supabase.js → config.js → client.js → data/landmarks.js → store.js → auth.js → net.js → inbox.js → site.js → atlas.js`
- `me.html`：`leaflet.js → supabase.js → config.js → client.js → data/landmarks.js → store.js → auth.js → net.js → inbox.js → site.js → me.js`
- `follows.html`：`supabase.js → config.js → client.js → data/landmarks.js → store.js → auth.js → net.js → inbox.js → site.js → follows.js`
- `about.html`：`supabase.js → config.js → client.js → auth.js → net.js → inbox.js → site.js`（about 无 rail 时可不加载 inbox；有 rail 则加载以显示红点）
- `passport.html`：`supabase.js → config.js → client.js → data/landmarks.js → store.js → auth.js → net.js → inbox.js → site.js → stamp.js → passport.js`（不需要 Leaflet）
- `messages.html`：`supabase.js → config.js → client.js → data/landmarks.js → store.js → auth.js → net.js → inbox.js → site.js → messages.js`
- `guides.html`（v2.6）：`supabase.js → config.js → client.js → data/landmarks.js → data/guides.js → store.js → auth.js → net.js → inbox.js → site.js → guides.js`

### 10.5 总量估算（人时）

| 模块 | 阿码 | 青墨 | 找茬 | 言姐 | 小计 |
| --- | --- | --- | --- | --- | --- |
| A 基础加固（含 QA） | 12.5h | 1.5h | 2h | — | 16h |
| B 世界护照（P0 核心，P1 另计 3.5h：阿码 1 + 青墨 2.5） | 4h | 5h | 1h | — | 10h |
| C 好友私信（P0；P1 另计约 3.5h） | 7.5h | 2.5h | 1.5h | — | 11.5h |
| D 创意（D1–D3；D4 +3h，D5 +1.5h） | 3.5h | 1.5h | 0.5h | 0.5h | 6h |
| 答辩材料/演示数据/彩排/录屏 | — | — | 1h | 4h | 5h |
| **合计（P0）** | **≈27.5h** | **≈10.5h** | **≈6h** | **≈4.5h** | **≈48.5h 人时** |

> 并行墙钟：标准版约 18h；四人可同时推进，关键路径在阿码（先底座→auth→store→护照→消息），因此青墨的视觉稿要早出、找茬随做随测、言姐的文案/PPT 完全并行。
> **v2.3–v2.6 追加说明**：v2.3 今日一景 / 同路人、v2.4 私信 Realtime、v2.5 已读秒回 / 此刻在线、v2.6 24 地标 / 攻略 / 拼盘均为上线后增量，未计入上表最初人时估算；实际验收为语法 23/23、本地 E2E 119/119、打包 120 文件 / 8.14MB。

---

## 附录 A：`supabase/schema-v2.sql`（全文，可直接粘贴执行）

> 执行前提：已执行 `supabase/schema.sql`。执行前先备份（第 0 段取消注释执行一次即可）。全文幂等。

```sql
-- ============================================================================
-- 世界足迹 World Footprints · schema-v2.sql
-- 用途：v2 新增 profiles（uid<->昵称）/ messages（好友私信） + 现有表 RLS 加固（方案 A）
-- 执行顺序：先跑 supabase/schema.sql，再在 SQL Editor 整段运行本文件
-- 日期：2026-12-19
-- ============================================================================

-- ---------- 0. 备份（建议先手动执行一次） ----------
-- create schema if not exists backup_v2;
-- create table backup_v2.footprints as select * from public.footprints;
-- create table backup_v2.comments   as select * from public.comments;
-- create table backup_v2.likes      as select * from public.likes;
-- create table backup_v2.favorites  as select * from public.favorites;
-- create table backup_v2.follows    as select * from public.follows;

-- ============================================================================
-- 1. 通用：updated_at 触发器函数
-- ============================================================================
create or replace function public.wf_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============================================================================
-- 2. profiles（uid <-> 昵称）
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_nickname_lower_idx on public.profiles (lower(nickname));
drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.wf_touch_updated_at();

alter table public.profiles enable row level security;

drop policy if exists profiles_select_auth on public.profiles;
create policy profiles_select_auth on public.profiles for select to authenticated using (true);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

-- ============================================================================
-- 3. messages（私信，仅收发双方可读写）
-- ============================================================================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id text check (client_id is null or char_length(client_id) <= 64),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  sender_nickname text not null default '' check (char_length(sender_nickname) <= 16),
  receiver_nickname text not null default '' check (char_length(receiver_nickname) <= 16),
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint messages_no_self check (sender_id <> receiver_id)
);

create index if not exists messages_sender_idx   on public.messages (sender_id, receiver_id, created_at desc);
create index if not exists messages_receiver_idx on public.messages (receiver_id, sender_id, created_at desc);
create index if not exists messages_unread_idx   on public.messages (receiver_id, created_at desc) where read_at is null;
create unique index if not exists messages_client_unique on public.messages (sender_id, client_id);

alter table public.messages enable row level security;

drop policy if exists messages_select_participants on public.messages;
create policy messages_select_participants on public.messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists messages_insert_as_sender on public.messages;
create policy messages_insert_as_sender on public.messages for insert to authenticated
  with check (
    auth.uid() = sender_id
    and sender_id <> receiver_id
    and char_length(content) between 1 and 500
    and char_length(sender_nickname) <= 16
    and char_length(receiver_nickname) <= 16
  );

drop policy if exists messages_mark_read_by_receiver on public.messages;
create policy messages_mark_read_by_receiver on public.messages for update to authenticated
  using (auth.uid() = receiver_id and read_at is null)
  with check (auth.uid() = receiver_id and read_at is not null);

-- 无 update/delete for anon；authenticated 只能 update(read_at)，不能改 content / 参与者
revoke all on public.messages from anon;
revoke insert, update, delete on public.messages from authenticated;
grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

-- ============================================================================
-- 4. 现有表加固（方案 A：写操作全部要求登录；修掉删除越权）
-- ============================================================================

-- 4.1 footprints：加幂等键 client_id；插入仅本人；删除只能删自己的（去掉 owner_id is null 漏洞）
alter table public.footprints add column if not exists client_id text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'footprints_client_id_len') then
    alter table public.footprints add constraint footprints_client_id_len
      check (client_id is null or char_length(client_id) <= 64);
  end if;
end $$;
create unique index if not exists footprints_owner_client_idx on public.footprints (owner_id, client_id);

drop policy if exists "footprints_insert_all" on public.footprints;
drop policy if exists footprints_insert_own    on public.footprints;
create policy footprints_insert_own on public.footprints for insert to authenticated
  with check (
    owner_id = auth.uid()::text
    and char_length(coalesce(nickname, '')) <= 16
    and char_length(coalesce(message, '')) <= 80
    and char_length(landmark_id) <= 32
    and (place_name is null or char_length(place_name) <= 20)
  );

drop policy if exists "footprints_delete_own" on public.footprints;
create policy footprints_delete_own on public.footprints for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid()::text);

-- 4.2 comments：加 owner_id / client_id；插入仅本人；删除只能删自己的（原 using(true) 是越权漏洞）
alter table public.comments add column if not exists owner_id uuid default auth.uid();
alter table public.comments add column if not exists client_id text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'comments_client_id_len') then
    alter table public.comments add constraint comments_client_id_len
      check (client_id is null or char_length(client_id) <= 64);
  end if;
end $$;
create index if not exists comments_owner_idx on public.comments (owner_id);
create unique index if not exists comments_owner_client_idx on public.comments (owner_id, client_id);

drop policy if exists "comments_insert_all" on public.comments;
drop policy if exists comments_insert_own    on public.comments;
create policy comments_insert_own on public.comments for insert to authenticated
  with check (
    owner_id = auth.uid()
    and char_length(content) between 1 and 120
    and char_length(coalesce(nickname, '')) <= 16
    and char_length(footprint_id) <= 64
  );

drop policy if exists "comments_delete_own" on public.comments;
create policy comments_delete_own on public.comments for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

-- 4.3 likes / favorites / follows：加 owner_id；公开读；仅本人可插、可删；不设 update 策略
alter table public.likes     add column if not exists owner_id uuid default auth.uid();
alter table public.favorites add column if not exists owner_id uuid default auth.uid();
alter table public.follows   add column if not exists owner_id uuid default auth.uid();
create index if not exists likes_owner_idx     on public.likes (owner_id);
create index if not exists favorites_owner_idx on public.favorites (owner_id);
create index if not exists follows_owner_idx   on public.follows (owner_id);

-- likes
drop policy if exists "likes_all" on public.likes;
drop policy if exists likes_select_all  on public.likes;
drop policy if exists likes_insert_own  on public.likes;
drop policy if exists likes_delete_own  on public.likes;
create policy likes_select_all on public.likes for select using (true);
create policy likes_insert_own on public.likes for insert to authenticated
  with check (owner_id = auth.uid() and char_length(nickname) between 1 and 16 and char_length(footprint_id) <= 64);
create policy likes_delete_own on public.likes for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

-- favorites
drop policy if exists "favorites_all" on public.favorites;
drop policy if exists favorites_select_all on public.favorites;
drop policy if exists favorites_insert_own on public.favorites;
drop policy if exists favorites_delete_own on public.favorites;
create policy favorites_select_all on public.favorites for select using (true);
create policy favorites_insert_own on public.favorites for insert to authenticated
  with check (owner_id = auth.uid() and char_length(nickname) between 1 and 16 and char_length(footprint_id) <= 64);
create policy favorites_delete_own on public.favorites for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

-- follows（可选加强：再加 and exists (select 1 from public.profiles p where p.id = auth.uid() and lower(p.nickname) = lower(follower))）
drop policy if exists "follows_all" on public.follows;
drop policy if exists follows_select_all on public.follows;
drop policy if exists follows_insert_own on public.follows;
drop policy if exists follows_delete_own on public.follows;
create policy follows_select_all on public.follows for select using (true);
create policy follows_insert_own on public.follows for insert to authenticated
  with check (
    owner_id = auth.uid()
    and follower <> followee
    and char_length(follower) between 1 and 16
    and char_length(followee) between 1 and 16
  );
create policy follows_delete_own on public.follows for delete to authenticated
  using (owner_id is not null and owner_id = auth.uid());

revoke insert, update, delete on public.likes     from anon;
revoke insert, update, delete on public.favorites from anon;
revoke insert, update, delete on public.follows   from anon;
revoke insert, update, delete on public.footprints from anon;
revoke insert, update, delete on public.comments   from anon;

-- 4.4 Storage：上传要求登录；限制 MIME（若 allowed_mime_types 列不存在，改在 Dashboard → Storage → footprints 桶设置）
drop policy if exists "photos_insert_all" on storage.objects;
drop policy if exists photos_insert_auth  on storage.objects;
create policy photos_insert_auth on storage.objects for insert to authenticated
  with check (bucket_id = 'footprints');

update storage.buckets
   set allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/webm']
 where id = 'footprints';

-- 4.5 可选：旧数据回填 owner_id（演示账号都登录过一次、profiles 有记录后，取消注释执行）
-- update public.comments  c set owner_id = p.id from public.profiles p
--   where c.owner_id is null and lower(p.nickname) = lower(c.nickname);
-- update public.likes     l set owner_id = p.id from public.profiles p
--   where l.owner_id is null and lower(p.nickname) = lower(l.nickname);
-- update public.favorites f set owner_id = p.id from public.profiles p
--   where f.owner_id is null and lower(p.nickname) = lower(f.nickname);
-- update public.follows   f set owner_id = p.id from public.profiles p
--   where f.owner_id is null and lower(p.nickname) = lower(f.follower);

-- ============================================================================
-- 5. 可选（P1）：开启 Realtime（配合轮询，作加速层；不开启也不影响 P0）
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- ============================================================================
-- 6. 回滚参考（仅在收紧后出现阻断性 bug 时使用；注意：务必保留 footprints/comments 的删除越权修复！）
-- ============================================================================
-- drop policy if exists footprints_insert_own on public.footprints;
-- create policy "footprints_insert_all" on public.footprints for insert with check (...原 schema.sql 的 with check...);
-- drop policy if exists comments_insert_own on public.comments;
-- create policy "comments_insert_all" on public.comments for insert with check (...原 schema.sql 的 with check...);
-- drop policy if exists comments_delete_own on public.comments;
-- drop policy if exists likes_select_all, likes_insert_own, likes_delete_own on public.likes;
-- create policy "likes_all" on public.likes for all using (true) with check (true);
-- （favorites / follows 同理）
-- drop policy if exists photos_insert_auth on storage.objects;
-- create policy "photos_insert_all" on storage.objects for insert with check (bucket_id = 'footprints');
-- 回滚后可保留：footprints_delete_own（必须保留）、profiles/messages 及策略。
```

## 附录 B：执行后的检查 SQL 与验收记录表

```sql
-- B1. 策略总览（应看到 footprints_insert_own / footprints_delete_own / comments_insert_own / comments_delete_own /
--     likes_/favorites_/follows_ 各 3 条 / profiles_* 3 条 / messages_* 3 条）
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('footprints','comments','likes','favorites','follows','profiles','messages')
order by tablename, policyname;

-- B2. 索引核对
select tablename, indexname from pg_indexes
where schemaname = 'public' and tablename in ('messages','profiles','footprints','comments','likes','favorites','follows')
order by tablename, indexname;

-- B3. 清理后核对（应无输出）
select id, nickname, message from public.footprints
where nickname ilike 'qa\_%' or nickname = 'footprint.tester1' or message like '云端联调测试%';
```

| 验收项 | 测试人 | 数据库/环境 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| B1 策略总览与附录 A 一致 | 找茬 | 云端 | ☐ | |
| B2 索引齐全 | 找茬 | 云端 | ☐ | |
| 越权矩阵 1–15 全部通过 | 找茬 | 云端（A/B/C 三账号） | ☐ | |
| cleanup-test-data.sql 预览/清理 | 找茬 | 云端 | ☐ | |
| schema-v2.sql 重复执行无报错 | 阿码 | 云端 | ☐ | |

---

## 附录 C：口径备忘（答辩与开发对齐用）

- 游客能做什么：浏览首页、足迹墙、图鉴、世界攻略（24 张攻略卡 + 行程拼盘，本地计算）、我的足迹、关注列表、看他人护照、使用本地 DEMO；**写操作（发布、评论、点赞、收藏、关注、发私信）需要登录**（方案 A）。
- 「匿名旅人」：仅作为历史数据或本地 DEMO 中的展示名存在，不再允许匿名发布；匿名不集章，护照页看到匿名旅人走 v1 的「未署名不生成护照」文案。
- 「好友」= 互相关注；「私信」= 仅好友之间、仅文字、1–500 字、双方可读；取关只读。
- 数据表：沿用 `footprints / comments / likes / favorites / follows`，新增 `profiles / messages`，`follows` 结构不变。
- 新增 localStorage key（仅这 3 个，其他沿用）：`wf_cache_v1`（云读缓存）、`wf_messages_v1`（本地模式消息）、`wf_unread_v1`（未读计数缓存）；`wf_confirm_cooldown`（确认邮件冷却时间戳，现仅在重开邮件确认后生效）。
- **邮件与账号现状（2026-12-21）**：Supabase 已关闭 Confirm email → **注册即登录、不发确认信**；「忘记密码？」只显示说明、**不调用发信接口**（「换邮箱重新注册，演示账号密码向作者索取」）；演示账号 `footprint.ayou / footprint.kevin / footprint.zhouzhou @gmail.com`，密码已脱敏，向作者索取；自动化工作流见 `docs/自动化工作流说明.md`。
- **v2.3 现状（2026-12-21 晚）**：① 首页「此刻世界」接 Supabase Realtime（`public.footprints` 已在 `supabase_realtime` 发布；INSERT 261ms / DELETE 772ms 到达页面，console 0 错误），断线 / 超时 / 本地演示静默降级为 30s 轮询，新条目带「新」高亮 + `#tickerLive` 播报 + 点击开详情；② 「今日一景 · 世界日历」`js/daily.js`（每日一景确定性、去这里打卡、本周最热 TOP3）；③ 「同路人 · 足迹重合度」`js/match.js`（Jaccard 相似度，护照页 / 关注页展示重合度与共同地标）；④ QA P3-1/2/3 已修 + 统一 `safeVideoUrl`（放行本页 `blob:`）；⑤ 验收口径：语法 **21/21**、本地 E2E **95/95**、控制台错误 0、打包 **100 文件**（约 4.97MB）；云端 E2E 仍为 v2 阶段数据（79 项 / 77 PASS / 0 FAIL / 2 SKIP + 补充 23/23）。
- **v2.4 现状（2026-12-21 晚）**：私信页与未读红点接入 Supabase Realtime（`js/store.js` 的 `WFStore.subscribeMessages`，频道 `wf:messages:<uid>` 订阅 `public.messages` 的 INSERT；`messages` 表本来就在 `supabase_realtime` 发布里，RLS 只投递收发双方，**无需新增 SQL**）：对方新消息立刻上屏（按 `id` / `client_id` 去重，与本地乐观气泡原地替换）、在底部自动滚动否则提示「有新消息 ↓」、窗口可见时自动标已读、`#msgLive`（`sr-only`，`aria-live="polite"`）播报「新私信 · 昵称 · 摘要」、非当前会话实时更新左栏、`js/inbox.js` 未读红点实时刷新；登出 / 切页退订，断线 / 超时 / 本地演示静默降级回轮询（3s / 15s 轮询保留兜底）。真机探针（`.qa/_probe-msg-realtime.cjs`，tester1 小满 → tester2 阿岩）：频道 `SUBSCRIBED`、发送接口 919ms、**私信从接口返回到对方页面出现仅 354ms**、只出现 1 条、`read_at` 自动标已读、console 0 错误；探针数据已清理（`follows` 回到 3 行演示数据，`qa_left=0`）。关于页首屏文案改为「一个人的小小念头 · 后来成了所有人的世界留言簿」。本地 E2E 新增 §10 共 8 条 → **95/95**。
- **v2.5 现状（2026-12-21 晚）**：① `js/net.js` / `js/store.js` 的 `subscribeMessages` 增 `onUpdate`、新增 `subscribePresence`（channel `wf:online`）；② 已读秒回：对方打开会话标已读后，发送方气泡「送达」秒变「已读」（实测约 1s；真机发送→对方收到约 0.1–0.2s）；③ 首页 `#nowOnline`「N 位旅人在线」（Presence；实测 2 人、关页 3 秒内回落；本地 / 断线保持 hidden）；④ 验收：语法 **23/23**（js 21 + data 2）、本地 E2E **119/119**（§11 v2.5）、控制台错误 0、打包 **120 文件 / 8.14MB**。
- **v2.6 现状（2026-12-21 晚）**：① 地标 **12→24**（`data/landmarks.js` +12；12 张新封面 1400×1050，来源 `docs/图片来源-v2.6.md`；全站硬编码 12 → 动态 `LANDMARKS.length`/静态回退 24；图鉴 24 卡、地图 24 点、护照 24 枚章 6×4、`passport.html`「PAGE 01 · 24 STAMPS」「COMPLETE 24/24」、海报 6×4）；② 世界攻略 + 行程拼盘：`guides.html` + `css/guides.css` + `js/guides.js`（`window.WFGuides`）+ `data/guides.js`（24 key），24 卡 + 大洲 chips（全部 24 · 亚洲 9 · 欧洲 7 · 非洲 2 · 北美洲 2 · 南美洲 2 · 大洋洲 2）+ 搜索 + 详情弹层（`#<id>` 深链、Esc）+ 行程拼盘（2/3/5/7 天，同大洲优先连排、不重复、尽量用满、可换一组、确定性）+ 空态 + 首屏「出行前请以官方最新公告为准」；全站 rail 加「攻略」，index 今日一景旁 / 图鉴 / app.js 详情弹窗均有入口；③ 验收：语法 **23/23**、本地 E2E **119/119**（§12 v2.6）、控制台错误 0、打包 **120 文件 / 8.14MB**；云端 E2E 仍为 v2 阶段旧数据（v2.6 未重跑）；④ QA 与走查文档已生成：`docs/回归报告-v2.6-找茬.md`（结论：通过，P1/P2 已关闭）、`docs/视觉走查-v2.6-青墨.md`（含 360 顶栏补修记录）；⑤ 称号档位按 24 枚体系重标定（0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家）；⑥ 收尾已修 guides 窄屏筛选条溢出、海报大洲行 fitText + 底部两行上移、guides noscript、集满 COMPLETE 钢印、to-top 避让发布 FAB、搜索 focus-visible、6 张弹层封面取景、360 顶栏（详见上文「收尾同步」）。
- **v2.7 已验收（2026-12-22）**：新增「2026 旅人年鉴」`report.html` + `css/report.css` + `js/report.js`（`window.WFReport`），纯派生七章年度报告 + 750×1334 海报；`report.html?nick=<昵称>` 看别人；未登录门页、查无此人/匿名与 0 足迹空态；入口在头像菜单 / `me.html` / `passport.html`，不增加 rail 主导航项；零新 SQL/新表/新请求；验收：语法 **24/24**（js 22 + data 2；`data/holidays.js` 属 v2.8 数据，不计入 v2.7 口径）、本地 E2E **140/140**（§13 新增 21 条，13.0–13.13）、console error 0；QA `docs/回归报告-v2.7-找茬.md` 通过、P1/P2 已关闭；视觉走查 `docs/视觉走查-v2.7-青墨.md` 无 P1、整体可用；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；GitHub 仓库与 GitHub Pages 已上线，v2.7 已推送。文案见 `docs/旅人年鉴-v2.7-文案.md`。
- **v2.8 已验收（2026-12-23）**：新增「世界节日」`data/holidays.js` + `js/festival.js` + `css/festival.css`，首页 `#festivalStrip`（此刻世界之后、今日一景之前）三态 today/soon≤14/later + 15 地区 + `global` 共 113 条 + 1080×1440 贺卡 Canvas（下载 `wf-festival-{id}-{YYYYMMDD}.png` / 复制祝福语）；地区探测 localStorage→时区→cn；零新 SQL/新表/新请求；验收：语法 **26/26**（js 23 + data 3）、本地 E2E **154/154**（§14 新增 14 条：14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；QA `docs/回归报告-v2.8-找茬.md` 通过、P1/P2 已关闭（唯一 P1 为 E2E 测试代码日期硬耦合修复，产品代码 0 改动；7 条 P3 备忘）；视觉走查 `docs/视觉走查-v2.8-青墨.md` 整体可用、与全站设计语言协调（2 P1 + 2 P2 已修，P3 保留建议）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；GitHub 仓库与 GitHub Pages 已上线，v2.8 已推送（`0fc5fd4`）。文案与日期见 `docs/世界节日-v2.8-文案与日期.md`。
- **v2.9 已验收（2026-12-23）**：新增「站长后台」`admin.html` + `css/admin.css` + `js/admin.js`（`window.WFAdmin`）与 `supabase/schema-v2.9-admin.sql`；三态 + 概览 6 卡 + 三 tab + 删除确认弹层（先 `rpc('admin_delete_footprint')` 后 `storage.remove`，storage 失败提示）；头像菜单新增默认隐藏的「站长后台」入口仅管理员可见；`admin.html` 带 `noindex,nofollow`，不新增 rail 主导航项；不改旧表结构与 v2.7 / v2.8 功能；验收：语法 **27/27**（js 24 + data 3）、本地 E2E **165/165**（§15 站长后台 11 条：15.1–15.8）、console error 0；QA `docs/回归报告-v2.9-找茬.md` 通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 条备忘；独立探针 21/21 分组通过）；视觉走查 `docs/视觉走查-v2.9-青墨.md` 整体通过、与全站是一家（1 P1 + 4 P2 已全部只改 `css/admin.css` 修复，对比度 70/70 PASS，P3 9 条备忘）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；GitHub 仓库与 GitHub Pages 已上线，v2.7（`a5b5bbc`）→ v2.8（`0fc5fd4`）已推送，v2.9 已推送上线（`3c1a816` → 线上冒烟补丁 `0ce0a8b` / `c5bb02a`）。详见 `docs/站长后台-v2.9-PRD.md`。
- 不做清单（写进未来规划）：AI 接入、群聊、图片/语音消息、消息撤回、拉黑举报、唯一昵称、好友申请、Realtime 之外的推送通知、自定义 SMTP 邮件确认与找回密码。
- 变更记录：
  - `v2.0 · 2026-12-19 · 拾光 · 首版：定位升级、A 基础加固（现状→改法→验收）、B 护照衔接、C 好友私信 + SQL、D 创意 5 项 + AI 不建议、总排期、总验收、答辩脚本、schema-v2.sql 全文`。
  - `v2.2 · 2026-12-21 · 拾光 · 文档同步：邮件策略调整（Confirm email 关闭、忘记密码停发信、删除 wfqa*）；演示账号与数据落库（密码已脱敏，向作者索取）；自动化工作流上线；校验结果 云端 77 PASS/0 FAIL/2 SKIP（v2 阶段）+ 补充 23/23、本地 95/95、语法 21/21、zip 约 4.97MB/100 文件 + 桌面副本`。
  - `v2.3 · 2026-12-21 · 拾光 · 文档对齐：新增「变更记录（v2.3 · 世界在发生）」；D2 此刻世界 Realtime + 降级口径；新增 D2+ 今日一景 / 同路人；补 schema-v2.3-realtime.sql；数字统一 21/21、95/95、100 文件`。
  - `v2.4 · 2026-12-21 · 拾光 · 文档对齐：新增「变更记录（v2.4 · 私信秒达）」；§5.3 / §5.4 / §5.8 补私信 Realtime（subscribeMessages / #msgLive / 去重 / 自动已读 / 退订与降级）与真机实测（发送接口 919ms、对方页面 354ms 上屏、只出现 1 条、console 0 错误）；数字统一 21/21、95/95、100 文件`。
  - `v2.5 · 2026-12-21 · 拾光 · 文档对齐：新增「变更记录（v2.5 · 实时收官）」；`subscribeTable` / `subscribeMessages` 增 `onUpdate`（私信已读秒回，气泡「送达」→「已读」约 1s）；新增 `subscribePresence`（channel `wf:online`），首页 `#nowOnline`「N 位旅人在线」（真机 2 人、关页 3 秒内回落；本地/断线 hidden）；数字统一 23/23、119/119、120 文件 / 8.14MB`。
  - `v2.6 · 2026-12-21 · 拾光 · 文档对齐：新增「变更记录（v2.6 · 24 地标 + 世界攻略）」；地标 12→24、护照 24 枚章、图鉴 24 卡、海报 6×4；新增 D7 世界攻略 + 行程拼盘（guides.html / css/guides.css / js/guides.js / data/guides.js，24 卡、chips、搜索、详情弹层、深链、2/3/5/7 天拼盘）；验收 23/23、119/119（§11/§12）、120 文件 / 8.14MB；称号档位按 24 枚重标定；QA 文档已生成（找茬通过）`。
  - `v2.6 · 2026-12-21 · 拾光 · 收尾同步：本地 E2E 增至 119（新增 390 视口横向溢出 + 12.6b 称号档位断言）、打包实测 120 文件 / 8.14MB；称号档位重标定为 0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家；纳入回归报告-v2.6-找茬（通过）、视觉走查-v2.6-青墨、图片来源-v2.6；记录 8 项收尾修复`。
  - `v2.7 · 2026-12-22 · 拾光 · 收尾回填：新增「变更记录（v2.7 · 2026 旅人年鉴）」与 docs/旅人年鉴-v2.7-文案.md；新增 report.html 七章年度报告 + 海报口径；回填实测 语法 24/24（js 22 + data 2）、本地 E2E 140/140（§13 新增 21 条，13.0–13.13）、console error 0；QA 通过（P1/P2 已关闭）、视觉走查无 P1、整体可用；同步 GitHub 仓库与 GitHub Pages 已上线信息；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）`。
  - `v2.8 · 2026-12-23 · 拾光 · 验收回填：新增「变更记录（v2.8 · 世界节日）」；同步 README / 答辩讲稿 / 答辩PPT大纲 / 自动化工作流说明 / 视觉交付说明 / 世界节日-v2.8-PRD / 世界节日-v2.8-文案与日期；实测 语法 26/26（js 23 + data 3）、本地 E2E 154/154（§14 新增 14 条，14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；QA 通过（P1/P2 已关闭，7 条 P3 备忘）、视觉走查整体可用（2 P1 + 2 P2 已修，P3 保留建议）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；GitHub 仓库与 Pages 已上线，v2.8 已推送（`0fc5fd4`）；v2.9 已验收通过、随本次提交推送上线`。
  - `v2.9 · 2026-12-23 · 拾光 · 验收回填：新增「变更记录（v2.9 · 站长后台）」；同步 README / 答辩讲稿 / 答辩PPT大纲 / 自动化工作流说明 / 视觉交付说明 / 站长后台-v2.9-PRD；实测 语法 27/27（js 24 + data 3）、本地 E2E 165/165（§15 站长后台 11 条，15.1–15.8）、console error 0；QA 通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 条备忘；独立探针 21/21 分组通过）、视觉走查整体通过（1 P1 + 4 P2 已全部只改 css/admin.css 修复，对比度 70/70 PASS，P3 9 条备忘）；打包：zip 8.37 MB / 143 文件（泄漏检查通过），桌面副本 143 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）；GitHub 仓库与 Pages 已上线，v2.7（a5b5bbc）→ v2.8（0fc5fd4）已推送，v2.9 已推送上线（`3c1a816` → 线上冒烟补丁 `0ce0a8b` / `c5bb02a`）`。

— 文档结束 —