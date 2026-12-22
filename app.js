/**
 * 星灵大冒险 · 一年级寒假 45 分钟精灵闯关 主控逻辑 (app.js)
 */
(function () {
  "use strict";

  const DATA = window.STARPET_DATA;
  const MATH_ENGINE = window.MathQuestionEngine;
  const LABS = window.VisualMathLabs;
  const PET_GFX = window.StarPetCanvas;

  /* ==========================================================================
     1. 音效与触感反馈（Web Audio + 轻震动）
     ========================================================================== */
  const SoundFX = {
    ctx: null,
    enabled: true,

    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    vibrate(ms = 12) {
      try { if (navigator.vibrate) navigator.vibrate(ms); } catch (err) {}
    },

    tone(freq, dur = 0.14, type = "sine", vol = 0.12, delay = 0) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    tap() { this.tone(540, 0.06, "triangle", 0.08); this.vibrate(8); },
    correct() {
      this.tone(523.25, 0.1, "triangle", 0.12, 0);
      this.tone(659.25, 0.12, "triangle", 0.13, 0.07);
      this.tone(783.99, 0.18, "sine", 0.14, 0.15);
      this.vibrate(15);
    },
    skillHit() {
      this.tone(420, 0.08, "sawtooth", 0.08, 0);
      this.tone(680, 0.12, "triangle", 0.12, 0.06);
      this.tone(920, 0.18, "sine", 0.13, 0.13);
      this.vibrate([15, 30, 18]);
    },
    wrong() {
      this.tone(260, 0.13, "sine", 0.1, 0);
      this.tone(215, 0.18, "sine", 0.09, 0.1);
      this.vibrate(25);
    },
    lightUp() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, "triangle", 0.12, i * 0.08));
      this.vibrate([18, 40, 24]);
    },
    evolve() {
      [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(f, 0.22, "sine", 0.13, i * 0.09));
      this.vibrate([20, 40, 20, 40, 30]);
    }
  };

  const VoiceSpeaker = {
    enabled: true,
    speak(text, force = false) {
      if (!text) return;
      if (!force && !this.enabled) return;
      if (!("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "zh-CN";
        utter.rate = 0.96;
        utter.pitch = 1.08;
        window.speechSynthesis.speak(utter);
      } catch (err) {}
    },
    stop() {
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch (err) {}
      }
    }
  };

  /* ==========================================================================
     2. 本地持久化存储（支持从旧版无缝迁移打卡与错题）
     ========================================================================== */
  const StorageManager = {
    KEY: "starpet_winter_study_v1",
    LEGACY_KEY: "snowman_winter_study_v2",

    getTodayKey(offsetDays = 0) {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },

    createDayRecord() {
      return { candies: 0, answered: 0, correct: 0, studySeconds: 0, eyeRestShown: 0, goal45Celebrated: false, checkedIn: false };
    },

    createDefault() {
      const today = this.getTodayKey();
      return {
        version: 1,
        candies: 10,
        totalCandies: 10,
        eggs: 1, // 见面礼 1 颗免费神秘精灵蛋，打开就能体验孵蛋！
        checkInDates: [],
        dailyHistory: { [today]: this.createDayRecord() },
        pets: {
          owned: ["fire_dino"],
          activeId: "fire_dino",
          expMap: { fire_dino: 0 }
        },
        adventure: {
          clearedDays: [],
          dailyProgress: {},
          selectedDay: 1
        },
        stats: {
          monstersDefeated: 0,
          bossWins: 0
        },
        wrongIds: [],
        wrongBank: {},
        visualCompleted: [],
        settings: {
          soundEnabled: true,
          voiceEnabled: true
        }
      };
    },

    load() {
      const def = this.createDefault();
      try {
        const raw = window.localStorage.getItem(this.KEY);
        if (raw) {
          const p = JSON.parse(raw);
          const merged = {
            ...def,
            ...p,
            pets: {
              owned: Array.isArray(p.pets?.owned) && p.pets.owned.length ? p.pets.owned : ["fire_dino"],
              activeId: p.pets?.activeId || "fire_dino",
              expMap: p.pets?.expMap && typeof p.pets.expMap === "object" ? p.pets.expMap : { fire_dino: 0 }
            },
            adventure: {
              clearedDays: Array.isArray(p.adventure?.clearedDays) ? p.adventure.clearedDays : [],
              dailyProgress: p.adventure?.dailyProgress && typeof p.adventure.dailyProgress === "object" ? p.adventure.dailyProgress : {},
              selectedDay: Number(p.adventure?.selectedDay || 1)
            },
            stats: {
              monstersDefeated: Number(p.stats?.monstersDefeated || 0),
              bossWins: Number(p.stats?.bossWins || 0)
            },
            wrongIds: Array.isArray(p.wrongIds) ? p.wrongIds : [],
            wrongBank: p.wrongBank && typeof p.wrongBank === "object" ? p.wrongBank : {},
            visualCompleted: Array.isArray(p.visualCompleted) ? p.visualCompleted : [],
            checkInDates: Array.isArray(p.checkInDates) ? p.checkInDates : [],
            dailyHistory: p.dailyHistory && typeof p.dailyHistory === "object" ? p.dailyHistory : def.dailyHistory,
            settings: { ...def.settings, ...(p.settings || {}) }
          };
          this.ensureToday(merged);
          return merged;
        }

        // 平滑迁移旧版打卡、错题与累计奖励
        const oldRaw = window.localStorage.getItem(this.LEGACY_KEY);
        if (oldRaw) {
          const old = JSON.parse(oldRaw);
          def.checkInDates = Array.isArray(old.checkInDates) ? old.checkInDates : [];
          def.candies = Math.max(10, Number(old.snowCoins || 10));
          def.totalCandies = Math.max(10, Number(old.totalSnowflakes || 10));
          def.wrongIds = Array.isArray(old.wrongIds) ? old.wrongIds : [];
          def.adventure.clearedDays = Array.isArray(old.adventure?.clearedDays) ? old.adventure.clearedDays : [];
          def.adventure.selectedDay = Number(old.adventure?.selectedDay || 1);
          def.stats.bossWins = Number(old.stats?.bossWins || 0);
        }
      } catch (err) {}
      this.ensureToday(def);
      this.save(def);
      return def;
    },

    ensureToday(state) {
      const today = this.getTodayKey();
      if (!state.dailyHistory[today]) state.dailyHistory[today] = this.createDayRecord();
      return state.dailyHistory[today];
    },

    save(state) {
      try { window.localStorage.setItem(this.KEY, JSON.stringify(state)); } catch (err) {}
    },

    reset() {
      try { window.localStorage.removeItem(this.KEY); } catch (err) {}
      const fresh = this.createDefault();
      this.save(fresh);
      return fresh;
    },

    getStreak(state) {
      const set = new Set(state.checkInDates || []);
      let streak = 0;
      const start = set.has(this.getTodayKey(0)) ? 0 : -1;
      for (let i = start; i >= -60; i--) {
        if (set.has(this.getTodayKey(i))) streak += 1;
        else break;
      }
      return streak;
    },

    markCheckedIn(state) {
      const today = this.getTodayKey();
      const rec = this.ensureToday(state);
      rec.checkedIn = true;
      if (!state.checkInDates.includes(today)) state.checkInDates.push(today);
    },

    awardCandies(state, amount, grantPetExp = true) {
      const rec = this.ensureToday(state);
      state.candies += amount;
      state.totalCandies += amount;
      rec.candies += amount;
      if (grantPetExp) {
        const aid = state.pets.activeId;
        state.pets.expMap[aid] = (state.pets.expMap[aid] || 0) + Math.max(1, Math.round(amount * 1.5));
      }
      this.markCheckedIn(state);
      this.save(state);
    },

    recordAnswer(state, qId, isCorrect, earned = 0, snapshot = null) {
      const rec = this.ensureToday(state);
      rec.answered += 1;
      if (!state.wrongBank || typeof state.wrongBank !== "object") state.wrongBank = {};
      if (isCorrect) {
        rec.correct += 1;
        state.wrongIds = state.wrongIds.filter((id) => id !== qId);
        if (qId && state.wrongBank[qId]) delete state.wrongBank[qId];
        if (earned > 0) this.awardCandies(state, earned, true);
      } else if (qId && !state.wrongIds.includes(qId)) {
        state.wrongIds.push(qId);
        if (snapshot && String(qId).startsWith("dyn_")) {
          state.wrongBank[qId] = snapshot;
          const keys = Object.keys(state.wrongBank);
          if (keys.length > 20) delete state.wrongBank[keys[0]];
        }
      }
      this.save(state);
    }
  };

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function getPetById(id) {
    return DATA.PET_CATALOG.find((p) => p.id === id) || DATA.PET_CATALOG[0];
  }

  function getPetStage(exp = 0) {
    if (exp >= DATA.PET_EVO_EXP[2]) return 2;
    if (exp >= DATA.PET_EVO_EXP[1]) return 1;
    return 0;
  }

  function getStageLabel(stage) {
    return ["Lv.1 幼年期", "Lv.2 成长期", "Lv.3 究极形态"][stage] || "Lv.1 幼年期";
  }

  function findQuestionById(id, wrongBank = null) {
    if (wrongBank && wrongBank[id]) return wrongBank[id];
    for (const mode of ["drag_puzzle", "ice_match", "cn_quiz", "poem_chain"]) {
      const found = (DATA.QUESTION_BANK[mode] || []).find((q) => q.id === id);
      if (found) return { mode, q: found };
    }
    return null;
  }

  /* ==========================================================================
     3. 主应用控制器 (App)
     ========================================================================== */
  const App = {
    state: null,
    activeTab: "adventure",
    pendingVisualTask: null,
    celebrationHandlers: { primary: null, secondary: null },
    session: {
      type: "daily_task",
      day: null,
      taskId: null,
      mode: "math_fight",
      title: "",
      items: [],
      index: 0,
      solvedCurrent: false,
      earnedCandies: 0,
      rewardBonus: 0,
      combo: 0,
      hp: 4,
      maxHp: 4,
      monsterKey: "slime_green",
      monsterName: ""
    },

    init() {
      this.state = StorageManager.load();
      SoundFX.enabled = this.state.settings.soundEnabled;
      VoiceSpeaker.enabled = this.state.settings.voiceEnabled;
      this.cacheDom();
      this.bindEvents();

      // 初始化 60fps Canvas 物理数学微课实验室
      LABS.init({
        canvas: this.dom.vlCanvas,
        controlsHost: this.dom.vlControls,
        captionHost: this.dom.vlCaption,
        formulaHost: this.dom.vlFormula,
        btnDemo: this.dom.btnVlDemo,
        btnReset: this.dom.btnVlReset,
        callbacks: {
          speak: (txt) => VoiceSpeaker.speak(txt),
          sfx: (name) => { if (SoundFX[name]) SoundFX[name](); }
        }
      });

      // 初始化 60fps Canvas 战斗舞台 & 精灵屋活场景草坪
      PET_GFX.BattleArena.init(this.dom.battleCanvas);
      PET_GFX.PetSanctuary.init(this.dom.sanctuaryCanvas, () => this.onTapSanctuary());

      this.renderAll();
      this.startStudyTimer();
    },

    cacheDom() {
      this.dom = {
        candyCoins: document.getElementById("candy-coins"),
        todayCandies: document.getElementById("today-candies"),
        streakDays: document.getElementById("streak-days"),
        studyTimerText: document.getElementById("study-timer-text"),
        dailyGoalFill: document.getElementById("daily-goal-fill"),
        dailyGoalHint: document.getElementById("daily-goal-hint"),
        btnVoiceToggle: document.getElementById("btn-voice-toggle"),
        btnSoundToggle: document.getElementById("btn-sound-toggle"),
        btnParentModal: document.getElementById("btn-parent-modal"),

        navBtns: Array.from(document.querySelectorAll(".nav-btn")),
        panels: {
          adventure: document.getElementById("panel-adventure"),
          visual: document.getElementById("panel-visual"),
          pets: document.getElementById("panel-pets")
        },

        // Tab 1
        buddyMiniCanvas: document.getElementById("buddy-mini-canvas"),
        buddyName: document.getElementById("buddy-name"),
        buddySkillTag: document.getElementById("buddy-skill-tag"),
        buddyQuote: document.getElementById("buddy-quote"),
        eggCountChip: document.getElementById("egg-count-chip"),
        btnQuickEgg: document.getElementById("btn-quick-egg"),
        btnDayPrev: document.getElementById("btn-day-prev"),
        btnDayNext: document.getElementById("btn-day-next"),
        heroZoneLabel: document.getElementById("hero-zone-label"),
        heroLevelTitle: document.getElementById("hero-level-title"),
        dayProgressText: document.getElementById("day-progress-text"),
        dayChecklistFill: document.getElementById("day-checklist-fill"),
        wrongCountBadge: document.getElementById("wrong-count-badge"),
        btnWrongBoss: document.getElementById("btn-wrong-boss"),
        btnPlayNextTask: document.getElementById("btn-play-next-task"),
        btnNextTaskLabel: document.getElementById("btn-next-task-label"),
        heroCtaReward: document.getElementById("hero-cta-reward"),
        dailyScheduleList: document.getElementById("daily-schedule-list"),
        mapClearedCount: document.getElementById("map-cleared-count"),
        adventureMapList: document.getElementById("adventure-map-list"),

        // Tab 2 Visual Labs
        vlDoneCount: document.getElementById("vl-done-count"),
        vlLessonTabs: document.getElementById("vl-lesson-tabs"),
        vlLessonTag: document.getElementById("vl-lesson-tag"),
        vlLessonName: document.getElementById("vl-lesson-name"),
        btnVlSpeak: document.getElementById("btn-vl-speak"),
        vlControls: document.getElementById("vl-explorer-controls"),
        vlCanvas: document.getElementById("vl-canvas"),
        btnVlDemo: document.getElementById("btn-vl-demo"),
        btnVlReset: document.getElementById("btn-vl-reset"),
        vlFormula: document.getElementById("vl-formula-box"),
        vlCaption: document.getElementById("vl-caption-box"),
        btnVlClaim: document.getElementById("btn-vl-claim"),
        vlPedagogy: document.getElementById("vl-pedagogy-text"),

        // Tab 3 Pet House
        activePetTitle: document.getElementById("active-pet-title"),
        activePetStage: document.getElementById("active-pet-stage"),
        pokedexCount: document.getElementById("pokedex-count"),
        petSpeechBubble: document.getElementById("pet-speech-bubble"),
        sanctuaryCanvas: document.getElementById("pet-sanctuary-canvas"),
        activePetSkillLabel: document.getElementById("active-pet-skill-label"),
        activePetExpText: document.getElementById("active-pet-exp-text"),
        activePetExpFill: document.getElementById("active-pet-exp-fill"),
        btnFeedActivePet: document.getElementById("btn-feed-active-pet"),
        btnOpenHatch: document.getElementById("btn-open-hatch"),
        hatchCostLabel: document.getElementById("hatch-cost-label"),
        btnOpenCert: document.getElementById("btn-open-cert"),
        pokedexGrid: document.getElementById("pokedex-grid"),
        medalsCount: document.getElementById("medals-count"),
        medalsGrid: document.getElementById("medals-grid"),

        // Quiz Modal
        quizModal: document.getElementById("quiz-modal"),
        btnQuizClose: document.getElementById("btn-quiz-close"),
        quizTermBadge: document.getElementById("quiz-term-badge"),
        quizCategoryTitle: document.getElementById("quiz-category-title"),
        quizSessionCandy: document.getElementById("quiz-session-candy"),
        battleCanvas: document.getElementById("battle-canvas"),
        quizProgressDots: document.getElementById("quiz-progress-dots"),
        comboPill: document.getElementById("combo-pill"),
        quizPrompt: document.getElementById("quiz-prompt"),
        btnQuizSpeak: document.getElementById("btn-quiz-speak"),
        quizStage: document.getElementById("quiz-stage"),
        quizFeedback: document.getElementById("quiz-feedback"),
        quizChoices: document.getElementById("quiz-choices"),
        btnQuizHint: document.getElementById("btn-quiz-hint"),
        btnQuizNext: document.getElementById("btn-quiz-next"),

        // Hatch Modal
        hatchModal: document.getElementById("hatch-modal"),
        hatchSubtitle: document.getElementById("hatch-subtitle"),
        eggEmoji: document.getElementById("egg-emoji"),
        hatchedPetCanvas: document.getElementById("hatched-pet-canvas"),
        hatchResult: document.getElementById("hatch-result"),
        btnCrackEgg: document.getElementById("btn-crack-egg"),
        btnCloseHatch: document.getElementById("btn-close-hatch"),

        // Cert Modal
        certModal: document.getElementById("cert-modal"),
        certRankBadge: document.getElementById("cert-rank-badge"),
        certBody: document.getElementById("cert-body"),
        certStatsGrid: document.getElementById("cert-stats-grid"),
        certMedalsRow: document.getElementById("cert-medals-row"),
        btnCloseCert: document.getElementById("btn-close-cert"),

        // Celebration Modal
        celebrationModal: document.getElementById("celebration-modal"),
        celIcon: document.getElementById("celebration-icon"),
        celTitle: document.getElementById("celebration-title"),
        celDesc: document.getElementById("celebration-desc"),
        btnCelPrimary: document.getElementById("btn-celebration-primary"),
        btnCelSecondary: document.getElementById("btn-celebration-secondary"),

        // Parent Modal
        parentModal: document.getElementById("parent-modal"),
        btnParentClose: document.getElementById("btn-parent-close"),
        pTotalCandy: document.getElementById("p-total-candy"),
        pTotalDays: document.getElementById("p-total-days"),
        pMapDone: document.getElementById("p-map-done"),
        pAccuracy: document.getElementById("p-accuracy"),
        pWrongNum: document.getElementById("p-wrong-num"),
        checkinCalendar: document.getElementById("checkin-calendar"),
        btnResetData: document.getElementById("btn-reset-data")
      };
    },

    bindEvents() {
      this.dom.navBtns.forEach((btn) => {
        btn.addEventListener("click", () => { SoundFX.tap(); this.switchTab(btn.dataset.tab); });
      });

      this.dom.btnSoundToggle.addEventListener("click", () => {
        this.state.settings.soundEnabled = !this.state.settings.soundEnabled;
        SoundFX.enabled = this.state.settings.soundEnabled;
        StorageManager.save(this.state);
        this.renderHeader();
        if (SoundFX.enabled) SoundFX.tap();
      });

      this.dom.btnVoiceToggle.addEventListener("click", () => {
        this.state.settings.voiceEnabled = !this.state.settings.voiceEnabled;
        VoiceSpeaker.enabled = this.state.settings.voiceEnabled;
        if (!VoiceSpeaker.enabled) VoiceSpeaker.stop();
        else VoiceSpeaker.speak("语音小助手已经打开啦！", true);
        StorageManager.save(this.state);
        this.renderHeader();
      });

      this.dom.btnParentModal.addEventListener("click", () => { SoundFX.tap(); this.openParentModal(); });
      this.dom.btnParentClose.addEventListener("click", () => this.dom.parentModal.classList.add("hidden"));
      this.dom.parentModal.addEventListener("click", (e) => { if (e.target === this.dom.parentModal) this.dom.parentModal.classList.add("hidden"); });
      this.dom.btnResetData.addEventListener("click", () => {
        if (!window.confirm("确定要清空所有本地学习记录和精灵图鉴重新开始吗？")) return;
        this.state = StorageManager.reset();
        this.dom.parentModal.classList.add("hidden");
        this.renderAll();
      });

      // Tab 1
      this.dom.btnQuickEgg.addEventListener("click", () => {
        SoundFX.tap();
        this.switchTab("pets");
        this.openHatchModal();
      });
      this.dom.btnDayPrev.addEventListener("click", () => {
        SoundFX.tap();
        this.state.adventure.selectedDay = Math.max(1, this.getSelectedDay() - 1);
        StorageManager.save(this.state);
        this.renderAdventure();
      });
      this.dom.btnDayNext.addEventListener("click", () => {
        SoundFX.tap();
        this.state.adventure.selectedDay = Math.min(this.getMaxUnlockedDay(), this.getSelectedDay() + 1);
        StorageManager.save(this.state);
        this.renderAdventure();
      });
      this.dom.btnPlayNextTask.addEventListener("click", () => {
        SoundFX.tap();
        const plan = this.getDayPlan(this.getSelectedDay());
        const doneIds = this.getDoneTasksForDay(plan.day);
        const nextTask = plan.tasks.find((t) => !doneIds.includes(t.id));
        if (nextTask) this.runDailyTask(plan, nextTask);
        else this.switchTab("pets");
      });
      this.dom.btnWrongBoss.addEventListener("click", () => {
        SoundFX.tap();
        this.startBossBattle({
          title: "错题大魔王清剿战",
          monsterKey: "boss_golem",
          monsterName: "错题岩石怪",
          term: "all",
          reward: 10,
          day: null,
          taskId: null
        });
      });

      // Tab 2 Visual Labs
      this.dom.btnVlDemo.addEventListener("click", () => { SoundFX.tap(); LABS.runDemo(); });
      this.dom.btnVlReset.addEventListener("click", () => { SoundFX.tap(); LABS.resetCurrent(); });
      this.dom.btnVlSpeak.addEventListener("click", () => {
        const txt = this.dom.vlCaption.textContent;
        if (txt) VoiceSpeaker.speak(txt, true);
      });
      this.dom.btnVlClaim.addEventListener("click", () => this.claimVisualLab());

      // Tab 3 Pets & Hatch & Cert
      this.dom.btnFeedActivePet.addEventListener("click", () => this.feedActivePet());
      this.dom.btnOpenHatch.addEventListener("click", () => { SoundFX.tap(); this.openHatchModal(); });
      this.dom.btnCloseHatch.addEventListener("click", () => this.dom.hatchModal.classList.add("hidden"));
      this.dom.btnCrackEgg.addEventListener("click", () => this.crackMysteryEgg());
      this.dom.btnOpenCert.addEventListener("click", () => { SoundFX.tap(); this.openCertModal(); });
      this.dom.btnCloseCert.addEventListener("click", () => this.dom.certModal.classList.add("hidden"));
      this.dom.certModal.addEventListener("click", (e) => { if (e.target === this.dom.certModal) this.dom.certModal.classList.add("hidden"); });

      // Quiz Modal
      this.dom.btnQuizClose.addEventListener("click", () => this.closeQuiz());
      this.dom.btnQuizSpeak.addEventListener("click", () => {
        const cur = this.session.items[this.session.index];
        if (cur && cur.q.speak) VoiceSpeaker.speak(cur.q.speak, true);
      });
      this.dom.btnQuizHint.addEventListener("click", () => {
        SoundFX.tap();
        const cur = this.session.items[this.session.index];
        if (!cur) return;
        this.dom.quizFeedback.className = "quiz-feedback hint";
        this.dom.quizFeedback.textContent = `💡 ${cur.q.hint}`;
        VoiceSpeaker.speak(cur.q.hint);
      });
      this.dom.btnQuizNext.addEventListener("click", () => { SoundFX.tap(); this.advanceQuestion(); });

      // Celebration
      this.dom.btnCelPrimary.addEventListener("click", () => {
        SoundFX.tap();
        this.dom.celebrationModal.classList.add("hidden");
        if (typeof this.celebrationHandlers.primary === "function") this.celebrationHandlers.primary();
      });
      this.dom.btnCelSecondary.addEventListener("click", () => {
        SoundFX.tap();
        this.dom.celebrationModal.classList.add("hidden");
        if (typeof this.celebrationHandlers.secondary === "function") this.celebrationHandlers.secondary();
      });
    },

    switchTab(tabName) {
      this.activeTab = tabName;
      this.dom.navBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
      Object.entries(this.dom.panels).forEach(([k, el]) => el.classList.toggle("active", k === tabName));
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (tabName === "visual") {
        setTimeout(() => LABS.resize(), 40);
      } else if (tabName === "pets") {
        setTimeout(() => { PET_GFX.PetSanctuary.resize(); this.renderPetHouse(); }, 40);
      }
    },

    renderAll() {
      this.renderHeader();
      this.renderAdventure();
      this.renderVisualLabTabs();
      this.renderPetHouse();
    },

    /* ==================== 顶部状态与 45 分钟护眼计时器 ==================== */
    renderHeader() {
      const todayRec = StorageManager.ensureToday(this.state);
      this.dom.candyCoins.textContent = String(this.state.candies);
      this.dom.todayCandies.textContent = String(todayRec.candies);
      this.dom.streakDays.textContent = String(StorageManager.getStreak(this.state));
      this.dom.studyTimerText.textContent = formatMMSS(todayRec.studySeconds);

      const pct = Math.min(100, Math.round((todayRec.studySeconds / DATA.DAILY_GOAL_SECONDS) * 100));
      this.dom.dailyGoalFill.style.width = `${pct}%`;
      const secIdx = Math.min(3, Math.floor(todayRec.studySeconds / DATA.EYE_REST_INTERVAL_SECONDS) + 1);
      const remMin = Math.max(0, Math.ceil((DATA.DAILY_GOAL_SECONDS - todayRec.studySeconds) / 60));
      this.dom.dailyGoalHint.textContent = remMin === 0
        ? "🎉 今日 45 分钟 3 节目标已达成！"
        : `第${secIdx}/3节 · 距45分目标还差${remMin}分钟`;

      this.dom.btnSoundToggle.classList.toggle("is-off", !SoundFX.enabled);
      this.dom.btnVoiceToggle.classList.toggle("is-off", !VoiceSpeaker.enabled);
    },

    startStudyTimer() {
      window.setInterval(() => {
        if (document.hidden) return;
        const rec = StorageManager.ensureToday(this.state);
        rec.studySeconds += 1;
        this.renderHeader();
        if (rec.studySeconds % 10 === 0) StorageManager.save(this.state);

        if (rec.studySeconds >= DATA.DAILY_GOAL_SECONDS && !rec.goal45Celebrated) {
          rec.goal45Celebrated = true;
          this.state.eggs += 1;
          StorageManager.awardCandies(this.state, 15, true);
          this.openCelebration({
            icon: "🏆",
            title: "达成每日 45 分钟满勤！",
            desc: "坚持学满 3 个 15 分钟！奖励 +15 🍬 星光糖果 + 1 颗神秘精灵蛋 🥚！让眼睛好好休息一下吧～",
            primaryLabel: "去精灵屋孵蛋！",
            onPrimary: () => { this.switchTab("pets"); this.openHatchModal(); }
          });
        } else if (
          rec.studySeconds > 0 &&
          rec.studySeconds < DATA.DAILY_GOAL_SECONDS &&
          rec.studySeconds % DATA.EYE_REST_INTERVAL_SECONDS === 0
        ) {
          const restBlock = Math.floor(rec.studySeconds / DATA.EYE_REST_INTERVAL_SECONDS);
          if (rec.eyeRestShown < restBlock) {
            rec.eyeRestShown = restBlock;
            StorageManager.save(this.state);
            this.openCelebration({
              icon: "👀",
              title: `第 ${restBlock} 节 15 分钟完成！护眼休息啦`,
              desc: "请起身看看窗外远处 2 分钟、喝口水、眨眨眼睛，回来继续下一节冒险哦！",
              primaryLabel: "我休息好啦，继续！"
            });
          }
        }
      }, 1000);
    },

    /* ==================== TAB 1: 21 天冒险计划 ==================== */
    getMaxUnlockedDay() {
      const cleared = this.state.adventure.clearedDays || [];
      const highest = cleared.length ? Math.max(...cleared) : 0;
      return Math.min(21, Math.max(1, highest + 1));
    },

    getSelectedDay() {
      return Math.max(1, Math.min(this.getMaxUnlockedDay(), this.state.adventure.selectedDay || 1));
    },

    getDayPlan(day) {
      return DATA.ADVENTURE_LEVELS.find((l) => l.day === day) || DATA.ADVENTURE_LEVELS[0];
    },

    getDoneTasksForDay(day) {
      const arr = this.state.adventure.dailyProgress[String(day)];
      if (!Array.isArray(arr)) return [];
      const validIds = new Set(this.getDayPlan(day).tasks.map((t) => t.id));
      return arr.filter((id) => validIds.has(id));
    },

    renderAdventure() {
      // 伴学精灵横幅
      const activePet = getPetById(this.state.pets.activeId);
      const exp = this.state.pets.expMap[activePet.id] || 0;
      const stage = getPetStage(exp);
      PET_GFX.renderThumbnail(this.dom.buddyMiniCanvas, activePet, stage, false);
      this.dom.buddyName.textContent = `Lv.${stage + 1} ${activePet.evolutions[stage]}`;
      this.dom.buddySkillTag.textContent = `技能：${activePet.skillName}`;
      this.dom.buddyQuote.textContent = activePet.lines[0];
      this.dom.eggCountChip.textContent = String(this.state.eggs);

      const day = this.getSelectedDay();
      const maxUnlocked = this.getMaxUnlockedDay();
      const plan = this.getDayPlan(day);
      const doneIds = this.getDoneTasksForDay(day);
      const totalTasks = plan.tasks.length;
      const doneCount = doneIds.length;
      const isDayCleared = this.state.adventure.clearedDays.includes(day);

      this.dom.btnDayPrev.disabled = day <= 1;
      this.dom.btnDayNext.disabled = day >= maxUnlocked;
      this.dom.heroZoneLabel.textContent = `第 ${plan.day} 天 · ${plan.zone} · ${plan.phase}`;
      this.dom.heroLevelTitle.textContent = plan.title;
      this.dom.dayProgressText.textContent = isDayCleared
        ? `🌟 第 ${plan.day} 天已满星 (${doneCount}/${totalTasks})`
        : `45分清单：已完成 ${doneCount} / ${totalTasks} 项`;
      this.dom.dayChecklistFill.style.width = `${Math.round((doneCount / totalTasks) * 100)}%`;
      this.dom.wrongCountBadge.textContent = String(this.state.wrongIds.length);

      const nextTask = plan.tasks.find((t) => !doneIds.includes(t.id));
      if (nextTask) {
        const idxNum = plan.tasks.findIndex((t) => t.id === nextTask.id) + 1;
        this.dom.btnNextTaskLabel.textContent = `⚔️ 开始第 ${idxNum} 项：${nextTask.title}`;
        this.dom.heroCtaReward.textContent = `全部 ${totalTasks} 项完成获满星礼包：+${plan.reward} 🍬 + 1 颗精灵蛋 🥚`;
      } else {
        this.dom.btnNextTaskLabel.textContent = `🌟 第 ${plan.day} 天已满星！去精灵屋孵蛋进化`;
        this.dom.heroCtaReward.textContent = day < 21 ? "点击右上角 ▶ 开启下一天，或去精灵屋培养伙伴" : "恭喜通关全部 21 天寒假大冒险！";
      }

      // 3 节任务清单
      const sections = [1, 2, 3];
      this.dom.dailyScheduleList.innerHTML = sections.map((secNum) => {
        const secTasks = plan.tasks.filter((t) => t.section === secNum);
        const secDone = secTasks.filter((t) => doneIds.includes(t.id)).length;
        return `
          <div class="schedule-section-group">
            <div class="schedule-sec-header">
              <span>${secTasks[0].sectionTitle}</span>
              <span>${secDone === secTasks.length ? "✅ 本节完成" : `${secDone}/${secTasks.length}`}</span>
            </div>
            ${secTasks.map((task) => {
              const done = doneIds.includes(task.id);
              const isNext = nextTask && nextTask.id === task.id;
              return `
                <button type="button" class="schedule-task-item ${done ? "is-done" : ""} ${isNext ? "is-next" : ""}" data-task-id="${task.id}">
                  <span class="st-icon">${done ? "✅" : task.icon}</span>
                  <div class="st-body">
                    <div class="st-title-row">
                      <span class="st-title">${task.title}</span>
                      <span class="st-min">${task.minutes}分</span>
                    </div>
                    <span class="st-sub">${task.sub}</span>
                  </div>
                  <span class="st-status">${done ? "已完成" : isNext ? "出战 →" : "开始"}</span>
                </button>
              `;
            }).join("")}
          </div>
        `;
      }).join("");

      this.dom.dailyScheduleList.querySelectorAll(".schedule-task-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          const task = plan.tasks.find((t) => t.id === btn.dataset.taskId);
          if (task) this.runDailyTask(plan, task);
        });
      });

      // 21 天地图
      const clearedSet = new Set(this.state.adventure.clearedDays);
      this.dom.mapClearedCount.textContent = String(clearedSet.size);
      this.dom.adventureMapList.innerHTML = DATA.ADVENTURE_LEVELS.map((lv) => {
        const isCleared = clearedSet.has(lv.day);
        const isSelected = lv.day === day;
        const isLocked = lv.day > maxUnlocked;
        const lvDone = this.getDoneTasksForDay(lv.day).length;
        return `
          <button type="button" class="map-node ${isCleared ? "is-cleared" : ""} ${isSelected ? "is-current" : ""} ${lv.boss ? "is-boss" : ""} ${isLocked ? "is-locked" : ""}" data-day="${lv.day}" ${isLocked ? "disabled" : ""}>
            <div class="map-badge-circle">${lv.icon}</div>
            <div class="map-node-body">
              <span class="map-day-tag">第 ${lv.day} 天 · ${lv.zone} · ${lv.phase}</span>
              <span class="map-node-title">${lv.title}</span>
              <span class="map-node-meta">3节45分 · 已完成 ${lvDone}/${lv.tasks.length} 项 · 满星 +${lv.reward}🍬</span>
            </div>
            <span class="map-node-status">${isCleared ? "满星 ✓" : isSelected ? "当前" : isLocked ? "🔒" : "查看"}</span>
          </button>
        `;
      }).join("");

      this.dom.adventureMapList.querySelectorAll(".map-node:not(:disabled)").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          this.state.adventure.selectedDay = Number(btn.dataset.day);
          StorageManager.save(this.state);
          this.renderAdventure();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    },

    runDailyTask(plan, task) {
      if (task.kind === "visual") {
        this.pendingVisualTask = { day: plan.day, taskId: task.id };
        this.selectVisualLab(task.labId, false);
        this.switchTab("visual");
        return;
      }
      if (task.kind === "boss") {
        this.startBossBattle({
          title: `第 ${plan.day} 天 · ${task.bossName}`,
          monsterKey: task.monster,
          monsterName: task.bossName,
          term: task.term,
          mathTopic: task.mathTopic,
          reward: task.isMajorBoss ? 14 : 8,
          day: plan.day,
          taskId: task.id
        });
        return;
      }
      let items = [];
      if (task.mode === "dynamic") {
        items = MATH_ENGINE.generate(task.mathTopic || "add_sub_10", task.count || 4);
      } else if (task.mode === "cn_quiz") {
        items = this.pickCnQuiz(task.cnTarget || "all", task.term, task.count || 4);
      } else {
        items = this.pickQuestionsForMode(task.mode, task.term, task.count || 3, task.cnTarget || task.preferredId);
      }
      const mon = DATA.MONSTERS[task.monster] || DATA.MONSTERS.slime_green;
      this.launchQuizSession({
        type: "daily_task",
        day: plan.day,
        taskId: task.id,
        mode: task.mode,
        title: task.title,
        items,
        rewardBonus: 4,
        monsterKey: task.monster || "slime_green",
        monsterName: mon.name
      });
    },

    completeDailyTask(day, taskId) {
      const key = String(day);
      if (!Array.isArray(this.state.adventure.dailyProgress[key])) {
        this.state.adventure.dailyProgress[key] = [];
      }
      if (!this.state.adventure.dailyProgress[key].includes(taskId)) {
        this.state.adventure.dailyProgress[key].push(taskId);
      }
      const plan = this.getDayPlan(day);
      const doneValid = this.getDoneTasksForDay(day);
      let justClearedDay = false;
      if (doneValid.length >= plan.tasks.length && !this.state.adventure.clearedDays.includes(day)) {
        this.state.adventure.clearedDays.push(day);
        this.state.eggs += 1;
        StorageManager.awardCandies(this.state, plan.reward, true);
        justClearedDay = true;
      } else {
        StorageManager.save(this.state);
      }
      return { justClearedDay, plan };
    },

    showDayClearedCelebration(plan) {
      SoundFX.evolve();
      VoiceSpeaker.speak(`太厉害啦！第${plan.day}天全部任务满星通关，获得一颗神秘精灵蛋！`);
      this.openCelebration({
        icon: "🎉",
        title: `第 ${plan.day} 天满星通关！`,
        desc: `恭喜完成今天全部 5 项 45 分钟任务！大礼包已入账：+${plan.reward} 🍬 星光糖果 + 1 颗神秘精灵蛋 🥚！`,
        primaryLabel: "去精灵屋敲蛋！",
        secondaryLabel: "留在这里看地图",
        onPrimary: () => { this.switchTab("pets"); this.openHatchModal(); }
      });
    },

    /* ==================== TAB 2: 60fps Canvas 物理数学微课 ==================== */
    renderVisualLabTabs() {
      const doneSet = new Set(this.state.visualCompleted || []);
      this.dom.vlDoneCount.textContent = String(doneSet.size);
      this.dom.vlLessonTabs.innerHTML = DATA.VISUAL_LABS.map((lab) => `
        <button type="button" class="vl-tab-btn ${LABS.activeLabId === lab.id ? "active" : ""} ${doneSet.has(lab.id) ? "done-mark" : ""}" data-lab="${lab.id}">
          <span>${lab.icon}</span><span>${lab.shortName}</span>
        </button>
      `).join("");

      this.dom.vlLessonTabs.querySelectorAll(".vl-tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          this.selectVisualLab(btn.dataset.lab, false);
        });
      });

      const cur = DATA.VISUAL_LABS.find((l) => l.id === LABS.activeLabId) || DATA.VISUAL_LABS[0];
      this.dom.vlLessonTag.textContent = cur.tag;
      this.dom.vlLessonName.textContent = cur.name;
      this.dom.vlPedagogy.textContent = cur.pedagogy;
    },

    selectVisualLab(labId, shouldSpeak = false) {
      LABS.loadLab(labId, shouldSpeak);
      this.renderVisualLabTabs();
    },

    claimVisualLab() {
      const labId = LABS.activeLabId;
      const isNew = !this.state.visualCompleted.includes(labId);
      if (isNew) this.state.visualCompleted.push(labId);
      StorageManager.awardCandies(this.state, isNew ? 8 : 3, true);

      let dayRes = { justClearedDay: false, plan: null };
      if (this.pendingVisualTask) {
        dayRes = this.completeDailyTask(this.pendingVisualTask.day, this.pendingVisualTask.taskId);
        this.pendingVisualTask = null;
      } else {
        const curPlan = this.getDayPlan(this.getSelectedDay());
        const vt = curPlan.tasks.find((t) => t.kind === "visual");
        if (vt && !this.getDoneTasksForDay(curPlan.day).includes(vt.id)) {
          dayRes = this.completeDailyTask(curPlan.day, vt.id);
        }
      }

      SoundFX.lightUp();
      this.renderAll();

      if (dayRes.justClearedDay && dayRes.plan) {
        this.showDayClearedCelebration(dayRes.plan);
        return;
      }

      this.openCelebration({
        icon: "🎬",
        title: isNew ? "动画微课通关！+8 🍬" : "复习微课完成！+3 🍬",
        desc: "你已经亲手操作懂了这个原理，回到冒险计划释放精灵技能打败怪兽吧！",
        primaryLabel: "回冒险计划出战！",
        onPrimary: () => this.switchTab("adventure")
      });
    },

    /* ==================== TAB 3: 萌宠精灵屋、孵蛋与进化 ==================== */
    renderPetHouse() {
      const activePet = getPetById(this.state.pets.activeId);
      const exp = this.state.pets.expMap[activePet.id] || 0;
      const stage = getPetStage(exp);
      const owned = this.state.pets.owned || ["fire_dino"];

      this.dom.activePetTitle.textContent = `🐉 ${activePet.evolutions[stage]}`;
      this.dom.activePetStage.textContent = getStageLabel(stage);
      this.dom.pokedexCount.textContent = String(owned.length);
      this.dom.petSpeechBubble.textContent = activePet.lines[0];
      this.dom.activePetSkillLabel.textContent = `专属技能：${activePet.skillName}`;

      if (stage < 2) {
        const nextNeed = DATA.PET_EVO_EXP[stage + 1];
        const prevFloor = DATA.PET_EVO_EXP[stage];
        const pct = Math.min(100, Math.round(((exp - prevFloor) / (nextNeed - prevFloor)) * 100));
        this.dom.activePetExpText.textContent = `进化进度 ${exp} / ${nextNeed}`;
        this.dom.activePetExpFill.style.width = `${pct}%`;
        this.dom.btnFeedActivePet.textContent = `🍬 喂 4 颗糖果升级进化 (+15 经验)`;
      } else {
        this.dom.activePetExpText.textContent = `✨ 已达究极形态 (${exp} EXP)`;
        this.dom.activePetExpFill.style.width = "100%";
        this.dom.btnFeedActivePet.textContent = `👑 究极形态已满级！喂糖果互动 (+4 🍬)`;
      }

      this.dom.hatchCostLabel.textContent = this.state.eggs > 0 ? `免费×${this.state.eggs}` : "12🍬/次";

      // 更新 60fps 阳光草坪活场景
      const others = owned
        .filter((id) => id !== activePet.id)
        .map((id) => {
          const p = getPetById(id);
          return { pet: p, stage: getPetStage(this.state.pets.expMap[id] || 0) };
        });
      PET_GFX.PetSanctuary.setSquad(activePet, stage, others);

      // 渲染 12 只图鉴卡片
      this.dom.pokedexGrid.innerHTML = DATA.PET_CATALOG.map((pet) => {
        const isOwned = owned.includes(pet.id);
        const isActive = pet.id === activePet.id;
        const pStage = getPetStage(this.state.pets.expMap[pet.id] || 0);
        const displayName = isOwned ? pet.evolutions[pStage] : "???";
        return `
          <button type="button" class="dex-card ${isActive ? "is-active" : ""} ${!isOwned ? "is-locked" : ""}" data-pet-id="${pet.id}" ${!isOwned ? "disabled" : ""}>
            <canvas class="dex-thumb" width="128" height="128" data-thumb-pet="${pet.id}" data-thumb-stage="${pStage}" data-thumb-locked="${!isOwned}"></canvas>
            <span class="dex-name">${displayName}</span>
            <span class="dex-meta">${isOwned ? `Lv.${pStage + 1} · ${pet.elementName}` : `${pet.rarity} · 未孵化`}</span>
            <span class="dex-tag">${isActive ? "出战中 ⚔️" : isOwned ? "切换出战" : "🥚 孵蛋解锁"}</span>
          </button>
        `;
      }).join("");

      this.dom.pokedexGrid.querySelectorAll("canvas[data-thumb-pet]").forEach((cvs) => {
        const pet = getPetById(cvs.dataset.thumbPet);
        PET_GFX.renderThumbnail(cvs, pet, Number(cvs.dataset.thumbStage || 0), cvs.dataset.thumbLocked === "true");
      });

      this.dom.pokedexGrid.querySelectorAll(".dex-card:not(:disabled)").forEach((card) => {
        card.addEventListener("click", () => {
          SoundFX.tap();
          this.state.pets.activeId = card.dataset.petId;
          StorageManager.save(this.state);
          const p = getPetById(card.dataset.petId);
          VoiceSpeaker.speak(`就决定是你啦，${p.name}！`);
          this.renderAdventure();
          this.renderPetHouse();
          PET_GFX.PetSanctuary.triggerCelebrate();
        });
      });

      // 8 枚荣誉勋章
      let unlockedCount = 0;
      this.dom.medalsGrid.innerHTML = DATA.ACHIEVEMENTS.map((ach) => {
        const ok = ach.check(this.state);
        if (ok) unlockedCount += 1;
        return `
          <div class="medal-card ${ok ? "unlocked" : ""}" title="${ach.desc}">
            <span class="m-emoji">${ach.emoji}</span>
            <span>${ach.name}</span>
          </div>
        `;
      }).join("");
      this.dom.medalsCount.textContent = String(unlockedCount);
    },

    onTapSanctuary() {
      SoundFX.tap();
      const pet = getPetById(this.state.pets.activeId);
      const line = pet.lines[Math.floor(Math.random() * pet.lines.length)];
      this.dom.petSpeechBubble.textContent = line;
      VoiceSpeaker.speak(line);
    },

    feedActivePet() {
      if (this.state.candies < 4) {
        SoundFX.wrong();
        this.dom.petSpeechBubble.textContent = "糖果不够 4 颗啦，快去冒险打怪赚糖果吧！";
        return;
      }
      const pet = getPetById(this.state.pets.activeId);
      const oldExp = this.state.pets.expMap[pet.id] || 0;
      const oldStage = getPetStage(oldExp);

      this.state.candies -= 4;
      this.state.pets.expMap[pet.id] = oldExp + 15;
      const newStage = getPetStage(this.state.pets.expMap[pet.id]);
      StorageManager.save(this.state);

      this.renderHeader();
      this.renderAdventure();
      this.renderPetHouse();
      PET_GFX.PetSanctuary.triggerCelebrate();

      if (newStage > oldStage) {
        SoundFX.evolve();
        const newName = pet.evolutions[newStage];
        VoiceSpeaker.speak(`太厉害了！你的伙伴进化成${newName}啦！`);
        this.openCelebration({
          icon: "✨",
          title: `进化成功！${newName}`,
          desc: `恭喜！${pet.name} 闪耀进化为「${newName}」，外观更威风，战斗特效也升级啦！`,
          primaryLabel: "太帅啦！"
        });
      } else {
        SoundFX.correct();
        this.dom.petSpeechBubble.textContent = `啊呜真甜！经验 +15，离进化又近一大步！`;
      }
    },

    openHatchModal() {
      this.dom.eggEmoji.textContent = "🥚";
      this.dom.eggEmoji.classList.remove("hidden", "cracking");
      this.dom.hatchedPetCanvas.classList.add("hidden");
      this.dom.hatchResult.classList.add("hidden");
      this.dom.btnCrackEgg.disabled = false;
      this.dom.btnCrackEgg.textContent = this.state.eggs > 0
        ? `✨ 免费敲开精灵蛋！（余 ${this.state.eggs} 颗）`
        : "✨ 花费 12 🍬 敲开精灵蛋！";
      this.dom.hatchModal.classList.remove("hidden");
    },

    crackMysteryEgg() {
      if (this.state.eggs <= 0 && this.state.candies < 12) {
        SoundFX.wrong();
        this.dom.hatchResult.textContent = "糖果不足 12 颗，完成每日任务或击败魔王可免费掉落精灵蛋哦！";
        this.dom.hatchResult.classList.remove("hidden");
        return;
      }

      if (this.state.eggs > 0) this.state.eggs -= 1;
      else this.state.candies -= 12;

      this.dom.btnCrackEgg.disabled = true;
      this.dom.eggEmoji.classList.remove("hidden");
      this.dom.hatchedPetCanvas.classList.add("hidden");
      this.dom.eggEmoji.classList.add("cracking");
      SoundFX.tap();

      window.setTimeout(() => {
        this.dom.eggEmoji.classList.remove("cracking");
        this.dom.eggEmoji.classList.add("hidden");

        // 优先孵化未收集的萌宠/恐龙，让收集体验超爽！
        const unowned = DATA.PET_CATALOG.filter((p) => !this.state.pets.owned.includes(p.id));
        const pool = unowned.length > 0 ? unowned : DATA.PET_CATALOG;
        const picked = pool[Math.floor(Math.random() * pool.length)];
        const isNew = !this.state.pets.owned.includes(picked.id);

        if (isNew) {
          this.state.pets.owned.push(picked.id);
          this.state.pets.expMap[picked.id] = 0;
          this.state.pets.activeId = picked.id;
        } else {
          this.state.pets.expMap[picked.id] = (this.state.pets.expMap[picked.id] || 0) + 20;
        }
        StorageManager.save(this.state);

        this.dom.hatchedPetCanvas.classList.remove("hidden");
        PET_GFX.renderThumbnail(
          this.dom.hatchedPetCanvas,
          picked,
          getPetStage(this.state.pets.expMap[picked.id] || 0),
          false
        );

        SoundFX.evolve();
        this.dom.hatchResult.textContent = isNew
          ? `🎉 孵出全新${picked.rarity}伙伴「${picked.name}」！专属技能：${picked.skillName}（已自动出战）`
          : `✨ 孵出「${picked.name}」的成长星光，自动转化为 +20 进化经验！`;
        this.dom.hatchResult.classList.remove("hidden");
        VoiceSpeaker.speak(isNew ? `哇！恭喜你孵出了新伙伴，${picked.name}！` : `${picked.name}获得了二十点进化经验！`);

        this.renderAll();
        this.dom.btnCrackEgg.disabled = false;
        this.dom.btnCrackEgg.textContent = this.state.eggs > 0
          ? `✨ 再敲一颗免费蛋！（余 ${this.state.eggs} 颗）`
          : "✨ 再花 12 🍬 孵一颗！";
      }, 680);
    },

    /* ==================== 技能打怪闯关引擎（动态数学 + 语文全单元 + 实时 Canvas 战斗） ==================== */
    pickQuestionsForMode(mode, termFilter, count = 3, preferredId = null) {
      const pool = DATA.QUESTION_BANK[mode] || [];
      let list = termFilter === "all" ? [...pool] : pool.filter((q) => q.term === termFilter);
      if (list.length === 0) list = [...pool];
      const picked = [];
      if (preferredId) {
        const pref = pool.find((q) => q.id === preferredId);
        if (pref) picked.push(pref);
      }
      for (const q of shuffle(list)) {
        if (picked.length >= count) break;
        if (!picked.some((p) => p.id === q.id)) picked.push(q);
      }
      return picked.map((q) => ({ mode, q }));
    },

    pickCnQuiz(tag = "all", termFilter = "all", count = 4) {
      const pool = DATA.QUESTION_BANK.cn_quiz || [];
      let list = tag && tag !== "all" ? pool.filter((q) => q.tag === tag) : pool;
      if (list.length < count) {
        const rest = (termFilter === "all" ? pool : pool.filter((q) => q.term === termFilter))
          .filter((q) => !list.some((x) => x.id === q.id));
        list = [...list, ...shuffle(rest)];
      }
      return shuffle(list).slice(0, count).map((q) => ({ mode: "cn_quiz", q }));
    },

    startBossBattle(opts) {
      const chosen = [];
      const usedIds = new Set();
      // 1. 优先把孩子错题本里的题目（含动态生成的错题）拿出来复仇！
      for (const wid of shuffle(this.state.wrongIds)) {
        const found = findQuestionById(wid, this.state.wrongBank);
        if (found && chosen.length < 4) {
          chosen.push(found);
          usedIds.add(wid);
        }
      }
      // 2. 其余槽位由动态数学引擎 + 语文专项 + 古诗随机补齐，每次都不重样！
      if (chosen.length < 4) {
        const mathTopic = opts.mathTopic || (opts.term === "g1s2" ? "g1s2_mix" : opts.term === "g1s1" ? "g1s1_mix" : "all_mix");
        const dynNeeded = Math.max(1, Math.min(2, 4 - chosen.length));
        MATH_ENGINE.generate(mathTopic, dynNeeded).forEach((item) => {
          if (chosen.length < 4) { chosen.push(item); usedIds.add(item.q.id); }
        });
      }
      const fallbackModes = ["cn_quiz", "poem_chain", "ice_match", "drag_puzzle"];
      let guard = 0;
      while (chosen.length < 4 && guard < 20) {
        const m = fallbackModes[guard % fallbackModes.length];
        const cands = m === "cn_quiz"
          ? this.pickCnQuiz("all", opts.term || "all", 4)
          : this.pickQuestionsForMode(m, opts.term || "all", 4);
        const fresh = cands.find((c) => !usedIds.has(c.q.id));
        if (fresh) { chosen.push(fresh); usedIds.add(fresh.q.id); }
        guard += 1;
      }

      this.launchQuizSession({
        type: "boss",
        day: opts.day || null,
        taskId: opts.taskId || null,
        mode: "boss",
        title: opts.title,
        items: chosen,
        rewardBonus: opts.reward || 10,
        monsterKey: opts.monsterKey || "boss_golem",
        monsterName: opts.monsterName || "守关大魔王"
      });
    },

    launchQuizSession(cfg) {
      if (!cfg.items || !cfg.items.length) return;
      this.session = {
        type: cfg.type,
        day: cfg.day || null,
        taskId: cfg.taskId || null,
        mode: cfg.mode,
        title: cfg.title,
        items: cfg.items,
        index: 0,
        solvedCurrent: false,
        earnedCandies: 0,
        rewardBonus: cfg.rewardBonus || 0,
        combo: 0,
        hp: cfg.items.length,
        maxHp: cfg.items.length,
        monsterKey: cfg.monsterKey || "slime_green",
        monsterName: cfg.monsterName || "调皮小怪兽"
      };

      this.dom.quizCategoryTitle.textContent = cfg.title;
      this.dom.quizSessionCandy.textContent = "0";
      this.dom.comboPill.classList.add("hidden");
      this.dom.quizModal.classList.remove("hidden");

      // 启动 60fps Canvas 战斗舞台
      const pet = getPetById(this.state.pets.activeId);
      const stage = getPetStage(this.state.pets.expMap[pet.id] || 0);
      const monster = DATA.MONSTERS[this.session.monsterKey] || DATA.MONSTERS.slime_green;
      PET_GFX.BattleArena.setup({
        pet,
        petStage: stage,
        monster,
        monsterName: this.session.monsterName,
        maxHp: this.session.maxHp
      });

      this.renderCurrentQuestion();
    },

    closeQuiz() {
      VoiceSpeaker.stop();
      this.dom.quizModal.classList.add("hidden");
      this.renderAll();
    },

    renderCurrentQuestion() {
      const item = this.session.items[this.session.index];
      if (!item) return;
      const { mode, q } = item;

      this.session.solvedCurrent = false;
      this.dom.quizProgressDots.innerHTML = this.session.items
        .map((_, i) => `<span class="q-dot ${i < this.session.index ? "done" : i === this.session.index ? "current" : ""}"></span>`)
        .join("");

      const isBoss = this.session.type === "boss";
      const isPreview = q.term === "g1s2";
      this.dom.quizTermBadge.textContent = isBoss ? "魔王战" : isPreview ? "下册预习" : "上册复习";
      this.dom.quizTermBadge.className = isBoss ? "quiz-badge boss" : isPreview ? "quiz-badge preview" : "quiz-badge";

      this.dom.quizPrompt.textContent = q.prompt;
      this.dom.quizFeedback.className = "quiz-feedback";
      this.dom.quizFeedback.textContent = "";
      this.dom.btnQuizNext.classList.add("hidden");

      if (mode === "math_fight") this.renderMathFight(q);
      else if (mode === "cn_quiz") this.renderCnQuiz(q);
      else if (mode === "drag_puzzle") this.renderDragPuzzle(q);
      else if (mode === "ice_match") this.renderIceMatch(q);
      else if (mode === "poem_chain") this.renderPoemChain(q);

      if (q.speak) VoiceSpeaker.speak(q.speak);
    },

    buildClockSvg(hour, minute) {
      const hAng = ((hour % 12) + minute / 60) * 30;
      const mAng = minute * 6;
      const nums = Array.from({ length: 12 }, (_, idx) => {
        const n = idx + 1;
        const rad = ((n * 30 - 90) * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * 41;
        const y = 60 + Math.sin(rad) * 41 + 3.5;
        return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="10" font-weight="900" fill="#1d3557">${n}</text>`;
      }).join("");
      return `
        <div class="clock-visual-wrap">
          <svg class="analog-clock-svg" viewBox="0 0 120 120" width="116" height="116" aria-label="钟面">
            <circle cx="60" cy="60" r="54" fill="#ffffff" stroke="#339af0" stroke-width="4" />
            <circle cx="60" cy="60" r="49" fill="none" stroke="#e7f5ff" stroke-width="2" />
            ${nums}
            <line x1="60" y1="60" x2="60" y2="23" stroke="#228be6" stroke-width="3.2" stroke-linecap="round" transform="rotate(${mAng} 60 60)" />
            <line x1="60" y1="60" x2="60" y2="34" stroke="#e03131" stroke-width="4.5" stroke-linecap="round" transform="rotate(${hAng} 60 60)" />
            <circle cx="60" cy="60" r="4.5" fill="#1d3557" />
          </svg>
          <span class="clock-legend">🔴 短针是时针 · 🔵 长针是分针</span>
        </div>
      `;
    },

    renderMathFight(q) {
      let visualHtml = "";
      if (q.clockVisual) {
        visualHtml = this.buildClockSvg(q.clockVisual.hour, q.clockVisual.minute);
      } else if (q.moneyVisual) {
        visualHtml = `
          <div class="money-visual-strip">
            ${q.moneyVisual.map((m) => `<span class="rmb-chip rmb-${m.kind}">${m.kind === "jiao" ? "🪙" : m.kind === "cost" ? "🛍️" : "💵"} ${m.label}</span>`).join("")}
          </div>
        `;
      } else if (q.lineupVisual) {
        visualHtml = `
          <div class="lineup-visual-strip">
            <span class="lineup-dir">左</span>
            ${q.lineupVisual.map((em) => `<span class="lineup-item">${em}</span>`).join("")}
            <span class="lineup-dir">右</span>
          </div>
        `;
      } else if (q.placeVisual) {
        const rods = Array.from({ length: q.placeVisual.tens }, () => `<span class="pv-rod"></span>`).join("");
        const cubes = Array.from({ length: q.placeVisual.ones }, () => `<span class="pv-cube"></span>`).join("");
        visualHtml = `
          <div class="place-visual-strip">
            <div class="pv-group"><div class="pv-rods">${rods}</div><span>${q.placeVisual.tens} 个十</span></div>
            <div class="pv-group"><div class="pv-cubes">${cubes}</div><span>${q.placeVisual.ones} 个一</span></div>
          </div>
        `;
      } else if (q.visual) {
        const make = (n, sym) => `<div class="dot-group">${Array.from({ length: n }, () => `<span>${sym}</span>`).join("")}</div>`;
        if (q.visual.op === "+") {
          const rightPart = q.visual.hideB ? `<div class="dot-group"><span>❓</span></div>` : make(q.visual.b, "🟠");
          visualHtml = `<div class="math-visual-dots">${make(q.visual.a, "🔵")}<span>+</span>${rightPart}</div>`;
        } else {
          visualHtml = `<div class="math-visual-dots"><div class="dot-group">${Array.from({ length: q.visual.a - q.visual.b }, () => "<span>🔵</span>").join("")}${Array.from({ length: q.visual.b }, () => `<span style="opacity:0.3;text-decoration:line-through;">🔵</span>`).join("")}</div></div>`;
        }
      }
      this.dom.quizStage.innerHTML = `<div class="fight-equation">${q.expr}</div>${visualHtml}`;
      this.dom.quizChoices.className = "quiz-choices single-col";
      this.dom.quizChoices.innerHTML = `<div class="snowball-arena" id="snowball-arena"></div>`;
      const arena = document.getElementById("snowball-arena");

      const list = q.choices.length === 3 && q.choices.includes(">") ? q.choices : shuffle(q.choices);
      list.forEach((val) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.textContent = String(val);
        btn.addEventListener("click", () => {
          if (this.session.solvedCurrent) return;
          if (val === q.answer) {
            btn.classList.add("is-correct");
            this.handleQuestionCorrect(q);
          } else {
            this.handleQuestionWrong(q, btn, "再仔细算一算，精灵护盾保护你！");
          }
        });
        arena.appendChild(btn);
      });
    },

    renderCnQuiz(q) {
      this.dom.quizStage.innerHTML = `
        <span class="cn-quiz-badge">📖 ${q.badge || "语文专项"}</span>
        <div class="fight-equation">${q.expr}</div>
      `;
      this.dom.quizChoices.className = "quiz-choices";
      this.dom.quizChoices.innerHTML = "";
      shuffle(q.choices).forEach((val) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.textContent = String(val);
        btn.addEventListener("click", () => {
          if (this.session.solvedCurrent) return;
          if (val === q.answer) {
            btn.classList.add("is-correct");
            this.handleQuestionCorrect(q);
          } else {
            this.handleQuestionWrong(q, btn, "差一点点，点一下「小提示」再试试！");
          }
        });
        this.dom.quizChoices.appendChild(btn);
      });
    },

    renderDragPuzzle(q) {
      if (q.kind === "pattern") {
        this.dom.quizStage.innerHTML = `
          <div class="pattern-row">
            ${q.sequence.map((s) => s === "?" ? `<div class="pattern-slot is-drop" id="puzzle-drop-zone">?</div>` : `<div class="pattern-slot">${s}</div>`).join("")}
          </div>
        `;
      } else {
        this.dom.quizStage.innerHTML = `<div class="shape-formula-box">${q.formula}</div>`;
      }

      this.dom.quizChoices.className = "quiz-choices";
      this.dom.quizChoices.innerHTML = "";
      shuffle(q.choices).forEach((val) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.textContent = String(val);
        btn.addEventListener("click", () => {
          if (this.session.solvedCurrent) return;
          if (val === q.answer) {
            btn.classList.add("is-correct");
            const drop = document.getElementById("puzzle-drop-zone");
            if (drop) { drop.textContent = String(val); drop.classList.add("filled"); }
            this.handleQuestionCorrect(q);
          } else {
            this.handleQuestionWrong(q, btn, "差一点点，再观察下规律或形状！");
          }
        });
        this.dom.quizChoices.appendChild(btn);
      });
    },

    renderIceMatch(q) {
      // 从大词池中每次随机抽取 4 组不重复配对，21天刷不腻！
      const roundPairs = shuffle(q.pairs).slice(0, Math.min(4, q.pairs.length));
      const leftList = shuffle(roundPairs.map((p, i) => ({ idx: i, text: p.left })));
      const rightList = shuffle(roundPairs.map((p, i) => ({ idx: i, text: p.right })));
      let selL = null;
      let matched = 0;

      this.dom.quizStage.innerHTML = `<div style="font-size:0.82rem;font-weight:800;color:#1971c2;">先点左边，再点右边对应项（已配对 <strong id="im-cnt">0</strong> / ${roundPairs.length}）</div>`;
      this.dom.quizChoices.className = "quiz-choices single-col";
      this.dom.quizChoices.innerHTML = `
        <div class="match-grid">
          <div class="match-col" id="im-left"></div>
          <div class="match-col" id="im-right"></div>
        </div>
      `;

      const leftEl = document.getElementById("im-left");
      const rightEl = document.getElementById("im-right");

      leftList.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "match-tile";
        btn.textContent = item.text;
        btn.dataset.idx = String(item.idx);
        btn.addEventListener("click", () => {
          if (btn.classList.contains("matched") || this.session.solvedCurrent) return;
          SoundFX.tap();
          leftEl.querySelectorAll(".match-tile").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          selL = btn;
        });
        leftEl.appendChild(btn);
      });

      rightList.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "match-tile";
        btn.textContent = item.text;
        btn.dataset.idx = String(item.idx);
        btn.addEventListener("click", () => {
          if (btn.classList.contains("matched") || this.session.solvedCurrent || !selL) return;
          if (selL.dataset.idx === btn.dataset.idx) {
            SoundFX.correct();
            selL.classList.remove("selected");
            selL.classList.add("matched");
            btn.classList.add("matched");
            selL = null;
            matched += 1;
            const c = document.getElementById("im-cnt");
            if (c) c.textContent = String(matched);
            if (matched >= roundPairs.length) this.handleQuestionCorrect(q);
          } else {
            this.handleQuestionWrong(q, btn, "这一对不匹配哦，换一个再试试！");
            selL.classList.remove("selected");
            selL = null;
          }
        });
        rightEl.appendChild(btn);
      });
    },

    renderPoemChain(q) {
      const targetChars = Array.from(q.targetLine);
      let stepIdx = 0;
      const poolChars = shuffle([...targetChars, ...(q.distractors || [])]);

      this.dom.quizStage.innerHTML = `
        <div class="poem-meta-line">${q.title} · ${q.author}</div>
        <div class="poem-prev-line">${q.prevLine}</div>
        <div class="skewer-row" id="skewer-row">
          ${targetChars.map((_, i) => `<div class="skewer-slot" data-si="${i}">${q.targetPinyin[i]}</div>`).join("")}
        </div>
      `;
      this.dom.quizChoices.className = "quiz-choices single-col";
      this.dom.quizChoices.innerHTML = `<div class="poem-pool-grid" id="poem-pool"></div>`;
      const poolHost = document.getElementById("poem-pool");

      poolChars.forEach((ch) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.textContent = ch;
        btn.addEventListener("click", () => {
          if (this.session.solvedCurrent || btn.disabled) return;
          if (ch === targetChars[stepIdx]) {
            SoundFX.tap();
            btn.disabled = true;
            btn.classList.add("is-correct");
            const slot = document.querySelector(`.skewer-slot[data-si="${stepIdx}"]`);
            if (slot) { slot.textContent = ch; slot.classList.add("filled"); }
            stepIdx += 1;
            if (stepIdx >= targetChars.length) {
              VoiceSpeaker.speak(q.fullSpeak, true);
              this.handleQuestionCorrect(q, `🍡 串出诗句「${q.targetLine}」！`);
            }
          } else {
            this.handleQuestionWrong(q, btn, `想想第 ${stepIdx + 1} 个字念「${q.targetPinyin[stepIdx]}」！`);
          }
        });
        poolHost.appendChild(btn);
      });
    },

    handleQuestionWrong(q, btn, msg) {
      this.session.combo = 0;
      this.dom.comboPill.classList.add("hidden");
      SoundFX.wrong();
      const curItem = this.session.items[this.session.index];
      StorageManager.recordAnswer(this.state, q.id, false, 0, curItem ? { mode: curItem.mode, q: curItem.q } : null);
      PET_GFX.BattleArena.triggerMiss();
      if (btn) {
        btn.classList.remove("is-wrong");
        void btn.offsetWidth;
        btn.classList.add("is-wrong");
      }
      this.dom.quizFeedback.className = "quiz-feedback retry";
      this.dom.quizFeedback.textContent = msg;
    },

    handleQuestionCorrect(q, customPrefix = "") {
      this.session.solvedCurrent = true;
      this.session.combo += 1;
      const comboBonus = this.session.combo >= 2 ? 1 : 0;
      const earned = 2 + comboBonus;
      this.session.earnedCandies += earned;
      this.dom.quizSessionCandy.textContent = String(this.session.earnedCandies);

      if (this.session.combo >= 2) {
        this.dom.comboPill.textContent = `🔥 ${this.session.combo} 连击！+${comboBonus}🍬`;
        this.dom.comboPill.classList.remove("hidden");
      }

      // 触发 60fps Canvas 精灵技能发射打怪动画！
      this.session.hp = Math.max(0, this.session.hp - 1);
      PET_GFX.BattleArena.triggerAttack(this.session.combo, this.session.hp);
      SoundFX.skillHit();

      StorageManager.recordAnswer(this.state, q.id, true, earned);
      this.renderHeader();

      const pet = getPetById(this.state.pets.activeId);
      const prefix = customPrefix || `⚡ ${pet.name}释放「${pet.skillName}」！`;
      this.dom.quizFeedback.className = "quiz-feedback success";
      this.dom.quizFeedback.textContent = `${prefix} +${earned} 🍬 糖果！`;
      this.dom.btnQuizNext.textContent = this.session.index + 1 >= this.session.items.length ? "击飞怪兽领奖 🏆" : "下一招 →";
      this.dom.btnQuizNext.classList.remove("hidden");
    },

    advanceQuestion() {
      if (this.session.index + 1 < this.session.items.length) {
        this.session.index += 1;
        this.renderCurrentQuestion();
        return;
      }

      this.state.stats.monstersDefeated = (this.state.stats.monstersDefeated || 0) + 1;
      let droppedEgg = false;
      if (this.session.type === "boss") {
        this.state.stats.bossWins += 1;
        this.state.eggs += 1;
        droppedEgg = true;
        StorageManager.awardCandies(this.state, this.session.rewardBonus, true);
      } else if (this.session.rewardBonus > 0) {
        StorageManager.awardCandies(this.state, this.session.rewardBonus, true);
      }

      let dayRes = { justClearedDay: false, plan: null };
      if (this.session.day && this.session.taskId) {
        dayRes = this.completeDailyTask(this.session.day, this.session.taskId);
      }

      this.closeQuiz();
      if (dayRes.justClearedDay && dayRes.plan) {
        this.showDayClearedCelebration(dayRes.plan);
        return;
      }

      SoundFX.lightUp();
      const totalGot = this.session.earnedCandies + this.session.rewardBonus;
      this.openCelebration({
        icon: droppedEgg ? "🥚" : "🏆",
        title: `击败「${this.session.monsterName}」！`,
        desc: droppedEgg
          ? `大获全胜！爆出 +${totalGot} 🍬 星光糖果 + 1 颗神秘精灵蛋 🥚，快去精灵屋敲开看看吧！`
          : `漂亮！收获 +${totalGot} 🍬 星光糖果，你的精灵也获得了成长经验！`,
        primaryLabel: droppedEgg ? "去精灵屋孵蛋！" : "继续下一项冒险！",
        onPrimary: droppedEgg ? () => { this.switchTab("pets"); this.openHatchModal(); } : null
      });
    },

    /* ==================== 奖状 / 庆祝 / 家长中心 ==================== */
    openCertModal() {
      const daysCleared = this.state.adventure.clearedDays.length;
      const ownedCnt = this.state.pets.owned.length;
      const medals = DATA.ACHIEVEMENTS.filter((a) => a.check(this.state));
      const rank = ownedCnt >= 10 ? "传说神龙大师" : ownedCnt >= 6 ? "王牌精灵驯兽师" : ownedCnt >= 3 ? "精英冒险训练家" : "见习星灵驯兽师";

      this.dom.certRankBadge.textContent = `当前头衔：${rank}`;
      this.dom.certBody.textContent = `在一年级寒假冒险中，你已收集 ${ownedCnt} 只萌宠恐龙伙伴，击败 ${this.state.stats.monstersDefeated} 只怪兽，完成 ${daysCleared} 天满星计划，表现超棒！`;
      this.dom.certStatsGrid.innerHTML = `
        <div class="cert-stat-box"><span>收集精灵</span><strong>${ownedCnt} / 12 只</strong></div>
        <div class="cert-stat-box"><span>击败怪兽</span><strong>${this.state.stats.monstersDefeated} 只</strong></div>
        <div class="cert-stat-box"><span>满星天数</span><strong>${daysCleared} / 21 天</strong></div>
        <div class="cert-stat-box"><span>累计糖果</span><strong>${this.state.totalCandies} 🍬</strong></div>
      `;
      this.dom.certMedalsRow.innerHTML = medals.length
        ? medals.map((m) => `<span title="${m.name}">${m.emoji}</span>`).join("")
        : `<span style="font-size:0.76rem;color:#9c7a40;">完成任务即可点亮荣誉勋章～</span>`;
      this.dom.certModal.classList.remove("hidden");
    },

    openCelebration(cfg) {
      this.dom.celIcon.textContent = cfg.icon || "✨";
      this.dom.celTitle.textContent = cfg.title || "太棒了！";
      this.dom.celDesc.textContent = cfg.desc || "";
      this.dom.btnCelPrimary.textContent = cfg.primaryLabel || "继续！";
      this.celebrationHandlers.primary = cfg.onPrimary || null;
      this.celebrationHandlers.secondary = cfg.onSecondary || null;
      if (cfg.secondaryLabel) {
        this.dom.btnCelSecondary.textContent = cfg.secondaryLabel;
        this.dom.btnCelSecondary.classList.remove("hidden");
      } else {
        this.dom.btnCelSecondary.classList.add("hidden");
      }
      this.dom.celebrationModal.classList.remove("hidden");
    },

    openParentModal() {
      const todayRec = StorageManager.ensureToday(this.state);
      const acc = todayRec.answered > 0 ? Math.round((todayRec.correct / todayRec.answered) * 100) : 100;
      this.dom.pTotalCandy.textContent = `${this.state.candies} / ${this.state.totalCandies}`;
      this.dom.pTotalDays.textContent = `${this.state.checkInDates.length} 天`;
      this.dom.pMapDone.textContent = `${this.state.adventure.clearedDays.length} / 21`;
      this.dom.pAccuracy.textContent = `${acc}%`;
      this.dom.pWrongNum.textContent = String(this.state.wrongIds.length);

      const checkedSet = new Set(this.state.checkInDates);
      const days = [];
      for (let i = -6; i <= 0; i++) {
        const key = StorageManager.getTodayKey(i);
        const label = i === 0 ? "今天" : key.slice(5);
        const ok = checkedSet.has(key);
        days.push(`<div class="cal-day ${ok ? "checked" : ""}"><span>${label}</span><strong>${ok ? "✓" : "·"}</strong></div>`);
      }
      this.dom.checkinCalendar.innerHTML = days.join("");
      this.dom.parentModal.classList.remove("hidden");
    }
  };

  document.addEventListener("DOMContentLoaded", () => App.init());
})();
