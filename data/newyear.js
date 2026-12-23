/* data/newyear.js — 世界足迹 · 世界跨年接力（v3.1，window.WFNewYearData）
   ============================================================
   每年 1 月 1 日 00:00（当地时间）落在 24 座地标上的那一刻，就是跨年接力的一棒。
   · offsetMin：1 月 1 日的当地标准时 / 夏令时偏移（分钟，东正西负），已逐条核对：
     悉尼 +11（AEDT 夏令时）/ 大堡礁 +10 / 东京 +9 / 北京 +8 / 吴哥 +7 /
     泰姬陵 +5:30 / 迪拜 +4 / 开罗、圣托里尼、利文斯通 +2 / 中欧 +1 /
     伦敦、雷克雅未克 0 / 里约 −3 / 纽约、秘鲁 −5 / 亚利桑那 −7。
     1 月 1 日北半球是标准时、南半球是夏令时，两者都是固定偏移，不随年份变化。
   · 时区顺序：最早悉尼（北京 12-31 21:00）→ 最晚大峡谷（北京 01-01 15:00），
     首尾横跨 18 小时，横跨 6 个大洲。
   · stations 顺序 = 接力顺序（01 → 24）；wish 为 24 条不重样的跨年祝福。
   ============================================================ */
window.WFNewYearData = {
  version: 1,
  countdownDays: 10,
  activeMs: 3600000,
  previewMsPerStop: 420,
  stations: [
    { id: "sydney", city: "悉尼", offsetMin: 660, tz: "UTC+11", wish: "歌剧院的白帆，先接住了 {year} 的第一束光。" },
    { id: "great-barrier-reef", city: "凯恩斯", offsetMin: 600, tz: "UTC+10", wish: "珊瑚海比世界早一小时醒来，鱼群先说了新年好。" },
    { id: "fuji", city: "东京", offsetMin: 540, tz: "UTC+9", wish: "富士山的雪顶先亮，河口湖的灯火还没睡。" },
    { id: "kiyomizu-dera", city: "京都", offsetMin: 540, tz: "UTC+9", wish: "清水寺的钟声，把新年敲进了京都的夜。" },
    { id: "great-wall", city: "北京", offsetMin: 480, tz: "UTC+8", wish: "长城的风先吹到 {year}，替所有人说了一声早安。" },
    { id: "forbidden-city", city: "北京", offsetMin: 480, tz: "UTC+8", wish: "故宫的红墙金瓦，亮起新年的第一盏宫灯。" },
    { id: "terracotta", city: "西安", offsetMin: 480, tz: "UTC+8", wish: "两千岁的兵马俑，又守了一个新年。" },
    { id: "potala-palace", city: "拉萨", offsetMin: 480, tz: "UTC+8", wish: "布达拉宫的金顶，替高原接住了新年的光。" },
    { id: "angkor-wat", city: "暹粒", offsetMin: 420, tz: "UTC+7", wish: "吴哥的日出等了五百年，不差这一刻。" },
    { id: "taj-mahal", city: "阿格拉", offsetMin: 330, tz: "UTC+5:30", wish: "泰姬陵的倒影，比邻居晚了半小时说新年快乐。" },
    { id: "burj-khalifa", city: "迪拜", offsetMin: 240, tz: "UTC+4", wish: "哈利法塔的烟花，先替沙漠亮了。" },
    { id: "pyramids", city: "开罗", offsetMin: 120, tz: "UTC+2", wish: "吉萨的石头看了四千年跨年，今年照例。" },
    { id: "santorini", city: "爱琴海", offsetMin: 120, tz: "UTC+2", wish: "圣托里尼的蓝顶，先被新年的海风照亮。" },
    { id: "victoria-falls", city: "利文斯通", offsetMin: 120, tz: "UTC+2", wish: "维多利亚瀑布的水声，把新年喊得最响。" },
    { id: "colosseum", city: "罗马", offsetMin: 60, tz: "UTC+1", wish: "斗兽场的拱门，接住了新年的第一阵风。" },
    { id: "eiffel", city: "巴黎", offsetMin: 60, tz: "UTC+1", wish: "埃菲尔铁塔闪起了灯，巴黎的夜亮成了金色。" },
    { id: "neuschwanstein", city: "巴伐利亚", offsetMin: 60, tz: "UTC+1", wish: "新天鹅堡的童话，翻到了新的一年。" },
    { id: "sagrada-familia", city: "巴塞罗那", offsetMin: 60, tz: "UTC+1", wish: "圣家堂的彩窗，把新年染成了万种颜色。" },
    { id: "big-ben", city: "伦敦", offsetMin: 0, tz: "UTC+0", wish: "大本钟敲响了新年，泰晤士河跟着应和。" },
    { id: "iceland-aurora", city: "雷克雅未克", offsetMin: 0, tz: "UTC+0", wish: "冰岛的极光抬了抬头，把新年写在了天上。" },
    { id: "christ-redeemer", city: "里约热内卢", offsetMin: -180, tz: "UTC−3", wish: "里约的基督像张开双臂，抱住了 {year}。" },
    { id: "liberty", city: "纽约", offsetMin: -300, tz: "UTC−5", wish: "自由女神手里的火炬，替纽约点了一盏灯。" },
    { id: "machu-picchu", city: "库斯科", offsetMin: -300, tz: "UTC−5", wish: "印加的天空之城，在云里迎来新年。" },
    { id: "grand-canyon", city: "亚利桑那", offsetMin: -420, tz: "UTC−7", wish: "大峡谷替世界收尾：{year}，现在全亮起来了。" }
  ]
};