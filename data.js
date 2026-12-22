/**
 * 星灵大冒险 · 一年级寒假 45 分钟闯关 数据层 (data.js)
 * 严格对齐 2024秋/2025春 冀教版一年级数学（上册复习 + 下册预习）与 统编版一年级语文（上/下册全单元）：
 * - 12 只 Q 萌精灵/恐龙图鉴（3阶进化 + 专属 Canvas 技能）
 * - 5 节 60fps Canvas 物理交互数学微课（含新增「十位个位积木」对应冀教一下三单元）
 * - 21 天每日 45 分钟（3×15分钟，5项任务）全课纲精确映射
 * - 语文全单元大题库（12 大随机抽组连连看池 + 24 道拼音/多音字/标点/课文专项题 + 11 首必背古诗）
 */
window.STARPET_DATA = (function () {
  "use strict";

  const DAILY_GOAL_SECONDS = 45 * 60;
  const EYE_REST_INTERVAL_SECONDS = 15 * 60;

  /* ==================== 12 只 Q 萌精灵 / 恐龙图鉴（每只 3 阶进化） ==================== */
  const PET_CATALOG = [
    {
      id: "fire_dino", name: "小火龙仔", element: "fire", elementName: "火焰恐龙", rarity: "初始伙伴",
      rarityColor: "#ff6b35", bodyColor: "#ff7849", bellyColor: "#ffe5b4", accentColor: "#ffbe0b",
      species: "dino", skillName: "炽热火球术", skillType: "fireball",
      evolutions: ["小火龙仔", "烈焰翼龙", "太阳暴龙王"],
      lines: ["吼呜～算对一道题，我就喷出一个大火球！", "合与分、凑十法我都超拿手！", "快带我去打败捣蛋怪兽吧，小驯兽师！"]
    },
    {
      id: "bubble_otter", name: "泡泡水獭", element: "water", elementName: "冰水萌宠", rarity: "普通",
      rarityColor: "#228be6", bodyColor: "#4dabf7", bellyColor: "#e7f5ff", accentColor: "#74c0fc",
      species: "otter", skillName: "彩虹水泡弹", skillType: "bubble",
      evolutions: ["泡泡水獭", "浪花海獭", "沧海潮汐王"],
      lines: ["咕噜咕噜～连击越高，我的水泡越大哦！", "平翘舌音和整体认读音节难不倒我们！"]
    },
    {
      id: "leaf_fox", name: "芽芽叶狐", element: "grass", elementName: "森林精灵", rarity: "普通",
      rarityColor: "#2b9348", bodyColor: "#52b788", bellyColor: "#e9f5db", accentColor: "#95d5b2",
      species: "fox", skillName: "飞叶旋风斩", skillType: "leaf",
      evolutions: ["芽芽叶狐", "翠林灵狐", "森之九尾仙"],
      lines: ["沙沙沙～听你背《江南》和《小池》，我头上的叶子开花啦！", "遇到难题别着急，看看提示我们一起赢！"]
    },
    {
      id: "spark_cat", name: "闪电橘猫", element: "light", elementName: "星光雷电", rarity: "稀有",
      rarityColor: "#f59f00", bodyColor: "#ffd43b", bellyColor: "#fff9db", accentColor: "#ff922b",
      species: "cat", skillName: "星光闪电球", skillType: "lightning",
      evolutions: ["闪电橘猫", "雷霆星喵", "极光雷神喵"],
      lines: ["喵呜！闪电出击，20以内加减法全宇宙第一快！", "答对连击 3 题，看我召唤金色大闪电！"]
    },
    {
      id: "berry_bronto", name: "蓝莓腕龙", element: "dino", elementName: "恐龙家族", rarity: "普通",
      rarityColor: "#5c7cfa", bodyColor: "#748ffc", bellyColor: "#edf2ff", accentColor: "#a5b4fc",
      species: "bronto", skillName: "星云地震波", skillType: "star",
      evolutions: ["蓝莓腕龙", "云端长颈龙", "星河巨龙"],
      lines: ["脖子长长看得远，长方体、圆柱和规律一眼看穿！", "踩一踩，震跑所有错题小怪兽！"]
    },
    {
      id: "frost_penguin", name: "冰晶企鹅", element: "water", elementName: "极地冰系", rarity: "普通",
      rarityColor: "#15aabf", bodyColor: "#3bc9db", bellyColor: "#ffffff", accentColor: "#ff922b",
      species: "penguin", skillName: "极光冰晶箭", skillType: "ice",
      evolutions: ["冰晶企鹅", "冰冠企鹅侠", "极地冰皇"],
      lines: ["摇摇摆摆来助阵！十位个位积木太好玩啦！", "嗖嗖嗖，发射三连冰晶星！"]
    },
    {
      id: "petal_bunny", name: "樱花兔灵", element: "grass", elementName: "花语精灵", rarity: "稀有",
      rarityColor: "#e64980", bodyColor: "#ff87ab", bellyColor: "#fff0f6", accentColor: "#fcc2d7",
      species: "bunny", skillName: "樱花星雨", skillType: "petal",
      evolutions: ["樱花兔灵", "月光花仙兔", "春神玉兔"],
      lines: ["蹦蹦跳跳～《姓氏歌》和《古对今》我都背熟啦！", "每天 45 分钟，护眼又高效！"]
    },
    {
      id: "rex_chibi", name: "呆萌霸王龙", element: "dino", elementName: "恐龙家族", rarity: "稀有",
      rarityColor: "#d9480f", bodyColor: "#f76707", bellyColor: "#fff4e6", accentColor: "#ffd43b",
      species: "dino", skillName: "陨石爆裂拳", skillType: "fireball",
      evolutions: ["呆萌霸王龙", "钢铁暴龙", "远古恐龙王"],
      lines: ["别看我小手短，打怪兽我可是一拳一个！", "100以内两位数加减法，看我一口气秒杀！"]
    },
    {
      id: "star_unicorn", name: "星光独角兽", element: "light", elementName: "星辰圣兽", rarity: "史诗",
      rarityColor: "#7950f2", bodyColor: "#b197fc", bellyColor: "#f3f0ff", accentColor: "#ffd43b",
      species: "unicorn", skillName: "银河流星雨", skillType: "star",
      evolutions: ["星光独角兽", "彩虹飞马", "银河圣独角兽"],
      lines: ["闪耀吧！每一颗答对的星星都会点亮独角！", "一年级下册的新知识，我陪你提前解锁！"]
    },
    {
      id: "gem_turtle", name: "宝石甲壳龟", element: "water", elementName: "守护神兽", rarity: "稀有",
      rarityColor: "#0ca678", bodyColor: "#20c997", bellyColor: "#e6fcf5", accentColor: "#38d9a9",
      species: "turtle", skillName: "翡翠波动炮", skillType: "bubble",
      evolutions: ["宝石甲壳龟", "水晶堡垒龟", "玄武圣灵龟"],
      lines: ["稳扎稳打不马虎，多音字和标点符号全拿满分！", "慢慢想，我用宝石壳保护你！"]
    },
    {
      id: "aurora_owl", name: "博士猫头鹰", element: "light", elementName: "智慧学霸", rarity: "史诗",
      rarityColor: "#ae3ec9", bodyColor: "#cc5de8", bellyColor: "#f8f0fc", accentColor: "#ffd43b",
      species: "owl", skillName: "智慧极光束", skillType: "lightning",
      evolutions: ["博士猫头鹰", "星图大贤者", "宇宙智慧神鸮"],
      lines: ["咕咕！看动画微课先动手再看算式，一秒就懂！", "你已经是小小数学语文双料学霸啦！"]
    },
    {
      id: "rainbow_dragon", name: "彩虹圣龙", element: "light", elementName: "终极传说", rarity: "传说",
      rarityColor: "#e03131", bodyColor: "#ff6b6b", bellyColor: "#fff5f5", accentColor: "#ffd43b",
      species: "dragon", skillName: "七彩终极光束", skillType: "rainbow",
      evolutions: ["彩虹幼龙", "七彩圣翼龙", "寒假王者神龙"],
      lines: ["传说级伙伴降临！你把寒假玩成了传奇冒险！", "七彩龙息全开，没有任何怪兽能挡住我们！"]
    }
  ];

  const PET_EVO_EXP = [0, 30, 80];

  const MONSTERS = {
    slime_green:  { name: "顽皮算术史莱姆", body: "#69db7c", accent: "#2b8a3e", horn: "#ffd43b", style: "slime" },
    slime_blue:   { name: "迷糊图形果冻怪", body: "#4dabf7", accent: "#1864ab", horn: "#ff922b", style: "slime" },
    goblin_word:  { name: "偷字小调皮",     body: "#ffa94d", accent: "#d9480f", horn: "#ffe066", style: "goblin" },
    ghost_poem:   { name: "忘词云朵怪",     body: "#b197fc", accent: "#6741d9", horn: "#ffd43b", style: "ghost" },
    boss_golem:   { name: "岩石大魔王",     body: "#868e96", accent: "#343a40", horn: "#ff6b6b", style: "boss" },
    boss_kraken:  { name: "深海算术巨怪",   body: "#339af0", accent: "#1864ab", horn: "#ffd43b", style: "boss" },
    boss_shadow:  { name: "极光暗影龙王",   body: "#9c36b5", accent: "#5f3dc4", horn: "#ffec99", style: "boss" }
  };

  /* ==================== 6 节 60fps Canvas 物理交互数学微课 ==================== */
  const VISUAL_LABS = [
    {
      id: "lab_make_ten",
      tag: "冀教一上/一下 · 60fps 物理动画",
      name: "凑十法 & 破十法实验室",
      shortName: "凑十/破十",
      icon: "🧱",
      pedagogy: "借鉴 math-viz-kit V1/V5 原则：积木抛物线飞入十格框，操作先于符号，彻底搞懂 20 以内进位加与退位减。"
    },
    {
      id: "lab_number_line",
      tag: "冀教一上 · 60fps 物理动画",
      name: "数轴青蛙跳一跳",
      shortName: "数轴跳跃",
      icon: "🐸",
      pedagogy: "把加减法具象为荷叶数轴上的真实跳跃：向右跳 +1、向左跳 -1，建立牢固数感。"
    },
    {
      id: "lab_place_value",
      tag: "冀教一下三单元 · 60fps 物理动画",
      name: "十位个位积木实验室",
      shortName: "十位个位",
      icon: "🔟",
      pedagogy: "紧扣 2025 春冀教版一下《100以内的数》：亲手体验 10 个黄色个位块自动飞合变身 1 根绿色十位长条（满十进一 / 退一当十）！"
    },
    {
      id: "lab_clock",
      tag: "冀教一上 · 60fps 物理动画",
      name: "魔法时钟拨针实验室",
      shortName: "魔法时钟",
      icon: "⏰",
      pedagogy: "紧扣一上《认识钟表》：亲手拖动蓝色分针旋转，观察红色时针联动规律，建立整时（分针指12）与半时（分针指6）的空间概念。"
    },
    {
      id: "lab_shapes",
      tag: "几何思维 · 60fps 物理动画",
      name: "平面图形魔法剪拼",
      shortName: "图形剪拼",
      icon: "🔺",
      pedagogy: "通过连续 180° 旋转平移与手指拖拽磁力吸附，培养一年级空间想象与图形拼组能力。"
    },
    {
      id: "lab_pattern",
      tag: "冀教探索乐园 · 60fps 物理动画",
      name: "规律蒸汽小火车",
      shortName: "规律火车",
      icon: "🚂",
      pedagogy: "紧扣冀教版《探索乐园》单元：将 AB / AAB / 递增数列融入动态发车情境，边玩边悟周期规律。"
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

  /* ==================== 21 天寒假每日 45 分钟全课纲任务表 ==================== */
  const DAILY_THEMES = [
    // 第1周 · 翠绿恐龙谷（一上基础单元全覆盖：合与分、比轻重/第几/比大小、看图列式、立体图形、连加连减）
    { day: 1,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "一上·合与分 & 10以内加法",     lab: "lab_number_line", mathMode: "dynamic",     mathTopic: "split_compose",  mathTitle: "2~10 合与分动态闯关",      cnMode: "ice_match", cnTarget: "im_pingqiao", cnTitle: "平翘舌音大配对",       poemId: "pc1",  poemTitle: "《咏鹅》糖葫芦",     monster: "slime_green", boss: false, bossName: "森林史莱姆",   reward: 12 },
    { day: 2,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "一上·比轻重/第几 & 比大小",    lab: "lab_number_line", mathMode: "dynamic",     mathTopic: "s1_compare_ord", mathTitle: "比轻重/第几/比大小综合战", cnMode: "ice_match", cnTarget: "im_fanyici",  cnTitle: "上册反义词消消乐",     poemId: "pc2",  poemTitle: "《画》糖葫芦",       monster: "slime_blue",  boss: false, bossName: "天平果冻怪",   reward: 12 },
    { day: 3,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "一上·看图列式 & 整体认读",     lab: "lab_number_line", mathMode: "dynamic",     mathTopic: "word_picture",   mathTitle: "看图列式应用题实战",       cnMode: "cn_quiz",   cnTarget: "zhengti",     cnTitle: "整体认读音节闯关",     poemId: "pc3",  poemTitle: "《江南》糖葫芦",     monster: "goblin_word", boss: false, bossName: "拼读小调皮",   reward: 12 },
    { day: 4,  zone: "翠绿恐龙谷", phase: "上册复习", term: "g1s1", title: "一上·立体图形 & 会意字谜",     lab: "lab_shapes",      mathMode: "dynamic",     mathTopic: "solid_shapes",   mathTitle: "长/正方体/圆柱/球辨认",    cnMode: "ice_match", cnTarget: "im_zimi",     cnTitle: "趣味会意字谜配对",     poemId: "pc4",  poemTitle: "《悯农》糖葫芦",     monster: "ghost_poem",  boss: false, bossName: "积木云朵怪",   reward: 12 },
    { day: 5,  zone: "翠绿恐龙谷", phase: "周测魔王", term: "g1s1", title: "第1周决战·连加连减&前后鼻音",  lab: "lab_make_ten",    mathMode: "dynamic",     mathTopic: "chain_10",       mathTitle: "10以内连加连减冲刺",       cnMode: "ice_match", cnTarget: "im_qianhou",  cnTitle: "前后鼻音精准配对",     poemId: "pc5",  poemTitle: "《古朗月行》接龙",   monster: "boss_golem",  boss: true,  bossName: "岩石大魔王",   reward: 20 },

    // 第2周 · 晶蓝珊瑚岛（一上拔高单元：11~20组成+认识钟表、探索乐园规律、20以内凑十进位加）
    { day: 6,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "一上·11~20组成 & 认识钟表",    lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "teen_and_clock", mathTitle: "11~20组成与整时/半时钟表", cnMode: "cn_quiz",   cnTarget: "jqx",         cnTitle: "j q x 遇 ü 去两点法则", poemId: "pc6",  poemTitle: "《风》糖葫芦",       monster: "slime_blue",  boss: false, bossName: "时钟史莱姆",   reward: 13 },
    { day: 7,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "一上·探索乐园规律 & 识字",     lab: "lab_pattern",     mathMode: "drag_puzzle", mathTopic: "pattern",        mathTitle: "图形与数字规律拼图",       cnMode: "ice_match", cnTarget: "im_fanyici",  cnTitle: "反义词进阶大配对",     poemId: "pc3",  poemTitle: "复习《江南》接龙",   monster: "slime_green", boss: false, bossName: "规律果冻怪",   reward: 13 },
    { day: 8,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "一上8单元·凑十法进位加",       lab: "lab_make_ten",    mathMode: "dynamic",     mathTopic: "make_ten_20",    mathTitle: "9/8/7加几凑十法动态战",    cnMode: "ice_match", cnTarget: "im_pingqiao", cnTitle: "平翘舌音复盘战",       poemId: "pc1",  poemTitle: "复习《咏鹅》接龙",   monster: "goblin_word", boss: false, bossName: "凑十小调皮",   reward: 13 },
    { day: 9,  zone: "晶蓝珊瑚岛", phase: "上册巩固", term: "g1s1", title: "一上·认识钟表进阶 & 日积月累", lab: "lab_clock",       mathMode: "dynamic",     mathTopic: "clock_time",     mathTitle: "认识钟表整时/半时大闯关",  cnMode: "cn_quiz",   cnTarget: "jilei",       cnTitle: "上册日积月累名言闯关", poemId: "pc5",  poemTitle: "复习《古朗月行》",   monster: "ghost_poem",  boss: false, bossName: "名言云朵怪",   reward: 13 },
    { day: 10, zone: "晶蓝珊瑚岛", phase: "周测魔王", term: "g1s1", title: "第2周决战·一上全科满星战",     lab: "lab_make_ten",    mathMode: "dynamic",     mathTopic: "g1s1_mix",       mathTitle: "一上数学全能动态冲刺",     cnMode: "ice_match", cnTarget: "im_zimi",     cnTitle: "上册字谜与拼音总复盘", poemId: "pc4",  poemTitle: "复习《悯农》接龙",   monster: "boss_kraken", boss: true,  bossName: "深海算术巨怪", reward: 22 },

    // 第3周 · 落樱古诗林（2025春一下核心单元：20以内退位减、分类(一)、100以内数的认识、整十数加减）
    { day: 11, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "一下1单元·20以内破十退位减",   lab: "lab_make_ten",    mathMode: "dynamic",     mathTopic: "break_ten_20",   mathTitle: "破十法退位减动态战",       cnMode: "ice_match", cnTarget: "im_chunxia",  cnTitle: "《春夏秋冬》四季配对", poemId: "pc7",  poemTitle: "预习《春晓》接龙",   monster: "slime_green", boss: false, bossName: "春风史莱姆",   reward: 14 },
    { day: 12, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "一下2单元·分类(一) & 姓氏歌",  lab: "lab_pattern",     mathMode: "dynamic",     mathTopic: "classify_items", mathTitle: "按类别与用途分类挑战",     cnMode: "ice_match", cnTarget: "im_xingshi",  cnTitle: "《姓氏歌》拆字配对",   poemId: "pc8",  poemTitle: "预习《静夜思》",     monster: "slime_blue",  boss: false, bossName: "分类果冻怪",   reward: 14 },
    { day: 13, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "一下·退位减进阶 & 青字家族",   lab: "lab_make_ten",    mathMode: "dynamic",     mathTopic: "break_ten_20",   mathTitle: "十几减9~2速算技能战",      cnMode: "ice_match", cnTarget: "im_qingzi",   cnTitle: "《小青蛙》青字家族",   poemId: "pc10", poemTitle: "预习《池上》接龙",   monster: "goblin_word", boss: false, bossName: "青蛙小调皮",   reward: 14 },
    { day: 14, zone: "落樱古诗林", phase: "下册预习", term: "g1s2", title: "一下3单元·100以内数 & 字母表", lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "place_100",      mathTitle: "100以内数位与比大小",      cnMode: "ice_match", cnTarget: "im_zimu",     cnTitle: "拼音大小写字母表配对", poemId: "pc11", poemTitle: "预习《小池》接龙",   monster: "ghost_poem",  boss: false, bossName: "数位云朵怪",   reward: 14 },
    { day: 15, zone: "落樱古诗林", phase: "周测魔王", term: "g1s2", title: "第3周决战·整十数加减&量词",    lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "tens_only",      mathTitle: "整十数加减整十数冲刺",     cnMode: "ice_match", cnTarget: "im_liangci",  cnTitle: "下册常用量词精准配对", poemId: "pc9",  poemTitle: "预习《寻隐者不遇》", monster: "boss_golem",  boss: true,  bossName: "樱林巨兽王",   reward: 24 },

    // 第4周 · 极光神兽峰（2025春一下进阶：两位数加减含进退位 + 认识人民币元角分 & 购物找零）
    { day: 16, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "一下3单元·两位数加减整十数",   lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "tens_add_sub",   mathTitle: "两位数加减整十数/一位数",  cnMode: "ice_match", cnTarget: "im_pianpang", cnTitle: "《动物儿歌》偏旁归类", poemId: "pc10", poemTitle: "背诵《池上》巩固",   monster: "slime_blue",  boss: false, bossName: "整十史莱姆",   reward: 15 },
    { day: 17, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "一下3单元·两位数速算&古对今",  lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "tens_add_sub",   mathTitle: "两位数加减一位数技能战",   cnMode: "ice_match", cnTarget: "im_guduijin", cnTitle: "《古对今》对韵歌配对", poemId: "pc11", poemTitle: "背诵《小池》巩固",   monster: "goblin_word", boss: false, bossName: "对韵小调皮",   reward: 15 },
    { day: 18, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "一下4单元·两位数加（含进位）", lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "two_digit_add",  mathTitle: "两位数加两位数（含进位）", cnMode: "cn_quiz",   cnTarget: "duoyin",      cnTitle: "下册高频多音字大闯关", poemId: "pc7",  poemTitle: "背诵《春晓》巩固",   monster: "ghost_poem",  boss: false, bossName: "进位云朵怪",   reward: 15 },
    { day: 19, zone: "极光神兽峰", phase: "下册进阶", term: "g1s2", title: "一下4单元·两位数减（含退位）", lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "two_digit_sub",  mathTitle: "两位数减两位数（含退位）", cnMode: "cn_quiz",   cnTarget: "biaodian",    cnTitle: "标点符号（。？！）辨析", poemId: "pc8",  poemTitle: "背诵《静夜思》巩固", monster: "slime_green", boss: false, bossName: "退位史莱姆",   reward: 15 },
    { day: 20, zone: "极光神兽峰", phase: "周测魔王", term: "all",  title: "第4周决战·人民币购物 & 人之初", lab: "lab_shapes",      mathMode: "dynamic",     mathTopic: "rmb_money",      mathTitle: "认识人民币元角分与找零",   cnMode: "ice_match", cnTarget: "im_renzhi",   cnTitle: "《人之初》与名句配对", poemId: "pc9",  poemTitle: "下册古诗全通关",     monster: "boss_kraken", boss: true,  bossName: "收银大魔王",   reward: 26 },
    { day: 21, zone: "极光神兽峰", phase: "终极盛典", term: "all",  title: "第21天·寒假王者收官大决战",    lab: "lab_place_value", mathMode: "dynamic",     mathTopic: "all_mix",        mathTitle: "一年级15大模块全能巅峰战", cnMode: "cn_quiz",   cnTarget: "all",         cnTitle: "语文全科王者综合挑战", poemId: "pc11", poemTitle: "寒假古诗收官朗诵",   monster: "boss_shadow", boss: true,  bossName: "极光暗影龙王", reward: 35 }
  ];

  const LAB_TITLE_MAP = {
    lab_make_ten: "凑十法 & 破十法实验室",
    lab_number_line: "数轴青蛙跳一跳",
    lab_place_value: "十位个位积木实验室",
    lab_clock: "魔法时钟拨针实验室",
    lab_shapes: "平面图形魔法剪拼",
    lab_pattern: "规律蒸汽小火车"
  };

  const ADVENTURE_LEVELS = DAILY_THEMES.map((d) => ({
    ...d,
    icon: d.boss ? (d.day === 21 ? "🐉" : "👹") : (d.mathMode === "drag_puzzle" ? "🧩" : "⚔️"),
    bossTaunt: d.boss
      ? `第 ${d.day} 天守关大魔王！击败我必掉稀有精灵蛋和海量星光糖果！`
      : `我是${d.bossName}，答对题目让你的精灵放技能打败我吧！`,
    tasks: [
      {
        id: "t1_visual",
        section: 1,
        sectionTitle: "第1节 · 物理动画课 & 数学动态战斗 (15分钟)",
        minutes: 5,
        icon: "🎬",
        kind: "visual",
        labId: d.lab,
        title: `动画微课：${LAB_TITLE_MAP[d.lab]}`,
        sub: "看 60fps 物理动画 + 亲手拖拽操作积木"
      },
      {
        id: "t2_math",
        section: 1,
        sectionTitle: "第1节 · 物理动画课 & 数学动态战斗 (15分钟)",
        minutes: 10,
        icon: d.mathMode === "drag_puzzle" ? "🧩" : "⚔️",
        kind: "quiz",
        mode: d.mathMode,
        mathTopic: d.mathTopic,
        monster: d.monster,
        term: d.term,
        count: 4,
        title: `冀教数学：${d.mathTitle}`,
        sub: d.mathMode === "dynamic" ? "动态出题引擎每次生成 4 道全新题目，永不背答案" : "完成 4 题手指规律与图形拼图暴击怪兽"
      },
      {
        id: "t3_cn",
        section: 2,
        sectionTitle: "第2节 · 统编语文全单元 & 古诗闯关 (15分钟)",
        minutes: 8,
        icon: d.cnMode === "cn_quiz" ? "📚" : "🧊",
        kind: "quiz",
        mode: d.cnMode,
        cnTarget: d.cnTarget,
        monster: "goblin_word",
        term: d.term,
        count: d.cnMode === "cn_quiz" ? 4 : 2,
        title: `统编语文：${d.cnTitle}`,
        sub: d.cnMode === "cn_quiz" ? "4 题紧扣课本专项闯关（拼音/多音字/标点/积累）" : "2 轮随机抽组配对，巩固生字拼音与偏旁"
      },
      {
        id: "t4_poem",
        section: 2,
        sectionTitle: "第2节 · 统编语文全单元 & 古诗闯关 (15分钟)",
        minutes: 7,
        icon: "🍡",
        kind: "quiz",
        mode: "poem_chain",
        monster: "ghost_poem",
        term: d.term,
        preferredId: d.poemId,
        count: 2,
        title: `必背古诗：${d.poemTitle}`,
        sub: "串出课内必背古诗糖葫芦并跟着语音朗诵"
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
        mathTopic: d.mathTopic,
        bossName: d.bossName,
        isMajorBoss: d.boss,
        title: d.boss ? `守关魔王：击败${d.bossName}` : `每日清怪：挑战${d.bossName}`,
        sub: "优先清空错题本（10分）+ 精灵屋孵蛋升级（5分）"
      }
    ]
  }));

  /* ==================== 完整教材题库（规律拼图 + 语文12大配对池 + 24道语文专项 + 11首必背古诗） ==================== */
  const QUESTION_BANK = {
    drag_puzzle: [
      { id: "dp1", term: "g1s1", kind: "pattern", prompt: "把正确图形放入空位，找出排列规律！", speak: "看看图形的规律，把正确的图形放进问号框里。", sequence: ["🔴", "🔵", "🔴", "🔵", "🔴", "?"], choices: ["🔵", "🔴", "🟡", "🟢"], answer: "🔵", hint: "红、蓝、红、蓝两个一循环，红后面是蓝！" },
      { id: "dp2", term: "g1s1", kind: "pattern", prompt: "把缺掉的符号放入空位，补全规律链！", speak: "星星、星星、月亮，接下来应该放什么？", sequence: ["⭐", "⭐", "🌙", "⭐", "⭐", "?"], choices: ["🌙", "⭐", "☀️", "☁️"], answer: "🌙", hint: "两颗星配一个月亮（AAB），所以选月亮！" },
      { id: "dp3", term: "g1s1", kind: "pattern", prompt: "小火车车厢按数字规律排列，选出下一节：", speak: "数字火车：一、三、五、七，下一节是几？", sequence: ["1", "3", "5", "7", "?"], choices: ["8", "9", "10", "6"], answer: "9", hint: "每次多 2（单数排队）：7 加 2 是 9！" },
      { id: "dp4", term: "g1s1", kind: "pattern", prompt: "数字倒数啦！选出下一节数字车厢：", speak: "十、八、六、四，下一节是几？", sequence: ["10", "8", "6", "4", "?"], choices: ["3", "2", "1", "0"], answer: "2", hint: "每次少 2（双数倒数）：4 减 2 是 2！" },
      { id: "dp5", term: "g1s1", kind: "pattern", prompt: "水果拼盘三个一循环，补全缺少的水果：", speak: "苹果、香蕉、草莓、苹果、香蕉，下一个是什么水果？", sequence: ["🍎", "🍌", "🍓", "🍎", "🍌", "?"], choices: ["🍓", "🍎", "🍌", "🍊"], answer: "🍓", hint: "三个一循环，香蕉后面是草莓！" },
      { id: "dp6", term: "g1s2", kind: "pattern", prompt: "【一下探索乐园】整十数排队，下一节是多少？", speak: "二十、三十、四十、五十，下一个数是多少？", sequence: ["20", "30", "40", "50", "?"], choices: ["55", "60", "70", "65"], answer: "60", hint: "每次增加 10，50 加 10 等于 60！" },
      { id: "dp7", term: "g1s2", kind: "pattern", prompt: "【一下探索乐园】每次加 5 找规律：", speak: "五、十、十五、二十，下一个数是多少？", sequence: ["5", "10", "15", "20", "?"], choices: ["22", "25", "30", "24"], answer: "25", hint: "五个五个往后数：5、10、15、20、25！" },
      { id: "dp8", term: "g1s2", kind: "shape", prompt: "两个完全一样的直角三角形，可以拼成一个什么图形？", speak: "两个完全一样的直角三角形，可以拼成一个什么图形？", formula: "◣ + ◥  ➜  ?", choices: ["正方形", "圆形", "椭圆", "五角星"], answer: "正方形", hint: "把两个三角形的斜边贴在一起，就变成方方正正的正方形！" },
      { id: "dp9", term: "g1s2", kind: "shape", prompt: "两个完全一样的正方形并排靠在一起，拼成了什么？", speak: "两个一样的正方形靠在一起，会拼成什么图形？", formula: "🟦 + 🟦  ➜  ?", choices: ["长方形", "圆形", "三角形", "半圆"], answer: "长方形", hint: "两个正方形排成一排，变长了，就是长方形！" }
    ],

    /* ---------- 12 大语文课本单元配对池（每次随机抽取 4 组不重复配对！） ---------- */
    ice_match: [
      {
        id: "im_pingqiao", term: "g1s1",
        prompt: "【一上·平翘舌音】把汉字和它正确的拼音连起来！",
        speak: "注意平舌音和翘舌音，把汉字和正确拼音连起来！",
        pairs: [
          { left: "树", right: "shù" }, { left: "草", right: "cǎo" }, { left: "竹", right: "zhú" }, { left: "四", right: "sì" },
          { left: "山", right: "shān" }, { left: "纸", right: "zhǐ" }, { left: "足", right: "zú" }, { left: "虫", right: "chóng" }
        ],
        hint: "带 h 的 zh ch sh 是翘舌音（树、竹、山、纸、虫），z c s 是平舌音（草、四、足）！"
      },
      {
        id: "im_qianhou", term: "g1s1",
        prompt: "【一上·前后鼻音】区分 an/ang、en/eng、in/ing 精准配对！",
        speak: "听清前鼻音和后鼻音，把汉字和正确拼音连起来！",
        pairs: [
          { left: "风", right: "fēng" }, { left: "云", right: "yún" }, { left: "星", right: "xīng" }, { left: "林", right: "lín" },
          { left: "明", right: "míng" }, { left: "天", right: "tiān" }, { left: "长", right: "cháng" }, { left: "心", right: "xīn" }
        ],
        hint: "风 fēng、星 xīng、明 míng、长 cháng 带 g 是后鼻音；云、林、天、心是前鼻音！"
      },
      {
        id: "im_fanyici", term: "g1s1",
        prompt: "【一上·反义词】把意思完全相反的一对字连起来！",
        speak: "找到意思相反的两个字，把它们配成一对！",
        pairs: [
          { left: "大", right: "小" }, { left: "上", right: "下" }, { left: "多", right: "少" }, { left: "开", right: "关" },
          { left: "东", right: "西" }, { left: "南", right: "北" }, { left: "正", right: "反" }, { left: "远", right: "近" },
          { left: "长", right: "短" }, { left: "高", right: "低" }
        ],
        hint: "大对小、上对下、东对西、远对近、长对短、高对低！"
      },
      {
        id: "im_zimi", term: "g1s1",
        prompt: "【一上·会意字谜】看看哪两个小字合起来变成新汉字！",
        speak: "看看左边的部件合在一起，变成了右边哪个新字！",
        pairs: [
          { left: "日 + 月", right: "明" }, { left: "人 + 木", right: "休" }, { left: "小 + 土", right: "尘" }, { left: "田 + 力", right: "男" },
          { left: "小 + 大", right: "尖" }, { left: "木 + 木", right: "林" }, { left: "人 + 人", right: "从" }, { left: "一 + 火", right: "灭" }
        ],
        hint: "日月明，人木休，小土尘，小大尖，双木林，二人从，一火灭！"
      },
      {
        id: "im_chunxia", term: "g1s2",
        prompt: "【一下1单元·春夏秋冬】把季节现象和动词连起来！",
        speak: "春风吹、夏雨落、秋霜降、冬雪飘，快来配对！",
        pairs: [
          { left: "春风", right: "吹" }, { left: "夏雨", right: "落" }, { left: "秋霜", right: "降" }, { left: "冬雪", right: "飘" },
          { left: "池草", right: "青" }, { left: "山花", right: "红" }, { left: "鱼出", right: "水" }, { left: "鸟入", right: "林" }
        ],
        hint: "春风吹、夏雨落、秋霜降、冬雪飘；池草青、山花红、鱼出水、鸟入林！"
      },
      {
        id: "im_xingshi", term: "g1s2",
        prompt: "【一下1单元·姓氏歌】把拆字口诀和对应的姓氏连起来！",
        speak: "木子李，弓长张，把拆字口诀和姓氏连起来！",
        pairs: [
          { left: "木 + 子", right: "李" }, { left: "弓 + 长", right: "张" }, { left: "口 + 天", right: "吴" }, { left: "言 + 午", right: "许" },
          { left: "古 + 月", right: "胡" }, { left: "双 + 人", right: "徐" }, { left: "双 + 口", right: "吕" }, { left: "草头", right: "黄" }
        ],
        hint: "木子李，弓长张，古月胡，口天吴，双人徐，言午许，双口吕！"
      },
      {
        id: "im_qingzi", term: "g1s2",
        prompt: "【一下1单元·小青蛙】青字家族形声字偏旁大配对！",
        speak: "看清不同偏旁的青字分别表示什么意思，连一连！",
        pairs: [
          { left: "晴（日字旁）", right: "太阳大晴天" }, { left: "清（三点水）", right: "河水真清澈" },
          { left: "请（言字旁）", right: "礼貌说请坐" }, { left: "情（竖心旁）", right: "开心好心情" },
          { left: "睛（目字旁）", right: "明亮大眼睛" }, { left: "蜻（虫字旁）", right: "空中飞蜻蜓" }
        ],
        hint: "日跟太阳有关，三点水跟水有关，言跟说话有关，竖心跟心情有关，目跟眼睛有关，虫跟昆虫有关！"
      },
      {
        id: "im_zimu", term: "g1s2",
        prompt: "【一下·汉语拼音字母表】把大写字母和对应小写字母连起来！",
        speak: "音序查字法必会！把大写字母和对应的小写字母连起来！",
        pairs: [
          { left: "A", right: "a" }, { left: "B", right: "b" }, { left: "D", right: "d" }, { left: "E", right: "e" },
          { left: "F", right: "f" }, { left: "G", right: "g" }, { left: "H", right: "h" }, { left: "M", right: "m" },
          { left: "N", right: "n" }, { left: "Q", right: "q" }, { left: "R", right: "r" }, { left: "T", right: "t" }
        ],
        hint: "特别注意易混字母：B-b、D-d、G-g、Q-q、R-r！"
      },
      {
        id: "im_liangci", term: "g1s2",
        prompt: "【一下·常用量词】把量词和它最搭配的事物连起来！",
        speak: "把量词和最合适的好朋友连起来！",
        pairs: [
          { left: "一棵", right: "大树" }, { left: "一匹", right: "白马" }, { left: "一册", right: "书本" }, { left: "一架", right: "飞机" },
          { left: "一支", right: "铅笔" }, { left: "一辆", right: "汽车" }, { left: "一条", right: "小鱼" }, { left: "一座", right: "石桥" },
          { left: "一朵", right: "鲜花" }, { left: "一面", right: "红旗" }
        ],
        hint: "一棵树、一匹马、一册书、一架飞机、一支笔、一辆车、一面旗！"
      },
      {
        id: "im_pianpang", term: "g1s2",
        prompt: "【一下5单元·偏旁归类】看看这些字和什么动作或动物有关！",
        speak: "动物儿歌和操场上！按偏旁意思把字词连起来！",
        pairs: [
          { left: "虫字旁（蜻蜓/蝴蝶）", right: "小昆虫" }, { left: "提手旁（拍/拔/打）", right: "用手做动作" },
          { left: "足字旁（跑/跳/踢）", right: "用脚做动作" }, { left: "口字旁（吃/叫/吹）", right: "用嘴做动作" },
          { left: "三点水（江/河/池）", right: "和水有关" }, { left: "木字旁（桃/柳/松）", right: "和树木有关" }
        ],
        hint: "偏旁藏着字的意思：虫是昆虫，扌用手，⻊用脚，口用嘴，氵和水有关，木和树有关！"
      },
      {
        id: "im_guduijin", term: "g1s2",
        prompt: "【一下5单元·古对今】把对韵歌里成对的词语连起来！",
        speak: "古对今，圆对方，严寒对酷暑，春暖对秋凉，快来连线！",
        pairs: [
          { left: "古", right: "今" }, { left: "圆", right: "方" }, { left: "严寒", right: "酷暑" }, { left: "春暖", right: "秋凉" },
          { left: "晨", right: "暮" }, { left: "和风", right: "细雨" }, { left: "朝霞", right: "夕阳" }, { left: "莺歌", right: "燕舞" }
        ],
        hint: "古对今，圆对方，严寒对酷暑，春暖对秋凉，和风对细雨，朝霞对夕阳！"
      },
      {
        id: "im_renzhi", term: "g1s2",
        prompt: "【一下5单元·人之初与歇后语】把上下句连完整！",
        speak: "人之初，性本善，把经典名句上下句连起来！",
        pairs: [
          { left: "人之初", right: "性本善" }, { left: "性相近", right: "习相远" },
          { left: "玉不琢", right: "不成器" }, { left: "人不学", right: "不知义" },
          { left: "小葱拌豆腐", right: "一清(青)二白" }, { left: "芝麻开花", right: "节节高" }
        ],
        hint: "玉不琢不成器，人不学不知义；小葱拌豆腐——一清二白；芝麻开花——节节高！"
      }
    ],

    /* ---------- 24 道统编版语文专项选择题（整体认读/jqx去两点/多音字/标点/日积月累） ---------- */
    cn_quiz: [
      // 整体认读音节 (zhengti)
      { id: "cq1",  term: "g1s1", tag: "zhengti", badge: "整体认读音节", expr: "找出「整体认读音节」", prompt: "【一上拼音】下面 4 个音节中，哪一个是整体认读音节（不用拼直接读）？", speak: "下面四个音节中，哪一个是整体认读音节？", choices: ["zhi", "ba", "ma", "da"], answer: "zhi", hint: "zhi、chi、shi、ri、zi、ci、si 都是整体认读音节！" },
      { id: "cq2",  term: "g1s1", tag: "zhengti", badge: "整体认读音节", expr: "找出「整体认读音节」", prompt: "【一上拼音】下面哪一个属于 16 个整体认读音节？", speak: "下面哪一个是整体认读音节？", choices: ["yuan", "kan", "man", "fan"], answer: "yuan", hint: "ye、yue、yuan、yin、yun、ying 都是整体认读音节！" },
      { id: "cq3",  term: "g1s1", tag: "zhengti", badge: "整体认读音节", expr: "找出「整体认读音节」", prompt: "【一上拼音】「月亮」的「月」读音 yue 是整体认读音节，下面哪个也是？", speak: "下面四个音节中，哪一个也是整体认读音节？", choices: ["ying", "qing", "ming", "ting"], answer: "ying", hint: "ying（老鹰的鹰）是整体认读音节，其余三个是声母+韵母拼出来的！" },
      { id: "cq4",  term: "g1s1", tag: "zhengti", badge: "整体认读音节", expr: "找出「不是」整体认读的", prompt: "【一上拼音】火眼金睛！哪一个「不是」整体认读音节？", speak: "下面哪一个不是整体认读音节？", choices: ["hua", "yi", "wu", "yu"], answer: "hua", hint: "yi、wu、yu 都是整体认读音节，hua 是三拼音节 h-u-a！" },

      // j q x 遇 ü 去两点 (jqx)
      { id: "cq5",  term: "g1s1", tag: "jqx", badge: "拼音规则", expr: "j + ǘ  ➔  ?", prompt: "【一上拼音】小 ü 见到 j q x 要脱帽！j 和 ǘ 拼在一起怎么写？", speak: "j和ǘ拼在一起应该怎么写？", choices: ["jú", "jǘ", "jí", "jǚ"], answer: "jú", hint: "顺口溜：小 ü 见了 j q x，擦掉眼泪笑嘻嘻，所以写成 jú！" },
      { id: "cq6",  term: "g1s1", tag: "jqx", badge: "拼音规则", expr: "q + ǜ  ➔  ?", prompt: "【一上拼音】「去」字的拼音由 q 和 ǜ 组成，正确写法是？", speak: "去的拼音由q和ǜ组成，正确写法是哪个？", choices: ["qù", "qǜ", "qì", "pù"], answer: "qù", hint: "q 遇到 ü 要去掉上面的两点，写成 qù！" },
      { id: "cq7",  term: "g1s1", tag: "jqx", badge: "拼音规则", expr: "x + ǚ  ➔  ?", prompt: "【一上拼音】「许多」的「许」由 x 和 ǚ 拼成，正确写法是？", speak: "许多的许，拼音正确写法是哪个？", choices: ["xǔ", "xǚ", "xǐ", "sǔ"], answer: "xǔ", hint: "小 ü 见到 x 去掉两点，写作 xǔ！" },
      { id: "cq8",  term: "g1s1", tag: "jqx", badge: "拼音规则", expr: "n + ǚ  ➔  ?", prompt: "【一上拼音】陷阱题！「女生」的「女」由 n 和 ǚ 拼成，两点要去掉吗？", speak: "女生的女由n和ǚ拼成，正确写法是哪个？", choices: ["nǚ", "nǔ", "lǚ", "nǐ"], answer: "nǚ", hint: "只有 j q x y 会让 ü 去两点！n 和 l 后面必须保留两点，写成 nǚ！" },

      // 上册日积月累 (jilei)
      { id: "cq9",  term: "g1s1", tag: "jilei", badge: "日积月累", expr: "一年之计在于（ ? ）", prompt: "【一上语文园地】补全名言：一年之计在于（ ），一日之计在于晨。", speak: "一年之计在于什么，一日之计在于晨？", choices: ["春", "夏", "秋", "冬"], answer: "春", hint: "春天是一年的开始：一年之计在于春，一日之计在于晨！" },
      { id: "cq10", term: "g1s1", tag: "jilei", badge: "日积月累", expr: "种瓜得瓜，种豆得（ ? ）", prompt: "【一上语文园地】补全谚语：种瓜得瓜，种豆得（ ）。", speak: "种瓜得瓜，种豆得什么？", choices: ["豆", "花", "米", "草"], answer: "豆", hint: "付出什么收获什么：种瓜得瓜，种豆得豆！" },
      { id: "cq11", term: "g1s1", tag: "jilei", badge: "日积月累", expr: "千里之行，始于（ ? ）", prompt: "【一上语文园地】补全名言：千里之行，始于（ ）。", speak: "千里之行，始于什么？", choices: ["足下", "手下", "明天", "山顶"], answer: "足下", hint: "走再远的路也要从脚下第一步开始：千里之行，始于足下！" },
      { id: "cq12", term: "g1s1", tag: "jilei", badge: "课文常识", expr: "《雪地里的小画家》", prompt: "【一上课文】雪地里的小画家，小鸡在雪地上画了什么？", speak: "雪地里的小画家，小鸡画了什么？", choices: ["竹叶", "梅花", "枫叶", "月牙"], answer: "竹叶", hint: "小鸡画竹叶，小狗画梅花，小鸭画枫叶，小马画月牙！" },
      { id: "cq13", term: "g1s2", tag: "jilei", badge: "课文常识", expr: "《要下雨了》", prompt: "【一下课文】要下雨了，燕子为什么飞得很低？", speak: "要下雨了，燕子为什么飞得很低？", choices: ["捉虫子", "找妈妈", "晒太阳", "睡午觉"], answer: "捉虫子", hint: "空气潮湿虫子翅膀沾了小水珠飞不高，燕子正忙着低飞捉虫子呢！" },

      // 一下高频多音字 (duoyin)
      { id: "cq14", term: "g1s2", tag: "duoyin", badge: "多音字", expr: "听音「乐」", prompt: "【一下多音字】「我喜欢听音乐」里的「乐」读什么音？", speak: "我喜欢听音乐，这里的乐读什么音？", choices: ["yuè", "lè", "yào", "luò"], answer: "yuè", hint: "表示声音歌曲读 yuè（音乐、乐曲），表示开心读 lè（快乐）！" },
      { id: "cq15", term: "g1s2", tag: "duoyin", badge: "多音字", expr: "「只」有一棵树", prompt: "【一下多音字】「这里只有一棵树」里的「只」读第几声？", speak: "这里只有一棵树，这里的只怎么读？", choices: ["zhǐ（第三声）", "zhī（第一声）", "zǐ", "zī"], answer: "zhǐ（第三声）", hint: "表示“仅仅、只有”读 zhǐ；量词“一只鸟”读 zhī！" },
      { id: "cq16", term: "g1s2", tag: "duoyin", badge: "多音字", expr: "「种」树", prompt: "【一下多音字】「春天去种树」里的「种」读什么音？", speak: "春天去种树，这里的种怎么读？", choices: ["zhòng（种植）", "zhǒng（种子）", "zòng", "zhōng"], answer: "zhòng（种植）", hint: "表示动作“栽种”读 zhòng（种树）；表示东西“种子”读 zhǒng！" },
      { id: "cq17", term: "g1s2", tag: "duoyin", badge: "多音字", expr: "睡「觉」", prompt: "【一下多音字】「晚上早点睡觉」里的「觉」读什么音？", speak: "晚上早点睡觉，这里的觉读什么音？", choices: ["jiào", "jué", "jiǎo", "jào"], answer: "jiào", hint: "“睡觉、午觉”读 jiào；“觉得、感觉”读 jué！" },
      { id: "cq18", term: "g1s2", tag: "duoyin", badge: "多音字", expr: "有「空」来玩", prompt: "【一下多音字】「周末有空来玩」里的「空」读什么音？", speak: "周末有空来玩，这里的空读什么音？", choices: ["kòng（第四声）", "kōng（第一声）", "kǒng", "gòng"], answer: "kòng（第四声）", hint: "表示空闲时间读 kòng（有空、空地）；天空、空气读 kōng！" },
      { id: "cq19", term: "g1s2", tag: "duoyin", badge: "多音字", expr: "飞「得」真高", prompt: "【一下多音字】「我得回家写作业了」里的「得」读什么音？", speak: "我得回家写作业了，这里的得怎么读？", choices: ["děi（必须）", "de（轻声）", "dé（得到）", "dē"], answer: "děi（必须）", hint: "表示“必须、需要”读 děi；得到读 dé；跑得快读轻声 de！" },

      // 一下标点符号 (biaodian)
      { id: "cq20", term: "g1s2", tag: "biaodian", badge: "标点符号", expr: "小鸟飞得真高呀（ ? ）", prompt: "【一下语文园地】带有「真……呀」感叹语气，句尾应该填什么标点？", speak: "小鸟飞得真高呀，句尾应该填什么标点？", choices: ["！（感叹号）", "？（问号）", "，（逗号）", "。（句号）"], answer: "！（感叹号）", hint: "看到「真……呀、多么……啊」强烈赞叹的句子，句尾用感叹号！" },
      { id: "cq21", term: "g1s2", tag: "biaodian", badge: "标点符号", expr: "你的铅笔在哪里呢（ ? ）", prompt: "【一下语文园地】在向别人提问，句尾应该填什么标点？", speak: "你的铅笔在哪里呢，句尾应该填什么标点？", choices: ["？（问号）", "。（句号）", "！（感叹号）", "，（逗号）"], answer: "？（问号）", hint: "提出问题、带「吗、呢、哪里、什么」的句子，句尾用问号 ？" },
      { id: "cq22", term: "g1s2", tag: "biaodian", badge: "标点符号", expr: "春天来了，花儿开了（ ? ）", prompt: "【一下语文园地】平平淡淡说完一件事，句尾应该填什么标点？", speak: "春天来了，花儿开了，句尾应该填什么标点？", choices: ["。（句号）", "？（问号）", "！（感叹号）", "、（顿号）"], answer: "。（句号）", hint: "把一件事情完整说完的陈述句，句尾用圆圆的句号 。" },
      { id: "cq23", term: "g1s2", tag: "biaodian", badge: "标点符号", expr: "今天会下雨吗（ ? ）", prompt: "【一下语文园地】「今天会下雨吗」句尾应该加什么标点？", speak: "今天会下雨吗，句尾加什么标点？", choices: ["？（问号）", "。（句号）", "！（感叹号）", "，（逗号）"], answer: "？（问号）", hint: "句尾有疑问词「吗」，一定用问号 ？" },
      { id: "cq24", term: "g1s2", tag: "biaodian", badge: "标点符号", expr: "这朵荷花多美啊（ ? ）", prompt: "【一下语文园地】「这朵荷花多美啊」句尾应该加什么标点？", speak: "这朵荷花多美啊，句尾加什么标点？", choices: ["！（感叹号）", "？（问号）", "。（句号）", "，（逗号）"], answer: "！（感叹号）", hint: "夸赞荷花「多美啊」，用感叹号 ！ 表达开心和赞美！" }
    ],

    /* ---------- 11 首统编版一年级上下册必背古诗全覆盖 ---------- */
    poem_chain: [
      { id: "pc1",  term: "g1s1", title: "《咏鹅》", author: "唐·骆宾王", prompt: "按顺序点击汉字，串出《咏鹅》名句！", speak: "咏鹅，唐，骆宾王。鹅鹅鹅，曲项向天歌。请串出下一句：白毛浮绿水。", prevLine: "鹅，鹅，鹅，曲项向天歌。", targetLine: "白毛浮绿水", targetPinyin: ["bái", "máo", "fú", "lǜ", "shuǐ"], distractors: ["红", "掌"], fullSpeak: "白毛浮绿水，红掌拨清波。", hint: "白色的羽毛浮在绿水上：白、毛、浮、绿、水！" },
      { id: "pc2",  term: "g1s1", title: "《画》", author: "唐·王维", prompt: "按顺序串出《画》的第一句！", speak: "画，唐，王维。请按顺序串出：远看山有色。", prevLine: "猜谜古诗：画里的山水不会动哦～", targetLine: "远看山有色", targetPinyin: ["yuǎn", "kàn", "shān", "yǒu", "sè"], distractors: ["近", "水"], fullSpeak: "远看山有色，近听水无声。", hint: "远远看山有颜色：远、看、山、有、色！" },
      { id: "pc3",  term: "g1s1", title: "《江南》", author: "汉乐府", prompt: "【一上必背】按顺序串出《江南》经典诗句！", speak: "江南，汉乐府。江南可采莲，莲叶何田田。请串出下一句：鱼戏莲叶间。", prevLine: "江南可采莲，莲叶何田田。", targetLine: "鱼戏莲叶间", targetPinyin: ["yú", "xì", "lián", "yè", "jiān"], distractors: ["东", "西"], fullSpeak: "江南可采莲，莲叶何田田。鱼戏莲叶间。", hint: "小鱼在莲叶之间玩耍：鱼、戏、莲、叶、间！" },
      { id: "pc4",  term: "g1s1", title: "《悯农》", author: "唐·李绅", prompt: "珍惜粮食！按顺序串出下一句诗：", speak: "悯农，唐，李绅。谁知盘中餐，请串出下一句：粒粒皆辛苦。", prevLine: "谁知盘中餐，", targetLine: "粒粒皆辛苦", targetPinyin: ["lì", "lì", "jiē", "xīn", "kǔ"], distractors: ["禾", "土"], fullSpeak: "谁知盘中餐，粒粒皆辛苦。", hint: "每一粒米都很辛苦：粒、粒、皆、辛、苦！" },
      { id: "pc5",  term: "g1s1", title: "《古朗月行》", author: "唐·李白", prompt: "把月亮诗句串成甜甜的糖葫芦！", speak: "古朗月行，唐，李白。小时不识月，请串出下一句：呼作白玉盘。", prevLine: "小时不识月，", targetLine: "呼作白玉盘", targetPinyin: ["hū", "zuò", "bái", "yù", "pán"], distractors: ["青", "云"], fullSpeak: "小时不识月，呼作白玉盘。", hint: "把它叫做白玉盘：呼、作、白、玉、盘！" },
      { id: "pc6",  term: "g1s1", title: "《风》", author: "唐·李峤", prompt: "一阵清风吹过！按顺序串出这句诗：", speak: "风，唐，李峤。解落三秋叶，请串出下一句：能开二月花。", prevLine: "解落三秋叶，", targetLine: "能开二月花", targetPinyin: ["néng", "kāi", "èr", "yuè", "huā"], distractors: ["三", "风"], fullSpeak: "解落三秋叶，能开二月花。", hint: "能够吹开二月的鲜花：能、开、二、月、花！" },
      { id: "pc7",  term: "g1s2", title: "《春晓》", author: "唐·孟浩然", prompt: "【一下必背】串出春天的第一句诗！", speak: "春晓，唐，孟浩然。春眠不觉晓，请串出下一句：处处闻啼鸟。", prevLine: "春眠不觉晓，", targetLine: "处处闻啼鸟", targetPinyin: ["chù", "chù", "wén", "tí", "niǎo"], distractors: ["花", "风"], fullSpeak: "春眠不觉晓，处处闻啼鸟。", hint: "到处都能听见小鸟叫：处、处、闻、啼、鸟！" },
      { id: "pc8",  term: "g1s2", title: "《静夜思》", author: "唐·李白", prompt: "【一下必背】把李白的名句串出来！", speak: "静夜思，唐，李白。床前明月光，请串出下一句：疑是地上霜。", prevLine: "床前明月光，", targetLine: "疑是地上霜", targetPinyin: ["yí", "shì", "dì", "shàng", "shuāng"], distractors: ["头", "乡"], fullSpeak: "床前明月光，疑是地上霜。", hint: "好像地上铺了一层白霜：疑、是、地、上、霜！" },
      { id: "pc9",  term: "g1s2", title: "《寻隐者不遇》", author: "唐·贾岛", prompt: "【一下必背】松树下问童子，串出这句诗：", speak: "寻隐者不遇，唐，贾岛。松下问童子，请串出下一句：言师采药去。", prevLine: "松下问童子，", targetLine: "言师采药去", targetPinyin: ["yán", "shī", "cǎi", "yào", "qù"], distractors: ["山", "云"], fullSpeak: "松下问童子，言师采药去。", hint: "童子说师父采药去了：言、师、采、药、去！" },
      { id: "pc10", term: "g1s2", title: "《池上》", author: "唐·白居易", prompt: "【一下6单元必背】小娃偷采白莲，串出这句诗：", speak: "池上，唐，白居易。小娃撑小艇，请串出下一句：偷采白莲回。", prevLine: "小娃撑小艇，", targetLine: "偷采白莲回", targetPinyin: ["tōu", "cǎi", "bái", "lián", "huí"], distractors: ["浮", "萍"], fullSpeak: "小娃撑小艇，偷采白莲回。", hint: "悄悄采了白莲回来：偷、采、白、莲、回！" },
      { id: "pc11", term: "g1s2", title: "《小池》", author: "宋·杨万里", prompt: "【一下6单元必背】夏天的荷塘！串出这句名诗：", speak: "小池，宋，杨万里。小荷才露尖尖角，请串出下一句：早有蜻蜓立上头。", prevLine: "小荷才露尖尖角，", targetLine: "早有蜻蜓立上头", targetPinyin: ["zǎo", "yǒu", "qīng", "tíng", "lì", "shàng", "tóu"], distractors: ["风", "水"], fullSpeak: "小荷才露尖尖角，早有蜻蜓立上头。", hint: "早就有小蜻蜓站在荷花尖上了：早、有、蜻、蜓、立、上、头！" }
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
