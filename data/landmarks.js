/* ============================================================
   地标数据
   字段说明：
   id        唯一标识，同时对应 footprints.landmark_id
   name      中文名
   en        英文名
   country   所在国家
   continent 所属大洲（用于筛选）
   lat/lng   经纬度（地图打点用）
   cover     封面图
   stamp     印章上的单字/双字
   desc      一句话介绍
   spot      推荐打卡机位
   best      最佳前往时间
   ============================================================ */
window.LANDMARKS = [
  {
    id: "great-wall",
    name: "长城",
    en: "The Great Wall",
    country: "中国",
    continent: "亚洲",
    lat: 40.4319,
    lng: 116.5704,
    cover: "assets/img/great-wall.jpg",
    stamp: "墙",
    desc: "两千多年间层层叠起的城墙，沿山脊起伏两万余公里。它从来不是一条线，而是一整个文明的耐心。",
    spot: "慕田峪西段敌楼",
    best: "4–5 月 / 9–10 月"
  },
  {
    id: "forbidden-city",
    name: "故宫",
    en: "Forbidden City",
    country: "中国",
    continent: "亚洲",
    lat: 39.9163,
    lng: 116.3972,
    cover: "assets/img/forbidden-city.jpg",
    stamp: "宫",
    desc: "七十二万平方米，九千余间房。红墙与金瓦之间，六百年的王朝在这里更替，也在这里安静下来。",
    spot: "太和门广场中轴线",
    best: "11 月–次年 2 月清晨"
  },
  {
    id: "terracotta",
    name: "兵马俑",
    en: "Terracotta Army",
    country: "中国",
    continent: "亚洲",
    lat: 34.3841,
    lng: 109.2785,
    cover: "assets/img/terracotta.jpg",
    stamp: "俑",
    desc: "八千张不同的面孔，列队两千两百年。他们守着一个从未被打开的秘密，也守着中国雕塑的起点。",
    spot: "一号坑观景台东侧",
    best: "全年，建议开馆即入"
  },
  {
    id: "fuji",
    name: "富士山",
    en: "Mount Fuji",
    country: "日本",
    continent: "亚洲",
    lat: 35.3606,
    lng: 138.7274,
    cover: "assets/img/fuji.jpg",
    stamp: "山",
    desc: "一座被画了三百年的山。浮世绘里的雪顶，如今仍然在每个晴天的湖面上，安静地倒立一次。",
    spot: "河口湖大石公园",
    best: "11 月–次年 3 月（雪顶最完整）"
  },
  {
    id: "taj-mahal",
    name: "泰姬陵",
    en: "Taj Mahal",
    country: "印度",
    continent: "亚洲",
    lat: 27.1751,
    lng: 78.0421,
    cover: "assets/img/taj-mahal.jpg",
    stamp: "陵",
    desc: "为一个人修了二十二年。白色大理石会随晨昏变色，越接近日落越像一颗温热的泪。",
    spot: "正门水池倒影轴",
    best: "10 月–次年 3 月，日出前"
  },
  {
    id: "pyramids",
    name: "吉萨金字塔",
    en: "Pyramids of Giza",
    country: "埃及",
    continent: "非洲",
    lat: 29.9792,
    lng: 31.1342,
    cover: "assets/img/pyramids.jpg",
    stamp: "塔",
    desc: "四千五百年前，两百三十万块石头被垒到一百四十六米高。它是古代世界七大奇迹里唯一还在原地的那一个。",
    spot: "沙漠高地全景机位",
    best: "10 月–次年 4 月，日落前 1 小时"
  },
  {
    id: "colosseum",
    name: "罗马斗兽场",
    en: "Colosseum",
    country: "意大利",
    continent: "欧洲",
    lat: 41.8902,
    lng: 12.4922,
    cover: "assets/img/colosseum.jpg",
    stamp: "场",
    desc: "能装下五万人的圆形剧场，两千年前就已经会做人流疏散。石头还在，欢呼早已散场。",
    spot: "地铁站出口高台",
    best: "4–6 月 / 9–10 月，夜景更佳"
  },
  {
    id: "eiffel",
    name: "埃菲尔铁塔",
    en: "Eiffel Tower",
    country: "法国",
    continent: "欧洲",
    lat: 48.8584,
    lng: 2.2945,
    cover: "assets/img/eiffel.jpg",
    stamp: "塔",
    desc: "当年被作家们联名抗议的“铁怪物”，如今成了巴黎最短的一句自我介绍。",
    spot: "战神广场草坪尽头",
    best: "全年，日落前后 40 分钟"
  },
  {
    id: "santorini",
    name: "圣托里尼",
    en: "Santorini",
    country: "希腊",
    continent: "欧洲",
    lat: 36.3932,
    lng: 25.4615,
    cover: "assets/img/santorini.jpg",
    stamp: "海",
    desc: "火山塌陷留下的半轮月牙。白墙蓝顶挂在悬崖上，爱琴海在脚下铺开成一片沉默的蓝。",
    spot: "伊亚镇蓝顶教堂",
    best: "5–6 月 / 9–10 月"
  },
  {
    id: "liberty",
    name: "自由女神像",
    en: "Statue of Liberty",
    country: "美国",
    continent: "北美洲",
    lat: 40.6892,
    lng: -74.0445,
    cover: "assets/img/liberty.jpg",
    stamp: "炬",
    desc: "一百多年前，成千上万的人坐船进港，第一眼看到的就是她举着的火把。那是抵达的形状。",
    spot: "斯塔滕岛渡轮甲板",
    best: "5–9 月，清晨顺光"
  },
  {
    id: "machu-picchu",
    name: "马丘比丘",
    en: "Machu Picchu",
    country: "秘鲁",
    continent: "南美洲",
    lat: -13.1631,
    lng: -72.545,
    cover: "assets/img/machu-picchu.jpg",
    stamp: "城",
    desc: "建在两千四百米山脊上的印加城市，石块之间没有灰浆，却严丝合缝到插不进一张纸。",
    spot: "守卫者小屋上层平台",
    best: "5–9 月旱季，日出前入场"
  },
  {
    id: "sydney",
    name: "悉尼歌剧院",
    en: "Sydney Opera House",
    country: "澳大利亚",
    continent: "大洋洲",
    lat: -33.8568,
    lng: 151.2153,
    cover: "assets/img/sydney.jpg",
    stamp: "帆",
    desc: "一千万片瑞典瓷砖拼成的贝壳。设计者说，他想让建筑像一艘正要张帆离开港口的船。",
    spot: "环形码头西侧台阶",
    best: "10 月–次年 3 月，蓝调时刻"
  }
];
