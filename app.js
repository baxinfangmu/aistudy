/**
 * 点亮小雪人 · 一年级寒假快乐闯关 (app.js)
 * ------------------------------------------------------------------
 * 模块结构：
 * 1. 雪人部位定义与音频反馈引擎 (SoundFX)
 * 2. 第二步 · localStorage 本地存储底座 (StorageManager)
 * 3. 第三步 · 冀教版数学 & 统编版语文题库 (QUESTION_BANK)
 * 4. 第四步 · 雪球填空 / 图形拼图判定逻辑 + 点亮雪人动画 (App)
 */

(function () {
  "use strict";

  /* ==========================================================================
     1. 常量配置：小雪人 8 个可点亮部位 & 每日目标
     ========================================================================== */
  const DAILY_GOAL_SECONDS = 15 * 60; // 每天 15 分钟
  const DAILY_TASK_TARGET = 3;        // 每个任务栏每天推荐完成 3 题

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

  const CATEGORY_META = {
    math_calc:   { title: "雪球填空 · 算一算", subject: "冀教版数学" },
    math_puzzle: { title: "图形拼图 · 找规律", subject: "冀教版数学" },
    cn_pinyin:   { title: "雪球拼读 · 拼音识字", subject: "统编版语文" },
    cn_poem:     { title: "飞雪对诗 · 古诗闯关", subject: "统编版语文" }
  };

  /* ==========================================================================
     2. 轻量 Web Audio 音效合成（无需外部音频文件，离线可用）
     ========================================================================== */
  const SoundFX = {
    ctx: null,
    enabled: true,

    ensureCtx() {
      if (!this.enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    playTone(freq, duration, type = "sine", delay = 0, volume = 0.14) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    correct() {
      this.playTone(523.25, 0.14, "triangle", 0, 0.15);
      this.playTone(659.25, 0.16, "triangle", 0.09, 0.16);
      this.playTone(783.99, 0.28, "triangle", 0.18, 0.18);
    },

    lightUp() {
      this.playTone(587.33, 0.15, "sine", 0, 0.14);
      this.playTone(783.99, 0.15, "sine", 0.08, 0.15);
      this.playTone(987.77, 0.18, "sine", 0.16, 0.16);
      this.playTone(1174.66, 0.35, "triangle", 0.24, 0.18);
    },

    wrong() {
      this.playTone(260, 0.15, "sine", 0, 0.12);
      this.playTone(220, 0.2, "sine", 0.11, 0.10);
    },

    tap() {
      this.playTone(460, 0.07, "sine", 0, 0.08);
    }
  };

  /* ==========================================================================
     第二步 · 写底座：localStorage 本地存储管理器 (StorageManager)
     专门记录：孩子每天收集的雪花数、打卡天数、15分钟学习计时、雪人点亮状态
     ========================================================================== */
  const StorageManager = {
    STORAGE_KEY: "snowman_winter_study_v1",

    getTodayKey(offsetDays = 0) {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    },

    createEmptyDayRecord() {
      return {
        snowflakes: 0,
        answered: 0,
        correct: 0,
        studySeconds: 0,
        tasksCompleted: {
          math_calc: 0,
          math_puzzle: 0,
          cn_pinyin: 0,
          cn_poem: 0
        },
        checkedIn: false
      };
    },

    createDefaultState() {
      const today = this.getTodayKey();
      return {
        version: 1,
        totalSnowflakes: 0,
        checkInDates: [],
        dailyHistory: {
          [today]: this.createEmptyDayRecord()
        },
        snowman: {
          litParts: [],
          completedSnowmen: 0,
          lastLitPart: null
        },
        settings: {
          soundEnabled: true,
          termFilter: "all" // 'all' | 'g1s1' | 'g1s2'
        }
      };
    },

    load() {
      const fallback = this.createDefaultState();
      try {
        const raw = window.localStorage.getItem(this.STORAGE_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        const state = {
          ...fallback,
          ...parsed,
          snowman: {
            ...fallback.snowman,
            ...(parsed.snowman || {}),
            litParts: Array.isArray(parsed.snowman?.litParts) ? parsed.snowman.litParts : []
          },
          settings: {
            ...fallback.settings,
            ...(parsed.settings || {})
          },
          checkInDates: Array.isArray(parsed.checkInDates) ? parsed.checkInDates : [],
          dailyHistory: parsed.dailyHistory && typeof parsed.dailyHistory === "object"
            ? parsed.dailyHistory
            : fallback.dailyHistory
        };
        this.ensureTodayRecord(state);
        return state;
      } catch (err) {
        console.warn("读取 localStorage 失败，使用默认进度：", err);
        return fallback;
      }
    },

    save(state) {
      try {
        window.localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        console.warn("保存 localStorage 失败：", err);
      }
    },

    ensureTodayRecord(state) {
      const today = this.getTodayKey();
      if (!state.dailyHistory[today]) {
        state.dailyHistory[today] = this.createEmptyDayRecord();
      } else {
        const rec = state.dailyHistory[today];
        rec.tasksCompleted = {
          math_calc: 0,
          math_puzzle: 0,
          cn_pinyin: 0,
          cn_poem: 0,
          ...(rec.tasksCompleted || {})
        };
      }
      return state.dailyHistory[today];
    },

    recordCheckIn(state) {
      const today = this.getTodayKey();
      const rec = this.ensureTodayRecord(state);
      rec.checkedIn = true;
      if (!state.checkInDates.includes(today)) {
        state.checkInDates.push(today);
        state.checkInDates.sort();
      }
    },

    getStreakDays(state) {
      const set = new Set(state.checkInDates);
      const today = this.getTodayKey(0);
      const yesterday = this.getTodayKey(-1);

      let startOffset = null;
      if (set.has(today)) {
        startOffset = 0;
      } else if (set.has(yesterday)) {
        startOffset = -1;
      } else {
        return 0;
      }

      let streak = 0;
      let offset = startOffset;
      while (set.has(this.getTodayKey(offset))) {
        streak += 1;
        offset -= 1;
      }
      return streak;
    },

    addSnowflakeAndProgress(state, category, isCorrect) {
      const rec = this.ensureTodayRecord(state);
      rec.answered += 1;
      if (isCorrect) {
        rec.correct += 1;
        rec.snowflakes += 1;
        state.totalSnowflakes += 1;
        if (rec.tasksCompleted[category] !== undefined) {
          rec.tasksCompleted[category] += 1;
        }
        this.recordCheckIn(state);
      }
      this.save(state);
    },

    lightUpNextPart(state) {
      const nextPart = SNOWMAN_PARTS.find((p) => !state.snowman.litParts.includes(p.id));
      if (!nextPart) {
        return { newlyLit: null, justFinishedAll: false };
      }
      state.snowman.litParts.push(nextPart.id);
      state.snowman.lastLitPart = nextPart.id;
      const justFinishedAll = state.snowman.litParts.length === SNOWMAN_PARTS.length;
      if (justFinishedAll) {
        state.snowman.completedSnowmen += 1;
      }
      this.save(state);
      return { newlyLit: nextPart, justFinishedAll };
    },

    startNextSnowman(state) {
      state.snowman.litParts = [];
      state.snowman.lastLitPart = null;
      this.save(state);
    },

    addStudySecond(state) {
      const rec = this.ensureTodayRecord(state);
      rec.studySeconds += 1;
      // 每 5 秒落盘一次，减少频繁 IO
      if (rec.studySeconds % 5 === 0) {
        this.save(state);
      }
      return rec.studySeconds;
    },

    resetAll() {
      const fresh = this.createDefaultState();
      this.save(fresh);
      return fresh;
    }
  };

  /* ==========================================================================
     第三步 · 灌题库：冀教版数学（10以内加减法、找规律、图形）
                     & 统编版语文（拼音、识字、古诗）
     同时涵盖：g1s1（一年级上学期复习）与 g1s2（一年级下学期预习）
     ========================================================================== */
  const QUESTION_BANK = {
    /* -------------------- 1. 冀教版数学：雪球填空（加减法） -------------------- */
    math_calc: [
      // 一年级上学期复习：10以内加减法 & 未知数 & 连加连减
      {
        id: "mc1",
        term: "g1s1",
        engine: "snowball",
        prompt: "算一算，把正确的雪球填进去！",
        parts: ["3", "+", "4", "=", "__BLANK__"],
        visualDots: { a: 3, op: "+", b: 4 },
        choices: ["6", "7", "8", "9"],
        answer: "7",
        hint: "先数 3 颗蓝雪点，再接着数 4 颗：4、5、6、7！"
      },
      {
        id: "mc2",
        term: "g1s1",
        engine: "snowball",
        prompt: "小雪人堆雪球，算算一共有几个？",
        parts: ["2", "+", "6", "=", "__BLANK__"],
        visualDots: { a: 2, op: "+", b: 6 },
        choices: ["7", "8", "9", "5"],
        answer: "8",
        hint: "把大的数 6 记在心里，再往后数 2 个：7、8！"
      },
      {
        id: "mc3",
        term: "g1s1",
        engine: "snowball",
        prompt: "凑成 10 啦！算一算等于几？",
        parts: ["5", "+", "5", "=", "__BLANK__"],
        visualDots: { a: 5, op: "+", b: 5 },
        choices: ["8", "9", "10", "11"],
        answer: "10",
        hint: "左手 5 根手指加上右手 5 根手指，一共是 10！"
      },
      {
        id: "mc4",
        term: "g1s1",
        engine: "snowball",
        prompt: "有 9 个雪球，化掉了 3 个，还剩几个？",
        parts: ["9", "-", "3", "=", "__BLANK__"],
        visualDots: { a: 9, op: "-", b: 3 },
        choices: ["5", "6", "7", "4"],
        answer: "6",
        hint: "从 9 倒着数 3 个：8、7、6！"
      },
      {
        id: "mc5",
        term: "g1s1",
        engine: "snowball",
        prompt: "想一想，10 减去 4 等于几？",
        parts: ["10", "-", "4", "=", "__BLANK__"],
        visualDots: { a: 10, op: "-", b: 4 },
        choices: ["5", "6", "7", "8"],
        answer: "6",
        hint: "想一想：4 和几能凑成 10？四六凑成十，所以是 6！"
      },
      {
        id: "mc6",
        term: "g1s1",
        engine: "snowball",
        prompt: "帮雪球找朋友：4 加几等于 9？",
        parts: ["4", "+", "__BLANK__", "=", "9"],
        visualDots: null,
        choices: ["4", "5", "6", "3"],
        answer: "5",
        hint: "从 4 往后数到 9：5、6、7、8、9，一共数了 5 个！"
      },
      {
        id: "mc7",
        term: "g1s1",
        engine: "snowball",
        prompt: "算一算连加法：从左到右慢慢算！",
        parts: ["2", "+", "3", "+", "4", "=", "__BLANK__"],
        visualDots: null,
        choices: ["8", "9", "10", "7"],
        answer: "9",
        hint: "先算 2 + 3 = 5，再算 5 + 4 = 9！"
      },
      {
        id: "mc8",
        term: "g1s1",
        engine: "snowball",
        prompt: "算一算连减法：还剩多少个雪球？",
        parts: ["8", "-", "2", "-", "3", "=", "__BLANK__"],
        visualDots: null,
        choices: ["2", "3", "4", "5"],
        answer: "3",
        hint: "先算 8 - 2 = 6，再算 6 - 3 = 3！"
      },
      // 一年级下学期预习：20以内进位加法 & 退位减法 & 整十数
      {
        id: "mc9",
        term: "g1s2",
        engine: "snowball",
        prompt: "【下册预习】用凑十法算一算！",
        parts: ["9", "+", "3", "=", "__BLANK__"],
        visualDots: null,
        choices: ["11", "12", "13", "14"],
        answer: "12",
        hint: "9 差 1 凑成 10，把 3 分成 1 和 2：10 + 2 = 12！"
      },
      {
        id: "mc10",
        term: "g1s2",
        engine: "snowball",
        prompt: "【下册预习】用凑十法算一算！",
        parts: ["8", "+", "5", "=", "__BLANK__"],
        visualDots: null,
        choices: ["12", "13", "14", "15"],
        answer: "13",
        hint: "8 差 2 凑成 10，把 5 分成 2 和 3：10 + 3 = 13！"
      },
      {
        id: "mc11",
        term: "g1s2",
        engine: "snowball",
        prompt: "【下册预习】破十法算减法：12 减 4 等于几？",
        parts: ["12", "-", "4", "=", "__BLANK__"],
        visualDots: null,
        choices: ["7", "8", "9", "6"],
        answer: "8",
        hint: "把 12 分成 10 和 2，先算 10 - 4 = 6，再算 6 + 2 = 8！"
      },
      {
        id: "mc12",
        term: "g1s2",
        engine: "snowball",
        prompt: "【下册预习】15 减去 8 等于几？",
        parts: ["15", "-", "8", "=", "__BLANK__"],
        visualDots: null,
        choices: ["6", "7", "8", "9"],
        answer: "7",
        hint: "想加算减：8 + 7 = 15，所以 15 - 8 = 7！"
      }
    ],

    /* -------------------- 2. 冀教版数学：图形拼图与找规律 -------------------- */
    math_puzzle: [
      // 一年级上学期复习：探索乐园·找规律
      {
        id: "mp1",
        term: "g1s1",
        engine: "puzzle_pattern",
        prompt: "找规律拼图：虚线框里应该放哪个图形？",
        sequence: ["🔴", "🔵", "🔴", "🔵", "🔴", "__SLOT__"],
        choices: [
          { value: "🔵", label: "蓝色圆" },
          { value: "🔴", label: "红色圆" },
          { value: "🟡", label: "黄色圆" },
          { value: "🔺", label: "三角形" }
        ],
        answer: "🔵",
        hint: "红圆、蓝圆一个隔一个排列，红圆后面是蓝圆！"
      },
      {
        id: "mp2",
        term: "g1s1",
        engine: "puzzle_pattern",
        prompt: "找规律：三个一组排排队，下一个是谁？",
        sequence: ["⭐", "🔺", "🔵", "⭐", "🔺", "__SLOT__"],
        choices: [
          { value: "⭐", label: "小星星" },
          { value: "🔺", label: "三角形" },
          { value: "🔵", label: "蓝色圆" },
          { value: "🟩", label: "正方形" }
        ],
        answer: "🔵",
        hint: "规律是「星星、三角、蓝圆」反复出现哦！"
      },
      {
        id: "mp3",
        term: "g1s1",
        engine: "puzzle_pattern",
        prompt: "冬天果盘找规律，缺了哪一个水果？",
        sequence: ["🍎", "🍐", "🍐", "🍎", "🍐", "__SLOT__"],
        choices: [
          { value: "🍎", label: "红苹果" },
          { value: "🍐", label: "小黄梨" },
          { value: "🍊", label: "小橘子" },
          { value: "🍓", label: "红草莓" }
        ],
        answer: "🍐",
        hint: "1 个苹果配 2 个梨，所以后面还要放 1 个梨！"
      },
      {
        id: "mp4",
        term: "g1s1",
        engine: "puzzle_pattern",
        prompt: "数字小火车找规律：每次多 2，最后填几？",
        sequence: ["2", "4", "6", "8", "__SLOT__"],
        choices: [
          { value: "9", label: "数字 9" },
          { value: "10", label: "数字 10" },
          { value: "11", label: "数字 11" },
          { value: "12", label: "数字 12" }
        ],
        answer: "10",
        hint: "2 → 4 → 6 → 8，每次加上 2，8 + 2 = 10！"
      },
      {
        id: "mp5",
        term: "g1s1",
        engine: "puzzle_pattern",
        prompt: "数字小雪梯倒着数：每次少 2，空格填几？",
        sequence: ["9", "7", "5", "__SLOT__", "1"],
        choices: [
          { value: "4", label: "数字 4" },
          { value: "3", label: "数字 3" },
          { value: "2", label: "数字 2" },
          { value: "6", label: "数字 6" }
        ],
        answer: "3",
        hint: "9 减 2 得 7，7 减 2 得 5，5 减 2 得 3！"
      },
      {
        id: "mp6",
        term: "g1s1",
        engine: "puzzle_pattern",
        prompt: "认识立体图形：哪一个滚来滚去最圆滑，像小皮球？",
        sequence: ["📦", "🥫", "🏀", "👉", "__SLOT__"],
        choices: [
          { value: "球", label: "球体" },
          { value: "正方体", label: "正方体" },
          { value: "长方体", label: "长方体" },
          { value: "圆柱", label: "圆柱体" }
        ],
        answer: "球",
        hint: "篮球圆溜溜的，往哪个方向都能滚动，它是「球」！"
      },
      // 一年级下学期预习：平面图形拼组（真正可拼合的 SVG 图形拼图！）
      {
        id: "mp7",
        term: "g1s2",
        engine: "puzzle_geo",
        geoType: "square_from_triangles",
        prompt: "【下册图形拼图】把缺失的拼块补上，拼成一个完整的正方形！",
        choices: [
          { value: "tri_br", label: "右下直角三角形", icon: "◢" },
          { value: "circle", label: "圆形", icon: "●" },
          { value: "rect", label: "长方形", icon: "▬" },
          { value: "star", label: "五角星", icon: "★" }
        ],
        answer: "tri_br",
        hint: "两个完全一样的直角三角形，斜边对在一起就能拼成正方形！"
      },
      {
        id: "mp8",
        term: "g1s2",
        engine: "puzzle_geo",
        geoType: "rect_from_squares",
        prompt: "【下册图形拼图】左边有一个正方形，再拼一个什么图形变成大长方形？",
        choices: [
          { value: "square_r", label: "同样大的正方形", icon: "■" },
          { value: "circle", label: "圆形", icon: "●" },
          { value: "tri_up", label: "小三角形", icon: "▲" },
          { value: "diamond", label: "菱形", icon: "◆" }
        ],
        answer: "square_r",
        hint: "两个一样大的正方形并排拼在一起，就是一个长方形！"
      },
      {
        id: "mp9",
        term: "g1s2",
        engine: "puzzle_geo",
        geoType: "house_roof",
        prompt: "【下册图形拼图】给雪地小屋拼上屋顶，需要哪一块图形？",
        choices: [
          { value: "tri_roof", label: "三角形屋顶", icon: "▲" },
          { value: "circle", label: "圆形", icon: "●" },
          { value: "square", label: "正方形", icon: "■" },
          { value: "oval", label: "椭圆形", icon: "⬭" }
        ],
        answer: "tri_roof",
        hint: "看虚线轮廓有三个尖尖的角，它是三角形哦！"
      },
      {
        id: "mp10",
        term: "g1s2",
        engine: "puzzle_geo",
        geoType: "circle_from_halves",
        prompt: "【下册图形拼图】把缺失的另一半补上，拼成一个圆圆的雪球！",
        choices: [
          { value: "semi_r", label: "右半圆", icon: "◗" },
          { value: "square", label: "正方形", icon: "■" },
          { value: "tri_up", label: "三角形", icon: "▲" },
          { value: "rect", label: "长方形", icon: "▬" }
        ],
        answer: "semi_r",
        hint: "左半圆加上右半圆，就能拼成一个完整的圆！"
      }
    ],

    /* -------------------- 3. 统编版语文：拼音与识字 -------------------- */
    cn_pinyin: [
      // 一年级上学期复习：拼音拼读、识字、反义词
      {
        id: "cp1",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "拼一拼，找出正确的汉字雪球！",
        displayTop: "x + uě",
        clue: "冬天从天上飘下来白白的是：",
        choices: ["雪", "云", "雨", "风"],
        answer: "雪",
        hint: "x 和 uě 拼读成 xuě（雪花的雪）！"
      },
      {
        id: "cp2",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "看汉字，选出它正确的拼音雪球！",
        displayTop: "鸟",
        clue: "树枝上唱歌的小「鸟」怎么拼？",
        choices: ["niǎo", "nǎo", "liǎo", "mǎo"],
        answer: "niǎo",
        hint: "声母是鼻音 n，三拼音节 n-i-ǎo → niǎo！"
      },
      {
        id: "cp3",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "看汉字，选出正确的整体认读音节！",
        displayTop: "云",
        clue: "蓝天上的白「云」怎么拼？",
        choices: ["yún", "yǘn", "wún", "yóng"],
        answer: "yún",
        hint: "y 和 ü 相拼时要去掉两点，读作 yún！"
      },
      {
        id: "cp4",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "看汉字选拼音，注意翘舌音哦！",
        displayTop: "水",
        clue: "小河里的清「水」怎么拼？",
        choices: ["shuǐ", "suǐ", "shǔi", "xuǐ"],
        answer: "shuǐ",
        hint: "声母是翘舌音 sh，声调标在最后一个韵母 i 上：shuǐ！"
      },
      {
        id: "cp5",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "反义词对对碰：和「大」意思相反的是？",
        displayTop: "大 ↔ ？",
        clue: "大象很「大」，蚂蚁很（  ）",
        choices: ["小", "多", "上", "长"],
        answer: "小",
        hint: "大对小，多对少，上对下！"
      },
      {
        id: "cp6",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "反义词对对碰：和「东」意思相反的是？",
        displayTop: "东 ↔ ？",
        clue: "太阳从「东」边升起，从（  ）边落下",
        choices: ["西", "南", "北", "中"],
        answer: "西",
        hint: "东对西，南对北！"
      },
      {
        id: "cp7",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "猜字谜识字：两个「木」站在一起是什么字？",
        displayTop: "木 + 木 = ？",
        clue: "树木成片叫树（  ）",
        choices: ["林", "森", "本", "休"],
        answer: "林",
        hint: "双木成林，三木成森！"
      },
      {
        id: "cp8",
        term: "g1s1",
        engine: "snowball_cn",
        prompt: "猜字谜识字：「日」和「月」合在一起是什么字？",
        displayTop: "日 + 月 = ？",
        clue: "太阳和月亮一起发出光亮，非常（  ）亮",
        choices: ["明", "早", "星", "晚"],
        answer: "明",
        hint: "日月明，鱼羊鲜，小土尘，小大尖！"
      },
      // 一年级下学期预习：统编版一下《小青蛙》偏旁辨析 & 量词
      {
        id: "cp9",
        term: "g1s2",
        engine: "snowball_cn",
        prompt: "【下册预习·青字家族】有太阳的天气叫「？天」",
        displayTop: "日 + 青 = ？",
        clue: "河水清清天气（  ），小小青蛙大眼睛",
        choices: ["晴", "清", "睛", "请"],
        answer: "晴",
        hint: "晴天和太阳有关，所以是日字旁的「晴」！"
      },
      {
        id: "cp10",
        term: "g1s2",
        engine: "snowball_cn",
        prompt: "【下册预习·青字家族】小青蛙的大眼「？」，选哪个字？",
        displayTop: "目 + 青 = ？",
        clue: "看东西要用眼睛，选带「目」字旁的字！",
        choices: ["睛", "晴", "清", "情"],
        answer: "睛",
        hint: "目字旁和眼睛有关，所以是「睛」！"
      },
      {
        id: "cp11",
        term: "g1s2",
        engine: "snowball_cn",
        prompt: "【下册预习·春夏秋冬】选出正确的季节词语！",
        displayTop: "春风吹，冬（ ）飘",
        clue: "冬天里飘下来的是什么？",
        choices: ["雪", "花", "雨", "草"],
        answer: "雪",
        hint: "统编版一下第一课：春风吹、夏雨落、秋霜降、冬雪飘！"
      },
      {
        id: "cp12",
        term: "g1s2",
        engine: "snowball_cn",
        prompt: "【下册预习·量词】填上最合适的量词雪球！",
        displayTop: "一（ ）花",
        clue: "花园里开了一（  ）红红的小花",
        choices: ["朵", "头", "只", "本"],
        answer: "朵",
        hint: "一朵花、一头牛、一只鸟、一本书！"
      }
    ],

    /* -------------------- 4. 统编版语文：古诗小达人 -------------------- */
    cn_poem: [
      // 一年级上学期必背古诗
      {
        id: "po1",
        term: "g1s1",
        engine: "snowball_poem",
        title: "《咏鹅》",
        author: "唐 · 骆宾王",
        prompt: "把缺掉的诗句雪球放回去！",
        lineBefore: "白毛浮绿水，",
        lineTemplate: ["红", "掌", "拨", "清", "__BLANK__"],
        pinyinLine: "hóng zhǎng bō qīng bō",
        choices: ["波", "水", "风", "花"],
        answer: "波",
        hint: "读一读：红掌拨清波（bō）！"
      },
      {
        id: "po2",
        term: "g1s1",
        engine: "snowball_poem",
        title: "《画》",
        author: "唐 · 王维",
        prompt: "把缺掉的诗句雪球放回去！",
        lineBefore: "远看山有色，",
        lineTemplate: ["近", "听", "__BLANK__", "无", "声"],
        pinyinLine: "jìn tīng shuǐ wú shēng",
        choices: ["水", "花", "鸟", "风"],
        answer: "水",
        hint: "远处看山有颜色，近处听水没有声音——近听水无声！"
      },
      {
        id: "po3",
        term: "g1s1",
        engine: "snowball_poem",
        title: "《悯农（其二）》",
        author: "唐 · 李绅",
        prompt: "把缺掉的诗句雪球放回去！",
        lineBefore: "锄禾日当午，",
        lineTemplate: ["汗", "滴", "禾", "下", "__BLANK__"],
        pinyinLine: "hàn dī hé xià tǔ",
        choices: ["土", "水", "山", "田"],
        answer: "土",
        hint: "汗珠滴在禾苗下面的泥土里：汗滴禾下土！"
      },
      {
        id: "po4",
        term: "g1s1",
        engine: "snowball_poem",
        title: "《古朗月行》",
        author: "唐 · 李白",
        prompt: "把缺掉的诗句雪球放回去！",
        lineBefore: "小时不识月，",
        lineTemplate: ["呼", "作", "白", "玉", "__BLANK__"],
        pinyinLine: "hū zuò bái yù pán",
        choices: ["盘", "碗", "球", "灯"],
        answer: "盘",
        hint: "圆圆的月亮像白色的玉盘：呼作白玉盘！"
      },
      {
        id: "po5",
        term: "g1s1",
        engine: "snowball_poem",
        title: "《风》",
        author: "唐 · 李峤",
        prompt: "把缺掉的诗句雪球放回去！",
        lineBefore: "解落三秋叶，",
        lineTemplate: ["能", "开", "二", "月", "__BLANK__"],
        pinyinLine: "néng kāi èr yuè huā",
        choices: ["花", "草", "树", "叶"],
        answer: "花",
        hint: "风能吹落秋天的树叶，也能吹开二月的花朵！"
      },
      {
        id: "po6",
        term: "g1s1",
        engine: "snowball_poem",
        title: "《江南》",
        author: "汉乐府",
        prompt: "把缺掉的诗句雪球放回去！",
        lineBefore: "江南可采莲，",
        lineTemplate: ["莲", "__BLANK__", "何", "田", "田"],
        pinyinLine: "lián yè hé tián tián",
        choices: ["叶", "花", "子", "水"],
        answer: "叶",
        hint: "碧绿的荷叶茂盛的样子：莲叶何田田！"
      },
      // 一年级下学期预习古诗
      {
        id: "po7",
        term: "g1s2",
        engine: "snowball_poem",
        title: "《春晓》【下册预习】",
        author: "唐 · 孟浩然",
        prompt: "预习春天的古诗，补上缺少的汉字！",
        lineBefore: "春眠不觉晓，",
        lineTemplate: ["处", "处", "闻", "啼", "__BLANK__"],
        pinyinLine: "chù chù wén tí niǎo",
        choices: ["鸟", "虫", "风", "雨"],
        answer: "鸟",
        hint: "春天早上到处能听到小鸟叫：处处闻啼鸟！"
      },
      {
        id: "po8",
        term: "g1s2",
        engine: "snowball_poem",
        title: "《静夜思》【下册预习】",
        author: "唐 · 李白",
        prompt: "预习经典古诗，补上缺少的汉字！",
        lineBefore: "举头望明月，",
        lineTemplate: ["低", "头", "思", "故", "__BLANK__"],
        pinyinLine: "dī tóu sī gù xiāng",
        choices: ["乡", "家", "月", "霜"],
        answer: "乡",
        hint: "低着头思念自己的故乡：低头思故乡！"
      },
      {
        id: "po9",
        term: "g1s2",
        engine: "snowball_poem",
        title: "《赠汪伦》【下册预习】",
        author: "唐 · 李白",
        prompt: "预习古诗，补上缺少的汉字！",
        lineBefore: "桃花潭水深千尺，",
        lineTemplate: ["不", "及", "汪", "伦", "送", "我", "__BLANK__"],
        pinyinLine: "bù jí wāng lún sòng wǒ qíng",
        choices: ["情", "心", "行", "声"],
        answer: "情",
        hint: "形容朋友深厚的友情：不及汪伦送我情！"
      },
      {
        id: "po10",
        term: "g1s2",
        engine: "snowball_poem",
        title: "《寻隐者不遇》【下册预习】",
        author: "唐 · 贾岛",
        prompt: "预习古诗，补上缺少的汉字！",
        lineBefore: "松下问童子，",
        lineTemplate: ["言", "师", "采", "__BLANK__", "去"],
        pinyinLine: "yán shī cǎi yào qù",
        choices: ["药", "花", "果", "茶"],
        answer: "药",
        hint: "小童说师父上山采草药去了：言师采药去！"
      }
    ]
  };

  /* ==========================================================================
     第四步 · 加交互：主应用控制器（雪球填空、图形拼图、点亮雪人动画）
     ========================================================================== */
  const App = {
    state: null,
    timerId: null,
    session: {
      category: null,
      questions: [],
      index: 0,
      solvedCurrent: false,
      earnedSnow: 0,
      pendingCelebration: null
    },

    init() {
      this.state = StorageManager.load();
      SoundFX.enabled = this.state.settings.soundEnabled;

      this.cacheDom();
      this.spawnBackgroundSnow();
      this.renderPartsStrip();
      this.bindEvents();
      this.renderAll();
      this.startStudyTimer();
    },

    cacheDom() {
      this.dom = {
        todaySnow: document.getElementById("today-snowflakes"),
        totalSnow: document.getElementById("total-snowflakes"),
        streakDays: document.getElementById("streak-days"),
        timerText: document.getElementById("study-timer-text"),
        goalFill: document.getElementById("daily-goal-fill"),
        goalHint: document.getElementById("daily-goal-hint"),
        statSnowPill: document.getElementById("stat-snowflakes"),
        btnSound: document.getElementById("btn-sound-toggle"),
        btnParent: document.getElementById("btn-parent-modal"),

        snowmanSvg: document.getElementById("snowman-svg"),
        snowmanBadge: document.getElementById("snowman-badge"),
        snowmanBubble: document.getElementById("snowman-bubble"),
        sparkleBurst: document.getElementById("sparkle-burst"),
        litCount: document.getElementById("lit-count"),
        litTotal: document.getElementById("lit-total"),
        partsStrip: document.getElementById("parts-strip"),
        btnQuickStart: document.getElementById("btn-quick-start"),
        quickStartSub: document.getElementById("quick-start-sub"),
        btnNewSnowman: document.getElementById("btn-new-snowman"),

        termTabs: Array.from(document.querySelectorAll(".term-tab")),
        taskCards: Array.from(document.querySelectorAll(".task-card")),

        quizModal: document.getElementById("quiz-modal"),
        btnQuizClose: document.getElementById("btn-quiz-close"),
        quizTermBadge: document.getElementById("quiz-term-badge"),
        quizCategoryTitle: document.getElementById("quiz-category-title"),
        quizSessionSnow: document.getElementById("quiz-session-snow"),
        quizProgressDots: document.getElementById("quiz-progress-dots"),
        quizPrompt: document.getElementById("quiz-prompt"),
        quizStage: document.getElementById("quiz-stage"),
        quizFeedback: document.getElementById("quiz-feedback"),
        quizChoices: document.getElementById("quiz-choices"),
        btnQuizHint: document.getElementById("btn-quiz-hint"),
        btnQuizNext: document.getElementById("btn-quiz-next"),

        celebrationModal: document.getElementById("celebration-modal"),
        celebrationIcon: document.getElementById("celebration-icon"),
        celebrationTitle: document.getElementById("celebration-title"),
        celebrationDesc: document.getElementById("celebration-desc"),
        btnCelebrationContinue: document.getElementById("btn-celebration-continue"),
        btnCelebrationView: document.getElementById("btn-celebration-view"),

        parentModal: document.getElementById("parent-modal"),
        btnParentClose: document.getElementById("btn-parent-close"),
        pTotalSnow: document.getElementById("p-total-snow"),
        pTotalDays: document.getElementById("p-total-days"),
        pSnowmenDone: document.getElementById("p-snowmen-done"),
        pAccuracy: document.getElementById("p-accuracy"),
        checkinCalendar: document.getElementById("checkin-calendar"),
        btnResetData: document.getElementById("btn-reset-data")
      };
    },

    spawnBackgroundSnow() {
      const layer = document.getElementById("snowfall-layer");
      if (!layer) return;
      const count = 18;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const flake = document.createElement("span");
        flake.className = "bg-flake";
        const size = 4 + (i % 5) * 1.6;
        flake.style.width = `${size}px`;
        flake.style.height = `${size}px`;
        flake.style.left = `${(i * 5.7) % 100}%`;
        flake.style.animationDuration = `${7 + (i % 6) * 2.2}s`;
        flake.style.animationDelay = `-${(i * 1.3) % 10}s`;
        flake.style.setProperty("--drift", `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 10)}px`);
        frag.appendChild(flake);
      }
      layer.appendChild(frag);
    },

    renderPartsStrip() {
      this.dom.partsStrip.innerHTML = SNOWMAN_PARTS.map(
        (part) => `
          <div class="part-chip" data-chip-part="${part.id}" title="${part.name}">
            <span class="chip-emoji">${part.emoji}</span>
            <span>${part.shortName}</span>
          </div>
        `
      ).join("");
    },

    bindEvents() {
      // 音效开关
      this.dom.btnSound.addEventListener("click", () => {
        this.state.settings.soundEnabled = !this.state.settings.soundEnabled;
        SoundFX.enabled = this.state.settings.soundEnabled;
        StorageManager.save(this.state);
        this.renderHeader();
        if (SoundFX.enabled) SoundFX.tap();
      });

      // 家长/成长中心
      this.dom.btnParent.addEventListener("click", () => {
        SoundFX.tap();
        this.openParentModal();
      });
      this.dom.btnParentClose.addEventListener("click", () => this.dom.parentModal.classList.add("hidden"));
      this.dom.parentModal.addEventListener("click", (e) => {
        if (e.target === this.dom.parentModal) this.dom.parentModal.classList.add("hidden");
      });
      this.dom.btnResetData.addEventListener("click", () => {
        if (window.confirm("确定要清空所有本地雪花、打卡天数和雪人点亮记录吗？")) {
          this.state = StorageManager.resetAll();
          SoundFX.enabled = this.state.settings.soundEnabled;
          this.renderAll();
          this.openParentModal();
          this.showBubble("记录已重新开始，我们一起再堆小雪人吧！");
        }
      });

      // 点击雪人各部位互动
      SNOWMAN_PARTS.forEach((part) => {
        const el = document.getElementById(`part-${part.id}`);
        if (!el) return;
        const onInteract = () => {
          SoundFX.tap();
          el.classList.remove("wiggle");
          void el.offsetWidth;
          el.classList.add("wiggle");
          const isLit = this.state.snowman.litParts.includes(part.id);
          if (isLit) {
            this.showBubble(`「${part.name}」已经点亮啦！${part.praise}`);
          } else {
            this.showBubble(`答对题目，就能点亮我的「${part.name}」哦！`);
          }
        };
        el.addEventListener("click", onInteract);
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onInteract();
          }
        });
      });

      // 一键开始今日闯关（智能挑最需要完成的任务）
      this.dom.btnQuickStart.addEventListener("click", () => {
        SoundFX.tap();
        const rec = StorageManager.ensureTodayRecord(this.state);
        const categories = ["math_calc", "math_puzzle", "cn_pinyin", "cn_poem"];
        const nextCat = categories.find((c) => (rec.tasksCompleted[c] || 0) < DAILY_TASK_TARGET) || categories[0];
        this.startQuiz(nextCat);
      });

      // 堆下一个新雪人
      this.dom.btnNewSnowman.addEventListener("click", () => {
        SoundFX.lightUp();
        StorageManager.startNextSnowman(this.state);
        this.renderSnowman();
        this.showBubble("新雪人准备好啦！继续答题点亮它吧！");
      });

      // 学期筛选切换（全部 / 上册复习 / 下册预习）
      this.dom.termTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          SoundFX.tap();
          this.state.settings.termFilter = tab.dataset.term;
          StorageManager.save(this.state);
          this.renderTasks();
        });
      });

      // 每日任务卡片点击
      this.dom.taskCards.forEach((card) => {
        card.addEventListener("click", () => {
          SoundFX.tap();
          this.startQuiz(card.dataset.category);
        });
      });

      // 答题浮层按钮
      this.dom.btnQuizClose.addEventListener("click", () => this.closeQuiz());
      this.dom.btnQuizHint.addEventListener("click", () => {
        SoundFX.tap();
        const q = this.session.questions[this.session.index];
        if (!q) return;
        this.dom.quizFeedback.className = "quiz-feedback hint";
        this.dom.quizFeedback.textContent = `💡 ${q.hint}`;
      });
      this.dom.btnQuizNext.addEventListener("click", () => {
        SoundFX.tap();
        this.advanceQuestion();
      });

      // 点亮庆祝弹窗按钮
      this.dom.btnCelebrationContinue.addEventListener("click", () => {
        SoundFX.tap();
        this.dom.celebrationModal.classList.add("hidden");
        if (this.session.index + 1 < this.session.questions.length) {
          this.advanceQuestion();
        } else {
          this.closeQuiz();
        }
      });

      this.dom.btnCelebrationView.addEventListener("click", () => {
        SoundFX.tap();
        this.dom.celebrationModal.classList.add("hidden");
        this.closeQuiz();
      });
    },

    /* -------------------- 计时器（每日15分钟目标） -------------------- */
    startStudyTimer() {
      if (this.timerId) clearInterval(this.timerId);
      this.timerId = setInterval(() => {
        if (document.visibilityState !== "visible") return;
        const seconds = StorageManager.addStudySecond(this.state);
        this.renderTimer(seconds);
      }, 1000);
    },

    formatMMSS(totalSeconds) {
      const m = Math.floor(totalSeconds / 60);
      const s = totalSeconds % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    },

    /* -------------------- 全局视图渲染 -------------------- */
    renderAll() {
      this.renderHeader();
      this.renderSnowman();
      this.renderTasks();
    },

    renderHeader() {
      const rec = StorageManager.ensureTodayRecord(this.state);
      this.dom.todaySnow.textContent = String(rec.snowflakes);
      this.dom.totalSnow.textContent = String(this.state.totalSnowflakes);
      this.dom.streakDays.textContent = String(StorageManager.getStreakDays(this.state));
      this.dom.btnSound.textContent = this.state.settings.soundEnabled ? "🔊" : "🔇";
      this.renderTimer(rec.studySeconds);
    },

    renderTimer(seconds) {
      this.dom.timerText.textContent = this.formatMMSS(seconds);
      const pct = Math.min(100, Math.round((seconds / DAILY_GOAL_SECONDS) * 100));
      this.dom.goalFill.style.width = `${pct}%`;
      if (seconds >= DAILY_GOAL_SECONDS) {
        this.dom.goalHint.textContent = "🎉 太棒了！已完成今日 15 分钟寒假打卡目标！";
      } else {
        const remainMin = Math.max(1, Math.ceil((DAILY_GOAL_SECONDS - seconds) / 60));
        this.dom.goalHint.textContent = `距离今日15分钟目标还差约 ${remainMin} 分钟`;
      }
    },

    renderSnowman(justLitPartId = null) {
      const litParts = this.state.snowman.litParts;
      const litCount = litParts.length;
      const total = SNOWMAN_PARTS.length;
      const allLit = litCount >= total;

      this.dom.litCount.textContent = String(litCount);
      this.dom.litTotal.textContent = String(total);
      const currentNum = this.state.snowman.completedSnowmen + (allLit ? 0 : 1);
      this.dom.snowmanBadge.textContent = allLit
        ? `🌟 第 ${currentNum} 个雪人已满星`
        : `第 ${currentNum} 个小雪人`;

      SNOWMAN_PARTS.forEach((part) => {
        const svgEl = document.getElementById(`part-${part.id}`);
        const chipEl = this.dom.partsStrip.querySelector(`[data-chip-part="${part.id}"]`);
        const isLit = litParts.includes(part.id);

        if (svgEl) {
          svgEl.classList.toggle("is-lit", isLit);
          if (justLitPartId && part.id === justLitPartId) {
            svgEl.classList.remove("just-lit");
            void svgEl.offsetWidth;
            svgEl.classList.add("just-lit");
          }
        }
        if (chipEl) {
          chipEl.classList.toggle("is-lit", isLit);
        }
      });

      this.dom.btnNewSnowman.classList.toggle("hidden", !allLit);
      if (allLit) {
        this.dom.quickStartSub.textContent = "小雪人已全部点亮！还可以继续收集雪花哦";
      } else {
        const nextPart = SNOWMAN_PARTS.find((p) => !litParts.includes(p.id));
        this.dom.quickStartSub.textContent = `答对 1 题，点亮「${nextPart.name}」`;
      }
    },

    renderTasks() {
      const rec = StorageManager.ensureTodayRecord(this.state);
      const filter = this.state.settings.termFilter;

      this.dom.termTabs.forEach((tab) => {
        const active = tab.dataset.term === filter;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });

      Object.keys(CATEGORY_META).forEach((cat) => {
        const done = rec.tasksCompleted[cat] || 0;
        const pct = Math.min(100, Math.round((done / DAILY_TASK_TARGET) * 100));
        const barEl = document.getElementById(`bar-${cat}`);
        const countEl = document.getElementById(`count-${cat}`);
        const cardEl = document.querySelector(`.task-card[data-category="${cat}"]`);

        if (barEl) barEl.style.width = `${pct}%`;
        if (countEl) {
          countEl.textContent = done >= DAILY_TASK_TARGET
            ? `已完成 ${done} 题 ✓`
            : `今日 ${done}/${DAILY_TASK_TARGET}`;
        }
        if (cardEl) {
          cardEl.classList.toggle("is-done", done >= DAILY_TASK_TARGET);
        }
      });
    },

    showBubble(text) {
      this.dom.snowmanBubble.textContent = text;
      this.dom.snowmanBubble.style.transform = "scale(1.04)";
      setTimeout(() => {
        this.dom.snowmanBubble.style.transform = "scale(1)";
      }, 220);
    },

    /* -------------------- 点亮雪人星光特效 -------------------- */
    triggerSnowmanLightUpAnimation(partId, allLit) {
      this.renderSnowman(partId);

      // 爆发星光粒子
      const burst = this.dom.sparkleBurst;
      burst.innerHTML = "";
      const symbols = ["✨", "❄️", "⭐", "🌟", "💫"];
      for (let i = 0; i < 12; i++) {
        const sp = document.createElement("span");
        sp.className = "sparkle-particle";
        sp.textContent = symbols[i % symbols.length];
        const angle = (Math.PI * 2 * i) / 12;
        const dist = 62 + (i % 3) * 26;
        sp.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
        sp.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist)}px`);
        burst.appendChild(sp);
      }
      setTimeout(() => {
        burst.innerHTML = "";
      }, 1050);

      if (allLit) {
        this.dom.snowmanSvg.classList.remove("all-lit-dance");
        void this.dom.snowmanSvg.offsetWidth;
        this.dom.snowmanSvg.classList.add("all-lit-dance");
      }

      // 顶部雪花计数器弹跳
      this.dom.statSnowPill.classList.remove("bump");
      void this.dom.statSnowPill.offsetWidth;
      this.dom.statSnowPill.classList.add("bump");
    },

    /* -------------------- 闯关会话启动与渲染 -------------------- */
    pickSessionQuestions(category) {
      const pool = QUESTION_BANK[category] || [];
      const filter = this.state.settings.termFilter;
      let filtered = filter === "all" ? [...pool] : pool.filter((q) => q.term === filter);
      if (filtered.length === 0) filtered = [...pool];

      // 随机洗牌后取 3 题组成一次轻巧的 2~3 分钟小闯关
      for (let i = filtered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filtered[i], filtered[j]] = [filtered[j], filtered[i]];
      }
      return filtered.slice(0, Math.min(3, filtered.length));
    },

    startQuiz(category) {
      const questions = this.pickSessionQuestions(category);
      if (questions.length === 0) return;

      this.session = {
        category,
        questions,
        index: 0,
        solvedCurrent: false,
        earnedSnow: 0,
        pendingCelebration: null
      };

      this.dom.quizCategoryTitle.textContent = CATEGORY_META[category].title;
      this.dom.quizSessionSnow.textContent = "0";
      this.dom.quizModal.classList.remove("hidden");
      this.renderCurrentQuestion();
    },

    closeQuiz() {
      this.dom.quizModal.classList.add("hidden");
      this.renderAll();
    },

    renderProgressDots() {
      this.dom.quizProgressDots.innerHTML = this.session.questions
        .map((_, idx) => {
          const cls = idx < this.session.index
            ? "q-dot done"
            : idx === this.session.index
              ? "q-dot current"
              : "q-dot";
          return `<span class="${cls}"></span>`;
        })
        .join("");
    },

    renderCurrentQuestion() {
      const q = this.session.questions[this.session.index];
      if (!q) return;

      this.session.solvedCurrent = false;
      this.renderProgressDots();

      const isPreview = q.term === "g1s2";
      this.dom.quizTermBadge.textContent = isPreview ? "下册预习" : "上册复习";
      this.dom.quizTermBadge.className = isPreview ? "quiz-badge preview" : "quiz-badge";

      this.dom.quizPrompt.textContent = q.prompt;
      this.dom.quizFeedback.className = "quiz-feedback";
      this.dom.quizFeedback.textContent = "";
      this.dom.btnQuizNext.classList.add("hidden");

      // 按题型分发渲染引擎
      if (q.engine === "snowball") {
        this.renderSnowballMath(q);
      } else if (q.engine === "snowball_cn") {
        this.renderSnowballChinese(q);
      } else if (q.engine === "snowball_poem") {
        this.renderSnowballPoem(q);
      } else if (q.engine === "puzzle_pattern") {
        this.renderPatternPuzzle(q);
      } else if (q.engine === "puzzle_geo") {
        this.renderGeoPuzzle(q);
      }
    },

    /* ---------- 交互引擎 A：雪球填空（数学算式） ---------- */
    renderSnowballMath(q) {
      const eqHtml = q.parts
        .map((token) =>
          token === "__BLANK__"
            ? `<span class="snowball-slot" id="active-slot">?</span>`
            : `<span>${token}</span>`
        )
        .join("");

      let visualHtml = "";
      if (q.visualDots) {
        const makeDots = (n, symbol) =>
          `<div class="dot-group">${Array.from({ length: n }, () => `<span>${symbol}</span>`).join("")}</div>`;
        if (q.visualDots.op === "+") {
          visualHtml = `<div class="math-visual-dots">${makeDots(q.visualDots.a, "🔵")}<span>+</span>${makeDots(q.visualDots.b, "🟠")}</div>`;
        } else {
          const remain = q.visualDots.a - q.visualDots.b;
          const dots = [
            ...Array.from({ length: remain }, () => "<span>🔵</span>"),
            ...Array.from({ length: q.visualDots.b }, () => `<span style="opacity:0.32;text-decoration:line-through;">🔵</span>`)
          ].join("");
          visualHtml = `<div class="math-visual-dots"><div class="dot-group">${dots}</div></div>`;
        }
      }

      this.dom.quizStage.innerHTML = `<div class="snowball-equation">${eqHtml}</div>${visualHtml}`;
      this.renderSnowballChoices(q.choices, (choiceVal, btn) => this.judgeSnowballAnswer(q, choiceVal, btn));
    },

    /* ---------- 交互引擎 B：雪球填空（语文拼音识字） ---------- */
    renderSnowballChinese(q) {
      const displayWithSlot = q.displayTop.includes("？") || q.displayTop.includes("（ ）")
        ? q.displayTop
        : `${q.displayTop} → ?`;

      this.dom.quizStage.innerHTML = `
        <div class="pinyin-display">${displayWithSlot}</div>
        <div class="snowball-slot wide" id="active-slot">?</div>
        <div class="sub-clue">${q.clue}</div>
      `;
      this.renderSnowballChoices(q.choices, (choiceVal, btn) => this.judgeSnowballAnswer(q, choiceVal, btn));
    },

    /* ---------- 交互引擎 C：雪球填空（统编版古诗） ---------- */
    renderSnowballPoem(q) {
      const lineHtml = q.lineTemplate
        .map((ch) =>
          ch === "__BLANK__"
            ? `<span class="snowball-slot" id="active-slot">?</span>`
            : `<span>${ch}</span>`
        )
        .join("");

      this.dom.quizStage.innerHTML = `
        <div class="poem-card">
          <div class="poem-meta">${q.title} · ${q.author}</div>
          <div class="poem-line">${q.lineBefore}</div>
          <div class="poem-line">${lineHtml}</div>
          <div class="sub-clue">${q.pinyinLine}</div>
        </div>
      `;
      this.renderSnowballChoices(q.choices, (choiceVal, btn) => this.judgeSnowballAnswer(q, choiceVal, btn));
    },

    renderSnowballChoices(choices, onPick) {
      this.dom.quizChoices.className = "quiz-choices";
      this.dom.quizChoices.innerHTML = "";
      choices.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.textContent = item;
        btn.addEventListener("click", () => onPick(item, btn));
        this.dom.quizChoices.appendChild(btn);
      });
    },

    /* ---------- 雪球填空判定逻辑 ---------- */
    judgeSnowballAnswer(q, picked, btn) {
      if (this.session.solvedCurrent) return;
      const slot = document.getElementById("active-slot");

      if (picked === q.answer) {
        if (slot) {
          slot.textContent = picked;
          slot.classList.remove("filled-wrong");
          slot.classList.add("filled-correct");
        }
        btn.classList.add("is-correct");
        this.onAnswerCorrect(q);
      } else {
        SoundFX.wrong();
        StorageManager.addSnowflakeAndProgress(this.state, this.session.category, false);
        if (slot) {
          slot.textContent = picked;
          slot.classList.remove("filled-wrong");
          void slot.offsetWidth;
          slot.classList.add("filled-wrong");
        }
        btn.classList.remove("is-wrong");
        void btn.offsetWidth;
        btn.classList.add("is-wrong");
        this.dom.quizFeedback.className = "quiz-feedback retry";
        this.dom.quizFeedback.textContent = "差一点点，再试一颗雪球吧～";
      }
    },

    /* ---------- 交互引擎 D：找规律拼图 ---------- */
    renderPatternPuzzle(q) {
      const tilesHtml = q.sequence
        .map((item) =>
          item === "__SLOT__"
            ? `<div class="pattern-tile target-slot" id="puzzle-target-slot">?</div>`
            : `<div class="pattern-tile">${item}</div>`
        )
        .join("");

      this.dom.quizStage.innerHTML = `<div class="pattern-row">${tilesHtml}</div>`;
      this.dom.quizChoices.className = "quiz-choices";
      this.dom.quizChoices.innerHTML = "";

      q.choices.forEach((choice) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.innerHTML = `<span>${choice.value}</span><span class="choice-sub">${choice.label}</span>`;
        btn.addEventListener("click", () => this.judgePatternPuzzle(q, choice.value, btn));
        this.dom.quizChoices.appendChild(btn);
      });
    },

    judgePatternPuzzle(q, picked, btn) {
      if (this.session.solvedCurrent) return;
      const slot = document.getElementById("puzzle-target-slot");

      if (picked === q.answer) {
        if (slot) {
          slot.textContent = picked;
          slot.classList.remove("wrong");
          slot.classList.add("solved");
        }
        btn.classList.add("is-correct");
        this.onAnswerCorrect(q);
      } else {
        SoundFX.wrong();
        StorageManager.addSnowflakeAndProgress(this.state, this.session.category, false);
        if (slot) {
          slot.textContent = picked;
          slot.classList.remove("wrong");
          void slot.offsetWidth;
          slot.classList.add("wrong");
        }
        btn.classList.remove("is-wrong");
        void btn.offsetWidth;
        btn.classList.add("is-wrong");
        this.dom.quizFeedback.className = "quiz-feedback retry";
        this.dom.quizFeedback.textContent = "规律不太对哦，再观察一下前面的排列～";
      }
    },

    /* ---------- 交互引擎 E：SVG 几何图形拼图 ---------- */
    buildGeoPuzzleSvg(geoType, solved) {
      const missFill = solved ? "#2a9d6f" : "#fff5e8";
      const missStroke = solved ? "#1f7d57" : "#ff7a3d";
      const missDash = solved ? "" : 'stroke-dasharray="6 4"';
      const labelHtml = solved ? "" : `<text x="115" y="76" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>`;

      if (geoType === "square_from_triangles") {
        return `
          <svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="geo-puzzle-svg" viewBox="0 0 180 130">
            <polygon points="45,20 135,20 45,110" fill="#4fa8ff" stroke="#247fd1" stroke-width="2.5" />
            <polygon points="135,20 135,110 45,110" fill="${missFill}" stroke="${missStroke}" stroke-width="2.8" ${missDash} />
            ${solved ? "" : '<text x="108" y="88" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}
          </svg>
        `;
      }
      if (geoType === "rect_from_squares") {
        return `
          <svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="geo-puzzle-svg" viewBox="0 0 180 130">
            <rect x="26" y="33" width="64" height="64" rx="4" fill="#4fa8ff" stroke="#247fd1" stroke-width="2.5" />
            <rect x="90" y="33" width="64" height="64" rx="4" fill="${missFill}" stroke="${missStroke}" stroke-width="2.8" ${missDash} />
            ${solved ? "" : '<text x="122" y="73" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}
          </svg>
        `;
      }
      if (geoType === "house_roof") {
        return `
          <svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="geo-puzzle-svg" viewBox="0 0 180 130">
            <rect x="52" y="64" width="76" height="52" rx="4" fill="#ffd166" stroke="#d99a00" stroke-width="2.5" />
            <rect x="78" y="84" width="24" height="32" rx="3" fill="#ffffff" stroke="#d99a00" stroke-width="2" />
            <polygon points="90,14 40,64 140,64" fill="${solved ? "#e84855" : "#fff5e8"}" stroke="${solved ? "#c2303c" : "#ff7a3d"}" stroke-width="2.8" ${missDash} />
            ${solved ? "" : '<text x="90" y="52" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}
          </svg>
        `;
      }
      // circle_from_halves
      return `
        <svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="geo-puzzle-svg" viewBox="0 0 180 130">
          <path d="M90,20 A46,46 0 0,0 90,112 Z" fill="#4fa8ff" stroke="#247fd1" stroke-width="2.5" />
          <path d="M90,20 A46,46 0 0,1 90,112 Z" fill="${missFill}" stroke="${missStroke}" stroke-width="2.8" ${missDash} />
          ${labelHtml}
        </svg>
      `;
    },

    renderGeoPuzzle(q) {
      this.dom.quizStage.innerHTML = `
        <div class="geo-puzzle-board">
          ${this.buildGeoPuzzleSvg(q.geoType, false)}
          <div class="sub-clue">点击下方图形积木，拼进虚线空位！</div>
        </div>
      `;
      this.dom.quizChoices.className = "quiz-choices";
      this.dom.quizChoices.innerHTML = "";

      q.choices.forEach((choice) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.innerHTML = `<span>${choice.icon}</span><span class="choice-sub">${choice.label}</span>`;
        btn.addEventListener("click", () => this.judgeGeoPuzzle(q, choice.value, btn));
        this.dom.quizChoices.appendChild(btn);
      });
    },

    judgeGeoPuzzle(q, picked, btn) {
      if (this.session.solvedCurrent) return;
      if (picked === q.answer) {
        this.dom.quizStage.innerHTML = `
          <div class="geo-puzzle-board">
            ${this.buildGeoPuzzleSvg(q.geoType, true)}
            <div class="sub-clue" style="color:#1f8a5e;">✨ 严丝合缝，拼图成功！</div>
          </div>
        `;
        btn.classList.add("is-correct");
        this.onAnswerCorrect(q);
      } else {
        SoundFX.wrong();
        StorageManager.addSnowflakeAndProgress(this.state, this.session.category, false);
        const svg = document.getElementById("geo-puzzle-svg");
        if (svg) {
          svg.classList.remove("wrong");
          void svg.offsetWidth;
          svg.classList.add("wrong");
        }
        btn.classList.remove("is-wrong");
        void btn.offsetWidth;
        btn.classList.add("is-wrong");
        this.dom.quizFeedback.className = "quiz-feedback retry";
        this.dom.quizFeedback.textContent = "这块图形放不进去，再看看虚线轮廓的形状吧！";
      }
    },

    /* ---------- 统一答对处理：雪花 +1 & 触发点亮雪人部位动画 ---------- */
    onAnswerCorrect() {
      this.session.solvedCurrent = true;
      this.session.earnedSnow += 1;
      this.dom.quizSessionSnow.textContent = String(this.session.earnedSnow);

      // 禁用选项防止重复点击
      Array.from(this.dom.quizChoices.querySelectorAll("button")).forEach((b) => {
        b.disabled = true;
      });

      // 1. 写入 localStorage（雪花数、打卡天数、每日任务进度）
      StorageManager.addSnowflakeAndProgress(this.state, this.session.category, true);

      // 2. 点亮下一个雪人部位
      const { newlyLit, justFinishedAll } = StorageManager.lightUpNextPart(this.state);

      // 3. 更新主界面统计与雪人舞台点亮动画
      this.renderHeader();
      this.renderTasks();

      if (newlyLit) {
        SoundFX.lightUp();
        this.triggerSnowmanLightUpAnimation(newlyLit.id, justFinishedAll);
        this.showBubble(newlyLit.praise);

        this.dom.quizFeedback.className = "quiz-feedback success";
        this.dom.quizFeedback.textContent = `🎉 答对啦！雪花 +1，点亮了「${newlyLit.name}」！`;

        // 稍作停顿让孩子看清填好的雪球/拼图，再弹出点亮雪人庆祝卡
        setTimeout(() => {
          this.showCelebrationModal(newlyLit, justFinishedAll);
        }, 480);
      } else {
        SoundFX.correct();
        this.dom.quizFeedback.className = "quiz-feedback success";
        this.dom.quizFeedback.textContent = "🎉 答对啦！收集到 1 朵闪亮雪花 ❄️";
        this.dom.btnQuizNext.textContent =
          this.session.index + 1 < this.session.questions.length ? "下一题 →" : "完成本轮闯关 ✓";
        this.dom.btnQuizNext.classList.remove("hidden");
      }
    },

    showCelebrationModal(part, justFinishedAll) {
      const hasMore = this.session.index + 1 < this.session.questions.length;
      if (justFinishedAll) {
        this.dom.celebrationIcon.textContent = "☃️✨";
        this.dom.celebrationTitle.textContent = "整只小雪人全部点亮啦！";
        this.dom.celebrationDesc.textContent = `你点亮了最后的「${part.name}」，成功唤醒第 ${this.state.snowman.completedSnowmen} 个小雪人！`;
      } else {
        this.dom.celebrationIcon.textContent = part.emoji;
        this.dom.celebrationTitle.textContent = `点亮「${part.name}」！`;
        this.dom.celebrationDesc.textContent = `答对题目获得 1 朵雪花 ❄️，小雪人开心极了：${part.praise}`;
      }

      this.dom.btnCelebrationContinue.textContent = hasMore ? "继续下一题 →" : "完成本轮闯关 ✓";
      this.dom.celebrationModal.classList.remove("hidden");
    },

    advanceQuestion() {
      if (this.session.index + 1 < this.session.questions.length) {
        this.session.index += 1;
        this.renderCurrentQuestion();
      } else {
        this.closeQuiz();
      }
    },

    /* -------------------- 家长与成长记录弹窗 -------------------- */
    openParentModal() {
      const rec = StorageManager.ensureTodayRecord(this.state);
      this.dom.pTotalSnow.textContent = `${this.state.totalSnowflakes} ❄️`;
      this.dom.pTotalDays.textContent = `${this.state.checkInDates.length} 天`;
      this.dom.pSnowmenDone.textContent = `${this.state.snowman.completedSnowmen} 个`;

      const acc = rec.answered > 0 ? Math.round((rec.correct / rec.answered) * 100) : 100;
      this.dom.pAccuracy.textContent = `${acc}%`;

      // 渲染最近 7 天打卡日历
      const checkSet = new Set(this.state.checkInDates);
      const weekNames = ["日", "一", "二", "三", "四", "五", "六"];
      const items = [];
      for (let offset = -6; offset <= 0; offset++) {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        const key = StorageManager.getTodayKey(offset);
        const checked = checkSet.has(key);
        const isToday = offset === 0;
        items.push(`
          <div class="cal-day ${checked ? "checked" : ""} ${isToday ? "today" : ""}">
            <span>周${weekNames[d.getDay()]}</span>
            <span>${checked ? "❄️" : d.getDate()}</span>
          </div>
        `);
      }
      this.dom.checkinCalendar.innerHTML = items.join("");
      this.dom.parentModal.classList.remove("hidden");
    }
  };

  document.addEventListener("DOMContentLoaded", () => App.init());
})();
