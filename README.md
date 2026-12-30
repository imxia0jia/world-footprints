# 世界足迹 · World Footprints · 世界留言簿

> **一本会生长的《世界留言簿》**：在地图上钉下你的足迹，把地标盖成 36 枚汉字印章，和互相关注的旅人聊下一站。

一个「世界打卡」网站：在地图上点亮你去过的地标，也可以随手记录**属于自己的地方**——
外婆家后面的稻田、学校后山的小亭子、某个只有你知道的街角。上传照片、写下此刻的心情，
所有人都能看到、能评论。

> 课程作业项目 / 原生 HTML + CSS + JavaScript 实现，无框架、无构建工具。
> 现在是十六页面结构：**首页（地图 + 精选）**、**足迹墙（像群聊一样的动态流）**、
> **地标图鉴**、**我的足迹**、**关注列表**、**关于页（由来与初心）**、
> **世界护照**、**旅人私信**、**世界攻略**、**单站攻略页（v3.8）**、**2026 旅人年鉴**、**站长后台（仅管理员，v2.9）**、
> **2027 世界跨年接力（v3.1）**、**印章工坊（v3.2）**、**世界之最专题页（v3.33）**、**地标冷知识专题页（v3.34）**；
> 外壳参考抖音：左侧一条竖排导航 + 顶栏搜索，中间才是内容，窄屏自动变成底部标签栏。
>
> **v2「最强版」新增**（详见下文「v2 最强版」一节）：世界护照（36 枚汉字印章）、好友私信（互关才能聊）、
> 此刻世界滚动条、个人足迹路线连线 + 六大洲点亮、旅人称号 + 集章海报，以及「世界留言簿」全站概念包装；
> **v2.5 / v2.6 追加**：已读秒回、首页「N 位旅人在线」、地标扩容至 36 座、世界攻略 + 行程拼盘；
> **v2.7 / v2.8 追加**：2026 旅人年鉴（七章年度报告 + 海报）、首页「世界节日」祝福与提醒（15 地区 + 贺卡）。
> **v2.9 追加**：站长后台（`admin.html`，仅管理员；概览 6 卡 + 足迹 / 评论 / 用户管理 + 删除确认弹层；`admins` / `is_admin()` / RLS / RPC 已就绪）。
> **v3.0 追加**：**我的足迹 · 秒开优化**（`me.html` / `js/me.js` / `css/me.css` / `js/store.js`）：缓存先画（10 分钟内只读缓存秒出结果）→ 云端原地刷新；无缓存立刻显示加载态（填好昵称 + 旋转环 + 说明），失败显示「还没读出来 + 再试一次」不再误报「没有找到」；5 个云端读并行（看自己/未登录时跳过 follows/profiles，只发 3 个）；`cloudRead` 首轮 18s、后续 12s，并给查询接上 abortSignal + 关掉 supabase SDK 内置重试（断网 3–4s 就进入出错态，不再 20s+）；全站 11 个页面外部 `<script>` 统一加 `defer`（并行下载、不再逐个串行阻塞，弱网首屏快一大截）。
> **跨年接力（v3.1 上线，v3.16 扩为 36 站）**：**2027 世界跨年接力**（`newyear.html` / `js/newyear.js` / `data/newyear.js` / `css/newyear.css`）：36 座地标按真实时区依次点亮（首站米尔福德峡湾 UTC+13，北京 2026-12-31 19:00 → 末站波拉波拉 UTC−10，北京 2027-01-01 18:00，首尾横跨 **23 小时**、6 个大洲 30 国）；倒计时 / 直播 / 回放 / 淡季四态 +「试演一遍 · 23 小时压缩成 10 秒」+ 淡季各地实时时钟；入口：主导航「跨年接力」（v3.16 注入，rail 9 项）、首页 hero 常驻按钮、首页节日条跨年窗口（12-20~12-31、01-01~01-06）及元旦当天「看 2027 跨年接力 →」、全站页脚「跨年接力」；纯前端、零新表、零新请求。（v3.1 初始为 24 站 / 18 小时，首盏悉尼歌剧院 → 末盏大峡谷，历史快照见 `docs/世界跨年接力-v3.1.md`。）
> **v3.2 追加**：**印章工坊**（`seal.html` / `css/seal.css` / `js/seal.js`）：把世界护照里的 36 枚汉字印章变成一副活字——从章盘挑 2–7 枚（可重复，如「塔塔」）落进米白印面，每选一枚即时列出它来自哪座地标（「塔」= 吉萨金字塔 / 埃菲尔铁塔）；可生成 **1080×1080 方形** 或 **750×1334 竖版** 朱砂印章海报（纯 Canvas 离线绘制、弹层预览 / 下载 PNG / 系统分享）；`seal.html?seal=山海` 深链直接还原、`passport.html?seal=山海` 自动跳转，复制分享链接一键发给朋友；护照页操作区新增「玩印章 · 拼一句 →」入口，全站页脚增加「印章工坊」（不新增 rail 主导航项）；纯前端、不读不写任何数据、不影响护照集章进度。
> **v3.3 追加**：**给下一位旅人的便签**（`js/notes.js` / `css/notes.css` 接入 `landmarks.html` / `index.html` / `js/app.js` / `js/me.js` / `me.html`）：零后端，把已有足迹的「那句话」派生为每个地标的「前人便签叠」——图鉴详情新增「前人便签 · 留给下一位旅人的话」区块（默认显示最新一张，点「翻一张」洗牌翻看不重复，单张置灰，空态「你可以是第一个」带「去这里留一句 →」）；一键「存成便签卡」生成 1080×1440 米白便签 + 朱砂印章 Canvas 海报（弹层预览 / 下载 `前人便签-{地标}-{YYYYMMDD}.png` / 系统分享 / 新窗口，Esc 与遮罩关闭并归还焦点）；首页打卡表单「此刻的感受」下加提示「这句话会作为『便签』留在图鉴里」，发布完成提示条新增「已留给下一位：「…」 · 去图鉴翻翻 →」；我的足迹时间线给带留言的经典地标足迹加「便签 · 留给下一位」小标；不新增表 / 字段 / 请求，自由地点不计入。
> **v3.4 追加**：**足迹盲盒 · 抽一张陌生人的车票**（`js/blindbox.js` / `css/blindbox.css` 接入 `index.html` / `js/app.js`）：零后端，首页今日一景之后新增登机牌式窄卡，从已有 `footprints` 的经典地标足迹里随机抽一张陌生人车票（留影 / 回退封面 + 地标名 + 心情 + 那句话 +「第 N 位到达这里的人」+ 车票号 `WF · No.xxxx`）；「换一张」同一轮不重复，抽完提示「今天的陌生人都看完了」可去足迹墙或「再抽一轮」；「去这里打卡 →」登录态直达 `?lm=` 预选弹窗、「看攻略 →」直达攻略页；无可用足迹整块隐藏；纯前端、不新增页面 / 导航项 / 数据表 / 请求。
> **v3.5 追加**：**世界邮票 · 把走过的路寄给世界**（`js/worldstamp.js` / `css/worldstamp.css` 接入 `index.html` / `me.html` / `passport.html` / `js/app.js` / `js/me.js` / `js/passport.js`）：零后端，把每次留影画成 720×860 Canvas 方形邮票——面值 = 心情（平静 2 / 开心 4 / 自由 6 / 想念 8 / 震撼 12 / 疲惫 20）、地标印章、地名、日期、编号 `WF-年-四位`、经纬度邮戳与透明齿孔边；发布完成横幅「领取这张邮票 →」、我的足迹地图下方与护照页 36 格下方各一组「我的邮票」邮票架（默认 12 枚 + 展开全部）；弹层可下载 `wf-stamp-{id}.png`、支持系统分享；视频取封面、长地标名自适应不溢出；不新增页面 / 导航项 / 数据表 / 请求。
> **v3.6 追加**：**那年今日 · 给一年后的自己**（`js/timeletter.js` / `css/timeletter.css` 接入 `index.html` / `me.html` / `js/app.js` / `js/me.js`）：零后端，首页「今日一景」下方新增一张窄卡，按本地日历月/日匹配已有足迹的 `visit_date` 展示「那年今日」（多条可「换一封回忆」），无匹配显示「今天还没有人留言；把今天留给 2027 年的自己。」；可写一封 ≤80 字的时间信，只存本机 `localStorage`（`wf_time_letters_v1`，界面明示清空缓存会丢失），满 365 天到期当天解锁并盖「时间邮戳」，可读信并下载 900×1200 时间信笺 PNG；`me.html` 顶部新增「我与过去的自己」两栏卡（只看自己的那年今日 + 本机寄出的信）；封存期不显示正文、清空缓存空态文案完整；不新增页面 / 导航项 / 数据表 / 请求。
> **v3.7 追加（第 1 步）**：**世界攻略 · 先选大洲，再按国家读**（改 `guides.html` / `js/guides.js` / `css/guides.css`）：`guides.html` 默认变为 6 张「大洲入口卡」+ 36 份攻略总目录；点某洲进入 `guides.html?c=asia` 这类大洲页，正文按国家分组（多国地标用卡片网格、单国收进两列横版橱窗，顶部国家 chips 可跳转），hero / 统计 / 搜索框 / 行程拼盘都随本洲收窄；`guides.html?c=all` 保留 36 张卡片全部索引；`#<id>` 深链、Esc 关闭焦点归还与 `?c=` 参数全兼容；不新增页面 / 导航项 / 数据表 / 请求。
> **v3.8 追加（第 2 步）**：**单站攻略页 `guide.html?lm=<id>`**（新增 `guide.html` / `css/guide.css` / `js/guide.js`，外加 `sitemap.xml` / `robots.txt`）——每座地标一份可单独分享、可被搜索收录的攻略页：面包屑 hero + 4:5 封面 + 3 项速览 + 吸顶 6 章导航（怎么去 / 亮点玩法 / 实用贴士 / 怎么拍 / 推荐路线 / 顺路去）+ 左侧 6 张章节卡 + sticky 档案 / 接着排侧栏 + 同洲上一站 / 下一站 + 同国优先的相关 4 卡 + 一键复制本页链接 + `TouristAttraction` / `BreadcrumbList` JSON-LD；大洲页卡片主按钮、36 份总目录、拼盘步骤、弹层「打开完整攻略页 →」以及首页 / 图鉴 / 盲盒 / 年鉴的「看攻略」全部迁到新页面，卡片右上角「速览」与旧 `guides.html#<id>` 深链继续兼容打开弹层；无 `?lm=` / 无效 id 有空态与 `noindex,follow`；`sitemap.xml` 收录 39 个地址（含 36 个单站页），`robots.txt` 指向 sitemap。
> **v3.9 追加**：**单站攻略分享海报**（新增 `js/guideposter.js`，接入 `guide.html` / `js/guide.js` / `css/guide.css`）——36 座地标每站可生成一张 **1080×1440 Canvas 攻略海报**（封面 / 品牌与 `GUIDE No.xx / 36` 胶囊 / 地标印章 / 大标题 + 英文斜体 + 金色 hook / 建议天数·最佳季节·图鉴机位 3 项速览 / 6 张摘要卡 01 怎么去·02 亮点玩法·03 实用贴士·04 怎么拍·05 推荐路线·06 顺路去 / 公开网址页脚）；单站页 hero「去这里打卡」后与文末各新增「生成攻略海报」按钮，弹层 `#gqPosterModal` 预览并可**下载 PNG**（`世界攻略-<地名>.png`）、**系统分享**（环境支持时显示）、**复制本页链接**（2.2 秒「已复制 ✓」）；Esc / 遮罩 / 关闭按钮关闭并归还焦点，390 窄屏单栏可滚动；纯前端 Canvas、零新表、零新请求，不改旧攻略弹层。
> **v3.10 追加**：**同路人 · 双色平行地图 + 同路人证书**（新增 `js/parallel.js` / `css/parallel.css`，接入 `passport.html` / `js/passport.js` / `follows.html` / `js/follows.js`）——护照页看别人时 `#ppParallelBtn`「看平行地图 →」与关注页同路人卡 `.soul-parallel` 深链 `?parallel=1` 进入 `#ppParallelModal`：Leaflet 暗色地图上 **金 = 我 / 青 = TA / 双色光圈 = 重合**，右侧重合度、判词三档、共同坐标 chips；可「复制平行地图分享链接」或生成 **1080×1440 纯 Canvas 同路人证书**（顶栏证书标题 / 双方姓名 / 36 地标地图面板与共同点连线 / 重合度 / 判词 / 共同坐标 / 编号与日期页脚），证书弹层支持下载 PNG（`同路人证书-<我>-与-<TA>.png`）与系统分享；自己看自己无入口；Esc 逐层关闭、焦点归还、XSS 全转义；纯前端、零新表、零新请求。
> **v3.11 追加**：**立体世界地图 · 夜色地形 + 金色光柱**（新增 `js/map3d.js` / `js/map-facade.js` / `css/map3d.css`，内嵌本地 `assets/vendor/maplibre-gl.js|css` 4.7.1，改 `js/map.js` / `index.html`）——首页世界地图升级为 MapLibre GL JS 真 3D：Esri 暗色底图 + Mapzen Terrarium 高程地形（`raster-dem` + hillshade 山体阴影 + 深蓝夜空 + 墨蓝滤镜），桌面 42° 俯仰 / 窄屏 22° 全览；36 座地标从地图上长出**金色光柱**（打卡越多光柱越高），自由地点青色短柱；大洲筛选 / 点选飞近 / 标签张数 / 重置视角全部保留；底栏「切到平面 2D / 体验立体 3D」一键往返并记住偏好（`wf_map_mode_v1`），原 Leaflet 引擎 `WFMap2D` 完整保留作回退；WebGL2 不可用 / MapLibre 缺失 / 上下文丢失自动回平面地图；纯前端、零新表、零新请求；详见 `docs/立体世界地图-v3.11.md`。
> **v3.12 追加**：**昼夜地球 · 卫星 3D 地球 + 晨昏线 + 城市灯光**（改 `js/app.js` / `js/map3d.js` / `css/map3d.css` / `index.html` / `js/map-facade.js`，`assets/vendor/maplibre-gl.js|css` 升级本地 vendored **5.15.0**）—— 首页世界地图继续进化为苹果地图那样的卫星 3D 地球：`projection: globe`，高德卫星 `style=6` + 标签 `style=8`（z≥3 淡显），Terrarium 高程 + hillshade；实时太阳公式驱动夜半球（`#020614 / 0.66`）、三层暖橙晨昏线与 129 城金色城市灯（每 60 秒刷新）；CSS 暗色星空 + 蓝色大气光环（桌面 310px / 窄屏 222px）；36 根金色光柱保留并新增 `opacityWhenCovered: 0` 球背自动隐藏；松手 5 秒后 `2.2°/s` 自动巡航，点选地标 / 大洲筛选暂停、重置恢复；点选飞近桌面 zoom 4.0 / pitch 26°、窄屏 zoom 3.45 / pitch 12°；大洲视角与窄屏视角重调（桌面欧洲 7/7、窄屏欧洲 `[12,56] z1.95` 不压缩放控件）；首页地图在 `DOMContentLoaded` 立即初始化、不再等待 Supabase 云端数据，弱网首屏也能先看到 3D 地球；原 Leaflet `WFMap2D` 2D 回退、`wf_map_mode_v1` 偏好、自由地点 / 打卡数 / 选点小地图全部保留；纯前端、零新表、零新请求；详见 `docs/昼夜地球-v3.12.md`。
> **v3.13 追加**：**环球巡游 · 昼夜地球上的 24 站自动导览**（改 `js/map3d.js` / `js/map-facade.js` / `css/map3d.css` / `index.html`，零新依赖 / 零新请求 / 零新表）—— 3D 地球底部新增「开始巡游」金色胶囊按钮，点击后暂停自动巡航，按 `亚洲 → 欧洲 → 非洲 → 北美洲 → 南美洲 → 大洋洲` 顺序自动飞近 36 座地标（约 1.5 秒飞行 + 2.3 秒停留并循环）；左上角玻璃卡片显示 `01 / 36`、地名、`国家 · 大洲 · 当地约 HH:MM · 白昼/暮色/夜幕` 与金色进度条；每站金色光柱高亮、右侧地标面板同步；支持「下一站 →」「停止巡游」、卡片 `×`，拖动 / 滚轮 / 触摸 / 点选 / 切换大洲 / 重置 / 切 2D 自动结束并保留当前选中；大洲筛选时只巡游当前大洲（欧洲 7 站等）；`prefers-reduced-motion` 下不自动巡游并 toast 提示；390 窄屏卡片与底部三按钮均在屏内、无横向溢出；详见 `docs/环球巡游-v3.13.md`。
> **v3.14 追加**：**环球航迹 · 金色大圆航线与已飞里程**（改 `js/map3d.js` / `js/map-facade.js` / `css/map3d.css` / `index.html`，零新依赖 / 零新请求 / 零新表）—— 给 v3.13「环球巡游」加上看得见的航迹与里程：巡游开始后 3D 地球显示 24 站金色虚线全程航线（全部 23 段，欧洲 6 段），每到一站已飞过的大圆航线点亮为金色光晕 + 实线双层轨迹；卡片新增「已飞约 X km · 全程约 Y km」（Haversine 球面距离，全部 24 站约 93,208 km、欧洲 7 站约 10,864 km，随大洲筛选自动重算）；走完一圈回到长城时弹出「环球巡游完成 · 全程约 93,208 km」toast 并重走下一圈；停止 / 关闭 / 拖动 / 切 2D 自动清空航迹；390 窄屏里程行不截断不换行，减动效不启动也不绘制；详见 `docs/环球航迹-v3.14.md`。

---

## v2 最强版 · 新功能与接入顺序

### 新页面 / 新入口

| 页面 | 作用 |
| --- | --- |
| `passport.html` | **世界护照**：36 格印章（6×6；米白纸页 + 朱砂圆环）、进度条、六大洲 chips、下一枚、集满证书（COMPLETE 36/36）、集章海报；**v3.5** 36 格下方新增「我的邮票」邮票架（新→旧、默认 12 枚 + 展开全部，点开预览 / 下载 `wf-stamp-{id}.png`）；**v3.10** 看别人时操作区新增「看平行地图 →」（`#ppParallelBtn`）与 `?nick=<TA>&parallel=1` 自动展开双色平行地图；`?nick=阿柚` 看别人的，`?nick=…&stamp=地标id` 一次性落章 |
| `follows.html` | **关注列表（v2；v3.10 同路人入口）**：关注 / 粉丝 / 互相关注三个名单、就地关注取关、发消息入口；同路人卡新增「看平行地图 →」链接直达 `passport.html?nick=<TA>&parallel=1` |
| `messages.html` | **旅人私信**：只有**互相关注**的好友能互发；双栏（最近对话 / 好友）→ 聊天气泡、乐观发送、失败重试、已读、**当前会话 3s 轮询（页签隐藏自动暂停，失败退避）**、列表/未读约 15s 刷新、发送 600ms 频繁保护、`?with=用户id` 深链、窄屏单栏；**v2.4 已接 Supabase Realtime**（`WFStore.subscribeMessages`，`messages` 表本来就在 `supabase_realtime` 发布，RLS 只投递收发双方）：新消息秒级上屏（`id` / `client_id` 去重）、底部自动滚动否则提示「有新消息 ↓」、自动标已读、`#msgLive` 无障碍播报、非当前会话左栏实时更新；3s 轮询保留兜底，断线 / 本地演示静默降级；**v2.5 已读秒回**：`subscribeMessages` 增 `onUpdate`，对方标已读后发送方气泡「送达」秒变「已读」（实测约 1s） |
| `guides.html` | **世界攻略（v2.6；v3.7 大洲入口改版；v3.8 入口迁到单站页）**：默认先选大洲——6 张大洲入口卡（亚洲 10 / 欧洲 9 / 非洲 5 / 北美洲 4 / 南美洲 4 / 大洋洲 4）+ 36 份总目录；`?c=<slug>` 进入大洲页按国家分组（多国地标卡片网格 + 单国横版橱窗 + 国家 chips）+ 本洲搜索；`?c=all` 全部 36 张卡索引；**卡片主按钮 / 总目录 / 拼盘步骤 / 弹层首位按钮均直达 `guide.html?lm=<id>`**，卡片右上角「速览」按钮与旧 `#<id>` 深链继续打开单份攻略弹层（怎么去 / 亮点×3 / 贴士×3 / 拍照 / 路线 / 顺路 + `#gdmFull` / 看地标详情 / 去打卡 / 关闭，Esc 关闭焦点归还）、**行程拼盘**（2/3/5/7 天；大洲页只拼本洲、入口 / 全部页拼全站，同大洲优先连排、不重复、尽量用满、可「换一组」）、空态与首屏「出行前请以官方最新公告为准」 |
| `guide.html` | **单站攻略页（v3.8，`?lm=<id>`；v3.9 攻略海报）**：36 座地标各一份独立可分享 / 可收录攻略页——面包屑 hero（世界攻略 / 洲 / 国家 / 地名）、4:5 封面、3 项速览、吸顶 6 章导航（怎么去 / 亮点玩法 / 实用贴士 / 怎么拍 / 推荐路线 / 顺路去）、6 张章节卡、sticky 档案与接着排侧栏、同洲上一站 / 下一站、同国优先相关 4 卡、一键复制本页链接、`TouristAttraction` + `BreadcrumbList` JSON-LD 与完整 OG/Twitter/canonical；无 `?lm=` / 无效 id 显示空态；不加载 `js/guides.js`；v3.9 hero 与文末新增「生成攻略海报」→ 1080×1440 Canvas 海报弹层（下载 PNG / 系统分享 / 复制本页链接） |
| `report.html` | **2026 旅人年鉴（v2.7）**：把既有足迹数据纯派生为七章年度报告（数字 / 大洲 / 月份 / 高光 / 同路人 / 下一站 / 年度关键词）+ 750×1334 海报；`report.html?nick=阿柚` 看别人；未登录门页、查无此人/匿名与 0 足迹空态；不增加 rail 主导航项 |
| `admin.html` | **站长后台（v2.9，仅管理员）**：三态（未登录门页 / 非管理员无权限页 / 管理员视图）；概览 6 卡 + 足迹 / 评论 / 用户三 tab + 删除确认弹层；头像菜单入口仅管理员可见、默认隐藏；`noindex,nofollow`；不增加 rail 主导航项 |

左侧导航在原有「首页 / 地图 / 足迹墙 / 图鉴 / 我的」之间新增「**攻略**」「**护照**」「**消息**」三项，消息带未读红点；
顶栏头像菜单新增「我的护照 / 我的消息 / 2026 年鉴 / 站长后台（仅管理员可见，默认隐藏）」。

### v2 功能清单

- **世界护照（纯派生，零新表）**：任何人都能翻任何人的护照；同一地标多次打卡只盖一枚章；「匿名旅人」不入册；
  集满 36 枚有完成态与完成弹层（`passport.html` 显示「PAGE 01 · 36 STAMPS」「COMPLETE 36/36」）；`?stamp=` 落章只播一次，播完 `replaceState` 去掉参数
- **发布完成四分支提示条**：发布一条留影后，详情顶部根据结果给出——新章入册（带小印章 +「翻开护照看看 →」直达落章）/ 重复打卡 / 自由地点不入章 / 匿名不入章
- **好友私信**：互相关注即好友；未互关只能看到引导；已读回执、未读红点（rail + 头像菜单）、刷新与跨页同步。**v2.4 私信秒达**：私信页与未读红点接入 Supabase Realtime（`subscribeMessages`，与 3s / 15s 轮询并存），对方新消息实测 **354ms** 上屏、`#msgLive` 播报「新私信 · 昵称 · 摘要」、自动标已读；登出 / 切页退订，断线 / 本地演示静默降级回轮询。**v2.5 已读秒回**：`subscribeMessages` / `subscribeTable` 增 `onUpdate`，对方已读后发送方气泡「送达」秒变「已读」（真机发送→收到约 0.1–0.2s、已读约 1s）
- **此刻世界（D2）**：首页首屏下方滚动条，显示最新 10 条留影（刚刚 / n 分钟前 / n 小时前），hover 暂停，点击打开详情，`prefers-reduced-motion` 下静态展示，无数据自动隐藏。**v2.3**：云端模式在 30s 轮询之上接入 Supabase Realtime（`public.footprints` 的 INSERT / DELETE，需执行 `schema-v2.3-realtime.sql`），新留影秒级置顶并带「新」高亮，`#tickerLive` 无障碍播报；断线 / 超时 / 本地演示静默降级回 30s 轮询
- **今日一景 · 世界日历（v2.3）**：首页每天按本地日期确定性选一座地标（同一天全站一致、跨日轮换），展示封面与简介、「已有 N 位旅人在这里留影」、「去这里打卡 →」直达打卡，并附本周最热地标 TOP3（`js/daily.js`，零新表）
- **那年今日 · 给一年后的自己（v3.6，首页窄卡）**：首页「今日一景」下方、`#blindbox` 之前新增 `#timeLetter` 窄卡——按本地月/日匹配今天且年份更早的旧留言，显示「一年前的今天，你在「…」写下：…」与封面，多条可「换一封回忆」，无匹配显示「今天还没有人留言；把今天留给 2027 年的自己。」；可写 ≤80 字时间信（本机 `localStorage`，满 365 天解锁盖时间邮戳、读信并下载 900×1200 信笺 PNG）；有到期信时卡片出现解锁条
- **单站攻略页 · 每一站都能单独分享（v3.8）**：新增 `guide.html?lm=<id>`（`css/guide.css` + `js/guide.js`，`window.WFGuide`）——36 座地标各一份独立攻略页：hero（面包屑 / 中文名 + 英文名 / hook / 简介 / 去打卡 / 复制本页链接 / 看地标图鉴 / 3 项速览 / 4:5 封面）+ 吸顶 6 章导航 + 6 张章节卡（3 亮点、3 贴士、拍照机位、路线）+ sticky 档案与接着排 + 同洲上下站 + 同国优先相关 4 卡 + 复制链接（clipboard 失败回退 `execCommand`，2.2 秒恢复）+ `TouristAttraction` / `BreadcrumbList` JSON-LD 与完整 OG / canonical；大洲页卡片主按钮、总目录、拼盘步骤、全站「看攻略」全部迁到 `guide.html?lm=<id>`，卡片右上角「速览」与旧 `guides.html#<id>` 深链继续兼容弹层；新增 `sitemap.xml`（39 地址含 36 个单站页）与 `robots.txt`；详见 `docs/世界攻略-v3.8.md`
- **单站攻略分享海报（v3.9）**：新增 `js/guideposter.js`（`window.WFGuidePoster`），接入 `guide.html` / `js/guide.js` / `css/guide.css`——每站可生成 **1080×1440** 攻略海报：顶部 610px 封面（受控封面裁切，无图 / 加载失败回退主题渐变 + 大印章）、品牌与 `GUIDE No.xx / 36` 胶囊、右上圆形汉字印章、大标题 + 英文斜体 + 金色 hook、3 项横排速览（建议天数 / 最佳季节 / 图鉴机位）、2 列×3 行 6 张摘要卡（01 怎么去 / 02 亮点玩法前 2 条 / 03 实用贴士前 2 条 / 04 怎么拍 + 机位 / 05 推荐路线 / 06 顺路去）、页脚公开网址 `imxia0jia.github.io/world-footprints/guide.html?lm=<id>`；单站页 hero「去这里打卡」后 `#gqPoster` 与文末 `#gqPosterEnd` 两个「生成攻略海报」按钮；弹层 `#gqPosterModal`（z-index 3200）左预览右信息（标题 / 国家·洲·建议天数 / 图鉴编号·国家·大洲·最佳季节 / `下载海报 PNG` / 可选 `分享海报` / `复制本页链接` / `先不发了`），下载名 `世界攻略-<地名>.png`；Esc / 遮罩 / 关闭按钮关闭、焦点归还触发按钮、blob URL 回收、body 锁滚动；复制链接 2.2 秒「已复制 ✓」+ `#gqLive` 播报；封面走协议白名单、弹层文本全 `esc()`；纯前端 Canvas、零新表、零新请求；详见 `docs/世界攻略-v3.9.md`
- **世界攻略 · 大洲入口改版（v3.7 第 1 步）**：`guides.html` 默认先选大洲——6 张入口卡（拼图封面 + 份数 / 国家 / 天数 + 代表地标）→ 36 份总目录（按大洲 6 列）；`guides.html?c=asia` 等 6 个大洲页按国家分组（多国地标卡片网格、单国横版橱窗、国家 chips 平滑跳转），hero / 统计 / 搜索 / 行程拼盘都随本洲收窄；`guides.html?c=all` 保留 36 张卡片全部索引；`#<id>` 深链、Esc 焦点归还与 `?c=` 参数全兼容；详见 `docs/世界攻略-v3.7.md`（v3.8 已把入口迁到单站攻略页）
- **同路人 · 足迹重合度（v2.3）**：护照页 / 关注页按 Jaccard 相似度展示两人的足迹重合度与共同地标（`js/match.js` 纯函数，仅计有 `landmark_id` 的足迹，零新表）
- **同路人 · 双色平行地图 + 同路人证书（v3.10）**：新增 `js/parallel.js`（`window.WFParallel`）+ `css/parallel.css`，接入 `passport.html` / `js/passport.js` / `follows.html` / `js/follows.js`——护照页看别人时 `#ppParallelBtn`「看平行地图 →」或关注页同路人卡 `.soul-parallel` 深链 `?parallel=1` 打开 `#ppParallelModal`：Leaflet 暗色世界地图上金点 = 我、青点 = TA、双色光圈 + 地名标签 = 重合，`fitBounds` 自动收框（390 窄屏 zoom 1 全部入框）；右侧显示 `NN%`、三档判词、共同坐标 chips（0 重合空态「还没有共同坐标」）与「生成同路人证书」「复制平行地图分享链接」「先不看了」；证书 `#ppCertModal` 为 **1080×1440** 纯 Canvas（深蓝星点底、双金边、双方姓名、36 地标地图面板与共同点虚线、重合度 / 判词 / 共同坐标、`PARALLEL No.xxxx · 日期` 页脚），标签自动避让，支持下载 `同路人证书-<我>-与-<TA>.png` 与系统分享；自己看自己无入口；Esc 先关证书再关地图、焦点逐层归还、`body.is-locked` 正确释放、blob URL 回收；全部文本 `esc()` 转义；纯前端 Canvas + Leaflet、零新表、零新请求；详见 `docs/同路人平行地图-v3.10.md`
- **立体世界地图 · 夜色地形 + 金色光柱（v3.11）**：新增 `js/map3d.js`（`window.WFMap3D`）+ `js/map-facade.js`（`window.WFMap` 门面）+ `css/map3d.css`，本地 vendored `assets/vendor/maplibre-gl.js|css` 4.7.1；`js/map.js` 保留为 `window.WFMap2D`；改 `index.html` 接入 `#map3d`、`#mapModeToggle`、`#map3dHint`——Esri Dark Gray Base / Reference 栅格底图 + Mapzen Terrarium `raster-dem` 高程地形 + hillshade（0.55）+ 深蓝夜空 + canvas 墨蓝滤镜；桌面相机 `center [20,14] / zoom 0.95 / pitch 42 / bearing -8`，≤640 窄屏 `center [20,18] / zoom -0.35 / pitch 22 / bearing -6`（`minZoom -0.8` 保证全 24 点入框）；24 座地标为 MapLibre DOM Marker（26×68，金点 + 光晕 + 2px 金色光柱，高度 `20 + min(打卡数,10)×3.2px`，hover/active 显示「地名 · N 张」），自由地点青色短光柱；点选飞近、大洲 `fitBounds`、重置回 homeView 均可用；`#mapModeToggle` 在「切到平面 2D / 体验立体 3D」间切换并写 `localStorage wf_map_mode_v1`，门面切换时回放自由地点 / 打卡数 / 当前大洲 / 当前选中；MapLibre 缺失、WebGL2 不可用、`webglcontextlost`、初始化抛错均自动静默回退 Leaflet 2D；选点小地图仍用 2D；Attribution 默认收起为 `(i)`；瓦片加载失败 toast 一次提示；纯前端零新表零新请求、不新增页面与 rail 导航项；详见 `docs/立体世界地图-v3.11.md`
- **昼夜地球 · 卫星 3D 地球 + 晨昏线 + 城市灯光（v3.12）**：`assets/vendor/maplibre-gl.js|css` 升级 **MapLibre GL JS 5.15.0**（`js/map3d.js` 重写引擎，`window.WFMap3D`；`js/map.js` 仍为 `window.WFMap2D`；`js/map-facade.js` 门面 API 不变；`js/app.js` 抽 `initMap()` 在 `DOMContentLoaded` 立即初始化地图、不阻塞于数据请求）——`projection: { type: "globe" }`；高德卫星 `https://wprd01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}` + 标签 `style=8`（`raster-opacity` 随 zoom 3→0 / 4→0.55 淡显，避开 z3 巨大洲名），AWS Mapzen Terrarium `raster-dem` + hillshade；9 层顺序 `sat → hillshade → night → terminator-wide → terminator-glow → terminator-core → labels → lights-glow → lights`；卫星调色 `raster-saturation -0.24 / contrast 0.16 / brightness-max 0.5 / brightness-min 0.02`；`solar()` 简化 NOAA 实时算太阳赤纬 / 直射点，夜半球 `#020614 / 0.66`（闭合到 ±89.5° 极圈）、晨昏线 181 点三层暖橙柔光（宽 20 模糊 10 / 宽 6 模糊 4 / 宽 1.2）、129 城按太阳高度角 <−4° 过滤城市灯（光晕 + 核心两层 `#ffb45c / #ffe2ac`），`style.load` + `load` + 每 60 秒 `updateSun()`；`.map--3d` 暗色星空 11 颗星（窄屏 7 颗）+ 蓝色大气光环（桌面 310px / 窄屏 222px）+ 球缘冷蓝，移除 canvas 墨蓝滤镜；24 金柱 + 自由青柱保留，MapLibre `Marker({ opacityWhenCovered: 0 })` 球背自动隐藏；桌面 home `[20,26] z1.93 pitch0`、窄屏 `[20,20] z1.30`，大洲视角桌面 / 窄屏各一套（欧洲桌面 `[6,53] z2.55` 7/7、窄屏 `[12,56] z1.95` 7/7 不压右下控件）；自动巡航 `2.2°/s`、zoom ≤ 2.35、仅「全部」且无选中、距上次拖动 / 滚轮 / 触摸 5 秒、`load` 后启动（不打断首屏瓦片）；点选 `flyTo` 桌面 zoom 4.0 / pitch 26°，窄屏 zoom 3.45 / pitch 12°，大洲筛选与点选暂停巡航、重置恢复；`#map3dHint` 桌面「地球 · 昼夜地球 · 拖动旋转 · 滚轮缩放」、窄屏右上「地球 · 单指旋转 · 双指缩放」；降级 toast / 无障碍名称更新为「3D 地球」，2D 回退与选点小地图不变；纯前端零新表零新请求；详见 `docs/昼夜地球-v3.12.md`
- **环球巡游 · 昼夜地球上的 24 站自动导览（v3.13）**：`js/map3d.js` 新增 `touring / tourList / tourIdx / tourTimer` 与 `TOUR_FLY_MS=1500`、`TOUR_DWELL_MS=2300`、`CONTINENT_ORDER=["亚洲","欧洲","非洲","北美洲","南美洲","大洋洲"]`；`tourCandidates()` 在「全部」时按大洲排序 24 站（首站长城的下一站是故宫）、在大洲筛选时只取当前大洲；`localTourMeta()` 用 `Math.round(lng/15)` 估算当地约时间并按太阳高度角分「白昼 / 暮色 / 夜幕」；`tourGo()` 高亮光柱、`flyTo`（桌面 zoom 3.25 / pitch 24°、窄屏 2.45 / 6°）、刷新卡片与进度条、调用右侧面板回调、3.8 秒后自动下一站；`startTour()/stopTour()/nextTour()/getTour()` 公开并挂到 `WFMap` 门面；`orbitAllowed()` 在巡游时暂停自动巡航；`#map3d` 的 `pointerdown / wheel / touchstart` 与 `select()/filterContinent()/reset()` 在巡游中自动结束；`js/map-facade.js` 在 2D 切换与 3D 失败时停止巡游、按 `supported3D && mode==="3d"` 显隐 `#mapTourBtn` 并导出 `isOrbiting`；`index.html` 新增 `#map3dTour` 卡片与 `#mapTourBtn` 按钮；`css/map3d.css` 新增金色描边胶囊、玻璃卡片与 390 窄屏样式；`prefers-reduced-motion` 下点击巡游不启动并 toast「已开启减少动态效果，可继续自由探索地球」；纯前端、零新表、零新请求；详见 `docs/环球巡游-v3.13.md`。
- **环球航迹 · 金色大圆航线与已飞里程（v3.14）**：`js/map3d.js` 在 `lights` 之上新增源 `tourPlan` / `tourTrail` 与 3 层 `tour-plan-line`（金色虚线全程，`#e3b56a` / 1.1px / 0.3 / `[1.2,2.2]`）、`tour-trail-glow`（`#f0a94f` / 10px / blur 8 / 0.45）、`tour-trail-core`（`#ffe1a6` / 2.2px / 0.95），全图共 12 层；`haversineKm()` + `tourLegCoords()`（slerp 大圆插值 10–40 点、日期变更线连续展开）+ `tourRouteFeatures()` + `tourCumulative()` 计算每段与累计里程（`TOUR_R_KM=6371`）；`startTour()` 写全程虚线并清空已飞实线，`tourGo()` 把前 `tourIdx` 段写入 `tourTrail`，从末站回第一站时 toast「环球巡游完成 · 全程约 93,208 km」（大洲为「欧洲巡游完成 · 全程约 10,864 km」）并重走；`stopTour()` / 切 2D / 交互停止调用 `clearTourRoute()` 清空两源；卡片新增 `#map3dTourDist` 显示「已飞约 X km · 全程约 Y km」；`getTour()` 追加 `km / totalKm / trailLegs`，新增并导出 `getTourRoute()`；`js/map-facade.js` 代理导出 `getTourRoute`；`css/map3d.css` 新增 `.map3d-tour-dist` 10.5px 金色单行；全部 24 站全程约 93,208 km、欧洲 7 站约 10,864 km；纯前端、零新表、零新请求；详见 `docs/环球航迹-v3.14.md`。
- **此刻在线（v2.5）**：首页首屏显示「N 位旅人在线」（`#nowOnline` / `#nowOnlineNum`）；`store.js` / `net.js` 新增 `subscribePresence`（channel `wf:online`，统计有非空 meta 的连接数），本地模式或断线自动保持 hidden；真机 2 人在线、关页 3 秒内回落
- **世界攻略 + 行程拼盘（v2.6）**：`guides.html` + `css/guides.css` + `js/guides.js`（`window.WFGuides`）+ `data/guides.js`（24 个地标各 9 字段）；24 张攻略卡 + 大洲 chips（全部 24 · 亚洲 9 · 欧洲 7 · 非洲 2 · 北美洲 2 · 南美洲 2 · 大洋洲 2）+ 搜索（地标名/国家）；详情弹层含怎么去 / 亮点×3 / 贴士×3 / 拍照 / 路线 / 顺路 + 「看地标详情」「去打卡」，支持 `guides.html#<id>` 深链、Esc 关闭、焦点圈定/归还与 `aria-modal`；行程拼盘按 `days` 确定性装箱（2/3/5/7 天，同大洲优先连排、不重复、尽量用满、可「换一组」）；不写票价与精确开放时间，首屏提示「出行前请以官方最新公告为准」；全站 `rail-nav` 加「攻略」，index 今日一景旁、图鉴入口与 `app.js` 详情弹窗均有攻略入口
- **2026 旅人年鉴（v2.7）**：新增 `report.html` + `css/report.css` + `js/report.js`（`window.WFReport`），把既有足迹数据**纯派生**为可逐屏翻开的年度报告（**零新 SQL、零新表、零新请求**，本地/云端均可用）：封面 Hero（`WORLD FOOTPRINTS · ANNUAL REPORT` / `2026` + `旅人年鉴`）→ 第一章数字（盖章 N/24、足迹、大洲 N/6、自由地点、获赞/回话）→ 第二章大洲（六格固定顺序）→ 第三章月份（1–12 月热力 + 高峰月）→ 第四章年度高光（获赞+评论最高足迹，展示封面/message/地点/日期）→ 第五章同路人（Jaccard TOP3）→ 第六章下一站（排除累计已盖章 TOP3，带「看攻略」「去打卡」，集满 24 显示「24 枚已集满」）→ 结尾年度关键词 + 750×1334 Canvas 海报弹层（`#rpPosterModal`，下载 PNG / 复制年鉴链接，Esc/遮罩关闭与焦点归还）；支持 `report.html?nick=<昵称>` 看别人、未登录门页（「登录后翻开你的 2026 旅人年鉴」+ 阿柚快捷入口）、查无此人/匿名空态、0 足迹六档空态；入口：头像菜单「2026 年鉴」、`me.html` 护照旁「翻开我的 2026 年鉴 →」、`passport.html` 操作区（自己 / `?nick=` 两种态）；不改 rail 主导航项数量；文案见 `docs/旅人年鉴-v2.7-文案.md`，需求见 `docs/旅人年鉴-v2.7-PRD.md`。**验收（2026-12-22）**：`node scripts/verify.mjs` 全绿 —— 语法 24/24（js 22 + data 2）、本地 E2E 140/140（新增 §13 共 21 条）、console error 0；截图见 `.qa/shots-v27/`（7 张：report 桌面首屏 / 中段 / 海报弹层 / 390 窄屏 / 门页 / 查无此人 / 空态）；注：PRD 示例数字按真实种子数据校正为「盖章 2/24、亚洲 1:欧洲 1（并列取先 → 东方漫游者）」；QA `docs/回归报告-v2.7-找茬.md`（结论：通过，P1/P2 已关闭；2 个 P2 已修，P3 备忘）；视觉走查 `docs/视觉走查-v2.7-青墨.md`（无 P1、整体可用；P2 三项与 P3 一项已修，其余 P3 建议未改）；打包：zip 8.50 MB / 164 文件（泄漏检查通过），桌面副本 164 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- **世界节日 · 节日祝福与提醒（v2.8）**：首页新增 `#festivalStrip`（位于「此刻世界」之后、「今日一景」之前）：三态 `today`（今天过节→祝福语 +「生成节日贺卡」）/ `soon`（≤14 天→预祝提醒 +「提前写张贺卡」）/ `later`（其余日子→「下个节日」紧凑行）；地区按 `localStorage wf_region_v1` → 浏览器时区 → `cn` 三级回退，支持 15 个地区 + `global` 切换；数据 `data/holidays.js`（`window.WFHolidays`，15 地区 + global 共 **113 条**，2026/2027 已核对；固定日期 75 条 + 农历/浮动日期 38 条；仅作祝福/提醒，不代表各地官方放假安排）；`js/festival.js`（`window.WFFestival`）+ `css/festival.css`（`fs-` 前缀，沿用既有设计变量）；节日贺卡弹层 `#fsCardModal`：**1080×1440 Canvas** 纯本地绘制、下载 `wf-festival-{id}-{YYYYMMDD}.png`、复制祝福语；零新 SQL、零新表、零新请求；不改其它页面与 rail 导航；文案与日期来源见 `docs/世界节日-v2.8-文案与日期.md`，需求见 `docs/世界节日-v2.8-PRD.md`。**验收（2026-12-23）**：语法 **26/26**（js 23 + data 3）、本地 E2E **154/154**（§14 新增 14 条：14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；QA `docs/回归报告-v2.8-找茬.md` 结论**通过、P1/P2 已关闭**（唯一 P1 为 E2E 断言硬耦合真实日期的测试代码修复，产品代码 0 改动；另有 7 条 P3 备忘）；视觉走查 `docs/视觉走查-v2.8-青墨.md` 结论**整体可用、与全站设计语言协调**（2 P1 + 2 P2 均在 `css/festival.css` 修复：P1-1 地区弹层被 `#daily` 盖住，`.fs-card` animation `both`→`backwards`；P1-2 ≤520px 弹层溢出；P2-1 ≤1023 弹层 `max-height:min(260px,30dvh)`；P2-2 `.fs-note` 对比度 3.36→5.17；P3 保留建议如 Windows 国旗 emoji 显示两字母）；打包：zip 8.50 MB / 164 文件（泄漏检查通过），桌面副本 164 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- **站长后台（v2.9）**：新增 `admin.html` + `css/admin.css` + `js/admin.js`（`window.WFAdmin`），三态页面（未登录门页 / 非管理员无权限页 / 管理员视图）；管理员视图 = 概览 6 卡（用户 / 足迹 / 评论 / 点赞 / 关注 / 私信）+「足迹 / 评论 / 用户」三 tab + 刷新；删除确认弹层默认焦点「取消」、Esc / 遮罩取消、焦点归还；删足迹先 `rpc('admin_delete_footprint', { p_id })` 成功后再 `storage.remove` 清理照片/视频，storage 失败 toast「记录已删，文件清理失败」；头像菜单新增默认隐藏的「站长后台」入口，仅管理员登录后显示，登出/换号先清旧视图并重置 `isAdmin`；`admin.html` 带 `noindex,nofollow`，不新增 rail 主导航项；`supabase/schema-v2.9-admin.sql`（云端已执行：`admins` 表 / `is_admin()` / 三条管理员删除 RLS / RPC `admin_overview`、`admin_list_users`、`admin_delete_footprint`）；零回退 v2.7/v2.8；需求见 `docs/站长后台-v2.9-PRD.md`。**验收（2026-12-23）**：语法 **27/27**（js 24 + data 3；新增 `js/admin.js`）、本地 E2E **165/165**（§15 站长后台 11 条：15.1–15.8）、console error 0；QA `docs/回归报告-v2.9-找茬.md` 通过（P0=0、P1=0；P2=2 已修并复测关闭；P3=9 备忘；独立探针 21/21 分组通过）；视觉走查 `docs/视觉走查-v2.9-青墨.md` 整体通过、与全站是一家（1 P1 + 4 P2 已全部只改 `css/admin.css` 修复，对比度 70/70 PASS，P3 9 条备忘）；GitHub 仓库与 GitHub Pages 已上线（v2.7 `a5b5bbc` → v2.8 `0fc5fd4` 已推送），v2.9 已推送上线（`3c1a816` → 线上冒烟补丁 `0ce0a8b` / `c5bb02a`）；打包：zip 8.50 MB / 164 文件（泄漏检查通过），桌面副本 164 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- **我的足迹 · 秒开优化（v3.0）**：`me.html` + `js/me.js` + `css/me.css` + `js/store.js`。**原因**：慢网下 `cloudRead` 8s 超时过紧（实测成功响应 10–26s）+ supabase SDK 内置重试与 `WFNet.retry` 叠加（断网 20s+ 才报错）+ `list()` 串行在前且全程无加载反馈 + 失败后 `state.rows=[]` 误报「没有找到」。**修复**：① 云端模式有 `wf_cache_v1`（10 分钟内）就先画缓存再原地刷新，不二次滚动；② 无缓存立刻显示 `#meLoading` 加载态（输入框先填好昵称），`list/allComments/allLikes/(follows/profiles 仅登录看别人时)` 一次性并行，看自己/未登录只发 3 个请求；③ `list()` 失败且无缓存时显示出错态（`#meRetry`「再试一次」，全局横幅「立即重试」/ 网络恢复也会重拉），不再误报「没有找到」；④ 自己名下暂无留影时空态改为「去留下第一张」；⑤ `cloudRead` 首轮 18s / 后续 12s，`tuneRead()` 给 supabase 查询接 `.abortSignal(signal)` + `.retry(false)`（超时真正中断请求，关掉 SDK 内置重试）；`unreadCount` 同步关内置重试。**验收（2026-12-23）**：`verify` 语法 **27/27**、本地 E2E **165/165**、console error 0；专项云 mock（`.qa/e2e-me-v30.js`：慢网/断网/缓存/看自己/自查看空）**15/15**；详见 `docs/我的足迹-v3.0-秒开优化.md`。
- **2027 世界跨年接力（v3.1）**：新增 `newyear.html` + `js/newyear.js`（`window.WFNewYear`）+ `data/newyear.js`（`window.WFNewYearData`，24 站 `id / city / offsetMin / tz / wish`）+ `css/newyear.css`；每站跨年时刻 = `Date.UTC(届年,0,1,0,0,0) − offsetMin × 60000`，按访问者本地年份判定届次（2 月 1 日 UTC 后自动切下一届）；四态：**倒计时**（10 天内，天/时/分/秒 + 「最早 悉尼歌剧院 2026.12.31 21:00 → 最晚 大峡谷 2027.01.01 15:00」）、**直播**（首盏亮起至末盏后 1 小时；同一时区多站同时金闪，如北京 00:00 四座中国地标一起亮；播报「第 05–08 盏 / 24 · 下一站 吴哥窟 还有 00:30:00」）、**回放**（全部点亮后至次年 2 月 1 日，24 盏灯全亮）、**淡季**（「此刻，世界是几点」+ 下一届倒计时天数 + 24 站各自当地实时时钟）；**光路** `#nyTrack` 24 盏可横滑的灯（点击跳到对应卡片并高亮）、**站点卡片** `#nyGrid` 24 张（封面 / 印章 / 国家·大洲 / 祝福语 / 当地跨年·北京时间·此刻当地 / 状态 pill / 去图鉴）；**试演**「18 小时压缩成 10 秒」（每站 420ms，末站后自动回到真实状态）；数据缺失显示内联空态不白屏；`prefers-reduced-motion` 降级；入口：首页 `#festivalStrip` 跨年窗口（12-20~12-31 / 01-01~01-06）与元旦当天追加「看 2027 跨年接力 →」，全站 11 个页面页脚 `footer-nav` 增加「跨年接力」（不新增 rail 主导航项）；**验收**：语法 **29/29**（js 25 + data 4）、本地 E2E **178/178**（§16 世界跨年接力 13 条：16.1–16.13）、console error 0；详见 `docs/世界跨年接力-v3.1.md`。
- **印章工坊 · 二十四字印章拼句（v3.2）**：新增 `seal.html` + `css/seal.css` + `js/seal.js`（`window.WFSeal`）；从 `window.LANDMARKS` 派生 24 枚汉字印章（墙 宫 俑 山 陵 塔 场 塔 海 炬 城 帆 窟 布 寺 巅 钟 堂 堡 光 峡 像 瀑 礁），排成可点选的活字章盘 `#swTray`（桌面 12×2 / ≤1024 8×3 / ≤620 6×4）；点选即落进米白印面 `#swCompose`（**2–7 枚**、可重复如「塔塔」、同一枚可重复点；再点印面上的章取下、`退一枚` / `全部取走`）；即时「出处」卡 `#swSources` 列出每枚章来自哪座地标（「塔」合并为 吉萨金字塔（埃及 · 非洲）/ 埃菲尔铁塔（法国 · 欧洲））；`#swSamples` 空态给出「山海 / 城墙 / 钟塔」示例；实时同步 `?seal=山海`（非法字符与超 7 字自动略过并在分享条说明，全无效不崩）；`复制分享链接` 写入剪贴板；`seal.html?seal=` 直达还原、`passport.html?seal=` 自动跳转；**海报**：`生成方形海报 1080`（1080×1080）与 `生成竖版海报 750×1334`（750×1334），纯 Canvas 离线绘制（朱砂章 + 地标出处图例 + 站点落款与日期），弹层 `#swModal` 预览 / 下载 PNG（`印章拼句-{文字}-方版/竖版.png`）/ 系统分享 / 新窗口打开，Esc 与遮罩关闭并归还焦点；24 枚字 = 24 处地标，「塔」同时属于两座；纯前端不读不写数据、不影响护照集章；`LANDMARKS` 缺失时降级为「24 枚印章走丢了」空态；入口：`passport.html` 操作区「玩印章 · 拼一句 →」（未登录门页另有「不登录也能玩：去印章工坊，用 24 枚章拼一句 →」文字链）+ 全站 13 页页脚「印章工坊」（不新增 rail 主导航项）；**验收**：语法 **30/30**（js 26 + data 4）、本地 E2E **190/190**（§17 印章工坊 12 条：17.1–17.12）、console error 0；详见 `docs/印章工坊-v3.2.md`。
- **给下一位旅人的便签（v3.3）**：`js/notes.js`（`window.WFNotes`）+ `css/notes.css` 纯前端派生，**零新表、零新字段、零新请求**：从 `footprints.message` 派生每个地标的「前人便签」——只取 `kind !== "custom"` 且 `landmark_id` 匹配、`message` 去空白后非空的足迹；按 `created_at || visit_date` 升序给该地标**全部到达**（含空 message）编号，便签上的「第 N 位到达这里的人」即其到达序号；昵称为空或「匿名旅人」显示为「一位匿名旅人」；仅取该地标最新一张作为初始展示，其余洗牌进队列，「翻一张」不重复、翻完一轮重洗且排除当前不连出同一张，单张按钮置灰，空态「这里还没有前人留下的便签——你可以是第一个。」+「去这里留一句 →」（`index.html?lm=<id>#checkin`）；全部文本 `esc()` 转义；`WFNotes.show(lm, [])` / `null` 容错回空态。**便签卡**：`存成便签卡` 生成 **1080×1440** 纯 Canvas 海报（墨蓝星点底 + 米白便签纸 + 双线框 + 金色和纸胶带 + 朱砂印章 + 楷体正文自动缩字号 ≤6 行 + 署名 / 日期 / 第 N 位到达这里的人 + 品牌区），弹层 `#noteModal` 预览 / 下载 `前人便签-{地标名}-{YYYYMMDD}.png` / 系统分享 / 新窗口，Esc 只关便签卡（图鉴详情仍开且 body 保持锁定、焦点回 `#amNoteSave`），遮罩同样可关。**联动**：`index.html` 的 `#message` 下新增 `#msgNoteHint`「选填 · 这句话会作为「便签」留在图鉴里，给下一位来这里的人看见。」；`app.js` 发布成功后记录 `state.freshNote`，详情 fresh 横幅插入 `.detail-fresh-note`「已留给下一位：「{≤18 字…}」 · 去图鉴翻翻 →」（原 `.detail-fresh-link` 保留）；`js/me.js` 时间线给带留言的经典地标足迹加 `.tl-note-tag`「便签 · 留给下一位」（自由地点不带）；不新增页面与 rail 导航项；**验收**：语法 **31/31**（js 27 + data 4）、本地 E2E **203/203**（§18 前人便签 13 条：18.1–18.13）、console error 0；详见 `docs/前人便签-v3.3.md`。
- **足迹盲盒 · 抽一张陌生人的车票（v3.4）**：`js/blindbox.js`（`window.WFBlindbox`）+ `css/blindbox.css` 纯前端派生，**零新表、零新字段、零新请求**：从 `footprints` 中取 `kind !== "custom"`、`landmark_id` 在 `LANDMARKS` 中、且有 `id` 的经典地标足迹（按 id 去重；自由地点不计入编号也不进池）作为抽取池；首页 `#daily` 之后、`#explore` 之前新增登机牌式窄卡 `#blindbox`：左留影（加载失败自动回退地标封面，空 message 显示占位文案）、右地标名 + 心情胶囊 +「第 N 站 · 国家 · 大洲」+ 引号包住的那句话 +「—— 昵称 · 第 N 位到达这里的人 · YYYY.MM.DD」（匿名 / 空昵称显示「匿名旅人」、空心情隐藏）+ 车票号 `WF · No.四位数`（id 哈希稳定）；`WFBlindbox.ordinalMap` 按 `created_at || visit_date` 升序给该地标**全部到达**编号（空 message 与匿名同样占号）。**玩法**：默认已抽第一张；「换一张」本轮不重复、进度「第 N / 总数 张」；抽完进入「今天的陌生人都看完了」面板（「去足迹墙看更多 →」`wall.html` +「再抽一轮」重新洗牌）；「去这里打卡 →」登录态直接 `WFApp.focusLandmark` + `WFApp.openCheckin` 预选当前地标（未登录只弹登录框），`href` 同时为 `index.html?lm=<id>#checkin` 可深链；「看攻略 →」`guides.html#<id>`（v3.8 起改 `guide.html?lm=<id>`）；无可用足迹整块隐藏且清空 `data-id` / `data-lm`；`app.js refresh()` 在 `WFDaily.update` 后调用 `WFBlindbox.update(rows)`，刷新保留当前车票并把新足迹追加到队尾（已抽完且来新足迹则从新足迹开启新一轮）；390 下照片在上正文在下竖排、长句长昵称不横向溢出、三按钮可见；不新增页面与 rail 导航项；**验收**：语法 **32/32**（js 28 + data 4）、本地 E2E **214/214**（§19 足迹盲盒 11 条：19.1–19.11）、console error 0；详见 `docs/足迹盲盒-v3.4.md`。
- **世界邮票 · 把走过的路寄给世界（v3.5）**：`js/worldstamp.js`（`window.WFStamps`）+ `css/worldstamp.css` 纯前端 Canvas 派生，**零新表、零新字段、零新请求**：把每一行 `footprints` 画成 **720×860** 方形邮票——象牙纸底 + 随心情淡染 + 细斜线防伪纹 + 四边 `destination-out` 透明齿孔 + 双线内框；顶部「WORLD FOOTPRINTS · 世界邮票」与面值框（`moodInfo`：平静 2 平邮 / 开心 4 / 自由 6 / 想念 8 / 震撼 12 / 疲惫 20 加急，未知或空回退「留影」面值 2）；地名 `fitPlaceName` 单行 56→34px 自适应、放不下改两行 42→30px、超长截断加「…」，不溢出票面；留影 476×476 方形 `cropRect` cover 裁切（竖图 / 横图不拉伸），无图回退地标封面或渐变占位，**视频只取封面 `photo_url`、不读 `video_url`**；左上圆形地标印章（经典朱红 / 自由地点青绿）、右下旋转 -10° 圆形邮戳（`WORLD POSTMARK` + 年份 + 经纬度两行 + 四道波浪销票线）；底部 `国家 · 大洲`、日期、编号 `WF-{年}-{四位}`（id/nickname/date FNV-1a 稳定）、面值 · 心情 · 平邮/加急；下载文件名 `wf-stamp-{id}.png`（清洗非法字符）。**入口**：发布完成详情横幅 `#detailFresh` 增加 `button.detail-fresh-stamp[data-ws-open]`「领取这张邮票 →」（`state.freshRow`，点击叠加 `#wsModal`，z-index 3200 高于详情弹层 300；Esc 只关邮票弹层、详情仍开且滚动锁保留，再 Esc 才关详情；遮罩 / 关闭键可关、焦点归还、blob URL 回收）；`me.html` 地图之后、时间线之前新增 `#meStamps`「我的邮票」深蓝金点邮票架；`passport.html` 24 格护照纸之后、脚注之前新增 `#ppStamps`，**原 24 格 `.pp-stamp` 与已盖计数保持不变**；邮票架按日期新→旧、默认 12 枚、超出显示「展开全部 N 枚 ↓」/「收起邮票 ↑」、无数据整块隐藏；弹层 `#wsModal` 左展台预览 + 右信息四格（发行地 / 编号 / 邮戳 / 心情面值）+「下载邮票 PNG」+ 可选系统分享；390 窄屏邮票架两列、弹层走底部抽屉、无横向溢出；不新增页面与 rail 导航项；**验收**：语法 **33/33**（js 29 + data 4）、本地 E2E **226/226**（§20 世界邮票 12 条：20.1–20.12）、console error 0；详见 `docs/世界邮票-v3.5.md`。
- **那年今日 · 给一年后的自己（v3.6）**：`js/timeletter.js`（`window.WFTimeLetter`）+ `css/timeletter.css` 纯前端派生，**零新表、零新字段、零新请求**：首页 `#daily` 之后、`#blindbox` 之前新增 `#timeLetter` 窄卡（`section.timeletter-strip > .container#timeLetterMount`），从 `rows` 按 `row.visit_date \|\| row.created_at` 的**本地日历月/日**匹配今天且年份更早、正文非空的旧留言（当前年 / 异日 / 空正文不算；年份新→旧、同年 `created_at` 新→旧）：有匹配显示日历票根「12.26 / TODAY / 2026 · 那年今日」+「一年前的今天，你在「埃菲尔铁塔」写下：」+ 引文 / 署名「昵称 · 日期 · 国家 · 欧洲」+ 4:3 微旋转封面（加载失败隐藏）+「换一封回忆 1 / N」循环轮换；无匹配显示「今天还没有人留言；把今天留给 2027 年的自己。」+「写一句，365 天后自动解锁，并盖上一枚时间邮戳。」；入口按钮「写给一年后的自己 →」「我寄出的信 N →」，有到期信时额外出现解锁条「一封寄给今天的信已解锁 / 点开，拆开来自过去的你 →」。**时间信笺**：只存本机 `localStorage` 键 `wf_time_letters_v1`，每封 `{ id, text, createdAt, createdDate, unlockDate, nick }`，≤80 字（`maxlength` + 输入事件按字符截断、空白拦截），`unlockDate = createdDate + 365 天`（本地正午日期计算，跨闰年准确）；写信弹层 `#tmlComposeModal`（横线信纸 `textarea#tmlText`、实时 `N / 80`、「2026.12.26 封存 → 2027.12.26 解锁」、`Ctrl/Cmd + Enter` 提交、成功后 toast「已封存，将在 YYYY.MM.DD 自动解锁。」）；满 365 天到期当天（`daysLeft === 0`）自动解锁：封存期首页 / `me.html` / 列表只显示「已封存 · 还有 N 天」与信封图标，**不渲染正文**，直接 `openRead` 被拒并 toast「还没到解锁时间 · 还有 N 天」；解锁后显示「已解锁 · 时间邮戳」+ 圆形 `365 DAYS` 邮戳，点开 `#tmlReadModal` 左展台 Canvas 900×1200 + 右信息（引文 / 署名 / 时间邮戳），下载 `wf-timeletter-{createdDate}.png`（`toDataURL` 兜底 → `toBlob` 升级）；信笺图 900×1200：深蓝外底金双线框 + 米白横线信纸 + 「WORLD FOOTPRINTS · 时间信笺」+ 标题「写给一年后的自己」+ 封存/拆开日期 + 右上朱砂双圈时间邮戳（`TIME POSTMARK / 那年今日 · 世界足迹 / 365 DAYS`）与三道波浪销票线 + 楷体正文自动换行（36→26px、≤5 行）+ 署名 / 日期 + 朱砂「时」章 + 页脚；封存期 `buildCanvas()` 默认遮住正文（`reveal:true` 或已解锁才显示）。**`me.html` 我与过去的自己**：`.me-stats` 之后、`.me-map-wrap` 之前新增 `#meTimeLetter` 两栏卡——左「那年今日」只匹配当前昵称（忽略大小写 / 空格）+「换一封回忆」+ 写信按钮；右「我寄出的信 · 本机 N 封」已解锁优先、封存按剩余天数近→远，最多 3 张 +「查看全部 N 封 →」+「再写一封 →」，空态「还没有寄出的信。写给一年后的自己，365 天后回到这里，就会收到今天的你。」与常驻缓存提示；清空 `localStorage` 后回到 0 封空态但那年今日仍正常。**弹层与交互**：`#tmlComposeModal` / `#tmlListModal` z-index 3400、`#tmlReadModal` z-index 3420（列表→读信叠层 Esc 先关读信、再关列表并解锁 body），复用 `.modal` 样式、`body.is-locked`、`WFUI.trapFocus / rememberFocus / restoreFocus`、遮罩 / × 关闭、blob URL 回收；390×844 下首页 / me / 弹层无横向溢出，`prefers-reduced-motion` 降级；不新增页面与 rail 导航项；**验收**：语法 **34/34**（js 30 + data 4）、本地 E2E **240/240**（§21 那年今日 14 条：21.1–21.14）、console error 0；详见 `docs/那年今日-v3.6.md`。
- **个人足迹 D3**：`me.html` 地图按时间顺序用金色虚线把足迹连成**路线**（右上角「路线 · 开/关」）；统计条下方 6 个大洲徽标（已点亮金底、未点亮细框）
- **旅人称号 + 集章海报（D4）**：0 初来乍到 / 1–4 刚刚启程 / 5–11 跨洲旅人 / 12–20 远行者 / 21–29 环球候补 / 30–36 环球集章家（v3.15 起按 36 枚体系重新标定，`js/stamp.js` 与 `js/poster.js` 同规则）；护照页与个人页摘要卡显示称号；
  护照页「生成我的集章海报」→ Canvas 750×1334 纯绘制（不加载外域图片，离线也能生成；v3.15 起 36 枚章按 6×6 排布）→ 弹层预览 + 下载 PNG + 系统分享
- **世界留言簿（D1）**：全站 9 个页面的 `<title>`、meta、首屏 eyebrow、关于页新增「为什么叫世界留言簿」小节、全站页脚副标统一

### 版本日志（v2.0 → v3.38）

- **v3.38（已上线 · 2026-12-30）**：**扩展馆藏 · 排序与手气**（按 `docs/扩展馆藏筛选-v3.37.md` 第六节路线「扩展馆藏详情/排序」启动；在 v3.37 扩展馆藏筛选工具条上继续做加法，仅改 `landmarks.html` +10、`js/places.js` +125/−11、`css/places.css` +62，零新代码文件 / 零新页面 / 零数据与后端改动 / 零构建）：① **排序工具条**（`#placesTools` 内 `.pl-search` 后新增 `.pl-sort`：`label[for="placesSort"]`「排序」+ 原生 `select#placesSort` 四档「馆藏编号 / 名称 A–Z / 按类别 / 编号倒序」+ 原生 `button#placesLucky[type="button"]`「手气不错」）；② **4 种排序**（`default` 馆藏编号默认；`name` 名称 `zh-CN` `localeCompare` + 原索引稳定；`category` 历史文明 6 → 建筑奇观 3 → 自然地理 3、未知类别排最后；`reverse` 默认严格逆序 `No.12→No.01`；排序作用于当前大洲 / 关键词筛选结果，卡片 `No.xx` 始终保留原馆藏编号如类别序 `No.01,02,06,09,10,12,03,07,08,04,05,11`，`PLACES` 与 `list()` 顺序不变）；③ **手气不错**（`pickLucky()` 从当前可见结果 `Math.random()` 抽一处写入 `state.lucky`；唯一高亮 `pl-card--lucky`、状态行追加「 · 手气选中 No.xx 名称」、`scrollIntoView({block:"center",behavior:"instant"})` 立即定位、焦点留在按钮；空结果 `#placesLucky.disabled=true` 且 `pickLucky()===""`）；④ **状态与清理**（`state` 扩为 `{shown,total,continent,keyword,sort,lucky}`，`mountOne` 对非法 sort 归一 `default`、校验并清理失效 lucky；chip / 搜索 / `setFilter` / `setSort` / `resetFilter` 均清 lucky；`resetFilter()` 清大洲 / 关键词 / 手气但**保留排序**，刷新页面才复位；排序与手气只作用于图鉴 auto 模式，首页 `#placesStrip` 与显式 `mount(root, items)` 保持不排序；新增导出 `setSort(value)` / `pickLucky()`，既有 `get/list/filter/mount/setFilter/resetFilter/state` 全保留）；⑤ **安全与无障碍**（select / option / 按钮均原生 HTML 静态节点，卡片与状态行仍 `createElement + textContent`，`js/places.js` 无 `innerHTML / eval / fetch / XHR / storage / history / location`；`label for="placesSort"` + 可见词「排序」、`aria-label`、状态行 `role=status aria-live=polite`；≤640px 排序行整行、390 工具条 / 7 chips / 排序下拉 / 手气按钮全在视口内无横溢；新增行 0 注释、`css/places.css` 仍无 `transition / animation / @keyframes / url(`，选择器全 `#atlasExtended` 前缀）。保护边界：`index.html` / `data/places.js` / `js/app.js` / `js/atlas.js` / `js/site.js` / wonders / stories / `js/map*.js` 零改动，地图 23 层 / 15 源与 2D 回退未动，无新表 / 字段 / RLS / Realtime / Storage / 商业 SDK / 外链，商业地图仅预案未接线。审查：老秦 **正式放行（Pass）0 P0 / 0 P1 / P2 3 条登记**，自查修正 3 项（`state.sort` 非法值归一、`pl-card--lucky .pl-visual` 高亮改用 `border-bottom-color`、手气定位 `behavior:"instant"`）。验收：语法 **51/51**（js 44 + data 7）、本地 E2E **511/511**（既有 503 零回归 + §62 扩展馆藏排序与手气八条 62.1–62.8；r1 503/503 但 §62 测试侧 `snap62` 缺嵌套 `state` 字段报错，补齐并调宽屏 select 宽度阈值后 r2 511/511；2026-12-30 22:57:41→23:12:43 约 15 分 02 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；`check-consistency` 终跑 **PASS 110 / FAIL 0 / WARN 0**；详见 `docs/馆藏排序-v3.38.md`。交付：产品提交 **`8be5bb8`**（4 files changed, +198/−12；parent `35d9d82`）已推送 `35d9d82..8be5bb8 main -> main`，文档回填已提交推送；打包与线上冒烟见下方打包行与线上冒烟段。

- **v3.37（已上线 · 2026-12-30）**：**扩展馆藏 · 筛选与搜索**（按 v3.35 `docs/地标扩充-v3.35.md` 第九节路线与 P2-1 启动；仅改 `landmarks.html` +8、`js/places.js` +165/−12、`css/places.css` +105，零新代码文件 / 零新页面 / 零数据与后端改动 / 零构建）：① **工具条**（`#atlasExtended .container` header 后插 `#placesTools`：`#placesChips` 7 枚原生 button chips「全部12 / 亚洲5 / 欧洲3 / 非洲2 / 北美洲1 / 南美洲1 / 大洋洲0」+ `#placesSearch`（`type=search`、`aria-label="搜索扩展馆藏"`、placeholder「搜索地名 / 国家 / 类别 / 关键词」）+ `#placesReset`（默认 hidden）+ `#placesState`（`role=status aria-live=polite`））；② **筛选与搜索**（复用既有 `WFPlaces.filter` 8 字段内存筛选；大洲与关键词叠加；筛选结果保留原馆藏 `No.xx`（搜索「卡帕」仍 `No.05`、亚洲 `No.01–05`、欧洲 `No.06–08`）；无结果含大洋洲 0 隐藏网格显示空态「没有找到匹配的扩展馆藏，试试别的大洲或关键词。」；清空筛选恢复 12 卡、清空输入、chip 回全部、焦点回全部 chip；刷新复位、不写 URL / localStorage / sessionStorage）；③ **动态计数与状态**（`#placesExtendedCount` 由 `WFPlaces.list().length` 动态回填，默认仍逐字「12 处新坐标 · 自由地点足迹」；`#placesState` 默认「共 12 处 · 当前显示 12 处」、筛选态「共 12 处 · 找到 N 处」；`state` 扩为 `{shown,total,continent,keyword}`：图鉴 auto 时 total 恒 12 / shown 命中数，首页 `#placesStrip` 仍 4/4，显式 `mount(root,null/[])` 仍 0/0 返回 false；新增导出 `setFilter({continent,keyword})` / `resetFilter()`，非法大洲归一全部）；④ **安全与无障碍**（chips 只建一次、事件只绑一次 `data-pl-tools/data-pl-bound`，委托 + closest；全部 `createElement`+`textContent`，无 innerHTML / eval / 网络 / 存储 / 外链；原生 button + `aria-pressed`、状态行 role=status、重置后焦点回全部 chip；≤640px 搜索框整行、chips 换行、单列无横溢；新增行 0 注释、0 禁词）；保护边界：`index.html` / `data/places.js` / `js/app.js` / `js/atlas.js` / `js/site.js` / wonders / stories / `js/map*.js` 零改动，地图 23 层 / 15 源与 2D 回退未动，无新表 / RLS / Realtime / Storage / 商业 SDK / 外链，商业地图仅预案未接线。审查：老秦 **正式放行（Pass）0 P0 / 0 P1 / P2 5 条登记**（P2-1 事件按容器绑定、P2-2 重置焦点回全部 chip、P2-3 显式空数据文案回默认 3 项自检已修；P2-4 搜索框原生清除、P2-5 计数小号对比度登记保留）。验收：语法 **51/51**（js 44 + data 7）、本地 E2E **503/503**（既有 495 零回归 + §61 扩展馆藏筛选八条 61.1–61.8；r1 502/503 仅既有 §19.9 图片加载时序，补 `#bbImg` 加载等待后 r2 503/503；2026-12-30 21:42:45→21:58:03 约 15 分 18 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；`check-consistency` 终跑 **PASS 108 / FAIL 0 / WARN 0**；详见 `docs/扩展馆藏筛选-v3.37.md`。交付：产品提交 **`d1df40d`**（4 files changed, +268/−12；parent `f4ba18c`）与文档回填已推送 `f4ba18c..main -> main`；v3.36 文档提交 `f4ba18c` 本轮启动时已重试推送成功（`3aa707d..f4ba18c main -> main`）；打包 zip **12.54 MB / 245 文件**（泄漏检查通过；桌面副本 245 文件 / 16.66 MB），线上只读冒烟通过、见下方打包行与线上冒烟段。

- **v3.36（已上线 · 2026-12-30）**：**快捷入搜 · 全站搜索快捷键**（按既定路线图启动 v3.36：落地 v3.18 起多版路线持续保留的 P2「全局搜索快捷键」；只改全站 `js/site.js` 的 `bindTopSearch()` +56 行，零新文件 / 零 HTML 改动 / 零 CSS 改动 / 零数据与后端改动 / 零构建）：① **快捷键**（`/` 非可编辑焦点且无修饰键无弹层时聚焦 `#topSearchInput` 并全选；`Ctrl+K` / `⌘+K` 无弹层时从任意位置聚焦并全选、`preventDefault`；`Esc` 在搜索框内有值清空并保持焦点 + 派发 `input`，空值失焦）；② **可发现性与无障碍**（运行时把顶栏 `<kbd>Enter</kbd>` 更新为平台提示 Windows `Ctrl K` / macOS `⌘K` 并 `aria-hidden="true"`；`#topSearchInput` 写 `aria-keyshortcuts="Control+K Meta+K /"`；`aria-label="全站搜索"` 与既有 `.top-search:focus-within` 焦点环不变）；③ **边界保护**（`modalStack.length>0` 或 `body.is-locked` 时 `/`、`Ctrl/⌘+K`、输入框 Esc 全部直接返回；`/` 仅在非 `INPUT/TEXTAREA/SELECT/contenteditable` 生效；忽略 `defaultPrevented`、`isComposing`、`keyCode===229`、`altKey`、`shiftKey` 与 `/` 的 `repeat`；`Ctrl/⌘+K` 允许从可编辑区进入全局搜索）；④ **原提交逻辑未改**（Enter 站内联动 `#feedSearch` / 站外跳 `wall.html?q=` 保持原样）；16 页 HTML / CSS / `data/*` / `js/places.js` / `js/app.js` / `js/atlas.js` / `js/map*.js` 零改动；地图 23 层 / 15 源与 2D 回退未动；无新表 / RLS / Realtime / Storage / 商业 SDK / 外链；新增 56 行 0 注释、0 禁词）。审查：老秦 **正式放行（Pass）0 P0 / 0 P1 / P2 3 条登记**（P2-1 空值 Esc 焦点回 body、P2-2 可编辑区 Ctrl+K 进入搜索、P2-3 `<kbd>` 仅展示主快捷键）；自检修正 1 项输入框 Esc 未走 `shortcutBlocked()` 已补。验收：语法 **51/51**（js 44 + data 7）、本地 E2E **495/495**（既有 487 零回归 + §60 快捷入搜八条 60.1–60.8；2026-12-30 20:35:32→20:45:48 约 10 分 16 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；`check-consistency` 终跑 **PASS 106 / FAIL 0 / WARN 0**；详见 `docs/快捷入搜-v3.36.md`。打包 zip **12.53 MB / 244 文件**（泄漏检查通过；桌面副本 244 文件 / 16.62 MB），主提交 **`3aa707d`**（2 files changed, +58/−2；`js/site.js` +56 / `scripts/verify.mjs` 2 行口径；parent `0d2d4c1`）已推送 `ab2e0a0..3aa707d main -> main`，同时带上 v3.35 文档回填 **`0d2d4c1`**，v3.35 残留推送同步完成。

- **v3.35（已上线 · 2026-12-30）**：**地标 / 打卡点扩充 · 扩展馆藏**（响应 2026-12-30 用户恢复项目进化、按既定路线推进 v3.35 需求，采用预研推荐方案《扩展馆藏》/ 路径 B+C）——独立数据 + 纯只读模块，零后端 / 零外链 / 零图片 / 零新表 / 零新页面：① **独立数据与纯模块**（新增 `data/places.js` 挂 `window.PLACES` 12 条：`mogao-caves / leshan-buddha / fujian-tulou / jiuzhaigou / cappadocia / acropolis / versailles / cologne-cathedral / abu-simbel / lalibela / antelope-canyon / easter-island`，字段 `id/name/en/country/continent/category/lat/lng/tier/desc/spot/best`，`tier:"extended"`、`featured` 仅 4 条 `mogao-caves/cappadocia/antelope-canyon/easter-island`、无 `stamp/cover`；`js/places.js` 导出 `window.WFPlaces={get,list,filter,mount,state}`：`get(id)` 精确命中 / 未命中 null；`filter(items,{continent,keyword})` 8 字段筛选；`mount(root,items)` 幂等渲染、显式 null/[] 返 false 隐藏网格显示空态、重复 mount 不叠加、卡片全 `createElement`+`textContent`；`state` 仅内存）；② **首页轻入口**（`index.html` `#timeLetter` 后 `#blindbox` 前插 `#placesStrip`（默认 hidden）：eyebrow「NEW COORDINATES · 新收录的地方」、标题「新收录的地方」、副题、「查看全部扩展馆藏 →」→ `landmarks.html#atlasExtended`、4 张 featured 卡（No.01–04：敦煌莫高窟/卡帕多奇亚/羚羊谷/复活节岛），CTA `index.html?place=<id>#checkin`；`css/places.css` 接 weather.css 后；`data/places.js`+`js/places.js` 接 wonders.js 后 app.js 前）；③ **图鉴扩展馆藏**（`landmarks.html` `.atlas-main` 后 `</main>` 前插 `#atlasExtended`（默认 hidden）：eyebrow「EXTENDED COLLECTION · 扩展馆藏」、标题「扩展馆藏」、计数「12 处新坐标 · 自由地点足迹」、12 卡 No.01–12（desc + 机位 + 时间）、底部口径「不计入 36 枚地标印章与世界护照格…」；`css/places.css` 接 stories.css 后，两脚本接 atlas.js 后 notes.js 前）；④ **?place= 预填**（`js/app.js openFromHash()` 在 `?wonder=` 前新增 `?place=<id>` 分支：`WFPlaces.get(placeId)` 命中 → `openCheckin("custom","custom")` → 填 `#placeName` / 匹配 `#customContinent` → `history.replaceState` 清 query+hash 后 return；未命中自然回落 `?wonder=`/`?lm=`；不改 openCheckin 签名与提交逻辑）；⑤ **锚点与边界**（`#atlasExtended` `scroll-margin-top:88px`；`watchAnchor()` 在挂载/load/`#atlasGrid` 子节点变化时重算滚动，用户 wheel/touchstart/keydown/mousedown 介入即停、8s 后清理；`data/landmarks.js`/`data/wonders.js`/`js/wonders.js`/`wonders.html`/`data/stories.js`/`js/stories.js`/`stories.html`/`js/map*.js` 零改动；不改地图 23 层/15 源与 2D 回退；无新表/RLS/Realtime/商业 SDK/外链图/新页面（仍 16 页）；新代码零注释、零禁词）。验收：语法 **51/51**（js 44 + data 7）、本地 E2E **487/487**（既有 479 零回归 + §59 八条 59.1–59.8；r1 486/487 旧 19.1 因首页新增 section 使盲盒下移、懒图未进视口 → 19.1 补 scrollIntoView+等图；r2 487/487；线上冒烟发现锚点滚动早于图鉴 36 卡渲染 → 补 watchAnchor + r3 终版 487/487 20:00:38→20:11:18 约 10 分 40 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true；§58.8 保护集移出 js/app.js 因方案允许修改）；审查：老秦 **0 P0 / 1 P1（README/docs 回填已闭环）/ P2 5 条登记**，红线 5 项全过；口径检查 `node scripts/check-consistency.mjs` 终跑 **PASS 104 / FAIL 0 / WARN 0**；详见 `docs/地标扩充-v3.35.md`。打包 zip **12.51 MB / 243 文件**（泄漏检查通过；桌面副本 243 文件 / 16.60 MB）、主提交 **`95be5a8`**（7 files changed, +656/−2；新增 `data/places.js` 182 行 / `js/places.js` 141 行 / `css/places.css` 271 行；改 `index.html` +20 / `landmarks.html` +21 / `js/app.js` +19 / `scripts/verify.mjs` 2 增 2 删；parent `b0231c3`）+ 锚点修复 **`ab2e0a0`**（1 file changed, +20/−1；`js/places.js` 修复后 160 行），已推送。

- **v3.34（已上线 · 2026-12-30）**：**地标冷知识 · 藏在图鉴背后的 36 个细节**（响应 2026-12-30 用户「继续丰富我们的资料」需求，团队自选推荐方案：为既有 36 处地标一对一写冷知识档案，做第三个内容资产型独立专题册）——零后端、静态清单 + 纯前端筛选，零图片 / 零 Canvas / 零弹层 / 零请求 / 零存储：① **独立专题页**（新增 `stories.html`：hero 三数字 36/4/36 + 5 枚类别 chips + 搜索栏 + 两列卡片网格 + 空态 + 口径小字；脚本链按纯展示页裁剪，不挂 atlas / notes / weather / chronicle / wonders / app / map 业务脚本）；② **静态数据 + 纯函数模块**（`data/stories.js` 挂 `window.STORIES` 36 条；`js/stories.js` 导出 `window.WFStories={get,filter,mount,state}`：`get(id)` 精确命中 / 未命中 null；`filter(items,opts)` 分类 + 七字段关键词纯函数；`mount(root,items)` 幂等渲染；`state{category,keyword,shown,total}` 仅内存）；③ **图鉴第二入口条**（`landmarks.html` 在 `#atlasWondersEntry` 之后、`atlas-bar-wrap` 之前插 `#atlasStoriesEntry` 单链区块，链接 `stories.html`；既有 36 卡 / 筛选 / 排序 / 收藏 / 弹层 / 编年史 / 便签选择器全不动）。口径：36 条 id 与 `LANDMARKS` 一一对应，不新增可打卡地标、不占印章 / 护照 / 攻略 / 地图打点；四类 历史文明8 / 建筑奇观10 / 自然地理13 / 城市人文5；字段 `id/name/en/country/continent/category/hook/fact`；事实按公开常识整理，用「约 / 之一 / 多种说法」谨慎措辞；筛选态仅内存、刷新复位；不做排行 / 投票 / 预填打卡 / 海报下载；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 471 条断言零回归；`data/landmarks.js` / `data/wonders.js` / `wonders.html` / `js/app.js` / `index.html` / `js/map*.js` 零改动；新代码零注释；审查：老秦 **0 P0 / 0 P1，可进 QA**；验收：语法 **49/49**（js 43 + data 6）、本地 E2E **479/479**（既有 471 零回归 + §58 八条；r1 环境离线中断非产品失败 / r2 一处 chips 测试侧断言口径补齐后 r3 全绿；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/地标冷知识-v3.34.md`。打包 zip **12.49 MB / 239 文件**（泄漏检查通过；桌面副本 239 文件 / 16.53 MB）、主提交 **`e5a0521`**（6 files changed, +902/−2；新增 `data/stories.js` 362 行 / `js/stories.js` 158 行 / `css/stories.css` 193 行 / `stories.html` 176 行；改 `landmarks.html` +11 / `scripts/verify.mjs` 头注释 2/2；parent `6c4fd0e`）。

- **v3.33（已上线 · 2026-12-30）**：**世界之最 · 地球极限档案**（响应 2026-12-30 用户「再加一些世界之最地标」需求，团队自选推荐方案：图鉴外挂篇独立专题册）——零后端、静态清单 + 纯前端筛选，零图片 / 零 Canvas / 零弹层 / 零请求 / 零存储：① **独立专题页**（新增 `wonders.html`：hero 三数字 14/6/6 + 7 枚类别 chips + 搜索栏 + 卡片网格 + 空态 + 口径小字；脚本链按纯展示页裁剪，不挂 atlas / notes / weather / chronicle / map / app 业务脚本）；② **静态数据 + 纯函数模块**（`data/wonders.js` 挂 `window.WONDERS` 14 条；`js/wonders.js` 导出 `window.WFWonders={get,filter,mount,state}`：`get(id)` 精确命中 / 未命中 null；`filter(items,opts)` 分类 + 10 字段关键词纯函数；`mount(root,items)` 幂等渲染；`state{category,keyword,shown,total}` 仅内存）；③ **图鉴入口条**（`landmarks.html` hero 后、`atlas-bar-wrap` 前插 `#atlasWondersEntry` 单链区块，链接 `wonders.html`；既有 36 卡 / 筛选 / 排序 / 收藏 / 弹层 / 编年史 / 便签选择器全不动）；④ **预填自由地点打卡**（`js/app.js` `openFromHash()` 加 `?wonder=<id>#checkin` 分支：命中 `WFWonders.get(id)` 后 `openCheckin("custom","custom")`，预填 `#placeName` / `#customContinent`，`replaceState` 清查询串；未命中回落既有 `?lm=` 逻辑；`index.html` 在 `app.js` 前补 `data/wonders.js → js/wonders.js` 两行 defer）。口径：14 条不占 36 枚图鉴印章、不写入 `LANDMARKS`，打卡记为自由地点足迹；类别 高度3/深度3/面积3/水之最2/历史1/位置2，覆盖六大洲；易变 / 争议数值用「约 / 之一」谨慎措辞；筛选态仅内存、刷新复位；不做排行 / 投票 / 自定义纪录 / 海报下载；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 463 条断言零回归；既有 `WF*` 导出签名只增不改；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦首轮 **P0-1**（首页脚本链未挂 wonders 两模块、预填不可达）→ 补两行 defer → 复审 **P0-1/P1-2 闭环**，终版 **P0=0 / P1=0 / P2=5**（P2-2 样张已补、P2-3 交付链已回填、P2-4 行数达标，余 P2-1 标题层级 / P2-5 观察项登记不阻断）；验收：语法 **47/47**（js 42 + data 5）、本地 E2E **471/471**（既有 463 零回归 + §57 八条；r1 即 471/471 截图后补 / r2 补响应式指标复跑仍全绿；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/世界之最-v3.33.md`。打包 zip **12.46 MB / 234 文件**（泄漏检查通过；桌面副本 234 文件 / 16.44 MB）、主提交 **`b347510`**（8 files changed, +776/−3；新增 `data/wonders.js` 198 行 / `js/wonders.js` 158 行 / `css/wonders.css` 208 行 / `wonders.html` 176 行；改 `index.html` +2 / `js/app.js` +21/−1 / `landmarks.html` +11 / `scripts/verify.mjs` 头注释；parent `e5a3b14`）。
- **v3.32（已上线 · 2026-12-30）**：**世界年鉴 · 大家篇**（足迹墙全员年度汇总条；v3.29 小卡 / v3.30 画像 / v3.31 年历回答「我这一年」，本轮回答「我们这一年」）——零后端、纯前端从页面已加载 `state.rows` 全量公开足迹派生，零 Canvas / 零图片 / 零弹层 / 零请求 / 零存储：① **足迹墙汇总条**（`wall.html` `.wall-hero` 之后、`.feed-bar-wrap` 之前插 `#wallWorldbook` 骨架；`css/worldbook.css` 挂既有 CSS 链末尾；`js/worldbook.js` 挂 `site.js` 后、`wall.js` 前；`js/wall.js` 新增 `renderWorldbook()`，DOMContentLoaded 与 onDelete 删除成功后 `renderFigures()` 后各调用一次）；② **纯派生模块**（`window.WFWorldbook`：`derive(rows, opts)` / `mount(box, rows, opts)` / `state{year,snap}`；纯函数不读 DOM/存储/请求；非数组/空/全非法日期空模型；年份 `opts.year` 该年有行取该年、无行回落最新年；日期全程 UTC 解析 + 闰年校验）；③ **年度聚合与并列裁决**（`travelers` 昵称归一匿名兜底去重；`destinations` `lm:`/`custom:` key 不合并；`continents` 六类白名单；`topLandmark` 并列按 landmarks 索引→id 字典序；`topMonth` 并列取早；`topMood` 六类固定顺序）；④ **文案与安全**（四项计数 位/条/个/个 + 三项事实 最热地标/最忙月份/最常心情；null 占位 `—` 与固定说明；全文本 `textContent`，卡片 0 img/script/a/button；CSS 全 `#wallWorldbook` 开头、无 `:root`/裸元素/动画/url/注释）。口径：年鉴不随 tab/大洲/时间/关键词/分页筛选联动，点赞/评论/关注/收藏不重建；不做年份切换控件 / 下载图 / 留言正文 / 照片头像 / 社交 SDK；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 455 条断言零回归；既有 `WF*` 导出签名只增不改；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦 **PASS（有条件放行）**，**P0=0 / P1=0 / P2=7**（P2-4 样张已补、P2-5 交付链已回填、P2-6 线上冒烟已做、P2-7 行数达标，余 P2-1/2/3 登记不阻断）；验收：语法 **45/45**（js 41 + data 4）、本地 E2E **463/463**（既有 455 零回归 + §56 八条；r1 455/455 测试侧导航未就绪中断 / r2 462/463 测试侧 56.6 相邻遮挡口径，r3 终版全绿；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/世界年鉴-v3.32.md`。打包 zip **12.42 MB / 229 文件**（泄漏检查通过；桌面副本 229 文件 / 16.36 MB）、主提交 **`b934833`**（5 files changed, +404/−2；新增 `js/worldbook.js` 235 行 / `css/worldbook.css` 150 行；改 `wall.html` +4 / `js/wall.js` +13 / `scripts/verify.mjs` 头注释；parent `4f76eab`）。
- **v3.31（已上线 · 2026-12-30）**：**足迹年历**（年度时间叙事，承接 v3.30 画像 / v3.29 单章互补，三者同源 `state.view` 互不替代）——零后端、纯前端把当前昵称公开足迹按到访日期铺成 12 个月迷你年历（周一为首列），零 Canvas / 零弹层 / 零请求 / 零存储：① **个人主页年历窄卡**（`me.html` `#meStamps` 之后、`.tl-head` 之前插 `#meCalendar` 骨架；`css/yearcal.css` 挂 `css/persona.css` 后；`js/yearcal.js` 挂 `persona.js` 后、`me.js` 前；`js/me.js` `renderStamps()` 后调 `renderYearCal()` 同形守卫）；② **纯派生模块**（`window.WFCalendar`：`derive(rows, opts)` / `mount(box, rows, opts)` / `state{nick,rows,landmarks,year,selected,snap}`；纯函数不读 DOM/存储/请求；null/非数组/全非法日期 empty 快照；日期全程 UTC 解析 + 闰年校验，周一为首列 `(getUTCDay+6)%7`）；③ **分组与三档日态**（同日多条全保留不合并；years 降序、默认最新年；12 个月固定成项；无足迹灰字 span / 1 条 `.is-one` 金点 / ≥2 条 `.is-many` 金底 + 条数徽章；默认选中最新有足迹日；详情地点 `slice(0,4)` + `等 k 处`）；④ **交互与安全**（点选更新详情 / selected / aria-pressed、焦点留按钮；多年份下拉切换重绘、焦点留 select，单年份 fixed 年份；昵称 / 地点名 / 日期 / aria 全 `textContent`/`setAttribute`，卡片 0 img/0 script；CSS 全作用域无 `:root`/裸元素/动画/url/注释）。口径：年历按全年 `state.view` 派生，不受时间线筛选影响；非法日期不计入年历但保留在时间线；不做下载卡 / 分享按钮 / 问卷 / 社交 SDK；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 447 条断言零回归；既有 `WF*` 导出签名只增不改；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦 **PASS（有条件放行）**，**P0=0 / P1=0 / P2=6**（P2-5 交付链已回填、P2-6 QA §55 已闭环，余 P2-1/2/3/4 登记不阻断）；验收：语法 **44/44**（js 40 + data 4）、本地 E2E **455/455**（既有 447 零回归 + §55 八条；r1 452/455 三处测试侧 / r2 454/455 一处测试侧，r3 终版全绿 2026-12-30 11:58:38 → 12:08:13 约 9 分 35 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/足迹年历-v3.31.md`。打包 zip **12.40 MB / 226 文件**（泄漏检查通过；桌面副本 226 文件 / 16.31 MB）、主提交 **`14da92c`**（5 files changed, +622/−2；新增 `js/yearcal.js` 320 行 / `css/yearcal.css` 284 行；改 `me.html` +4 / `js/me.js` +12 / `scripts/verify.mjs` 头注释；parent `0bf08a0`）。
- **v3.30（已上线 · 2026-12-30）**：**旅人成分**（创意 #10 Strava Year in Sport 画像标签 / #12 SBTI 免登录娱乐标签，提案 line 98–103 / 114–117）——零后端、纯前端从已有公开足迹派生，零 Canvas / 零弹层 / 零请求 / 零存储：① **个人主页窄卡**（`me.html` `.me-stats` `</dl>` 后、`#meTimeLetter` 前插 `#mePersona` 骨架；`css/persona.css` 挂 `css/me.css` 后；`js/persona.js` 挂 `poster.js` 后、`me.js` 前；`js/me.js` `renderStats()` 后调 `renderPersona()` 同形守卫）；② **纯派生模块**（`window.WFPersona`：`TYPES / derive / captionOf / shareText / mount / copy / state`；纯函数不读 DOM/存储/请求；8 类型 key/label/判词/成分；`n≤1` 直接 starter；昵称 trim/空白折叠/24 码点截断/空→旅人/匿名旅人保留）；③ **判定与成分**（固定序 stamp-hunter→roamer→off-map→note-writer→mood-traveler→seasonal→long-haul，资格 + 0–100 分 + 阈值 30 + 并列靠前；三条成分 label/value/pct，缺失显 `—` 不硬凑；starter `起步 {n} 条` + 两项 `待出发 —`）；④ **复制与安全**（shareText 四行纯文本无链接无 HTML；clipboard 优先 + textarea/execCommand 兜底 + busy 防连点；用户文本全 `textContent`，卡片 0 img/0 script；CSS 全作用域无 `:root`/裸元素/动画/keyframes）。口径：不做下载卡 / 弹层 / 问卷 / 社交 SDK；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 439 条断言零回归；既有 `WF*` 导出签名只增不改；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦 **PASS（有条件放行）**，**P0=0 / P1=0 / P2=8**（P2-5 探针不入包、P2-6 交付链已回填、P2-8 样张已补，余 P2-1/2/3/4/7 登记不阻断）；验收：语法 **43/43**（js 39 + data 4）、本地 E2E **447/447**（既有 439 零回归 + §54 八条；r1 439/439 测试侧导航缺失 abort / r2 444/447 三处测试侧夹具断言，r3 终版全绿 2026-12-30 10:41:11 → 10:50:40 约 9 分 29 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/旅人成分-v3.30.md`。打包 zip **12.38 MB / 223 文件**（泄漏检查通过；桌面副本 223 文件 / 16.25 MB）、主提交 **`94eb116`**（5 files changed, +602/−2；新增 `js/persona.js` 351 行 / `css/persona.css` 233 行；改 `me.html` +4 / `js/me.js` +12 / `scripts/verify.mjs` 头注释；parent `5731b48`）。
- **v3.29（已上线 · 2026-12-30）**：**年鉴小卡**（创意 9 · Spotify Wrapped 故事卡，提案 line 90–96）——零后端、纯前端从既有 `WFReport.state.model` 派生，零封面图 / 零请求 / 零存储：① **七章入口与独立弹层**（`report.html` 七章 stats / continents / months / highlight / mates / next / keyword 章节尾部各加「生成本章小卡」按钮 + `aria-label="生成{章节名}小卡"`；`#rpPosterModal` 之后插 `#rpCardModal` 骨架；`js/reportcards.js` 挂 `window.WFReportCards` 纯派生模块）；② **纯函数与文案**（`CHAPTERS / dataOf / captionOf / fileName`；正常态 / 空态 / allDone / 无消息高光 / 无心情关键词 / 空昵称兜底逐字对齐；文件名 `{year}旅人年鉴-{章节名}-{昵称}.png`，昵称清洗非法字符 / 折叠空白 / 截 24 码点 / 空→旅人）；③ **Canvas 1080×1440**（深青墨底 + 金标题 / 细线 / 几何，宋体标题 + 黑体副文；无 `drawImage` / 外部图片 / emoji 表映射；超长文本折行 / 缩字号；像素非空；`drawCard` 异常返回 false 不外抛）；④ **弹层共存与回收**（`WFUI.lockBody/unlockBody` 双开锁守恒、焦点 trap/restore、Esc 捕获隔离；blob 用完即回收；复制仅纯口语文案不带链接；与海报弹层互不拦截）；⑤ **B-1 跨夜最小修复**（`js/weather.js` `countsOf/recentRows/badgeOf` 三处缺省 now 回退 `getNow()`，收口既有 v3.27 51.5 跨夜日期炸弹；生产无覆写等价原行为）。口径：不做第八章 / 章节重排、不加载封面缩略图、不接社交分享 SDK；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 431 条断言零回归；既有 `WF*` 导出签名只增不改；`js/report.js` 零改动；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦 **有条件放行**，**P0=0 / P1=1（roundRect 已修）/ P2=7**（P2-b/g 已修、P2-f 由 §53 覆盖、P2-a/c/d/e 登记不阻断）；验收：语法 **42/42**（js 38 + data 4）、本地 E2E **439/439**（既有 431 零回归 + §53 八条；r1 438/439 夹具残留 / r2 438/439 既有焦点 flaky / r3 438/439 既有跨夜炸弹，r4 B-1 修复后终版全绿 2026-12-30 00:12:27 → 00:21:52 约 9 分 25 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/年鉴小卡-v3.29.md`。打包 zip **12.36 MB / 220 文件**（泄漏检查通过；桌面副本 220 文件 / 16.19 MB）、主提交 **`56ce44e`**（5 files changed, +892/−6；新增 `js/reportcards.js` 684 行 / `css/reportcards.css` 176 行；改 `report.html` +27/−1 / `js/weather.js` 3 增/3 删 / `scripts/verify.mjs` 头注释；parent `ed50420`）。
- **v3.28（已上线 · 2026-12-29）**：**地标编年史**（创意 7「你是第 N 位到达这里的人」）——零后端、纯前端从已有 footprints 派生经典地标到达名册，零照片 / 零请求 / 零存储：① **详情编年片区**（`landmarks.html` `.am-body` 内 `#amNotes` 后插 `#amChronicle`；`js/chronicle.js` 挂 `window.WFChronicle` 纯派生模块；`js/atlas.js` 详情序列接入 `WFChronicle.show(lm, rows)`，守卫 + `try/catch` 兜底；标题 `{地名}编年史`，有到达「共 N 页 · 从第 1 位到第 N 位」+ 导语，默认最新 5 条、>5 条「展开更早的 N 页 / 收起」，空态「还没有」+ 空态句 + CTA 深链；条目非交互 `<li>`，无按钮 / 链接 / 图片）；② **首屏编年史页统计**（`#atlasFigures` 第 4 格 `#figPages`，标签「编年史页」，取值 `pagesOf(rows)` 经典到达总数，失败显 `—`；既有 `#figSpots` / `#figContinents` / `#figPhotos` 不动）；③ **派生口径**（仅 `kind !== "custom"` 且 id 命中 LANDMARKS；排序 `created_at || visit_date`、展示日期 `visit_date || created_at` `yyyy.mm.dd`；序号升序 1..N、展示最新→最早；重复 id 首条保留、无 id 行成页不进 ordinalMap 键；匿名归一 / 60 码点截断 `…` / 无消息兜底 / 未知 mood 纯文本 / 情绪 emoji 沿用既有表 / 全量 `esc()`）；④ **样式作用域**（新增 `css/chronicle.css`，仅 `#amChronicle` / `.am-chronicle-*` 选择器，复用既有 token，390 收紧间距、长文本换行不溢出，无动画 / 过渡 / keyframes；不碰地图选择器与既有组件样式）。口径：不做排行 / 攀比 / 徽章 / 海报 / 分享图；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 423 条断言零回归；既有 `WF*` 导出签名只增不改；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦 **PASS**，残留 **P0=0 / P1=0 / P2=7**（P2-a ~ P2-g，观察 / 防御性建议）；验收：语法 **41/41**（js 37 + data 4）、本地 E2E **431/431**（既有 423 零回归 + §52 八条；r1 424/426 / r2 430/431 / r3 430/431 为测试写法或夹具问题，r4 终版全绿 2026-12-29 21:41:52 → 21:51:24 约 9 分 32 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/地标编年史-v3.28.md`。打包 zip **12.33 MB / 217 文件**（泄漏检查通过；桌面副本 217 文件 / 16.11 MB）、主提交 **`8762f55`**（5 files changed, +474/−2；新增 `js/chronicle.js` 235 行 / `css/chronicle.css` 214 行；改 `landmarks.html` +17 / `js/atlas.js` +6 / `scripts/verify.mjs` 头注释；parent `e6604a1`）。
- **v3.27（已上线 · 2026-12-29）**：**心事气象台**（功能名「世界情绪气象台」）——零后端、纯前端从已有 footprints 的 `mood` 字段派生，不接真实天气 API、不排先后、不喊最热：① **首页情绪窄条**（`index.html` `#daily` 后 / `#timeLetter` 前插 `#moodcast` 骨架；`js/weather.js` 挂 `window.WFWeather` 纯派生模块；`js/app.js` `refresh()` 在 `WFBlindbox.update` 后、`WFTimeLetter.mountHome` 前接入 `WFWeather.update(state.rows)`，守卫 + `try/catch` 兜底；六枚心情 chip 固定序 开心→震撼→平静→想念→疲惫→自由，带近 7 天计数与 `aria-pressed`，点入列出同心情最多 3 条新→旧足迹，0 条走固定空态；全空 `#moodcast.hidden` 不占位）；② **图鉴天气角标**（`js/atlas.js` `renderGrid()` 卡片 map 内 `badgeOf(state.rows, lm.id)` 计算当日 mood 众数，收藏按钮后插 `.ac-weather` 视觉胶囊 + `.sr-only` 读屏句；无当日数据显「今日无风，等你来写」；不改 `.atlas-card` `data-lm` / `aria-label` / 收藏按钮，排序 / 大洲 / 搜索 / 只看收藏重渲染随 `renderGrid()` 一起重建）；③ **六心情→天气映射**（开心→晴 ☀️ / 震撼→霞光 ✨ / 平静→微风多云 🌤️ / 想念→微雨 🌧️ / 疲惫→起雾 🌫️ / 自由→长风 🍃，各配一句拟人短句）；④ **样式作用域**（新增 `css/weather.css`，仅 `.moodcast-strip` / `.mc-*` / `.ac-weather` 选择器，复用既有 token，390 chips 横滚、列表单列不溢出，`prefers-reduced-motion` 关闭过渡；不碰地图选择器与既有组件样式）。口径：近 7 天本地日历日含今天、`visit_date || created_at`、未知 / 空 mood 排除、首页统计含自由地点 `kind=custom`、角标排除 custom；条列 ≤3 条新→旧、匿名 / 地名兜底；用户文本全 `esc()`、纯文字 + emoji 不加载足迹图片；无新表 / RLS / Realtime / SDK / 请求 / 存储写入 / URL 写入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 415 条断言零回归；既有 `WF*` 导出签名只增不改；地形贴合继续留 DEM 试验分支；商业地图接入仅预案、本轮不接线；审查：老秦 **PASS**，残留 **P0=0 / P1=0 / P2=6**（P2-a ~ P2-f，观察 / 防御性建议）；验收：语法 **40/40**（js 36 + data 4）、本地 E2E **423/423**（既有 415 零回归 + §51 八条；r1 abort / r2 421/423 / r6-try1 422/423 为测试写法或夹具问题，r3/r4/r5 首轮全绿，r6 为 P1 修复后终版 2026-12-29 19:46:34 → 19:55:57 约 9 分 23 秒；`errorCount=0`、`failedIds=[]`、`abort=""`、exit 0、allOk=true）；详见 `docs/心事气象台-v3.27.md`。打包 zip **12.31 MB / 214 文件**（12,909,637 字节，泄漏检查通过；桌面副本 214 文件 / 16.06 MB）、主提交 **`8285bff`**（10 files changed, +1047/−6；新增 `css/weather.css` 370 行 / `js/weather.js` 325 行 / `docs/心事气象台-v3.27.md` 319 行；P1 修复提交 `22301fd`，1 file +1/−1；推送 `7d55e6e..22301fd` → `origin/main`，当前 `22301fd`）、GitHub Pages 已上线（两次部署各轮询 5 次约 50 秒命中；线上 `js/weather.js` 200 len 10054、`css/weather.css` 200 len 7287、`index.html` / `landmarks.html` / `js/app.js` / `js/atlas.js` 均 200 且特征核对通过）并线上只读冒烟通过（`.qa/smoke-v327-online.js`，exit 0、`errors: []`，结果 `.qa/smoke-v327-online.json` / `.log`）。
- **v3.26（已上线 · 2026-12-29）**：**细节打磨**——收口 v3.25 遗留低危 P2，只改两个产品 JS，不做新业务：① **P2-5 跨断点 a11y 重算**（`js/messages.js` `bindEvents()` 注册一次 `matchMedia("(max-width: 768px)")` change 监听 → `syncPaneA11y()`；旧内核回退 `addListener`，`matchMedia` 缺失静默跳过；不重复注册、不新增全局、不改布局 / `hidden` IDL）；② **P2-10 返回列表复位 pane**（`js/messages.js` `backToList()` 末尾调 `showPane("empty")`：`#msgChat.hidden=true`、`#msgPaneEmpty` 可见，清 noprof / notfriend 残留；焦点归还逻辑不变；宽屏不走 `backToList`）；③ **P2-6 admin 监听对称收口**（`js/admin.js` 四个匿名 click 回调提具名函数 `onCancelClick / onOkClick / onRefreshClick / onGateLoginClick`，函数体逐字保留；`destroy()` 对称移除全部 7 组监听；`bindModal` 配置、`bound` 守卫语义、`confirmCtrl.close()` 主路径与 `wasOpen` 兜底不变）；④ **P2-7 / P2-8 / P2-9 口径关闭**（不改产品：`clouds.opacity` 取整口径注明、`aria-label` 冗余观察保留、白昼冷晕线上目检留档）。口径修正：v3.25 报告 §6.5「P2=10」为笔误（含 v3.24 已闭环 4 项重复计入），准确未闭环残留 6 项（P2-5 / P2-6 / P2-10 / P2-7 / P2-8 / P2-9），v3.24 四项已闭环不计入；层 / 源不变（**23 层 / 15 源**），2D 回退与既有 409 条断言零回归；既有 `WF*` 导出不变；本轮无新表 / 新请求 / 新依赖 / 外链运行时脚本、无新增 js 文件；地形贴合继续留待 DEM 试验分支；未来商业地图接入仅作预案、本轮不接线；审查：老秦 **PASS**，残留 **P0=0 / P1=0 / P2=3**（P2-a admin 单触发计数待 stub 覆盖、P2-b 旧内核静默降级、P2-c 口径观察项）；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **415/415**（既有 409 零回归 + §50 六条；r1 414/415 测试写法问题已修，r2 全绿，`errorCount=0`、`failedIds=[]`、exit 0、allOk=true，2026-12-29 17:29:45 → 17:38:59 约 9 分 14 秒）；详见 `docs/细节打磨-v3.26.md`。打包 zip **12.29 MB / 211 文件**（泄漏检查通过：无 .qa / scripts；桌面副本 211 文件 / 16.00 MB）、主提交 **`8b3be8d`**（6 files changed, +338/−15，新文件 `docs/细节打磨-v3.26.md`；推送 `761b015..8b3be8d` → `origin/main`，main 已更新为 `8b3be8d`）、GitHub Pages 已上线（轮询 5 次约 50 秒命中；线上 `js/messages.js` len 41066、`js/admin.js` len 35161、`js/map3d.js` len 66781 三脚本 HTTP 200）并线上只读冒烟通过（`.qa/smoke-v326-online.js`，exit 0、`errors: []`，结果 `.qa/smoke-v326-online.json` / `.log`）。
- **v3.25（已验收 · 2026-12-29）**：**碧海夜云**——白昼海面通透 + 云层夜景 + v3.24 遗留 P2 逐项收口：① **云层夜景**（`js/map3d.js`：`NIGHT_CLOUD_TONE = { bmax: 0.70, bmin: 0, contrast: 0.04, saturation: -0.28, hueRotate: 0 }`、`DAY_CLOUD_TONE = { bmax: 1, bmin: 0, contrast: 0, saturation: 0, hueRotate: 0 }`；`applyDayMode()` clouds 分支显式设 `raster-brightness-max/min`、`raster-contrast`、`raster-saturation`、`raster-hue-rotate` 五 paint；map load 回调以 `applyDayMode()` 取代原 `startNightPulse()`；`getDayLook()` 追加 `clouds:{opacity, brightnessMax, brightnessMin, contrast, saturation, hueRotate, nightTone}` 与 `sea:{cssTint, tintBg, tintBlend}`，旧键全保留；未动 `raster-opacity` 表达式/区间、clouds 源、漂移、`DAY_SAT/DAY_SKY/DAY_HILL`）；② **白昼海面「碧海」**（`css/map3d.css` 纯 CSS：`#map3d.map--3d.is-day` 背景渐变重排；`::before` 平铺薄蓝雾改蓝青三段渐变薄纱 `--sea-veil-top/mid/bottom`，α 0.04/0.06/0.04，保留 `mix-blend-mode:screen` / `z-index:1` / `pointer-events:none`；`::after` 暖橙晕改冷青白微光 opacity 0.12；不命中 2D `#map.map`）；③ **P2-2 admin destroy 收口**（`js/admin.js`：打开态优先 `confirmCtrl.close()` 清 opened / 锁 / 焦点 / 回调 → `confirmCtrl = null`，不可用走 `wasOpen` 兜底，补 `bound = false`）；④ **P2-3 follows token 化**（`css/follows.css`：v3.24 追加段硬编码 rgba 抽 9 个 `#folSoulmates` 作用域 token（`--fol-ghost` / `--why-chip-fg/bg/line` / `--fol-seal-soft` / `--fol-gold-hover` / `--fol-priv-fg/bg/line`），暗面 computed 与 v3.24 逐项一致；新增 `#folSoulmates[data-fol-surface="light"]` 浅色面前瞻覆写钩子，产品默认不挂载；浅色叠 ink 纸面 chip 5.98/5.29、隐私条 6.89/6.11 全 ≥4.5:1；未登记 rgba/hex=0）；⑤ **P2-4 私信面板 a11y**（`js/messages.js`：`isNarrow()` matchMedia `(max-width:768px)`，与 CSS 单栏断点一致；`syncPaneA11y()` 仅窄屏翻转两侧 `aria-hidden`、宽屏两侧 `removeAttribute`；`backToList()` 移除 `is-chat` + `setUrlWith(null)` + 焦点归还触发项/搜索框；Esc 仅窄屏会话态返回列表，宽屏不拦截、不清 `?with=` 深链；会话项 `aria-label`（昵称+未读）、活动项 `aria-current="true"`；**不做模态**——无 role=dialog / aria-modal / body 锁 / WFUI 栈；`messages.html` 未改）；⑥ **P2-5 锁矩阵直驱**（report `#rpPosterBtn`→`#rpPosterModal`、seal `#swPosterSq`→`#swModal`、guide `[data-gq-poster]`→`#gqPosterModal` 浏览器直驱 `WFUI.lockCount()` 0→1→重复仍 1→0 守恒；admin 静态核对 + 同 opts stub 计数 1→1→0→0；落成 E2E §49 断言）；口径检查 `node scripts/check-consistency.mjs` 目标 PASS 82 / FAIL 0 / WARN 0；层 / 源不变（**23 层 / 15 源**），2D 回退与既有功能基线未动；既有 `WF*` 导出不变；本轮无新表 / 新请求 / 新依赖 / 外链运行时脚本、无新增 js 文件；地形贴合（DEM 高程）本轮不做（Terrarium DEM 沙箱被拦、applied=0 不可离线量化），登记遗留后续 DEM 可实测分支；未来商业地图接入仅作预案、本轮不接线；审查：老秦三轮终核 **正式放行（Pass）**，残留 **P0=0 / P1=0 / P2=10**（v3.24 四项 P2 已全部闭环；10 项均低危观察 / 可选优化，登记 v3.26 候选）；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **409/409**（§48 五条 + §49 五条）、console error 0 / pageerror 0；详见 `docs/碧海夜云-v3.25.md`。打包 zip **12.28 MB / 210 文件**（回填后重打；泄漏检查通过；桌面副本 210 文件 / 15.97 MB）、主提交 **`997ae9b`**（9 files changed, +524/−38，create `docs/碧海夜云-v3.25.md`；推送 `e8b8064..997ae9b main -> main`）、GitHub Pages 已上线（第 5 次轮询命中：线上 `js/map3d.js` 含 `NIGHT_CLOUD_TONE` / `bmax: 0.70` / `saturation: -0.28`、`css/map3d.css` 含 `--sea-veil-top`、`js/messages.js` 含 `isNarrow`）并线上只读冒烟通过（`.qa/smoke-v325-online.js`，exit 0、`errors: []`）。
- **v3.24（已验收 · 2026-12-29）**：**同路人 2.0**——多因子可解释推荐 + 隐私边界与可关闭开关 + 11 个存量弹层锁计数统一：① **同路人 2.0 推荐**（`js/match.js` `WFMatch` 扩 `continentSet / monthSet / seasonOf / seasonSet / explain / recommend`；地标重合 Jaccard 为主 + 大洲 + 月份 / 季节弱信号；七级排序 pct → 共同地标数 → 共同大洲 → 共同季节 → 共同月份 → 留影数 → 昵称确定性；Top 3；候选剔除自己 / 匿名旅人 / 已关注 / 无地标 / 自由地点 / pct=0；不读 message / mood / place_name / 评论 / 私信 / 昵称文本，follows / likes / favorites 仅用于排除已关注）；② **隐私边界与可关闭**（`#soulToggle` aria-pressed 开关 + `#soulPrivacy` 说明条 + `#soulOff` 关闭态 + `#soulStatus` aria-live 播报；推荐仅本机计算、不落库、不建画像；开关纯内存、刷新复位，不写 URL / hash / localStorage / sessionStorage / 云端；未登录整段隐藏；被推荐方零感知，无通知 / 请求 / 计数 / 徽标）；③ **可解释规则**（理由行最多 2 条：「同在 <大洲>」「都在 <季节> 出发」；月份仅作排序 tie-break、不出理由；不出现分数 / 留影数 / 昵称序；严禁词可见字符串零命中）；④ **11 文件锁计数统一**（`atlas / notes / wall / parallel / guides / worldstamp / passport / guideposter / report / seal / admin` 直切 `is-locked` → `WFUI.lockBody / unlockBody` 引用计数；`wasOpen` 边界守卫、早退路径不计数、嵌套逐层关闭；`site.js` 新增只读 `WFUI.lockCount()`）；口径检查 `node scripts/check-consistency.mjs` PASS 81 / FAIL 0 / WARN 0，exit 0；层 / 源不变（**23 层 / 15 源**），2D 回退与既有功能基线未动；既有 `WF*` 导出不变；本轮无新表 / 新请求 / 新依赖 / 外链运行时脚本、无新增 js 文件；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **399/399**（§46 七条 + §47 六条）、console error 0 / pageerror 0；详见 `docs/同路人2.0-v3.24.md`。打包 zip **12.26 MB / 209 文件**（回填后重打；泄漏检查通过；桌面副本 209 文件 / 15.92 MB）、主提交 **`8d3093e`**、GitHub Pages 已上线并线上只读冒烟通过（`.qa/smoke-v324-online.js`，exit 0、`errors: []`）。
- **v3.23（已验收 · 2026-12-29）**：**我的时间线**——个人主页时间线筛选 + 时间信到期提醒强化 + 我的足迹年鉴海报，并收口 v3.22 遗留 P2 与存量弹层锁计数：① **个人主页时间线筛选**（`#meTlFilter`：年份 `#tlFY` / 大洲 `#tlFC` / 目的地 `#tlFP` 三下拉 + `#tlFClear` 清空 + `#tlFCount` 计数 + `#meTlEmpty` 空态；纯内存、不写 URL/localStorage、刷新与换昵称复位；目的地下拉为去重名单、随大洲联动；空匹配只显空态、不回退全量）；② **时间信到期提醒强化**（仅 me.html「我与过去的自己」：提醒条 `[data-tml-remind="bar"]` + 三组 `[data-tml-group=due|near|sealed]`；due=已解锁、near=0<daysLeft≤30、sealed=daysLeft>30；提醒条直达读信并锁定焦点；首页未改、无全站徽标、无推送）；③ **我的足迹年鉴海报 1080×1440**（`#meYearbookBtn` → `#yearbookModal`；`WFPoster` 新导出 `drawYearbook/generateYearbook/shareYearbook/closeYearbook`；下载名 `足迹年鉴-<nick>.png`；me.html 新增 `poster.js` defer 挂载；Esc / 遮罩关闭、焦点归还、blob 回收，不影响成就 / 集章海报弹层）；④ **v3.22 遗留 P2 收口**（16 条「好友」→「互关旅人 / 互相关注的旅人」；`#ppAchCount` 补 `aria-live`、`#ppAchShareTip` 补 `role=status`；`site.js` 文件尾换行；preconnect 三域核实为真实源保留；合并 shell.css / style.css 重复 `:focus-visible` 为一条全局规则）；⑤ **存量弹层锁计数统一**（`app.js` 详情 / 打卡 / 灯箱 3 对、`auth.js` 三加一解、`me.js` 灯箱、`timeletter.js` 读信 / 列表 / 写信共 8 对直切锁 → `WFUI.lockBody/unlockBody` 引用计数；保留转换边界守卫与空状态回退）；口径检查 `node scripts/check-consistency.mjs` PASS 78 / FAIL 0 / WARN 0；层 / 源不变（**23 层 / 15 源**），2D 回退与既有功能基线未动；既有 `WF*` 导出不变；本轮无新表 / 新请求 / 新依赖 / 外链运行时脚本；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **386/386**（§42 三条 + §43 三条 + §44 两条 + §45 两条）、console error 0 / pageerror 0；详见 `docs/我的时间线-v3.23.md`。打包 zip **12.24 MB / 208 文件**（回填后重打；桌面副本 208 文件 / 15.87 MB）、主提交 **`4518df1`**、文档回填 **`e1b2d93`**（`ec6029a..4518df1 main -> main`，18 files changed, +1245/−59）、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v323-online.js`，exit 0、`errors: []`）。
- **v3.22（已验收 · 2026-12-28）**：**全局收口 · 先还地基的债**——不做新业务页，集中收口无障碍与弹层行为、口径一致性自动检查、390 快捷导航与安全零花审计：① **WFUI 弹层行为收口**（`WFUI.live / lockBody / unlockBody / bindModal / reduceMotion`；海报 `#posterModal`、成就 `#achModal`、日历 `#fsCalModal`、贺卡 `#fsCardModal`、后台确认框接入；Esc LIFO 栈 / 遮罩 / 焦点圈定 / 关闭归还触发按钮 / aria 补齐；滚动锁引用计数，嵌套关一层不误解锁；确认框 `stack:false` 保留 busy 守卫）；② **全局样式收口**（`css/shell.css` 统一 `:focus-visible` 金 2px 焦点环 + `prefers-reduced-motion` 降级块；`css/style.css` 选择器补 `summary`）；③ **390 快捷导航**（`#quickNav` 由 `site.js` 注入 `<main>` 首子节点，5 项 home / wall / passport / seal / me，当前页 `aria-current=page`；页首静态流内横条、非 fixed 无 z-index，14 页 390 实测 top 58 / bottom 107、不遮挡内容、不与 `#siteRail` 相交、无溢出，1440 隐藏，rail 9 项不污染）；④ **口径一致性自动检查**（新脚本 `scripts/check-consistency.mjs`，只读、`--json` 可选、退出码 0/1，不并入 verify.mjs；核对文件计数 35+4=39、E2E 运行时总数与各 § 条数、docs 引用、占位 hash、脚本挂载、DEM 豁免；实跑 PASS 73 / FAIL 0 / WARN 0 exit 0）；⑤ **安全零花审计**（XSS 落点清单逐文件复核无未转义 P0；RLS / Storage 静态核对 + 线上只读取证：profiles / messages 401、公开读表 200、storage MIME 白名单 + 50MB 上限在位；「站长免登录即最高权限」否决，权限以云端 `is_admin()` RPC 为准）；⑥ **补缺两项**（ink 墨拓托盘对比度上调：环 `rgb(111,106,94)` / 字 `rgb(207,200,184)` / 面 `rgba(111,106,94,0.14)`，字对底 10.92:1，其余三主题不回归；8 页 head 补 preconnect / dns-prefetch：supabase 带 crossorigin，index 另补 arcgis / autonavi / s3，均核实为真实瓦片 / API 源）；层 / 源不变（**23 层 / 15 源**），2D 回退与既有功能基线未动；新导出 API `WFUI`（live / lockBody / unlockBody / bindModal / reduceMotion），既有导出不变；本轮无新表 / 新请求 / 新依赖 / 外链运行时脚本；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **376/376**（§40 七条 + §41 七条）、console error 0 / pageerror 0；详见 `docs/全局收口-v3.22.md`。打包 zip **12.22 MB / 207 文件**（桌面副本 207 文件 / 15.81 MB）、主提交 **`592f14f`** + 日历弹层焦点修复 **`13b7361`**、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v322-online.js`，0 报错）。
- **v3.21（已验收 · 2026-12-28）**：**金榜留痕 · 节日长卷**——继续全站进化，两条非地图 P1 主线 + 一处 v3.20 缺口补齐，地图本轮未动：① **护照集章成就分享**（`#ppAch` 成就区：`#ppAchCount`「已解锁 n / 7 项成就」、`#ppAchList` 7 枚徽章 `data-ach-id / data-got`、`#ppAchShareBtn` 生成按钮、`#ppAchShareTip`；`WFPoster.achievements(pp)` 7 项固定顺序纯派生：启程之印 / 故地重游 / 跨洲旅人 / 六洲同辉 / 半程远征 / 环球集章家 / 自由留影；`shareText(nick, pp)` 一行文案含昵称 / count/total / 称号 / 大洲数，无 URL 无换行；`drawAchievement / generateAchievement / shareAchievement / closeAch`，1080×1440 纯 Canvas 离线成就卡；`#achModal` 弹层 + `#achCopy` 复制 + `#achLive` aria-live + `#achShare` 系统分享 + `#achNewTab`，Esc / 遮罩关闭、锁滚动、焦点归还）；② **世界节日日历视图**（条内入口 `#fsCalOpen`；`#fsCalModal` 16 档地区 chips `#fsCalRegions`、月份导航 `#fsCalPrev / #fsCalMonth / #fsCalNext`、7 列网格 `#fsCalGrid`、当日列表 `#fsCalList`；`WFFestival.calEvents(regionId, year, month)` 纯函数升序，global 单独 / 地区含 global，固定 md 沿用 / 浮动 dates[年份] 按年出现；`openCalendar / closeCalendar / setCalRegion / setCalMonth / selectCalDate`；切地区不调 setRegion、不写 `wf_region_v1`；点节日走既有 `openCard` 贺卡链路；日历状态仅内存）；③ **印章工坊托盘章盘随主题换色**（v3.20 托盘恒朱砂补缺：主题对象补 `trayRing / trayChar / trayFace / traySoft`，变量落到共同祖先 `#swMain`，托盘 `.sw-seal-disc` 环 / 字 / 面 / 软环走 `--sw-seal-*`；cinnabar 回落旧原色，非法主题 false 不变）；层 / 源不变（**23 层 / 15 源**），新导出 API `WFPoster`（achievements / shareText / drawAchievement / generateAchievement / shareAchievement / closeAch）、`WFFestival`（openCalendar / closeCalendar / calEvents / setCalRegion / setCalMonth / selectCalDate），既有导出不变；成就 / 日历 / 主题仅内存、不写 URL / localStorage；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **362/362**（§38 七条 + §39 七条）、console error 0 / pageerror 0；详见 `docs/金榜留痕-v3.21.md`。打包 zip **12.19 MB / 206 文件**（桌面副本 206 文件 / 15.74 MB）、主提交 **`2bdf303`**、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v321-online.js`，0 报错）。
- **v3.20（已验收 · 2026-12-28）**：**四色印谱 · 墙上拾遗**——继续全站进化，两条非地图主线，地图本轮时间盒试修后判定不动：① **足迹墙大洲 × 时间筛选 + 计数 + 图片懒加载**（`#feedRegions` 大洲 chips / `#feedTimes` 时间 chips（全部 / 近 7 天 / 近 30 天 / 今年）/ `#feedCount`「共 N 条」aria-live=polite / `#feedClear` 清空筛选；交集 = 旧 filter × 大洲 × 时间 × 关键词再走 tab 与排序，分页随变化复位；空态新分支「这一片暂时没有足迹」+ 清空 CTA；卡片图 / 缩略图 `loading="lazy"` + `decoding="async"`，占位底色 `#0a121e` 防抖，大图弹层即加载）；② **印章工坊模板扩充 · 四套主题**（`#swThemes` 单选 chips：朱砂 · 宣纸 / 鎏金 · 夜墨 / 青绿 · 山水 / 墨拓 · 素纸；`#swPaper[data-theme]` + CSS 变量即时换肤，方 1080×1080 / 竖 750×1334 海报随主题；`WFSeal.themes()` / `setTheme(id)`，`drawPoster` / `generate` 第 4 参可选主题）；③ **地图本轮未改**：白昼海面 alpha 0.22→0.26 时间盒探针仅 +3~4 L、陆地到 ±4 边界，判定收益不足已回退 0.22，`getDayLook()` / `DAY_*` / 23 层 15 源 / auto 态未动；新导出 API `WFWall`（state / setRegion / setTime / setFilter / setSort / setNow / filtered / filteredIds / resetFilters）、`WFSeal.themes()` / `setTheme(id)`，既有导出不变；筛选与主题仅内存、不写 URL / localStorage；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **348/348**（§36 七条 + §37 六条）、console error 0 / pageerror 0；详见 `docs/四色印谱-v3.20.md`。打包 zip **12.17 MB / 205 文件**（桌面副本 205 文件 / 15.66 MB）、主提交 **`9c7ad6f`**、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v320-online.js`，0 报错）。
- **v3.19（已验收 · 2026-12-28）**：**此间零点 · 图鉴心选**——先夯非地图 P0 基础，再做 P1 感知升级，顺带补 1 项地图短板：① **图鉴排序 × 收藏**（`#atlasSort` 四档：默认编号 / 大洲 / 字母 A–Z / 留影最多；`#atlasFavOnly` 只看收藏 + `#atlasFavCount` 计数；卡片独立 `[data-fav]` 收藏开关不嵌套 button、点击不弹详情；弹窗 `#amFav` 双向同步；收藏存 localStorage `wf_atlas_favs_v1`，刷新恢复、复位不清收藏；空态三档文案）；② **跨年「我的时区零点倒计时」**（`#nyTz` 面板：本地时区名 / 偏移标签 / 本地时钟 / 距零点倒计时 / 零点亮起时亮灯数 / 同偏移站名；`getMyZero()` 六档偏移复算一致；跨零点并入小时、无负号；`setTzOffset()` 仅内存覆盖）；③ **白昼海面薄蓝雾**（纯 CSS `.map--3d.is-day::before` 叠 `rgba(96,158,222,0.22)` + screen，未改 `DAY_SAT/DAY_SKY/DAY_HILL` 与 `getDayLook()`；auto 夜态不叠雾；海面 oceanL 79→90 / oceanR 73→99，陆地 ±4 内未洗白）；层 / 源数量不变（**23 层 / 15 源**），新导出 API `WFAtlas`（state / setSort / setFavOnly / toggleFav / isFav / favs / filtered / filteredIds / reset）、`WFNewYear.getMyZero()` / `setTzOffset()`，既有导出不变；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **335/335**（§34 七条 + §35 六条）、console error 0 / pageerror 0；详见 `docs/此间零点-v3.19.md`。打包 zip **12.15 MB / 204 文件**（桌面副本 204 文件 / 15.61 MB）、主提交 **`451a5a0`**、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v319-online.js`，0 报错）。
- **v3.18（已验收 · 2026-12-28）**：**白昼清晖 · 日下金轮 · 印卷终章金印 · 对标落地与攻略速查**——在 v3.17 23 层 / 15 源之上只加不破：① **白昼清晖**（day 态五项联动：sat 四值 0.74 / 0.10 / 0.15 / -0.02、hillshade 插值压到约 1/3 与提亮三色、sky 七值、`is-day` 亮蓝背景与辉光、云层 +0.06；切回 auto 全还原；右缘亮度实测 10→110）；② **日下金轮**（Marker 挂在 `solar()` 直射点，金轮徽记 + 光晕呼吸 + 坐标胶囊，背面自动隐身，与金环对跖 180°；未新增 layer / source）；③ **印卷终章金印**（36/36 末尾追加金色「证」印 + 落款「环球集章家 · 6 洲 30 国 · 约 127,514 km」）；④ **对标落地**：光柱按 DEM 高程贴地（`getTerrainLift()`，zoom < 3.2 全景不抬升）、`#map3d` 作用域 Apple 式双档玻璃控件；⑤ **全站攻略速查**（季节 × 天数 chips 叠加大洲 / 关键词；实测春 30 / 夏 18 / 秋 35 / 冬 13 / 四季 2，半日–1 天 27 / 2 天 9 / 3 天+ 0）；层 / 源数量不变（**23 层 / 15 源**），新导出 API `getDayLook` / `getSunMark` / `getTerrainLift`，`getTourScroll` 返回值加 `final` 字段，`WFGuides` 加 `seasonTags` / `setQuickFilter` / `quickCounts`（门面代理）；未来商业地图接入仅作预案、本轮不接线；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **322/322**（§31 六条 + §32 六条 + §33 四条）、console error 0 / pageerror 0；详见 `docs/白昼清晖-v3.18.md`。打包 zip 12.13 MB / 203 文件（桌面副本 203 文件 / 15.56 MB）、主提交 `a9bc39e`、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v318-online.js`，0 报错）。
- **v3.17（已验收 · 2026-12-28）**：**昼夜双生 · 环球印卷**——在 v3.16 23 层 / 15 源之上只加不破：① **白昼模式**（`auto` / `day` 状态机，`#map3dDay` 按钮切换；day 态隐藏 10 个夜侧图层、卫星调色 0.64 / 0.05 / 0.20、云层 opacity +0.06，切回还原；2D 隐藏按钮、不写 localStorage）；② **城市灯呼吸**（auto + 3D + 非减动效下 halo 0.60–0.80 / glow 0.45–0.55 正弦起伏，暂停条件还原基线 0.70 / 0.50）；③ **环球印卷**（巡游卷轴条逐站追加 19px 朱砂圆印，标题计数到「36 枚已盖满」，停止巡游归零）；层 / 源数量不变（**23 层 / 15 源**），新导出 API `setDayMode` / `getDayMode` / `getNightPulse` / `getTourScroll`（`WFMap` 门面代理）；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **306/306**（新增 §30 六条）、console error 0 / pageerror 0；详见 `docs/昼夜双生-v3.17.md`。打包 zip 12.11 MB / 202 文件（桌面副本 202 文件 / 15.50 MB）、主提交 `8c2351a`、GitHub Pages 已上线并线上冒烟通过（`.qa/smoke-v317-online.js`，0 报错）。
- **v3.16（已验收 · 2026-12-27）**：**云海落印**——在 v3.15 36 站 / 21 层 / 13 源之上做加法：① 程序化写实云层（`scripts/gen-clouds.mjs` 纯 Node 生成 1024×512 等距圆柱云贴图 `assets/img/clouds-equirect.png`，MapLibre `clouds` image 源 + raster 层，hillshade 之后 / night 之前，透明度随 zoom 插值、3.2s 东移 +0.5°）；② 落印仪式（光柱 `.pin-stamp` 朱砂章字 + 巡游卡片 `.map3d-tour-seal` 小印，新 API `getStamp()`）、金环刻度珠 8 点（`meridianBeads`，回归线 / 极圈）、光柱已打卡 / 夜侧层次；③ 跨年接力 24 → **36 站 / 23 小时**（首站米尔福德峡湾 UTC+13 → 末站波拉波拉 UTC−10，6 洲 30 国），rail 注入「跨年接力」入口（8 → 9 项），首页 hero 常驻 ghost 按钮；最终 **23 层 / 15 源**，新 API `getClouds()`；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **300/300**（新增 §29 六条）、console error 0 / pageerror 0；详见 `docs/云海落印-v3.16.md`。打包 12.10 MB / 201 文件（桌面副本 201 文件 / 15.48 MB），已推送 `main`（6ad7c70）并上线 GitHub Pages，线上冒烟通过；详见 `docs/云海落印-v3.16.md`。
- **v2.0**：世界护照（原 12 枚章）+ 好友私信（互关才能聊）+ 此刻世界滚动条 + 个人足迹路线/六大洲 + 旅人称号/集章海报 + 「世界留言簿」D1 概念包装
- **v2.1**：Storage 删除策略 `photos_delete_own`；删足迹同步清 Storage 图片/视频/封面
- **v2.2**：账号全链路与邮件策略收尾（Confirm email 关闭、注册即登录、忘记密码纯说明）；自动化工作流上线（`verify.mjs` / `pack.mjs` / `healthcheck.mjs`）；文档对齐
- **v2.3**：世界在发生——此刻世界接 Supabase Realtime（`schema-v2.3-realtime.sql`）、今日一景、同路人足迹重合度、P3 修正
- **v2.4**：私信秒达——`subscribeMessages` 接 Realtime（实测 354ms 上屏），3s 轮询保留兜底
- **v2.5**：实时收官——`subscribeTable` / `subscribeMessages` 增 `onUpdate`、新增 `subscribePresence`（channel `wf:online`）；**已读秒回**（对方已读→发送方气泡「送达」秒变「已读」，约 1s）；首页 `#nowOnline`「**N 位旅人在线**」（真机 2 人、关页 3 秒内回落；本地/断线 hidden）
- **v2.6**：**地标扩容 12→24**（`data/landmarks.js` 追加 12 条、12 张新封面 1400×1050 来源 `docs/图片来源-v2.6.md`、全站硬编码 12→动态 `LANDMARKS.length`/静态回退 24；图鉴 24 卡、地图 24 点、护照 24 枚章 6×4、`passport.html`「PAGE 01 · 24 STAMPS」「COMPLETE 24/24」、海报 6×4）；**世界攻略 + 行程拼盘**（`guides.html` / `css/guides.css` / `js/guides.js`（`window.WFGuides`）/ `data/guides.js` 24 key；24 卡 + 大洲 chips + 搜索 + 详情弹层 + 2/3/5/7 天确定性装箱 + 空态 + 首屏提示；全站 rail 加「攻略」，index 今日一景旁/图鉴/app.js 详情弹窗均有入口）；称号档位按 24 枚体系重标定（0 初来乍到 / 1–3 刚刚启程 / 4–8 跨洲旅人 / 9–14 远行者 / 15–20 环球候补 / 21–24 环球集章家）；收尾已修 guides 窄屏筛选条溢出、海报大洲行 fitText + 底部两行上移、`guides.html` `<noscript>`、集满 COMPLETE 钢印不压格、to-top 避让发布 FAB、搜索框 focus-visible 金色描边、6 张弹层封面取景上移、360 顶栏微调；验收 语法 23/23、本地 E2E 119/119（§11 v2.5、§12 v2.6；新增 390 视口横向溢出 + 12.6b 称号档位断言）、console error 0；`pack.mjs` → zip 8.14MB / 120 文件，桌面副本 120 文件；`docs/回归报告-v2.6-找茬.md`（通过，P1/P2 已关闭）、`docs/视觉走查-v2.6-青墨.md`（含 360 顶栏补修记录）已生成
- **v2.7（已验收 · 2026-12-22）**：**2026 旅人年鉴**——新增 `report.html` / `css/report.css` / `js/report.js`（`window.WFReport`），纯派生七章年度报告（数字 / 大洲 / 月份 / 高光 / 同路人 / 下一站 / 年度关键词）+ 750×1334 海报；支持 `report.html?nick=<昵称>`、未登录门页、查无此人/匿名与 0 足迹空态；**验收**：语法 24/24（js 22 + data 2；`data/holidays.js` 属 v2.8 数据，不计入 v2.7 口径）、本地 E2E 140/140（§13 新增 21 条，13.0–13.13）、console error 0；QA `docs/回归报告-v2.7-找茬.md` 通过、P1/P2 已关闭；视觉走查 `docs/视觉走查-v2.7-青墨.md` 无 P1、整体可用；GitHub 仓库与 GitHub Pages 已上线，v2.7 已推送；打包：zip 8.50 MB / 164 文件（泄漏检查通过），桌面副本 164 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。

- **v2.8（已验收 · 2026-12-23）**：**世界节日 · 节日祝福与提醒**——`data/holidays.js`（`window.WFHolidays`，15 地区 + `global` 共 113 条，2026/2027 日期）+ `js/festival.js`（`window.WFFestival`）+ `css/festival.css`；首页 `#festivalStrip` 三态 today/soon≤14/later、15 地区切换（localStorage→时区→cn）、贺卡 1080×1440 Canvas（下载 `wf-festival-{id}-{YYYYMMDD}.png` / 复制祝福语）；零新 SQL/新表/新请求；验收：语法 **26/26**（js 23 + data 3）、本地 E2E **154/154**（§14 新增 14 条，14.1–14.11 + 14.4b/14.5b/14.6b）、console error 0；QA `docs/回归报告-v2.8-找茬.md` 通过、P1/P2 已关闭（唯一 P1 为 E2E 测试代码日期硬耦合修复，产品代码 0 改动；7 条 P3 备忘）；视觉走查 `docs/视觉走查-v2.8-青墨.md` 整体可用、与全站设计语言协调（2 P1 + 2 P2 已修，P3 保留建议）；GitHub 仓库与 GitHub Pages 已上线，v2.8 已推送（0fc5fd4）；打包：zip 8.50 MB / 164 文件（泄漏检查通过），桌面副本 164 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- **v2.9（已验收 · 2026-12-23）**：**站长后台**——新增 `admin.html` + `css/admin.css` + `js/admin.js`（`window.WFAdmin`）与 `supabase/schema-v2.9-admin.sql`（云端已执行：`admins` 管理员名单表 / `is_admin()` / 三条管理员删除 RLS / RPC `admin_overview`、`admin_list_users`、`admin_delete_footprint`；前端不可读管理员名单）；三态页面 + 概览 6 卡（用户 / 足迹 / 评论 / 点赞 / 关注 / 私信）+ 足迹 / 评论 / 用户三 tab + 删除确认弹层（默认焦点「取消」、Esc / 遮罩取消、先 RPC 后 `storage.remove`、storage 失败提示「记录已删，文件清理失败」）；头像菜单新增默认隐藏的「站长后台」入口仅管理员可见；`admin.html` 带 `noindex,nofollow`，不新增 rail 主导航项；验收：语法 **27/27**（js 24 + data 3）、本地 E2E **165/165**（§15 站长后台 11 条，15.1–15.8）、console error 0；QA `docs/回归报告-v2.9-找茬.md` 通过（P0=0、P1=0；P2=2 已修并复测关闭，P3=9 条备忘，独立探针 21/21 分组通过）；视觉走查 `docs/视觉走查-v2.9-青墨.md` 整体通过、与全站是一家（1 P1 + 4 P2 已全部只改 `css/admin.css` 修复，对比度 70/70 PASS，P3 9 条备忘）；GitHub 仓库与 GitHub Pages 已上线（v2.7 `a5b5bbc` → v2.8 `0fc5fd4` 已推送），v2.9 已推送上线（`3c1a816` → 线上冒烟补丁 `0ce0a8b` / `c5bb02a`）；打包：zip 8.50 MB / 164 文件（泄漏检查通过），桌面副本 164 文件（`node scripts/pack.mjs --sync-desktop`，2026-12-23）。
- **v3.0（2026-12-23）**：**我的足迹 · 秒开优化（修「点我的卡顿」）**——`me.html` / `js/me.js` / `css/me.css` / `js/store.js`；缓存先画 + 加载态 `#meLoading` + 出错态 `#meRetry`（失败不再误报「没有找到」）+ 云端读并行（看自己/未登录只发 3 个）+ `cloudRead` 18s/12s + 查询 `abortSignal` 与 `.retry(false)`（关掉 supabase SDK 内置重试叠加）；自查看空文案改为「去留下第一张」；全站 11 页外部 `<script>` 统一 `defer`（并行下载）；验收：`verify` 语法 **27/27**、本地 E2E **165/165**、专项云 mock **15/15**（`.qa/e2e-me-v30.js`）；详见 `docs/我的足迹-v3.0-秒开优化.md`。
- **v3.0.2（2026-12-23）**：**defer 时序修复**——外部脚本加 `defer` 后，脚本执行期间 `document.readyState` 已是 `"interactive"`，`js/admin.js` / `daily.js` / `festival.js` / `guides.js` / `messages.js` / `passport.js` / `report.js` / `ticker.js` 的启动判断从 `=== "loading"` 改为 `!== "complete"`，恢复「等 DOMContentLoaded 再启动」的原有顺序（修复站长后台页脚误显示「本地演示模式」：`boot()` 早于 `WFAuth.init()` 读到 mode 未就绪）；验收：`verify` 语法 **27/27**、本地 E2E **165/165**、专项云 mock **15/15**；另收录 `docs/创意总监-首批创意提案.md`（12 个市面案例扫描 + 10 个可落地创意 + Top 3 推荐）。
- **v3.1（2026-12-24）**：**2027 世界跨年接力**（创意总监提案 Top 2 · 时效最强项）——新增 `newyear.html` / `js/newyear.js`（`window.WFNewYear`）/ `data/newyear.js`（`window.WFNewYearData`）/ `css/newyear.css`：24 座地标按真实时区依次点亮（悉尼歌剧院 → 大峡谷，北京时间 2026.12.31 21:00 → 2027.01.01 15:00，首尾 18 小时）；倒计时 / 直播 / 回放 / 淡季四态、试演（18 小时压缩成 10 秒）、24 站实时时钟、光路点击跳卡、空态兜底；首页节日条在跨年窗口与元旦追加「看 2027 跨年接力 →」，全站 11 页页脚增加「跨年接力」；纯前端零后端；验收：语法 **29/29**（js 25 + data 4）、本地 E2E **178/178**（§16 13 条）、console error 0；详见 `docs/世界跨年接力-v3.1.md`。
- **v3.2（2026-12-24）**：**印章工坊 · 二十四字印章拼句**（创意总监提案 Top 3「二十四字印章拼句」）——新增 `seal.html` / `css/seal.css` / `js/seal.js`（`window.WFSeal`）：24 枚汉字章盘（两枚「塔」分别来自吉萨金字塔与埃菲尔铁塔）+ 米白印面（2–7 枚、可重复、点章取下、退一枚 / 全部取走）+ 即时出处卡（「塔」合并两地标）+ 示例（山海 / 城墙 / 钟塔）+ 复制分享链接 + `?seal=` 深链直达与容错 + 方形 1080×1080 / 竖版 750×1334 Canvas 海报（弹层预览 / 下载 / 系统分享，Esc 与遮罩关闭并归还焦点）+ 数据缺失空态；`passport.html` 操作区新增「玩印章 · 拼一句 →」（未登录门页也有文字链入口），`passport.html?seal=` 自动跳转 `seal.html?seal=`，全站 13 页页脚增加「印章工坊」（不新增 rail 主导航项）；纯前端零后端、不写任何数据；验收：语法 **30/30**（js 26 + data 4）、本地 E2E **190/190**（§17 12 条，17.1–17.12）、console error 0；详见 `docs/印章工坊-v3.2.md`。
- **v3.3（2026-12-24）**：**给下一位旅人的便签**（创意总监提案 Top 1「给下一位旅人的便签」）——新增 `js/notes.js` / `css/notes.css`，接入 `landmarks.html` / `js/atlas.js` / `index.html` / `js/app.js` / `js/me.js` / `me.html`：零后端，复用 `footprints.message` 派生每座地标的「前人便签叠」（图鉴详情右侧栏，最新一张初始、「翻一张」不重复洗牌、单张置灰、空态带「去这里留一句 →」）；1080×1440 便签卡 Canvas（米白便签 + 金胶带 + 朱砂章 + 楷体自动缩字号），弹层预览 / 下载 / 分享 / 新窗口，Esc / 遮罩关闭归还焦点；首页打卡表单 `#msgNoteHint` 提示这句话会成为「便签」，发布完成横幅新增「已留给下一位：「…」 · 去图鉴翻翻 →」；`me.html` 时间线加「便签 · 留给下一位」小标；不新增页面 / 导航项 / 数据表 / 请求；验收：语法 **31/31**（js 27 + data 4）、本地 E2E **203/203**（§18 13 条，18.1–18.13）、console error 0；详见 `docs/前人便签-v3.3.md`。
- **v3.4（2026-12-24）**：**足迹盲盒 · 抽一张陌生人的车票**（创意总监提案「彩蛋」第 4 号创意）——新增 `js/blindbox.js` / `css/blindbox.css`，接入 `index.html` / `js/app.js`：首页今日一景之后新增登机牌式窄卡，从经典地标足迹随机抽一位陌生旅人的真实留影（封面回退、心情胶囊、第 N 位到达、匿名归一、车票号）；「换一张」本轮不重复、抽完「今天的陌生人都看完了」→ 去足迹墙 / 再抽一轮；「去这里打卡 →」直达 `?lm=` 预选弹窗、「看攻略 →」直达攻略深链；`refresh()` 保留当前车票并追加新足迹到队尾；无可用足迹整块隐藏；不新增页面 / 导航项 / 数据表 / 请求；验收：语法 **32/32**（js 28 + data 4）、本地 E2E **214/214**（§19 11 条，19.1–19.11）、console error 0；详见 `docs/足迹盲盒-v3.4.md`。
- **v3.5（2026-12-26）**：**世界邮票 · 把走过的路寄给世界**（创意总监提案「彩蛋」第 5 号创意）——新增 `js/worldstamp.js` / `css/worldstamp.css`，接入 `index.html` / `me.html` / `passport.html` / `js/app.js` / `js/me.js` / `js/passport.js`：每次留影生成 720×860 Canvas 方形邮票（六种心情面值 2/4/6/8/12/20、透明齿孔边、地标印章、长地名自适应、日期、编号 `WF-年-四位`、经纬度邮戳、自由地点占位、视频取封面、横竖图 1:1 裁切不拉伸）；发布完成横幅「领取这张邮票 →」、`me.html` 地图与时间线之间、`passport.html` 24 格护照下方各一组「我的邮票」邮票架（新→旧、默认 12 枚 + 展开全部）；弹层预览 / 下载 `wf-stamp-{id}.png` / 系统分享，叠层 z-index 3200 且 Esc 只关邮票弹层；不新增页面 / 导航项 / 数据表 / 请求；验收：语法 **33/33**（js 29 + data 4）、本地 E2E **226/226**（§20 12 条，20.1–20.12）、console error 0；详见 `docs/世界邮票-v3.5.md`。
- **v3.6（2026-12-26）**：**那年今日 · 给一年后的自己**（创意总监提案「彩蛋」第 6 号创意）——新增 `js/timeletter.js` / `css/timeletter.css`，接入 `index.html` / `me.html` / `js/app.js` / `js/me.js`：首页今日一景下方窄卡按本地月/日展示「那年今日」（多条可换一封回忆），无匹配显示「把今天留给 2027 年的自己」；≤80 字时间信只存本机 `localStorage`（`wf_time_letters_v1`，界面明示清缓存丢失），满 365 天到期当天解锁并盖时间邮戳，可读信并下载 900×1200 时间信笺 PNG（封存期默认遮正文）；`me.html` 统计与地图之间新增「我与过去的自己」两栏卡（只看自己的那年今日 + 本机寄出的信）；列表→读信叠层 z-index 3400/3420 且 Esc 逐层关闭；不新增页面 / 导航项 / 数据表 / 请求；验收：语法 **34/34**（js 30 + data 4）、本地 E2E **240/240**（§21 14 条，21.1–21.14）、console error 0；详见 `docs/那年今日-v3.6.md`。
- **v3.7（2026-12-26，第 1 步）**：**世界攻略 · 先选大洲，再按国家读**——改 `guides.html` / `js/guides.js` / `css/guides.css`：`guides.html` 默认变为 6 张「大洲入口卡」（拼图封面 + 份数 / 国家 / 天数 + 代表地标）+ 24 份攻略总目录；点某洲进入 `guides.html?c=asia` 等大洲页，按国家分组（多国地标卡片网格、单国收进两列横版橱窗、顶部国家 chips 平滑跳转），hero / 统计 / 搜索框 / 行程拼盘只算本洲；`guides.html?c=all` 保留 24 张卡片全部索引；`#<id>` 深链、Esc 焦点归还与 `?c=` 参数全兼容（跨洲深链兜底切 `?c=all`、中文 `?c=亚洲` 规范成 slug、支持浏览器后退）；不新增页面 / 导航项 / 数据表 / 请求；单地标独立攻略页 `guide.html?lm=<id>` 留待第 2 步；验收：语法 **34/34**、本地 E2E **243/243**（§12 22 条含 12.7–12.20 v3.7 大洲导航断言）、console error 0；视觉走查修复 390 大洲页金色标题被裁切、目录矮列空面板、入口卡描述不齐与 hero 收紧；详见 `docs/世界攻略-v3.7.md`。
- **v3.8（2026-12-26，第 2 步）**：**单站攻略页 `guide.html?lm=<id>`**——新增 `guide.html` / `css/guide.css` / `js/guide.js`（`window.WFGuide`，24 项 `LANDMARKS × GUIDES` 配对）：hero 面包屑 + 中英文名 + hook + 3 动作 + 3 速览 + 4:5 封面、吸顶 6 章导航（怎么去 / 亮点玩法 / 实用贴士 / 怎么拍 / 推荐路线 / 顺路去，scroll spy + `aria-current`）、6 张章节卡、sticky 档案与接着排、同洲上一站 / 下一站（非循环，边缘占位）、同国优先相关 4 卡、一键复制本页链接（clipboard → `execCommand` 回退，2.2 秒恢复，`#gqLive` 播报）、`TouristAttraction` + `BreadcrumbList` JSON-LD、完整 description / canonical / og / twitter 动态写入、无 `?lm=` / 无效 id 空态（`noindex,follow`、canonical 回 `guides.html`）；`js/guides.js` 卡片主按钮 / 目录 / 拼盘步骤 / 弹层 `#gdmFull` 与 `js/app.js` / `atlas.js` / `blindbox.js` / `daily.js` / `report.js` 全站「看攻略」全部迁到 `guide.html?lm=<id>`，卡片右上角「速览」与旧 `guides.html#<id>` 深链继续兼容弹层；新增 `sitemap.xml`（27 URL）与 `robots.txt`；验收：语法 **35/35**（js 31 + data 4）、本地 E2E **254/254**（§12 23 条含 12.15b；新增 §22 单站攻略页 10 条 22.1–22.10）、console error 0；E2E 抓到并修 `section.gq-chapter` 的 `scroll-margin-top` 被全局 `section[id]` 76px 盖住的问题；详见 `docs/世界攻略-v3.8.md`。
- **v3.9（2026-12-27）**：**单站攻略分享海报**——新增 `js/guideposter.js`（`window.WFGuidePoster`），改 `guide.html` / `js/guide.js` / `css/guide.css`：1080×1440 纯 Canvas 海报（封面 610px / 品牌与 `GUIDE No.xx / 24` 胶囊 / 圆形汉字印章 / 大标题 + 英文斜体 + 金色 hook / 3 项速览 / 6 张摘要卡 / 页脚公开网址）；单站页 hero 与文末各增「生成攻略海报」按钮；弹层 `#gqPosterModal` 预览 + 下载 PNG（`世界攻略-<地名>.png`）+ 可选系统分享 + 复制本页链接（2.2 秒「已复制 ✓」+ `#gqLive`）；Esc / 遮罩 / 关闭按钮关闭并归还焦点、blob URL 回收、封面协议白名单、弹层文本全 `esc()`；390 窄屏单栏可滚动、按钮均在屏内；不改旧攻略弹层；验收：语法 **36/36**（js 32 + data 4）、本地 E2E **261/261**（新增 §23 攻略海报 7 条 23.1–23.7）、console error 0；详见 `docs/世界攻略-v3.9.md`。
- **v3.15（2026-12-27）**：**金环经纬 · 万灯初上 · 36 站世界足迹**——地标 24→36（`data/landmarks.js` 追加 12 条、`data/guides.js` 补 12 份攻略、12 张新封面来源 `docs/图片来源-v3.15.md`；分布亚洲 10 / 欧洲 9 / 非洲 5 / 北美洲 4 / 南美洲 4 / 大洋洲 4，共 30 国；36 枚章 35 字，称号六档重标定，护照 / 海报 / 印章工坊 / 攻略 / 图鉴 / 平行证书等派生口径全部 36；`sitemap.xml` 39 条）；写实质感升级（`js/map3d.js` + `css/map3d.css`，保留高德卫星 style=6 主源与全部旧图层 id / 顺序契约：卫星调色自然通透、地形 hillshade 随 zoom 插值、夜半球 0.70 + 3 条暮光渐变带 + 晨昏线三层柔化、城市灯 129→260 三层、32 星点 + 斜向银河带 + 双层大气环 + 朝阳暖辉光 + 慢速闪烁层）；创意签名「金环经纬 · 万灯初上」四件套（午夜金环子午环三层随站 500ms 摆动 / 光粒 Comet 两层 1500ms 飞行 / 36 柱按经度东→西 792ms 依次点亮 / 一洲一色温 + 柱高层次）；全图 21 层 / 13 源；新增导出 API `WFMap3D.getMeridian()` / `WFMap3D.getComet()` 与 `WFMap` 门面代理；36 站巡游全程 127,514 km / 35 段，欧洲 9 站 14,257 km；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **294/294**（新增 §28 六条），console error 0；打包 11.94 MB / 199 文件（桌面副本 199 文件 / 15.30 MB），已推送 `main`（12ea3b7）并上线 GitHub Pages，线上冒烟通过；详见 `docs/金环星图-v3.15.md`。
- **v3.10（2026-12-27）**：**同路人 · 双色平行地图 + 同路人证书**（创意总监提案「创意 10」）——新增 `js/parallel.js`（`window.WFParallel`）/ `css/parallel.css`，改 `passport.html` / `js/passport.js` / `follows.html` / `js/follows.js`：护照页看别人 `#ppParallelBtn`「看平行地图 →」、关注页同路人卡 `.soul-parallel` 深链 `?parallel=1` → `#ppParallelModal`；Leaflet 暗色地图（Esri Dark Gray，`minZoom 1 / maxZoom 5`）金 = 我、青 = TA、双色光圈 + 地名标签 = 重合，`fitBounds` 自动收框、390 窄屏全部入框并隐藏 zoom 控件；右侧重合度 `NN%`、0/1/≥2 三档判词、共同坐标 chips 与 0 重合空态、生成证书 / 复制分享链接 / 关闭；`#ppCertModal` 预览 1080×1440 纯 Canvas 同路人证书（深蓝星点、双金边、双方姓名、24 地标地图面板 + 共同点虚线 + 标签避让、重合度 / 判词 / 共同坐标、`PARALLEL No.xxxx` 页脚），下载 `同路人证书-<我>-与-<TA>.png`、可选系统分享；Esc 逐层关闭 + 焦点归还、body 锁释放、blob URL 回收、文本全 `esc()`；自己看自己无入口；纯前端零后端；验收：语法 **37/37**（js 33 + data 4）、本地 E2E **269/269**（新增 §24 同路人双色平行地图 8 条 24.1–24.8，§9.5 加强同路人卡入口断言）、console error 0；详见 `docs/同路人平行地图-v3.10.md`。
- **v3.11（2026-12-27）**：**立体世界地图 · 夜色地形 + 金色光柱**——按用户「地图可以做成苹果地图那样立体吗 / 提议」把首页平面 Leaflet 地图升级为 MapLibre GL JS 4.7.1 真 3D（本地 vendored，不依赖运行时 CDN）：Esri Dark Gray Base / Reference 栅格底图 + Mapzen Terrarium `raster-dem` 高程地形（`encoding: "terrarium"`）+ `hillshade` 0.55 山体阴影 + 深蓝夜空 + canvas 墨蓝滤镜；调参 homeView 桌面 `center [20,14] / zoom 0.95 / pitch 42 / bearing -8`、≤640 窄屏 `center [20,18] / zoom -0.35 / pitch 22 / bearing -6`（`minZoom -0.8` 保证 24 点全入框；大洲筛选 `fitBounds`，亚洲 maxZoom 2.8、其余 3.3）；24 地标 MapLibre DOM Marker 金色光柱（`20 + min(打卡数,10)×3.2px`，自由地点青柱 16px），标签「地名 · N 张」，点选飞近、大洲筛选 / 重置回放状态；新增 `js/map-facade.js`（`window.WFMap` 原 API 全兼容 + `getMode/is3DSupported/setMode`），原 `js/map.js` 改名 `window.WFMap2D` 并加 `select.silent` / `filterContinent.instant`；`#mapModeToggle` 切 2D / 3D 并写 `wf_map_mode_v1`；默认 3D（WebGL2 可用 + 非 reduced-motion），存 2d 优先，MapLibre 缺失 / WebGL 不可用 / 上下文丢失 / 初始化异常自动回 Leaflet 2D；`#map3dHint` 桌面 / 触屏双文案；选点小地图仍走 2D；员工团队 5 人「有条件赞成」评审意见已吸收（回退与 3D 同级验收、双路径 E2E、窄屏断言、CORS 预检）；验收：语法 **39/39**（js 35 + data 4）、本地 E2E 见下方最终口径（新增 §25 立体地图 6 条 25.1–25.6，§12 选择器适配默认 3D）、console error 0；详见 `docs/立体世界地图-v3.11.md`。
- **v3.12（2026-12-27）**：**昼夜地球 · 卫星 3D 地球 + 晨昏线 + 城市灯光**——按用户「这个地图可以参考一下苹果的那样的 继续进化」把 v3.11 夜色地形地图继续升级为 Apple Maps 风格卫星 3D 地球：本地 vendored `assets/vendor/maplibre-gl.js|css` 升级 **5.15.0**；`projection: { type: "globe" }`；高德卫星 `style=6` + 标签 `style=8`（z3→4 透明度 0→0.55 淡显）+ AWS Mapzen Terrarium `raster-dem` + hillshade（exaggeration 桌面 0.85 / 窄屏 0.55）；9 层 `sat / hillshade / night / terminator-wide / terminator-glow / terminator-core / labels / lights-glow / lights`；实时太阳公式（简化 NOAA）驱动夜半球 `#020614 / 0.66`、181 点三层暖橙晨昏线与 129 城金色城市灯（太阳高度 <−4°，每 60 秒刷新）；CSS 暗色星空 + 蓝色大气光环（桌面 310px / 窄屏 222px）+ 球缘冷蓝，移除 canvas 滤镜；24 根金色光柱 + 自由青柱保留，新增 `opacityWhenCovered: 0` 球背隐藏与 `drop-shadow`；桌面 home `[20,26] z1.93 pitch0` / 窄屏 `[20,20] z1.30`，大洲视角桌面 / 窄屏两套（桌面欧洲 `[6,53] z2.55` 7/7、亚洲 `[100,32] z2.52` 9/9；窄屏欧洲 `[12,56] z1.95` 7/7 不压右下缩放控件）；自动巡航 `2.2°/s`（zoom ≤ 2.35、仅全部且无选中、交互后 5 秒恢复、`load` 后启动、`prefers-reduced-motion` 不启动），点选飞近桌面 zoom 4.0 / pitch 26°、窄屏 3.45 / 12°，大洲筛选 / 点选暂停、重置恢复；`#map3dHint` 桌面「地球 · 昼夜地球 · 拖动旋转 · 滚轮缩放」、窄屏右上「地球 · 单指旋转 · 双指缩放」；降级 toast 与无障碍名称改为 3D 地球，2D 回退、`wf_map_mode_v1`、选点小地图不变；修复首次真实首页地球全黑（巡航改 `load` 后启动 + `filterContinent` 同视角短路）与手机端欧洲 Santorini 遮挡；验收：语法 **39/39**（js 35 + data 4）、本地 E2E **276/276**（§25 改写为 25.1–25.7 昼夜地球 7 条，console error 0 / 0 pageerror；首两轮修复点均为 E2E 读取 MapLibre 5 GeoJSON 源 `_data.geojson` 的 Feature / FeatureCollection 形态，产品代码 0 改动）；截图 `.qa/shots-v312/`；详见 `docs/昼夜地球-v3.12.md`。
- **v3.13（2026-12-27）**：**环球巡游 · 昼夜地球上的 24 站自动导览**——按用户「继续进化」在 v3.12 昼夜地球上做加法：底部「开始巡游」按钮 → 3D 地球暂停自转并按大洲顺序自动飞近 24 站；左上角玻璃卡片 `01 / 24` + 地名 + `国家 · 大洲 · 当地约 HH:MM · 白昼/暮色/夜幕` + 金色进度条；每站光柱高亮、右侧面板同步；「下一站 →」「停止巡游」、卡片 `×`，拖动 / 点选 / 换大洲 / 重置 / 切 2D 自动结束并保留当前选中；大洲筛选只巡游本洲（欧洲 7 站等）；减动效不自动巡游并 toast；390 窄屏卡片与底部三按钮在屏内、无横向溢出；验收：并入 E2E §26 6 条，Edge 探针桌面 / 窄屏 0 pageerror，截图 `.qa/shots-v313/`。
- **v3.14（2026-12-27）**：**环球航迹 · 金色大圆航线与已飞里程**——接在 v3.13 之后继续进化：3D 地球新增 `tourPlan` / `tourTrail` 两个 GeoJSON 源与 `tour-plan-line` / `tour-trail-glow` / `tour-trail-core` 三层（12 层顺序 `sat → hillshade → night → terminator-wide → terminator-glow → terminator-core → labels → lights-glow → lights → tour-plan-line → tour-trail-glow → tour-trail-core`）；slerp 大圆航线 + Haversine 里程（全部 24 站 93,208 km、欧洲 7 站 10,864 km）；巡游卡片新增 `#map3dTourDist`「已飞约 X km · 全程约 Y km」；走完一圈 toast「环球巡游完成 · 全程约 93,208 km」并重走；停止 / 关闭 / 2D / 交互结束自动清空航迹；新增公开 API `getTourRoute()` 与门面 `isOrbiting` / `getTourRoute`；验收：E2E §26 + §27 并入，总计 288 项全过，语法 39/39，Edge 探针 `.qa/probe-v314-route.js` 桌面 / 窄屏 0 pageerror，截图 `.qa/shots-v314/`。

### Supabase 接入顺序（重要）

1. **先**在 SQL Editor 跑 `supabase/schema.sql`（v1 基底：footprints / comments / likes / favorites / follows 五张业务表 + 存储桶）；
2. **再**跑 `supabase/schema-v2.sql`（v2：`profiles` / `messages` 两张新表 + RLS + `owner_id` / `client_id` 列与旧表策略加固；整文件幂等，可重复执行）；
3. **然后**跑 `supabase/schema-v2.1.sql`（v2.1 增量：Storage `photos_delete_own` 策略——登录用户可删自己上传的图片；以及旧数据 `owner_id` 回填参考 SQL，默认注释按需执行）；
4. **再**跑 `supabase/schema-v2.3-realtime.sql`（v2.3 增量：把 `public.footprints` 加入 `supabase_realtime` 发布，供首页「此刻世界」实时刷新；幂等，可重复执行；不跑也不报错，只是退回 30s 轮询）；
5. 再跑 `supabase/schema-v2.9-admin.sql`（v2.9 增量：`admins` 管理员名单表、`is_admin()`、三条管理员删除 RLS、RPC `admin_overview` / `admin_list_users` / `admin_delete_footprint`；云端已执行，新环境需把站长账号绑定进 `admins`；幂等可重复执行）；
6. 用 `supabase/schema-v2.sql` 末尾「附录 B · 核对 SQL」与 `schema-v2.1.sql` 的核对查询检查表、索引、策略是否齐全；
7. Dashboard → Authentication → URL Configuration：`Site URL` / `Redirect URLs` 配上你的站点地址（本地 file:// 调试可先用默认，部署后填线上地址）；
8. Storage：确认 `footprints` 桶存在且允许图片/视频 MIME。

> ✅ **当前状态**：`supabase/schema.sql`、`supabase/schema-v2.sql`、`supabase/schema-v2.1.sql`、`supabase/schema-v2.3-realtime.sql` 与 v2.9 `supabase/schema-v2.9-admin.sql` **均已在云端数据库执行**（Storage `photos_delete_own` 策略已生效、`public.footprints` 已加入 Realtime 发布、演示账号与演示数据已写入、私信可用、`admins` 已绑定站长账号（已脱敏））。
> 新环境部署请按 `supabase/手动执行说明.md` 依次执行 `schema.sql` → `schema-v2.sql` → `schema-v2.1.sql` → `schema-v2.3-realtime.sql` → `schema-v2.9-admin.sql`。本地演示模式不受影响，全部 v2 / v2.3 功能（护照 / 私信 / ticker / 路线 / 海报 / 今日一景 / 同路人）与 v2.6 攻略 / 行程拼盘都能离线体验；v2.5 的已读秒回与在线人数在本地/断线时自动降级或隐藏；站长后台只在云端模式且管理员登录后可用，本地模式显示门页说明。

### 演示账号（云端已有，密码已脱敏，向作者索取）

| 邮箱 | 昵称 | 演示数据 |
| --- | --- | --- |
| `footprint.ayou@gmail.com` | 阿柚 | 长城 + 埃菲尔铁塔两条带图足迹；与 Kevin 互关；3 条私信里留了 1 条未读（右上角消息红点） |
| `footprint.kevin@gmail.com` | Kevin | 富士山带图足迹；与阿柚互关；给阿柚点赞、收藏、评论 |
| `footprint.zhouzhou@gmail.com` | 周周 | 故宫带图足迹；单向关注阿柚（用来演示「还没互关不能私信」） |

> 这 3 个是演示用的虚构邮箱，**不会真的收到邮件**。本项目已在 Supabase 关闭 *Confirm email* 并停用「忘记密码」发信（见下方「邮件说明」），
> 所以注册 / 登录只需邮箱格式正确 + 密码 ≥ 6 位，注册完直接就是登录状态。答辩时建议用自己真实邮箱注册一个新账号现场演示。
> 另有两个 QA 回归用的账号 `footprint.tester1@gmail.com` / `footprint.tester2@gmail.com`（小满 / 阿岩，密码已脱敏，向作者索取），不建议在演示中展示。

### 邮件说明（重要）

- Supabase 默认邮件服务对无效收件地址退信率很敏感，退信过多会被限制发信；本项目因此**关闭了 Confirm email**（Authentication → Sign In / Providers → 「Confirm email」开关关闭），注册不再发确认邮件、直接返回会话并自动登录；
- 前端「忘记密码」只显示说明、**不再调用 `resetPasswordForEmail`**（`auth.js` 的 `onForgot` 已移除），避免给虚构邮箱发信再次退信；
- 如以后想恢复邮件确认 / 找回密码：到 Supabase 配自定义 SMTP（Authentication → Emails → SMTP Settings），再重新打开 Confirm email 开关，并按需恢复 `auth.js` 中的重置邮件代码（git 历史或 PRD v2 §3.1 有原流程）。

本地演示模式（未配置 / 加载不到 Supabase SDK 时）：在登录弹窗切到「注册」直接建一个本地账号即可，
账号存在浏览器 `localStorage`（`wf_users_v1`），私信存在 `wf_messages_v1`。

### 清理 / 种子数据

- **本地演示模式**：清空浏览器该站点的 local/sessionStorage 与 IndexedDB（`wf_media_v1`）即恢复初始 11 条示例足迹与评论（种子版本 `wf_seed_version = 4`）；
- **云端核对**：`supabase/schema-v2.sql` 末尾的附录 B 含核对查询；测试产生的足迹可在页面内逐条删除（只能删自己的，v2.1 起删除会同步删 Storage 图片）；
- **云端测试数据清理**：用 `supabase/cleanup-test-data.sql`（先跑顶部 SELECT 预览，确认后再取消注释 DELETE），覆盖 `footprints / comments / likes / favorites / follows / messages` 里的 `qa_%` / `[QA]` / `云端联调测试%` / `footprint.tester1` 测试数据；也可直接执行 `delete from public.messages where content like '[QA]%';` 清掉 QA 私信残留；
- 不要再往 `schema.sql` 里塞新东西，v2 一律走 `schema-v2.sql`，v2 之后的增量走 `schema-v2.1.sql` 与 `schema-v2.3-realtime.sql`。

### v2 自测

`.qa/e2e-v2-local.js`（Playwright + 本机 Edge headless + 本地 http 服务 + 拦截 supabase.js 强制本地模式）：

```bash
cd .qa
node e2e-v2-local.js
```

覆盖：本地模式启动、导航与红点、注册 A → 发布新章 → 四分支提示条 → `?stamp=` 落章 + `replaceState` →
36 格状态/下一枚/称号 → 护照详情弹层 → 集章海报生成（6×6 排布）→ 个人页大洲徽标/路线开关/护照摘要卡 →
图鉴/墙/关注/关于页文案与 `#guestbook` 小节 → 注册 B + 互关 → 私信发送 → 未读红点 → 已读清除 → 移动端单栏 →
关注页「发消息」入口 → 阿柚 2/36 护照 → v2.5 §11 已读秒回 / 此刻在线 → v2.6 §12（v3.7 大洲入口 + v3.8 单站攻略页入口 23 条：12.7 入口 6 卡 + 总目录 / 12.8 rail / 12.9 点亚洲入口按国家分组 / 12.10 国家 chip 跳转 / 12.11 欧洲与全部 tab / 12.12 入口搜索 / 12.13 亚洲页搜索 / 12.14 三种深链与弹层 `#gdmFull` / 12.15 速览弹层保留 query 与焦点归还 / 12.15b 卡片主链直达 guide.html?lm=great-wall + 36 目录与拼盘步骤真链接 / 12.16 拼盘纯函数含六大洲 / 12.17 拼盘 UI / 12.18 刷新与后退 / 12.19 XSS / 12.20 390 窄屏全流程）→ v2.7 §13 旅人年鉴 21 条（13.0–13.13）→ v2.8 §14 世界节日 14 条（14.1–14.11 + 14.4b/14.5b/14.6b）→ v2.9 §15 站长后台 11 条（15.1–15.8）→ v3.16 §16 跨年接力 36 站重写（16.1–16.13）→ v3.2 §17 印章工坊 12 条 → v3.3 §18 前人便签 13 条（18.1–18.13）→ v3.4 §19 足迹盲盒 11 条（19.1–19.11）→ v3.5 §20 世界邮票 12 条（20.1–20.12）→ v3.6 §21 那年今日 14 条（21.1–21.14）→ v3.8 §22 单站攻略页 10 条（22.1–22.10：sitemap/robots、36 份全量 sweep、长城页内容、SEO/JSON-LD、复制链接、吸顶导航+scroll spy、上下站跳转、空态与大小写、XSS、390 窄屏）→ v3.9 §23 攻略海报 7 条（23.1–23.7：入口 / 脚本与六段摘要、真实生成弹层 1080×1440 PNG、弹层复制链接、Esc 与焦点归还、36 份全量 drawPoster / buildPoster、XSS 与封面白名单、390 窄屏）→ v3.10 §24 同路人双色平行地图 8 条（24.1–24.8：入口与纯函数 / 真实数据弹层与动态断言 / 复制分享链接 / 1080×1440 证书与 Esc 逐层关闭 / 深链 `?parallel=1` / 自己看自己 + 0 重合证书 / XSS 与转义 / 390 窄屏全流程）→ v3.11 §25 立体世界地图 → v3.12 §25 昼夜地球 7 条（25.1–25.7：默认 globe 投影 / 9 层顺序 / 卫星与地形源 / 夜半球与晨昏线 / 城市灯源 / 实时太阳赤纬 / 自动巡航位移 / 36 柱可见与入框 / 提示与按钮；欧洲筛选 9 柱入框 + 埃菲尔点选 + 重置恢复；自由女神夜景 flyTo zoom 4 / pitch 26 + 巡航暂停 + 城市灯；2D↔3D 切换与状态回放；`wf_map_mode_v1` 持久化；MapLibre 缺失自动回退 Leaflet；390 窄屏 36 柱 / 无溢出 / 触屏短文案 / 按钮在屏内）→ v3.13 §26 环球巡游 6 条 → v3.14 §27 环球航迹 6 条 → v3.15 §28 金环星图 6 条（28.1 星图基线 36 光柱 / 23 层 / 15 源（v3.16 同步）/ 0.70 / 260 城灯 / 金环子夜 / 光粒空闲；28.2 金环随站摆动；28.3 36 站巡游 127,514 km；28.4 欧洲 9 站 14,257 km；28.5 印章 36 枚 35 字 / 护照 36 格 / 称号六档 / 攻略 36 卡；28.6 窄屏 36 柱无溢出 + 2D 回退 36 金点 + 切回 3D）→ v3.16 §29 云海落印 6 条（29.1 云层基线 23 层顺序 / 15 源 / clouds image 源 / opacity 0.25–0.40 / lngShift 漂移；29.2 金珠金环 layers 4 项 / meridianBeads 8 点 / 随站摆动回子夜；29.3 落印 getStamp 选中章字 / 卡片小印 / 关闭跟随；29.4 跨年 36 卡 36 灯 / 首米尔福德·湾 / 末波拉波拉·屿 / 含 23 小时；29.5 入口可达性 hero 按钮首屏 / rail 注入 / aria-current / 390 无溢出；29.6 回归 2D 36 金点 / 切回 3D 云层 moving / 窄屏落印不越界）→ v3.17 §30 昼夜双生与环球印卷 6 条（30.1 基线 23 层 15 源 / 既有 API 不变；30.2 白昼模式 10 层隐藏 / 调色 0.64·0.05·0.20 / 云层 +0.06 / 按钮 aria / 往返还原；30.3 灯呼吸 halo 0.60–0.80 / glow 0.45–0.55 / 暂停还原基线 / 2D 停 3D 启；30.4 印卷首站长 / 第 3 站 count 3 / 36 盖满 / 停止归零；30.5 2D 回退按钮隐藏 / 脉冲停 / 卷轴藏 / 切回恢复；30.6 可达性 390 无溢出不重叠 / 回归既有巡游金环落印光粒）→ v3.18 §31 白昼清晖 · 日下金轮 · 终章金印 6 条（31.1 清晖基线 23 层 15 源 / 既有 API 不变；31.2 白昼清晖往返 sat 四值 / hillshade 插值 + 三色 / sky 七值 / is-day 类 / clouds 全还原；31.3 日下金轮直射点坐标 / 标签 1 位小数 / 背面 visible:false / 定位后可见 / 无新增层源；31.4 终章金印 36/36 出现「证」印与落款 / 满员前隐藏 / 停止归零 final:false；31.5 2D 回退安全空值 / 切回 3D 恢复；31.6 可达性 390 无溢出不重叠 / 回归既有巡游金环落印光粒云层呼吸）→ v3.18 §32 对标落地 · 控件质感与光柱贴地 6 条（32.1 控件玻璃双档基线 / 32.2 全景贴地基线 zoom<3.2 不抬升 / 32.3 近景 DEM 抬升 sample 含 id·elevation·liftPx / 32.4 2D 回退归零 / 32.5 可达性 0 重叠 0 溢出 / 32.6 回归既有地图能力）→ v3.18 §33 全站进化 · 攻略速查 4 条（33.1 速查基线 36 条与季节天数计数 / 33.2 季节×天数叠加秋 35、秋+2 天 9、大洲交集 / 33.3 空态与清空复位 / 33.4 深链弹层拼盘回归与 390 无溢出）→ v3.19 §34 图鉴排序 × 收藏 7 条（34.1 默认基线 36 卡编号顺序 / 34.2 四档排序与复算一致 / 34.3 收藏点击 · 键盘 Enter · 刷新恢复 localStorage / 34.4 仅看收藏×大洲×关键词交集与 reset 不清收藏 / 34.5 空态三档文案 / 34.6 弹窗双向同步与深链搜索回归 / 34.7 390 无溢出）→ v3.19 §35 我的时区零点倒计时 6 条（35.1 面板 DOM 与亮灯数同步 / 35.2 六档 litCount · sameNames · nearest 复算 / 35.3 跨零点 before/after 与无负号 / 35.4 setTzOffset(null) 恢复自动 / 35.5 preview 与 390 无溢出 / 35.6 跨年既有 36 卡 36 灯回归）→ v3.20 §36 足迹墙大洲 × 时间筛选与图片懒加载 7 条（36.1 默认基线 11 条首屏 8 计数 11 / 36.2 大洲七档复算一致 / 36.3 时间三档 setNow 基准复算 / 36.4 交集与计数 0 条 / 36.5 空态新分支与清空 CTA 复位 / 36.6 图片 lazy+async 与分页复位 / 36.7 390 无溢出）→ v3.20 §37 印章工坊四套主题 6 条（37.1 cinnabar 基线与非法主题回退 / 37.2 四套切换与纸面互不相同 / 37.3 画布像素采样 / 37.4 海报随主题与文件名 / 37.5 深链与既有挑章回归 / 37.6 390 无溢出）→ v3.21 §38 护照集章成就分享与托盘换色 7 条（38.1–38.7）→ v3.21 §39 世界节日日历视图 7 条（39.1–39.7）→ v3.22 §40 WFUI 收口 / 焦点 / 弹层层级 / 锁 / 降级 / 托盘主题色 7 条（40.1–40.7）→ v3.22 §41 390 快捷导航 / 资源预热 7 条（41.1–41.7）→ v3.23 §42 个人主页时间线筛选 3 条（42.1–42.3）→ v3.23 §43 时间信到期提醒分组 3 条（43.1–43.3）→ v3.23 §44 我的足迹年鉴海报 2 条（44.1–44.2）→ v3.23 §45 文案静态收口与锁计数守恒 2 条（45.1–45.2）→ v3.24 §46 同路人 2.0 7 条（46.1–46.7）→ v3.24 §47 锁计数统一 6 条（47.1–47.6）→ v3.25 §48 地图质感 5 条（48.1 夜云调色 / 48.2 碧海叠层 / 48.3 2D 回退与恢复 / 48.4 往返稳定 / 48.5 夜云与白昼基线可区分）→ v3.25 §49 P2 收口 5 条（49.1 年鉴海报锁直驱 / 49.2 印章海报锁直驱 / 49.3 攻略海报锁直驱 / 49.4 私信窄屏 a11y / 49.5 私信宽屏 a11y）→ v3.26 §50 细节打磨 6 条（50.1 跨断点重算 / 50.2 返回列表复位 / 50.3 admin 监听对称 / 50.4 宽屏双栏回归 / 50.5 回归卫生 / 50.6 静态核对）→ v3.27 §51 心事气象台 8 条（51.1 纯函数复算 / 51.2 首页渲染 / 51.3 切换条列 + XSS / 51.4 空态 / 51.5 图鉴角标 / 51.6 回归卫生 / 51.7 静态核对 / 51.8 键盘可达）→ v3.28 §52 地标编年史 8 条（52.1 纯函数复算 / 52.2 首屏统计 / 52.3 详情渲染 / 52.4 展开收起复位 / 52.5 空态 / 52.6 XSS 鲁棒 / 52.7 布局回归卫生 / 52.8 键盘可达）→ v3.29 §53 年鉴小卡 8 条（53.1 挂载入口 / 53.2 纯函数文案 / 53.3 stats 绘制下载 / 53.4 七章切换复位 / 53.5 blob 回收防重入 / 53.6 焦点锁共存 / 53.7 关闭路径 Esc 隔离 / 53.8 空态鲁棒安全布局回归）→ v3.30 §54 旅人成分 8 条（54.1 纯函数确定性&判定 / 54.2 边界派生 / 54.3 DOM 渲染与位置 / 54.4 复制链路 / 54.5 幂等与切昵称 / 54.6 XSS 文本安全 / 54.7 无存储无请求与样式作用域 / 54.8 响应式与回归）→ v3.31 §55 足迹年历 8 条（55.1 纯函数确定性/分组边界 / 55.2 DOM 渲染与三档日态 / 55.3 点击日期交互 / 55.4 年份切换 / 55.5 空态切昵称幂等 / 55.6 XSS 文本安全 / 55.7 无存储无请求与样式作用域 / 55.8 响应式与回归）→ v3.32 §56 世界年鉴 8 条（56.1 纯函数规则 / 56.2 空态与幂等 / 56.3 DOM 与逐字文案 / 56.4 XSS 文本安全 / 56.5 挂载集成 / 56.6 响应式与布局 / 56.7 红线静态扫描 / 56.8 回归）→ v3.33 §57 世界之最 8 条（57.1 数据完整性 / 57.2 纯函数 get/filter / 57.3 页面渲染 / 57.4 筛选交互与响应式 / 57.5 XSS 文本安全 / 57.6 入口条与预填集成 / 57.7 红线静态扫描 / 57.8 回归）→ v3.34 §58 地标冷知识 8 条（58.1 数据完整性 / 58.2 纯函数 get/filter / 58.3 页面渲染 / 58.4 筛选交互 / 58.5 XSS 文本安全 / 58.6 入口条集成 / 58.7 响应式与布局 / 58.8 红线与回归）→ v3.35 §59 地标扩充 8 条（59.1 数据完整性 / 59.2 纯函数 / 59.3 首页入口 / 59.4 图鉴扩展馆藏 / 59.5 ?place 预填与非法回落 / 59.6 XSS·空态·幂等 / 59.7 响应式 / 59.8 红线静态扫描）→ v3.36 §60 快捷入搜 8 条（60.1 初始化与 aria / 60.2 `/` 聚焦全选 / 60.3 Ctrl·⌘+K / 60.4 Esc 清空与失焦 / 60.5 弹层保护 / 60.6 可编辑与组合键 / 60.7 全站覆盖与 Enter 回归 / 60.8 红线与 390 响应式）→ v3.37 §61 扩展馆藏筛选 8 条（61.1 默认工具条与动态计数 / 61.2 大洲 chips / 61.3 关键词搜索 / 61.4 组合筛选与刷新复位 / 61.5 API 与无副作用 / 61.6 XSS 文本安全 / 61.7 键盘与无障碍 / 61.8 红线静态与响应式）→ v3.38 §62 扩展馆藏排序与手气 8 条（62.1 默认工具条与 4 档选项 / 62.2 按类别序 / 62.3 倒序与名称序 / 62.4 排序×大洲叠加与清空保留排序 / 62.5 手气固定随机与唯一高亮 / 62.6 手气清理·空态禁用与 API / 62.7 键盘 Enter·Space 手气 / 62.8 红线静态与 1440·390 响应式）。共 **511 项全部通过**（语法检查 **51/51**：js 44 + data 7，另计），无控制台/pageerror。
截图留档：`.qa/v2-index.png`、`.qa/v2-passport.png`、`.qa/v2-messages.png`、`.qa/v2-poster.png`。

### 自动化工作流（一键脚本 · `scripts/`）

`scripts/` 是开发期自动化脚本（不进提交包），在项目根目录用 `node` 直接跑：

| 命令 | 做什么 | 耗时 |
| --- | --- | --- |
| `node scripts/verify.mjs` | **一键验收**：语法检查（v3.38 验收口径共 51 个文件：js 44 + data 7）→ 本地 E2E 511 项（基线 503 + §62 8 条；含 §12 v3.7–v3.8 攻略入口 23 项、§14 v2.8 14 条、§15 v2.9 11 条、§16 v3.16 跨年接力 36 站 13 条、§17 v3.2 印章工坊 12 条、§18 v3.3 前人便签 13 条、§19 v3.4 足迹盲盒 11 条、§20 v3.5 世界邮票 12 条、§21 v3.6 那年今日 14 条、§22 v3.8 单站攻略页 10 条、§23 v3.9 攻略海报 7 条、§24 v3.10 同路人双色平行地图 8 条、§25 v3.12 昼夜地球 7 条、§26 v3.13 环球巡游 6 条、§27 v3.14 环球航迹 6 条、§28 v3.15 金环星图 6 条、§29 v3.16 云海落印 6 条、§30 v3.17 昼夜双生与环球印卷 6 条、§31 v3.18 白昼清晖 · 日下金轮 · 终章金印 6 条、§32 v3.18 控件质感与光柱贴地 6 条、§33 v3.18 攻略速查 4 条、§34 v3.19 图鉴排序 × 收藏 7 条、§35 v3.19 我的时区零点倒计时 6 条、§36 v3.20 足迹墙大洲 × 时间筛选与图片懒加载 7 条、§37 v3.20 印章工坊四套主题 6 条、§38 v3.21 护照集章成就分享与托盘换色 7 条、§39 v3.21 世界节日日历视图 7 条、§40 v3.22 WFUI 收口与弹层行为 7 条、§41 v3.22 390 快捷导航与资源预热 7 条、§42 v3.23 个人主页时间线筛选 3 条、§43 v3.23 时间信到期提醒分组 3 条、§44 v3.23 我的足迹年鉴海报 2 条、§45 v3.23 文案静态收口与锁计数守恒 2 条、§46 v3.24 同路人 2.0 7 条、§47 v3.24 锁计数统一 6 条、§48 v3.25 地图质感 5 条、§49 v3.25 P2 收口 5 条、§50 v3.26 细节打磨 6 条、§51 v3.27 心事气象台 8 条、§52 v3.28 地标编年史 8 条、§53 v3.29 年鉴小卡 8 条、§54 v3.30 旅人成分 8 条、§55 v3.31 足迹年历 8 条、§56 v3.32 世界年鉴 8 条、§57 v3.33 世界之最 8 条、§58 v3.34 地标冷知识 8 条、§59 v3.35 地标扩充 8 条、§60 v3.36 快捷入搜 8 条、§61 v3.37 扩展馆藏筛选 8 条、§62 v3.38 馆藏排序与手气 8 条）→ 结论。退出码 0=全过 / 1=有失败；E2E 若中途异常会显示「中断」原因 | ≈5–6 分钟（v3.37 实测约 15 分 18 秒；v3.38 实测约 15 分 02 秒） |
| `node scripts/verify.mjs --cloud` | 再加云端 E2E 79 项（真实 Supabase，会写/删测试数据；最近一次 v2 阶段结果 77 PASS / 0 FAIL / 2 SKIP，v2.6–v2.9 未重跑；跑完云端残留 `[QA]` 私信，清理 SQL：`delete from public.messages where content like '[QA]%';`） | 3–5 分钟 |
| `node scripts/verify.mjs --syntax` | 只做语法检查 | <2 秒 |
| `node scripts/pack.mjs` | **一键打包**：生成 `../世界足迹-期末作业.zip`（自动排除 `.qa` / `scripts` / `*.zip`），并检查无开发文件泄漏 | ≈5 秒 |
| `node scripts/pack.mjs --sync-desktop` | 打包 + 用 robocopy 把干净副本同步到 `桌面\世界足迹`；打包：zip 11.94 MB / 文件 199 个，桌面副本 199 文件 / 15.30 MB（v3.15 实测）；v3.16 实测：zip 12.10 MB / 文件 201 个，桌面副本 201 文件 / 15.48 MB；v3.28 实测：zip 12.33 MB / 文件 217 个，桌面副本 217 文件 / 16.11 MB；v3.29 实测：zip 12.36 MB / 文件 220 个，桌面副本 220 文件 / 16.19 MB；v3.30 实测：zip 12.38 MB / 文件 223 个，桌面副本 223 文件 / 16.25 MB；v3.31 实测：zip 12.40 MB / 文件 226 个，桌面副本 226 文件 / 16.31 MB；v3.32 实测：zip 12.42 MB / 文件 229 个，桌面副本 229 文件 / 16.36 MB；v3.33 实测：zip 12.46 MB / 文件 234 个，桌面副本 234 文件 / 16.44 MB；v3.34 实测：zip 12.49 MB / 文件 239 个，桌面副本 239 文件 / 16.53 MB；v3.35 实测：zip 12.51 MB / 文件 243 个，桌面副本 243 文件 / 16.60 MB；v3.36 实测：zip 12.53 MB / 文件 244 个，桌面副本 244 文件 / 16.62 MB；v3.37 实测：zip 12.54 MB / 文件 245 个，桌面副本 245 文件 / 16.66 MB；v3.38 实测：zip 12.55 MB / 文件 246 个，桌面副本 246 文件 / 16.68 MB | ≈8 秒 |
| `node scripts/healthcheck.mjs` | **云端巡检**：Supabase 可达、5 张公开表行数、4 条演示足迹齐全、演示照片 HTTP 200、messages/profiles 匿名不可读（RLS 生效）、Confirm email 已关闭（`mailer_autoconfirm=true`）；正常 exit 0 / 异常 exit 1。加 `--quiet` 只输出一行结论 | ≈10 秒 |

> 当前实测（2026-12-27 · v3.12 验收口径）：`verify` 语法 **39/39**（js 35 + data 4）、本地 E2E **276/276**（0 console error / 0 pageerror；含首屏秒开修复 `9e015b8` 后全量复跑；§25 昼夜地球 7 条：默认 globe / 9 层 / 昼夜层 / 太阳 / 自动巡航 / 欧洲 7 柱 / 自由女神夜景 / 重置 / 2D↔3D / 偏好持久化 / 缺失回退 / 390 窄屏；§24 同路人双色平行地图 8 条；§12 攻略入口 23 条含 12.15b；§22 单站攻略页 10 条；§23 攻略海报 7 条；其余 §16–§21 继续通过）；真实首页探针 `.qa/probe-v312.js`（1440×900 + 390×844 本地演示模式开外网：桌面 24 柱 / 13 柱入框 / 欧洲 7/7 / 亚洲 9/9 / 自由女神夜景 / 夜半球与晨昏线，390 欧洲 `[12,56] z1.95` 7/7 不压右下缩放控件、`errors=[]`）；断外网窄屏探针 `.qa/probe-offline-m.js`（3D 初始化成功、24 个 DOM、12 可见全部入框、0 pageerror）；线上冒烟 `.qa/smoke-v312-online.js` 全部通过（见下方 v3.12 线上冒烟）；截图 `.qa/shots-v312/`（`d01–d08` 桌面、`m01–m03` 窄屏、`e2e-25-*`、`online-*`）；打包：zip 8.89 MB / 183 文件（泄漏检查通过），桌面副本 183 文件 / 12.16 MB（`node scripts/pack.mjs --sync-desktop`，2026-12-27）。
> v3.14 实测（2026-12-27 · Windows Edge headless）：`verify` 语法 **39/39**（js 35 + data 4）、本地 E2E **288/288**（原 276 + §26 环球巡游 6 条 + §27 环球航迹 6 条；§25 昼夜地球改为 12 层顺序校验），0 console error / 0 pageerror；巡游航迹探针 `.qa/probe-v314-route.js`：长城 `已飞约 0 km · 全程约 93,208 km` → 故宫 `59 km / trailLegs 1` → 兵马俑 `940 km / trailLegs 2` → 大堡礁 `93,208 km / 24 / 24` → 回长城 toast「环球巡游完成 · 全程约 93,208 km」；欧洲罗马斗兽场 `0 / 10,864 km` → 埃菲尔铁塔 `1,109 km`；停止 / 关闭 `route planLegs=0 trailLegs=0`；390×844 里程行不截断、卡片在框内、三按钮在屏内；`desktopErrs=[]`、`mobileErrs=[]`；截图 `.qa/shots-v314/`（`d02-route-start.png`、`d04-route-asia.png`、`d06-route-last.png`、`d05-route-europe.png`、`m01-route-mobile.png`、`e2e-27-*`）；打包：zip 8.90 MB / 185 文件（泄漏检查通过），桌面副本 185 文件 / 12.20 MB（`node scripts/pack.mjs --sync-desktop`，2026-12-27）。
> v3.15 实测（2026-12-27 · Windows Edge headless）：`verify` 语法 **39/39**（js 35 + data 4）、本地 E2E **294/294**（原 288 + §28 v3.15 金环星图 6 条），0 console error / 0 pageerror；专项探针 `.qa/probe-v315-visual.js`（桌面 / 390 均 0 错误、36 柱正面全部入框 0 裁切、切 2D / 3D 正常）、`.qa/probe-v315-offline.js`（全外域 abort 下初始化成功 21 层 / 13 源 / 38 标记 0 错误）；3D 首帧约 4.9s（桌面）/ 约 2.9s（390 窄屏）；打包 `pack.mjs --sync-desktop`：11.94 MB / 199 文件（桌面副本 199 文件 / 15.30 MB）；线上冒烟 `.qa/smoke-v315-online.js`（GitHub Pages 已更新到 v3.15 · 12ea3b7）：桌面 36 桩 / 21 层 / 13 源 / 夜色 0.70 / 金环默认指子夜经线（132.43°）、欧洲视图 9 桩且金环摆到 6°、巡游 01/36 长城 → 02/36 故宫 59 km（全程 127,514 km）、光粒 active=true、金环跟到 116.4°、390 窄屏 36 桩 0 溢出、0 console error / 0 pageerror；截图 `.qa/shots-v315/`（before-live-* / after-* / online-after-*）。
> 定时巡检：可用豆包「定时任务」每天固定时间跑一条：`cd 项目目录 && node scripts/healthcheck.mjs --quiet`，失败时让它把异常项发出来。
> 前置：本机有 Node 20+；`.qa/node_modules`（playwright-core）与 Edge 浏览器（仅 E2E 需要）；云端巡检需要能访问 supabase.co。
> 部署信息（2026-12-27）：GitHub 仓库 <https://github.com/imxia0jia/world-footprints> 已建好，GitHub Pages 已上线 <https://imxia0jia.github.io/world-footprints/>；v2.7（`a5b5bbc`）→ v2.8（`0fc5fd4`）→ v2.9 → v3.0 → v3.1（`05f8bbc`）→ v3.2（`42fc89c`）→ v3.3（`85f821f`）→ v3.4（`ef7e76f`）→ v3.5（`0248668`）→ v3.6（`cd942e3`）→ v3.7 第 1 步（`81ed3ad`）→ v3.8（`dd32a57`）→ v3.9（`bf87e7e`）→ v3.10（`feea5f5`）→ v3.11（`b07266c`）→ v3.12（`3470d2a` + 首屏秒开修复 `9e015b8`）→ v3.13 + v3.14（`0fadcfd`）→ v3.15（`12ea3b7`）→ v3.16（`6ad7c70`，文档回填 `77cc802`）→ v3.17（`8c2351a`，文档回填 `36691a7`）→ v3.18（`a9bc39e`，文档回填 `0c40c21`）→ v3.19（`451a5a0`，文档回填 `30825df` / `c54f53d`）→ v3.20（`9c7ad6f`，文档回填 `f827e37`）→ v3.21（`2bdf303`，文档回填 `db81919`）→ v3.22（`592f14f`，日历弹层焦点修复 `13b7361`）→ v3.23（`4518df1`）→ v3.24（`8d3093e`）→ v3.25（`997ae9b`）→ v3.26（`8b3be8d`）→ v3.27（`8285bff`，P1 修复 `22301fd`）→ v3.28（`8762f55`）→ v3.29（`56ce44e`）→ v3.30（`94eb116`）→ v3.31（`14da92c`）→ v3.32（`b934833`）→ v3.33（`b347510`）→ v3.34（`e5a0521`）→ v3.35（`95be5a8`，锚点修复 `ab2e0a0`，文档回填 `0d2d4c1`）→ v3.36（`3aa707d`，文档回填 `f4ba18c`）已推送 → v3.37（`d1df40d`）已推送（初推遇 GitHub 443 网络限制，文档回填后重试成功 `f4ba18c..ca76e95 main -> main`）→ v3.38（`8be5bb8`）已推送 `35d9d82..8be5bb8 main -> main`，主分支 push 后由 GitHub Pages 自动发布（Vercel / Netlify 作为可选备用，尚未绑定）；**v3.16 `6ad7c70`** 已上线 GitHub Pages（线上 newyear 页 36 卡/36 灯、首页 hero 入口 top≈576 首屏可见、rail 9 项含跨年接力；线上冒烟 `.qa/smoke-v316-online.js`：23 层 / 15 源 / clouds image 源 opacity 0.32、lngShift 7s 内 1.5→2.5、金环 4 层、落印 无→选埃菲尔「塔」可见→重置 null→巡游故宫「宫」+ 卡片小印「宫」、跨年 36 卡 23 小时无 18 小时/24 盏残留、390 无溢出、0 报错）。**v3.17 `8c2351a`** 已上线 GitHub Pages（线上 index.html 含 `#map3dDay` / `#map3dScroll`；线上冒烟 `.qa/smoke-v317-online.js`：23 层 / 15 源不变、auto→day 切换 10 个夜侧图层 none、sat 0.64 / 0.05 / 0.20、clouds 0.32→0.38、灯呼吸 enabled 且 haloOpacity 0.66↔0.80 起伏、day 态停回 0.7、印卷 1→3→36 盖满→停止归零、390 溢出 0、0 报错）。**v3.18 `a9bc39e`** 已上线 GitHub Pages（线上 index.html 含 `#map3dDay` / `#map3dScroll` / `#map3dScrollCaption`；线上冒烟 `.qa/smoke-v318-online.js`：23 层 / 15 源不变、白昼清晖 sat 0.56→0.74 / hillshade 0.44→0.14 三色变浅 / sky `#1d4368` / `is-day`、控件 14px 圆角玻璃、日下金轮 label「23.3°S 101.0°E」定位后可见、光柱贴地 applied 18 / maxPx 6.62（布达拉 3600.46 m）、印卷 36 枚 + 金印「证」+ 落款、停止归零、攻略速查 36→秋 35→秋+2 天 9→清空回 36、390 溢出 0、0 报错）。**v3.19 `451a5a0`** 已上线 GitHub Pages（线上 landmarks.html 含 `#atlasSort` / `[data-fav]`、newyear.html 含 `#nyTz` / `#nyTzLitNum`；线上冒烟 `.qa/smoke-v319-online.js` 0 报错：图鉴 36 卡默认序一致、收藏 2 项刷新恢复、alpha/continent 复算一致、收藏×欧洲空态与 reset 保留收藏、390 溢出 0；跨年 Asia/Shanghai「3天 09:33:10」`#nyTzLitNum` 9、六档 480→9 / 540→5 / −300→34 / 840→0 / 0→27 / −660→36、跨零点 before 00:00:01 → after 无负号、390 溢出 0；地图 23 层 / 15 源、`getDayLook()` 不变、白昼 `::before` `rgba(96,158,222,0.22)` screen、切回 auto 还原）。**v3.20 `9c7ad6f`** 已上线 GitHub Pages（线上 wall.html 含 `#feedRegions` / `#feedTimes` / `#feedCount`，seal.html 含 `#swThemes`；线上冒烟 `.qa/smoke-v320-online.js` 0 报错：足迹墙 4 条「共 4 条」默认序、亚洲 3 / 欧洲 1 / 其余空态 CTA 复位、7d/30d/year 复算 4 条、亚洲×只看照片 3 条、清空回 4 条、img 全 lazy+async、390 溢出 0；印章 4 主题切换 data-theme/aria-pressed 同步、纸面四套不同、画布角点 RGB cinnabar `[247,242,230]` / gold `[21,28,43]` / jade `[232,240,230]` / ink `[242,241,236]`、非法主题 false、方版 1080 弹层下载名「印章拼句-城宫-方版.png」、390 溢出 0）。**v3.21 `2bdf303`** 已上线 GitHub Pages（线上 js/festival.js 含 `fsCalModal`、js/poster.js 含 `shareAchievement`、js/seal.js 含 `trayRing`；线上冒烟 `.qa/smoke-v321-online.js` 0 报错：节日日历固定基准 2026-12-28 打开默认 cn /「2026 年 12 月」/ 16 chips / calSel 2026-12-28、calEvents cn `12-22 冬至 + 12-25 圣诞` / jp·global `12-25 圣诞` / 2026-11 0 条 / 2027-01 元旦、prev/next×2 跨年、切 jp 无副作用（wf_region_v1 未写）、选 12-25 看贺卡 → #fsCardModal 打开（z 240 在日历 230 上）→ Esc 先关贺卡再关日历焦点回 #fsCalOpen、390 溢出 0；护照 `?nick=周周` 1/36 点亮 1/6、#ppAch 7 徽章 first:1 与 WFPoster.achievements 复算一致、#ppAchCount「已解锁 1 / 7 项成就」、点按钮 → #achModal（#achImg blob、#achDl「成就分享-周周.png」）→ #achCopy → #achLive「分享文案已复制」→ Esc 焦点回 #ppAchShareBtn、390 溢出 0；印章托盘 .sw-seal-disc 四主题 cinnabar `rgb(212,86,74)`/`rgb(181,52,42)`/`rgba(181,52,42,0.09)`、gold `rgb(240,205,143)`/`rgb(227,181,106)`/`rgba(227,181,106,0.1)`、jade `rgb(47,125,99)`、ink `rgb(43,43,43)`、非法主题 false、390 溢出 0；足迹墙筛选条回归「共 4 条」8 档 × 4 档）。**v3.22 `592f14f` + `13b7361`** 已上线 GitHub Pages（线上 js/festival.js 含 `focusFirst: "#fsCalPrev"`；线上冒烟 `.qa/smoke-v322-online.js` 0 报错：WFUI 键含 bindModal / live / lockBody / unlockBody / reduceMotion，`preconnect` 4 / `dns-prefetch` 4，focus-visible 与 reduced-motion 规则在位；日历弹层开 → activeElement `#fsCalPrev` 且在 `#fsCalModal` 内、Tab 3 次不出日历、选 12-25 开贺卡 → `#fsCardClose` 且在 `#fsCardModal` 内 → Esc 关贺卡（日历仍开、仍锁）→ Esc 关日历（解锁、焦点回 `#fsCalOpen`）；390 快捷导航 top 58 / bottom 107、与 rail(780) 不相交、5 项、aria-current home / wall、可见文本相交 0、`sw=iw=390`、rail 9 项、点「护照」真跳转；guides 吸顶 tab 命中自身、横条已滚走；托盘 ink 新值 `rgb(207,200,184)` / `rgb(111,106,94)` / `rgba(111,106,94,0.14)`，cinnabar / gold / jade 不回归；护照 `?nick=周周` 成就弹层焦点在内、下载名「成就分享-周周.png」、Esc 焦点回 `#ppAchShareBtn`）。**v3.23 `4518df1`** 已上线 GitHub Pages（线上 `js/me.js` 含 `tlFilter`、`me.html` 含 `meTlFilter` / `meYearbookBtn`；线上冒烟 `.qa/smoke-v323-online.js` exit 0、`errors: []`：`me.html?nick=阿柚` 共 2 条，年份 2026 筛出 2/2、亚洲 1/2、目的地埃菲尔铁塔 0/2 空态、清空复位、reload 复位且 URL / localStorage 未写；年鉴 `#yearbookModal` role=dialog / aria-modal / 焦点 `#ybClose`、`#ybImg` blob 1080×1440、下载名「足迹年鉴-阿柚.png」、Esc 解锁焦点回 `#meYearbookBtn`；时间信提醒条「已到期 1 封 · 30 天内到期 1 封」、due/near/sealed 各 1 卡、读信弹层锁定焦点在内、Esc 解锁焦点回 `.tml-remind-btn`；首页无提醒条 / 无年鉴入口；messages / follows 新称「互关旅人」无旧称；`#ppAchCount` aria-live=polite「已解锁 0 / 7 项成就」；390 筛选条 rectH=191、`sw=iw=390`、selectsFit=true；截图 `.qa/shots-v323/` 6 张）。**v3.24 `8d3093e`** 已上线 GitHub Pages（线上 `js/follows.js` 含 `soulEnabled`、`follows.html` 含 `soulToggle` / `soulPrivacy`、`js/site.js` 含 `lockCount`；线上只读冒烟 `.qa/smoke-v324-online.js` exit 0、`errors: []`，结果 `.qa/smoke-v324-online.json` / `.log`：静态源核对 follows / match / follows.html / site 全 true、`hasSoulWriteStorage=false`、`hasMonthReason=false`、严禁词 `bannedHits=[]`；页面内纯函数复算 `names=["乙","丁","丙"]`、top1 乙 100% 理由「同在 亚洲」「都在 春 出发」、自由文本对抗后不变 `sameAfterText=true`、`explain` pct 100 / commonCount 2 / continents `["亚洲"]` / seasons `["春"]`、旧 `match` pct 100 / common `["forbidden-city","great-wall"]`、旧导出保留；游客态 `#folSoulmates` 隐藏、`#soulToggle` `aria-pressed="true"` / `aria-label="同路人推荐，可随时关闭"` / 文案「同路人推荐：开」、`#soulPrivacy` `role="note"` 定稿原文、关闭态标题「同路人推荐已关闭」/ 重开「重新打开同路人推荐」/ 空态「现在还没有和你踩过同一处地标的人，多留几个脚印，同路人会自己找上门。」、`lockCount` 为 function 且初始 0、`bodyLocked=false`、无旧称「好友」、`lsKeys=""`、`hash=""`；390 宽 `sw=iw=390`；首页 rail 9 项且无同路人区块；护照 `#ppAchCount` `aria-live=polite`「已解锁 0 / 7 项成就」、`lockCount=0`；图鉴 `landmarks.html` 36 卡，点首卡开详情 `lockCount` 0→1、`#atlasModal` `is-open`、`body.is-locked` true，Esc 后 1→0、`is-open` false、解锁；`messages.html` 游客态互关区隐藏但 `#msgFriendTitle`「互关旅人」/ 搜索占位「搜索互关旅人昵称」在位；截图 `.qa/shots-v324/`：`online-v324-a01-follows-guest-1440.png`、`online-v324-a02-follows-guest-390.png`、`online-v324-c01-landmarks-1440.png`）。
> **v3.25 `997ae9b`** 已上线 GitHub Pages（线上 `js/map3d.js` 含 `NIGHT_CLOUD_TONE`、`css/map3d.css` 含 `--sea-veil-top`、`js/messages.js` 含 `isNarrow`）；线上只读冒烟 `.qa/smoke-v325-online.js` **exit 0、`errors: []`**，结果 `.qa/smoke-v325-online.json` / `.log`：静态源核对 `map3d`（`hasNightTone` / `hasDayTone` / `nightBmax070` / `nightSatMinus028` / `nightContrast004` / `hasRasterProps` / `hasNightToneField` / `hasSeaTint` / `hasApplyInLoad` / `oldExports`）、`admin`（`ctrlOpen` / `confirmCtrl.close()` / `confirmCtrl=null` / `bound=false`）、`messages`（`isNarrow` / `matchMedia("(max-width:768px)")` / `syncPaneA11y` / `backToList` / `aria-current` / `aria-label` / 无 dialog 且无 setAttribute aria-modal）、`map3d.css`（`#map3d.map--3d.is-day` / `--sea-veil-top` / `screen` / `linear-gradient`）、`follows.css`（`[data-fol-surface="light"]` / `--fol-ghost` / `--why-chip-bg` / `--fol-priv-fg`）全 true；**auto 夜云** `clouds` paint 回读 `0.70 / 0 / 0.04 / -0.28 / 0`、`getDayLook().clouds` 含 `brightnessMax 0.70 / brightnessMin 0 / contrast 0.04 / saturation -0.28 / hueRotate 0 / nightTone true / opacity 0.32`、`sea` `cssTint=false`、23 层 / 15 源、`::before` 为星空径向渐变（`blend normal`）；**白昼** 点 `setDayMode("day")` 后 `clouds` 回读 `1 / 0 / 0 / 0 / 0`、`opacity 0.38`（Δ 0.06）、`sea.cssTint=true` / `tintBlend=screen`、`stageDay=true`、`::before` `mix-blend-mode: screen` / `z-index: 1` / `pointer-events: none` / `background-image: linear-gradient(rgba(120,196,224,0.04) …, rgba(96,158,214,0.06) 55%, rgba(70,140,190,0.04) 100%)`；**还原 auto** `0.70 / -0.28 / opacity 0.32 / nightTone true / 23 层 15 源`；**2D 回退** `mode=2d`、Leaflet 36 金点、`#map3d.hidden=true`、`getDayLook()` 不抛错且 `clouds/sea` 安全形状、回 3D 恢复 23 层 / 15 源 / `bmax 0.70`；**390** `sw=iw=390`、溢出 0、夜云 tone 回读同 auto、23 层 / 15 源；**回归** `follows.html` 游客态 `#folSoulmates` 隐藏、`data-fol-surface` 未挂载、`lockCount=0`；`messages.html` 游客态 `#msgFriendTitle`「互关旅人」/ 搜索占位「搜索互关旅人昵称」、无旧称「好友」、`lockCount=0`、无 body 锁（私信宽 / 窄屏 a11y 由离线 E2E §49.4 / §49.5 覆盖；同路人 token 暗面 / 浅色面对比度与四主题托盘由 S1 探针 `probe-v325-s1-report.json` 覆盖）；截图 `.qa/shots-v325/`：`online-v325-d01-map-day-1440.png`、`online-v325-d02-map-auto-1440.png`、`online-v325-m01-map-auto-390.png`。
> **v3.26 `8b3be8d`** 已上线 GitHub Pages（轮询 5 次约 50 秒命中）；线上只读冒烟 `.qa/smoke-v326-online.js` **exit 0、`errors: []`**，结果 `.qa/smoke-v326-online.json` / `.qa/smoke-v326-online.log`（只读游客态、不登录、不写云端）：静态源核对三脚本 HTTP 200——`js/messages.js` len 41066（`hasMqChange` / `hasMqFallback` / `hasShowPaneEmpty` / `noDialogRole` / `noAriaModal` 全 true）、`js/admin.js` len 35161（四个具名函数 + `rmCancel/rmOk/rmRefresh/rmGate/rmView/rmModal` 全 true、`hasCtrlClose` / `hasBoundFalse` true）、`js/map3d.js` len 66781（night/day tone / raster props 全 true）；**1440 3D 地图** auto 夜云 clouds `opacity 0.32 / bmax 0.70 / sat -0.28 / nightTone true`、23 层 / 15 源；切 day 后 `opacity 0.38 / bmax 1 / nightTone false`、`sea.cssTint=true` / `stageDay=true`、23 层 / 15 源；切回 auto 还原；clouds 漂移 `moving=true`（lngShift 变化）；**390** `sw=iw=390`、`overflow=0`、23 层 / 15 源；**游客态 messages** title「互关旅人」、placeholder「搜索互关旅人昵称」、`hasOldFriend=false`、`isChat=false`、`lockCount=0`、`bodyLocked=false`、`hasDialog=false`、`hasAriaModal=false`；**游客态 follows** `boxExists=true`、`boxHidden=true`、`lockCount=0`、`bodyLocked=false`；**P2-9 目检** 白昼截图 `online-v326-d01-map-day-1440.png` 地球清透偏冷蓝、无暖橙残留；day 态 `#map3d::after` 读回 `opacity: 0.12` + `radial-gradient(280px at 72% 40%, rgba(190,226,240,0.05), rgba(0,0,0,0) 70%)`（auto 为暖橙 `rgba(255,170,110,0.09)`）；私信跨断点 a11y / 返回复位 / 深链保留与 admin 监听对称单触发由本地 E2E §50.1–50.4 覆盖，线上游客态仅补证无 dialog / aria-modal / body 锁；截图 `.qa/shots-v326/`：`online-v326-d01-map-day-1440.png`、`online-v326-d02-map-auto-1440.png`（本地 QA 截图 `.qa/v326/shots/`：`50-1-390-chat.png`、`50-2-390-list.png`、`50-3-1440-wide.png`）。
> **v3.27 `8285bff`**（P1 修复 `22301fd`）已上线 GitHub Pages（两次部署各轮询 5 次约 50 秒命中；线上 `js/weather.js` 200 len 10054、`css/weather.css` 200 len 7287、`index.html` / `landmarks.html` / `js/app.js` / `js/atlas.js` 均 200 且特征核对通过）；线上只读冒烟 `.qa/smoke-v327-online.js` **exit 0、`errors: []`**，结果 `.qa/smoke-v327-online.json` / `.qa/smoke-v327-online.log`（只读游客态、不登录、不写云端）：**真实当前态** 4 条公开足迹（1 条带 mood 震撼·2026-09-20）不在近 7 天窗口 → 首页 `#moodcast` `hidden=true`、不占位、overflow 0，地图 **23 层 / 15 源**不变；**固定时钟只读预览**（`WFWeather.setNow('2026-09-20')`，不改云端 / 不写存储）1440 与 390 窄条可见，6 chips、计数开心 0 / 震撼 1 / 其余 0、默认选中震撼、items=1、`live=共 1 条「霞光 · 震撼」`、overflow 0；图鉴 36 cards / 36 `.ac-weather` / 36 `.sr-only`、`badCard=0`、overflow 0，`filled=0` / `empty=36`、空态样本「今日无风，等你来写」（无前缀，已目检）；纯函数复算 / 空态 / XSS 转义 / 重渲染不丢由本地 E2E §51.1–51.5 覆盖；线上截图 `.qa/shots-v327/`：`online-v327-d01-home-1440.png`、`online-v327-d02-home-390.png`、`online-v327-d03-atlas-1440.png`（本地静态样张 `.qa/v327/shots/`：`v327-mc-1440.png`、`v327-mc-390.png`、`v327-atlas-1440.png`、`v327-atlas-390.png`；QA §51 截图 `51-1-1440-mc.png`、`51-2-390-mc.png`、`51-3-atlas-1440.png`）。
> **v3.28 `8762f55`** 已上线 GitHub Pages（打包 zip **12.33 MB / 217 文件**，泄漏检查通过；桌面副本 217 文件 / 16.11 MB；线上 `js/chronicle.js` 200 len 6858、`css/chronicle.css` 200 len 4230、`landmarks.html` / `js/atlas.js` 200 且特征核对通过：API 在位 / 无存储 / 无 fetch / 零注释；样式作用域、无 `:root`、无地图选择器；脚本顺序 weather(7) < chronicle(8) < atlas(9)；body 顺序 `#amNotes` < `#amChronicle` < `#amStrip`；`#figPages` 与 `show` 钩子在位）；线上只读冒烟 `.qa/smoke-v328-online.js` **exit 0、`errors: []`**，结果 `.qa/smoke-v328-online.json` / `.qa/smoke-v328-online.log`（只读游客态、不登录、不写云端 / 本地）：**真实当前态** 公开数据 rows=4、`pagesOf=4`、`#figPages="4"`、标签「编年史页」，本轮未触碰地图文件（23 层 / 15 源口径不变，由既有基线与回归覆盖）；公开数据少，填充态仅 1 页（8 页 / 展开 / 匿名归一 / 空句兜底 / XSS 由本地夹具与 §52 覆盖）；**故宫（填充态）** 标题 / aria「故宫编年史」、计数「共 1 页 · 从第 1 位到第 1 位」、items=1、首条「第 1 位到达这里的人」、0 img / 0 script、无横向溢出；**兵马俑（空态）** 标题「兵马俑编年史」、计数「还没有」、items=0、空态句 + CTA「在这里打卡 →」深链 `index.html?lm=terracotta#checkin`、390 无横向溢出；纯函数复算 / 盲盒一致性 / 展开收起 / 空态 / XSS 由本地 E2E §52.1–52.6 与探针覆盖；线上截图 `.qa/shots-v328/`：`online-v328-d01-atlas-1440.png`、`online-v328-d02-chronicle-1440.png`、`online-v328-d03-chronicle-empty-390.png`（QA §52 截图 `.qa/v328/shots/`：`52-1-1440-chronicle-fold.png`、`52-2-390-chronicle.png`、`52-3-1440-chronicle-empty.png`）。
> **v3.29 `56ce44e`** 已上线 GitHub Pages（打包 zip **12.36 MB / 220 文件**，泄漏检查通过；桌面副本 220 文件 / 16.19 MB；线上 `js/reportcards.js` 200 len 23973、`css/reportcards.css` 200 len 3273、`report.html` / `js/weather.js` 200 且特征核对通过：API 在位 / 七章 key 齐全 / 无红线 API / 零注释；样式作用域、无 `:root`、无动画、无地图选择器；css/js 挂载顺序正确、7 按钮、弹层 / aria 在位；weather 3 处 `now == null ? getNow() : now`）；线上只读冒烟 `.qa/smoke-v329-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v329-online.json` / `.qa/smoke-v329-online.log`（只读游客态、不登录、不写云端 / 本地）：**默认态** 游客 `report.html` 门页可见、`#rpView` 隐藏、7 按钮、弹层默认关闭、`lockCount=0`；**`report.html?nick=阿柚` 只读预览** model nick=阿柚 / year=2026 / stamps=2 / footprints=2，7 按钮 key / 文案「生成本章小卡」/ aria 齐全；**数字章** 标题「2026 旅人年鉴 · 数字小卡」、副题「01 · 数字 · 阿柚」、文案「今年我盖了 2 枚章，走了 2 段路，到过 2 个大洲；0 处是只属于我的坐标。」= `captionOf`，canvas 1080×1440、像素采样 nonBg=387、blob 下载 `2026旅人年鉴-数字-阿柚.png`、无 `aria-disabled`、0 img / 0 script、焦点在 `#rpCardPanel`、`lockCount=1`、无横向溢出，Esc 关闭后 `lock=0` 且下载链接复位；**关键词章** 标题「2026 旅人年鉴 · 关键词小卡」、文案「如果给这一年起个名字，我想叫它「东方漫游者」；心情多半是浪漫」= `captionOf`，文件名 `2026旅人年鉴-关键词-阿柚.png`；**390 窄屏** 数字章无横向溢出、面板无横溢、`lock=1`，遮罩关闭后 `lock=0`；七章切换 / 空态 / allDone / 匿名归一 / 文件名极端清洗 / XSS 由本地夹具与 §53 覆盖；线上截图 `.qa/shots-v329/`：`online-v329-d01-report-1440.png`、`online-v329-d02-card-1440.png`、`online-v329-d03-card-390.png`（QA §53 截图 `.qa/v329/shots/`：`53-1-1440-stats-card.png`、`53-2-390-card.png`、`53-3-1440-empty-card.png`）。
> **v3.30 `94eb116`** 已上线 GitHub Pages（打包 zip **12.38 MB / 223 文件**，泄漏检查通过；桌面副本 223 文件 / 16.25 MB；线上 `js/persona.js` 200 len 13355、`css/persona.css` 200 len 4214、`me.html` 200 且特征核对通过：API 在位 / 8 类型 key 齐全 / 无红线 API / 零注释；样式作用域、无 `:root`、无动画、无地图选择器；css/js 挂载顺序 poster < persona < me、`#mePersona` 骨架位于 me-stats 后 meTimeLetter 前）；线上只读冒烟 `.qa/smoke-v330-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v330-online.json` / `.qa/smoke-v330-online.log`（只读游客态、不登录、不写云端 / 本地）：**`me.html?nick=阿柚` 1440** `#mePersona` 可见，eyebrow「PERSONA · 旅人成分」/ 标题「你的旅人成分」/ 副题「按你公开的足迹算出来的一份娱乐画像，仅供参考。」；类型「集章派」/ `data-type-key=stamp-hunter`；判词「阿柚 把世界当成一册章谱，每到一处先想：这枚章盖在哪。」；3 条成分 `地标执念 100%` / `广度 33%` / `自留地 0%`，与 `WFPersona.state.snap` / `captionOf` / `shareText` 一致；note「仅供娱乐 · 依据你公开的足迹统计，不读取隐私数据」/ 按钮文案与 aria 逐字；0 img / 0 script；位于 `.me-stats` 之后、`#meTimeLetter` 之前；无横向溢出；shareText 无链接 / HTML、`TYPES` 8 key 齐全；**shareText 实测**：`【旅人成分】集章派\n阿柚 把世界当成一册章谱，每到一处先想：这枚章盖在哪。\n成分：地标执念 100% · 广度 33% · 自留地 0%\n仅供娱乐 · 依据公开足迹统计，不读取隐私数据`，`shareClean=true`；**390 窄屏** 可见、无横向溢出、卡片无横溢、按钮在视口内；**不存在昵称（空态）** `#mePersona` hidden、子节点 0、`#meEmpty` 可见、`#meResult` hidden、无横向溢出；七类非集章判定 / 空态 / 极端昵称截断 / XSS 由本地夹具与 §54 覆盖；线上截图 `.qa/shots-v330/`：`online-v330-d01-me-persona-1440.png`、`online-v330-d02-me-persona-390.png`、`online-v330-d03-me-empty-1440.png`（QA §54 截图 `.qa/v330/shots/`：`54-1-1440-persona.png`、`54-2-390-persona.png`、`54-3-1440-starter-or-empty.png`）。
> **v3.31 `14da92c`** 已上线 GitHub Pages（打包 zip **12.40 MB / 226 文件**，泄漏检查通过；桌面副本 226 文件 / 16.31 MB；线上 `js/yearcal.js` 200 len 11423、`css/yearcal.css` 200 len 5570、`me.html` 200 且特征核对通过：`window.WFCalendar`/derive/mount/state 在位、无禁词、零注释；样式作用域、无 `:root`、无动画、无地图选择器、无 url、未复用 me-persona；css 在 persona 后、脚本 persona < yearcal < me、`#meCalendar` 骨架位于 meStamps 后 tl-head 前）；线上只读冒烟 `.qa/smoke-v331-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v331-online.json` / `.qa/smoke-v331-online.log`（只读游客态、不登录、不写云端 / 本地）：**`me.html?nick=阿柚` 1440** `#meCalendar` 可见，eyebrow「CALENDAR · 足迹年历」/ 标题「把 2026 走成一张日历」/ 副题「有足迹的日子会被点亮，点一天看看那天去了哪里。」；summary「这一年，你在 2 天留下了足迹，走过 2 个地方。」与快照一致；12 个月、周头 `一 二 三 四 五 六 日` + aria-label 周一…周日；活跃按钮 2 = activeDays；默认选中 `2026-10-03`，详情 `10 月 3 日 · 1 条足迹` / `长城`；水印 `2026`；0 img / 0 script；位于 `#meStamps` 之后、`.tl-head` 之前；无横向溢出；**点击交互**：点另一天 `2026-08-15` 后选中唯一、`aria-pressed=true`、详情更新、焦点在被点按钮；**390 窄屏** 可见、无横向溢出、卡片无横溢、网格 2 列、活跃格在视口内；**不存在昵称（空态）** `#meCalendar` hidden、子节点 0、`#meEmpty` 可见、`#meResult` hidden、无横向溢出；多年份切换 / 单年份 fixed / 同日多条徽章 / 超 4 地点截断 / 极端昵称与自由地点 XSS 由本地夹具与 §55 覆盖；线上截图 `.qa/shots-v331/`：`online-v331-d01-calendar-1440.png`、`online-v331-d02-calendar-390.png`、`online-v331-d03-me-empty-1440.png`（QA §55 截图 `.qa/v331/shots/`：`55-1-1440-calendar.png`、`55-2-390-calendar.png`、`55-3-1440-calendar-multi-or-detail.png`）。
> **v3.32 `b934833`** 已上线 GitHub Pages（打包 zip **12.42 MB / 229 文件**，泄漏检查通过；桌面副本 229 文件 / 16.36 MB；线上 `js/worldbook.js` 200 len 7758、`css/worldbook.css` 200 len 3236、`wall.html` 200 且特征核对通过：`window.WFWorldbook`/derive/mount/state 在位、无禁词、零注释；样式全 `#wallWorldbook` 作用域、无 `:root`、无动画、无地图选择器、无 url、未复用既有 strip 类；脚本顺序 site.js < worldbook.js < wall.js、`#wallWorldbook` 骨架位于 hero 后 feed-bar-wrap 前）；线上只读冒烟 `.qa/smoke-v332-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v332-online.json` / `.qa/smoke-v332-online.log`（只读游客态、不登录、不写云端 / 本地）：**`wall.html` 2026 年快照** `#wallWorldbook` 可见，eyebrow「OUR YEARBOOK · 世界年鉴」/ 标题「这一年，我们一起点亮了 2026」/ 副题「不是一个人的年鉴，是所有公开足迹拼起来的这一年。」；note「只统计 2026 年公开足迹 · 只读派生，不落库」；四项统计 `3 位 / 旅人写下抵达`、`4 条 / 足迹被记下`、`4 个 / 去处被点亮`、`2 个 / 大洲被一起走过`；三项事实 `最热地标 · 长城 · 共 1 条足迹`、`最忙月份 · 2026 年 8 月 · 1 条足迹`、`最常心情 · 震撼 · 1 次被写下`；与快照一致；0 img / 0 script / 0 链接；位于 `.wall-hero` 之后、`.feed-bar-wrap` 之前；无横向溢出；**布局**：1440 统计 4 列 / 事实 3 列，390 统计 2 列 / 事实单列；点击「只看照片」筛选后快照不变（`sameSnap=true`）、汇总条仍可见；多年份切换 / 空态 / 极端昵称与地名 XSS / 并列裁决由本地夹具与 §56 覆盖；线上截图 `.qa/shots-v332/`：`online-v332-d01-worldbook-1440.png`、`online-v332-d02-worldbook-390.png`、`online-v332-d03-worldbook-filtered-1440.png`（QA §56 截图 `.qa/v332/shots/`：`56-1-1440-worldbook.png`、`56-2-390-worldbook.png`、`56-3-1440-worldbook-multi-or-empty.png`）。
> **v3.33 `b347510`** 已上线 GitHub Pages（打包 zip **12.46 MB / 234 文件**，泄漏检查通过；桌面副本 234 文件 / 16.44 MB；线上 7 源全 200：`wonders.html`、`data/wonders.js` len 5347、`js/wonders.js` len 7800、`css/wonders.css` len 8094、`landmarks.html`、`js/app.js`、`index.html`，特征核对 `window.WONDERS` 14 条、`window.WFWonders` get/filter/mount/state 在位、无禁词、零注释；样式全作用域、无 `:root`、无动画、无 url）；线上只读冒烟 `.qa/smoke-v333-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v333-online.json` / `.qa/smoke-v333-online.log`（只读游客态、不登录、不写云端 / 本地）：**`wonders.html` 1440** 14 卡、首卡 `No.01` 珠穆朗玛峰 Mount Everest / 世界最高峰 / 8,848.86 m / 中国 / 尼泊尔 · 亚洲，末卡 `No.14`；7 枚 chips（全部 14 / 高度 3 / 深度 3 / 面积 3 / 水之最 2 / 历史 1 / 位置 2）；hero 三数字 14 / 6 / 6；3 列网格；计数「共 14 个纪录」；0 img / 0 script / 0 外链；标题 / eyebrow / note 逐字；**筛选链路**：点「深度」3 张 → 搜「贝加尔」1 张（贝加尔湖 Lake Baikal）→ `zzzz` 空态、计数「找到 0 个纪录」→ 复位恢复 14 张、关键词清空、`全部` chip 重新激活；**390 窄屏** 单列纵向堆叠、无横向溢出；**`landmarks.html` 入口条** `#atlasWondersEntry` 可见、`href=wonders.html`、文案「WORLD RECORDS · 世界之最 / 地球的 14 个极限，你去过几个？ / 打开世界之最专题 →」；图鉴 `LANDMARKS=36`、36 卡正常、无横溢；14 条 XSS / 空态 / 并列与预填登录态由本地夹具与 §57 覆盖；线上截图 `.qa/shots-v333/`：`online-v333-d01-wonders-1440.png`、`online-v333-d02-wonders-390.png`、`online-v333-d03-landmarks-entry-1440.png`、`online-v333-d03-wonders-reset-1440.png`（QA §57 截图 `.qa/v333/shots/`：`57-1-1440-wonders.png`、`57-2-390-wonders.png`、`57-3-1440-wonders-empty-or-entry.png`）。

> **v3.34 `e5a0521`** 已上线 GitHub Pages（打包 zip **12.49 MB / 239 文件**，泄漏检查通过；桌面副本 239 文件 / 16.53 MB；线上 6 源全 200：`stories.html`、`data/stories.js` len 9323（`window.STORIES` 36 条、无注释）、`js/stories.js` len 7430（`window.WFStories` get/filter/mount/state、clean、无注释）、`css/stories.css` len 8553（作用域 / 无 `:root` / 无动画 / 无 url / 无注释）、`landmarks.html`、`wonders.html`；样式全作用域、无 `:root`、无动画、无 url）；线上只读冒烟 `.qa/smoke-v334-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v334-online.json` / `.qa/smoke-v334-online.log`（只读游客态、不登录、不写云端 / 本地）：**`stories.html` 1440** 36 卡、首卡 `No.01` 长城 The Great Wall / 历史文明 / hook `长城并不是“一道墙”` / 中国 · 亚洲，末卡 `No.36` `bora-bora`；5 枚 chips（全部 36 / 历史文明 8 / 建筑奇观 10 / 自然地理 13 / 城市人文 5）；hero 三数字 36 / 4 / 36；2 列网格；计数「共 36 条冷知识」；0 img / 0 script / 0 外链；标题 / eyebrow / note 逐字；**筛选链路**：点「建筑奇观」10 张（计数「找到 10 条冷知识」）→ 搜「泰姬陵」1 张（hook `泰姬陵会随着光线换色`）→ `zzzz` 空态（计数「找到 0 条冷知识」）→ 复位恢复 36 张、关键词清空、`全部` chip 重新激活；**390 窄屏** 单列纵向堆叠、无横向溢出；**`landmarks.html` 入口条** `#atlasStoriesEntry` 可见、`href=stories.html`、文案「ATLAS NOTES · 地标冷知识 / 36 处地标背后，藏着 36 个没写进攻略的细节 / 翻开冷知识档案 →」，位于 `#atlasWondersEntry` 之后、`atlas-bar-wrap` 之前；图鉴 `LANDMARKS=36`、36 卡正常、无横溢；跨页 `wonders.html` `WONDERS=14`、14 卡、无横溢（零回归）；线上截图 `.qa/shots-v334/`：`online-v334-d01-stories-1440.png`、`online-v334-d02-stories-390.png`、`online-v334-d03-landmarks-entry-1440.png`、`online-v334-d03-stories-reset-1440.png`（QA §58 截图 `.qa/v334/shots/`：`58-1-1440-stories.png`、`58-2-390-stories.png`、`58-3-1440-stories-empty-or-entry.png`）。
> **v3.35 `95be5a8` + 锚点修复 `ab2e0a0`** 已上线 GitHub Pages（打包 zip **12.51 MB / 243 文件**，泄漏检查通过；桌面副本 243 文件 / 16.60 MB；线上 8 源全 200：`index.html`、`landmarks.html`、`data/places.js` len 4282、`js/places.js` len 6473、`css/places.css` len 7237、`js/app.js`、`data/landmarks.js`、`stories.html`，特征核对 `PLACES` 12 条 / featured 4 条 / tier extended / 无 stamp·cover / 零注释、`WFPlaces` API 在位 / 无禁词 / 零注释、CSS 全作用域 / 无 `:root` / 无动画 / 无 url / 零注释、`app.js` 仅 1 处 `?place` 分支）；线上只读冒烟 `.qa/smoke-v335-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v335-online.json` / `.qa/smoke-v335-online.log`（只读游客态、不登录、不写云端 / 本地）：**首页 1440** `#placesStrip` 可见、4 张 featured 卡 No.01–04（敦煌莫高窟 / 卡帕多奇亚 / 羚羊谷 / 复活节岛），首卡 Mogao Caves / 中国 · 亚洲 / 历史文明 / 新收录 / CTA `index.html?place=mogao-caves#checkin`、标题 / eyebrow / 副题 /「查看全部扩展馆藏 →」→ `landmarks.html#atlasExtended` 逐字、4 列、0 img / 0 script / 0 外链、无横溢、PLACES=12 / LANDMARKS=36 / state 4/4；**点击「查看全部扩展馆藏 →」→ `landmarks.html#atlasExtended`** 12 卡 No.01–12、首卡敦煌莫高窟 / 末卡 No.12 复活节岛、标题 / eyebrow / 计数 / 底部口径逐字、原图鉴 36 卡 / LANDMARKS=36、3 列、无横溢、锚点落位成功（urlHash=#atlasExtended、boxInView=true、boxTop=88）；**390** 首页 4 卡单列、图鉴 12 卡单列、卡片均在视口内、无横溢；跨页 `stories.html` 200 且 `#storiesPage` 在位；线上截图 `.qa/shots-v335/online-v335-d01-home-places-1440.png`、`online-v335-d02-atlas-extended-1440.png`、`online-v335-d03-atlas-extended-390.png`、`online-v335-d04-home-places-390.png`。

> **v3.36 `3aa707d`** 已上线 GitHub Pages（打包 zip 12.53 MB / 244 文件，泄漏检查通过；桌面副本 244 文件 / 16.62 MB；线上 `js/site.js` 200 len 17854、新增块 len 1933，含 `aria-keyshortcuts="Control+K Meta+K /"`、`Ctrl K` / `⌘K`、`modalStack.length`、`isContentEditable`、`isComposing`、`input.select`、`input.dispatchEvent` 且新增块零注释 / 零禁词 / 0 外链，原 `form.addEventListener("submit")` 保留）；线上只读冒烟 `.qa/smoke-v336-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v336-online.json` / `.qa/smoke-v336-online.log`（只读游客态、不登录、不写云端 / 本地）：**首页 1440** 搜索框 `aria-keyshortcuts` / `aria-label="全站搜索"` / kbd `Ctrl K` + `aria-hidden=true` 在位，body 聚焦按 `/` → 搜索框聚焦、旧值「旧词」全选 0..2、`preventDefault`；有值「敦煌」按 Esc → 清空、保持焦点、派发 1 次 input，空值再 Esc → 失焦；`Ctrl+K` → 聚焦并全选 0..2；**图鉴详情弹层** `#atlasModal` 打开且 `body.is-locked`、焦点在弹层关闭按钮时按 `/` 与 `Ctrl+K` → 弹层仍开、仍锁定、焦点仍在弹层内、搜索框值空；Esc 关闭解锁后按 `/` → 搜索框恢复聚焦；**390** 无横溢、kbd 隐藏、搜索框可见；线上截图 `.qa/shots-v336/online-v336-d01-home-search-focus-1440.png`、`online-v336-d02-landmarks-modal-focus-1440.png`、`online-v336-d03-home-390.png`。
> **v3.37 `d1df40d`** 已上线 GitHub Pages（打包 zip 12.54 MB / 245 文件，泄漏检查通过；桌面副本 245 文件 / 16.66 MB；线上静态源 200：`landmarks.html` len 17521 / `#atlasExtended` 块 len 1426、`js/places.js` len 12035、`css/places.css` len 9763，含 `id="placesTools"` / 四工具元素 / 搜索 `aria-label` / `setFilter` / `resetFilter` / `CONTINENTS` / 前缀工具样式 / `[hidden]` 规则，`js` 与 `css` 零注释 / 零禁词 / 0 外链）；线上只读冒烟 `.qa/smoke-v337-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v337-online.json` / `.qa/smoke-v337-online.log`（只读游客态，不登录、不写云端 / 本地）：**默认 1440** 工具条可见、7 枚原生 button chips（全部12/亚洲5/欧洲3/非洲2/北美洲1/南美洲1/大洋洲0，仅全部 `aria-pressed=true`）、计数动态「12 处新坐标 · 自由地点足迹」、状态「共 12 处 · 当前显示 12 处」、清空筛选 hidden 且 display=none、12 卡 No.01–12、state 12/12/全部/空；**大洲** 点亚洲 → 5 卡 `mogao-caves / leshan-buddha / fujian-tulou / jiuzhaigou / cappadocia` No.01–05、找到 5 处；点欧洲 → 3 卡 No.06–08、找到 3 处；点大洋洲 → 0 卡网格 hidden、空态「没有找到匹配的扩展馆藏，试试别的大洲或关键词。」、找到 0 处；点全部 → 12 卡恢复、状态回默认、清空 hidden；**搜索** 卡帕 → 1 卡 `cappadocia` No.05；`"  cappadocia  "` → 1 卡；中国 → 4 卡；zzzz → 0 卡空态；清空筛选 → 12 卡、输入空、全部 active；**组合与 API** 亚洲+中国 4 卡、欧洲+中国 0 卡空态；`setFilter({亚洲,卡帕})` 1 卡、非法大洲「火星」归一全部 12 卡、`resetFilter()` 12 卡、list 12 条顺序与 `location.href` / 存储键前后一致、重复 mount 仍 12 卡 7 chips；**XSS** `<img src=x onerror=...>` → 0 卡空态、0 img / 0 script / 0 个 on* 事件属性、`window.__x337` 未触发；**键盘** 焦点亚洲 Enter → 5 卡、全部 Space → 12 卡、非洲后清空筛选 Enter → 12 卡且焦点回全部 chip；**390** `sw=iw=390`、亚洲 5 卡单列、工具条 / 7 chips / 输入框 / 清空按钮全在视口内；线上截图 `.qa/shots-v337/online-v337-d01-atlas-default-1440.png`、`online-v337-d02-atlas-asia-1440.png`、`online-v337-d03-atlas-empty-1440.png`、`online-v337-m01-atlas-asia-390.png`。
> **v3.38 `8be5bb8`** 已上线 GitHub Pages（打包 zip 12.55 MB / 246 文件，泄漏检查通过；桌面副本 246 文件 / 16.68 MB；线上静态源 200：`landmarks.html` len 18054、`js/places.js` len 16127、`css/places.css` len 11342，含 `id="placesSort"` / 四档 option / `#placesLucky` / `setSort` / `pickLucky` / `.pl-sort` / `.pl-card--lucky`，js 与 css 零注释 / 零禁词 / 0 外链）；线上只读冒烟 `.qa/smoke-v338-online.js` **exit 0、`ok:true`、`errors: []`**，结果 `.qa/smoke-v338-online.json` / `.qa/smoke-v338-online.log`（只读游客态，不登录、不写云端 / 本地）：**默认 1440** 排序下拉原生 SELECT 四档「馆藏编号 / 名称 A–Z / 按类别 / 编号倒序」默认选中馆藏编号、label「排序」`for=placesSort`、`aria-label="排序扩展馆藏"`、手气按钮 `type=button`「手气不错」`aria-label="从当前结果随机看一处"`、状态行 `role=status aria-live=polite`、12 卡 `No.01–12`、0 高亮、清空筛选 hidden；**按类别** 12 卡 ids `mogao-caves,leshan-buddha,acropolis,abu-simbel,lalibela,easter-island,fujian-tulou,versailles,cologne-cathedral,jiuzhaigou,cappadocia,antelope-canyon`、`No.01,02,06,09,10,12,03,07,08,04,05,11`；**编号倒序** 12 卡严格逆序 `No.12→No.01`；**名称 A–Z** 12 卡与页面 `zh-CN` `localeCompare` 复算一致（阿布辛贝神庙首、雅典卫城末）；**亚洲 + 名称** 5 卡、状态「共 12 处 · 找到 5 处」；亚洲 + 倒序 5 卡 `No.05→No.01`；**清空筛选** 回 12 卡、输入空、全部 chip active、排序保留 reverse 且仍逆序；**手气** 固定 `Math.random=0` → 唯一高亮 `mogao-caves`、状态「共 12 处 · 当前显示 12 处 · 手气选中 No.01 敦煌莫高窟」、入视口；`0.9999` → `easter-island`、状态「共 12 处 · 当前显示 12 处 · 手气选中 No.12 复活节岛」；切排序 / 切欧洲清 lucky；大洋洲 0 卡空态手气 `disabled=true` 且 `pickLucky()===""`，清空恢复 12 卡且排序仍 category；**API** `setSort("reverse")` / 非法归一 default / `setSort("name")`、`pickLucky()`、`setFilter(亚洲,中国)` 4 卡 `mogao-caves,fujian-tulou,jiuzhaigou,leshan-buddha`、`resetFilter()` 保留 name、重复 mount 仍 12 卡 7 chips 1 排序 1 手气、`list()/PLACES`/存储/href 前后一致；**XSS** `<img onerror>` 0 卡空态、0 img / 0 script / 0 on* 事件、`__x338` 未触发；**键盘** 焦点手气 Enter 抽中 `mogao-caves` 且焦点留按钮、入视口；**390** `sw=iw=390`、类别 12 卡单列、工具条 / label / 下拉 / 手气 / 7 chips 全在视口内、手气高亮卡入视口无横溢；线上截图 `.qa/shots-v338/online-v338-d01-atlas-default-1440.png`、`online-v338-d02-atlas-category-1440.png`、`online-v338-d03-atlas-lucky-1440.png`、`online-v338-m01-atlas-category-390.png`、`online-v338-m02-atlas-lucky-390.png`。
> v3.11 线上冒烟（2026-12-27）：GitHub Pages 桌面 1440×900 默认 3D（24 根地标光柱全部入框、terrain / pitch 42 / zoom 0.95 / center `[20,14]` 生效）→ 点欧洲筛选 7 根 → 选埃菲尔铁塔飞近并出标签「埃菲尔铁塔 · 1 张」/ 右侧面板 → 切 2D 得 24 金点 → 再切回 3D → 390×844 24 根光柱全部入框、无横向溢出、触屏提示与切换 / 重置按钮在屏内；截图 `.qa/shots-v311/online-d01-map3d.png`、`online-d02-europe.png`、`online-d03-eiffel.png`、`online-d04-map2d.png`、`online-m01-map3d.png`；测试网络下仅 Supabase Realtime WebSocket 超时触发站点既有网络提示（与 3D 无关），地图链路 0 pageerror。
> v3.12 线上冒烟（2026-12-27，`.qa/smoke-v312-online.js`）：GitHub Pages 1440×900 默认 3D 地球（`globe` / 9 层 / terrain / center `[21.41,26]` / z1.93 / pitch0 / 24 柱 12 入框 / 城市灯 50 处亮起 / 夜半球与晨昏线正常 / 太阳赤纬 −0.4074 / 巡航中）→ 欧洲 `[6,53] z2.55` 7/7 → 埃菲尔铁塔 zoom4 / pitch26 + 标签「埃菲尔铁塔 · 1 张」+ 右侧面板 → 自由女神像夜景面板 → 切 2D（Leaflet 24 金点）→ 切回 3D（24 柱、巡航恢复）→ 390×844 `[21.91,20] z1.30` 24 柱 / 12 可见 / 全部在框内 / 无横向溢出 / 按钮在屏内 → 窄屏欧洲 `[12,56] z1.95` 7/7 不压控件；`errors=[]`、`mErrors=[]`（0 console error / 0 pageerror）。**首屏秒开修复**：首轮冒烟发现线上弱网（Supabase 请求超时约 60s）时地图初始化被数据加载阻塞，期间一直是未初始化的默认 2D；把 `WFMap.init` 提前到 `DOMContentLoaded`（`initMap()`）后复测，T+3s 已是 `mode:"3d"` / 9 层 / canvas 就绪（`.qa/diag-online2.log`），重跑 `verify` 39/39 + 276/276 全绿并推送 `9e015b8`；测试网络访问 AWS Terrarium 高程瓦片有 76 个请求失败（`requestfailed`，不影响地图与交互，0 console error）。截图 `.qa/shots-v312/online-d01-globe.png`、`online-d02-europe.png`、`online-d03-eiffel.png`、`online-d04-liberty-night.png`、`online-d05-map2d.png`、`online-m01-globe.png`、`online-m02-europe.png`。
> v3.14 线上冒烟（2026-12-27，`.qa/smoke-v314-online.js`）：GitHub Pages 1440×900 默认 3D 地球 12 层（`sat → … → lights → tour-plan-line → tour-trail-glow → tour-trail-core`），`tourPlan / tourTrail` 初始全 0、卡片里程为空 → 点「开始巡游」长城 01 / 24（`planLegs 23 / trailLegs 0 / totalKm 93208`，卡片「已飞约 0 km · 全程约 93,208 km」、卡片在框内、光柱高亮、相机 `[116.57,40.43] z3.25 pitch24`、巡航暂停）→「下一站」故宫 02 / 24（`km 59 / trailLegs 1`，「已飞约 59 km · 全程约 93,208 km」）→ 停止后 route 全 0、卡片隐藏 → 欧洲筛选巡游罗马斗兽场 01 / 07（`planLegs 6 / trailLegs 0 / totalKm 10864`，「已飞约 0 km · 全程约 10,864 km」）→ 埃菲尔铁塔 02 / 07（`km 1109 / trailLegs 1`，「已飞约 1,109 km · 全程约 10,864 km」）→ 点 × 清空航迹并保留埃菲尔选中；390×844 窄屏长城卡片宽 320px 完整在框内、里程行不截断、三按钮在屏内、无横向溢出，下一站故宫后 59 km / trailLegs 1；`errors=[]`、`mErrors=[]`（0 console error / 0 pageerror）；测试网络下仅高德栅格瓦片 18 个 `requestfailed`，不影响地图与交互。截图 `.qa/shots-v314/online-d01-tour-start.png`、`online-d02-tour-next.png`、`online-d03-tour-europe.png`、`online-m01-tour.png`。

---

## 预览

| 首页首屏（左栏 + 顶栏 + 内容） | 地图探索（金 = 地标 / 青 = 自由地点） |
| --- | --- |
| ![首屏](docs/01-hero.jpg) | ![地图](docs/02-map.jpg) |

| 登录 / 注册弹窗 | 手机端：导航变成底部标签栏 |
| --- | --- |
| ![登录](docs/16-auth.jpg) | ![移动端](docs/17-mobile.jpg) |

| 首页「精选」（被最多人回话的几张） | 足迹墙首屏（最新三条，点开看大图） |
| --- | --- |
| ![精选](docs/03-picks.jpg) | ![足迹墙首屏](docs/14-wall-hero.jpg) |

| 足迹墙消息流（照片 + 那句话 + 就地评论） | 详情 + 评论区 |
| --- | --- |
| ![足迹墙消息流](docs/15-wall-feed.jpg) | ![详情](docs/04-detail.jpg) |

| 足迹墙顶部：推荐 / 关注 / 最新 | 关注分区（只看你关注的人） |
| --- | --- |
| ![分区](docs/18-wall-tabs.jpg) | ![关注分区](docs/19-wall-follow.jpg) |

| 视频留影（消息里直接播） | 手机端的视频留影 |
| --- | --- |
| ![视频留影](docs/22-wall-video.jpg) | ![手机视频](docs/23-wall-video-mobile.jpg) |

| 关注列表（关注 / 粉丝 / 互相关注） | 粉丝名单（可回关，回关即互关） |
| --- | --- |
| ![关注列表](docs/20-follows.jpg) | ![粉丝名单](docs/21-follows-fans.jpg) |

| 自由地点打卡 | 关于页首屏 |
| --- | --- |
| ![打卡](docs/05-checkin.jpg) | ![关于](docs/06-about-hero.jpg) |

| 我的足迹（按昵称查一个人的路线） | 一个名字的时间线与地图 |
| --- | --- |
| ![我的足迹](docs/10-me.jpg) | ![个人结果](docs/11-me-result.jpg) |

| 地标图鉴 | 地标详情（机位 / 时间 / 打卡入口） |
| --- | --- |
| ![图鉴](docs/12-atlas.jpg) | ![地标详情](docs/13-atlas-detail.jpg) |

| 关于页 · 缘起 | 发布完成的反馈 |
| --- | --- |
| ![缘起](docs/07-about-origin.jpg) | ![发布完成](docs/09-published.jpg) |

| 关于页 · 初心与理念 |
| --- |
| ![初心](docs/08-about-belief.jpg) |

---

## 站点结构（多页面）

| 页面 | 作用 | 主要区块 |
| --- | --- | --- |
| `index.html` | 主站：地图上看足迹、上传自己的足迹 | 首屏 → 地图探索 → 精选 → 关于引导条 → 页脚 |
| `wall.html` | 足迹墙：全站动态流，像群聊一样往下翻 | 首屏（最新三条）→ 吸顶筛选/搜索/排序 → 消息流（就地评论）→ 加载更多 |
| `landmarks.html` | 地标图鉴：36 个地方的一页档案 | 首屏统计 → 大洲筛选 + 搜索 → 卡片网格 → 详情弹窗 |
| `guides.html` | 世界攻略（v3.7 大洲入口改版）：先选大洲 → 按国家读攻略 → 行程拼盘 | 首屏提示「出行前请以官方最新公告为准」→ 6 张大洲入口卡 + 36 份总目录（默认）→ 大洲页 `?c=<slug>` 按国家分组（多国卡片 + 单国横卡 + 国家 chips）→ 单份攻略弹层（`#<id>` 深链）→ 行程拼盘（大洲页只拼本洲，`?c=all` 全站 2/3/5/7 天） |
| `report.html` | 2026 旅人年鉴（v2.7）：七章年度报告 + 年度关键词 + 海报 | 封面 Hero → 数字 → 大洲 → 月份 → 年度高光 → 同路人 → 下一站 → 年度关键词 / 海报弹层 |
| `admin.html` | 站长后台（v2.9，仅管理员）：概览 + 内容管理 | 未登录门页 / 无权限页 / 管理员视图（概览 6 卡 → 足迹 / 评论 / 用户三 tab → 删除确认弹层） |
| `me.html` | 个人足迹：按昵称看一个人的路线 | 首屏查名字 → 个人条 + 五项统计 → 专属地图 → 时间线 |
| `follows.html` | 关注列表：管理你的人际关系 | 关注 / 粉丝 / 互相关注三个名单 → 每人一行（资料 + 最近三张 + 关注按钮） |
| `about.html` | 关于页：这个站为什么存在 | 首屏 → 01 缘起 → 02 初心（记录/共享/共鸣）→ 我们相信 → 03 邀你同行 → 04 关于这个站 |

十一个页面（v2.6 的 9 页 + v2.7 新增 `report.html` + v2.9 新增 `admin.html`）共用导航、页脚（9 个链接：首页 / 地图 / 足迹墙 / 图鉴 / 攻略 / 世界护照 / 旅人私信 / 我的足迹 / 关于）、设计语言与 `js/site.js`；`report.html` 与 `admin.html` 都不增加 rail 主导航项（`admin.html` 仅管理员通过头像菜单入口进入）；「我要打卡」在任意页面都能跳到
`index.html#checkin`，首页会识别这个 hash 自动打开打卡弹窗；地标图鉴的「在这里打卡」还会
带上 `?lm=地标id`，打开就自动预选那处地标。

**站点外壳**（`css/shell.css` + 十一个页面里同一段结构）

- 左边一条 86px 的竖排导航：首页 / 地图 / 足迹墙 / 图鉴 / 攻略 / 护照 / 消息 / 我的，底部是「关于」和头像（消息带未读红点）；当前页金色高亮 + 左侧竖线
- 顶栏：品牌 → 全站搜索（回车跳足迹墙并带 `?q=`）→「发布足迹」→ 登录状态/头像下拉（含「我的护照 / 我的消息 / 2026 年鉴 / 我的关注 / 站长后台（仅管理员可见，默认隐藏） / 退出登录」）
- 窄屏（≤1023px）：竖排导航变成底部标签栏，顶栏收成「标志 + 搜索 + 头像」

---

## 一、怎么运行

**直接双击 `index.html` 就能打开**，不需要安装任何环境。

首次打开会自动进入「本地演示模式」：内置 11 条示例足迹和若干评论，你上传的照片与评论
保存在浏览器 localStorage 里，只在本机可见 —— 足够课堂演示。

想做到「所有人上传后大家都能看到」，按下面三步接上云端。

---

## 二、三步接入云端（Supabase，免费）

### 第 1 步：建项目

1. 打开 <https://supabase.com>，用 GitHub 或邮箱注册（免费）。
2. `New project` → 填项目名（如 `world-footprints`）、数据库密码 → 选一个离你近的区域 → 创建。

### 第 2 步：建表与存储桶

1. 左侧菜单进入 **SQL Editor** → `New query`；
2. 把 `supabase/schema.sql` 的全部内容粘贴进去 → 点 **Run**；
3. 看到 `Success. No rows returned` 就说明五张业务表（footprints / comments / likes / favorites / follows）、索引、权限策略、照片桶都建好了；
4. 再依次跑 `supabase/schema-v2.sql`（新增 profiles / messages 两张表 + RLS 加固）、`supabase/schema-v2.1.sql`（Storage 删除策略等增量）与 `supabase/schema-v2.3-realtime.sql`（把 `public.footprints` 加入 Realtime 发布，供「此刻世界」实时刷新）。

> 如果你之前跑过 v1 版本的脚本，直接再跑一次即可：脚本里用的是
> `create table if not exists` 与 `add column if not exists`，会自动补齐新字段与评论表。
> v2 / v2.1 / v2.3 的脚本同样可重复执行。

### 第 3 步：填两个值

1. 左侧 **Project Settings → API**（或 `Settings → Data API`）；
2. 复制 **Project URL** 和 **publishable / anon public key**；
3. 打开 `js/config.js` 填进去（新版项目控制台给的是 `sb_publishable_…` 发布密钥，旧项目是 JWT 形式的 anon key，两者都填在 `supabaseAnonKey`）：

```js
window.APP_CONFIG = {
  supabaseUrl: "https://xxxxxxxx.supabase.co",
  supabaseAnonKey: "sb_publishable_xxxxxxxx",
  ...
};
```

刷新页面，页脚的数据模式会变成 **「云端共享 · 所有人可见」**，此时换电脑、换手机
打开都是同一份数据。

> 登录 / 注册会自动切到 **Supabase Auth**：确认 `Authentication → Providers` 里 Email 是开启的
> （默认开启）。本项目关闭了 Confirm email：注册即登录，不发确认邮件；账号在任何设备上都通用。
> 换新环境部署时若开着 Confirm email，前端也会自动落到「去邮箱点确认链接」的提示面板，不会报红字。

> ⚠️ `anon key` / publishable key 是公开密钥，放在前端是正常做法；真正的安全边界由 RLS 策略控制：
> 公开 `select`，仅登录用户可 `insert` 且 `owner_id = auth.uid()`，`delete` 仅限本人数据（`owner_id = auth.uid()`），
> 不提供对他人数据的 `update` / `delete`；Storage 仅登录可上传、仅本人可删自己目录对象（v2.1）。

> ✅ **本项目已经接好云端**：`js/config.js` 已填入 Supabase 项目地址与 publishable key，
> 表结构、RLS 策略与 `footprints` 存储桶按 `supabase/schema.sql` + `supabase/schema-v2.sql` 建好了，并已执行 `schema-v2.1.sql`（Storage 删除策略）与 `schema-v2.3-realtime.sql`（`public.footprints` 加入 Realtime 发布；见「Supabase 接入顺序」）。
> 用本地 http 服务或部署地址打开任意页面，页脚显示「云端共享 · 所有人可见」即为云端模式；发布的照片存在
> Supabase Storage，换电脑 / 换浏览器打开看到的是同一份数据。
> 演示用的已确认账号可在 Supabase 控制台 **Authentication → Users → Add user → Create new user**
> （勾选 *Auto confirm user?*）里创建，不需要走邮箱确认。

---

## 三、目录结构

```
world-footprints/
├── index.html              # 首页：首屏 / 世界节日 / 地图 / 精选 / 关于引导条 / 弹窗 / 灯箱
├── wall.html               # 足迹墙：首屏最新三条 / 筛选搜索排序 / 消息流 / 大图
├── landmarks.html          # 地标图鉴：筛选、搜索、36 张卡片、详情弹窗
├── guides.html             # 世界攻略（v3.8）：大洲入口 6 卡 + 36 份总目录 / 大洲页 ?c= 按国家分组 / ?c=all 全部索引 / 速览弹层 / 行程拼盘（主链去 guide.html）
├── guide.html              # 单站攻略页（v3.8，?lm=<id>）：hero 面包屑 + 6 章导航 + 6 段章节卡 + 侧栏档案 + 上下站 + 相关卡 + 复制链接 + JSON-LD
├── sitemap.xml             # SEO 站点地图（v3.8）：39 个地址（首页 / 攻略入口 / 图鉴 + 36 个 guide.html?lm=）
├── robots.txt              # 爬虫规则（v3.8）：允许全站并指向 sitemap.xml
├── report.html             # 2026 旅人年鉴（v2.7）：七章年度报告、年度关键词、750×1334 海报
├── admin.html              # 站长后台（v2.9，仅管理员）：三态、概览 6 卡、足迹/评论/用户三 tab、删除确认弹层（noindex,nofollow）
├── me.html                 # 我的足迹：按昵称查询、统计、专属地图、时间线、灯箱
├── follows.html            # 关注列表：关注 / 粉丝 / 互相关注、就地管理、跳个人页、同路人「看平行地图 →」（v3.10）
├── about.html              # 关于页：缘起 / 初心 / 为什么叫世界留言簿 / 我们相信 / 邀你同行 / 关于这个站
├── passport.html           # 世界护照（v2；v3.10 双色平行地图入口）：36 枚汉字印章（6×6）、六大洲、下一枚、集满证书、集章海报、看别人时的「看平行地图 →」
├── messages.html           # 旅人私信（v2）：互关好友聊天、最近对话、未读、移动端单栏、已读秒回（v2.5）
├── css/
│   ├── style.css           # 全站样式：设计变量、布局、地图、评论区、动画、响应式
│   ├── shell.css           # 站点外壳：左侧竖排导航、顶栏、用户区、底部标签栏
│   ├── auth.css            # 登录注册弹窗、错误提示、轻提示
│   ├── wall.css            # 足迹墙专属：首屏、吸顶工具栏、消息气泡、评论串
│   ├── atlas.css           # 图鉴页专属：首屏统计、吸顶筛选条、卡片网格、详情弹窗
│   ├── me.css              # 个人页专属：查询表单、留影卡、统计、地图、时间线
│   ├── follows.css         # 关注列表专属：数字标签、名单行、缩略图、空状态
│   ├── about.css           # 关于页专属：首屏、缘起排版、理念卡、引言带、邀请区
│   ├── passport.css        # 世界护照专属（含详情弹层新章提示条）
│   ├── parallel.css        # 同路人双色平行地图专属（v3.10：入口按钮、地图弹层与三色标记、证书弹层、响应式）
│   ├── messages.css        # 旅人私信专属
│   ├── guides.css          # 世界攻略专属（v3.7–v3.8：大洲入口卡、面包屑、国家分组 / 单国橱窗、国家 chips、攻略弹层、速览按钮、行程拼盘）
│   ├── guide.css           # 单站攻略页专属（v3.8–v3.9：hero、吸顶 6 章导航、两栏章节卡、sticky 侧栏、pager、相关卡、空态、海报按钮与海报弹层、响应式）
│   ├── festival.css        # 世界节日专属（v2.8：三态卡、地区弹层、贺卡弹层与响应式）
│   ├── report.css          # 2026 旅人年鉴专属（v2.7：七章排版、章节圆点、大洲/月份/关键词、海报样式）
│   ├── admin.css           # 站长后台专属（v2.9：三态、概览卡、列表行、用户表、确认弹层、to-top 补丁）
│   └── v2.css              # v2 增量：此刻世界 ticker / 大洲徽标 / 路线开关 / 海报弹层 / 页脚副标
├── js/
│   ├── config.js           # 云存储配置（唯一需要改的文件）
│   ├── client.js           # Supabase 客户端单例（window.WFSB）
│   ├── net.js              # 超时 / 重试 / 轮询 / 缓存（wf_cache_v1） / 断网横幅 / 友好报错 / Realtime（subscribeTable onUpdate、subscribePresence）
│   ├── site.js             # 全站通用：导航滚动态、顶栏搜索、滚动入场、回到顶部 + WFUI 轻提示
│   ├── auth.js             # 账号：注册/登录/退出/确认面板/忘记密码/会话/顶栏用户区/昵称锁定
│   ├── store.js            # 数据层：云端/本地双模式、图片压缩、足迹/评论/赞/藏/关注/消息 API、subscribeMessages(onUpdate) / subscribePresence
│   ├── map.js              # 地图模块：地标点、自由地点点、大洲筛选、选点小地图
│   ├── app.js              # 首页交互：渲染、精选、打卡表单、详情评论、灯箱、深链打卡
│   ├── wall.js             # 足迹墙：推荐/关注/最新、点赞收藏、就地评论、大图翻页
│   ├── atlas.js            # 图鉴页：筛选搜索、卡片、详情弹窗、打卡深链
│   ├── me.js               # 个人页：按昵称聚合、统计、专属地图、时间线、灯箱、路线/大洲徽标
│   ├── follows.js          # 关注列表：三个名单、关注/取关、互相关注判定、发消息入口
│   ├── stamp.js            # 世界护照派生：collect / sealHTML / 称号 titleFor（纯前端派生，零新表）
│   ├── passport.js         # 世界护照页控制器：门页、36 格（6×6）、落章、详情弹层、集满证书；v3.10 看别人时挂「看平行地图」入口与 ?parallel=1 深链
│   ├── parallel.js         # 同路人双色平行地图（v3.10，window.WFParallel）：compute / verdict / Leaflet 双色地图弹层 / 1080×1440 证书 Canvas / 下载分享 / 复制链接
│   ├── inbox.js            # 未读红点：轮询 unreadCount、同步所有 [data-unread-badge]
│   ├── messages.js         # 旅人私信页控制器：列表/气泡/乐观发送/轮询/已读/已读秒回/重试/移动单栏
│   ├── guides.js           # 世界攻略页控制器（v3.7–v3.8，window.WFGuides）：?c= 大洲路由、6 张入口卡、按国家分组、搜索、速览弹层、按洲行程拼盘、主链到 guide.html
│   ├── guide.js            # 单站攻略页控制器（v3.8–v3.9，window.WFGuide）：?lm= 路由与规范化、36 份配对、hero/6 章/侧栏/上下站/相关卡、SEO + JSON-LD、复制链接、scrollspy、空态；v3.9 加海报入口按钮
│   ├── guideposter.js      # 单站攻略分享海报（v3.9，window.WFGuidePoster）：1080×1440 纯 Canvas 海报、6 张摘要卡、弹层预览 / 下载 PNG / 系统分享 / 复制链接、封面白名单
│   ├── festival.js         # 世界节日控制器（v2.8，window.WFFestival）：三态渲染、地区切换、贺卡 Canvas 1080×1440
│   ├── report.js           # 2026 旅人年鉴控制器（v2.7，window.WFReport）：buildModel / render / openPoster / closePoster
│   ├── admin.js            # 站长后台控制器（v2.9，window.WFAdmin）：三态、概览、三 tab、删除确认弹层
│   ├── ticker.js           # D2「此刻世界」首页实时足迹滚动条 + v2.5 此刻在线（#nowOnline Presence）
│   └── poster.js           # D4 旅人称号 + Canvas 集章海报生成/下载/分享
├── data/
│   ├── landmarks.js        # 36 处世界地标数据（经纬度、介绍、机位、印章字）
│   ├── guides.js           # 36 份世界攻略数据（hook / days / season / transport / highlights×3 / tips×3 / photo / route / nearby）
│   ├── newyear.js          # 跨年接力 36 站数据（v3.16 扩为 36 站，window.WFNewYearData）：id / city / offsetMin / tz / wish
│   └── holidays.js         # 世界节日数据（v2.8，window.WFHolidays）：15 地区 + global 共 113 条，2026/2027 日期与祝福语/预祝语
├── assets/
│   ├── img/                # 42 张图片（36 地标封面 + 2 自由地点示例 + 3 张关于页配图 + 1 张云贴图 clouds-equirect.png；v3.15 新增 12 张 1400×1050 封面，来源见 docs/图片来源-v3.15.md；v3.16 云层贴图由 scripts/gen-clouds.mjs 程序化生成）
│   └── vendor/             # Leaflet、Supabase SDK（已本地化，离线可用）
├── supabase/
│   ├── schema.sql          # v1 基底：5 张业务表 + RLS 策略 + 存储桶（已被 schema-v2.sql 取代，新环境需先跑）
│   ├── schema-v2.sql       # v2：profiles / messages + 旧表加固（幂等，已在云端执行）
│   ├── schema-v2.1.sql     # v2.1 增量：Storage 删除策略 + 旧数据 owner_id 回填参考 SQL
│   ├── schema-v2.3-realtime.sql # v2.3 增量：public.footprints 加入 Realtime 发布
│   ├── schema-v2.9-admin.sql    # v2.9 增量：admins 表 / is_admin() / 管理员删除 RLS / admin RPC
│   ├── cleanup-test-data.sql # 测试数据清理脚本（先 SELECT 预览，DELETE 默认注释）
│   └── 手动执行说明.md      # v2 / v2.1 / v2.3 SQL 手动执行 / 核对 / Dashboard 配置 / 回滚步骤
├── docs/                   # README 用的预览截图 + PRD / 视觉交付 / 视觉走查 / 文案包 / 回归报告（含 v2.6 / v2.7 / v2.8 / v2.9 找茬）/ 视觉走查-v2.7-青墨 / 视觉走查-v2.8-青墨 / 视觉走查-v2.9-青墨 / 图片来源-v2.6 / 地标扩容文案-v2.6.md / 旅人年鉴-v2.7-PRD / 旅人年鉴-v2.7-文案 / 世界节日-v2.8-PRD / 世界节日-v2.8-文案与日期 / 站长后台-v2.9-PRD / 那年今日-v3.6 / 世界攻略-v3.7 / 世界攻略-v3.8 / 世界攻略-v3.9 / 同路人平行地图-v3.10 / 立体世界地图-v3.11 / 昼夜地球-v3.12 / 环球巡游-v3.13 / 环球航迹-v3.14 / 图片来源-v3.15 / 金环星图-v3.15 / 云海落印-v3.16 / 昼夜双生-v3.17 / 白昼清晖-v3.18 / 此间零点-v3.19 / 四色印谱-v3.20 / 金榜留痕-v3.21 / 全局收口-v3.22 / 我的时间线-v3.23 / 同路人2.0-v3.24 / 碧海夜云-v3.25 / 细节打磨-v3.26.md / 心事气象台-v3.27.md / 地标编年史-v3.28.md / 年鉴小卡-v3.29.md / 旅人成分-v3.30.md / 足迹年历-v3.31.md / 世界年鉴-v3.32.md / 世界之最-v3.33.md / 地标冷知识-v3.34.md / 地标扩充-v3.35.md / 快捷入搜-v3.36.md / 扩展馆藏筛选-v3.37.md / 馆藏排序-v3.38.md
└── README.md
```

---

## 四、功能清单

**账号（登录 / 注册）**

- 顶栏右上角「登录」打开弹窗，一个弹窗两用：登录 / 注册切换，不需要跳页
- 注册要填昵称、邮箱、密码：昵称 2–16 个字符（按码点计，emoji 算 1 个）且不能重复，邮箱不能重复，密码 6–72 位（本地模式加盐存散列）
- 登录后：顶栏变成「头像 + 昵称」，点开是「我的足迹 / 去足迹墙 / 退出登录」
- 登录后打卡表单里的昵称自动填好并锁定（带「已登录」小标），发布不会再记成匿名
- 已登录时直接打开「我的足迹」，会自动带上 `?nick=`，不用再手输名字
- 两种后端同一套界面：**本地演示**（账号只存这台电脑的浏览器）与 **Supabase Auth**
  （README 第二节配置好后自动切换；Confirm email 已关闭：注册即登录、不发确认邮件）

**多页结构**

- 首页负责「看地图」和「传照片」，足迹墙负责「所有人都说了什么」，关于页负责「为什么」，
  图鉴页负责「有哪些地方」，个人页负责「我去过哪」，护照页负责「集了几枚章」，私信页负责「和互关好友聊天」，攻略页负责「怎么去、怎么排」
- 九页共用同一套导航、页脚和设计语言；导航高亮当前页
- 「我要打卡」在任意页面也能用：跳到 `index.html#checkin`，首页会自动弹出打卡窗口
- 关于页有独立的阅读版式（大字引言、编号章节、回到顶部）

**地标图鉴（landmarks.html）**

- 首屏三个数字：收录地标 / 大洲数 / 全站留影数，随数据实时变化
- 吸顶筛选条：大洲 tab + 地名/国家搜索（带防抖），筛选后无结果有兜底提示与「看全部」
- 36 张 4:5 卡片：编号、印章、中文名 + 英文名、国家/大洲、这里已有几张留影
- 点开卡片是左右分栏的详情：大图、介绍、推荐机位、最佳时间、坐标
- 详情底部横跨一条「这里已有的留影」：到过这里的人拍的照片横向排开，点开看大图，
  可以左右翻页；末尾的虚线格子「留下你的照片」直接带 `?lm=` 去为这个地标打卡
- 还没有人留影时，同一位置显示「这里还没有人留下照片——你可以是第一个」
- **前人便签（v3.3）**：详情右侧栏底部从已有足迹的 message 派生「前人便签 · 留给下一位旅人的话」——默认显示最新一张，可点「翻一张」洗牌翻看（不重复、单张置灰），空态显示「这里还没有前人留下的便签——你可以是第一个。」与「去这里留一句 →」；点「存成便签卡」生成 1080×1440 米白便签 + 朱砂章海报（弹层预览 / 下载 前人便签-{地标}-{YYYYMMDD}.png / 分享 / 新窗口）
- 详情里两个出口：「在这里打卡」带 `?lm=地标id` 直接预选该地标；「去足迹墙逛逛」看全站
- 支持 `landmarks.html?lm=fuji` 直接打开某处地标，方向键可在 36 个地标间翻页、Esc 关闭

**世界攻略（guides.html，v3.7 大洲入口 + v3.8 入口迁到单站页）**

- **三种视图，同一页面**：默认大洲入口（无 `c`）→ 大洲页（`?c=asia` / `europe` / `africa` / `north-america` / `south-america` / `oceania`，也接受中文名 `?c=亚洲` 并规范成 slug）→ 全部索引（`?c=all`）；浏览器前进后退可用，未知参数回落入口
- **大洲入口**：6 张大洲入口卡（亚洲 10 / 欧洲 9 / 非洲 5 / 北美洲 4 / 南美洲 4 / 大洋洲 4；拼图封面 + 份数 / 国家数 / 建议天数 + 代表地标预览）→ 36 份攻略总目录（按大洲 6 列，每项是直达 `guide.html?lm=<id>` 的链接）→ 全站行程拼盘
- **大洲页**：hero 换成本洲标题与口号，统计换成本洲份数 / 建议天数 / 国家数（如亚洲 10 / 11.5 / 6 国、欧洲 9 / 11 / 9 国）；7 枚大洲 tab（全部 + 6 洲，窄屏可横滑）；正文按国家分组——多国地标（份数 ≥ 2，如中国 4、日本 2、美国 2、澳大利亚 2）用卡片网格，单国收进「单国橱窗」两列横版卡（印度 / 柬埔寨 / 阿联酋 / 约旦；欧洲 9 国全为单国横卡）；顶部国家 chips 点击平滑滚到对应分组并高亮；拼盘只从本洲装箱（标题「给我几天，拼一组亚洲行程」）
- **搜索**：入口页搜全站 36 份（命中直接出卡片结果、收进入口卡与目录；无结果空态 + 重置回总目录）；大洲页只搜本洲（「在亚洲里搜地标或国家」）；`#gdReset` 只清关键词、不切视图
- **全部索引**：`?c=all` 保留原 36 张攻略卡、字段与排序（封面、GUIDE No.、建议天数、最佳季节、hook、国家·大洲），tab「全部」高亮
- **卡片与弹层（v3.8）**：卡片主按钮是 `<a class="gd-card-btn" href="guide.html?lm=<id>" data-guide-link="<id>">`；右上角另有 `.gd-card-peek`「速览」按钮（`data-open-guide`）打开单份攻略弹层（怎么去 / 亮点玩法 ×3 / 实用贴士 ×3 / 拍照机位与时间 / 半日 / 一日路线 / 顺路周边）；弹层底部 4 个动作：**打开完整攻略页 →**（`#gdmFull`，主按钮）、去这里打卡、看地标图鉴、关闭；旧 `guides.html#<id>` 深链仍打开弹层，大洲页开 / 关保留 `?c=`，跨洲深链（`?c=asia#eiffel`）兜底切 `?c=all`；Esc 关闭、焦点圈定 / 归还与 `aria-modal`
- **行程拼盘**：按 2 / 3 / 5 / 7 天装箱——`planTrip(days, round, continent?)` 确定性挑选、同大洲优先连排、不重复、尽量用满、可「换一组」；不传第 3 参仍为全站 36 份，传大洲名则只在该洲池内；步骤项直接链接到各站 `guide.html?lm=<id>`
- **空态与提示**：首屏「出行前请以官方最新公告为准」；不写票价与精确开放时间
- **入口**：全站 rail「攻略」；首页今日一景旁「看攻略 →」、详情弹窗「看这份攻略」、图鉴「看攻略」、盲盒「看攻略」、年鉴「看攻略」均直达 `guide.html?lm=<id>`；详见 `docs/世界攻略-v3.7.md` 与 `docs/世界攻略-v3.8.md`

**单站攻略页（guide.html?lm=<id>，v3.8）**

- **36 站一一对应**：`LANDMARKS × GUIDES` 配对 36 项，每站固定 6 章——01 怎么去 / 02 亮点玩法（3 条）/ 03 实用贴士（3 条）/ 04 怎么拍（图鉴机位）/ 05 推荐路线 / 06 顺路去；文末 3 个动作（去这里打卡 / 回本洲全部 N 份 / 看全部 36 份）与出行提示
- **hero 与封面**：面包屑（世界攻略 / 洲 / 国家 / 地名；国家链回大洲页国家 chips）、`GUIDE No.xx · 国家 · 洲`、中文名 + 英文名、hook、简介、去这里打卡（`index.html?lm=<id>#checkin`）/ 复制本页链接 / 看地标图鉴（`landmarks.html#<id>`）、3 项速览（建议天数 / 最佳季节 / 图鉴机位）、4:5 封面（编号胶囊、印章、回退 stamp）
- **吸顶章节导航**：6 枚 `data-gq-jump` 锚点 +「← 回本洲攻略」；平滑滚动到 `#gqSec-<key>`，`scroll-margin-top: calc(var(--hd-h) + 70px)` 避开顶栏与吸顶条；scroll spy 高亮 `.is-on` 并设 `aria-current="true"`，`hashchange` 同步
- **侧栏**：档案卡（图鉴编号 No.xx / 36、所在国家 + 英文、所属大洲 + 英文、建议天数、图鉴坐标）；接着排卡（回本洲全部、用行程拼盘排本洲行程 `#planner`、看全部 36 份）
- **上一站 / 下一站**：按同洲顺序非循环翻页；洲首仅下一站、洲尾仅上一站，边缘显示不可点占位「已经是洲第一站 / 最后一站」；移动端单列并隐藏占位
- **相关攻略**：同国其他地标优先、不足再同洲他国补足，最多 4 张；复用 `.gd-card` 结构，无速览按钮
- **分享与 SEO**：`#gqShare` 复制规范地址（clipboard → `execCommand` 回退），按钮短暂「已复制 ✓」并播报 `#gqLive`；动态写入 `title`、description、`robots=index,follow`、canonical、og / twitter、JSON-LD（`TouristAttraction` + 3 级 `BreadcrumbList`，`<` 转义 `\u003c`）；无 `?lm=` / 无效 id 显示空态（`noindex,follow`、canonical=`guides.html`、3 个回退入口）；`?lm=Great-Wall` 自动规范为小写 id
- **站点地图**：`sitemap.xml` 39 个地址（首页 / 攻略入口 / 图鉴 + 36 个 `guide.html?lm=<id>`），`robots.txt` 指向 sitemap
- **攻略分享海报（v3.9）**：hero「去这里打卡」后与文末各有一枚「生成攻略海报」按钮（`#gqPoster` / `#gqPosterEnd`，`data-gq-poster="<id>"`）；点击后异步加载封面并绘制 1080×1440 Canvas 海报 → 弹层 `#gqPosterModal` 预览；右侧 3 行事实（图鉴编号 / 国家·大洲 / 最佳季节）+ 4 个动作：`下载海报 PNG`（`世界攻略-<地名>.png`）、`分享海报`（`navigator.canShare({files})` 支持时显示）、`复制本页链接`（clipboard → `execCommand` 回退，按钮 2.2 秒「已复制 ✓」）、`先不发了`；海报含封面（无图或加载失败回退主题渐变 + 大印章）、品牌胶囊、地标印章、标题 / 英文斜体 / hook、建议天数 / 最佳季节 / 图鉴机位 3 项速览、6 张摘要卡（01 怎么去 / 02 亮点玩法①② / 03 实用贴士①② / 04 怎么拍 + 机位 / 05 推荐路线 / 06 顺路去）与公开网址页脚；Esc / 遮罩 / 关闭按钮关闭、焦点回到触发按钮、`body.is-locked` 解除、blob URL 回收；390×844 下 hero 主按钮与海报按钮各占整行、复制与图鉴并排，弹层单栏可滚动

**同路人双色平行地图（passport.html 看别人 / follows.html 同路人卡，v3.10）**

- **两个入口**：护照页看别人时 `#ppHolderAction` 露出 `#ppParallelBtn`「看平行地图 →」（自己看自己 / 未登录隐藏）；关注页同路人卡 `.soul-parallel` 链接直达 `passport.html?nick=<TA>&parallel=1`，进页自动展开弹层；深链关闭后用 `replaceState` 去掉 `parallel` 参数
- **双色平行地图弹层 `#ppParallelModal`**：左侧 Leaflet 暗色地图（Esri Dark Gray Base + Reference，本地 vendored），金点 = 我的足迹、青点 = TA 的足迹、双色光圈 + 地名标签 = 重合坐标；`fitBounds(padding 46, maxZoom 4)` 自动收框，`minZoom=1` 保证 390 窄屏边缘地标也入框；无 Leaflet 显示 `#ppParMapFallback` 兜底文案
- **右栏信息**：双方昵称（我 × TA）、大号重合度 `NN%`、三档判词（0 / 1 / ≥2）、计数「共同坐标 N 个 · 我的足迹 N 个地标 · TA 的足迹 N 个地标」、共同坐标 chips（0 重合显示「还没有共同坐标 —— 下一次在同一个地方见。」）、提示与 3 个动作：「生成同路人证书」「复制平行地图分享链接」「先不看了」
- **同路人证书 `#ppCertModal`**：1080×1440 纯 Canvas——深蓝渐变星点底 + 双金圆角边框、`WORLD FOOTPRINTS` /「同路人证书」/ 副题、`我 × TA` 姓名、地图面板（36 地标淡点 + 经纬网 + 共同点虚线连线 + 金 / 青 / 双色光圈 + 标签避让）、大号重合度 / 判词 / 共同坐标、引言、`PARALLEL No.<4位十六进制> · YYYY.MM.DD` 页脚；下载 `同路人证书-<我>-与-<TA>.png`，`navigator.canShare({files})` 支持时多一个「分享证书」
- **交互与无障碍**：弹层焦点圈定、打开锁 `body.is-locked`、Esc 先关证书再关地图并逐层归还焦点、关闭回收 blob URL；`navigator.clipboard` 失败回退 `execCommand`，按钮 2.2 秒「已复制 ✓」+ `#ppParLive` 播报；所有昵称 / 地名 / 标签 `esc()` 转义；XSS 用例 0 恶意节点；`prefers-reduced-motion` 降级；详见 `docs/同路人平行地图-v3.10.md`

**我的足迹（me.html）**

- 输入昵称（也支持 `me.html?nick=阿柚`）即可查看这个昵称名下的所有留影，不需要登录
- 首屏右侧三张倾斜的留影卡，是这个站最新的三个瞬间
- 「站里已经有 N 位旅人留下 M 张留影」+ 六个可点的昵称捷径，不知道查谁时可以直接点
- 个人条：头像首字、第一次 / 最近一次的日期；五项统计：留影 / 地方 / 大洲 / 收到评论 / 收到赞
- 专属地图：只点亮这个人去过的坐标，金色 = 经典地标，青色 = 自由地点，点光点可跳到时间线那一条
- 时间线：左侧日期竖轴 + 金/青双色圆点，卡片含缩略图、地点、感受、心情、评论数、看大图；带留言的经典地标足迹多一枚「便签 · 留给下一位」小标（自由地点不带，v3.3）
- **我的邮票（v3.5）**：地图下方、时间线之前新增「WORLD STAMPS · 我的邮票 / 把走过的路，寄给世界」邮票架——每次留影生成一张 720×860 Canvas 邮票（心情面值 + 地标印章 + 地名 + 日期 + 编号 + 经纬度邮戳 + 透明齿孔），按日期新→旧、默认 12 枚 +「展开全部 N 枚 ↓」，点开可预览、下载 `wf-stamp-{id}.png` 或系统分享
- **我与过去的自己（v3.6）**：统计之后、地图之前新增两栏卡——左边只显示当前昵称的「那年今日」（可换一封回忆），右边是本机「我寄出的信」（已解锁优先、封存期只显示已封存与剩余天数，不显示正文），可「再写一封 →」，满 365 天解锁后读信并下载 900×1200 时间信笺 PNG；信件仅存本机 `localStorage`，清空缓存会丢失
- 查不到时给出空状态与「去打卡」入口；中文昵称按不区分大小写精确匹配

**关于页（about.html）**

- 首屏：黎明海边的剪影 + 「有些瞬间，值得被世界记住」
- 01 缘起：从外婆家稻田的一次「来不及」讲起，解释为什么要把照片钉在地图上
- 02 初心：记录 / 共享 / 共鸣 三张理念卡，说明这个站想守住的东西
- 我们相信：三句大字引言——关于时间、关于记录、关于共享
- 03 邀你同行：邀请任何人上传自己的瞬间，附隐私说明
- 04 关于这个站：想法、技术、作者，交代清楚这是个什么项目

**首屏**

- 右侧一整面「大家的相册」：四条照片带反向缓慢流动，斜切进入画面，左侧渐隐
- 标题、正文压在最深的底色上，保证任何分辨率下都清楚
- 「此刻地图上有 14 个坐标亮着」带跳动的小圆点，数字随实际地点数变化
- 首屏显示「N 位旅人在线」（`#nowOnline`，v2.5 Presence；本地模式或断线自动 hidden）
- 桌面端照片只占右半屏，手机端自动铺满整屏并降到 26% 透明度，当纹理用

**地图探索**

- Leaflet 深色世界地图，金色坐标 = 36 处世界地标，青色坐标 = 所有人自己记录的地方
- 自由地点的照片按「地点名 + 坐标」自动聚合，同一个地方多次打卡只占一个点
- 按大洲筛选（地标与自由地点一起筛），自动缩放到该洲视野
- 点击地标 → 飞行定位 + 右侧面板（封面、介绍、经纬度、机位、最佳时间、留影数、最近 3 张）
- 面板顶部的封面点一下就能放大看，旁边还有「看大图」提示；面板比窗口高时只在面板内部滚动，不会被顶栏切掉
- 点击青色光点 → 直接打开该地点的最新一条足迹详情

**打卡（两种模式）**

- 「经典地标」：从 36 个地标里选
- 「我的地点」：自己起名（如“外婆家后面的稻田”）、选大洲、**在弹窗里的小地图上点一下就能标坐标**
- 照片支持点击 / 拖拽上传，前端 Canvas 压缩（最长边 1440、质量 0.82；超过 1.2MB 自动以 0.7 再压一次并取更小者——实测压缩比视原图而定，未写死结果）
- **也能传视频**：同一个上传框直接选 MP4 / WebM（≤40MB、时长 ≤60 秒），提交时自动取视频前段一帧当封面（0.2s 下限 / 时长 20%，上限 1.5s），
  卡片、时间线、图鉴留影带照常用这张封面走原有排版，只有足迹墙消息、详情弹窗、个人页灯箱会换成真正的播放器
- 上传前会读文件头做**魔数校验**（JPG / PNG / GIF / WebP / MP4 / WebM；改后缀的假文件会被拒并中文提示），不是只看 `file.type`
- 本地演示模式的视频存进浏览器 IndexedDB（localStorage 只有 5MB，装不下视频），
  `video_url` 写成 `idb:<key>`，页面加载时一次性换成 blob 地址；删掉这条足迹会连视频文件一起清掉（objectURL 同步 revoke）
- 云端模式视频走 Supabase Storage（`<地标>/<时间戳>.<扩展名>`），封面单独存一张 `-poster.jpg`；删足迹时前端同步 `storage.remove()` 清掉图片/视频/封面对象（需已执行 `schema-v2.1.sql` 的 Storage 删除策略）
- 6 个心情标签：开心 / 震撼 / 平静 / 想念 / 疲惫 / 自由
- 80 字「此刻的感受」、昵称、抵达日期；昵称留空自动记为「匿名旅人」；「此刻的感受」下带提示：这句话会作为「便签」留在图鉴里给下一位（v3.3）；发布完成后详情横幅多出「已留给下一位：「…」 · 去图鉴翻翻 →」；v3.5 另增「领取这张邮票 →」可当场打开世界邮票弹层并下载 PNG
- 上传中按钮锁定、遮罩 / Esc / 关闭键均被拦住并提示「正在上传」；成功 Toast、失败中文提示（原始英文错误映射为中文）且按钮变「重新上传」可重试
- **发布完成后**：表单立即关闭 → 页面滚到首页「精选」、刚发布的那张带金色高亮 →
  自动弹出详情，顶部有青色的「发布完成」提示条，照片、心情、那句话一并可见
- 提交按钮放在表单自然末尾（不做吸底悬浮），不会被输入框压住

**足迹详情 + 评论**

- 点击任意卡片打开详情：大图（可再看大图）、地点、日期、作者、心情、感受
- **独立评论区**：任何一条足迹下都能评论，显示条数与相对时间（刚刚 / 3 分钟前 / 日期）
- **评论需登录**：未登录提交评论不会发请求，而是弹出登录框（登录后即可继续评）；评论上限 **120 字**（首页详情与墙页就地评论一致，按码点计数，emoji 不截断），前端与 `schema-v2.sql` 的 CHECK 双重限制
- 评论归属 `owner_id`（= 登录用户 uid），只能删自己的评论
- 卡片上直接显示评论数（💬 2），不进详情也能看出热度

**足迹墙（wall.html）**

- 独立成一页，做成「类群聊」的动态流：一条一条往下翻，发的是照片和那句话
- 首屏三个数字（留影 / 旅人 / 评论）+ 右侧「刚刚有人发」的三条最新，点开直接看大图
- **抖音式顶部三个分区**：推荐 / 关注 / 最新
  - 推荐：按「赞 × 3 + 评论 × 2 + 时间新鲜度」算一个热度分排序，顺序只在进入分区时算一次，点了赞卡片不会当场跳走
  - 关注：只看你关注的人发的内容，标签上带关注人数小圆点；一个都没关注时，空状态会挑 4 个「也许你会想看的人」（按留影数、收到的赞、被关注数排），点一下就关注
  - 最新：按发布时间倒序，仍然保留最新 / 最热的手动排序
- 吸顶工具栏：全部 / 只看照片 / 有评论 / 自由地点 / 收藏 / 我的，地名昵称搜索（防抖）
- 每条消息下面一排动作：**❤ 赞 / ☆ 收藏 / 💬 评论 / 删除（只有自己那条才出现）**
  - 未登录点任何一个（含评论）→ 直接弹登录框，不发起写请求，登录后原地继续
  - 点赞、收藏立刻生效、刷新还在；**请求进行中按钮禁用（`disabled` + `aria-busy`）防重复提交**，失败自动回滚图标与计数并提示可重试；删除会二次确认，连同它的评论、赞、收藏一起清掉（云端同步删 Storage 图片）
- 名字旁边有「+ 关注」，点一下变成「已关注」，再点取消；自己的名字旁不出现；关注请求进行中同样防重，失败按钮/状态回滚
- 同一个人十分钟内连着发的几条会自动合并头像，像真的群聊那样；日期用横线分隔（推荐分区不插日期线）
- **就地评论**：点「💬 2 条评论」在消息下方展开评论串，直接输入就发出去，不用进详情页；自己的评论右侧有「删」
- 分页：先给 8 条，「再往下翻一页」继续；到底时显示「已经到底了 · 全站共 N 条」
- 大图灯箱在「当前筛选结果」里翻页，方向键切换、Esc 关闭
- 关注分区右上角有「管理关注 →」，跳到关注列表页

**关注列表（follows.html）**

- 三个名单：**关注 / 粉丝 / 互相关注**，首屏三个数字本身就是切换标签（支持 `?tab=fans` 深链）
- 每人一行：头像首字、昵称（互相关注带青色小标）、留影数 / 收到的赞 / 粉丝数、最近三张缩略图、关注按钮
- 「已关注」再点一下取关，条目当场从名单里消失；粉丝列表里可以回关，回关后自动变「互相关注」
- 点名字直接跳到 `me.html?nick=…` 看他的路线
- **同路人卡（v3.10）**：「同路人」卡片的动作区 `.soul-actions` 增加「看平行地图 →」链接（`.soul-parallel`），直达 `passport.html?nick=<TA>&parallel=1`，打开后就是金 / 青双色平行地图与同路人证书
- 未登录时给登录引导；三个名单各配了不同的空状态文案
- 入口有三个：顶栏头像下拉「我的关注」、足迹墙关注分区「管理关注」、看自己个人页时的「关注列表」按钮

**互动（登录后才有完整权限）**

- 点赞 / 收藏 / 关注 / 评论 / 删除都跟着登录状态走：没登录只会看到登录框，不会写出半条脏数据
- 足迹记录里带 `owner_id`（登录用户的 id），删除时先比 id、老数据再按昵称兜底，所以「只能删自己的」；v2 起点赞 / 收藏 / 关注 / 评论写入时也**显式带 `owner_id`**（= 当前登录 uid）；v1 时期 `owner_id` 为空的旧互动行受 RLS 保护，前端只读（取消时会提示「旧版互动数据，暂时无法在线撤回」），项目经理可按 `schema-v2.1.sql` 的回填 SQL 处理
- 详情弹窗（首页点任意卡片）同样有 ❤ / ☆ / 删除这条，和足迹墙共用同一份数据
- 个人页多了「个赞」统计（收到的赞）和时间线上每条 ♥ 数；看别人的页时可以直接「+ 关注」

**首页「精选」（原足迹墙位置）**

- 只放热度最高的 8 张：赞 × 3 + 评论 × 2，再按日期兜底
- 底部一句「全站共 N 张留影 · M 位旅人」+ 按钮跳到足迹墙看全部
- 发布完新足迹后，这一块也会跟着刷新并把刚发的那张高亮出来

**卡片网格（详情 / 灯箱）**

- 精选区的卡片沿用 4:5 网格：地点胶囊、日期、那句话、昵称、♥ 赞数与 💬 评论数
- 点击卡片打开足迹详情（大图 + 评论区）；卡片入场错峰动画、hover 上浮、图片缓推
- 详情里可再看大图：灯箱支持方向键切换、Esc 关闭

**其他**

- 首屏数字滚动（收录地点随自由地点增加）、滚动入场动画（IntersectionObserver）
- 导航栏滚动玻璃态、移动端汉堡菜单
- 全站响应式（1240 / 1080 / 960 / 820 / 560 五档断点）
- 所有用户输入（昵称、地点名、感受、评论）统一 `escapeHTML`，避免 XSS
- `prefers-reduced-motion` 下自动关闭动效

---

## 五、数据模型

**footprints（足迹）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| landmark_id | text | 地标 id；自由地点固定为 `custom` |
| kind | text | `landmark` / `custom` |
| place_name | text | 自由地点名称 |
| continent | text | 大洲（筛选、地图归类用） |
| lat / lng | double | 自由地点坐标（可空，空则只进足迹墙） |
| mood | text | 心情标签 |
| nickname | text | 昵称 |
| message | text | 此刻的感受（≤ 80 字） |
| photo_url | text | 照片地址；视频时这里存**封面**（云存储公开链接 / 本地 dataURL） |
| media_type | text | `photo` / `video`（默认 photo） |
| video_url | text | 视频地址：云端为 Storage 公开链接，本地为 `idb:<key>` |
| visit_date | date | 抵达日期（空值统一写 NULL） |
| owner_id | uuid | 发布者账号 id（`default auth.uid()`；云端登录后写入；历史数据为空时删除按昵称兜底） |
| client_id | text | 客户端幂等键（≤64，唯一索引 `footprints_owner_client_idx`；超时重试先按它回核，不重复写） |
| created_at | timestamptz | 创建时间 |

**comments（评论）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| footprint_id | text | 关联的足迹 id |
| nickname | text | 评论者昵称（≤16 字） |
| content | text | 评论内容（1–120 字，CHECK 约束） |
| owner_id | uuid | 评论者账号 id（`default auth.uid()`，写入时显式带当前 uid；删除策略 `owner_id = auth.uid()`） |
| client_id | text | 客户端幂等键（≤64，唯一索引 `comments_owner_client_idx`） |
| created_at | timestamptz | 创建时间 |

**likes / favorites（点赞 / 收藏）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| footprint_id | text | 关联的足迹 id |
| nickname | text | 谁点的（同一条 + 同一昵称唯一；`setLike / setFavorite` 幂等 upsert） |
| owner_id | uuid | 谁点的账号 id（`default auth.uid()`，写入时显式带；仅本人可删；历史为空的行只读） |
| created_at | timestamptz | 创建时间 |

**follows（关注）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| follower | text | 关注者昵称 |
| followee | text | 被关注者昵称（`follower + followee` 唯一；互关 = 双向都有行） |
| owner_id | uuid | 关注者账号 id（`default auth.uid()`，写入时显式带；仅本人可删） |
| created_at | timestamptz | 创建时间 |

**profiles（旅人资料，v2 新增）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 = `auth.users.id` |
| nickname | text | 昵称（2–16 字；`lower(nickname)` 唯一索引 `profiles_nickname_lower_idx`） |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 最近更新（重名检测、资料同步） |

> RLS：仅登录用户可读（`profiles_select_auth`），本人可 insert / update 自己的行；用于昵称 ↔ uid 解析（互关判定、`?with=` 深链）。

**messages（旅人私信，v2 新增）**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| client_id | text | 客户端幂等键（≤64，`messages_client_unique` 唯一索引：同发送者 + client_id 不重复） |
| sender_id | uuid | 发送者 uid |
| receiver_id | uuid | 接收者 uid（不能等于 sender_id） |
| sender_nickname | text | 发送者昵称快照（≤16 字） |
| receiver_nickname | text | 接收者昵称快照（≤16 字） |
| content | text | 消息内容（1–500 字） |
| created_at | timestamptz | 发送时间 |
| read_at | timestamptz | 已读时间（仅接收者可 update 这一列；NULL = 未读） |

> 索引：`messages_client_unique (sender_id, client_id)`、`messages_sender_idx (sender_id, created_at desc)`、`messages_receiver_idx (receiver_id, created_at desc)`、`messages_unread_idx (receiver_id) where read_at is null`。
> RLS：仅收发双方可读；登录用户只能以自己为 `sender_id` 插入；接收者只能更新 `read_at`（列级 grant）。轮询：当前会话约 3s（`messages.js POLL_MS = 3000`，页签隐藏暂停），未读红点 `inbox.js` 15s，首页 ticker 30s；v2.4 / v2.5 起叠加 Realtime（新消息 354ms、已读秒回、`wf:online` Presence），轮询仍兜底。

**Storage（`footprints` 桶）**

- 路径约定：地标/`custom` 目录下 `<时间戳>-<随机>.<ext>`；视频封面为 `<同前缀>-poster.jpg`。
- v2.1 起新增 `photos_delete_own`（for delete to authenticated，`bucket_id='footprints' and owner = auth.uid()`）；前端删足迹时 `storage.remove([path])` 同步清图片/视频/封面，失败自动重试一次并提示。

**本地模式（localStorage / IndexedDB）key 清单**

| key | 用途 |
| --- | --- |
| `wf_footprints_v2` | 本地足迹列表 |
| `wf_comments_v2` | 本地评论（按足迹 id 分组） |
| `wf_likes_v2` / `wf_favorites_v2` / `wf_follows_v2` | 本地点赞 / 收藏 / 关注 |
| `wf_users_v1` | 本地注册账号（昵称 / 盐 / 散列） |
| `wf_messages_v1` | 本地私信（最多保留最近 500 条） |
| `wf_session_v1` | 本地登录会话 |
| `wf_nickname` | 最近一次使用的昵称（兼容旧键；v2 以登录态为准） |
| `wf_map_mode_v1` | 首页地图模式偏好（`3d` 昼夜地球 / `2d` 平面 Leaflet；v3.11 起；缺省自动判断，2D 永远可手动回退） |
| `wf_seed_version` / `wf_seed_version_c` | 示例足迹 / 评论种子版本（当前 4） |
| `wf_cache_v1` | 云端读失败时的缓存兜底（`net.js`）；退出登录时清空 |
| `wf_unread_v1` | 未读红点缓存（`inbox.js`）；退出登录时清空 |
| `wf_reset_pending` / `wf_auth_tick` / `wf_confirm_cd:<email>` | 重置密码流程 / 登录态同步 / 确认邮件冷却时间（`auth.js`） |
| `wf_media_v1`（IndexedDB，store `videos`） | 本地视频 Blob（`video_url = idb:<key>`） |

> 排查问题时如需「恢复初始演示数据」：清空上述 `localStorage` key 与 IndexedDB `wf_media_v1` 即可。
> 云端退出登录会删掉 `sb-<project-ref>-auth-token` 并清 `wf_cache_v1` / `wf_unread_v1`，刷新后保持未登录、红点消失、轮询停止。
> `*_corrupt`（`wf_footprints_v2_corrupt` / `wf_comments_v2_corrupt` 等）是本地 JSON 解析失败时自动备份的坏数据，可手动删除。

---

## 六、技术要点（答辩可讲）

1. **一套 API 两种存储**：`store.js` 对上暴露统一接口——v1 的 `init / list / add / allComments / addComment / stats / statsFromRows / prepareImage / hydrateVideos / removeFootprint / removeComment / mode / isCloud / staleInfo`，v2 新增 `allLikes / allFavorites / allFollows / setLike / setFavorite / setFollow`（幂等写，`toggleLike / toggleFavorite / toggleFollow` 兼容保留）、`ensureProfile / listProfiles`、`allMessages / conversationMessages / sendMessage / markConversationRead / unreadCount`（完整导出清单见 `store.js` 末尾 `return {...}`），
   内部根据是否配置 Supabase 决定走云端还是 localStorage，业务代码完全无感。
2. **图片前置压缩**：`canvas.toBlob` 在浏览器端把照片最长边压到 1440、质量 0.82（>1.2MB 自动以 0.7 再压并取更小者），省流量也避开存储配额。
3. **自由地点的聚合**：以「地点名 + 坐标取两位小数」为 key 聚合，避免同一定位被重复打点；
   地图模块只接收聚合后的数据，渲染与业务解耦。
4. **地图选点复用 Leaflet 实例**：弹窗内嵌小地图，`invalidateSize()` 处理隐藏容器尺寸问题，
   点击取经纬度回填表单，无需手填数字。
5. **RLS 而非“假装安全”**：数据库开启行级安全，公开 `select`，仅登录用户可 `insert`（且 `owner_id = auth.uid()`），`delete` 只允许本人（`owner_id = auth.uid()`）；前端即使被改也删不掉别人的照片和评论，也改不了他人数据。
6. **渐进增强**：没网、没配云端、浏览器不支持 IntersectionObserver 时都有降级路径。
7. **多页而不重复代码**：全站通用逻辑抽成 `site.js`，页面只保留自己的功能脚本；
   「我要打卡」用 URL hash 做深链，关于页无需引入打卡逻辑也能唤起首页的弹窗；
   图鉴页再加一个 `?lm=地标id` 参数，就能把「看某个地标」和「为它打卡」接成一条路径。
8. **状态放进 URL**：「我的足迹」把昵称写进 `?nick=`，「图鉴」把地标写进 `?lm=`，
   用 `history.replaceState` 更新而不刷新页面 —— 复制一个链接给同学，打开就是同一屏。
9. **群聊式时间流的两个细节**：一是「同一个人十分钟内连发」判定为同一组，隐藏重复头像与昵称，
   视觉上连成一段对话；二是评论就地渲染，发完只重绘消息列表并保留滚动位置，不跳页也不丢输入。
10. **账号也做成「一套接口两种后端」**：`auth.js` 对外只有 `init / user / open / signOut`，
    本地模式用 `localStorage + crypto.subtle` 存「盐 + 密码散列」，云端模式换成 Supabase Auth，
    页面代码一行不用改。登录态同步写进原来的 `wf_nickname`，所以足迹墙的「我的」筛选、
    发布表单、个人页都不需要改造就认得出「我」。
11. **社交数据独立成三张小表**：点赞、收藏、关注各一张 `(footprint_id 或 follower+followee, nickname)` 唯一索引的表，
    v2 起改成**幂等写** `setLike(footprintId, nick, on) / setFavorite(...) / setFollow(follower, followee, on)`（`upsert ... ignoreDuplicates` 或 `delete`，显式带 `owner_id`），`toggle` 只是「先读后调 set」的兼容包装；前端请求进行中禁用按钮防重，失败回滚。
12. **推荐排序但不打断阅读**：热度分 = 赞 × 3 + 评论 × 2 + 时间衰减，进入「推荐」时算一次名次并缓存，
    点赞后只更新数字和红心，不重新排序 —— 避免用户刚点完赞、这条就从眼前跳走。
13. **删除的安全边界**：新数据带 `owner_id`（账号 id），删除时优先比 id，老数据按昵称兜底；
    云端靠 RLS 的 `delete` 策略把「只能删自己的」落到数据库层，而不是只靠前端隐藏按钮；删足迹时前端还会 `storage.remove()` 同步清理 Storage 图片/视频（v2.1 `photos_delete_own` 策略），失败自动重试并提示。
14. **视频不硬塞进 localStorage**：照片能压到 200KB 级别，视频不能。所以本地模式的视频 Blob 存 IndexedDB，
    列表里只留一个 `idb:<key>` 的引用，`list()` 返回前统一换成 `URL.createObjectURL` 生成的临时地址，
    渲染代码拿到的仍然是一个可以直接塞进 `<video src>` 的字符串 —— 上层不需要知道底下是 IndexedDB 还是 Storage。
15. **封面走「截帧」而不是「再拍一张」**：上传视频时用隐藏的 `<video>` 加载本地文件、跳到视频前段一帧（0.2s 下限 / 时长 20%，上限 1.5s）、
    用 `canvas.drawImage` 抓一帧并缩到 720 宽存成 JPEG。抓完还会抽样几十个像素点检查亮度差，
    全黑或纯色就判定为「首帧没解码好」并放弃，让卡片回退到地标封面，避免出现一整块黑图。
16. **上传前校验**：读文件前 12 字节做魔数嗅探（JPG `FFD8FF` / PNG `89504E47` / GIF `GIF8` / WebP `RIFF..WEBP` / MP4 `....ftyp` / WebM `1A45DFA3`），与 `file.type` 不符直接中文拒绝；视频再读 `<video>` 元数据校验时长 ≤ 60 秒（上限 60s 容差 0.5s）；提交中用 `state.submitting` 锁住 Esc / 遮罩 / 关闭键。

17. **实时只做加速层**：`net.js` / `store.js` 的 Realtime 订阅都支持断线静默降级——此刻世界回到 30s 轮询、私信回到 3s 轮询；v2.5 给 `subscribeTable` / `subscribeMessages` 增 `onUpdate`（私信 `read_at` 变更只改那条气泡「送达」→「已读」），新增 `subscribePresence`（`wf:online`）统计首页在线人数，本地/断线自动隐藏，不伪造在线。
18. **攻略与行程拼盘是纯数据驱动**：`data/guides.js` 只存稳定事实与体验建议（季节、交通方式、路线、拍照时段），不写易变的票价/精确开放时间；`js/guides.js` 用同一个 `days` 字段做确定性装箱（同大洲优先连排、不重复、尽量用满），所以「换一组」可复现，导出的详情字段统一 `esc()`、封面走 `WFNet.safeMediaUrl`。**v3.7** 起 `guides.html` 只用 `?c=` 一个 query 参数切换入口 / 大洲 / 全部三种视图，`planTrip(days, round, continent?)` 在保持旧调用全站池不变的前提下支持按洲收窄；**v3.8** 新增 `guide.html?lm=<id>`（`js/guide.js` / `css/guide.css`）：同样复用 `LANDMARKS × GUIDES` 配对，`?lm=` 路由支持大小写规范化与 `replaceState`，SEO / OG / canonical / JSON-LD 全部由 `applySeo()` 动态写入（JSON-LD `<` 转义），封面与所有链接走白名单与 `encodeURIComponent`；`guides.html` 的卡片 / 目录 / 拼盘 / 弹层主按钮改为真链到单站页，卡片速览按钮与旧 `#<id>` 深链继续保留弹层，大洲页 / 总目录 / 弹层 / 焦点归还都复用同一份数据，没有新增接口或表。**v3.9** 新增 `js/guideposter.js`（1080×1440 纯 Canvas）：`posterSections(it)` 从当前攻略派生 6 段摘要（亮点 / 贴士各取前 2 条），封面走 `WFNet.safeMediaUrl` 白名单并带 4.5s 超时，canvas 污染 / `toBlob` 失败自动无封面重绘；弹层动态创建 `#gqPosterModal`，文本全 `esc()`、`openFor(id, opener)` 记住触发按钮并在关闭时归还焦点，`navigator.canShare({files})` 不支持时隐藏系统分享，不新增数据、接口或表。
19. **两个人的足迹如何画成一张地图（v3.10）**：`js/parallel.js` 复用 `WFMatch` 的口径，用 `landmarkSetOf()` 把双方足迹收敛为地标 id 集合，`compute(myRows, theirRows)` 求交集 / 差集 / 并集并按 `LANDMARKS` 顺序稳定排序；地图层只用 `LANDMARKS` 里带经纬度的经典地标落 `divIcon`（金 / 青 / 双色光圈），不引入新请求；证书层把同一份 `cmp` 投影到 1080×1440 Canvas 的固定经纬网面板，重合标签按 y 排序并向上做碰撞避让；两个叠层弹层共用一个 `state` 和 `WFUI.trapFocus`，Esc 逐层关闭且只在没有其它打开弹层时解锁 `body`；分享深链 `?nick=<TA>&parallel=1` 由 `passport.js` 的 `wantParallel / parallelOpened` 消费。零后端、零新表、零外部图片，离线也能出证书。
20. **3D 地球的图层与昼夜驱动（v3.11–v3.19）**：`js/map3d.js` 用本地 vendored MapLibre GL JS 5.15.0 `globe` 投影，高德卫星 style=6 + 标签 style=8 + Terrarium 高程地形；v3.18 全图 **23 层 / 15 源**——卫星 / hillshade / 程序化云层 `clouds`（v3.16，等距圆柱 PNG，opacity 随 zoom 插值、3.2s 东移 +0.5°）/ 夜半球 `#020614 / 0.70` / 暮光三带（civil / nautical / astro）/ 晨昏线三层 / 标签 / 城市灯三层（260 城，太阳高度 < -4°）/ 金环三层（子午环 glow / dash / core）+ 刻度珠 `meridian-beads`（回归线 / 极圈 8 点）/ 巡游计划线 / 航迹两层 / 光粒两层；`solar()` 简化 NOAA 公式每 60 秒刷新昼夜与灯池；金环默认指子夜经线（对跖太阳经度），选中 / 巡游到站 / 筛洲在 500ms 缓动内摆到目标经度，reset 回子夜；光粒沿大圆航迹 1500ms 飞行，到站 / 停巡游 / 切 2D / 手动交互即清空；v3.17 新增白昼模式 `auto` / `day`（day 态隐藏 10 个夜侧图层、卫星调色与云层提亮，2D 隐藏按钮、不写 localStorage）、城市灯呼吸（auto + 3D 非减动效下 halo 0.60–0.80 / glow 0.45–0.55 正弦起伏）、巡游卷轴「环球印卷」逐站收章；v3.18 白昼清晖重做（day 态 sat 四值 / hillshade 插值压到约 1/3 与提亮三色 / sky 七值 / `is-day` 亮蓝背景与辉光 / 云层，切回 auto 全还原）、日下金轮（Marker 挂在 `solar()` 直射点，背面自动隐身，与金环对跖 180°）、印卷终章金印（36/36 追加金色「证」印 + 落款 caption）；导出 API `WFMap3D.getMeridian()` 返回 `{ lng, layers }`（layers 4 项）、`WFMap3D.getComet()` 返回 `{ active, lng, lat }`、`WFMap3D.getClouds()` 返回 `{ layer, source, opacity, lngShift, moving }`、`WFMap3D.getStamp()` 返回 `{ id, char }` 或 `null`、`setDayMode(mode)` / `getDayMode()` / `getNightPulse()` / `getTourScroll()`（含 `final` 字段）/ `getDayLook()` / `getSunMark()` / `getTerrainLift()`（DEM 高程贴地，zoom<3.2 全景不抬升），`WFMap` 门面代理，2D / 离线回退返回安全空值；`prefers-reduced-motion` 下金环 / 光粒 / 云层漂移 / 光柱点亮 / 足迹涟漪 / 印章弹入全部直接到位。v3.19 补：白昼海面薄蓝雾（`.map--3d.is-day::before` 纯 CSS `rgba(96,158,222,0.22)` + screen，不改 `DAY_SAT/DAY_SKY/DAY_HILL` 与 `getDayLook()`，auto 夜态不叠雾）；图鉴侧 `WFAtlas`（state / setSort / setFavOnly / toggleFav / isFav / favs / filtered / filteredIds / reset），收藏存 localStorage `wf_atlas_favs_v1`；跨年侧 `WFNewYear.getMyZero(tzOffsetMin?, nowMs?)` / `setTzOffset(min|null)`，偏移覆盖仅内存；仍 **23 层 / 15 源**。
21. **全站模块筛选与主题换肤（v3.20）**：足迹墙 `WFWall`（state / setRegion / setTime / setFilter / setSort / setNow / filtered / filteredIds / resetFilters），`#feedRegions` 大洲 chips × `#feedTimes` 时间 chips（all / 7d / 30d / year）与旧 filter / tab / 关键词交集后再排序，计数 `#feedCount` aria-live=polite、清空 `#feedClear`，分页随任一变化复位；卡片图与首屏缩略图 `loading="lazy"` + `decoding="async"`，大图弹层 `#lbImg` 保持即加载；印章工坊 `WFSeal.themes()` / `setTheme(id)`，`#swThemes` 单选、`#swPaper[data-theme]` + CSS 变量即时换肤，`drawPoster(canvas, kind, ids, theme?)` / `generate(kind, ids, theme?)` 第 4 参可选主题；筛选与主题仅内存，不写 URL / localStorage。
22. **护照成就分享 · 节日日历 · 托盘换色（v3.21）**：护照侧 `WFPoster.achievements(pp)` / `shareText(nick, pp)` / `drawAchievement(canvas, nick, pp)` / `generateAchievement(nick, pp)` / `shareAchievement({ nick, pp })` / `closeAch()`，成就区 `#ppAch` / `#ppAchCount` / `#ppAchList` / `#ppAchShareBtn` / `#ppAchShareTip`，成就弹层 `#achModal`（`#achImg` / `#achDl` / `#achCopy` / `#achLive` / `#achShare` / `#achNewTab`），7 项成就纯派生不落库；节日侧 `WFFestival.calEvents(regionId, year, month)` / `openCalendar()` / `closeCalendar()` / `setCalRegion(id)` / `setCalMonth(year, month)` / `selectCalDate(ds)`，入口 `#fsCalOpen`、弹层 `#fsCalModal` / `#fsCalRegions` / `#fsCalGrid` / `#fsCalList`，切地区不调 setRegion、不写 `wf_region_v1`；印章托盘 `--sw-seal-ring / --sw-seal-char / --sw-seal-face / --sw-seal-soft` 变量落到共同祖先 `#swMain`，`[data-sw-theme]` 主题切换时托盘 `.sw-seal-disc` 环 / 字 / 面 / 软环一并换肤；成就 / 日历 / 主题仅内存，不写 URL / localStorage。
23. **弹层行为收口 · 快捷导航 · 口径检查（v3.22）**：`WFUI.live(text)` 统一 `#wfLive` aria-live 播报，`WFUI.lockBody() / unlockBody()` 滚动锁引用计数（嵌套关一层不误解锁），`WFUI.bindModal(el, opts)` 返回 `{ open, close, isOpen }` 统一 Esc LIFO 栈 / 遮罩 / 焦点圈定 / 关闭归还 / aria 补齐（`focusFirst` / `stack` / `onClose` / `restore`），`WFUI.reduceMotion` 布尔；已接入 `#posterModal` / `#achModal` / `#fsCalModal` / `#fsCardModal` / 后台确认框（确认框 `stack:false` 保留 busy 守卫）；全局 `:focus-visible` 金 2px 焦点环与 `prefers-reduced-motion` 降级块，选择器含 `summary`；390 快捷导航 `#quickNav`（`#qn-item` data-qn=home/wall/passport/seal/me，当前页 `aria-current=page`）由 `site.js` 注入 `<main>` 首子节点，页首静态流内横条、非 fixed 无 z-index，1440 隐藏，`#siteRail` 9 项不污染；`scripts/check-consistency.mjs` 只读核对文件计数 / E2E 运行时总数与各 § 条数 / docs 引用 / 占位 hash / 脚本挂载 / DEM 豁免，独立于业务 E2E，退出码 0/1；ink 托盘 `trayRing/trayChar/trayFace/traySoft` 四值上调（环 `rgb(111,106,94)` / 字 `rgb(207,200,184)` / 面 `rgba(111,106,94,0.14)`），其余三主题不回归。
---

## 七、可以继续扩展的方向

- 足迹墙列表接上 Supabase Realtime（v2.3 已把 `public.footprints` 加入发布供「此刻世界」使用，足迹墙列表可按需复用同一订阅）
- 「我的旅行轨迹」：把同一昵称的足迹按时间连成路线、算出总里程
- 自由地点按距离聚类（缩放时自动合并相近点）
- 推荐算法加「已看过的降权」和「同城 / 同洲加权」，让推荐更像真的信息流
- 关注列表支持搜索和批量取关，粉丝列表按「最近关注我的」排序
- 同路人平行地图后续可加「同国 / 同洲推荐同路人」与 `?parallel=1&cert=1` 直达证书；若接入公开只读接口可只拉单账号地标集合减少首屏数据

---

## 八、常见问题

**Q：上传提示「本地存储空间已满」？**
A：本地模式受浏览器 5MB 限制，清理浏览器数据，或按第二节接入云端。视频不走 localStorage
（存 IndexedDB），但照片多了同样会满。

**Q：地图是灰色的 / 没有底图？**
A：3D 昼夜地球（v3.12 默认）的卫星与标签瓦片来自高德、地形来自 AWS Mapzen Terrarium，都需要联网；断网时 3D 仍会显示暗色星空、蓝色大气光环与 36 根金色光柱（并 toast 一次「地球影像加载较慢，可切回平面地图」），但地球表面无卫星影像，点底栏「切到平面 2D」最稳。平面 2D 的底图瓦片同样需要联网，断网时坐标点仍在、只是没有底图。MapLibre 不可用或 WebGL2 被禁用时自动回退 2D。

**Q：换电脑后看不到我传的照片和评论？**
A：说明当前是本地演示模式，配置 Supabase 后即可跨设备共享。

**Q：能不能直接发给老师？**
A：线上已部署到 GitHub Pages：https://imxia0jia.github.io/world-footprints/ （仓库：https://github.com/imxia0jia/world-footprints）；本地演示模式下打包整个文件夹发过去也可双击运行，或按需用 Vercel / Netlify 作为备用部署。

**Q：注册的账号换台电脑就登不上了？**
A：这是本地演示模式的设计——账号只存在当前浏览器的 localStorage 里。想真正「一个账号到处登」，
按第二节接上 Supabase，`auth.js` 会自动切到 Supabase Auth。

**Q：忘记密码怎么办？**
A：演示站为了不让邮件退信影响 Supabase 项目，已停用邮件发送：点「忘记密码？」只会看到说明，
不会发邮件。忘了密码就换一个邮箱重新注册一个账号；如果还是用演示账号，密码已脱敏，向作者索取（见「演示账号」一节）。
