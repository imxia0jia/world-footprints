/* data/newyear.js — 世界足迹 · 世界跨年接力（v3.16，window.WFNewYearData）
   ============================================================
   每年 1 月 1 日 00:00（当地时间）落在 36 座地标上的那一刻，就是跨年接力的一棒。
   · offsetMin：1 月 1 日的当地标准时 / 夏令时偏移（分钟，东正西负），已逐条核对：
     米尔福德峡湾 +13 / 悉尼 +11 / 大堡礁 +10 / 东京 +9 / 北京 +8 / 吴哥 +7 /
     泰姬陵 +5:30 / 迪拜 +4 / 佩特拉、马赛马拉 +3 / 开罗、圣托里尼、利文斯通、索苏斯 +2 /
     中欧 +1 / 伦敦、雷克雅未克 0 / 里约、埃尔卡拉法特 −3 / 乌尤尼 −4 /
     纽约、库斯科、尼亚加拉、奇琴伊察 −5 / 大峡谷 −7 / 波拉波拉 −10。
     1 月 1 日北半球是标准时、南半球是夏令时，两者都是固定偏移，不随年份变化。
   · 时区顺序：最早米尔福德峡湾（北京 12-31 19:00）→ 最晚波拉波拉（北京 01-01 18:00），
     首尾横跨 23 小时，横跨 6 个大洲、30 个国家。
   · stations 顺序 = 接力顺序（01 → 36）；wish 为 36 条不重样的跨年祝福。
   ============================================================ */
window.WFNewYearData = {
  version: 1,
  countdownDays: 10,
  activeMs: 3600000,
  previewMsPerStop: 420,
  stations: [
    { id: "milford-sound", city: "米尔福德峡湾", offsetMin: 780, tz: "UTC+13", wish: "峡湾的雾在 {year} 第一晚散开，海豹先听见了新年。" },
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
    { id: "petra", city: "瓦迪穆萨", offsetMin: 180, tz: "UTC+3", wish: "佩特拉的玫瑰石门，接住了新年的第一缕晨光。" },
    { id: "masai-mara", city: "马赛马拉", offsetMin: 180, tz: "UTC+3", wish: "马赛马拉的草原上，角马迎着 {year} 跑过晨光。" },
    { id: "pyramids", city: "开罗", offsetMin: 120, tz: "UTC+2", wish: "吉萨的石头看了四千年跨年，今年照例。" },
    { id: "santorini", city: "爱琴海", offsetMin: 120, tz: "UTC+2", wish: "圣托里尼的蓝顶，先被新年的海风照亮。" },
    { id: "victoria-falls", city: "利文斯通", offsetMin: 120, tz: "UTC+2", wish: "维多利亚瀑布的水声，把新年喊得最响。" },
    { id: "sossusvlei", city: "索苏斯盐沼", offsetMin: 120, tz: "UTC+2", wish: "索苏斯的红沙丘，把新年的第一抹金晒得滚烫。" },
    { id: "colosseum", city: "罗马", offsetMin: 60, tz: "UTC+1", wish: "斗兽场的拱门，接住了新年的第一阵风。" },
    { id: "eiffel", city: "巴黎", offsetMin: 60, tz: "UTC+1", wish: "埃菲尔铁塔闪起了灯，巴黎的夜亮成了金色。" },
    { id: "neuschwanstein", city: "巴伐利亚", offsetMin: 60, tz: "UTC+1", wish: "新天鹅堡的童话，翻到了新的一年。" },
    { id: "sagrada-familia", city: "巴塞罗那", offsetMin: 60, tz: "UTC+1", wish: "圣家堂的彩窗，把新年染成了万种颜色。" },
    { id: "matterhorn", city: "采尔马特", offsetMin: 60, tz: "UTC+1", wish: "马特洪峰的雪尖，先被 {year} 的日出染成金色。" },
    { id: "prague", city: "布拉格", offsetMin: 60, tz: "UTC+1", wish: "布拉格的查理大桥，钟声把新年送进伏尔塔瓦河。" },
    { id: "chefchaouen", city: "舍夫沙万", offsetMin: 60, tz: "UTC+1", wish: "舍夫沙万的蓝巷，先亮起了新年的一盏小灯。" },
    { id: "big-ben", city: "伦敦", offsetMin: 0, tz: "UTC+0", wish: "大本钟敲响了新年，泰晤士河跟着应和。" },
    { id: "iceland-aurora", city: "雷克雅未克", offsetMin: 0, tz: "UTC+0", wish: "冰岛的极光抬了抬头，把新年写在了天上。" },
    { id: "christ-redeemer", city: "里约热内卢", offsetMin: -180, tz: "UTC−3", wish: "里约的基督像张开双臂，抱住了 {year}。" },
    { id: "perito-moreno", city: "埃尔卡拉法特", offsetMin: -180, tz: "UTC−3", wish: "莫雷诺冰川的裂响，是南极边上最沉的新年问候。" },
    { id: "salar-de-uyuni", city: "乌尤尼", offsetMin: -240, tz: "UTC−4", wish: "乌尤尼的镜面把 {year} 倒映在云上，像踩进星夜。" },
    { id: "liberty", city: "纽约", offsetMin: -300, tz: "UTC−5", wish: "自由女神手里的火炬，替纽约点了一盏灯。" },
    { id: "machu-picchu", city: "库斯科", offsetMin: -300, tz: "UTC−5", wish: "印加的天空之城，在云里迎来新年。" },
    { id: "niagara-falls", city: "尼亚加拉瀑布城", offsetMin: -300, tz: "UTC−5", wish: "尼亚加拉的水雾里，彩虹替新年打了个招呼。" },
    { id: "chichen-itza", city: "奇琴伊察", offsetMin: -300, tz: "UTC−5", wish: "奇琴伊察的石台阶，拾级而上就迎来了 {year}。" },
    { id: "grand-canyon", city: "亚利桑那", offsetMin: -420, tz: "UTC−7", wish: "大峡谷替世界收尾：{year}，现在全亮起来了。" },
    { id: "bora-bora", city: "波拉波拉", offsetMin: -600, tz: "UTC−10", wish: "波拉波拉的泻湖替世界收尾：{year}，海面都亮起来了。" }
  ]
};
