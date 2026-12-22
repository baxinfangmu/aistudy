/**
 * 点亮小雪人 2.0 · 冰雪王国大冒险 数据层 (data.js)
 * 包含：
 * - 8个小雪人点亮部位
 * - 冰雪小镇建筑 & 雪人自由换装商店 & 扭蛋池
 * - 魔法雪灵多段进化数据
 * - 21天寒假冰雪探险地图（含每周第5天错题雪怪 BOSS 战）
 * - 冀教版数学 & 统编版语文 4大微游戏题库（一年级上册复习 + 下册预习）
 */
window.SNOWMAN_DATA = (function () {
  "use strict";

  const DAILY_GOAL_SECONDS = 45 * 60;      // 每天学习目标 45 分钟（3个15分钟番茄段）
  const EYE_REST_INTERVAL_SECONDS = 15 * 60; // 每 15 分钟温馨护眼提醒一次

  const SNOWMAN_PARTS = [
    { id: "body",    name: "雪白大肚子", shortName: "肚子", emoji: "⚪", praise: "圆滚滚的大肚子亮起来啦，好暖和！" },
    { id: "head",    name: "微笑小脑袋", shortName: "笑脸", emoji: "😊", praise: "哇，我睁开眼睛看到你啦！" },
    { id: "nose",    name: "胡萝卜鼻子", shortName: "鼻子", emoji: "🥕", praise: "香香的胡萝卜鼻子真神气！" },
    { id: "hat",     name: "暖暖红绒帽", shortName: "绒帽", emoji: "🎅", praise: "戴上红帽子，下雪也不怕冷！" },
    { id: "scarf",   name: "彩色条纹围巾", shortName: "围巾", emoji: "🧣", praise: "围上彩围巾，今天我最帅！" },
    { id: "arms",    name: "快乐树枝手", shortName: "小手", emoji: "🙌", praise: "我有小手啦，给你点个大大的赞！" },
    { id: "buttons", name: "宝石小纽扣", shortName: "纽扣", emoji: "💎", praise: "三颗亮晶晶的纽扣扣好啦！" },
    { id: "lantern", name: "许愿小灯笼", shortName: "灯笼", emoji: "🏮", praise: "小灯笼点亮全场！你是最棒的一年级小勇士！" }
  ];

  /* ==================== 火箭建造 6 大部件 & 5 大探索星球 & 8 枚荣誉勋章 ==================== */
  const ROCKET_PARTS = [
    { id: "pad",    name: "冰雪发射台", emoji: "🏗️", price: 6,  desc: "稳稳托起火箭的冰晶基座" },
    { id: "engine", name: "火焰推进器", emoji: "🔥", price: 8,  desc: "超级喷射引擎，轰隆点火！" },
    { id: "body",   name: "雪花燃料舱", emoji: "🔋", price: 10, desc: "装满学习雪花的能量大舱" },
    { id: "wings",  name: "星光平衡翼", emoji: "🪽", price: 10, desc: "穿越云层稳稳飞行的双翼" },
    { id: "cabin",  name: "雪人驾驶舱", emoji: "🪟", price: 12, desc: "小雪人队长坐进去看星空！" },
    { id: "nose",   name: "极光导航头", emoji: "🔺", price: 14, desc: "装上尖顶，准备 3-2-1 发射！" }
  ];

  const PLANETS = [
    { id: "p1", name: "冰晶月球",   emoji: "🌕", color: "#ffe066", badge: "登月小勇士", desc: "第一颗星球！在冰晶月球插上你的胜利小旗！" },
    { id: "p2", name: "棉花糖火星", emoji: "🍬", color: "#ff8787", badge: "火星探险家", desc: "飘满甜甜雪花的粉色星球，算术高手专属！" },
    { id: "p3", name: "彩虹光环星", emoji: "🪐", color: "#74c0fc", badge: "星环领航员", desc: "围着七彩冰环转圈的奇妙星球！" },
    { id: "p4", name: "极光水晶星", emoji: "💎", color: "#63e6be", badge: "极光守护者", desc: "闪耀极光的智慧水晶世界！" },
    { id: "p5", name: "寒假王者星", emoji: "👑", color: "#ffd43b", badge: "冰雪宇航王", desc: "最闪耀的终极星球，一年级学霸荣耀！" }
  ];

  const ACHIEVEMENTS = [
    { id: "ach_day1",    emoji: "📅", name: "首日满星",   desc: "完成一整天 45 分钟 6 项任务",   check: (s) => (s.adventure.clearedDays || []).length >= 1 },
    { id: "ach_streak3", emoji: "🔥", name: "坚持小标兵", desc: "累计打卡达到 3 天",            check: (s) => (s.checkInDates || []).length >= 3 },
    { id: "ach_visual",  emoji: "🎬", name: "图解小博士", desc: "学完任意 1 节动画图解课",       check: (s) => (s.visualCompleted || []).length >= 1 },
    { id: "ach_english", emoji: "🇬🇧", name: "英语小达人", desc: "完成 1 次每日趣味英语闯关",     check: (s) => (s.stats?.englishDone || 0) >= 1 },
    { id: "ach_write",   emoji: "✍️", name: "书法小名家", desc: "在田字格认真描红练字 2 个以上", check: (s) => (s.stats?.writtenChars || 0) >= 2 },
    { id: "ach_boss",    emoji: "👹", name: "雪怪克星",   desc: "成功打败 1 次雪怪 BOSS",        check: (s) => (s.stats?.bossWins || 0) >= 1 },
    { id: "ach_rocket",  emoji: "🚀", name: "小小宇航员", desc: "亲手建造并发射 1 枚火箭",       check: (s) => (s.rocket?.launchedPlanets || []).length >= 1 },
    { id: "ach_pet",     emoji: "🥚", name: "雪灵守护者", desc: "将小雪灵培养至第 2 阶段以上",   check: (s) => (s.pet?.exp || 0) >= 25 },
    { id: "ach_rich",    emoji: "❄️", name: "雪花收藏家", desc: "累计收集 50 朵雪花",           check: (s) => (s.totalSnowflakes || 0) >= 50 }
  ];

  /* ==================== 雪人宇航员装扮 & 火箭涂装（支持兑换 & 盲盒扭蛋） ==================== */
  const SHOP_ITEMS = [
    { id: "hat_default",   type: "hat",   name: "经典小红帽", emoji: "🎅", price: 0,  rarity: "基础", desc: "温暖又经典的冬日红绒帽" },
    { id: "hat_astro",     type: "hat",   name: "小小宇航盔", emoji: "👩‍🚀", price: 10, rarity: "热门", desc: "戴上透明宇航面罩，驾驶火箭登月！" },
    { id: "hat_bunny",     type: "hat",   name: "萌兔耳暖帽", emoji: "🐰", price: 8,  rarity: "可爱", desc: "软乎乎的长兔耳朵，随风轻轻摆" },
    { id: "hat_crown",     type: "hat",   name: "冰雪金皇冠", emoji: "👑", price: 18, rarity: "传说", desc: "寒假学霸专属的闪亮星星皇冠" },
    { id: "wear_default",  type: "wear",  name: "彩条小围巾", emoji: "🧣", price: 0,  rarity: "基础", desc: "松绿配金条，暖暖护脖子" },
    { id: "wear_cape",     type: "wear",  name: "宇航红披风", emoji: "🦸", price: 12, rarity: "稀有", desc: "迎风飘扬的小英雄披风" },
    { id: "wear_bowtie",   type: "wear",  name: "派对蝴蝶结", emoji: "🎀", price: 10, rarity: "可爱", desc: "喜庆可爱的红宝石蝴蝶结" },
    { id: "paint_classic", type: "paint", name: "红白航天漆", emoji: "🚀", price: 0,  rarity: "基础", desc: "经典的冰雪航天红白涂装" },
    { id: "paint_aurora",  type: "paint", name: "极光蓝紫漆", emoji: "🌌", price: 14, rarity: "稀有", desc: "自带极光光泽的梦幻火箭涂装" },
    { id: "paint_gold",    type: "paint", name: "黄金王者漆", emoji: "✨", price: 20, rarity: "传说", desc: "全宇宙最闪亮的金色火箭！" }
  ];

  /* ==================== 魔法雪灵多段进化 ==================== */
  const PET_STAGES = [
    {
      stage: 1,
      minExp: 0,
      nextExp: 25,
      name: "神秘冰雪蛋",
      emoji: "🥚",
      title: "阶段 1 · 孵化中",
      lines: [
        "咚咚咚～我在蛋壳里听到你算题啦！",
        "再喂我几朵智慧雪花，我就要破壳啦！",
        "好暖和呀，继续加油哦小主人！"
      ]
    },
    {
      stage: 2,
      minExp: 25,
      nextExp: 70,
      name: "软萌小雪团",
      emoji: "🫧",
      title: "阶段 2 · 刚破壳",
      lines: [
        "啵！我出生啦！你好呀小主人～",
        "最喜欢听你朗读古诗和拼拼音啦！",
        "摸摸我的头，我会给你带来好运雪花！"
      ]
    },
    {
      stage: 3,
      minExp: 70,
      nextExp: 140,
      name: "冰雪小骑士",
      emoji: "🛡️",
      title: "阶段 3 · 成长中",
      lines: [
        "我长出冰晶披风啦，和你一起打退小雪怪！",
        "每天坚持十五分钟，我们都是最棒的小骑士！",
        "快带我去闯关，我的星光魔杖亮晶晶！"
      ]
    },
    {
      stage: 4,
      minExp: 140,
      nextExp: 999,
      name: "极光守护神兽",
      emoji: "🦄",
      title: "阶段 4 · 终极形态",
      lines: [
        "太厉害了！你把我培养成了闪耀的极光神兽！",
        "冰雪王国为你骄傲，一年级下册也难不倒你！",
        "点点我的翅膀，一起在极光下飞翔吧！"
      ]
    }
  ];

  const PET_FORMS = [
    { id: "star",  name: "数学星灵", color: "#3b9eff", accent: "#ffd166", icon: "⭐", trait: "擅长算术连击" },
    { id: "petal", name: "古诗花灵", color: "#f06595", accent: "#ffd8e8", icon: "🌸", trait: "最爱听你背古诗" },
    { id: "cube",  name: "图形魔方灵", color: "#2ab57d", accent: "#c3fae8", icon: "🧩", trait: "拼图找规律达人" }
  ];

  /* ==================== 21天寒假每日45分钟全科任务分配（3节×15分钟） ==================== */
  /* 每天严格分为 3 个 15 分钟护眼小节（共 6 项任务，合计 45 分钟）：
     · 第1节（15分 · 数学与图解）：① 图解微课(5分) + ② 冀教数学实战(10分)
     · 第2节（15分 · 语文与练字）：③ 语文连连看&古诗接龙(8分) + ④ 田字格手指描红练字(7分)
     · 第3节（15分 · 英语与巩固）：⑤ 每日趣味英语听读(7分) + ⑥ 错题雪怪巩固&造火箭(8分) */
  const DAILY_THEMES = [
    // 第1周 · 冰晶森林（一年级上册基础复习）
    { day: 1,  zone: "冰晶森林", phase: "上册复习", term: "g1s1", title: "寒假启航 · 加法/雪花/问候",  vl: "vl_snowflake", mathMode: "math_fight",  mathTitle: "10以内加法打雪仗",   matchId: "im1", poemId: "pc1", cnTitle: "拼音配对 +《咏鹅》",    writeIds: ["hw1", "hw2"],   writeTitle: "练字：一、三",   enTopic: "winter",  enTitle: "冬日词汇 Snow/Ice",     boss: false, bossName: "森林小雪怪", reward: 12 },
    { day: 2,  zone: "冰晶森林", phase: "上册复习", term: "g1s1", title: "森林规律 · 图形/反义词/颜色", vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "颜色图形规律拼图",   matchId: "im2", poemId: "pc2", cnTitle: "反义词 +《画》",        writeIds: ["hw3", "hw4"],   writeTitle: "练字：十、木",   enTopic: "color",   enTitle: "彩虹颜色 Red/Blue",     boss: false, bossName: "图形小雪怪", reward: 12 },
    { day: 3,  zone: "冰晶森林", phase: "上册复习", term: "g1s1", title: "雪球减法 · 字谜/数字英语",    vl: "vl_snowflake", mathMode: "math_fight",  mathTitle: "10以内减法打雪仗",   matchId: "im3", poemId: "pc3", cnTitle: "趣味字谜 +《悯农》",    writeIds: ["hw5", "hw6"],   writeTitle: "练字：日、月",   enTopic: "number",  enTitle: "英文数字 One~Ten",      boss: false, bossName: "减法小雪怪", reward: 12 },
    { day: 4,  zone: "冰晶森林", phase: "上册复习", term: "g1s1", title: "数字火车 · 翘舌音/小动物",    vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "数字规律火车拼图",   matchId: "im4", poemId: "pc4", cnTitle: "翘舌音 +《古朗月行》",  writeIds: ["hw7", "hw8"],   writeTitle: "练字：山、水",   enTopic: "animal",  enTitle: "可爱动物 Cat/Dog",      boss: false, bossName: "数字小雪怪", reward: 12 },
    { day: 5,  zone: "冰晶森林", phase: "周测BOSS", term: "g1s1", title: "第1周总结 · 击退冰霜雪怪",    vl: "vl_snowflake", mathMode: "math_fight",  mathTitle: "上册加减混合冲刺",   matchId: "im1", poemId: "pc5", cnTitle: "拼音复盘 +《风》",      writeIds: ["hw9", "hw10"],  writeTitle: "练字：火、大",   enTopic: "fruit",   enTitle: "美味水果 Apple/Pear",   boss: true,  bossName: "冰霜大雪怪", reward: 20 },

    // 第2周 · 算术雪坡（一年级上册巩固拔高）
    { day: 6,  zone: "算术雪坡", phase: "上册巩固", term: "g1s1", title: "连加连减 · 身体部位英语",     vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "连加连减打雪仗",     matchId: "im2", poemId: "pc1", cnTitle: "反义词 +《咏鹅》",      writeIds: ["hw11", "hw12"], writeTitle: "练字：人、天",   enTopic: "body",    enTitle: "身体部位 Eye/Nose",     boss: false, bossName: "雪坡小雪怪", reward: 13 },
    { day: 7,  zone: "算术雪坡", phase: "上册巩固", term: "g1s1", title: "果盘规律 · 礼貌问候英语",     vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "周期规律拖拽拼图",   matchId: "im3", poemId: "pc2", cnTitle: "合体字谜 +《画》",      writeIds: ["hw4", "hw5"],   writeTitle: "练字：木、日",   enTopic: "greet",   enTitle: "礼貌问候 Hello/Thanks", boss: false, bossName: "逻辑小雪怪", reward: 13 },
    { day: 8,  zone: "算术雪坡", phase: "上册巩固", term: "g1s1", title: "未知加数 · 自然天空英语",     vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "凑十与未知数挑战",   matchId: "im4", poemId: "pc3", cnTitle: "易错声调 +《悯农》",    writeIds: ["hw6", "hw7"],   writeTitle: "练字：月、山",   enTopic: "nature",  enTitle: "自然天空 Sun/Star",     boss: false, bossName: "凑十小雪怪", reward: 13 },
    { day: 9,  zone: "算术雪坡", phase: "上册巩固", term: "g1s1", title: "立体图形 · 书包文具英语",     vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "规律与图形综合拼图", matchId: "im1", poemId: "pc4", cnTitle: "识字拼音 +《古朗月行》", writeIds: ["hw8", "hw9"],   writeTitle: "练字：水、火",   enTopic: "school",  enTitle: "校园文具 Book/Bag",     boss: false, bossName: "积木小雪怪", reward: 13 },
    { day: 10, zone: "算术雪坡", phase: "周测BOSS", term: "g1s1", title: "第2周总结 · 上册满星决战",    vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "上册数学满分冲刺",   matchId: "im3", poemId: "pc5", cnTitle: "上册语文 +《风》",      writeIds: ["hw10", "hw12"], writeTitle: "练字：大、天",   enTopic: "all",     enTitle: "英语词汇周测复盘",      boss: true,  bossName: "算术雪球王", reward: 22 },

    // 第3周 · 拼音冰屋（一年级下册核心预习）
    { day: 11, zone: "拼音冰屋", phase: "下册预习", term: "g1s2", title: "下册启航 · 9加几/春夏秋冬",   vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "20以内进位打雪仗",   matchId: "im6", poemId: "pc6", cnTitle: "春夏秋冬 +《春晓》",    writeIds: ["hw13", "hw14"], writeTitle: "下册字：春、风", enTopic: "season",  enTitle: "四季英语 Spring/Winter", boss: false, bossName: "春风小雪怪", reward: 14 },
    { day: 12, zone: "拼音冰屋", phase: "下册预习", term: "g1s2", title: "平面图形 · 青字家族/静夜思",  vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "平面图形拖拽拼组",   matchId: "im5", poemId: "pc7", cnTitle: "青字家族 +《静夜思》",  writeIds: ["hw15", "hw16"], writeTitle: "下册字：冬、雪", enTopic: "winter",  enTitle: "冰雪词汇进阶听读",      boss: false, bossName: "几何小雪怪", reward: 14 },
    { day: 13, zone: "拼音冰屋", phase: "下册预习", term: "g1s2", title: "凑十进阶 · 常用量词/小动物",  vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "进位加法连击挑战",   matchId: "im7", poemId: "pc8", cnTitle: "量词配对 +《寻隐者》",  writeIds: ["hw17", "hw18"], writeTitle: "下册字：花、飞", enTopic: "animal",  enTitle: "动物单词听辨挑战",      boss: false, bossName: "量词小雪怪", reward: 14 },
    { day: 14, zone: "拼音冰屋", phase: "下册预习", term: "g1s2", title: "雪屋拼合 · 偏旁辨析/水果",    vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "正方形长方形拼合",   matchId: "im5", poemId: "pc6", cnTitle: "偏旁部首 +《春晓》",    writeIds: ["hw19", "hw20"], writeTitle: "下册字：青、晴", enTopic: "fruit",   enTitle: "水果双语趣味听读",      boss: false, bossName: "偏旁小雪怪", reward: 14 },
    { day: 15, zone: "拼音冰屋", phase: "周测BOSS", term: "g1s2", title: "第3周总结 · 顽皮拼音怪",      vl: "vl_snowflake", mathMode: "math_fight",  mathTitle: "下册进位加法小测",   matchId: "im6", poemId: "pc7", cnTitle: "四季词句 +《静夜思》",  writeIds: ["hw21", "hw22"], writeTitle: "下册字：早、明", enTopic: "color",   enTitle: "颜色与数字英语挑战",    boss: true,  bossName: "顽皮拼音怪", reward: 24 },

    // 第4周 · 极光雪山与城堡（下册进阶预习 + 综合收官）
    { day: 16, zone: "极光雪山", phase: "下册进阶", term: "g1s2", title: "破十法 · 20以内退位减",       vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "破十法退位打雪仗",   matchId: "im7", poemId: "pc8", cnTitle: "量词挑战 +《寻隐者》",  writeIds: ["hw13", "hw16"], writeTitle: "复习写：春、雪", enTopic: "body",    enTitle: "五官身体英语听辨",      boss: false, bossName: "退位小雪怪", reward: 15 },
    { day: 17, zone: "极光雪山", phase: "下册进阶", term: "g1s2", title: "巧拼圆与屋 · 空间思维",       vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "半圆与小屋拖拽拼图", matchId: "im5", poemId: "pc6", cnTitle: "青字家族 +《春晓》",    writeIds: ["hw14", "hw17"], writeTitle: "复习写：风、花", enTopic: "nature",  enTitle: "日月星辰英语听读",      boss: false, bossName: "雪山小雪怪", reward: 15 },
    { day: 18, zone: "极光雪山", phase: "下册进阶", term: "g1s2", title: "想加算减 · 20以内速算",       vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "20以内加减混合战",   matchId: "im6", poemId: "pc7", cnTitle: "四季配对 +《静夜思》",  writeIds: ["hw19", "hw20"], writeTitle: "复习写：青、晴", enTopic: "school",  enTitle: "开学文具英语预热",      boss: false, bossName: "速算小雪怪", reward: 15 },
    { day: 19, zone: "极光雪山", phase: "寒假冲刺", term: "all",  title: "上下册融通 · 图形与英语",     vl: "vl_shapes",    mathMode: "drag_puzzle", mathTitle: "规律+图形双拼挑战",  matchId: "im2", poemId: "pc4", cnTitle: "反义词 +《古朗月行》",  writeIds: ["hw18", "hw22"], writeTitle: "精练字：飞、明", enTopic: "greet",   enTitle: "日常口语问候实战",      boss: false, bossName: "极光小雪怪", reward: 15 },
    { day: 20, zone: "极光雪山", phase: "周测BOSS", term: "all",  title: "第4周总结 · 诗词大雪怪",      vl: "vl_snowflake", mathMode: "math_fight",  mathTitle: "全寒假口算巅峰战",   matchId: "im5", poemId: "pc8", cnTitle: "下册识字 +《寻隐者》",  writeIds: ["hw15", "hw21"], writeTitle: "精练字：冬、早", enTopic: "season",  enTitle: "四季主题英语总测",      boss: true,  bossName: "诗词大雪怪", reward: 26 },
    { day: 21, zone: "极光城堡", phase: "收官盛典", term: "all",  title: "第21天 · 冰雪王国大满贯",     vl: "vl_make_ten",  mathMode: "math_fight",  mathTitle: "一年级王者综合算术", matchId: "im6", poemId: "pc7", cnTitle: "寒假语文收官朗诵",      writeIds: ["hw13", "hw20"], writeTitle: "收官字：春、晴", enTopic: "all",     enTitle: "寒假英语王者通关",      boss: true,  bossName: "冰雪大魔王", reward: 35 }
  ];

  const VL_TITLE_MAP = {
    vl_make_ten: "凑十法动画图解",
    vl_shapes: "平面图形魔法拼合",
    vl_snowflake: "小雪花诞生科普图解"
  };

  // 将每日主题展开为标准 3 节（每节 15 分钟，共 45 分钟，6 项全科任务）
  const ADVENTURE_LEVELS = DAILY_THEMES.map((d) => ({
    ...d,
    icon: d.boss ? (d.day === 21 ? "🏰" : "👹") : (d.mathMode === "math_fight" ? "⛄" : "🧩"),
    bossTaunt: d.boss
      ? `第 ${d.day} 天终极挑战！打败我就能抱走大宝箱和免费扭蛋券！`
      : `我是${d.bossName}，把今天的错题和重点都答对才能赶走我哦！`,
    tasks: [
      {
        id: "t1_visual",
        section: 1,
        sectionTitle: "第1节 · 数学与图解 (15分钟)",
        minutes: 5,
        icon: "🎬",
        kind: "visual",
        lessonId: d.vl,
        title: `图解微课：${VL_TITLE_MAP[d.vl]}`,
        sub: "看分步动画 + 听讲解 + 动手试滑块"
      },
      {
        id: "t2_math",
        section: 1,
        sectionTitle: "第1节 · 数学与图解 (15分钟)",
        minutes: 10,
        icon: d.mathMode === "math_fight" ? "⛄" : "🧩",
        kind: "quiz",
        mode: d.mathMode,
        term: d.term,
        count: 3,
        title: `冀教数学：${d.mathTitle}`,
        sub: d.mathMode === "math_fight" ? "3 题算术打雪仗，触发连击加币" : "3 题手指拖拽拼图，练空间与规律"
      },
      {
        id: "t3_cn",
        section: 2,
        sectionTitle: "第2节 · 语文与练字 (15分钟)",
        minutes: 8,
        icon: "🍡",
        kind: "cn_combo",
        term: d.term,
        matchId: d.matchId,
        poemId: d.poemId,
        title: `统编语文：${d.cnTitle}`,
        sub: "1 轮冰雪连连看 + 1 首古诗糖葫芦跟读"
      },
      {
        id: "t4_write",
        section: 2,
        sectionTitle: "第2节 · 语文与练字 (15分钟)",
        minutes: 7,
        icon: "✍️",
        kind: "quiz",
        mode: "handwriting",
        term: d.term,
        preferredIds: d.writeIds,
        count: 2,
        title: `田字格练字：${d.writeTitle}`,
        sub: "手指在红线米字格里描红 2 个字，听笔顺口诀"
      },
      {
        id: "t5_english",
        section: 3,
        sectionTitle: "第3节 · 英语启蒙 & 巩固造火箭 (15分钟)",
        minutes: 7,
        icon: "🇬🇧",
        kind: "quiz",
        mode: "en_audio",
        term: d.term,
        topic: d.enTopic,
        count: 3,
        title: `趣味英语：${d.enTitle}`,
        sub: "听纯正英文发音选图片，跟读自然拼读"
      },
      {
        id: "t6_boss",
        section: 3,
        sectionTitle: "第3节 · 英语启蒙 & 巩固造火箭 (15分钟)",
        minutes: 8,
        icon: d.boss ? "👹" : "🛡️",
        kind: "boss",
        term: d.term,
        bossName: d.bossName,
        isMajorBoss: d.boss,
        title: d.boss ? `周测 BOSS：打败${d.bossName}` : `每日巩固：赶走${d.bossName}`,
        sub: "清空错题本 + 去航天基地造火箭看奖状"
      }
    ]
  }));

  /* ==================== 4大微游戏题库 ==================== */
  const QUESTION_BANK = {
    /* ---------- 1. 算术打雪仗（冀教版数学·加减法） ---------- */
    math_fight: [
      { id: "mf1",  term: "g1s1", prompt: "击中正确答案的雪球！", speak: "算一算，3加4等于几？", expr: "3 + 4 = ?", visual: { a: 3, op: "+", b: 4 }, choices: ["6", "7", "8", "9"], answer: "7", hint: "先数3个，再接着数4个：4、5、6、7！" },
      { id: "mf2",  term: "g1s1", prompt: "打雪仗啦！算出得数点破它！", speak: "算一算，2加6等于几？", expr: "2 + 6 = ?", visual: { a: 2, op: "+", b: 6 }, choices: ["7", "8", "9", "5"], answer: "8", hint: "把大数6放心里，往后数2个：7、8！" },
      { id: "mf3",  term: "g1s1", prompt: "凑成10的好朋友，点破它！", speak: "5加5等于几？", expr: "5 + 5 = ?", visual: { a: 5, op: "+", b: 5 }, choices: ["8", "9", "10", "11"], answer: "10", hint: "两只手的手指加起来正好是10！" },
      { id: "mf4",  term: "g1s1", prompt: "9个雪球化掉3个，还剩几个？", speak: "9减3等于几？", expr: "9 - 3 = ?", visual: { a: 9, op: "-", b: 3 }, choices: ["5", "6", "7", "4"], answer: "6", hint: "从9倒着数3个：8、7、6！" },
      { id: "mf5",  term: "g1s1", prompt: "想一想，10减4等于几？", speak: "10减4等于几？", expr: "10 - 4 = ?", visual: { a: 10, op: "-", b: 4 }, choices: ["5", "6", "7", "8"], answer: "6", hint: "四六凑成十，所以10减4等于6！" },
      { id: "mf6",  term: "g1s1", prompt: "找未知雪球：4加几等于9？", speak: "4加几等于9？", expr: "4 + ? = 9", visual: null, choices: ["4", "5", "6", "3"], answer: "5", hint: "从4数到9：5、6、7、8、9，一共5个！" },
      { id: "mf7",  term: "g1s1", prompt: "连加挑战：从左往右慢慢算！", speak: "2加3再加4等于几？", expr: "2 + 3 + 4 = ?", visual: null, choices: ["8", "9", "10", "7"], answer: "9", hint: "先算2+3=5，再算5+4=9！" },
      { id: "mf8",  term: "g1s1", prompt: "连减挑战：还剩几个雪球？", speak: "8减2再减3等于几？", expr: "8 - 2 - 3 = ?", visual: null, choices: ["2", "3", "4", "5"], answer: "3", hint: "先算8-2=6，再算6-3=3！" },
      { id: "mf9",  term: "g1s1", prompt: "小雪人有7颗糖，吃掉2颗剩几颗？", speak: "7减2等于几？", expr: "7 - 2 = ?", visual: { a: 7, op: "-", b: 2 }, choices: ["4", "5", "6", "3"], answer: "5", hint: "7倒数2个是6、5！" },
      { id: "mf10", term: "g1s2", prompt: "【下册预习】用凑十法击破雪球！", speak: "下册预习，9加3等于几？", expr: "9 + 3 = ?", visual: null, choices: ["11", "12", "13", "14"], answer: "12", hint: "9差1凑成10，把3分成1和2，10+2=12！" },
      { id: "mf11", term: "g1s2", prompt: "【下册预习】用凑十法算一算！", speak: "8加5等于几？", expr: "8 + 5 = ?", visual: null, choices: ["12", "13", "14", "15"], answer: "13", hint: "8差2凑成10，把5分成2和3，10+3=13！" },
      { id: "mf12", term: "g1s2", prompt: "【下册预习】破十法算减法！", speak: "12减4等于几？", expr: "12 - 4 = ?", visual: null, choices: ["7", "8", "9", "6"], answer: "8", hint: "12分成10和2，10-4=6，6+2=8！" },
      { id: "mf13", term: "g1s2", prompt: "【下册预习】想加算减试试看！", speak: "15减8等于几？", expr: "15 - 8 = ?", visual: null, choices: ["6", "7", "8", "9"], answer: "7", hint: "8加7等于15，所以15减8等于7！" },
      { id: "mf14", term: "g1s2", prompt: "【下册预习】7加6等于几？", speak: "7加6等于几？", expr: "7 + 6 = ?", visual: null, choices: ["12", "13", "14", "11"], answer: "13", hint: "7差3凑成10，6分成3和3，10+3=13！" }
    ],

    /* ---------- 2. 手指拖拽拼图（冀教版数学·找规律 & 平面图形拼组） ---------- */
    drag_puzzle: [
      {
        id: "dp1", term: "g1s1", kind: "pattern",
        prompt: "拖一拖（或点一点），把缺掉的图形放进虚线框！",
        speak: "找规律，红圆、蓝圆、红圆、蓝圆、红圆，后面应该放什么图形？",
        sequence: ["🔴", "🔵", "🔴", "🔵", "🔴", "__SLOT__"],
        choices: [
          { value: "🔵", label: "蓝圆" },
          { value: "🔴", label: "红圆" },
          { value: "🟡", label: "黄圆" },
          { value: "🔺", label: "三角" }
        ],
        answer: "🔵",
        hint: "红圆和蓝圆一个隔一个排队，红圆后面是蓝圆！"
      },
      {
        id: "dp2", term: "g1s1", kind: "pattern",
        prompt: "三个一组排排队，把下一个拖进框里！",
        speak: "星星、三角、蓝圆，星星、三角，下一个是谁？",
        sequence: ["⭐", "🔺", "🔵", "⭐", "🔺", "__SLOT__"],
        choices: [
          { value: "🔵", label: "蓝圆" },
          { value: "⭐", label: "星星" },
          { value: "🔺", label: "三角" },
          { value: "🟩", label: "方块" }
        ],
        answer: "🔵",
        hint: "规律是星星、三角、蓝圆循环出现哦！"
      },
      {
        id: "dp3", term: "g1s1", kind: "pattern",
        prompt: "数字雪地小火车：每次多2，拖入正确数字！",
        speak: "数字找规律：2、4、6、8，下一个是几？",
        sequence: ["2", "4", "6", "8", "__SLOT__"],
        choices: [
          { value: "9",  label: "9" },
          { value: "10", label: "10" },
          { value: "11", label: "11" },
          { value: "12", label: "12" }
        ],
        answer: "10",
        hint: "每次加2：8加2等于10！"
      },
      {
        id: "dp4", term: "g1s1", kind: "pattern",
        prompt: "倒着滑下数字雪梯：每次少2，空格填几？",
        speak: "9、7、5、空格、1，空格里应该填几？",
        sequence: ["9", "7", "5", "__SLOT__", "1"],
        choices: [
          { value: "4", label: "4" },
          { value: "3", label: "3" },
          { value: "2", label: "2" },
          { value: "6", label: "6" }
        ],
        answer: "3",
        hint: "5减2等于3！"
      },
      {
        id: "dp5", term: "g1s1", kind: "pattern",
        prompt: "冬日水果拼盘找规律，把缺的水果拖进去！",
        speak: "一个苹果两个梨，一个苹果一个梨，还缺什么水果？",
        sequence: ["🍎", "🍐", "🍐", "🍎", "🍐", "__SLOT__"],
        choices: [
          { value: "🍐", label: "黄梨" },
          { value: "🍎", label: "苹果" },
          { value: "🍊", label: "橘子" },
          { value: "🍓", label: "草莓" }
        ],
        answer: "🍐",
        hint: "每1个苹果后面都有2个梨哦！"
      },
      {
        id: "dp6", term: "g1s2", kind: "geo", geoType: "square_from_triangles",
        prompt: "【下册拼图】把缺失的积木拖进虚线框，拼成正方形！",
        speak: "把缺失的图形拖进虚线框里，拼成一个完整的正方形！",
        choices: [
          { value: "tri_br", icon: "◢", label: "直角三角形" },
          { value: "circle", icon: "●", label: "圆形" },
          { value: "rect",   icon: "▬", label: "长方形" },
          { value: "star",   icon: "★", label: "五角星" }
        ],
        answer: "tri_br",
        hint: "两个完全一样的直角三角形拼在一起就是正方形！"
      },
      {
        id: "dp7", term: "g1s2", kind: "geo", geoType: "rect_from_squares",
        prompt: "【下册拼图】拖入一块积木，和左边正方形拼成长方形！",
        speak: "左边有一个正方形，再拖进一块什么图形，可以拼成大长方形？",
        choices: [
          { value: "square_r", icon: "■", label: "正方形" },
          { value: "circle",   icon: "●", label: "圆形" },
          { value: "tri_up",   icon: "▲", label: "三角形" },
          { value: "diamond",  icon: "◆", label: "菱形" }
        ],
        answer: "square_r",
        hint: "两个一样大的正方形并排拼在一起就是一个长方形！"
      },
      {
        id: "dp8", term: "g1s2", kind: "geo", geoType: "house_roof",
        prompt: "【下册拼图】给雪地小屋拖上屋顶积木！",
        speak: "给雪地小屋拼上屋顶，需要拖入哪一块图形？",
        choices: [
          { value: "tri_roof", icon: "▲", label: "三角形屋顶" },
          { value: "circle",   icon: "●", label: "圆形" },
          { value: "square",   icon: "■", label: "正方形" },
          { value: "oval",     icon: "⬭", label: "椭圆形" }
        ],
        answer: "tri_roof",
        hint: "尖尖三个角的屋顶是三角形！"
      },
      {
        id: "dp9", term: "g1s2", kind: "geo", geoType: "circle_from_halves",
        prompt: "【下册拼图】拖入另一半，拼成圆圆大雪球！",
        speak: "把缺失的另一半拖进去，拼成一个圆圆的雪球！",
        choices: [
          { value: "semi_r", icon: "◗", label: "右半圆" },
          { value: "square", icon: "■", label: "正方形" },
          { value: "tri_up", icon: "▲", label: "三角形" },
          { value: "rect",   icon: "▬", label: "长方形" }
        ],
        answer: "semi_r",
        hint: "左半圆加上右半圆就是一个完整的圆！"
      }
    ],

    /* ---------- 3. 冰雪连连看（统编版语文·拼音/识字/反义词/偏旁量词） ---------- */
    ice_match: [
      {
        id: "im1", term: "g1s1",
        prompt: "冰雪连连看：把汉字和正确拼音两两配对消除！",
        speak: "把左边的汉字和右边对应的拼音配对消除吧！",
        hint: "注意：y和ü相拼去两点读yún，水是翘舌音shuǐ！",
        pairs: [
          { left: "雪", right: "xuě" },
          { left: "鸟", right: "niǎo" },
          { left: "云", right: "yún" },
          { left: "水", right: "shuǐ" }
        ]
      },
      {
        id: "im2", term: "g1s1",
        prompt: "反义词冰块消消乐：点选意思相反的一对！",
        speak: "反义词消消乐，找出意思相反的两个字配对！",
        hint: "大对小、东对西、上对下、多对少！",
        pairs: [
          { left: "大", right: "小" },
          { left: "东", right: "西" },
          { left: "上", right: "下" },
          { left: "多", right: "少" }
        ]
      },
      {
        id: "im3", term: "g1s1",
        prompt: "趣味字谜配对：把字谜和谜底汉字连起来！",
        speak: "猜字谜连连看，把字谜和对应的汉字配对吧！",
        hint: "双木成林，日月明，人靠木头是休，小土变成尘！",
        pairs: [
          { left: "木+木", right: "林" },
          { left: "日+月", right: "明" },
          { left: "人+木", right: "休" },
          { left: "小+土", right: "尘" }
        ]
      },
      {
        id: "im4", term: "g1s1",
        prompt: "自然汉字拼音配对：帮拼音宝宝找到汉字朋友！",
        speak: "给山、火、虫、风找到正确的拼音配对吧！",
        hint: "山shān和虫chóng都是翘舌音哦！",
        pairs: [
          { left: "山", right: "shān" },
          { left: "火", right: "huǒ" },
          { left: "虫", right: "chóng" },
          { left: "风", right: "fēng" }
        ]
      },
      {
        id: "im5", term: "g1s2",
        prompt: "【下册预习·青字家族】根据偏旁配对意思！",
        speak: "下册预习，青字家族！把晴、清、睛、请和它们的意思配对！",
        hint: "日字旁是晴天，三点水是清澈，目字旁是眼睛，言字旁是有礼貌的请！",
        pairs: [
          { left: "晴", right: "☀️晴天" },
          { left: "清", right: "💧清澈" },
          { left: "睛", right: "👀眼睛" },
          { left: "请", right: "🙏请坐" }
        ]
      },
      {
        id: "im6", term: "g1s2",
        prompt: "【下册预习·春夏秋冬】把季节和自然现象配对！",
        speak: "春夏秋冬连连看！春风吹、夏雨落、秋霜降、冬雪飘！",
        hint: "春风吹、夏雨落、秋霜降、冬雪飘！",
        pairs: [
          { left: "春风", right: "吹 🌿" },
          { left: "夏雨", right: "落 🌧️" },
          { left: "秋霜", right: "降 🍁" },
          { left: "冬雪", right: "飘 ❄️" }
        ]
      },
      {
        id: "im7", term: "g1s2",
        prompt: "【下册预习·量词】把量词和对应的事物连起来！",
        speak: "给量词找到好朋友：一朵花、一头牛、一只鸟、一本书！",
        hint: "一朵花、一头牛、一只鸟、一本书！",
        pairs: [
          { left: "一朵", right: "🌸 花" },
          { left: "一头", right: "🐄 牛" },
          { left: "一只", right: "🐦 鸟" },
          { left: "一本", right: "📖 书" }
        ]
      }
    ],

    /* ---------- 4. 古诗糖葫芦接龙（统编版语文·上下册古诗） ---------- */
    poem_chain: [
      {
        id: "pc1", term: "g1s1", title: "《咏鹅》", author: "唐 · 骆宾王",
        prompt: "按顺序点击汉字雪球，串出整句古诗糖葫芦！",
        leadLine: "白毛浮绿水，",
        targetChars: ["红", "掌", "拨", "清", "波"],
        targetPinyin: ["hóng", "zhǎng", "bō", "qīng", "bō"],
        distractors: [{ ch: "花", py: "huā" }],
        speak: "唐代骆宾王，咏鹅。白毛浮绿水，下一句怎么串起来？",
        fullSpeak: "白毛浮绿水，红掌拨清波。",
        hint: "读一读：红掌拨清波！"
      },
      {
        id: "pc2", term: "g1s1", title: "《画》", author: "唐 · 王维",
        prompt: "按顺序点选汉字，串出《画》的第二句！",
        leadLine: "远看山有色，",
        targetChars: ["近", "听", "水", "无", "声"],
        targetPinyin: ["jìn", "tīng", "shuǐ", "wú", "shēng"],
        distractors: [{ ch: "鸟", py: "niǎo" }],
        speak: "唐代王维，画。远看山有色，下一句是什么？",
        fullSpeak: "远看山有色，近听水无声。",
        hint: "远处看山有颜色，近处听水没有声音：近听水无声！"
      },
      {
        id: "pc3", term: "g1s1", title: "《悯农（其二）》", author: "唐 · 李绅",
        prompt: "把诗句汉字按顺序串成冰糖葫芦！",
        leadLine: "锄禾日当午，",
        targetChars: ["汗", "滴", "禾", "下", "土"],
        targetPinyin: ["hàn", "dī", "hé", "xià", "tǔ"],
        distractors: [{ ch: "田", py: "tián" }],
        speak: "悯农。锄禾日当午，下一句怎么接？",
        fullSpeak: "锄禾日当午，汗滴禾下土。",
        hint: "汗珠滴在禾苗下的泥土里：汗滴禾下土！"
      },
      {
        id: "pc4", term: "g1s1", title: "《古朗月行》", author: "唐 · 李白",
        prompt: "把月亮的诗句按顺序串起来！",
        leadLine: "小时不识月，",
        targetChars: ["呼", "作", "白", "玉", "盘"],
        targetPinyin: ["hū", "zuò", "bái", "yù", "pán"],
        distractors: [{ ch: "灯", py: "dēng" }],
        speak: "古朗月行。小时不识月，下一句怎么接？",
        fullSpeak: "小时不识月，呼作白玉盘。",
        hint: "把圆月亮叫作白玉盘：呼作白玉盘！"
      },
      {
        id: "pc5", term: "g1s1", title: "《风》", author: "唐 · 李峤",
        prompt: "按顺序点选汉字，吹开二月花！",
        leadLine: "解落三秋叶，",
        targetChars: ["能", "开", "二", "月", "花"],
        targetPinyin: ["néng", "kāi", "èr", "yuè", "huā"],
        distractors: [{ ch: "草", py: "cǎo" }],
        speak: "唐代李峤，风。解落三秋叶，下一句怎么接？",
        fullSpeak: "解落三秋叶，能开二月花。",
        hint: "风能吹开二月的花：能开二月花！"
      },
      {
        id: "pc6", term: "g1s2", title: "《春晓》【下册预习】", author: "唐 · 孟浩然",
        prompt: "【下册预习】串出春天的古诗糖葫芦！",
        leadLine: "春眠不觉晓，",
        targetChars: ["处", "处", "闻", "啼", "鸟"],
        targetPinyin: ["chù", "chù", "wén", "tí", "niǎo"],
        distractors: [{ ch: "虫", py: "chóng" }],
        speak: "下册预习，春晓。春眠不觉晓，下一句怎么接？",
        fullSpeak: "春眠不觉晓，处处闻啼鸟。",
        hint: "春天到处听到小鸟鸣叫：处处闻啼鸟！"
      },
      {
        id: "pc7", term: "g1s2", title: "《静夜思》【下册预习】", author: "唐 · 李白",
        prompt: "【下册预习】按顺序串出《静夜思》名句！",
        leadLine: "举头望明月，",
        targetChars: ["低", "头", "思", "故", "乡"],
        targetPinyin: ["dī", "tóu", "sī", "gù", "xiāng"],
        distractors: [{ ch: "霜", py: "shuāng" }],
        speak: "静夜思。举头望明月，下一句怎么接？",
        fullSpeak: "举头望明月，低头思故乡。",
        hint: "低着头思念故乡：低头思故乡！"
      },
      {
        id: "pc8", term: "g1s2", title: "《寻隐者不遇》【下册预习】", author: "唐 · 贾岛",
        prompt: "【下册预习】按顺序串出这句诗！",
        leadLine: "松下问童子，",
        targetChars: ["言", "师", "采", "药", "去"],
        targetPinyin: ["yán", "shī", "cǎi", "yào", "qù"],
        distractors: [{ ch: "茶", py: "chá" }],
        speak: "寻隐者不遇。松下问童子，下一句怎么接？",
        fullSpeak: "松下问童子，言师采药去。",
        hint: "师父上山采药去了：言师采药去！"
      }
    ],

    /* ---------- 5. 每日趣味英语（听纯正英文发音选图 + 自然拼读启蒙） ---------- */
    en_audio: [
      { id: "en1",  term: "g1s1", topic: "winter", word: "Snowman", phonics: "Snow · man", zh: "小雪人", prompt: "听一听英文单词，选出对应的图片！", speakEn: "Snowman", choices: [{ val: "⛄", label: "小雪人" }, { val: "☀️", label: "太阳" }, { val: "🍎", label: "苹果" }, { val: "🐱", label: "小猫" }], answer: "⛄", hint: "Snow 是雪，man 是人，合起来就是小雪人！" },
      { id: "en2",  term: "g1s1", topic: "winter", word: "Snow",    phonics: "S · now",    zh: "雪花",   prompt: "听一听英文发音，找到对应的冬天物品！", speakEn: "Snow",    choices: [{ val: "❄️", label: "雪花" }, { val: "🌧️", label: "下雨" }, { val: "🔥", label: "火焰" }, { val: "🌸", label: "花朵" }], answer: "❄️", hint: "Snow 读作斯诺，意思是白白的雪花！" },
      { id: "en3",  term: "g1s1", topic: "color",  word: "Red",     phonics: "R · e · d",  zh: "红色",   prompt: "听英文选颜色：哪个是 Red？", speakEn: "Red", choices: [{ val: "🔴", label: "红色" }, { val: "🔵", label: "蓝色" }, { val: "🟢", label: "绿色" }, { val: "🟡", label: "黄色" }], answer: "🔴", hint: "Red 是像小红帽一样的红色！" },
      { id: "en4",  term: "g1s1", topic: "color",  word: "Blue",    phonics: "Bl · ue",    zh: "蓝色",   prompt: "听英文选颜色：哪个是 Blue？", speakEn: "Blue", choices: [{ val: "🔵", label: "蓝色" }, { val: "🔴", label: "红色" }, { val: "🟡", label: "黄色" }, { val: "🟣", label: "紫色" }], answer: "🔵", hint: "Blue 是天空和大海的蓝色！" },
      { id: "en5",  term: "g1s1", topic: "number", word: "Five",    phonics: "F · i · ve", zh: "数字5",  prompt: "听英文数字：Five 是几？", speakEn: "Five", choices: [{ val: "5️⃣", label: "数字 5" }, { val: "3️⃣", label: "数字 3" }, { val: "7️⃣", label: "数字 7" }, { val: "9️⃣", label: "数字 9" }], answer: "5️⃣", hint: "One, two, three, four, five！Five 是 5！" },
      { id: "en6",  term: "g1s1", topic: "number", word: "Ten",     phonics: "T · e · n",  zh: "数字10", prompt: "听英文数字：Ten 是几？", speakEn: "Ten", choices: [{ val: "🔟", label: "数字 10" }, { val: "2️⃣", label: "数字 2" }, { val: "6️⃣", label: "数字 6" }, { val: "8️⃣", label: "数字 8" }], answer: "🔟", hint: "两只手一共 10 根手指，就是 Ten！" },
      { id: "en7",  term: "g1s1", topic: "animal", word: "Cat",     phonics: "C · a · t",  zh: "小猫",   prompt: "听英文找动物朋友：Cat 是谁？", speakEn: "Cat", choices: [{ val: "🐱", label: "小猫" }, { val: "🐶", label: "小狗" }, { val: "🐦", label: "小鸟" }, { val: "🐟", label: "小鱼" }], answer: "🐱", hint: "喵喵叫的小猫咪是 Cat！" },
      { id: "en8",  term: "g1s1", topic: "animal", word: "Bird",    phonics: "B · ir · d", zh: "小鸟",   prompt: "听英文找动物朋友：Bird 是谁？", speakEn: "Bird", choices: [{ val: "🐦", label: "小鸟" }, { val: "🐶", label: "小狗" }, { val: "🐰", label: "兔子" }, { val: "🐼", label: "熊猫" }], answer: "🐦", hint: "天上飞来飞去唱歌的小鸟是 Bird！" },
      { id: "en9",  term: "g1s1", topic: "fruit",  word: "Apple",   phonics: "A · pple",   zh: "苹果",   prompt: "听英文找水果：Apple 是哪个？", speakEn: "Apple", choices: [{ val: "🍎", label: "苹果" }, { val: "🍐", label: "鸭梨" }, { val: "🍌", label: "香蕉" }, { val: "🍊", label: "橘子" }], answer: "🍎", hint: "A is for Apple，红红的大苹果！" },
      { id: "en10", term: "g1s1", topic: "fruit",  word: "Banana",  phonics: "Ba · na · na", zh: "香蕉", prompt: "听英文找水果：Banana 是哪个？", speakEn: "Banana", choices: [{ val: "🍌", label: "香蕉" }, { val: "🍎", label: "苹果" }, { val: "🍓", label: "草莓" }, { val: "🍇", label: "葡萄" }], answer: "🍌", hint: "黄黄弯弯像小船的水果是 Banana！" },
      { id: "en11", term: "g1s1", topic: "body",   word: "Nose",    phonics: "N · o · se", zh: "鼻子",   prompt: "摸一摸脸蛋：Nose 是哪里？", speakEn: "Nose", choices: [{ val: "👃", label: "鼻子" }, { val: "👀", label: "眼睛" }, { val: "👂", label: "耳朵" }, { val: "👄", label: "嘴巴" }], answer: "👃", hint: "小雪人长长的胡萝卜就是 Nose（鼻子）！" },
      { id: "en12", term: "g1s1", topic: "greet",  word: "Thank you", phonics: "Thank · you", zh: "谢谢你", prompt: "礼貌小达人：听到 Thank you 是什么意思？", speakEn: "Thank you", choices: [{ val: "🙏", label: "谢谢你" }, { val: "👋", label: "再见" }, { val: "😴", label: "晚安" }, { val: "🍽️", label: "吃饭" }], answer: "🙏", hint: "别人帮了你，要笑着说 Thank you（谢谢你）！" },
      { id: "en13", term: "g1s2", topic: "nature", word: "Star",    phonics: "St · ar",    zh: "星星",   prompt: "【下册启蒙】听英文找天空宝贝：Star 是什么？", speakEn: "Star", choices: [{ val: "⭐", label: "星星" }, { val: "☀️", label: "太阳" }, { val: "🌙", label: "月亮" }, { val: "☁️", label: "白云" }], answer: "⭐", hint: "Twinkle twinkle little Star，一闪一闪小星星！" },
      { id: "en14", term: "g1s2", topic: "school", word: "Book",    phonics: "B · oo · k", zh: "书本",   prompt: "【下册启蒙】开学文具听辨：Book 是什么？", speakEn: "Book", choices: [{ val: "📖", label: "书本" }, { val: "✏️", label: "铅笔" }, { val: "🎒", label: "书包" }, { val: "📏", label: "尺子" }], answer: "📖", hint: "每天打开阅读的绘本和课本就是 Book！" },
      { id: "en15", term: "g1s2", topic: "season", word: "Spring",  phonics: "Spr · ing",  zh: "春天",   prompt: "【下册启蒙】听英文找季节：Spring 是哪个季节？", speakEn: "Spring", choices: [{ val: "🌸", label: "春天" }, { val: "❄️", label: "冬天" }, { val: "☀️", label: "夏天" }, { val: "🍁", label: "秋天" }], answer: "🌸", hint: "百花开放、春风吹的季节是 Spring（春天）！" },
      { id: "en16", term: "g1s2", topic: "season", word: "Winter",  phonics: "Win · ter",  zh: "冬天",   prompt: "【下册启蒙】听英文找季节：Winter 是哪个季节？", speakEn: "Winter", choices: [{ val: "⛄", label: "冬天" }, { val: "🌸", label: "春天" }, { val: "🍉", label: "夏天" }, { val: "🍁", label: "秋天" }], answer: "⛄", hint: "堆雪人、放寒假的季节就是 Winter（冬天）！" }
    ],

    /* ---------- 6. 每日田字格手指描红练字（一年级上册复习 + 下册必写生字） ---------- */
    handwriting: [
      // 上册必写基础字
      { id: "hw1",  term: "g1s1", ch: "一", py: "yī",   strokes: 1, structure: "独体字", order: "横", hint: "写在横中线上，从左往右平稳起笔、顿笔收尾！" },
      { id: "hw2",  term: "g1s1", ch: "三", py: "sān",  strokes: 3, structure: "独体字", order: "横、横、横", hint: "第二横最短，第三横最长，三横间距要均匀哦！" },
      { id: "hw3",  term: "g1s1", ch: "十", py: "shí",  strokes: 2, structure: "独体字", order: "横、竖", hint: "先横后竖！竖画写在竖中线上要站直！" },
      { id: "hw4",  term: "g1s1", ch: "木", py: "mù",   strokes: 4, structure: "独体字", order: "横、竖、撇、捺", hint: "竖画笔直，撇和捺像树根一样舒展开！" },
      { id: "hw5",  term: "g1s1", ch: "日", py: "rì",   strokes: 4, structure: "独体字", order: "竖、横折、横、横", hint: "先外后内再封口，整体写得窄长端正！" },
      { id: "hw6",  term: "g1s1", ch: "月", py: "yuè",  strokes: 4, structure: "独体字", order: "撇、横折钩、横、横", hint: "左边是竖撇，里面两小横靠左不靠右！" },
      { id: "hw7",  term: "g1s1", ch: "山", py: "shān", strokes: 3, structure: "独体字", order: "竖、竖折、竖", hint: "先写中间最高的一竖，再写竖折和右边一竖！" },
      { id: "hw8",  term: "g1s1", ch: "水", py: "shuǐ", strokes: 4, structure: "独体字", order: "竖钩、横撇、撇、捺", hint: "先中间竖钩，再写左右两边像水花一样展开！" },
      { id: "hw9",  term: "g1s1", ch: "火", py: "huǒ",  strokes: 4, structure: "独体字", order: "点、撇、撇、捺", hint: "先写左右两点一撇，再写中间的“人”字！" },
      { id: "hw10", term: "g1s1", ch: "大", py: "dà",   strokes: 3, structure: "独体字", order: "横、撇、捺", hint: "横画居中偏上，撇捺张开站稳脚跟！" },
      { id: "hw11", term: "g1s1", ch: "人", py: "rén",  strokes: 2, structure: "独体字", order: "撇、捺", hint: "先撇后捺，撇高捺低，像两条腿稳稳站立！" },
      { id: "hw12", term: "g1s1", ch: "天", py: "tiān", strokes: 4, structure: "独体字", order: "横、横、撇、捺", hint: "第一横短，第二横长，撇捺舒展撑起蓝天！" },
      // 下册核心预习生字
      { id: "hw13", term: "g1s2", ch: "春", py: "chūn", strokes: 9, structure: "上下结构", order: "三横、撇、捺、下面写日", hint: "上面三横紧凑，撇捺像雨伞盖住下面的“日”！" },
      { id: "hw14", term: "g1s2", ch: "风", py: "fēng", strokes: 4, structure: "半包围", order: "撇、横斜钩、撇、点", hint: "先写外框风字框，再写里面的撇和长点！" },
      { id: "hw15", term: "g1s2", ch: "冬", py: "dōng", strokes: 5, structure: "上下结构", order: "撇、横撇、捺、点、点", hint: "上面折文撇捺舒展，下面两点上下对齐在竖中线！" },
      { id: "hw16", term: "g1s2", ch: "雪", py: "xuě",  strokes: 11, structure: "上下结构", order: "雨字头 + 下面倒山(彐)", hint: "上宽下窄，雨字头横钩舒展，下面横画间距均匀！" },
      { id: "hw17", term: "g1s2", ch: "花", py: "huā",  strokes: 7, structure: "上下结构", order: "草字头 + 下面写化", hint: "先写草字头，再写左单人旁、右撇竖弯钩！" },
      { id: "hw18", term: "g1s2", ch: "飞", py: "fēi",  strokes: 3, structure: "独体字", order: "横斜钩、撇、点", hint: "横斜钩像小鸟翅膀弯弯向上，再写撇和点！" },
      { id: "hw19", term: "g1s2", ch: "青", py: "qīng", strokes: 8, structure: "上下结构", order: "三横一竖 + 下面写月", hint: "上面第三横最长，下面月字撇改成竖！" },
      { id: "hw20", term: "g1s2", ch: "晴", py: "qíng", strokes: 12, structure: "左右结构", order: "日字旁 + 右边写青", hint: "左窄右宽，日字旁写瘦一点给右边的青留空间！" },
      { id: "hw21", term: "g1s2", ch: "早", py: "zǎo",  strokes: 6, structure: "上下结构", order: "上面写日 + 下面写十", hint: "日字写扁一点居中，下面十字长横托住！" },
      { id: "hw22", term: "g1s2", ch: "明", py: "míng", strokes: 8, structure: "左右结构", order: "日字旁 + 右边写月", hint: "左窄右宽，日字偏上，月字修长站稳！" }
    ]
  };

  /* ==================== 5. VisualLearning 可视化图解小课堂 ==================== */
  /* 融合 andrewalumkal/VisualLearning.Skill 的核心理念：
     - 分章节引导式动画 (Guided Walkthrough)：带进度条、倍速、章节切换、语音旁白、每步暂停
     - 交互式探索器 (Interactive Explorer)：可调参数看实时变化 + 点击元素查看通俗小提示 + 简化说明与来源标注 */
  const VISUAL_LESSONS = [
    {
      id: "vl_make_ten",
      title: "凑十法动画图解",
      tag: "冀教版数学 · 一下预习",
      icon: "🔢",
      reward: 8,
      exp: 15,
      summary: "把“9加几 / 8加几”放进十格阵，看雪球一步步凑成整十！",
      simplification: "动画用蓝/橙圆点代表算式中的数量，帮助理解进位原理；熟练后可以直接口算。",
      source: "参考：冀教版小学数学一年级下册《20以内的进位加法》“凑十法”教学框架",
      explorerType: "make_ten",
      defaultParams: { a: 9, b: 3 },
      presets: [
        { label: "9 + 3", a: 9, b: 3 },
        { label: "9 + 5", a: 9, b: 5 },
        { label: "8 + 5", a: 8, b: 5 },
        { label: "7 + 6", a: 7, b: 6 }
      ],
      chapters: [
        {
          id: "intro",
          label: "1. 看空格",
          caption: "左边有 {a} 颗蓝雪球住进“十格阵”，仔细看：十格阵还差 {need} 格就住满 10 啦！",
          speak: "第一步，看空格！左边有{a}颗蓝雪球，十格阵还差{need}格就满10啦。"
        },
        {
          id: "split",
          label: "2. 拆小数",
          caption: "我们把右边的 {b} 颗橙雪球拆成两队：{need} 颗准备去帮忙凑十，还剩下 {rem} 颗。",
          speak: "第二步，拆小数！把右边的{b}分成{need}和{rem}。"
        },
        {
          id: "move",
          label: "3. 凑成十",
          caption: "嗖！{need} 颗橙雪球飞进十格阵，和 {a} 颗蓝雪球抱在一起，咔哒变成整整 1 个「10」！",
          speak: "第三步，凑成十！{a}加上{need}正好凑成10！"
        },
        {
          id: "total",
          label: "4. 算总数",
          caption: "满格的 10 加上剩下的 {rem}，马上就能看出答案：{a} + {b} = {sum}！",
          speak: "第四步，算总数！10加{rem}等于{sum}，所以{a}加{b}等于{sum}！"
        }
      ]
    },
    {
      id: "vl_shapes",
      title: "平面图形魔法拼合",
      tag: "冀教版数学 · 认识图形",
      icon: "📐",
      reward: 8,
      exp: 15,
      summary: "观察三角形、正方形怎么移动旋转，拼出长方形和小房子！",
      simplification: "为方便一年级观察，所有拼块默认大小一致且无旋转误差。",
      source: "参考：冀教版小学数学一年级下册《认识图形（二）》平面图形拼组",
      explorerType: "shapes",
      defaultParams: { mode: "square" },
      presets: [
        { label: "拼正方形", mode: "square" },
        { label: "拼长方形", mode: "rect" },
        { label: "拼小房子", mode: "house" }
      ],
      chapters: [
        {
          id: "parts",
          label: "1. 认拼块",
          caption: "先认识桌上的两个小图形：点一点图里的图形，看看它有几条边、几个角！",
          speak: "第一步，认识图形！点一点画面里的图形，看看它有几条边和几个角。"
        },
        {
          id: "slide",
          label: "2. 靠拢对齐",
          caption: "让两块图形沿着一样长的边慢慢靠近、对齐，不要留缝隙哦！",
          speak: "第二步，靠拢对齐！把一样长的边慢慢贴在一起。"
        },
        {
          id: "merge",
          label: "3. 魔法合体",
          caption: "咔哒！两块小图形合体成了一个全新的大图形！试试切换上方按钮拼别的形状吧！",
          speak: "第三步，魔法合体！两个小图形成功拼出了一个新图形！"
        }
      ]
    },
    {
      id: "vl_snowflake",
      title: "小雪花是怎么诞生的",
      tag: "儿童冬日科普 · 春夏秋冬",
      icon: "❄️",
      reward: 8,
      exp: 15,
      summary: "拖动温度滑块，亲眼看着水滴升高变云朵、在零下结成六角形雪花！",
      simplification: "真实云层中冰晶形成还与空气湿度、尘埃凝结核有关，本图解重点演示温度对水形态的影响。",
      source: "参考：统编版一年级语文《春夏秋冬》及基础气象学水循环与冰晶六角对称原理",
      explorerType: "snowflake",
      defaultParams: { temp: -6 },
      chapters: [
        {
          id: "evap",
          label: "1. 水汽上升",
          caption: "太阳暖暖照在河面上，小水滴变成看不见的水蒸气，轻轻飘上高空。",
          speak: "第一步，水汽上升！太阳照在河面上，小水滴变成水蒸气飘上天空。"
        },
        {
          id: "cloud",
          label: "2. 抱团成云",
          caption: "高空很凉爽，水蒸气遇冷聚在一起，变成软绵绵的小水珠云朵。",
          speak: "第二步，抱团成云！高空温度低，水蒸气聚在一起变成白云。"
        },
        {
          id: "crystal",
          label: "3. 结成六角雪",
          caption: "温度降到 0°C 以下时，小水珠结成冰晶。因为水分子排列规律，每片真雪花都有 6 个角！",
          speak: "第三步，温度降到零度以下，冰晶长出了漂亮的6个角，变成了小雪花！"
        },
        {
          id: "fall",
          label: "4. 飘落大地",
          caption: "雪花越来越重，飘落大地变成“冬雪飘”！快拖动下方温度滑块，试试 20°C 和 -8°C 的区别吧！",
          speak: "第四步，飘落大地！你可以拖动下面的温度滑块，看看不同温度下会下雨还是下雪！"
        }
      ]
    }
  ];

  return {
    DAILY_GOAL_SECONDS,
    EYE_REST_INTERVAL_SECONDS,
    SNOWMAN_PARTS,
    ROCKET_PARTS,
    PLANETS,
    ACHIEVEMENTS,
    SHOP_ITEMS,
    PET_STAGES,
    PET_FORMS,
    ADVENTURE_LEVELS,
    QUESTION_BANK,
    VISUAL_LESSONS
  };
})();
