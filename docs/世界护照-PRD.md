# 世界护照 · 地标集章 PRD

| 项目 | 内容 |
| --- | --- |
| 所属工程 | 世界足迹 World Footprints（原生 HTML / CSS / JS + Leaflet + Supabase，六页多页站点） |
| 亮点名称 | 世界护照 World Passport · 地标集章 |
| 概念包装 | 世界留言簿 World Guestbook（整体）→ 世界护照（个人册）→ 12 枚地标印章（收集物）→ 盖章（打卡动作） |
| 文档版本 | v1.0 · 2026-12-19 |
| 作者 | 产品亮点官「拾光」 |
| 交付对象 | 前端开发 + 视觉设计（可直接照此实现） |
| 当前状态 | 方案定稿，本文档不改动任何页面代码 |

---

## 1. 定位与卖点

### 1.1 一句话定位

> 把「打卡发动态」升级为「被世界盖一个章」：一本随足迹生长、可收集、可回看的世界护照。

每到一个经典地标，护照里就落下一枚汉字印章；12 枚印章对应 6 大洲、12 处地标，集满即完成环球集章。

### 1.2 答辩卖点（≤100 字）

> 别人做打卡，我们做「被世界盖章」：12 处地标各藏一枚汉字印章，每去一处，护照上就多一声来自世界的回响。集满 12 枚，照片墙就变成一本可以翻开的《世界留言簿》。

*（共 81 字，含标点与数字，可直接放进 PPT 亮点页。）*

### 1.3 概念承接（为什么是我们，而非贴皮）

- 站内已有伏笔：打卡按钮文案本来就是「**盖章**，钉上地图」；`data/landmarks.js` 里每个地标已有 `stamp` 单字字段（墙 / 宫 / 俑 / 山 / 陵 / 塔 / 场 / 塔 / 海 / 炬 / 城 / 帆）；图鉴卡片和详情弹窗里已有圆形印章样式（`.ac-stamp` / `.am-stamp`）。
- 本亮点不是新增一套平行系统，而是把散落的「章」收进一本册子，并补上**收集进度、未点亮状态、盖章动效、集满反馈**四个缺口。
- 三个可讲的亮点钩子：
  1. **派生式集章**：不新建表、不改 Supabase Schema、不改 `WFStore`，从已有 `footprints` 按 `landmark_id` 去重实时算出印章——云/本地双模式天然通用。
  2. **汉字印章收集物**：12 个地标 = 12 个汉字印，把「地点」压缩成可收藏的视觉符号。
  3. **完整反馈闭环**：打卡 → 新章入册提示 → 护照开页盖章动效 → 进度与下一枚 → 12/12 集满。

---

## 2. 页面信息结构与入口

### 2.1 站点入口（共 4 个核心入口 + 1 个 P2 入口）

| # | 入口位置 | 目标 | 实施 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | 全站左侧导航 `.rail-nav`（6 个现有页 + 新护照页） | `passport.html` | P0 | 在「图鉴」与「我的」之间新增一项：`data-nav="passport"`，文案「护照」。桌面端第 6 项，高约 54px，连同顶部 logo 与底部 `rail-me` 合计约 620px，≥700px 视口高度可容纳；若 <680px 高度，给 `.rail` 加 `overflow-y:auto` 或把 `.rail-nav` 的 `gap` 从 4px 收到 2px。 |
| 2 | 顶栏/侧栏用户下拉菜单（`auth.js` 的 `syncUI()`） | `passport.html?nick=<已登录昵称>` | P0 | 在「我的足迹」之后、「我的关注」之前插入「我的护照」菜单项，沿用现有菜单图标 + 文字样式。 |
| 3 | 我的足迹页 `me.html` 结果区 | `passport.html?nick=<当前查询昵称>` | P0 | 在 `.me-stats` 统计条之后、`.me-map-wrap` 之前插入一张「世界护照摘要卡」：左侧 3–5 枚已收集的小印章（无章时显示 3 个空圈）+「已集 x / 12 枚」+ 细进度条 + 右侧「翻开护照 →」。查任何人的昵称都会出现，和 me 页「按昵称看切片」的定位一致。 |
| 4 | 首页（index.html）打卡发布完成后的详情弹窗顶部提示条 `#detailFresh` | `passport.html?nick=<昵称>&stamp=<landmark_id>`（仅新章带 `stamp`） | P0 | 四种分支文案见 §2.7 / §4-C~F：新章、重复、自由地点、匿名。核心是把「发布完成」升级成「发布完成 · 新章入册」。 |
| 5 | 地标图鉴 `landmarks.html` 详情弹窗 | — | P2 | 在 `#amStamp` 旁加一个「已收集 / 未收集」状态小标（已登录或已存昵称时判断），未收集时按钮仍为「在这里打卡」。本期不做。 |

**移动端（≤1023px）底栏说明**：现有规则隐藏了 `[data-nav="me"]`（由右侧 `rail-me` 头像承担），因此新增「护照」后可见项为：首页 / 地图 / 足迹墙 / 图鉴 / 护照 + 右侧头像，共 6 格。360px 宽时每个图标格约 52–60px，2 字标签（0.6rem）可容纳；**不需要隐藏图鉴，也不改动 `shell.css` 的既有结构**，仅需把护照加进 6 个页面的 `.rail-nav` 与 `passport.html` 自身。

**导航图标建议**（线性、1.6 描边，与现有 rail 图标一致）：

```html
<a class="rail-item" href="passport.html" data-nav="passport">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
    <rect x="5" y="3.5" width="14" height="17" rx="2" />
    <path d="M9.2 3.5v17" />
    <circle cx="14.2" cy="9" r="2.1" />
    <path d="M12.2 14.2h4" stroke-linecap="round" />
  </svg>
  <span>护照</span>
</a>
```

> `passport.html` 自身把该链接置为 `is-active`；`landmarks.html` 等既有页面的 `is-active` 保持原样。

### 2.2 护照页信息结构（`passport.html`）

每个页面只保留一个主视图：**门页**（还没指定昵称）或**护照视图**（已指定昵称）。两者互斥显示。

#### 桌面端线框（≥1024px）

```
┌─ rail ──────────────────────────────────────────────────────────────────────┐
│ [顶栏：brand | 全站搜索 | 发布足迹 | 用户区]                                │
│                                                                             │
│  WORLD PASSPORT · 世界护照                                                  │
│  你的世界护照                                   ┌─ .pp-cover ────────────┐  │
│  每到一个地标，就有一枚汉字印章落进这本册子。     │  深蓝烫金护照封面       │  │
│                                                  │  世界护照 / WORLD       │  │
│                                                  │  PASSPORT + 徽章 + 昵称 │  │
│                                                  └────────────────────────┘  │
│  ┌─ .pp-holder 持照人条 ────────────────────────────────────────────────┐   │
│  │ (柚) 阿柚 · 持照人    启程 2026.06.21   护照号 WF-7K2M9Q   [换一个人看] │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│  ┌─ .pp-progress 进度卡（深色卡） ────────────────────────────────────────┐  │
│  │  02 / 12 枚印章   [▓▓▓░░░░░░░░░░░░░░░░░] 17%    六大洲：亚洲1/5 · 欧洲1/3 │  │
│  │  下一枚：故宫「宫」    [去盖这枚章 →]                                  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│  ┌─ .pp-paper 护照内页（米白纸面 + 中缝线 + 淡纹理） ────────────────────┐  │
│  │ PASSPORT OF WORLD FOOTPRINTS            PAGE 01 · 12 STAMPS          │  │
│  │ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                          │  │
│  │ │ No.01  │ │ No.02  │ │ No.03  │ │ No.04  │                          │  │
│  │ │ (红)墙 │ │ (虚)宫 │ │ (虚)俑 │ │ (虚)山 │                          │  │
│  │ │ 长城 ×2│ │ 故宫   │ │ 兵马俑 │ │ 富士山 │                          │  │
│  │ └────────┘ └────────┘ └────────┘ └────────┘                          │  │
│  │  …… 4 列 × 3 行，共 12 格，顺序与图鉴 No.01–No.12 完全一致 ……          │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│  另有 2 个自由地点，不算印章，但都收在你的足迹地图里。 → 看我的足迹         │
│  [footer]                                                                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 模块规格表

| 模块 | 内容 | 状态 / 交互 | 备注 |
| --- | --- | --- | --- |
| 页头 `.pp-hero` | eyebrow、H1、一句说明；右侧护照封面 `.pp-cover` | 封面仅作视觉：深蓝皮面 + 金色细边 + 圆形徽章（复用 favicon 的定位针/地球图形或「足」「护照」二字）+ 「WORLD PASSPORT」+ 持照人昵称烫金小字，略旋转 -5°；<900px 隐藏封面，节省首屏 | 纯 CSS，不新增图片资源 |
| 持照人条 `.pp-holder` | 首字头像（复用 `.profile-avatar` 的圆形金色描边）、昵称、启程日、护照号；右侧操作按钮 | 看自己（无 `?nick=` 或 `?nick=` 与登录昵称一致）：不显示「换一个人看」；看他人或未登录查询他人：显示「换一个人看」→ `passport.html`。已登录且在看他人时显示「回到我的护照 →」`passport.html?nick=<我的昵称>` | 启程日 = 该昵称全部足迹（含自由地点）里最早一条的 `visit_date \|\| created_at`，格式 `YYYY.MM.DD`；无记录时显示「尚未启程」。护照号 `WF-XXXXXX` 由昵称哈希稳定生成，仅装饰，不落库、不用于判断 |
| 进度卡 `.pp-progress` | 大数字 `x / 12 枚印章`、百分比、进度条、`还差 n 枚` / `集章完成`、六大洲小字或 chips、下一枚推荐 + 按钮 | 进度条 `role="progressbar"`，`aria-valuemin=0` `aria-valuemax=12` `aria-valuenow=x`；宽度 = x/12；轨道每隔 1/12 有一条 1px 刻度线；首次进入时数字 0→x、条宽 0→x 过渡 700ms（reduced-motion 跳过）。下一枚 = 按 `LANDMARKS` 顺序第一枚未收集地标；按钮链接 `index.html?lm=<id>#checkin`。集满时隐藏「下一枚」，改为「12 枚已全部集齐 · 环球集章完成」 | 大洲统计按地标数据固定为：亚洲 5、欧洲 3、非洲 1、北美洲 1、南美洲 1、大洋洲 1；已集齐的大洲 chip 用金色 `--gold`，未集齐用 `--muted` |
| 护照内页 `.pp-paper` | 米白纸面容器：顶部眉题 + 12 枚印章网格 `#ppGrid` | 纸面 = `linear-gradient(155deg, #f5f0e6, #e9e1d2 55%, #ddd3c1)`，墨色文字 `#2a241b`，圆角 14px，内边距 32px（桌面）/ 18px 14px（手机），外投影 + 极淡噪点纹理（CSS 径向点阵，不引图片）；桌面端可在正中加一条 1px 竖中缝（`linear-gradient(90deg, transparent, rgba(42,36,27,.16), transparent)`），对应「护照摊开」 | 这是整页视觉高光：在深色全站里突然出现一张暖纸，反差就是记忆点 |
| 自由地点脚注 `.pp-footnote` | `另有 N 张自由地点留影，不算印章，但都收在你的足迹地图里。` + 「看我的足迹 →」 | 仅当 `customCount > 0` 时显示；链接 `me.html?nick=<nickname>` | N = 该昵称 `kind === "custom"` 的足迹条数（不去重，按留影张数计） |
| 印章详情弹层 `#ppModal` | 点任意印章格打开：地标封面、No.、印章字、中英文名、国家/大洲、状态说明、该昵称在此地标的全部留影（缩略图 + 日期 + 心情 + 一句话，倒序，最多展示 3 条，其余折叠为「还有 n 张 → 我的足迹」）、操作按钮 | 已收集：`再留一张`（`index.html?lm=<id>#checkin`）+ `去图鉴`（`landmarks.html?lm=<id>`）；未收集：`去这里盖章 →`（`index.html?lm=<id>#checkin`）。点击遮罩 / Esc / × 关闭；`role="dialog" aria-modal="true"` | P1；样式复用全站 `.modal` 骨架 + `.pp-*` 内页配色 |
| 集满庆祝弹层 `#ppFinish` | 金边证书卡片：`环球集章完成`、`12 / 12`、持照人昵称、日期、12 枚小印章横排（可换两行）、一句祝词；按钮「收下这份纪念」关闭 + 「回到我的足迹」`me.html?nick=` | 仅在带 `?stamp=` 且本次使 `count` 达到 12 时弹出（延迟约 900ms，等盖章动效落定）；也可在已集满的护照页点进度卡「查看完成纪念」再次打开 | P1；`role="dialog" aria-modal="true"` |

#### 门页 `.pp-gate`（未指定昵称且未登录）

```
              WORLD PASSPORT · 世界护照
              翻开你的世界护照
   输入你打卡时用的昵称，看看世界已经给你盖了几枚章。

   [ 输入昵称，比如：阿柚            ] [ 翻开护照 ]
   [ 登录 / 注册，自动翻开我的护照 ]   （次按钮，调 WFAuth.open("in")）
   现在站里有 N 位旅人，试试点一个： (阿柚) (Kevin) (周周) …   ← 复用 me.html 的快捷昵称样式，最多 6 个

   ┌ 预览：12 格未点亮印章（不可点，整体 0.75 透明度）+ 一句「集满 12 枚，六大洲就都到过了」┐
```

- 输入昵称 → 跳转或 pushState 到 `passport.html?nick=<encodeURIComponent(nick)>` 并渲染护照视图（与 me.html 的 `search()` 行为一致）。
- 登录/注册：调 `WFAuth.open("in")`；登录成功后由 `auth.js` 的 `afterSignIn()` 负责跳转 `passport.html?nick=<nickname>`（见 §7 修改点）。
- 本地存储里已有上次昵称（`wf_nickname`）且未登录：预填输入框 placeholder「上次用的昵称：xxx」，但不自动翻开（避免看到别人/旧昵称的册子误以为是自己的）；若同时已有登录会话，则按 §3.2 规则直接进入自己的护照。
- 快捷昵称：从 `WFStore.list()` 聚合昵称出现次数 Top 6（同 me.js `renderQuick` 逻辑，可直接复用实现方式），方便答辩现场不注册也能立刻展示「阿柚 2/12」。

### 2.3 12 枚印章网格规范

**顺序与内容**（严格按 `data/landmarks.js` 数组顺序，与图鉴编号一致）：

| No. | id | 名称 | 印章字 | 大洲 | 国家 |
| --- | --- | --- | --- | --- | --- |
| 01 | great-wall | 长城 | 墙 | 亚洲 | 中国 |
| 02 | forbidden-city | 故宫 | 宫 | 亚洲 | 中国 |
| 03 | terracotta | 兵马俑 | 俑 | 亚洲 | 中国 |
| 04 | fuji | 富士山 | 山 | 亚洲 | 日本 |
| 05 | taj-mahal | 泰姬陵 | 陵 | 亚洲 | 印度 |
| 06 | pyramids | 吉萨金字塔 | 塔 | 非洲 | 埃及 |
| 07 | colosseum | 罗马斗兽场 | 场 | 欧洲 | 意大利 |
| 08 | eiffel | 埃菲尔铁塔 | 塔 | 欧洲 | 法国 |
| 09 | santorini | 圣托里尼 | 海 | 欧洲 | 希腊 |
| 10 | liberty | 自由女神像 | 炬 | 北美洲 | 美国 |
| 11 | machu-picchu | 马丘比丘 | 城 | 南美洲 | 秘鲁 |
| 12 | sydney | 悉尼歌剧院 | 帆 | 大洋洲 | 澳大利亚 |

> **注意重字**：No.06 吉萨金字塔与 No.08 埃菲尔铁塔的 `stamp` 都是「塔」。因此每格必须带 `No.`、中文名与国家，不能只靠单字区分；两格印章的旋转角度按索引区分（-5°~+4°），并建议 No.06 的印泥略偏赭红、No.08 略偏朱红（同色系微差即可）。

**每格结构**（`<button type="button" class="pp-stamp" data-stamp="<id>" data-state="on|off">`）：

```
┌──────────────────────────┐
│ No.01            ×2      │ ← 左上编号（衬线、0.64rem、字距 .14em）；右上重复次数徽标（count>1 才显示）
│        ╭──────╮          │
│        │  墙  │          │ ← 圆形汉字印章，直径 88px（桌面）
│        ╰──────╯          │
│        长城              │ ← 中文名：纸面墨色、衬线、0.95rem
│  中国 · 首次 2026.11.02  │ ← 国家 + 首次盖章日（0.68rem、纸面 55% 墨色）
└──────────────────────────┘
```

**状态规范**：

| 状态 | 印章视觉 | 格内辅助信息 | 交互 |
| --- | --- | --- | --- |
| 已收集 `data-state="on"` | 朱砂红实心圆章：外圈 2px 实线 + 内圈 1px 虚线，印泥色 `#b23a2f`，`mix-blend-mode: multiply` 叠在纸面上，轻微不规则旋转（按索引取 -5°、+3°、-2°、+4°、-4°、+2°、-3°、+5°、-3°、+1°、-4°、+2°）；字形 `var(--font-serif)` 700，36px，字距 0 | 中国名 + `国家 · 首次盖章 YYYY.MM.DD`；重复次数 `×N` 徽标在右上（小圆角胶囊、朱砂浅底） | hover/focus：整格上浮 2px、印章略放大 1.03；点击打开印章详情弹层。`aria-label="长城，已收集，2026.11.02 首次盖章，共打卡 2 次"` |
| 未收集 `data-state="off"` | 虚线圆环（1.5px dashed `rgba(42,36,27,.30)`），章字为**空心描边字**（`color: transparent; -webkit-text-stroke: 1px rgba(42,36,27,.34)`），无旋转或极小旋转；不落朱砂色 | 中国名降低到纸面 55% 墨色；下方 `未盖章 · 去盖章 →`（hover 时才显金色下划线强调） | 点击打开印章详情弹层（介绍 + 去盖章按钮），同时整格本身是去盖章的快捷入口：详情里主按钮 `去这里盖章 →`。`aria-label="故宫，未收集，去盖章"` |
| 刚收集（本次入册） `is-fresh` | 先 120ms 以未点亮态出现，再执行盖章动效（§2.5），结束后停留在 `on` 态并保留 1 次金色外圈脉冲 | 临时在格右上出现「NEW」小标或由页内 ribbon 承担，1.8s 后淡出 | 仅 `?stamp=<id>` 且该章为本昵称已收集时触发一次 |
| 集满奖励态 `.pp-paper.is-complete` | 纸页右上角出现倾斜的烫金 `COMPLETE 12/12` 钢印；12 枚印章整体不变，外圈描边统一为 `--gold-deep` 的 1px 细金边（不覆盖朱砂印） | 进度卡显示「集章完成 · 12 / 12」 | 点击进度卡文字可再次打开 `#ppFinish` |

**网格与尺寸**：

- 桌面（≥1024px）：4 列 × 3 行，`grid-template-columns: repeat(4, minmax(0, 1fr))`，列间距 16px，行间距 20px；印章 88px；格高约 168px。
- 平板（640–1023px）：3 列 × 4 行；印章 80px。
- 手机（≤640px）：3 列 × 4 行；印章 68–72px；田字格间距 8px 10px；隐藏「首次盖章日」小字（信息仍在 `aria-label` 与详情弹层里），只保留 `No.` + 印章 + 名称 + `×N`；纸面 padding 18px 12px。
- 极窄（≤360px）：保持 3 列，字号降一档，不换成 2 列（2 列会让 12 格拉得过长，失去「一页护照」感）。

### 2.4 视觉规范（可复制给视觉/前端）

| 项 | 规格 |
| --- | --- |
| 整体色调 | 深色站点沿用全局变量：`--bg #070c14`、`--bg-card #0e1826`、`--ink #e9eff8`、`--gold #e3b56a`、`--gold-deep #c68f3d`、`--teal #5ad2c4`。护照页的「高光」来自一张暖纸：`--pp-paper` 渐变 + 墨字 `#2a241b` + 朱砂印 `#b23a2f` |
| 新增局部变量（写在 `css/passport.css` 的 `.pp-*` 作用域或 `:root` 下加 `--pp-` 前缀） | `--pp-paper-1:#f5f0e6; --pp-paper-2:#e9e1d2; --pp-paper-3:#ddd3c1; --pp-ink:#2a241b; --pp-ink-soft:rgba(42,36,27,.62); --pp-seal:#b23a2f; --pp-seal-deep:#8f2a22; --pp-unlit:rgba(42,36,27,.30); --pp-paper-radius:14px;` |
| 字体 | 标题/印章字/地标名：`var(--font-serif)`；说明、编号、数据：`var(--font-sans)`；护照号与 No. 加 `letter-spacing:.14em`，不引新字体 |
| 印章构造（纯 CSS，不新增图片） | 建议 DOM：`<span class="pp-seal"><i class="pp-seal-ring"></i><b>墙</b></span>`；外环用 `border:2px solid currentColor`，内环用 `::after` + `border:1px dashed currentColor; inset:5px`；印泥质感可用 `background: radial-gradient(circle at 35% 30%, rgba(0,0,0,.10), transparent 60%), var(--pp-seal)` + 极低透明度噪点 `mask`（可选，无 mask 也成立）；`mix-blend-mode: multiply` 叠在纸面上让印泥「吃」进纸里 |
| 纸面质感 | `.pp-paper` 背景渐变 + `background-image: radial-gradient(rgba(42,36,27,.035) 1px, transparent 1px); background-size: 4px 4px;`（轻噪点）；外投影 `0 30px 70px -35px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.5)`；四角 14px；不要圆成「卡片」感过度，保留一点「册页」的方正 |
| 封面 `.pp-cover` | 260×340px，`linear-gradient(150deg,#152538,#0b1624)`，金色 1px 内描边（`inset 0 0 0 1px rgba(227,181,106,.45)`），中心圆形徽章 72px（金线圆环 + 定位针/「足」字），下方 `WORLD PASSPORT` 小字 + `世界护照` 衬线大字 + 持照人昵称烫金；整体 `rotate(-6deg)`，背后一枚柔光 radial-gradient |
| 按钮 | 主按钮沿用 `.btn.btn-primary`；次按钮 `.btn.btn-ghost`；纸面内的小链接用墨色下划线或金棕色 `#8a5a1f`，保证在米白纸上对比度 ≥ 4.5:1 |
| 复制原则 | 不新增第三方库、不新增图片、无外链字体；复用 `style.css` / `shell.css` / `auth.css` 的壳与组件；页脚沿用全站 footer 与 `modeBadge` |

### 2.5 盖章动效与反馈规范

| 场景 | 动效 / 反馈 | 参数 | 降级 |
| --- | --- | --- | --- |
| 进入护照页（普通） | 进度条宽度 0→x%、大数字 0→x 滚动；印章格不做逐个飞入（避免每次都「演出」） | 700ms `cubic-bezier(.22,.61,.36,1)`；网格以 20ms 逐格淡入（仅首次进入页面、最多 240ms） | `prefers-reduced-motion: reduce` 时直接展示最终态 |
| **新章入册**（URL 带 `?stamp=<landmark_id>` 且该章已在本昵称名下） | ① 页面渲染完成后 350ms：平滑滚动到对应印章格并居中（留出顶栏高度）；② 该格先以未点亮虚线态显示 120ms；③ 朱砂章从 `scale(1.55) rotate(-14deg) opacity:0` 落定到 `scale(1) rotate(按索引) opacity:1`；④ 落定时印章外圈扩散一圈金红光晕（`box-shadow 0 0 0 0 rgba(227,181,106,.55)` → `0 0 0 14px transparent`）；⑤ 同屏顶部/进度卡下方出现 ribbon：`新章入册 · 长城「墙」`；⑥ 动画结束后用 `history.replaceState` 清掉 URL 里的 `stamp` 参数 | 盖章 420ms `cubic-bezier(.22,1,.36,1)`，延迟 120ms；光晕 600ms ease-out；ribbon 停留 2.6s 后淡出（或保留到下次操作）；总时长 < 1.3s | reduced-motion：跳过滚动/缩放/光晕，直接显示已收集态 + ribbon 静态出现；参数无效或该昵称并无此章：不动画、正常渲染 |
| 12/12 集满 | 在「新章入册」动画后 900ms 弹出 `#ppFinish` 证书弹层；纸面右上出现 `COMPLETE 12/12` 倾斜钢印；印章格保留一次性金边呼吸（不做常驻闪烁） | 弹层进入 320ms 淡入 + 上移 12px；reduced-motion 仅淡入 | 直接显示弹层 |
| 首页发布成功（`#detailFresh`） | 复用现有「发布完成」青色提示条（`freshIn` 动画）；新章时在提示条右侧/下方追加一枚 44px 朱砂小印章（落定动画 260ms：`scale(1.3)→1`）+ 链接「翻开护照看看 →」 | 印章落定 260ms；文案替换见 §2.7 | reduced-motion：静止显示小印章 |
| 印章格 hover / focus | 整格 `translateY(-2px)`；印章 `scale(1.03)`；未盖章格的虚线环颜色加深、`去盖章 →` 出现金色下划线 | 180ms ease | — |
| 印章详情弹层 | 打开时 240ms 淡入 + 卡片上移 10px；关闭即时；Esc / 点遮罩可关 | 240ms | 仅淡入 |
| 性能约束 | 全部动效用 `transform` / `opacity` / `box-shadow`；除数字滚动（≤700ms）外不写 JS `requestAnimationFrame` 循环；最多同时 1 组动画；不阻塞首屏数据渲染 | — | — |

### 2.6 响应式与可访问性

- 断点沿用站点：≥1024px 桌面（rail 占左 86px，内容容器 `--max:1240px`）；640–1023px 平板（底栏）；≤640px 手机。
- 首屏 hero：桌面左右分栏（文字左、封面右）；≤900px 封面隐藏，文字通栏；H1 用 `clamp(2rem, 4.4vw, 3.4rem)`。
- 网格 `button` 均为键盘可达；`:focus-visible` 用 2px `--gold` 外描边；不要用 `div` 绑定点击。
- 颜色不是唯一信号：已收集 = 实线圆章 + 首次日期；未收集 = 虚线环 + 空心字 + 「未盖章」文案。
- 弹层关闭后焦点回到触发按钮；正文对比度：纸面 `#2a241b` on `#f5f0e6` ≈ 13:1；朱砂印字为装饰 + 文字名称承担主要可读信息。
- 所有图片（仅详情弹层的地标封面）加 `loading="lazy"`；首屏不加载 12 张地标封面。
- 移动端注意底部固定栏遮挡：页脚/最后一张脚注底部留出 ≥ 24px 额外间距（站点 body 已有 64px padding-bottom，沿用即可）。

### 2.7 文案表（统一口径，前端直接抄）

| 位置 | 文案 |
| --- | --- |
| `<title>` | `我的世界护照 · 世界足迹` |
| 页眉 eyebrow | `WORLD PASSPORT · 世界护照` |
| H1（自己） | `你的世界护照` ；H1（查看他人）：`阿柚的世界护照` |
| 副标题 | `每到一个地标，就有一枚汉字印章落进这本册子。集满 12 枚，六大洲就都到过了。` |
| 门页 H1 / 副标题 | `翻开你的世界护照` / `输入你打卡时用的昵称，看看世界已经给你盖了几枚章。` |
| 门页按钮 | `翻开护照`（主） / `登录 / 注册，直接看我的护照`（次） |
| 门页快捷提示 | `现在站里有 {N} 位旅人，试着点一个名字` |
| 持照人条 | `持照人` · `启程 {YYYY.MM.DD}` · `护照号 WF-XXXXXX` · `换一个人看` / `回到我的护照 →` |
| 进度主文案 | `已集 {x} / 12 枚印章` · `还差 {n} 枚集满` · 集满：`集章完成 · 12 / 12` |
| 下一枚 | `下一枚：{地标名}「{印章字}」` + 按钮 `去盖这枚章 →` |
| 印章格（已收集） | `{国家} · 首次盖章 {YYYY.MM.DD}`；重复时右上角 `×{n}` |
| 印章格（未收集） | `未盖章 · 去盖章 →` |
| 自由地点脚注 | `另有 {N} 张自由地点留影，不算印章，但都收在你的足迹地图里。` + `看我的足迹 →` |
| 空状态（昵称无足迹） | `「{昵称}」还没有盖下第一枚印章` / `去盖第一枚章 →`（`index.html?lm=great-wall#checkin`）+ `换一个昵称` |
| 空状态（有自由地点但 0 章） | 正常显示 0/12 护照 + 进度卡下一枚推荐 + 门页式引导句：`你已经有 {N} 张自由地点留影，第一枚地标印章还在等你。` |
| 匿名旅人提示 | `「匿名旅人」是大家的共用署名，不单独成册。署上你的名字，再把这一处盖进你的护照。`（留在门页，输入框下方） |
| 刚入册 ribbon | `新章入册 · {地标名}「{印章字}」` |
| 刚入册且集满 ribbon | `最后一枚入册 · 12 / 12 集章完成` |
| 集满弹层 | 标题 `环球集章完成`；副文 `六大洲，十二处地标，你已全部盖下。`；按钮 `收下这份纪念` / `回到我的足迹` |
| 印章详情（已收集） | `首次盖章 {date} · 最近一次 {date} · 共打卡 {n} 次`；按钮 `再留一张` / `去图鉴` |
| 印章详情（未收集） | `这枚章还在等你` + 地标一句话 `desc`；按钮 `去这里盖章 →` |
| 首页发布提示条 · 新章 | 标题 `发布完成 · 新章入册`；副文 `{地标名}「{印章字}」已盖进 {昵称} 的世界护照（{x} / 12）`；链接 `翻开护照看看 →`（`passport.html?nick={昵称}&stamp={landmark_id}`） |
| 首页发布提示条 · 新章且集满 | 标题 `发布完成 · 最后一枚印章入册`；副文 `12 / 12 集章完成，{昵称} 的世界护照已集满！`；链接 `去翻开护照 →`（带 `&stamp=`） |
| 首页发布提示条 · 重复 | 标题 `发布完成`；副文 `{地标名} 早已在你的护照里（第 {n} 次留影）`；链接 `翻开护照看看 →`（**不带** `stamp` 参数，避免重播盖章动画） |
| 首页发布提示条 · 自由地点 | 维持现有：`发布完成` / `你的这张留影已经钉在地图上了`；可不加链接（P2 可加 `了解世界护照 →`） |
| 首页发布提示条 · 匿名地标 | 标题 `发布完成 · 未署名的留影不入章`；副文 `写上昵称再来打卡，就能把这一处盖进世界护照`；链接 `翻开世界护照 →`（`passport.html`） |
| 我的足迹摘要卡 | `世界护照 · 已集 {x} / 12 枚`（0 枚时：`世界护照 · 还没盖章`）；CTA `翻开护照 →` |
| 用户下拉菜单项 | `我的护照` |
| rail 导航文案 | `护照` |

---

## 3. 数据与规则

### 3.1 数据原则（重要）

- **单一数据源**：护照不新增任何表、字段或 localStorage 键，完全由已有 `footprints` 实时派生。数据读取只调一次 `WFStore.list()`，与 `me.html` 使用同一份标准化行（`normalize()` 已补齐 `kind`、`continent`）。
- **双模式通用**：`WFStore.list()` 在 cloud 模式走 Supabase `footprints` 表，在 local 模式走 `localStorage` 的 `wf_footprints_v2`（含内置 `DEMO` 演示数据）；派生逻辑只看到统一的行结构，**不做任何 mode 判断**。页脚照常显示 `modeBadge`。
- **零迁移、可回退**：不改 `js/store.js`、不改 `supabase/schema.sql`、不改 `data/landmarks.js`。删掉护照页与入口即可完全回退到现状。
- 护照页不请求 `allComments / allLikes / allFollows`，减少首屏请求（云端只有 `list()` 一次查询）。

### 3.2 规则总表

| 问题 | 规则 | 说明 |
| --- | --- | --- |
| 谁有护照 | 有昵称的旅人（昵称不区分大小写，与 `me.html` 一致） | 身份键 = 昵称，和站内 me / follows / likes / 评论的现有模型一致。登录账号的昵称即其护照名 |
| 是否要求登录 | **看护照不强制登录**（与 me.html「输入昵称即可查看」一致）；登录只是让「自己的护照」自动出现、不用手输昵称，并且打卡时昵称锁定在账号名下 | 登录后打开 `passport.html`（无 `?nick=`）自动跳 `?nick=<自己的昵称>`；未登录可在门页输入昵称，或点「登录 / 注册」；查看他人护照只读，不需要登录 |
| 什么算一枚章 | `kind !== "custom"` 且 `landmark_id !== "custom"` 且 `landmark_id` 命中 `LANDMARKS` 中的 12 个 id 之一，并且该足迹属于该昵称 | 未知/失效的 `landmark_id` 不计章（防止未来数据脏了撑破 12 格）；老数据缺 `kind` 时以 `landmark_id !== "custom"` 判定（与 `normalize()` 兜底一致） |
| 自由地点是否算章 | **不算**，不占 12 格、不影响进度 | 自由地点是「自己的坐标」，不是世界地标；页脚用一句话安抚并链接到 `me.html`，避免用户觉得白打卡 |
| 去重方式 | 按 `landmark_id` 去重：同一地标无论打卡多少次只点亮 **1 枚**章 | `count = 该昵称在此 landmark_id 下的足迹条数`；`size = 不同 landmark_id 数` |
| 重复打卡如何呈现 | 不新增章、不重复盖章；该格保持已点亮，右上角显示 `×N`；格内显示**首次**盖章日期；印章详情里显示「共打卡 N 次」并倒序列出全部留影；首页发布提示条写「第 N 次留影」 | 首次/最近日期取 `visit_date \|\| created_at` 的最早/最晚值；时间无效则回退到仍计数、不参与日期比较 |
| 匿名怎么处理 | 昵称留空 → 存储为 `匿名旅人`；**`匿名旅人` 不生成护照、不集章**（多人共用署名，章无法归属）；`?nick=匿名旅人` 或门页输入该名时在门页给出提示并引导署名/登录 | 已登录用户打卡时 `auth.js` 会锁定昵称，不会落成匿名；未登录用户打卡后收到「未署名的留影不入章」提示 |
| 删除足迹后 | 实时派生，无需同步：删掉某地标最后一条 → 该章回到未点亮；若还有重复留影（≥1 条）→ 仍点亮，`×N` 减 1 | 这是派生式集章的优点：不会出现「删了照片章还在」的数据不一致 |
| 他人护照 | `?nick=` 指向别人时：标题 `XXX 的世界护照`，持照人条显示「回到我的护照 →」（已登录且 ≠ 自己）或「换一个人看」；其余只读功能一致 | 不展示任何编辑入口（护照本身只读） |
| 大小写与空格 | 昵称 `trim()` 后 `toLowerCase()` 精确匹配（与 me.js 一致）；「阿柚」与「阿柚 」视为同一人 | 不做模糊/包含匹配 |
| 演示数据 | local 模式首次打开会 seed `DEMO` 足迹，立刻可演示（见 §3.4） | 云端若库里也有演示数据同样生效 |

### 3.3 派生算法（`js/stamp.js` 实现依据）

```js
/* 输入：rows = WFStore.list() 的返回（全部足迹）；rawNick = 待查询昵称
   输出：passport 集合对象（见下方结构） */
function isCollectible(row) {
  if (!row) return false;
  if (row.kind === "custom" || row.landmark_id === "custom") return false;
  return LANDMARKS.some(function (lm) { return lm.id === row.landmark_id; });
}

function collect(rows, rawNick) {
  var nick = String(rawNick || "").trim();
  var key = nick.toLowerCase();
  var anonymous = !nick || nick === "匿名旅人";
  var stamps = new Map();          // landmark_id -> { lm, rows, count, firstDate, lastDate, firstTs, lastTs }
  var customCount = 0;
  var journey = Infinity;          // 启程日：该昵称全部足迹（含自由地点）最早时间

  (rows || []).forEach(function (row) {
    var rnick = String(row.nickname || "匿名旅人").trim();
    if (anonymous || rnick.toLowerCase() !== key) return;
    var t = new Date(row.visit_date || row.created_at).getTime();
    if (!isNaN(t) && t < journey) journey = t;
    if (row.kind === "custom" || row.landmark_id === "custom") { customCount += 1; return; }
    var lm = (window.LANDMARKS || []).find(function (x) { return x.id === row.landmark_id; });
    if (!lm) return;               // 未知地标不计章
    var rec = stamps.get(lm.id);
    if (!rec) {
      rec = { lm: lm, rows: [], count: 0, firstDate: "", lastDate: "", firstTs: Infinity, lastTs: -Infinity };
      stamps.set(lm.id, rec);
    }
    rec.rows.push(row);
    rec.count += 1;
    if (!isNaN(t)) {
      if (t < rec.firstTs) { rec.firstTs = t; rec.firstDate = row.visit_date || row.created_at; }
      if (t > rec.lastTs)  { rec.lastTs  = t; rec.lastDate  = row.visit_date || row.created_at; }
    }
  });

  // 每个地标内的留影按时间倒序（最新在前）
  stamps.forEach(function (rec) {
    rec.rows.sort(function (a, b) {
      return new Date(b.visit_date || b.created_at) - new Date(a.visit_date || a.created_at);
    });
  });

  var ordered = (window.LANDMARKS || []).map(function (lm) {
    return { lm: lm, rec: stamps.get(lm.id) || null, on: stamps.has(lm.id) };
  });
  var count = stamps.size, total = (window.LANDMARKS || []).length;
  var continents = {};             // { "亚洲": { got, total }, ... } 按 LANDMARKS 遍历统计
  var next = null;
  ordered.forEach(function (it) {
    var c = it.lm.continent || "其他";
    continents[c] = continents[c] || { got: 0, total: 0 };
    continents[c].total += 1;
    if (it.on) continents[c].got += 1;
    if (!it.on && !next) next = it.lm;   // 顺序第一枚未收集
  });

  return {
    nick: nick, anonymous: anonymous,
    count: count, total: total,
    percent: total ? Math.round((count / total) * 100) : 0,
    ordered: ordered,                   // 12 项，恒定顺序，直接喂给网格
    stamps: stamps,                     // Map<landmark_id, rec>
    continents: continents,
    customCount: customCount,
    next: next,                         // null 表示集满
    journeyDate: isFinite(journey) ? new Date(journey) : null
  };
}
```

**护照号（装饰）**：`passportNo(nick)` 用 FNV-1a 对 `nick.trim().toLowerCase()` 哈希后取 base36 前 6 位大写，拼成 `WF-XXXXXX`；仅视觉装饰，不参与任何逻辑，同一昵称永远得到同一编号。

### 3.4 验收对照数据（来自 `js/store.js` 的 `DEMO`）

| 昵称 | 地标足迹 | 应得印章 | 备注 |
| --- | --- | --- | --- |
| 阿柚 | great-wall、eiffel（另有 1 条 custom「学校后山观景台」） | **2 / 12**：长城「墙」、埃菲尔铁塔「塔」 | 最稳定的演示账号；大洲：亚洲 1/5、欧洲 1/3；`customCount = 1` |
| 周周 | forbidden-city | 1 / 12：故宫「宫」 | 可验证单章状态 |
| Kevin | fuji | 1 / 12：富士山「山」 | |
| 小满 | pyramids | 1 / 12：吉萨金字塔「塔」 | 与 No.08 重字「塔」的区分检查 |
| 老陈 | sydney | 1 / 12：悉尼歌剧院「帆」 | |
| 林一 | machu-picchu | 1 / 12：马丘比丘「城」 | |
| Ivy | santorini | 1 / 12：圣托里尼「海」 | |
| 匿名旅人 | colosseum | **不生成护照**（门页提示匿名不集章） | 验证匿名规则 |

> 未出现在 DEMO 中的 3 处地标：兵马俑 `terracotta`、泰姬陵 `taj-mahal`、自由女神像 `liberty`，正好用于现场「发布一条新打卡 → 新章入册」的演示。

### 3.5 共享模块 `window.WFStamp` API（`js/stamp.js`）

| 方法 | 作用 | 被谁使用 |
| --- | --- | --- |
| `WFStamp.isCollectible(row)` | 判断一条足迹是否可集章（地标且命中 12 地标） | `app.js`、`me.js`、`passport.js` |
| `WFStamp.collect(rows, nick)` | 生成护照派生对象（见 §3.3） | `passport.js`、`me.js`、`app.js` |
| `WFStamp.noOf(lm)` | `No.01`–`No.12` 编号（与图鉴 `atlas.js` 的 `noOf` 算法一致：数组 index + 1） | `passport.js` |
| `WFStamp.passportNo(nick)` | 装饰性护照号 `WF-XXXXXX` | `passport.js` |
| `WFStamp.fmtDate(value)` | `YYYY.MM.DD` 格式化（容错空值与非法日期） | `passport.js`、`app.js`、`me.js` |
| `WFStamp.sealHTML(lm, opts)` | 返回印章圆章 HTML 字符串（`opts { on, size, fresh }`），供网格、详情、首页提示条共用 | `passport.js`、`app.js`、`me.js` |
| `WFStamp.esc(str)` | HTML 转义（沿用各文件现有 `esc` 写法，避免重复踩 XSS） | 同上 |

> 模块不依赖 DOM 也能计算（除 `sealHTML`），纯函数可单独在控制台验证；不修改 `WFStore` / `WFAuth` 的既有接口。

### 3.6 边界与已知约束

1. **云端 `list()` 上限 600 条**（`js/store.js` 中 `.limit(600)`）：课程作业量级无影响；若未来数据量超过 600，较早的足迹可能读不到导致少章——本期接受，在 README「可扩展方向」里注明即可，不为此改数据层。
2. **同名即同册**：昵称不是强身份凭据，未登录的人用同一昵称打卡会算进该昵称的护照；这与站内 me / 关注 / 点赞的模型一致，答辩时可主动说明「课程演示按昵称归属，登录用户昵称锁定，后续可升级为 owner_id」。
3. **匿名足迹不可追溯**：未署名时发布的地标留影不计入任何护照，即使事后登录也不会自动归属到账号；发布成功提示条已做即时告知（文案见 §2.7），打卡表单登录后昵称锁定，正常路径不会踩坑。
4. **自定义地标字重复**：No.06 与 No.08 同为「塔」，已在 §2.3 用编号 + 名称 + 国家 + 旋转/色相微差区分；不要为此改动 `landmarks.js`。
5. **无印章图片资源**：全部用 CSS 绘制；若后续视觉想升级成手绘印章 PNG，按 `assets/stamps/<landmark_id>.png` 命名并保留 CSS 兜底，本期不做。
6. **测试数据依赖**：云端数据库若被清空，DEMO 昵称不存在，按 §5 的「真实发布」用例验收即可，不用强依赖演示数据。

---

## 4. 核心交互流程

### 流程 A：首次打开护照（未登录）

1. 用户从 rail「护照」进入 `passport.html`。
2. 页面初始化 `WFStore.init()` → `WFStore.list()`；此时无 `?nick=` 且 `WFAuth.user()` 为空 → 显示门页 `.pp-gate`。
3. 门页展示 12 格未点亮预览 + 快捷昵称（Top 6）。
4. 用户点快捷昵称「阿柚」或在输入框输入「阿柚」→ 提交。
5. `history.replaceState` 写入 `?nick=阿柚` → 渲染护照视图：持照人条「阿柚 · 启程 2026.06.21」、进度 `02 / 12`、长城与埃菲尔铁塔两格为朱砂实章且长城带 `×1`（无重复不显示徽标）、其余 10 格虚线空心；下一枚「故宫」；脚注「另有 1 张自由地点留影…」。
6. 用户点「登录 / 注册」→ `WFAuth.open("in")`；登录成功后 `auth.js afterSignIn()` 检测到当前在 `passport.html`：若 URL 没有 `?nick=`（从门页直接登录），执行 `location.replace("passport.html?nick=<登录昵称>")` 进入自己的护照；若 URL 已有 `?nick=`（如正在看阿柚），保持当前只读查看，登录昵称与 `?nick=` 不同时持照人条出现「回到我的护照 →」。

### 流程 B：已登录打开护照 / 查看他人护照

1. 已登录用户点 rail「护照」或用户菜单「我的护照」→ `passport.html`（或直接带 `?nick=`）。
2. 打开无 `?nick=` 的 `passport.html`：`auth.js` 初始化完成后 `afterSignIn()` 自动带 `?nick=<自己的昵称>` 跳到本页（配合 `passport.js` 的兜底：若 `WFAuth.user()` 存在且无 query，也能直接渲染自己的护照并 `replaceState`，不依赖强制刷新）。
3. 显示自己的护照，持照人条不显示「换一个人看」。
4. 若访问 `passport.html?nick=Kevin`：显示 Kevin 的 1/12 护照；若已登录且自己 ≠ Kevin → 持照人条显示「回到我的护照 →」；若未登录 → 显示「换一个人看」回到门页。
5. 退出登录（顶栏菜单退出）：`WFAuth.onChange` 触发 → 若当前页面仍是自己的 `?nick=`，`passport.js` 选择保留只读查看（不强制踢回门页），或回到门页均可；**建议保留只读查看**，避免页面闪跳（在 `passport.js` 的 `onChange(null)` 中只移除「回到我的护照」按钮并显示「换一个人看」即可）。

### 流程 C：打卡一个新地标 → 新章入册（核心高光链路）

1. 用户在首页/图鉴/任意入口进入打卡弹窗，选择「经典地标」中尚未集章的一处（如泰姬陵），已登录或填写昵称「阿柚」，上传照片/视频，提交。
2. `app.js` 的 `onSubmit()` 在 `WFStore.add()` **之前**，用当前 `state.rows` 计算 `before = WFStamp.collect(state.rows, nick)`，记下：
   - `nick`（trim 后；若空则记匿名）
   - `isLandmark = kind !== "custom" && WFStamp.isCollectible(payload)`
   - `wasCollected = before.stamps.has(landmark_id)`
   - `times = (wasCollected ? before.stamps.get(landmark_id).count : 0) + 1`
   - 存入 `state.freshStamp = { landmarkId, nick, anonymous, isLandmark, isNew: !anonymous && isLandmark && !wasCollected, times }`（字段名可自定，只要在 `closeCheckin` 后仍可读到，直到详情弹窗渲染完毕）。
3. 上传成功后 `refresh()` 刷新数据 → 滚动到精选并高亮新卡 → 220ms 后 `openDetail(newRow.id, true)`。
4. `openDetail` 展示详情弹窗时读取 `state.freshStamp`：
   - 新章：`#detailFresh` 标题改「发布完成 · 新章入册」；副文「泰姬陵「陵」已盖进 阿柚 的世界护照（3 / 12）」；旁边插入 `.pp-seal.pp-seal--mini` 小印章（落定动效 260ms）；右侧链接「翻开护照看看 →」`passport.html?nick=阿柚&stamp=taj-mahal`。若 `after.count === 12`，标题/副文切换为集满文案（§2.7）。
   - 同时 `state.justAdded` 清理逻辑保持不变；`openDetail` 关闭后可清空 `state.freshStamp`。
5. 用户点提示条链接 → 打开 `passport.html?nick=阿柚&stamp=taj-mahal`：
   - 页面渲染 12 格（新章当前已是 `on`，但先以 `is-fresh` 隐藏/虚线态呈现）→ 350ms 后滚到泰姬陵格 → 执行落章动画（§2.5）→ 顶部 ribbon「新章入册 · 泰姬陵「陵」」→ `replaceState` 清掉 `stamp` 参数。
6. 若此时正好 12/12：落章完成后 900ms 弹出 `#ppFinish` 集满证书弹层。
7. 用户关闭弹层，进度卡、大洲统计、纸面 `COMPLETE 12/12` 同步为最终状态。

> 如果用户不点链接，直接关掉详情弹窗：章已由数据派生，之后任何时候打开护照，泰姬陵格都已是已收集状态（只是没有「刚盖章」动画，完全正确）。

### 流程 D：重复打卡已集章的地标

1. 例如「阿柚」再次打卡长城（`great-wall` 已在册）。`state.freshStamp.isNew = false`，`times = 2`。
2. 发布成功后详情弹窗的提示条：标题「发布完成」，副文「长城 早已在你的护照里（第 2 次留影）」，链接「翻开护照看看 →」且 **URL 不带 `stamp`**。
3. 打开护照：长城格保持已点亮，右上角出现 `×2`，格内「首次盖章」仍是第一次的日期；点击长城格打开印章详情：显示「首次盖章 … · 最近一次 … · 共打卡 2 次」，下方列出 2 条留影（新的一条在前）。进度仍为 2/12，不增长。

### 流程 E：打卡自由地点（`kind = "custom"`）

1. 选择「我的地点」发布成功。
2. `isLandmark = false` → `state.freshStamp.isNew = false`，走现有默认提示条文案：「发布完成 / 你的这张留影已经钉在地图上了」。
3. 护照页中：自由地点不占格、不计章；`customCount` 加 1，脚注显示「另有 N 张自由地点留影，不算印章，但都收在你的足迹地图里。」→ `me.html?nick=`。若该用户从未打过地标，护照显示 0/12 + 「下一枚：…」+ 引导句（§2.7）。

### 流程 F：未登录且昵称留空（匿名）打卡地标

1. 打卡表单昵称留空（或填「匿名旅人」）→ 提交成功，存储昵称为 `匿名旅人`。
2. `state.freshStamp.anonymous = true` → 提示条：标题「发布完成 · 未署名的留影不入章」，副文「写上昵称再来打卡，就能把这一处盖进世界护照」，链接「翻开世界护照 →」`passport.html`。
3. 若之后在门页输入「匿名旅人」→ 不发请求渲染空护照，门页直接给出匿名提示文案；如果他人用任意昵称查护照，也永远看不到这条匿名足迹的章。

### 流程 G：印章详情、12 格跳转、删除回退

- **点已收集印章** → `#ppModal`：封面 + 印章 + `首次盖章 / 最近一次 / 共 n 次` + 留影列表（最多 3 条；超过则显示「还有 n 张 → 我的足迹」）+ `再留一张`（`index.html?lm=<id>#checkin`）/ `去图鉴`（`landmarks.html?lm=<id>`）。
- **点未收集印章** → 同弹层：封面 + 「这枚章还在等你」+ 地标介绍 `desc`（可加上 `spot` / `best` 小字，复用图鉴信息）+ 主按钮 `去这里盖章 →`（`index.html?lm=<id>#checkin`）。
- **删除最后一条足迹**（在首页/足迹墙/我的足迹删除）→ 下次打开或刷新护照时，该地标不再出现在 `stamps` 中 → 自动回到未点亮、进度减 1、下一枚推荐回退到它；无需任何清理逻辑。
- **集满后**：进度卡显示「集章完成 · 12 / 12」+ 「查看完成纪念」文字按钮，可再次打开 `#ppFinish`。

---

## 5. 验收标准（可勾选清单）

### 5.1 数据与规则

- [ ] 打开任意昵称的护照，已收集印章数 = 该昵称 `footprints` 中命中 12 个地标 id 的**不同 `landmark_id` 数量**；与 `me.html?nick=` 时间线中的「经典地标」条数对照：去重后一致。
- [ ] 同一地标重复打卡 2 次：印章只点亮 1 枚，格上显示 `×2`，进度只加 1；印章详情显示「共打卡 2 次」并列出 2 条留影（最新在前）。
- [ ] 自由地点（`kind === "custom"`，含带坐标与不带坐标）不占格、不计进度，只增加脚注中的自由地点留影张数；没有自由地点时脚注隐藏。
- [ ] 昵称匹配不区分大小写与首尾空格：`Kevin` / `kevin` / ` Kevin ` 查看到同一本护照。
- [ ] 「匿名旅人」不生成护照，门页给出匿名提示；任何人的护照都不包含匿名足迹的章。
- [ ] 删除某地标的唯一一条足迹后刷新护照：该章回到未点亮，`count` 与进度同步减 1；若该地标还有重复留影，则仍点亮且 `×N` 减 1。
- [ ] 12 格恒定按 `LANDMARKS` 顺序（No.01 长城 → No.12 悉尼歌剧院）渲染，缺失/未知的 `landmark_id`（可手工在控制台构造一条）既不计章也不报错。
- [ ] 本地模式（未配置 Supabase 或清理配置）与云端模式（已配置）下，同一昵称得到一致结果；`modeBadge` 正确显示；护照页除 `list()` 外没有多余云端请求。
- [ ] 不改动 `js/store.js`、`data/landmarks.js`、`supabase/schema.sql`；`git diff` 中无新增数据表/字段/本地存储键。

### 5.2 页面与视觉

- [ ] `passport.html` 在 1440px、1024px、768px、390px、360px 宽度下均无横向滚动、无底栏遮挡正文、无文字溢出/截断。
- [ ] 桌面端 4×3 网格、≤1023px 3×4 网格；印章尺寸、间距符合 §2.3；纸张容器 `.pp-paper` 在深色页面中与全站风格协调且对比清晰。
- [ ] 已收集：朱砂圆章（实线外环 + 虚线内环）、No.、名称、国家与首次日期齐全；未收集：虚线环 + 空心字 + 名称 + 「未盖章 · 去盖章 →」；无需点开即可区分两种状态。
- [ ] No.06 吉萨金字塔与 No.08 埃菲尔铁塔两个「塔」字章在网格中可通过 No.、名称、国家明确区分，不混淆。
- [ ] 进度卡：大数字、百分比、进度条宽度、`还差 n 枚`、大洲 chips 与数据一致；`role="progressbar"` 属性正确；集满时文案与下一枚区域切换为完成态。
- [ ] 12/12 后纸面出现 `COMPLETE 12/12` 钢印，进度卡可再次打开集满弹层；不足 12 时不存在该钢印。
- [ ] 门页：未登录且无 `?nick=` 时显示门页；输入不存在的昵称 → 空状态文案 + 「去盖第一枚章」+ 「换一个昵称」均可用；空状态不会出现 `NaN`、`undefined`、`Invalid Date`。
- [ ] 页脚、导航高亮（`护照`）、浏览器标题、`meta description`、favicon 与其他六页一致；页面无新增外链图片、字体或第三方脚本。

### 5.3 入口与链路

- [ ] 6 个现有页面（index / wall / landmarks / me / follows / about）与 `passport.html` 的 rail 中都有「护照」入口，位置在「图鉴」与「我的」之间；在 `passport.html` 上高亮 `is-active`。
- [ ] ≤1023px 底栏能看到「护照」且图标文字不换行、不重叠；`我的` 仍由右侧头像进入。
- [ ] 登录后：用户下拉菜单出现「我的护照」→ 打开的是自己的 `?nick=` 护照；直接访问裸 `passport.html` 会落到自己的护照。
- [ ] `me.html?nick=阿柚`：统计条下方出现护照摘要卡「世界护照 · 已集 2 / 12 枚」+ 小印章 + 进度条；点击进入 `passport.html?nick=阿柚`。没有任何地标章的昵称显示「还没盖章」且入口仍可用。
- [ ] 首页发布一条**新地标**打卡后：详情弹窗顶部提示条显示「发布完成 · 新章入册」+ 地标名 + 印章字 + `(x / 12)` + 小印章，点击「翻开护照看看 →」进入带 `?stamp=` 的护照页并播放落章动画。
- [ ] 再次发布同一地标：提示条显示「第 n 次留影」且链接不带 `stamp`，进入护照不重播动画、对应格显示 `×n`。
- [ ] 发布自由地点 / 匿名地标：提示条分别走各自文案分支，不出现「新章入册」。
- [ ] 未登录点门页「登录 / 注册」→ 登录成功后自动进入自己的护照；退出登录后页面不报错。

### 5.4 动效与可访问性

- [ ] `?stamp=<id>` 进入：只对目标章播放一次落章动画（滚动 → 虚线态 → 落章 → 光晕 → ribbon），总时长 < 1.3s；随后 URL 中的 `stamp` 被清除，刷新页面不重播。
- [ ] `?stamp=` 携带无效 id，或该昵称根本没有这枚章时：不滚动、不动画、不报错，正常展示。
- [ ] 12/12 新章入册后弹出集满弹层：Esc、点遮罩、× 都能关闭；焦点关闭后回到触发元素（或合理的可聚焦元素）。
- [ ] 系统开启「减少动态效果」（`prefers-reduced-motion: reduce`）时：无滚动动画、无缩放/光晕/数字滚动，所有内容以最终态直接可见，弹层仍可正常使用。
- [ ] 键盘：Tab 可依次聚焦 12 个印章格，Enter/Space 打开印章详情；`:focus-visible` 有可见描边；弹层内 Esc 可关。
- [ ] 读屏：网格每格 `aria-label` 包含「地名 + 已/未收集 + 首次日期 + 打卡次数」；进度条有 `aria-valuenow`；装饰性封面有 `aria-hidden="true"`。
- [ ] 对比度抽查：纸面墨字、朱砂印字、深色进度卡文字均清晰可读；状态不只靠颜色区分。

### 5.5 回归检查（改完后顺手确认没碰坏）

- [ ] 首页地图、打卡弹窗、视频发布、发布完成高亮与详情弹窗、评论/点赞/收藏/删除均正常（尤其 `openDetail(id, true)` 的既有「发布完成」样式不塌）。
- [ ] 图鉴页 12 张卡片、详情弹窗、`landmarks.html?lm=fuji`、去打卡按钮正常。
- [ ] `me.html` 的统计、地图、时间线、灯箱、关注按钮正常；摘要卡不挤占原布局、空状态不受影响。
- [ ] 登录 / 注册 / 退出 / 本地模式账号 / 云端账号各走一遍，顶栏用户菜单与 rail 显示正常。
- [ ] `follows.html`、`about.html` 仅新增一个 rail 项，其余无变化；移动端底栏各页一致。

### 5.6 答辩现场 2 分钟演示脚本（验收时照走一遍）

1. （本地模式，已 seed 数据）打开首页 → 点 rail「护照」→ 门页点快捷昵称「阿柚」→ 展示 **2 / 12** 护照：两枚朱砂章（长城、埃菲尔铁塔）+ 十格虚线未点亮 + 下一枚「故宫」+ 自由地点脚注。
2. 点未点亮的「故宫」→ 印章详情 → 点「去这里盖章」→ 直接带着 `?lm=forbidden-city` 进打卡弹窗；登录「阿柚」账号（或填昵称阿柚），上传一张照片发布。
3. 详情弹窗顶部出现「发布完成 · 新章入册：故宫『宫』已盖进 阿柚 的世界护照（3 / 12）」→ 点击「翻开护照看看 →」。
4. 护照页自动滚到故宫格，播放落章动画 + ribbon「新章入册 · 故宫『宫』」，进度条走到 3/12（亚洲 2/5）→ 五秒内讲完「数据零改动、按 landmark_id 派生、云端本地通用」。
5. 返回首页再打卡一次长城（同昵称）→ 提示条「早已在你的护照里（第 2 次留影）」→ 护照里长城显示 `×2`，进度仍是 3/12；点开详情看到 2 条留影。
6. 收尾：切换手机宽度展示 3 列网格与底栏「护照」入口；如有时间，打开 `me.html?nick=阿柚` 展示护照摘要卡这一入口。

---

## 6. 实施顺序与工作量估计

**排序原则**：先内核（纯函数）→ 再页面 → 再入口 → 再链路与动效 → 最后打磨与回归。入口放在护照页可正常打开之后接入，避免中途出现指向空页面的导航。以下为单人前端估算（含自测，不含重新出视觉稿）。

| 阶段 | 内容 | 主要产出 | 预估工时 | 优先级 | 完成标志（Exit Criteria） |
| --- | --- | --- | --- | --- | --- |
| **M1 数据内核** | 写 `js/stamp.js`：`isCollectible / collect / noOf / passportNo / fmtDate / sealHTML / esc` | 共享模块（无页面改动） | 1.5h | P0 | 在控制台喂入 DEMO：`WFStamp.collect(DEMO,"阿柚")` → count=2（great-wall、eiffel，customCount=1）；周周 → 1；`匿名旅人` → anonymous=true、count=0；重复行 count=2 但 size 不变 |
| **M2 护照页骨架与视觉** | `passport.html` + `css/passport.css` + `js/passport.js` 只读逻辑：门页、快捷昵称、`?nick=` 渲染、封面、持照人条、进度卡、纸面 12 格、未点亮、自由地点脚注、空状态 / 匿名提示 / 加载失败重试 | 可独立访问的护照页 | 6h | P0 | `passport.html?nick=阿柚` 正确显示 2/12（长城、埃菲尔铁塔点亮，其余 10 格未点亮）；门页、空昵称、匿名、0 章有脚注等状态齐全；1440px 与 390px 无破版 |
| **M3 全站入口** | 7 个页面 rail 加「护照」；`auth.js` 用户菜单「我的护照」+ `afterSignIn` 支持 `passport.html`；`me.html` 护照摘要卡（`js/me.js` + `css/me.css`）；`index.html` 引入 `js/stamp.js` | 入口全通 | 1.5h | P0 | 从任一页 1 次点击可进护照；已登录裸开 `passport.html` 自动落到自己的 `?nick=`；`me.html?nick=阿柚` 显示「世界护照 · 已集 2 / 12 枚」并跳转正确 |
| **M4 集章链路与动效** | `js/app.js` 发布成功四分支（新章 / 重复 / 自由地点 / 匿名）+ 小印章 + 链接；`passport.js` 的 `?stamp=` 落章动画、ribbon、清 URL、12/12 弹层与钢印 | 核心高光链路 | 3h | P0 | 按 §5.6 答辩脚本第 1–5 步一次走通；无效 `stamp`、重复打卡、自由地点、匿名四个分支均正确；reduced-motion 下直接呈现最终态 |
| **M5 详情弹层与打磨** | `#ppModal` 印章详情（已收集留影列表 / 未收集去盖章）；重复 `×N` 详情；键盘与读屏细节、focus 回归、响应式微调 | 完整交付态 | 2.5h | P1 | §5.4 全部勾选；Tab 可遍历 12 格并回车打开；Esc 关闭且焦点回到原格 |
| **M6 回归与验收** | 按 §5.5 回归 6 页；本地模式 + 云端模式各过一遍；完整走 2 遍答辩脚本 | 验收记录 | 1.5h | P0 | §5 清单全部勾选，或只剩明确记录的 P2 项 |

**汇总**

- **P0（M1–M4 + M6）≈ 13.5 小时**（约 1.5–2 个工作日）：已是一个能讲、能演、能验收的完整亮点。
- **P0 + P1（含 M5）≈ 16 小时**（约 2 个工作日）：交付完整形态。
- **P2 可选（不做不影响答辩主线）**：

| P2 项 | 内容 | 预估 |
| --- | --- | --- |
| 集章纪念海报 | Canvas 把 12 枚印章 + 昵称 + 日期排成竖版长图，支持下载 / 截图 | 2–3h |
| 图鉴「已收集」标识 | `landmarks.html` 卡片/详情显示当前身份是否已盖章 | 1h |
| 他人护照入口 | 足迹墙、关注列表的昵称旁加「看护照」 | 1h |
| 手绘印章贴图 | 用 PNG 替换 CSS 章（保留 CSS 兜底） | 1.5h |

**如果时间被压缩到 1 天**：M1 → M2（可先不做集满弹层与详情弹层）→ M3 的 rail + 用户菜单 → M4 的提示条文案与 `?stamp=` 落章动画。**详情弹层、集满弹层、`me.html` 摘要卡可以顺延，但 `?stamp=` 的落章动画不要砍**——它是答辩现场最容易让评委记住的 0.5 秒。

---

## 7. 文件命名与改动清单

### 7.1 新增文件

| 路径 | 作用 | 说明 |
| --- | --- | --- |
| `passport.html` | 世界护照页 | 复用 `style.css` / `shell.css` / `auth.css` 与站点外壳（rail + 顶栏 + 页脚）；`<title>我的世界护照 · 世界足迹</title>`；**不引 Leaflet**（本页无地图） |
| `css/passport.css` | 护照页全部专属样式 + 共享印章组件 `.pp-seal` | 所有选择器以 `pp-` 前缀；仅定义本页与印章所需，不改全局变量 |
| `js/stamp.js` | 共享集章模块 `window.WFStamp` | 纯派生逻辑 + 印章 HTML 生成；不绑 `DOMContentLoaded`、不发起请求，可在 `passport.js`、`app.js`、`me.js` 中复用 |
| `js/passport.js` | 护照页控制器 | 门页交互、读 `?nick=` / `?stamp=`、渲染、印章详情弹层、集满弹层、落章动画；沿用 `me.js` 的 IIFE + `"use strict"` 风格 |
| `docs/世界护照-PRD.md` | 本文档 | 需求与验收依据 |

`passport.html` 资源引用顺序（放在 `</body>` 前）：

```html
<link rel="stylesheet" href="css/style.css" />
<link rel="stylesheet" href="css/shell.css" />
<link rel="stylesheet" href="css/auth.css" />
<link rel="stylesheet" href="css/passport.css" />

<!-- body 末尾 -->
<script src="assets/vendor/supabase.js"></script>
<script src="js/config.js"></script>
<script src="data/landmarks.js"></script>
<script src="js/store.js"></script>
<script src="js/auth.js"></script>
<script src="js/site.js"></script>
<script src="js/stamp.js"></script>
<script src="js/passport.js"></script>
```

`index.html`：在 `js/app.js` 之前加 `<script src="js/stamp.js"></script>`。
`me.html`：在 `js/me.js` 之前加 `<script src="js/stamp.js"></script>`。

### 7.2 需要修改的现有文件

| 文件 | 改动 | 说明 |
| --- | --- | --- |
| `index.html` | ① `.rail-nav` 新增「护照」项（图鉴与我的之间）；② 引入 `js/stamp.js`；③ `#detailFresh` 内部拆出可写入的 `strong` / `em` 与一个插入小印章、链接的容器（保留现有 class 与 `freshIn` 动画） | 约 15 行 |
| `wall.html`、`landmarks.html`、`me.html`、`follows.html`、`about.html` | 仅 `.rail-nav` 新增同一段「护照」项（`me.html` 额外引入 `js/stamp.js`） | 每页约 8 行 |
| `js/auth.js` | ① `syncUI()` 用户下拉菜单在「我的足迹」后加「我的护照」→ `passport.html?nick=<encodeURIComponent(session.nickname)>`；② `afterSignIn()` 增加对 `passport.html` 的处理：若路径是 `passport.html` 且 URL 无 `?nick=`，则 `location.replace("passport.html?nick=" + encodeURIComponent(nick))`；若已有 `?nick=`（用户在查看他人护照），保持不动 | 约 12 行；不改登录/注册主流程 |
| `js/app.js` | ① `onSubmit()` 在 `WFStore.add()` 前用 `WFStamp.collect(state.rows, nick)` 记录 `state.freshStamp`（见 §4-C）；② `openDetail(id, fresh)` 中按 `state.freshStamp` 切换 `#detailFresh` 四分支文案、插入 `WFStamp.sealHTML(...)` 小印章与链接；③ 关闭详情时清空 `state.freshStamp` | 约 50–70 行；不碰上传、压缩、视频逻辑 |
| `js/me.js` + `css/me.css` | 在 `renderProfile()` 后调用 `renderPassportCard()`：用 `WFStamp.collect(state.view, state.nick)` 生成摘要卡，插到 `.me-stats` 之后；`css/me.css` 增加 `.me-passport-card` 样式（约 60 行） | 若时间紧，可把摘要卡顺延到 P1 |
| `css/shell.css` | 默认不改；仅当 1366×768 以下矮屏出现 rail 溢出时，补一条 `@media (max-height: 680px)` 收紧 `.rail-nav` 间距或允许 `.rail` 纵向滚动 | 可选，约 6 行 |
| `README.md` | 可选：功能清单与目录结构补「世界护照」一段 | P2，不影响验收 |

### 7.3 明确不动的文件

`js/store.js`、`js/map.js`、`js/wall.js`、`js/atlas.js`、`js/follows.js`、`js/site.js`、`data/landmarks.js`、`supabase/schema.sql`、`css/style.css`、`css/auth.css`、`css/atlas.css`、`css/follows.css`、`css/about.css`、`assets/vendor/*`。

### 7.4 命名约定速查

| 类别 | 约定 |
| --- | --- |
| 页面文件名 | `passport.html`（与 `wall.html` / `me.html` / `about.html` 同级同风格，不用 `my-passport.html`） |
| CSS 文件 / 类前缀 | `css/passport.css`；统一 `pp-` 前缀：`pp-hero`、`pp-cover`、`pp-holder`、`pp-progress`、`pp-bar`、`pp-paper`、`pp-grid`、`pp-stamp`、`pp-seal`（尺寸修饰 `pp-seal--mini` 44px / `--sm` 68px / 默认 88px）、`pp-modal`、`pp-finish`、`pp-gate`、`pp-footnote`、`pp-ribbon` |
| 状态类 / 属性 | 印章格：`data-stamp="<landmark_id>"`、`data-state="on\|off"`；刚入册 `is-fresh`；集满 `.pp-paper.is-complete`；查看他人 `is-other` |
| JS 文件名 / 全局名 | `js/stamp.js` → `window.WFStamp`；`js/passport.js` → 页面控制器（不挂全局，或在调试需要时挂 `window.WFPassport`） |
| 关键 id（供测试与动效定位） | `ppGate`、`ppGateForm`、`ppGateInput`、`ppGateQuick`、`ppView`、`ppCover`、`ppNickname`、`ppJourney`、`ppPassportNo`、`ppHolderAction`、`ppCount`、`ppPercent`、`ppBarFill`、`ppContinents`、`ppNext`、`ppNextLink`、`ppPaper`、`ppGrid`、`ppFootnote`、`ppFootnoteCount`、`ppModal`、`ppModalBody`、`ppFinish`、`toastStack` |
| URL 参数 | `passport.html?nick=<encodeURIComponent(nick)>`；附加 `&stamp=<landmark_id>` 仅用于一次性触发落章动画，动画开始后 `history.replaceState` 移除 `stamp`，保留 `nick`；打卡深链复用 `index.html?lm=<id>#checkin` |
| 存储 | 不新增 localStorage key；复用 `wf_nickname` 与 Supabase 登录态；`stamp` 只走 URL，不写持久状态 |
| localStorage / 数据表 | 不新增任何表、字段、RPC、Bucket 对象；`supabase/schema.sql` 保持原样 |

### 7.5 给前端 / 视觉的开工顺序

1. 前端：先写 `js/stamp.js`（M1），用浏览器控制台按 §3.4 的数据核对一遍，再动页面。
2. 视觉与前端可并行：视觉按 §2.4 出纸面与印章的视觉稿或直接给 CSS 变量/尺寸确认；前端按 §2.2 搭壳与网格。
3. 依次完成 M2 → M3 → M4 → M5 → M6，每完成一个里程碑按对应 Exit Criteria 自测一次，最后照 §5 清单逐项勾选。

---

## 8. 已定决策速览（避免反复确认）

- 新页面：`passport.html`；导航名「护照」；用户菜单名「我的护照」；页面 H1「你的世界护照 / XXX 的世界护照」。
- 入口 4 个 P0：全站 rail、用户下拉菜单、`me.html` 护照摘要卡、首页发布完成提示条；图鉴已收集标识为 P2。
- 登录：看护照不强制登录；登录只负责「自动翻开自己的护照 + 打卡昵称锁定」；匿名旅人不集章、不可查护照。
- 自由地点不算章；同一地标多打只显示 `×N`，不增章、不重复盖章；删除足迹后印章实时回退。
- 数据：零新表、零新字段、零新 localStorage key；一次 `WFStore.list()` 派生；本地/云端不写 mode 分支。
- 12 格顺序与图鉴 No.01–No.12 一致；`塔` 重字用编号 + 地名 + 国家 + 旋转/色相微差区分，不改 `landmarks.js`。
- 视觉一句话：**深色站点里摊开一张米白护照纸，上面落满朱砂汉字章，没盖的章是虚线空心字。**
- 工期：P0 ≈ 13.5h，P0+P1 ≈ 16h；时间被压缩到 1 天时必须保留「新章提示条 + `?stamp=` 落章动画 + 12 格进度」。