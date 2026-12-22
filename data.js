/**
 * 星灵大冒险 · 一年级寒假 45 分钟闯关 数据层 (data.js)
 * 借鉴 GitHub 高星小学学习项目（congcong-school / math-viz-kit / QiMath / math-adventure）设计：
 * - 12 只 Q 萌精灵/恐龙图鉴（水/火/草/光/恐龙五系，每只 3 阶进化 + 专属 Canvas 技能特效）
 * - 4 节 60fps Canvas 物理交互数学微课配置
 * - 21 天寒假每日 45 分钟（3×15分钟护眼分段，每天 5 项任务）S 形冒险关卡 + 守关怪兽
 * - 冀教版数学 & 统编版语文 4 大核心题库（一年级上册系统复习 + 下册核心预习）
 * - 8 枚荣誉勋章
 */
window.STARPET_DATA = (function () {
  "use strict";

  const DAILY_GOAL_SECONDS = 45 * 60;
  const EYE_REST_INTERVAL_SECONDS = 15 * 60;

  /* ==================== 12 只 Q 萌精灵 / 恐龙图鉴（每只 3 阶进化） ==================== */
  const PET_CATALOG = [
    {
      id: "fire_dino",
      name: "小火龙仔",
      element: "fire",
      elementName: "火焰恐龙",
      rarity: "初始伙伴",
      rarityColor: "#ff6b35",
      bodyColor: "#ff7849",
      bellyColor: "#ffe5b4",
      accentColor: "#ffbe0b",
      species: "dino",
      skillName: "炽热火球术",
      skillType: "fireball",
      evolutions: ["小火龙仔", "烈焰翼龙", "太阳暴龙王"],
      lines: [
        "吼呜～算对一道题，我就喷出一个大火球！",
        "我最喜欢十以内加减法啦，越算越有劲！",
        "快带我去打败捣蛋怪兽吧，小驯兽师！"
      ]
    },
    {
      id: "bubble_otter",
      name: "泡泡水獭",
      element: "water",
      elementName: "冰水萌宠",
      rarity: "普通",
      rarityColor: "#228be6",
      bodyColor: "#4dabf7",
      bellyColor: "#e7f5ff",
      accentColor: "#74c0fc",
      species: "otter",
      skillName: "彩虹水泡弹",
      skillType: "bubble",
      evolutions: ["泡泡水獭", "浪花海獭", "沧海潮汐王"],
      lines: [
        "咕噜咕噜～连击越高，我的水泡越大哦！",
        "拼音配对像在水面踩石头一样好玩！"
      ]
    },
    {
      id: "leaf_fox",
      name: "芽芽叶狐",
      element: "grass",
      elementName: "森林精灵",
      rarity: "普通",
      rarityColor: "#2b9348",
      bodyColor: "#52b788",
      bellyColor: "#e9f5db",
      accentColor: "#95d5b2",
      species: "fox",
      skillName: "飞叶旋风斩",
      skillType: "leaf",
      evolutions: ["芽芽叶狐", "翠林灵狐", "森之九尾仙"],
      lines: [
        "沙沙沙～听你背古诗，我头上的小叶子都开花啦！",
        "遇到难题别着急，看看提示我们一起赢！"
      ]
    },
    {
      id: "spark_cat",
      name: "闪电橘猫",
      element: "light",
      elementName: "星光雷电",
      rarity: "稀有",
      rarityColor: "#f59f00",
      bodyColor: "#ffd43b",
      bellyColor: "#fff9db",
      accentColor: "#ff922b",
      species: "cat",
      skillName: "星光闪电球",
      skillType: "lightning",
      evolutions: ["闪电橘猫", "雷霆星喵", "极光雷神喵"],
      lines: [
        "喵呜！闪电出击，算术速度全宇宙第一！",
        "答对连击 3 题，看我召唤金色大闪电！"
      ]
    },
    {
      id: "berry_bronto",
      name: "蓝莓腕龙",
      element: "dino",
      elementName: "恐龙家族",
      rarity: "普通",
      rarityColor: "#5c7cfa",
      bodyColor: "#748ffc",
      bellyColor: "#edf2ff",
      accentColor: "#a5b4fc",
      species: "bronto",
      skillName: "星云地震波",
      skillType: "star",
      evolutions: ["蓝莓腕龙", "云端长颈龙", "星河巨龙"],
      lines: [
        "脖子长长看得远，图形规律一眼就能找到！",
        "踩一踩，震跑所有错题小怪兽！"
      ]
    },
    {
      id: "frost_penguin",
      name: "冰晶企鹅",
      element: "water",
      elementName: "极地冰系",
      rarity: "普通",
      rarityColor: "#15aabf",
      bodyColor: "#3bc9db",
      bellyColor: "#ffffff",
      accentColor: "#ff922b",
      species: "penguin",
      skillName: "极光冰晶箭",
      skillType: "ice",
      evolutions: ["冰晶企鹅", "冰冠企鹅侠", "极地冰皇"],
      lines: [
        "摇摇摆摆来助阵！凑十法其实超级简单！",
        "嗖嗖嗖，发射三连冰晶星！"
      ]
    },
    {
      id: "petal_bunny",
      name: "樱花兔灵",
      element: "grass",
      elementName: "花语精灵",
      rarity: "稀有",
      rarityColor: "#e64980",
      bodyColor: "#ff87ab",
      bellyColor: "#fff0f6",
      accentColor: "#fcc2d7",
      species: "bunny",
      skillName: "樱花星雨",
      skillType: "petal",
      evolutions: ["樱花兔灵", "月光花仙兔", "春神玉兔"],
      lines: [
        "蹦蹦跳跳～像数轴上的小青蛙一样灵活！",
        "《春晓》和《咏鹅》是我最喜欢的诗！"
      ]
    },
    {
      id: "rex_chibi",
      name: "呆萌霸王龙",
      element: "dino",
      elementName: "恐龙家族",
      rarity: "稀有",
      rarityColor: "#d9480f",
      bodyColor: "#f76707",
      bellyColor: "#fff4e6",
      accentColor: "#ffd43b",
      species: "dino",
      skillName: "陨石爆裂拳",
      skillType: "fireball",
      evolutions: ["呆萌霸王龙", "钢铁暴龙", "远古恐龙王"],
      lines: [
        "别看我小手短，打怪兽我可是一拳一个！",
        "坚持打卡 3 天，我就能变得超级强壮！"
      ]
    },
    {
      id: "star_unicorn",
      name: "星光独角兽",
      element: "light",
      elementName: "星辰圣兽",
      rarity: "史诗",
      rarityColor: "#7950f2",
      bodyColor: "#b197fc",
      bellyColor: "#f3f0ff",
      accentColor: "#ffd43b",
      species: "unicorn",
      skillName: "银河流星雨",
      skillType: "star",
      evolutions: ["星光独角兽", "彩虹飞马", "银河圣独角兽"],
      lines: [
        "闪耀吧！每一颗答对的星星都会点亮独角！",
        "一年级下册的新知识，我陪你提前解锁！"
      ]
    },
    {
      id: "gem_turtle",
      name: "宝石甲壳龟",
      element: "water",
      elementName: "守护神兽",
      rarity: "稀有",
      rarityColor: "#0ca678",
      bodyColor: "#20c997",
      bellyColor: "#e6fcf5",
      accentColor: "#38d9a9",
      species: "turtle",
      skillName: "翡翠波动炮",
      skillType: "bubble",
      evolutions: ["宝石甲壳龟", "水晶堡垒龟", "玄武圣灵龟"],
      lines: [
        "稳扎稳打不马虎，正确率 100% 最厉害！",
        "慢慢想，我用宝石壳保护你！"
      ]
    },
    {
      id: "aurora_owl",
      name: "博士猫头鹰",
      element: "light",
      elementName: "智慧学霸",
      rarity: "史诗",
      rarityColor: "#ae3ec9",
      bodyColor: "#cc5de8",
      bellyColor: "#f8f0fc",
      accentColor: "#ffd43b",
      species: "owl",
      skillName: "智慧极光束",
      skillType: "lightning",
      evolutions: ["博士猫头鹰", "星图大贤者", "宇宙智慧神鸮"],
      lines: [
        "咕咕！看动画微课先动手再看算式，一秒就懂！",
        "你已经是小小数学语文双料学霸啦！"
      ]
    },
    {
      id: "rainbow_dragon",
      name: "彩虹圣龙",
      element: "light",
      elementName: "终极传说",
      rarity: "传说",
      rarityColor: "#e03131",
      bodyColor: "#ff6b6b",
      bellyColor: "#fff5f5",
      accentColor: "#ffd43b",
      species: "dragon",
      skillName: "七彩终极光束",
      skillType: "rainbow",
      evolutions: ["彩虹幼龙", "七彩圣翼龙", "寒假王者神龙"],
      lines: [
        "传说级伙伴降临！你把寒假玩成了传奇冒险！",
        "七彩龙息全开，没有任何怪兽能挡住我们！"
      ]
    }
  ];

  // 进化所需经验阈值（每只精灵独立成长）
  const PET_EVO_EXP = [0, 30, 80]; // Stage 0 (Lv1 幼年), Stage 1 (Lv2 成长 >=30), Stage 2 (Lv3 究极 >=80)

  /* ==================== 怪兽图鉴（按关卡与BOSS展示） ==================== */
  const MONSTERS = {
    slime_green:  { name: "顽皮算术史莱姆", body: "#69db7c", accent: "#2b8a3e", horn: "#ffd43b", style: "slime" },
    slime_blue:   { name: "迷糊图形果冻怪", body: "#4dabf7", accent: "#1864ab", horn: "#ff922b", style: "slime" },
    goblin_word:  { name: "偷字小调皮",     body: "#ffa94d", accent: "#d9480f", horn: "#ffe066", style: "goblin" },
    ghost_poem:   { name: "忘词云朵怪",     body: "#b197fc", accent: "#6741d9", horn: "#ffd43b", style: "ghost" },
    boss_golem:   { name: "岩石大魔王",     body: "#868e96", accent: "#343a40", horn: "#ff6b6b", style: "boss" },
    boss_kraken:  { name: "深海算术巨怪",   body: "#339af0", accent: "#1864ab", horn: "#ffd43b", style: "boss" },
    boss_shadow:  { name: "极光暗影龙王",   body: "#9c36b5", accent: "#5f3dc4", horn: "#ffec99", style: "boss" }
  };

  /* ==================== 4 节 60fps Canvas 物理交互数学微课 ==================== */
  const VISUAL_LABS = [
    {
      id: "lab_make_ten",
      tag: "冀教数学 · 60fps 物理动画",
      name: "凑十法 & 破十法实验室",
      shortName: "凑十/破十",
      icon: "🧱",
      desc: "看彩色积木沿抛物线飞进十格框，还能亲手用手指拖积木凑满 10，再揭晓算式！",
      pedagogy: "借鉴 math-viz-kit V1/V5 原则：动态跃迁可见 + 操作先于符号，让孩子一眼看懂进位和退位。"
    },
    {
      id: "lab_number_line",
      tag: "冀教数学 · 60fps 物理动画",
      name: "数轴青蛙跳一跳",
      shortName: "数轴跳跃",
      icon: "🐸",
      desc: "小青蛙按真实抛物线在荷叶数轴上起跳！加法向右跳、减法向左跳，点任意荷叶也能跳！",
      pedagogy: "把抽象加减法具象成空间位移：每跳 1 格对应 +1 或 -1，建立牢固数轴数感。"
    },
    {
      id: "lab_shapes",
      tag: "冀教下册 · 60fps 物理动画",
      name: "平面图形魔法剪拼",
      shortName: "图形剪拼",
      icon: "🔺",
      desc: "看图形丝滑旋转 180° 磁力贴合，再自己用手指拖动 + 旋转拼出正方形和小房子！",
      pedagogy: "通过连续旋转平移与亲手拖拽吸附，真正理解“两个相同三角形可以拼成正方形/平行四边形”。"
    },
    {
      id: "lab_pattern",
      tag: "冀教数学 · 60fps 物理动画",
      name: "规律蒸汽小火车",
      shortName: "规律火车",
      icon: "🚂",
      desc: "蒸汽小火车冒着白烟驶入站台！找出规律周期，亲手把缺掉的车厢拖上去发车！",
      pedagogy: "将周期规律（AB / AAB / 等差数列）融入动态发车情境，强化观察与预测能力。"
    }
  ];

  /* ==================== 8 枚寒假荣誉勋章 ==================== */
  const ACHIEVEMENTS = [
    { id: "ach_first",   emoji: "⚔️", name: "首战告捷",   desc: "打败第一只关卡怪兽",          check: (s) => (s.stats?.monstersDefeated || 0) >= 1 },
    { id: "ach_day1",    emoji: "📅", name: "首日满星",   desc: "完成一整天 45 分钟 5 项任务", check: (s) => (s.adventure.clearedDays || []).length >= 1 },
    { id: "ach_streak3", emoji: "🔥", name: "坚持小标兵", desc: "累计打卡达到 3 天",           check: (s) => (s.checkInDates || []).length >= 3 },
    { id: "ach_visual",  emoji: "🎬", name: "动画小博士", desc: "学完任意 1 节 Canvas 动画课", check: (s) => (s.visualCompleted || []).length >= 1 },
    { id: "ach_hatch3",  emoji: "🥚", name: "精灵孵化师", desc: "图鉴收集达到 3 只精灵",       check: (s) => (s.pets?.owned || []).length >= 3 },
    { id: "ach_evo",     emoji: "✨", name: "进化大师",   desc: "将任意一只精灵进化到 2 阶",   check: (s) => Object.values(s.pets?.expMap || {}).some((e) => e >= 30) },
    { id: "ach_boss",    emoji: "👑", name: "魔王克星",   desc: "成功击败 1 次守关大魔王",     check: (s) => (s.stats?.bossWins || 0) >= 1 },
    { id: "ach_rich",    emoji: "🍬", name: "糖果大富翁", desc: "累计赚取 60 颗星光糖果",      check: (s) => (s.totalCandies || 0) >= 60 }
  ];

  /* ==================== 21 天寒假每日 45 分钟任务分配（3 节 × 15 分钟，5 项任务） ==================== */
  const DAILY_THEMES = [
    // 第1周 · 翠绿恐龙谷（一年级上册基础复习）
    { day: 1,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "冒险启航 · 10以内加法",    lab: "lab_number_line", mathMode: "math_fight",  mathTitle: "10以内加法技能战",   matchId: "im1", matchTitle: "自然汉字拼音配对",   poemId: "pc1", poemTitle: "《咏鹅》糖葫芦",   monster: "slime_green", boss: false, bossName: "森林史莱姆",   reward: 12 },
    { day: 2,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "恐龙谷规律 · 图形排排队",  lab: "lab_pattern",     mathMode: "drag_puzzle", mathTitle: "颜色图形规律拼图",   matchId: "im2", matchTitle: "反义词消消乐",       poemId: "pc2", poemTitle: "《画》糖葫芦",     monster: "slime_blue",  boss: false, bossName: "规律果冻怪",   reward: 12 },
    { day: 3,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "河谷减法 · 巧算10以内",    lab: "lab_number_line", mathMode: "math_fight",  mathTitle: "10以内减法技能战",   matchId: "im3", matchTitle: "趣味字谜连连看",     poemId: "pc3", poemTitle: "《悯农》糖葫芦",   monster: "goblin_word", boss: false, bossName: "减法小调皮",   reward: 12 },
    { day: 4,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "蒸汽火车 · 数字递增递减",  lab: "lab_pattern",     mathMode: "drag_puzzle", mathTitle: "数字规律火车拼图",   matchId: "im4", matchTitle: "翘舌音拼音配对",     poemId: "pc4", poemTitle: "《古朗月行》接龙", monster: "ghost_poem",  boss: false, bossName: "忘词云朵怪",   reward: 12 },
    { day: 5,  zone: "翠绿恐龙谷", phase: "周测魔王", term: "g1s1", title: "第1周决战 · 岩石大魔王",   lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "上册加减混合冲刺",   matchId: "im1", matchTitle: "第1周拼音大复盘",    poemId: "pc5", poemTitle: "《风》糖葫芦",     monster: "boss_golem",  boss: true,  bossName: "岩石大魔王",   reward: 20 },

    // 第2周 · 晶蓝珊瑚岛（一年级上册综合拔高）
    { day: 6,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "海浪连算 · 连加与连减",    lab: "lab_number_line", mathMode: "math_fight",  mathTitle: "连加连减技能战",     matchId: "im2", matchTitle: "反义词进阶速配",     poemId: "pc1", poemTitle: "背诵《咏鹅》挑战", monster: "slime_blue",  boss: false, bossName: "海浪史莱姆",   reward: 13 },
    { day: 7,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "贝壳规律 · 周期大发现",    lab: "lab_pattern",     mathMode: "drag_puzzle", mathTitle: "周期规律拖拽拼图",   matchId: "im3", matchTitle: "合体字谜大挑战",     poemId: "pc2", poemTitle: "背诵《画》挑战",   monster: "slime_green", boss: false, bossName: "贝壳果冻怪",   reward: 13 },
    { day: 8,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "凑十初探 · 未知加数挑战",  lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "凑十与未知数挑战",   matchId: "im4", matchTitle: "易错声调辨析配对",   poemId: "pc3", poemTitle: "背诵《悯农》挑战", monster: "goblin_word", boss: false, bossName: "珊瑚小调皮",   reward: 13 },
    { day: 9,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "图形岛屿 · 巧拼几何块",    lab: "lab_shapes",      mathMode: "drag_puzzle", mathTitle: "规律与图形综合拼图", matchId: "im1", matchTitle: "看字选音大闯关",     poemId: "pc4", poemTitle: "复习《古朗月行》", monster: "ghost_poem",  boss: false, bossName: "积木云朵怪",   reward: 13 },
    { day: 10, zone: "晶蓝珊瑚岛", phase: "周测魔王", term: "g1s1", title: "第2周决战 · 深海算术巨怪", lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "上册数学满分冲刺",   matchId: "im3", matchTitle: "上册语文词句总复习", poemId: "pc5", poemTitle: "复习《风》接龙",   monster: "boss_kraken", boss: true,  bossName: "深海算术巨怪", reward: 22 },

    // 第3周 · 落樱古诗林（一年级下册核心预习）
    { day: 11, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "下册启航 · 9加几凑十法",   lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "20以内进位技能战",   matchId: "im6", matchTitle: "《春夏秋冬》连连看", poemId: "pc6", poemTitle: "预习《春晓》接龙", monster: "slime_green", boss: false, bossName: "春风史莱姆",   reward: 14 },
    { day: 12, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "平面图形 · 三角拼正方",    lab: "lab_shapes",      mathMode: "drag_puzzle", mathTitle: "平面图形拖拽拼组",   matchId: "im5", matchTitle: "《小青蛙》青字家族", poemId: "pc7", poemTitle: "预习《静夜思》",   monster: "slime_blue",  boss: false, bossName: "几何果冻怪",   reward: 14 },
    { day: 13, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "8加几7加几 · 凑十进阶",    lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "进位加法连击挑战",   matchId: "im7", matchTitle: "下册常用量词配对",   poemId: "pc8", poemTitle: "预习《寻隐者不遇》", monster: "goblin_word", boss: false, bossName: "量词小调皮",  reward: 14 },
    { day: 14, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "花林小屋 · 图形创意拼合",  lab: "lab_shapes",      mathMode: "drag_puzzle", mathTitle: "正方形与长方形拼合", matchId: "im5", matchTitle: "偏旁部首火眼金睛",   poemId: "pc6", poemTitle: "背诵《春晓》巩固", monster: "ghost_poem",  boss: false, bossName: "偏旁云朵怪",   reward: 14 },
    { day: 15, zone: "落樱古诗林", phase: "周测魔王", term: "g1s2", title: "第3周决战 · 岩石巨兽王",   lab: "lab_number_line", mathMode: "math_fight",  mathTitle: "下册进位加法小测",   matchId: "im6", matchTitle: "四季与青字综合配对", poemId: "pc7", poemTitle: "背诵《静夜思》巩固", monster: "boss_golem",  boss: true,  bossName: "樱林巨兽王",   reward: 24 },

    // 第4周 · 极光神兽峰（下册进阶预习 + 寒假收官）
    { day: 16, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "破十法 · 20以内退位减",    lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "破十法退位技能战",   matchId: "im7", matchTitle: "量词搭配大挑战",     poemId: "pc8", poemTitle: "巩固《寻隐者不遇》", monster: "slime_blue",  boss: false, bossName: "退位史莱姆",   reward: 15 },
    { day: 17, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "巧拼圆与屋 · 空间思维",    lab: "lab_shapes",      mathMode: "drag_puzzle", mathTitle: "半圆与小屋拖拽拼图", matchId: "im5", matchTitle: "青字家族速配",       poemId: "pc6", poemTitle: "《春晓》语音跟读", monster: "goblin_word", boss: false, bossName: "极光小调皮",   reward: 15 },
    { day: 18, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "想加算减 · 20以内速算",    lab: "lab_number_line", mathMode: "math_fight",  mathTitle: "20以内加减混合战",   matchId: "im6", matchTitle: "春夏秋冬词句配对",   poemId: "pc7", poemTitle: "《静夜思》语音跟读", monster: "ghost_poem",  boss: false, bossName: "速算云朵怪",   reward: 15 },
    { day: 19, zone: "极光神兽峰", phase: "寒假冲刺", term: "all",  title: "上下册融通 · 图形与规律",  lab: "lab_pattern",     mathMode: "drag_puzzle", mathTitle: "规律+图形双拼挑战",  matchId: "im2", matchTitle: "反义词与量词大乱斗", poemId: "pc4", poemTitle: "李白古诗双连击",   monster: "slime_green", boss: false, bossName: "规律双子怪",   reward: 15 },
    { day: 20, zone: "极光神兽峰", phase: "周测魔王", term: "all",  title: "第4周决战 · 深海巨怪复仇", lab: "lab_make_ten",    mathMode: "math_fight",  mathTitle: "全寒假口算巅峰战",   matchId: "im5", matchTitle: "全寒假识字拼音总测", poemId: "pc8", poemTitle: "下册古诗全通关",   monster: "boss_kraken", boss: true,  bossName: "巅峰算术魔王", reward: 26 },
    { day: 21, zone: "极光神兽峰", phase: "终极盛典", term: "all",  title: "第21天 · 极光暗影龙王",    lab: "lab_shapes",      mathMode: "math_fight",  mathTitle: "一年级王者综合算术", matchId: "im6", matchTitle: "一年级王者语文配对", poemId: "pc7", poemTitle: "寒假古诗收官朗诵", monster: "boss_shadow", boss: true,  bossName: "极光暗影龙王", reward: 35 }
  ];

  const LAB_TITLE_MAP = {
    lab_make_ten: "凑十法 & 破十法实验室",
    lab_number_line: "数轴青蛙跳一跳",
    lab_shapes: "平面图形魔法剪拼",
    lab_pattern: "规律蒸汽小火车"
  };

  const ADVENTURE_LEVELS = DAILY_THEMES.map((d) => ({
    ...d,
    icon: d.boss ? (d.day === 21 ? "🐉" : "👹") : (d.mathMode === "math_fight" ? "⚔️" : "🧩"),
    bossTaunt: d.boss
      ? `第 ${d.day} 天守关大魔王！击败我必掉稀有精灵蛋和海量星光糖果！`
      : `我是${d.bossName}，答对题目让你的精灵放技能打败我吧！`,
    tasks: [
      {
        id: "t1_visual",
        section: 1,
        sectionTitle: "第1节 · 物理动画课 & 数学战斗 (15分钟)",
        minutes: 5,
        icon: "🎬",
        kind: "visual",
        labId: d.lab,
        title: `动画微课：${LAB_TITLE_MAP[d.lab]}`,
        sub: "看 60fps 物理动画 + 亲手拖拽积木/图形操作"
      },
      {
        id: "t2_math",
        section: 1,
        sectionTitle: "第1节 · 物理动画课 & 数学战斗 (15分钟)",
        minutes: 10,
        icon: d.mathMode === "math_fight" ? "⚔️" : "🧩",
        kind: "quiz",
        mode: d.mathMode,
        monster: d.monster,
        term: d.term,
        count: 4,
        title: `冀教数学：${d.mathTitle}`,
        sub: d.mathMode === "math_fight" ? "答对 4 题释放精灵技能连击打怪" : "完成 4 题手指拖拽拼图暴击怪兽"
      },
      {
        id: "t3_match",
        section: 2,
        sectionTitle: "第2节 · 语文拼读与古诗闯关 (15分钟)",
        minutes: 8,
        icon: "🧊",
        kind: "quiz",
        mode: "ice_match",
        monster: "goblin_word",
        term: d.term,
        preferredId: d.matchId,
        count: 2,
        title: `统编语文：${d.matchTitle}`,
        sub: "2 轮消消乐配对，帮精灵积蓄必杀技"
      },
      {
        id: "t4_poem",
        section: 2,
        sectionTitle: "第2节 · 语文拼读与古诗闯关 (15分钟)",
        minutes: 7,
        icon: "🍡",
        kind: "quiz",
        mode: "poem_chain",
        monster: "ghost_poem",
        term: d.term,
        preferredId: d.poemId,
        count: 2,
        title: `古诗接龙：${d.poemTitle}`,
        sub: "串好古诗糖葫芦并跟读，净化忘词怪"
      },
      {
        id: "t5_boss",
        section: 3,
        sectionTitle: "第3节 · 错题魔王战 & 精灵孵化养成 (15分钟)",
        minutes: 15,
        icon: d.boss ? "👹" : "🥚",
        kind: "boss",
        monster: d.boss ? d.monster : "slime_green",
        term: d.term,
        bossName: d.bossName,
        isMajorBoss: d.boss,
        title: d.boss ? `守关魔王：击败${d.bossName}` : `每日清怪：挑战${d.bossName}`,
        sub: "优先清空错题（10分）+ 精灵屋孵蛋喂糖进化（5分）"
      }
    ]
  }));

  /* ==================== 4 大微游戏题库（冀教版数学 + 统编版语文） ==================== */
  const QUESTION_BANK = {
    math_fight: [
      { id: "mf1",  term: "g1s1", expr: "4 + 5 = ?", prompt: "算一算，释放技能攻击怪兽！", speak: "四加五等于几？", visual: { op: "+", a: 4, b: 5 }, choices: [7, 8, 9, 10], answer: 9, hint: "从 5 往后再数 4 个：6、7、8、9！" },
      { id: "mf2",  term: "g1s1", expr: "3 + 7 = ?", prompt: "凑十好朋友！快选正确答案！", speak: "三加七等于几？", visual: { op: "+", a: 3, b: 7 }, choices: [8, 9, 10, 11], answer: 10, hint: "三七真亲密，合起来正好是 10！" },
      { id: "mf3",  term: "g1s1", expr: "9 - 4 = ?", prompt: "怪兽偷走了 4 颗糖果，还剩几颗？", speak: "九减四等于几？", visual: { op: "-", a: 9, b: 4 }, choices: [3, 4, 5, 6], answer: 5, hint: "9 可以分成 4 和 5，拿走 4 还剩 5！" },
      { id: "mf4",  term: "g1s1", expr: "10 - 6 = ?", prompt: "10 个气球飞走 6 个，还剩几个？", speak: "十减六等于几？", visual: { op: "-", a: 10, b: 6 }, choices: [2, 3, 4, 5], answer: 4, hint: "四六一起走，10 减 6 等于 4！" },
      { id: "mf5",  term: "g1s1", expr: "6 + 2 = ?", prompt: "6 只小火龙又跑来 2 只，一共几只？", speak: "六加二等于几？", visual: { op: "+", a: 6, b: 2 }, choices: [7, 8, 9, 10], answer: 8, hint: "6 后面数两个数是 7、8！" },
      { id: "mf6",  term: "g1s1", expr: "8 - 3 = ?", prompt: "8 颗能量果吃掉 3 颗，还剩几颗？", speak: "八减三等于几？", visual: { op: "-", a: 8, b: 3 }, choices: [4, 5, 6, 7], answer: 5, hint: "3 加 5 等于 8，所以 8 减 3 等于 5！" },
      { id: "mf7",  term: "g1s1", expr: "2 + 3 + 4 = ?", prompt: "连加必杀技！从左往右算一算：", speak: "二加三再加四等于几？", choices: [7, 8, 9, 10], answer: 9, hint: "先算 2+3=5，再算 5+4=9！" },
      { id: "mf8",  term: "g1s1", expr: "10 - 3 - 2 = ?", prompt: "连减暴击！一步一步算清楚：", speak: "十减三再减二等于几？", choices: [4, 5, 6, 7], answer: 5, hint: "先算 10-3=7，再算 7-2=5！" },
      { id: "mf9",  term: "g1s1", expr: "4 + ( ? ) = 10", prompt: "括号里填几才能刚好凑成 10？", speak: "四加几等于十？", choices: [4, 5, 6, 7], answer: 6, hint: "四六凑成十，括号里填 6！" },
      { id: "mf10", term: "g1s2", expr: "9 + 5 = ?", prompt: "【下册预习】用凑十法算一算！", speak: "九加五等于几？用凑十法算一算。", choices: [12, 13, 14, 15], answer: 14, hint: "把 5 分成 1 和 4，9+1=10，10+4=14！" },
      { id: "mf11", term: "g1s2", expr: "8 + 6 = ?", prompt: "【下册预习】8 要找谁凑成 10？", speak: "八加六等于几？", choices: [12, 13, 14, 15], answer: 14, hint: "把 6 分成 2 和 4，8+2=10，10+4=14！" },
      { id: "mf12", term: "g1s2", expr: "7 + 5 = ?", prompt: "【下册预习】7 加 5，用凑十法秒杀！", speak: "七加五等于几？", choices: [11, 12, 13, 14], answer: 12, hint: "把 5 分成 3 和 2，7+3=10，10+2=12！" },
      { id: "mf13", term: "g1s2", expr: "13 - 5 = ?", prompt: "【下册预习】用破十法算退位减法！", speak: "十三减五等于几？", choices: [6, 7, 8, 9], answer: 8, hint: "13 分成 10 和 3，10-5=5，5+3=8！" },
      { id: "mf14", term: "g1s2", expr: "15 - 8 = ?", prompt: "【下册预习】想加算减或破十法：", speak: "十五减八等于几？", choices: [5, 6, 7, 8], answer: 7, hint: "8 加 7 等于 15，所以 15 减 8 等于 7！" },
      { id: "mf15", term: "g1s2", expr: "12 - 4 = ?", prompt: "【下册预习】12 减 4 等于多少？", speak: "十二减四等于几？", choices: [6, 7, 8, 9], answer: 8, hint: "10 减 4 等于 6，6 加 2 等于 8！" },
      { id: "mf16", term: "g1s2", expr: "14 - 6 = ?", prompt: "【下册预习】用破十法打败怪兽：", speak: "十四减六等于几？", choices: [7, 8, 9, 10], answer: 8, hint: "10-6=4，4+4=8！" }
    ],

    drag_puzzle: [
      { id: "dp1", term: "g1s1", kind: "pattern", prompt: "把正确图形拖进空位（或点选），找出排列规律！", speak: "看看图形的规律，把正确的图形放进问号框里。", sequence: ["🔴", "🔵", "🔴", "🔵", "🔴", "?"], choices: ["🔵", "🔴", "🟡", "🟢"], answer: "🔵", hint: "红、蓝、红、蓝两个一循环，红后面是蓝！" },
      { id: "dp2", term: "g1s1", kind: "pattern", prompt: "把缺掉的符号放进空位，补全规律链！", speak: "星星、星星、月亮，接下来应该放什么？", sequence: ["⭐", "⭐", "🌙", "⭐", "⭐", "?"], choices: ["🌙", "⭐", "☀️", "☁️"], answer: "🌙", hint: "两颗星配一个月亮（AAB），所以选月亮！" },
      { id: "dp3", term: "g1s1", kind: "pattern", prompt: "小火车车厢按数字规律排列，拖入正确车厢：", speak: "数字火车：一、三、五、七，下一节是几？", sequence: ["1", "3", "5", "7", "?"], choices: ["8", "9", "10", "6"], answer: "9", hint: "每次多 2（单数排队）：7 加 2 是 9！" },
      { id: "dp4", term: "g1s1", kind: "pattern", prompt: "数字倒数啦！把下一节数字车厢拖进来：", speak: "十、八、六、四，下一节是几？", sequence: ["10", "8", "6", "4", "?"], choices: ["3", "2", "1", "0"], answer: "2", hint: "每次少 2（双数倒数）：4 减 2 是 2！" },
      { id: "dp5", term: "g1s1", kind: "pattern", prompt: "水果拼盘三个一循环，拖入缺少的水果：", speak: "苹果、香蕉、草莓、苹果、香蕉，下一个是什么水果？", sequence: ["🍎", "🍌", "🍓", "🍎", "🍌", "?"], choices: ["🍓", "🍎", "🍌", "🍊"], answer: "🍓", hint: "三个一循环，香蕉后面是草莓！" },
      { id: "dp6", term: "g1s2", kind: "shape", prompt: "【下册预习】两个完全一样的直角三角形，可以拼成一个什么图形？", speak: "两个完全一样的直角三角形，可以拼成一个什么图形？", formula: "◣ + ◥  ➜  ?", choices: ["正方形", "圆形", "椭圆", "五角星"], answer: "正方形", hint: "把两个三角形的斜边贴在一起，就变成方方正正的正方形！" },
      { id: "dp7", term: "g1s2", kind: "shape", prompt: "【下册预习】两个完全一样的正方形并排靠在一起，拼成了什么？", speak: "两个一样的正方形靠在一起，会拼成什么图形？", formula: "🟦 + 🟦  ➜  ?", choices: ["长方形", "圆形", "三角形", "半圆"], answer: "长方形", hint: "两个正方形排成一排，变长了，就是长方形！" },
      { id: "dp8", term: "g1s2", kind: "shape", prompt: "【下册预习】把两个一样大的半圆合起来，会拼成什么？", speak: "把两个一样大的半圆合在一起，会拼成什么图形？", formula: "◖ + ◗  ➜  ?", choices: ["圆形", "三角形", "正方形", "长方形"], answer: "圆形", hint: "左半圆加右半圆，合起来就是一个大圆！" },
      { id: "dp9", term: "g1s2", kind: "shape", prompt: "【下册预习】一个三角形屋顶 + 一个正方形墙壁，最像下面哪个图形？", speak: "上面是三角形，下面是正方形，合起来像什么？", formula: "🔺 + 🟨  ➜  ?", choices: ["🏠 小房子", "🚗 小汽车", "⚽ 足球", "🌙 月牙"], answer: "🏠 小房子", hint: "尖尖三角形当屋顶，方方正方形当墙壁，就是小房子！" }
    ],

    ice_match: [
      { id: "im1", term: "g1s1", prompt: "点击配对：把汉字和它的正确拼音连起来！", speak: "点一个汉字，再点它正确的拼音，把方块全部消除！", pairs: [{ left: "雪", right: "xuě" }, { left: "云", right: "yún" }, { left: "山", right: "shān" }, { left: "火", right: "huǒ" }], hint: "雪读 xuě，云读 yún，山读 shān，火读 huǒ！" },
      { id: "im2", term: "g1s1", prompt: "反义词消消乐！把意思相反的一对连起来！", speak: "找到意思相反的两个字，把它们配成一对！", pairs: [{ left: "大", right: "小" }, { left: "上", right: "下" }, { left: "多", right: "少" }, { left: "开", right: "关" }], hint: "大对小，上对下，多对少，开对关！" },
      { id: "im3", term: "g1s1", prompt: "趣味字谜配对！把两个小字和拼成的新字连起来！", speak: "看看哪两个字合在一起，变成了右边的新字！", pairs: [{ left: "日 + 月", right: "明" }, { left: "人 + 木", right: "休" }, { left: "小 + 土", right: "尘" }, { left: "田 + 力", right: "男" }], hint: "日月明，人倚木旁就是休，小土为尘，田力为男！" },
      { id: "im4", term: "g1s1", prompt: "拼音火眼金睛！把字和容易读错的拼音配对！", speak: "注意区分平舌音和翘舌音，把汉字和正确拼音连起来！", pairs: [{ left: "树", right: "shù" }, { left: "草", right: "cǎo" }, { left: "竹", right: "zhú" }, { left: "星", right: "xīng" }], hint: "树 shù、竹 zhú 是翘舌音，草 cǎo 是平舌音！" },
      { id: "im5", term: "g1s2", prompt: "【下册预习】《小青蛙》青字家族偏旁配对！", speak: "看看不同偏旁的青字分别表示什么意思，把它们连起来！", pairs: [{ left: "晴（日字旁）", right: "太阳大晴天" }, { left: "清（三点水）", right: "河水真清澈" }, { left: "请（言字旁）", right: "礼貌说请坐" }, { left: "情（竖心旁）", right: "开心好心情" }], hint: "日字旁跟太阳有关，三点水跟水有关，言字旁跟说话有关，竖心旁跟心情有关！" },
      { id: "im6", term: "g1s2", prompt: "【下册预习】《春夏秋冬》四季配对！", speak: "把四个季节和它们最拿手的本领连起来！", pairs: [{ left: "春风", right: "吹" }, { left: "夏雨", right: "落" }, { left: "秋霜", right: "降" }, { left: "冬雪", right: "飘" }], hint: "春风吹，夏雨落，秋霜降，冬雪飘！" },
      { id: "im7", term: "g1s2", prompt: "【下册预习】下册常用量词精准配对！", speak: "把量词和它最合适的好朋友连起来！", pairs: [{ left: "一棵", right: "大树" }, { left: "一匹", right: "白马" }, { left: "一册", right: "书本" }, { left: "一架", right: "飞机" }], hint: "一棵树、一匹马、一册书、一架飞机！" }
    ],

    poem_chain: [
      { id: "pc1", term: "g1s1", title: "《咏鹅》", author: "唐·骆宾王", prompt: "按顺序点击汉字，串出完整的诗句糖葫芦！", speak: "咏鹅，唐，骆宾王。鹅鹅鹅，曲项向天歌。请串出下一句：白毛浮绿水。", prevLine: "鹅，鹅，鹅，曲项向天歌。", targetLine: "白毛浮绿水", targetPinyin: ["bái", "máo", "fú", "lǜ", "shuǐ"], distractors: ["红", "掌"], fullSpeak: "白毛浮绿水，红掌拨清波。", hint: "大白鹅白色的羽毛浮在绿绿的水面上：白、毛、浮、绿、水！" },
      { id: "pc2", term: "g1s1", title: "《画》", author: "唐·王维", prompt: "按顺序串出《画》的第一句！", speak: "画，唐，王维。请按顺序串出：远看山有色。", prevLine: "猜谜古诗：画里的山水不会动哦～", targetLine: "远看山有色", targetPinyin: ["yuǎn", "kàn", "shān", "yǒu", "sè"], distractors: ["近", "水"], fullSpeak: "远看山有色，近听水无声。", hint: "远远地看山有颜色：远、看、山、有、色！" },
      { id: "pc3", term: "g1s1", title: "《悯农》", author: "唐·李绅", prompt: "珍惜粮食！按顺序串出下一句诗：", speak: "悯农，唐，李绅。锄禾日当午，汗滴禾下土。谁知盘中餐，请串出下一句：粒粒皆辛苦。", prevLine: "谁知盘中餐，", targetLine: "粒粒皆辛苦", targetPinyin: ["lì", "lì", "jiē", "xīn", "kǔ"], distractors: ["禾", "土"], fullSpeak: "谁知盘中餐，粒粒皆辛苦。", hint: "每一粒米都很辛苦：粒、粒、皆、辛、苦！" },
      { id: "pc4", term: "g1s1", title: "《古朗月行》", author: "唐·李白", prompt: "把月亮诗句串成甜甜的糖葫芦！", speak: "古朗月行，唐，李白。小时不识月，请串出下一句：呼作白玉盘。", prevLine: "小时不识月，", targetLine: "呼作白玉盘", targetPinyin: ["hū", "zuò", "bái", "yù", "pán"], distractors: ["青", "云"], fullSpeak: "小时不识月，呼作白玉盘。", hint: "把它叫做白玉盘：呼、作、白、玉、盘！" },
      { id: "pc5", term: "g1s1", title: "《风》", author: "唐·李峤", prompt: "一阵清风吹过！按顺序串出这句诗：", speak: "风，唐，李峤。解落三秋叶，请串出下一句：能开二月花。", prevLine: "解落三秋叶，", targetLine: "能开二月花", targetPinyin: ["néng", "kāi", "èr", "yuè", "huā"], distractors: ["三", "风"], fullSpeak: "解落三秋叶，能开二月花。", hint: "能够吹开二月的鲜花：能、开、二、月、花！" },
      { id: "pc6", term: "g1s2", title: "《春晓》", author: "唐·孟浩然", prompt: "【下册预习】串出春天的第一句诗！", speak: "下册预习，春晓，唐，孟浩然。春眠不觉晓，请串出下一句：处处闻啼鸟。", prevLine: "春眠不觉晓，", targetLine: "处处闻啼鸟", targetPinyin: ["chù", "chù", "wén", "tí", "niǎo"], distractors: ["花", "风"], fullSpeak: "春眠不觉晓，处处闻啼鸟。", hint: "到处都能听见小鸟叫：处、处、闻、啼、鸟！" },
      { id: "pc7", term: "g1s2", title: "《静夜思》", author: "唐·李白", prompt: "【下册预习】把李白的名句串出来！", speak: "下册预习，静夜思，唐，李白。床前明月光，请串出下一句：疑是地上霜。", prevLine: "床前明月光，", targetLine: "疑是地上霜", targetPinyin: ["yí", "shì", "dì", "shàng", "shuāng"], distractors: ["头", "乡"], fullSpeak: "床前明月光，疑是地上霜。", hint: "好像地上铺了一层白霜：疑、是、地、上、霜！" },
      { id: "pc8", term: "g1s2", title: "《寻隐者不遇》", author: "唐·贾岛", prompt: "【下册预习】松树下问童子，串出这句诗：", speak: "下册预习，寻隐者不遇，唐，贾岛。松下问童子，请串出下一句：言师采药去。", prevLine: "松下问童子，", targetLine: "言师采药去", targetPinyin: ["yán", "shī", "cǎi", "yào", "qù"], distractors: ["山", "云"], fullSpeak: "松下问童子，言师采药去。", hint: "童子说师父采药去了：言、师、采、药、去！" }
    ]
  };

  return {
    DAILY_GOAL_SECONDS,
    EYE_REST_INTERVAL_SECONDS,
    PET_CATALOG,
    PET_EVO_EXP,
    MONSTERS,
    VISUAL_LABS,
    ACHIEVEMENTS,
    ADVENTURE_LEVELS,
    QUESTION_BANK
  };
})();
