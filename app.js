/**
 * 点亮小雪人 2.0 · 冰雪王国寒假大冒险 (app.js)
 * ------------------------------------------------------------------
 * 1. 音效合成 (SoundFX) 与 iOS 中文语音读题 (VoiceSpeaker)
 * 2. 本地存储底座 (StorageManager，兼容迁移 v1 数据)
 * 3. 45分钟每日计时 + 每15分钟护眼提醒
 * 4. 21天寒假探险地图 + 错题打雪怪 BOSS 战
 * 5. 4大触屏微游戏引擎（打雪仗 / 手指拖拽拼图 / 冰雪连连看 / 古诗糖葫芦）
 * 6. VisualLearning.Skill 动画图解小课堂（分章节演播 + 交互探索器 + 点击气泡）
 * 7. 冰雪小镇建造 + 雪人换装商店 + 盲盒扭蛋机
 * 8. 魔法雪灵宠物 4 阶段进化系统
 */

(function () {
  "use strict";

  const DATA = window.SNOWMAN_DATA;
  if (!DATA) {
    console.error("SNOWMAN_DATA 未加载，请检查 data.js");
    return;
  }

  /* ==========================================================================
     1. 音效与语音引擎 (SoundFX & VoiceSpeaker)
     ========================================================================== */
  const SoundFX = {
    ctx: null,
    enabled: true,

    ensureCtx() {
      if (!this.enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },

    playTone(freq, duration, type = "sine", delay = 0, volume = 0.13) {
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

    tap() { this.playTone(480, 0.06, "sine", 0, 0.08); },
    wrong() { this.playTone(250, 0.14, "sine", 0, 0.12); this.playTone(205, 0.18, "sine", 0.11, 0.10); },
    correct() {
      this.playTone(523.25, 0.12, "triangle", 0, 0.14);
      this.playTone(659.25, 0.14, "triangle", 0.08, 0.15);
      this.playTone(783.99, 0.24, "triangle", 0.16, 0.16);
    },
    bossHit() {
      this.playTone(180, 0.14, "sawtooth", 0, 0.12);
      this.playTone(620, 0.16, "triangle", 0.09, 0.15);
      this.playTone(880, 0.22, "triangle", 0.17, 0.15);
    },
    lightUp() {
      this.playTone(587.33, 0.14, "sine", 0, 0.13);
      this.playTone(783.99, 0.14, "sine", 0.08, 0.14);
      this.playTone(987.77, 0.16, "sine", 0.16, 0.15);
      this.playTone(1174.66, 0.32, "triangle", 0.24, 0.16);
    },
    evolve() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this.playTone(f, 0.2, "triangle", idx * 0.09, 0.15);
      });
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
        utter.rate = 0.94;
        utter.pitch = 1.08;
        window.speechSynthesis.speak(utter);
      } catch (err) {
        // 某些受限环境不支持 TTS，静默降级
      }
    },

    stop() {
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch (err) {}
      }
    }
  };

  /* ==========================================================================
     2. 本地存储管理器 (StorageManager)
     ========================================================================== */
  const StorageManager = {
    STORAGE_KEY: "snowman_winter_study_v2",
    LEGACY_KEY: "snowman_winter_study_v1",

    getTodayKey(offsetDays = 0) {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },

    createEmptyDayRecord() {
      return {
        snowflakes: 0,
        answered: 0,
        correct: 0,
        studySeconds: 0,
        eyeRestShown: 0,
        goal45Celebrated: false,
        checkedIn: false
      };
    },

    createDefaultState() {
      const today = this.getTodayKey();
      return {
        version: 2,
        snowCoins: 6, // 新手见面礼 6 朵雪花币，方便孩子体验喂雪灵或攒装扮
        totalSnowflakes: 0,
        gachaTickets: 1, // 送 1 张免费扭蛋券体验盲盒乐趣
        checkInDates: [],
        dailyHistory: { [today]: this.createEmptyDayRecord() },
        snowman: {
          litParts: [],
          completedSnowmen: 0,
          equippedHat: "hat_default",
          equippedWear: "wear_default"
        },
        town: {
          ownedItems: ["hat_default", "wear_default"],
          placedTownItems: []
        },
        adventure: {
          clearedDays: []
        },
        wrongIds: [],
        pet: {
          exp: 0,
          form: "star"
        },
        visualCompleted: [],
        settings: {
          soundEnabled: true,
          voiceEnabled: true,
          termFilter: "all",
          shopFilter: "all"
        }
      };
    },

    load() {
      const fallback = this.createDefaultState();
      try {
        const raw = window.localStorage.getItem(this.STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          const merged = {
            ...fallback,
            ...p,
            snowman: { ...fallback.snowman, ...(p.snowman || {}), litParts: Array.isArray(p.snowman?.litParts) ? p.snowman.litParts : [] },
            town: {
              ownedItems: Array.isArray(p.town?.ownedItems) ? p.town.ownedItems : fallback.town.ownedItems,
              placedTownItems: Array.isArray(p.town?.placedTownItems) ? p.town.placedTownItems : []
            },
            adventure: { clearedDays: Array.isArray(p.adventure?.clearedDays) ? p.adventure.clearedDays : [] },
            wrongIds: Array.isArray(p.wrongIds) ? p.wrongIds : [],
            pet: { ...fallback.pet, ...(p.pet || {}) },
            visualCompleted: Array.isArray(p.visualCompleted) ? p.visualCompleted : [],
            checkInDates: Array.isArray(p.checkInDates) ? p.checkInDates : [],
            dailyHistory: p.dailyHistory && typeof p.dailyHistory === "object" ? p.dailyHistory : fallback.dailyHistory,
            settings: { ...fallback.settings, ...(p.settings || {}) }
          };
          this.ensureTodayRecord(merged);
          return merged;
        }

        // 平滑迁移 v1 旧进度，不丢失孩子之前收集的雪花和点亮部位
        const legacyRaw = window.localStorage.getItem(this.LEGACY_KEY);
        if (legacyRaw) {
          const old = JSON.parse(legacyRaw);
          fallback.totalSnowflakes = Number(old.totalSnowflakes || 0);
          fallback.snowCoins = Math.max(6, fallback.totalSnowflakes);
          fallback.checkInDates = Array.isArray(old.checkInDates) ? old.checkInDates : [];
          if (old.snowman?.litParts) fallback.snowman.litParts = old.snowman.litParts;
          if (old.snowman?.completedSnowmen) fallback.snowman.completedSnowmen = old.snowman.completedSnowmen;
          this.save(fallback);
        }
        return fallback;
      } catch (err) {
        return fallback;
      }
    },

    save(state) {
      try {
        window.localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
      } catch (err) {}
    },

    ensureTodayRecord(state) {
      const today = this.getTodayKey();
      if (!state.dailyHistory[today]) {
        state.dailyHistory[today] = this.createEmptyDayRecord();
      } else {
        state.dailyHistory[today] = { ...this.createEmptyDayRecord(), ...state.dailyHistory[today] };
      }
      return state.dailyHistory[today];
    },

    recordCheckIn(state) {
      const today = this.getTodayKey();
      this.ensureTodayRecord(state).checkedIn = true;
      if (!state.checkInDates.includes(today)) {
        state.checkInDates.push(today);
        state.checkInDates.sort();
      }
    },

    getStreakDays(state) {
      const set = new Set(state.checkInDates);
      let offset = set.has(this.getTodayKey(0)) ? 0 : set.has(this.getTodayKey(-1)) ? -1 : null;
      if (offset === null) return 0;
      let streak = 0;
      while (set.has(this.getTodayKey(offset))) {
        streak += 1;
        offset -= 1;
      }
      return streak;
    },

    awardCoins(state, amount, countAsDaily = true) {
      const rec = this.ensureTodayRecord(state);
      state.snowCoins += amount;
      state.totalSnowflakes += amount;
      if (countAsDaily) rec.snowflakes += amount;
      this.recordCheckIn(state);
      this.save(state);
    },

    recordAnswer(state, questionId, isCorrect, rewardCoins = 2) {
      const rec = this.ensureTodayRecord(state);
      rec.answered += 1;
      if (isCorrect) {
        rec.correct += 1;
        state.snowCoins += rewardCoins;
        state.totalSnowflakes += rewardCoins;
        rec.snowflakes += rewardCoins;
        state.pet.exp += 5;
        // 错题答对后移出错题本
        if (questionId) {
          state.wrongIds = state.wrongIds.filter((id) => id !== questionId);
        }
        this.recordCheckIn(state);
      } else if (questionId && !state.wrongIds.includes(questionId)) {
        state.wrongIds.push(questionId);
      }
      this.save(state);
    },

    lightUpNextPart(state) {
      const nextPart = DATA.SNOWMAN_PARTS.find((p) => !state.snowman.litParts.includes(p.id));
      if (!nextPart) return { newlyLit: null, justFinishedAll: false };
      state.snowman.litParts.push(nextPart.id);
      const justFinishedAll = state.snowman.litParts.length === DATA.SNOWMAN_PARTS.length;
      if (justFinishedAll) {
        state.snowman.completedSnowmen += 1;
        state.gachaTickets += 1; // 点亮一整只雪人再送 1 张扭蛋券！
      }
      this.save(state);
      return { newlyLit: nextPart, justFinishedAll };
    },

    resetAll() {
      const fresh = this.createDefaultState();
      this.save(fresh);
      return fresh;
    }
  };

  /* ==========================================================================
     3. 辅助函数
     ========================================================================== */
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getPetStageInfo(exp) {
    let current = DATA.PET_STAGES[0];
    for (const s of DATA.PET_STAGES) {
      if (exp >= s.minExp) current = s;
    }
    return current;
  }

  function findQuestionById(id) {
    for (const mode of ["math_fight", "drag_puzzle", "ice_match", "poem_chain"]) {
      const found = (DATA.QUESTION_BANK[mode] || []).find((q) => q.id === id);
      if (found) return { mode, q: found };
    }
    return null;
  }

  /* ==========================================================================
     4. VisualLearning.Skill 可视化图解演播与交互探索器
     ========================================================================== */
  const VisualLearningPlayer = {
    lessonIndex: 0,
    chapterIndex: 0,
    playing: false,
    playTimer: null,
    speeds: [0.8, 1.0, 1.3],
    speedIdx: 1,
    params: {},

    init(app) {
      this.app = app;
      this.loadLesson(0, false);
    },

    currentLesson() {
      return DATA.VISUAL_LESSONS[this.lessonIndex];
    },

    loadLesson(idx, autoSpeak = false) {
      this.stopPlay();
      this.lessonIndex = idx;
      this.chapterIndex = 0;
      const lesson = this.currentLesson();
      this.params = { ...lesson.defaultParams };
      this.renderTabs();
      this.renderControls();
      this.renderFrame(autoSpeak);
    },

    renderTabs() {
      const host = document.getElementById("vl-lesson-tabs");
      const doneSet = new Set(this.app.state.visualCompleted);
      const shortNames = { vl_make_ten: "凑十图解", vl_shapes: "图形拼合", vl_snowflake: "雪花诞生" };
      document.getElementById("vl-done-count").textContent = String(doneSet.size);
      host.innerHTML = DATA.VISUAL_LESSONS.map((l, i) => `
        <button type="button" class="vl-tab-btn ${i === this.lessonIndex ? "active" : ""}" data-vl-idx="${i}">
          <span class="vl-tab-icon">${l.icon}</span>
          <span>${shortNames[l.id] || l.title.slice(0, 4)}${doneSet.has(l.id) ? "✓" : ""}</span>
        </button>
      `).join("");
      host.querySelectorAll(".vl-tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          this.loadLesson(Number(btn.dataset.vlIdx), false);
        });
      });
    },

    renderControls() {
      const lesson = this.currentLesson();
      const box = document.getElementById("vl-explorer-controls");
      if (lesson.explorerType === "make_ten") {
        box.innerHTML = lesson.presets.map((p) => {
          const active = p.a === this.params.a && p.b === this.params.b;
          return `<button type="button" class="vl-preset-btn ${active ? "active" : ""}" data-a="${p.a}" data-b="${p.b}">${p.label}</button>`;
        }).join("");
        box.querySelectorAll(".vl-preset-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            SoundFX.tap();
            this.params = { a: Number(btn.dataset.a), b: Number(btn.dataset.b) };
            this.renderControls();
            this.renderFrame(false);
          });
        });
      } else if (lesson.explorerType === "shapes") {
        box.innerHTML = lesson.presets.map((p) => `
          <button type="button" class="vl-preset-btn ${p.mode === this.params.mode ? "active" : ""}" data-mode="${p.mode}">${p.label}</button>
        `).join("");
        box.querySelectorAll(".vl-preset-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            SoundFX.tap();
            this.params = { mode: btn.dataset.mode };
            this.renderControls();
            this.renderFrame(false);
          });
        });
      } else if (lesson.explorerType === "snowflake") {
        box.innerHTML = `
          <label class="vl-slider-box">
            <span>🌡️ 拖动高空温度：</span>
            <input type="range" id="vl-temp-slider" min="-12" max="24" step="2" value="${this.params.temp}" />
            <span id="vl-temp-readout">${this.params.temp}°C</span>
          </label>
        `;
        const slider = document.getElementById("vl-temp-slider");
        slider.addEventListener("input", () => {
          this.params.temp = Number(slider.value);
          document.getElementById("vl-temp-readout").textContent = `${this.params.temp}°C`;
          this.renderSvg();
        });
      }
    },

    formatTemplate(str) {
      const lesson = this.currentLesson();
      if (lesson.explorerType !== "make_ten") return str;
      const a = this.params.a;
      const b = this.params.b;
      const need = 10 - a;
      const rem = b - need;
      const sum = a + b;
      return str
        .replace(/\{a\}/g, a)
        .replace(/\{b\}/g, b)
        .replace(/\{need\}/g, need)
        .replace(/\{rem\}/g, rem)
        .replace(/\{sum\}/g, sum);
    },

    renderFrame(speakNow = false) {
      const lesson = this.currentLesson();
      const chap = lesson.chapters[this.chapterIndex];
      document.getElementById("vl-lesson-tag").textContent = lesson.tag;
      document.getElementById("vl-lesson-name").textContent = lesson.title;
      document.getElementById("vl-caption-box").textContent = this.formatTemplate(chap.caption);
      document.getElementById("vl-simplification-text").textContent = `简化说明：${lesson.simplification}`;
      document.getElementById("vl-source-text").textContent = lesson.source;

      // 章节按钮与进度条
      const chRow = document.getElementById("vl-chapters-row");
      chRow.className = `vl-chapters-row ${lesson.chapters.length === 3 ? "cols-3" : ""}`;
      chRow.innerHTML = lesson.chapters.map((c, idx) => `
        <button type="button" class="vl-chap-btn ${idx === this.chapterIndex ? "active" : ""}" data-chap="${idx}">${c.label}</button>
      `).join("");
      chRow.querySelectorAll(".vl-chap-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          this.stopPlay();
          this.chapterIndex = Number(btn.dataset.chap);
          this.renderFrame(true);
        });
      });

      const scrubber = document.getElementById("vl-scrubber");
      scrubber.max = String(lesson.chapters.length - 1);
      scrubber.value = String(this.chapterIndex);

      const claimed = this.app.state.visualCompleted.includes(lesson.id);
      const claimBtn = document.getElementById("btn-vl-claim");
      claimBtn.textContent = claimed
        ? "✅ 已学完本节图解（可随时回看或切换上面其他图解）"
        : `✨ 我看懂啦！领取 +${lesson.reward} ❄️ 雪花币 & +${lesson.exp} 雪灵经验`;

      document.getElementById("vl-tooltip").classList.add("hidden");
      this.renderSvg();

      if (speakNow) {
        VoiceSpeaker.speak(this.formatTemplate(chap.speak));
      }
    },

    renderSvg() {
      const lesson = this.currentLesson();
      const stage = document.getElementById("vl-stage");
      let svg = "";

      if (lesson.explorerType === "make_ten") {
        const { a, b } = this.params;
        const need = 10 - a;
        const rem = b - need;
        const step = this.chapterIndex; // 0:intro, 1:split, 2:move, 3:total

        // 绘制 10 格阵 (2行5列)
        let cells = "";
        for (let i = 0; i < 10; i++) {
          const col = i % 5;
          const row = Math.floor(i / 5);
          const cx = 36 + col * 32;
          const cy = 54 + row * 34;
          const isBlue = i < a;
          const isMovedOrange = !isBlue && step >= 2;
          cells += `<rect x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="6" fill="${step >= 2 ? "#e8faf0" : "#ffffff"}" stroke="${step >= 2 ? "#2a9d6f" : "#9dc6ec"}" stroke-width="1.8" class="vl-clickable" data-tip="这是十格阵里的第 ${i + 1} 格，住满 10 格正好是 1 个十！" />`;
          if (isBlue) {
            cells += `<circle cx="${cx}" cy="${cy}" r="9" fill="#348fe2" class="vl-clickable" data-tip="左边原有的蓝雪球，一共 ${a} 颗！" />`;
          } else if (isMovedOrange) {
            cells += `<circle cx="${cx}" cy="${cy}" r="9" fill="#ff7a3d" class="vl-clickable" data-tip="从右边借过来凑十的橙雪球（共借了 ${need} 颗）！" />`;
          } else {
            cells += `<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="#ff7a3d" stroke-dasharray="3 2" stroke-width="1.6" class="vl-clickable" data-tip="十格阵还空着，一共缺 ${need} 颗就凑成 10！" />`;
          }
        }

        // 右侧剩余橙球
        let rightDots = "";
        const showRightCount = step >= 2 ? rem : b;
        for (let j = 0; j < showRightCount; j++) {
          const col = j % 3;
          const row = Math.floor(j / 3);
          const rx = 228 + col * 28;
          const ry = 54 + row * 34;
          const isSplitTeam = step === 1 && j < need;
          rightDots += `<circle cx="${rx}" cy="${ry}" r="9.5" fill="${isSplitTeam ? "#ff9f1c" : "#ff7a3d"}" stroke="${isSplitTeam ? "#c75a00" : "none"}" stroke-width="2" class="vl-clickable" data-tip="${isSplitTeam ? `这 ${need} 颗准备飞过去帮忙凑十！` : `右边剩下的 ${rem} 颗橙雪球！`}" />`;
        }

        const bannerText = step === 0
          ? `${a} + ${b} = ?  （十格阵还差 ${need} 格满 10）`
          : step === 1
            ? `把 ${b} 拆成 ${need} 和 ${rem}`
            : step === 2
              ? `${a} + ${need} = 10，还剩 ${rem}`
              : `10 + ${rem} = ${a + b}  🎉 答对啦！`;

        svg = `
          <svg viewBox="0 0 320 160">
            <text x="160" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="#1d3247">${bannerText}</text>
            <rect x="16" y="34" width="170" height="80" rx="12" fill="#eef6ff" stroke="${step >= 2 ? "#2a9d6f" : "#b9d7f5"}" stroke-width="2" />
            ${cells}
            <text x="101" y="132" text-anchor="middle" font-size="12" font-weight="800" fill="${step >= 2 ? "#1e855a" : "#3b6c9c"}">${step >= 2 ? "凑满 10 啦！" : `十格阵 (${a}/10)`}</text>
            <rect x="206" y="34" width="98" height="80" rx="12" fill="#fff7ef" stroke="#f7cfa6" stroke-width="2" />
            ${rightDots}
            <text x="255" y="132" text-anchor="middle" font-size="12" font-weight="800" fill="#b35c14">${step >= 2 ? `剩下 ${rem} 颗` : `右边 ${b} 颗`}</text>
            ${step === 1 ? `<path d="M210,72 Q194,50 176,72" fill="none" stroke="#ff7a3d" stroke-width="2.5" marker-end="url(#arr)" />` : ""}
          </svg>
        `;
      } else if (lesson.explorerType === "shapes") {
        const mode = this.params.mode;
        const step = this.chapterIndex; // 0:apart, 1:close, 2:merged
        const gap = step === 0 ? 34 : step === 1 ? 10 : 0;

        if (mode === "square") {
          svg = `
            <svg viewBox="0 0 320 160">
              <g transform="translate(${-gap}, 0)" class="vl-clickable" data-tip="左上直角三角形：有 3 条边、3 个角，其中一个角是方方正正的直角！">
                <polygon points="115,32 205,32 115,122" fill="#4fa8ff" stroke="#1e73c6" stroke-width="2.5" />
              </g>
              <g transform="translate(${gap}, 0)" class="vl-clickable" data-tip="右下直角三角形：和蓝色三角形一模一样，斜边拼在一起就是正方形！">
                <polygon points="205,32 205,122 115,122" fill="${step === 2 ? "#2a9d6f" : "#ff9f1c"}" stroke="${step === 2 ? "#1b7853" : "#d46f00"}" stroke-width="2.5" />
              </g>
              <text x="160" y="148" text-anchor="middle" font-size="13" font-weight="900" fill="#1d3247">
                ${step === 2 ? "✨ 拼成了一个四边相等的正方形！" : "两个一样的直角三角形正在靠近..."}
              </text>
            </svg>
          `;
        } else if (mode === "rect") {
          svg = `
            <svg viewBox="0 0 320 160">
              <rect x="${96 - gap}" y="42" width="64" height="64" rx="4" fill="#4fa8ff" stroke="#1e73c6" stroke-width="2.5" class="vl-clickable" data-tip="左边正方形：4条边一样长！" />
              <rect x="${160 + gap}" y="42" width="64" height="64" rx="4" fill="${step === 2 ? "#2a9d6f" : "#ff9f1c"}" stroke="${step === 2 ? "#1b7853" : "#d46f00"}" stroke-width="2.5" class="vl-clickable" data-tip="右边正方形：和左边一样大，并排贴合变成长方形！" />
              <text x="160" y="138" text-anchor="middle" font-size="13" font-weight="900" fill="#1d3247">
                ${step === 2 ? "✨ 两个小正方形拼成了大长方形！" : "两个正方形并排对齐中..."}
              </text>
            </svg>
          `;
        } else {
          const lift = step === 0 ? -24 : step === 1 ? -8 : 0;
          svg = `
            <svg viewBox="0 0 320 160">
              <rect x="122" y="76" width="76" height="54" rx="4" fill="#ffd166" stroke="#c98f00" stroke-width="2.5" class="vl-clickable" data-tip="长方形墙身：稳稳地托住小屋顶！" />
              <rect x="148" y="96" width="24" height="34" rx="3" fill="#ffffff" stroke="#c98f00" stroke-width="2" />
              <g transform="translate(0, ${lift})" class="vl-clickable" data-tip="三角形屋顶：尖尖的顶能挡住冬天的积雪！">
                <polygon points="160,28 110,76 210,76" fill="#e84855" stroke="#b82c38" stroke-width="2.5" />
              </g>
              <text x="160" y="150" text-anchor="middle" font-size="13" font-weight="900" fill="#1d3247">
                ${step === 2 ? "✨ 三角形 + 长方形 = 温暖小雪屋！" : "把三角形屋顶慢慢放下来..."}
              </text>
            </svg>
          `;
        }
      } else {
        // snowflake explorer
        const temp = this.params.temp;
        const step = this.chapterIndex;
        const isFreezing = temp <= 0;
        const isWarm = temp >= 10;
        const precipIcon = isFreezing ? "❄️" : isWarm ? "💧" : "🌨️";
        const stateText = isFreezing
          ? `${temp}°C（零下）：水汽结成六角形雪花！`
          : isWarm
            ? `${temp}°C（暖和）：高空太暖，会落下小雨滴！`
            : `${temp}°C（微冷）：半雨半雪的雨夹雪！`;

        svg = `
          <svg viewBox="0 0 320 165">
            <rect x="0" y="0" width="320" height="165" rx="14" fill="${isFreezing ? "#e6f3ff" : "#eef8ff"}" />
            <circle cx="44" cy="36" r="18" fill="#ffd166" class="vl-clickable" data-tip="太阳公公把河水晒暖，让水变成水蒸气升上天空！" />
            <path d="M18,144 Q160,130 302,144 L302,165 L18,165 Z" fill="#63b3ed" opacity="0.7" class="vl-clickable" data-tip="这是小河里的液态水，水循环从这里出发！" />
            ${step >= 0 ? `<text x="68" y="114" font-size="14" fill="#348fe2" class="vl-clickable" data-tip="水蒸气像隐形的小精灵一样往高空飞！">⬆️ 💨 水汽上升</text>` : ""}
            ${step >= 1 ? `
              <g class="vl-clickable" data-tip="水蒸气在高空遇冷抱团，变成松软的小云朵！">
                <circle cx="176" cy="52" r="22" fill="#ffffff" stroke="#b9d7f5" stroke-width="2" />
                <circle cx="204" cy="48" r="26" fill="#ffffff" stroke="#b9d7f5" stroke-width="2" />
                <circle cx="234" cy="54" r="20" fill="#ffffff" stroke="#b9d7f5" stroke-width="2" />
                <text x="205" y="55" text-anchor="middle" font-size="12" font-weight="900" fill="#1f6cb8">${temp}°C</text>
              </g>
            ` : ""}
            ${step >= 2 ? `
              <g class="vl-clickable" data-tip="${isFreezing ? "因为水分子的排列方式，天然雪花都是漂亮的六角形！" : "高于 0°C 时冰晶会融化成小水滴哦！"}">
                <text x="282" y="58" text-anchor="middle" font-size="28">${precipIcon}</text>
              </g>
            ` : ""}
            ${step >= 3 ? `
              <text x="176" y="102" font-size="20">${precipIcon}</text>
              <text x="210" y="116" font-size="22">${precipIcon}</text>
              <text x="242" y="98" font-size="19">${precipIcon}</text>
            ` : ""}
            <text x="160" y="157" text-anchor="middle" font-size="12" font-weight="900" fill="#1d3247">${stateText}</text>
          </svg>
        `;
      }

      stage.innerHTML = svg;
      stage.querySelectorAll(".vl-clickable").forEach((el) => {
        el.addEventListener("click", () => {
          SoundFX.tap();
          const tip = document.getElementById("vl-tooltip");
          tip.textContent = `💡 ${el.dataset.tip}`;
          tip.classList.remove("hidden");
        });
      });
    },

    togglePlay() {
      if (this.playing) {
        this.stopPlay();
      } else {
        this.playing = true;
        document.getElementById("btn-vl-play").textContent = "⏸ 暂停动画";
        const lesson = this.currentLesson();
        if (this.chapterIndex >= lesson.chapters.length - 1) {
          this.chapterIndex = 0;
        }
        this.renderFrame(true);
        this.scheduleNext();
      }
    },

    scheduleNext() {
      clearTimeout(this.playTimer);
      if (!this.playing) return;
      const delayMs = Math.round(3200 / this.speeds[this.speedIdx]);
      this.playTimer = setTimeout(() => {
        const lesson = this.currentLesson();
        if (this.chapterIndex + 1 < lesson.chapters.length) {
          this.chapterIndex += 1;
          this.renderFrame(true);
          this.scheduleNext();
        } else {
          this.stopPlay();
        }
      }, delayMs);
    },

    stopPlay() {
      this.playing = false;
      clearTimeout(this.playTimer);
      const btn = document.getElementById("btn-vl-play");
      if (btn) btn.textContent = "▶ 播放动画";
    },

    stepBy(delta) {
      this.stopPlay();
      const lesson = this.currentLesson();
      const next = Math.max(0, Math.min(lesson.chapters.length - 1, this.chapterIndex + delta));
      this.chapterIndex = next;
      this.renderFrame(true);
    },

    cycleSpeed() {
      this.speedIdx = (this.speedIdx + 1) % this.speeds.length;
      document.getElementById("btn-vl-speed").textContent = `${this.speeds[this.speedIdx].toFixed(1)}x`;
    }
  };

  /* ==========================================================================
     5. 主应用控制器 (App)
     ========================================================================== */
  const App = {
    state: null,
    activeTab: "adventure",
    timerId: null,
    celebrationHandlers: { primary: null, secondary: null },

    session: {
      type: "free", // 'free' | 'level' | 'boss'
      levelDay: null,
      mode: null,
      items: [],
      index: 0,
      solvedCurrent: false,
      earnedCoins: 0,
      combo: 0,
      bossHp: 0,
      bossMaxHp: 0,
      bossName: "",
      bossIcon: "👹"
    },

    init() {
      this.state = StorageManager.load();
      SoundFX.enabled = this.state.settings.soundEnabled;
      VoiceSpeaker.enabled = this.state.settings.voiceEnabled;

      this.cacheDom();
      this.spawnBackgroundSnow();
      this.renderPartsStrip();
      this.bindEvents();
      VisualLearningPlayer.init(this);
      this.renderAll();
      this.startStudyTimer();
    },

    cacheDom() {
      this.dom = {
        snowCoins: document.getElementById("snow-coins"),
        todaySnow: document.getElementById("today-snowflakes"),
        streakDays: document.getElementById("streak-days"),
        timerText: document.getElementById("study-timer-text"),
        goalFill: document.getElementById("daily-goal-fill"),
        goalHint: document.getElementById("daily-goal-hint"),
        statSnowPill: document.getElementById("stat-snowflakes"),
        btnVoice: document.getElementById("btn-voice-toggle"),
        btnSound: document.getElementById("btn-sound-toggle"),
        btnParent: document.getElementById("btn-parent-modal"),

        navBtns: Array.from(document.querySelectorAll(".nav-btn")),
        tabPanels: {
          adventure: document.getElementById("panel-adventure"),
          visual: document.getElementById("panel-visual"),
          town: document.getElementById("panel-town"),
          pet: document.getElementById("panel-pet")
        },

        // Tab 1
        heroZoneLabel: document.getElementById("hero-zone-label"),
        heroLevelTitle: document.getElementById("hero-level-title"),
        heroLevelSub: document.getElementById("hero-level-sub"),
        heroCtaReward: document.getElementById("hero-cta-reward"),
        wrongCountBadge: document.getElementById("wrong-count-badge"),
        btnPlayCurrentDay: document.getElementById("btn-play-current-day"),
        btnWrongBoss: document.getElementById("btn-wrong-boss"),
        termTabs: Array.from(document.querySelectorAll(".term-tab")),
        mgCards: Array.from(document.querySelectorAll(".mg-card")),
        mapClearedCount: document.getElementById("map-cleared-count"),
        adventureMapList: document.getElementById("adventure-map-list"),

        // Tab 3 Town
        snowmanSvg: document.getElementById("snowman-svg"),
        snowmanBadge: document.getElementById("snowman-badge"),
        snowmanBubble: document.getElementById("snowman-bubble"),
        sparkleBurst: document.getElementById("sparkle-burst"),
        litCount: document.getElementById("lit-count"),
        partsStrip: document.getElementById("parts-strip"),
        btnOpenGacha: document.getElementById("btn-open-gacha"),
        gachaCostLabel: document.getElementById("gacha-cost-label"),
        btnNewSnowman: document.getElementById("btn-new-snowman"),
        shopTabs: Array.from(document.querySelectorAll(".shop-tab")),
        shopGrid: document.getElementById("shop-grid"),

        // Tab 4 Pet
        petStageBadge: document.getElementById("pet-stage-badge"),
        petNameHeading: document.getElementById("pet-name-heading"),
        petExpNum: document.getElementById("pet-exp-num"),
        petBubble: document.getElementById("pet-bubble"),
        petStageWrap: document.getElementById("pet-stage-wrap"),
        petHearts: document.getElementById("pet-hearts"),
        petSvgHost: document.getElementById("pet-svg-host"),
        petExpLabel: document.getElementById("pet-exp-label"),
        petExpProgressText: document.getElementById("pet-exp-progress-text"),
        petExpFill: document.getElementById("pet-exp-fill"),
        btnFeedPet: document.getElementById("btn-feed-pet"),
        btnPetTalk: document.getElementById("btn-pet-talk"),
        petFormsGrid: document.getElementById("pet-forms-grid"),
        petRoadmap: document.getElementById("pet-roadmap"),

        // Quiz Modal
        quizModal: document.getElementById("quiz-modal"),
        btnQuizClose: document.getElementById("btn-quiz-close"),
        quizTermBadge: document.getElementById("quiz-term-badge"),
        quizCategoryTitle: document.getElementById("quiz-category-title"),
        quizSessionSnow: document.getElementById("quiz-session-snow"),
        bossArena: document.getElementById("boss-arena"),
        bossAvatar: document.getElementById("boss-avatar"),
        bossNameLabel: document.getElementById("boss-name-label"),
        bossHearts: document.getElementById("boss-hearts"),
        bossTaunt: document.getElementById("boss-taunt"),
        quizProgressDots: document.getElementById("quiz-progress-dots"),
        comboPill: document.getElementById("combo-pill"),
        quizPrompt: document.getElementById("quiz-prompt"),
        btnQuizSpeak: document.getElementById("btn-quiz-speak"),
        quizStage: document.getElementById("quiz-stage"),
        quizFeedback: document.getElementById("quiz-feedback"),
        quizChoices: document.getElementById("quiz-choices"),
        btnQuizHint: document.getElementById("btn-quiz-hint"),
        btnQuizNext: document.getElementById("btn-quiz-next"),

        // Gacha Modal
        gachaModal: document.getElementById("gacha-modal"),
        gachaCapsule: document.getElementById("gacha-capsule"),
        gachaResult: document.getElementById("gacha-result"),
        btnPullGacha: document.getElementById("btn-pull-gacha"),
        btnCloseGacha: document.getElementById("btn-close-gacha"),

        // Celebration Modal
        celebrationModal: document.getElementById("celebration-modal"),
        celebrationIcon: document.getElementById("celebration-icon"),
        celebrationTitle: document.getElementById("celebration-title"),
        celebrationDesc: document.getElementById("celebration-desc"),
        btnCelPrimary: document.getElementById("btn-celebration-primary"),
        btnCelSecondary: document.getElementById("btn-celebration-secondary"),

        // Parent Modal
        parentModal: document.getElementById("parent-modal"),
        btnParentClose: document.getElementById("btn-parent-close"),
        pTotalSnow: document.getElementById("p-total-snow"),
        pTotalDays: document.getElementById("p-total-days"),
        pMapDone: document.getElementById("p-map-done"),
        pAccuracy: document.getElementById("p-accuracy"),
        pWrongNum: document.getElementById("p-wrong-num"),
        checkinCalendar: document.getElementById("checkin-calendar"),
        btnResetData: document.getElementById("btn-reset-data")
      };
    },

    spawnBackgroundSnow() {
      const layer = document.getElementById("snowfall-layer");
      if (!layer) return;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 16; i++) {
        const flake = document.createElement("span");
        flake.className = "bg-flake";
        const size = 4 + (i % 5) * 1.5;
        flake.style.width = `${size}px`;
        flake.style.height = `${size}px`;
        flake.style.left = `${(i * 6.3) % 100}%`;
        flake.style.animationDuration = `${7 + (i % 6) * 2.2}s`;
        flake.style.animationDelay = `-${(i * 1.3) % 10}s`;
        flake.style.setProperty("--drift", `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 9)}px`);
        frag.appendChild(flake);
      }
      layer.appendChild(frag);
    },

    renderPartsStrip() {
      this.dom.partsStrip.innerHTML = DATA.SNOWMAN_PARTS.map((p) => `
        <div class="part-chip" data-chip-part="${p.id}" title="${p.name}">
          <span class="chip-emoji">${p.emoji}</span>
          <span>${p.shortName}</span>
        </div>
      `).join("");
    },

    switchTab(tabName) {
      this.activeTab = tabName;
      VisualLearningPlayer.stopPlay();
      VoiceSpeaker.stop();
      this.dom.navBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
      Object.entries(this.dom.tabPanels).forEach(([k, panel]) => {
        panel.classList.toggle("active", k === tabName);
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    bindEvents() {
      // 底部 4 Tab 导航
      this.dom.navBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          this.switchTab(btn.dataset.tab);
        });
      });

      // 语音 / 音效 / 家长中心
      this.dom.btnVoice.addEventListener("click", () => {
        this.state.settings.voiceEnabled = !this.state.settings.voiceEnabled;
        VoiceSpeaker.enabled = this.state.settings.voiceEnabled;
        if (!VoiceSpeaker.enabled) VoiceSpeaker.stop();
        StorageManager.save(this.state);
        this.renderHeader();
        SoundFX.tap();
      });

      this.dom.btnSound.addEventListener("click", () => {
        this.state.settings.soundEnabled = !this.state.settings.soundEnabled;
        SoundFX.enabled = this.state.settings.soundEnabled;
        StorageManager.save(this.state);
        this.renderHeader();
        if (SoundFX.enabled) SoundFX.tap();
      });

      this.dom.btnParent.addEventListener("click", () => { SoundFX.tap(); this.openParentModal(); });
      this.dom.btnParentClose.addEventListener("click", () => this.dom.parentModal.classList.add("hidden"));
      this.dom.parentModal.addEventListener("click", (e) => {
        if (e.target === this.dom.parentModal) this.dom.parentModal.classList.add("hidden");
      });
      this.dom.btnResetData.addEventListener("click", () => {
        if (window.confirm("确定要清空所有本地学习进度、雪花币、小镇装扮和雪灵记录吗？")) {
          this.state = StorageManager.resetAll();
          SoundFX.enabled = this.state.settings.soundEnabled;
          VoiceSpeaker.enabled = this.state.settings.voiceEnabled;
          VisualLearningPlayer.renderTabs();
          VisualLearningPlayer.renderFrame(false);
          this.renderAll();
          this.openParentModal();
        }
      });

      // TAB 1: 当前主线关卡 + 错题打雪怪 + 4大微游戏 + 学期筛选
      this.dom.btnPlayCurrentDay.addEventListener("click", () => {
        SoundFX.tap();
        const nextLevel = this.getNextLevel();
        this.startAdventureLevel(nextLevel);
      });

      this.dom.btnWrongBoss.addEventListener("click", () => {
        SoundFX.tap();
        this.startBossBattle({
          title: "错题雪怪大反击",
          bossName: "错题小雪怪",
          bossIcon: "👹",
          taunt: this.state.wrongIds.length > 0
            ? `哼哼！我抓走了你的 ${this.state.wrongIds.length} 道错题，答对就把它们抢回去！`
            : "现在没有错题啦！来一场综合复习雪怪挑战吧！",
          term: this.state.settings.termFilter,
          reward: 12,
          levelDay: null
        });
      });

      this.dom.termTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          SoundFX.tap();
          this.state.settings.termFilter = tab.dataset.term;
          StorageManager.save(this.state);
          this.renderAdventure();
        });
      });

      this.dom.mgCards.forEach((card) => {
        card.addEventListener("click", () => {
          SoundFX.tap();
          this.startFreeMiniGame(card.dataset.mode);
        });
      });

      // TAB 2: VisualLearning 控制器
      document.getElementById("btn-vl-speak").addEventListener("click", () => {
        const lesson = VisualLearningPlayer.currentLesson();
        const chap = lesson.chapters[VisualLearningPlayer.chapterIndex];
        VoiceSpeaker.speak(VisualLearningPlayer.formatTemplate(chap.speak), true);
      });
      document.getElementById("btn-vl-prev").addEventListener("click", () => { SoundFX.tap(); VisualLearningPlayer.stepBy(-1); });
      document.getElementById("btn-vl-next").addEventListener("click", () => { SoundFX.tap(); VisualLearningPlayer.stepBy(1); });
      document.getElementById("btn-vl-play").addEventListener("click", () => { SoundFX.tap(); VisualLearningPlayer.togglePlay(); });
      document.getElementById("btn-vl-speed").addEventListener("click", () => { SoundFX.tap(); VisualLearningPlayer.cycleSpeed(); });
      document.getElementById("vl-scrubber").addEventListener("input", (e) => {
        VisualLearningPlayer.stopPlay();
        VisualLearningPlayer.chapterIndex = Number(e.target.value);
        VisualLearningPlayer.renderFrame(false);
      });
      document.getElementById("btn-vl-claim").addEventListener("click", () => {
        const lesson = VisualLearningPlayer.currentLesson();
        if (this.state.visualCompleted.includes(lesson.id)) {
          SoundFX.tap();
          this.openCelebration({
            icon: "🎓",
            title: "已经领过本课奖励啦",
            desc: "你已经掌握了这节可视化图解，可以试试切换上方其他图解课，或去冒险关卡实战！",
            primaryLabel: "去冒险实战",
            onPrimary: () => this.switchTab("adventure")
          });
          return;
        }
        const prevStage = getPetStageInfo(this.state.pet.exp).stage;
        this.state.visualCompleted.push(lesson.id);
        this.state.pet.exp += lesson.exp;
        StorageManager.awardCoins(this.state, lesson.reward, true);
        const evolved = getPetStageInfo(this.state.pet.exp).stage > prevStage;
        SoundFX.lightUp();
        VisualLearningPlayer.renderTabs();
        VisualLearningPlayer.renderFrame(false);
        this.renderAll();
        VoiceSpeaker.speak(`太棒了！你学会了${lesson.title}，获得${lesson.reward}朵雪花币！`);
        this.openCelebration({
          icon: evolved ? "✨🥚" : lesson.icon,
          title: evolved ? "学完图解，小雪灵进化啦！" : "图解课堂完成！",
          desc: `获得 +${lesson.reward} ❄️ 雪花币和 +${lesson.exp} 雪灵经验！快去看看雪人小镇或小雪灵吧！`,
          primaryLabel: evolved ? "去看雪灵进化" : "继续探索图解",
          onPrimary: () => { if (evolved) this.switchTab("pet"); }
        });
      });

      // TAB 3: 雪人部位互动 + 商店筛选 + 扭蛋机 + 堆新雪人
      DATA.SNOWMAN_PARTS.forEach((part) => {
        const el = document.getElementById(`part-${part.id}`);
        if (!el) return;
        el.addEventListener("click", () => {
          SoundFX.tap();
          el.classList.remove("wiggle");
          void el.offsetWidth;
          el.classList.add("wiggle");
          const isLit = this.state.snowman.litParts.includes(part.id);
          const msg = isLit ? `「${part.name}」已经点亮啦！${part.praise}` : `答对闯关题目，就能点亮「${part.name}」哦！`;
          this.showTownBubble(msg);
          VoiceSpeaker.speak(msg);
        });
      });

      this.dom.shopTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          SoundFX.tap();
          this.state.settings.shopFilter = tab.dataset.shop;
          StorageManager.save(this.state);
          this.renderShop();
        });
      });

      this.dom.btnNewSnowman.addEventListener("click", () => {
        SoundFX.lightUp();
        this.state.snowman.litParts = [];
        StorageManager.save(this.state);
        this.renderTown();
        this.showTownBubble("新雪人准备好啦，去冒险赚雪花再次点亮它吧！");
      });

      this.dom.btnOpenGacha.addEventListener("click", () => { SoundFX.tap(); this.openGachaModal(); });
      this.dom.btnCloseGacha.addEventListener("click", () => this.dom.gachaModal.classList.add("hidden"));
      this.dom.btnPullGacha.addEventListener("click", () => this.pullGacha());

      // TAB 4: 雪灵摸头、喂雪花、听夸奖
      this.dom.petStageWrap.addEventListener("click", () => this.interactWithPet());
      this.dom.btnFeedPet.addEventListener("click", () => this.feedPet());
      this.dom.btnPetTalk.addEventListener("click", () => this.interactWithPet(true));

      // 答题弹窗按钮
      this.dom.btnQuizClose.addEventListener("click", () => this.closeQuiz());
      this.dom.btnQuizSpeak.addEventListener("click", () => {
        const cur = this.session.items[this.session.index];
        if (cur?.q?.speak) VoiceSpeaker.speak(cur.q.speak, true);
      });
      this.dom.btnQuizHint.addEventListener("click", () => {
        SoundFX.tap();
        const cur = this.session.items[this.session.index];
        if (!cur) return;
        this.dom.quizFeedback.className = "quiz-feedback hint";
        this.dom.quizFeedback.textContent = `💡 ${cur.q.hint}`;
        VoiceSpeaker.speak(cur.q.hint);
      });
      this.dom.btnQuizNext.addEventListener("click", () => {
        SoundFX.tap();
        this.advanceQuestion();
      });

      // 庆祝弹窗按钮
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

    /* ========================================================================
       45分钟每日计时 + 每15分钟护眼提醒
       ======================================================================== */
    startStudyTimer() {
      if (this.timerId) clearInterval(this.timerId);
      this.timerId = setInterval(() => {
        if (document.visibilityState !== "visible") return;
        const rec = StorageManager.ensureTodayRecord(this.state);
        rec.studySeconds += 1;
        if (rec.studySeconds % 5 === 0) StorageManager.save(this.state);
        this.renderTimer(rec.studySeconds);

        // 每满 15 分钟（第 15 分、第 30 分）温馨护眼提醒
        const completedBlocks = Math.floor(rec.studySeconds / DATA.EYE_REST_INTERVAL_SECONDS);
        if (completedBlocks > rec.eyeRestShown && rec.studySeconds < DATA.DAILY_GOAL_SECONDS) {
          rec.eyeRestShown = completedBlocks;
          StorageManager.save(this.state);
          SoundFX.lightUp();
          const mins = completedBlocks * 15;
          VoiceSpeaker.speak(`你已经专心学习${mins}分钟啦！快看看远处，眨眨眼睛休息一下吧！`);
          this.openCelebration({
            icon: "👀🌿",
            title: `护眼小休息 · 已专注 ${mins} 分钟！`,
            desc: "小勇士真棒！先离开屏幕远眺窗外 20 秒、眨眨眼睛，休息好再继续下一段 15 分钟探险哦～",
            primaryLabel: "休息好啦，继续学习！"
          });
        }

        // 达成今日 45 分钟目标
        if (rec.studySeconds >= DATA.DAILY_GOAL_SECONDS && !rec.goal45Celebrated) {
          rec.goal45Celebrated = true;
          StorageManager.awardCoins(this.state, 10, true);
          this.renderHeader();
          SoundFX.evolve();
          VoiceSpeaker.speak("太厉害了！你完成了今天45分钟的寒假学习目标，奖励10朵雪花币，快去休息玩耍吧！");
          this.openCelebration({
            icon: "🏆❄️",
            title: "今日 45 分钟目标达成！",
            desc: "奖励你 +10 ❄️ 努力雪花币！今天的学习任务圆满完成，记得好好放松和保护眼睛哦！",
            primaryLabel: "收下奖励！"
          });
        }
      }, 1000);
    },

    formatMMSS(s) {
      return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    },

    /* ========================================================================
       全局视图渲染
       ======================================================================== */
    renderAll() {
      this.renderHeader();
      this.renderAdventure();
      this.renderTown();
      this.renderShop();
      this.renderPet();
    },

    renderHeader() {
      const rec = StorageManager.ensureTodayRecord(this.state);
      this.dom.snowCoins.textContent = String(this.state.snowCoins);
      this.dom.todaySnow.textContent = String(rec.snowflakes);
      this.dom.streakDays.textContent = String(StorageManager.getStreakDays(this.state));
      this.dom.btnSound.textContent = this.state.settings.soundEnabled ? "🔊" : "🔇";
      this.dom.btnSound.classList.toggle("muted", !this.state.settings.soundEnabled);
      this.dom.btnVoice.textContent = this.state.settings.voiceEnabled ? "🗣️" : "🤫";
      this.dom.btnVoice.classList.toggle("muted", !this.state.settings.voiceEnabled);
      this.renderTimer(rec.studySeconds);
    },

    renderTimer(seconds) {
      this.dom.timerText.textContent = this.formatMMSS(seconds);
      const pct = Math.min(100, Math.round((seconds / DATA.DAILY_GOAL_SECONDS) * 100));
      this.dom.goalFill.style.width = `${pct}%`;
      if (seconds >= DATA.DAILY_GOAL_SECONDS) {
        this.dom.goalHint.textContent = "🎉 今日45分钟达成，记得休息眼睛哦！";
      } else {
        const remainMin = Math.max(1, Math.ceil((DATA.DAILY_GOAL_SECONDS - seconds) / 60));
        const section = Math.min(3, Math.floor(seconds / DATA.EYE_REST_INTERVAL_SECONDS) + 1);
        this.dom.goalHint.textContent = `第${section}/3节 · 距45分目标还差${remainMin}分钟`;
      }
    },

    /* -------------------- TAB 1: 21天冒险地图渲染 -------------------- */
    getNextLevel() {
      const cleared = new Set(this.state.adventure.clearedDays);
      return DATA.ADVENTURE_LEVELS.find((l) => !cleared.has(l.day)) || DATA.ADVENTURE_LEVELS[DATA.ADVENTURE_LEVELS.length - 1];
    },

    renderAdventure() {
      const clearedSet = new Set(this.state.adventure.clearedDays);
      const nextLv = this.getNextLevel();
      const filter = this.state.settings.termFilter;

      this.dom.wrongCountBadge.textContent = String(this.state.wrongIds.length);
      this.dom.heroZoneLabel.textContent = `${nextLv.zone} · 第 ${nextLv.day} 天`;
      this.dom.heroLevelTitle.textContent = `第 ${nextLv.day} 关：${nextLv.title}`;
      this.dom.heroLevelSub.textContent = nextLv.boss
        ? `BOSS 挑战！优先抽出错题和重点，打败${nextLv.bossName}赢大宝箱和免费扭蛋券！`
        : "4种触屏小游戏轮番上阵，每答对一题点亮雪人、赚雪花币、喂大雪灵！";
      this.dom.heroCtaReward.textContent = nextLv.boss
        ? `打败 BOSS 奖励：+${nextLv.reward} ❄️ 雪花币 + 1 张扭蛋券`
        : `通关奖励：+${nextLv.reward} ❄️ 雪花币 & 点亮雪人部位`;

      this.dom.termTabs.forEach((tab) => {
        const active = tab.dataset.term === filter;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });

      this.dom.mapClearedCount.textContent = String(clearedSet.size);
      const maxUnlockedDay = clearedSet.size + 1;

      this.dom.adventureMapList.innerHTML = DATA.ADVENTURE_LEVELS.map((lv) => {
        const isCleared = clearedSet.has(lv.day);
        const isCurrent = lv.day === nextLv.day && !isCleared;
        const isLocked = lv.day > maxUnlockedDay;
        const modeLabel = lv.boss ? "BOSS 战" : lv.mode === "math_fight" ? "打雪仗" : lv.mode === "drag_puzzle" ? "拖拽拼图" : lv.mode === "ice_match" ? "连连看" : "古诗接龙";
        const termLabel = lv.term === "g1s1" ? "上册复习" : lv.term === "g1s2" ? "下册预习" : "综合挑战";

        return `
          <button type="button" class="map-node ${isCleared ? "is-cleared" : ""} ${isCurrent ? "is-current" : ""} ${lv.boss ? "is-boss" : ""} ${isLocked ? "is-locked" : ""}" data-day="${lv.day}" ${isLocked ? "disabled" : ""}>
            <div class="map-badge-circle">${lv.icon}</div>
            <div class="map-node-body">
              <div class="map-node-top">
                <span class="map-day-tag">第 ${lv.day} 天 · ${lv.zone}</span>
              </div>
              <span class="map-node-title">${lv.title}</span>
              <span class="map-node-meta">${modeLabel} · ${termLabel} · 奖励 +${lv.reward}❄️</span>
            </div>
            <span class="map-node-status">${isCleared ? "已通关 ✓" : isCurrent ? "开始" : "🔒"}</span>
          </button>
        `;
      }).join("");

      this.dom.adventureMapList.querySelectorAll(".map-node:not(:disabled)").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          const lv = DATA.ADVENTURE_LEVELS.find((item) => item.day === Number(btn.dataset.day));
          if (lv) this.startAdventureLevel(lv);
        });
      });
    },

    /* -------------------- TAB 3: 冰雪小镇 + 换装 + 商店 + 扭蛋 -------------------- */
    renderTown(justLitPartId = null) {
      const litParts = this.state.snowman.litParts;
      const allLit = litParts.length >= DATA.SNOWMAN_PARTS.length;
      this.dom.litCount.textContent = String(litParts.length);
      const num = this.state.snowman.completedSnowmen + (allLit ? 0 : 1);
      this.dom.snowmanBadge.textContent = allLit ? `🌟 第 ${num} 个满星雪人` : `第 ${num} 个小雪人`;

      // 8 部位点亮状态
      DATA.SNOWMAN_PARTS.forEach((p) => {
        const svgEl = document.getElementById(`part-${p.id}`);
        const chipEl = this.dom.partsStrip.querySelector(`[data-chip-part="${p.id}"]`);
        const isLit = litParts.includes(p.id);
        if (svgEl) {
          svgEl.classList.toggle("is-lit", isLit);
          if (justLitPartId === p.id) {
            svgEl.classList.remove("just-lit");
            void svgEl.offsetWidth;
            svgEl.classList.add("just-lit");
          }
        }
        if (chipEl) chipEl.classList.toggle("is-lit", isLit);
      });

      // 帽子装扮切换
      ["hat_default", "hat_bunny", "hat_astro", "hat_crown"].forEach((id) => {
        const el = document.getElementById(`outfit-${id}`);
        if (el) el.classList.toggle("hidden", this.state.snowman.equippedHat !== id);
      });

      // 围巾/披风/蝴蝶结装扮切换
      const wear = this.state.snowman.equippedWear;
      const capeEl = document.getElementById("outfit-wear_cape");
      const scarfDefEl = document.getElementById("outfit-wear_default");
      const bowEl = document.getElementById("outfit-wear_bowtie");
      if (capeEl) capeEl.classList.toggle("hidden", wear !== "wear_cape");
      if (scarfDefEl) scarfDefEl.classList.toggle("hidden", wear === "wear_bowtie");
      if (bowEl) bowEl.classList.toggle("hidden", wear !== "wear_bowtie");

      // 小镇已摆放建筑/伙伴显示
      const placed = new Set(this.state.town.placedTownItems);
      DATA.SHOP_ITEMS.filter((i) => i.type === "town").forEach((item) => {
        const layer = document.getElementById(`town-layer-${item.id}`);
        if (layer) layer.classList.toggle("hidden", !placed.has(item.id));
      });

      this.dom.btnNewSnowman.classList.toggle("hidden", !allLit);
      this.dom.gachaCostLabel.textContent = this.state.gachaTickets > 0
        ? `免费券 ×${this.state.gachaTickets}`
        : "10❄️";
    },

    renderShop() {
      const filter = this.state.settings.shopFilter || "all";
      this.dom.shopTabs.forEach((t) => t.classList.toggle("active", t.dataset.shop === filter));

      const owned = new Set(this.state.town.ownedItems);
      const placed = new Set(this.state.town.placedTownItems);
      const items = DATA.SHOP_ITEMS.filter((item) => {
        if (filter === "outfit") return item.type === "hat" || item.type === "wear";
        if (filter === "town") return item.type === "town";
        return true;
      });

      this.dom.shopGrid.innerHTML = items.map((item) => {
        const isOwned = owned.has(item.id);
        const isActive = item.type === "hat"
          ? this.state.snowman.equippedHat === item.id
          : item.type === "wear"
            ? this.state.snowman.equippedWear === item.id
            : placed.has(item.id);

        const btnClass = !isOwned ? "shop-btn buy" : isActive ? "shop-btn active" : "shop-btn";
        const btnText = !isOwned
          ? `兑换 ${item.price} ❄️`
          : item.type === "town"
            ? (isActive ? "已摆放在小镇 ✓" : "摆放到小镇")
            : (isActive ? "穿戴中 ✓" : "给雪人换上");

        return `
          <div class="shop-card ${isActive ? "equipped" : ""}">
            <div>
              <div class="shop-card-top">
                <span class="shop-emoji">${item.emoji}</span>
                <span class="shop-rarity">${item.rarity}</span>
              </div>
              <div class="shop-name">${item.name}</div>
              <p class="shop-desc">${item.desc}</p>
            </div>
            <button type="button" class="${btnClass}" data-item-id="${item.id}">${btnText}</button>
          </div>
        `;
      }).join("");

      this.dom.shopGrid.querySelectorAll(".shop-btn").forEach((btn) => {
        btn.addEventListener("click", () => this.handleShopAction(btn.dataset.itemId));
      });
    },

    handleShopAction(itemId) {
      const item = DATA.SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return;
      const owned = new Set(this.state.town.ownedItems);

      if (!owned.has(item.id)) {
        if (this.state.snowCoins < item.price) {
          SoundFX.wrong();
          this.showTownBubble(`还差 ${item.price - this.state.snowCoins} 朵雪花币，去冒险闯关赚雪花吧！`);
          return;
        }
        this.state.snowCoins -= item.price;
        this.state.town.ownedItems.push(item.id);
        SoundFX.lightUp();
        this.applyItem(item, true);
        this.showTownBubble(`太棒啦！成功解锁「${item.name}」！`);
        VoiceSpeaker.speak(`太棒了，解锁了${item.name}！`);
      } else {
        SoundFX.tap();
        this.applyItem(item, false);
      }
      StorageManager.save(this.state);
      this.renderHeader();
      this.renderTown();
      this.renderShop();
    },

    applyItem(item, forceEnable) {
      if (item.type === "hat") {
        this.state.snowman.equippedHat = item.id;
        // 换新帽子时顺手确保帽子部位可见（视觉更爽快）
        if (!this.state.snowman.litParts.includes("hat")) this.state.snowman.litParts.push("hat");
      } else if (item.type === "wear") {
        this.state.snowman.equippedWear = item.id;
        if (!this.state.snowman.litParts.includes("scarf")) this.state.snowman.litParts.push("scarf");
      } else if (item.type === "town") {
        const idx = this.state.town.placedTownItems.indexOf(item.id);
        if (idx === -1) this.state.town.placedTownItems.push(item.id);
        else if (!forceEnable) this.state.town.placedTownItems.splice(idx, 1);
      }
    },

    openGachaModal() {
      this.dom.gachaResult.classList.add("hidden");
      this.dom.gachaCapsule.textContent = "🔮";
      this.dom.btnPullGacha.textContent = this.state.gachaTickets > 0
        ? `🎟️ 用免费扭蛋券扭一次（剩 ${this.state.gachaTickets} 张）`
        : "✨ 花 10 ❄️ 雪花币扭一次！";
      this.dom.gachaModal.classList.remove("hidden");
    },

    pullGacha() {
      const useTicket = this.state.gachaTickets > 0;
      if (!useTicket && this.state.snowCoins < 10) {
        SoundFX.wrong();
        this.dom.gachaResult.classList.remove("hidden");
        this.dom.gachaResult.textContent = "雪花币不足 10 朵哦，先去冒险闯关或看图解课赚雪花吧！";
        return;
      }
      if (useTicket) this.state.gachaTickets -= 1;
      else this.state.snowCoins -= 10;

      SoundFX.lightUp();
      this.dom.gachaCapsule.classList.remove("shaking");
      void this.dom.gachaCapsule.offsetWidth;
      this.dom.gachaCapsule.classList.add("shaking");

      const pool = DATA.SHOP_ITEMS.filter((i) => i.price > 0);
      const unowned = pool.filter((i) => !this.state.town.ownedItems.includes(i.id));
      // 优先抽中未拥有的宝贝，给孩子满满惊喜！
      const prize = unowned.length > 0
        ? unowned[Math.floor(Math.random() * unowned.length)]
        : pool[Math.floor(Math.random() * pool.length)];

      setTimeout(() => {
        this.dom.gachaCapsule.textContent = prize.emoji;
        const already = this.state.town.ownedItems.includes(prize.id);
        this.dom.gachaResult.classList.remove("hidden");
        if (already) {
          this.state.snowCoins += 8;
          this.dom.gachaResult.textContent = `抽到了「${prize.name}」（已拥有），自动返还 8 ❄️ 雪花币！`;
        } else {
          this.state.town.ownedItems.push(prize.id);
          this.applyItem(prize, true);
          this.dom.gachaResult.textContent = `🎉 恭喜获得【${prize.rarity}】「${prize.name}」！已自动装饰到小镇啦！`;
          VoiceSpeaker.speak(`恭喜你抽到了${prize.name}！`);
        }
        StorageManager.save(this.state);
        this.renderHeader();
        this.renderTown();
        this.renderShop();
        this.dom.btnPullGacha.textContent = this.state.gachaTickets > 0
          ? `🎟️ 再扭一次（剩 ${this.state.gachaTickets} 张券）`
          : "✨ 花 10 ❄️ 雪花币再扭一次";
      }, 650);
    },

    showTownBubble(msg) {
      this.dom.snowmanBubble.textContent = msg;
      this.dom.snowmanBubble.style.transform = "scale(1.04)";
      setTimeout(() => { this.dom.snowmanBubble.style.transform = "scale(1)"; }, 220);
    },

    triggerTownSparkle(partId) {
      this.renderTown(partId);
      const burst = this.dom.sparkleBurst;
      burst.innerHTML = "";
      const symbols = ["✨", "❄️", "⭐", "🌟"];
      for (let i = 0; i < 10; i++) {
        const sp = document.createElement("span");
        sp.className = "sparkle-particle";
        sp.textContent = symbols[i % symbols.length];
        const angle = (Math.PI * 2 * i) / 10;
        const dist = 62 + (i % 3) * 24;
        sp.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
        sp.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist)}px`);
        burst.appendChild(sp);
      }
      setTimeout(() => { burst.innerHTML = ""; }, 1000);
    },

    /* -------------------- TAB 4: 魔法雪灵宠物进化 -------------------- */
    buildPetSvg(stage, form) {
      const c = form.color;
      const a = form.accent;
      if (stage === 1) {
        return `
          <svg viewBox="0 0 180 170">
            <ellipse cx="90" cy="146" rx="46" ry="12" fill="#d3e8fc" />
            <ellipse cx="90" cy="92" rx="44" ry="54" fill="#ffffff" stroke="${c}" stroke-width="3.5" />
            <path d="M58,86 L74,76 L88,92 L106,74 L122,88" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="76" cy="108" r="4" fill="${c}" opacity="0.7" />
            <circle cx="104" cy="108" r="4" fill="${c}" opacity="0.7" />
            <text x="90" y="64" text-anchor="middle" font-size="22">${form.icon}</text>
          </svg>
        `;
      }
      if (stage === 2) {
        return `
          <svg viewBox="0 0 180 170">
            <ellipse cx="90" cy="148" rx="48" ry="11" fill="#d3e8fc" />
            <circle cx="90" cy="98" r="46" fill="#ffffff" stroke="${c}" stroke-width="3.5" />
            <ellipse cx="62" cy="60" rx="11" ry="16" fill="${a}" stroke="${c}" stroke-width="2.5" />
            <ellipse cx="118" cy="60" rx="11" ry="16" fill="${a}" stroke="${c}" stroke-width="2.5" />
            <circle cx="74" cy="94" r="5.5" fill="#1d3247" />
            <circle cx="106" cy="94" r="5.5" fill="#1d3247" />
            <circle cx="76" cy="92" r="2" fill="#ffffff" />
            <circle cx="108" cy="92" r="2" fill="#ffffff" />
            <ellipse cx="64" cy="106" rx="7" ry="4" fill="#ff9aa2" opacity="0.75" />
            <ellipse cx="116" cy="106" rx="7" ry="4" fill="#ff9aa2" opacity="0.75" />
            <path d="M80,108 Q90,118 100,108" fill="none" stroke="#1d3247" stroke-width="3" stroke-linecap="round" />
            <text x="90" y="72" text-anchor="middle" font-size="18">${form.icon}</text>
          </svg>
        `;
      }
      if (stage === 3) {
        return `
          <svg viewBox="0 0 180 170">
            <ellipse cx="90" cy="150" rx="52" ry="11" fill="#d3e8fc" />
            <path d="M52,96 L38,144 Q90,156 142,144 L128,96 Z" fill="${c}" opacity="0.88" />
            <circle cx="90" cy="92" r="42" fill="#ffffff" stroke="${c}" stroke-width="3.5" />
            <polygon points="62,56 76,34 90,52 104,34 118,56" fill="${a}" stroke="${c}" stroke-width="2.5" />
            <circle cx="76" cy="88" r="5" fill="#1d3247" />
            <circle cx="104" cy="88" r="5" fill="#1d3247" />
            <path d="M80,104 Q90,113 100,104" fill="none" stroke="#1d3247" stroke-width="3" stroke-linecap="round" />
            <line x1="138" y1="62" x2="148" y2="124" stroke="#ffb800" stroke-width="4" stroke-linecap="round" />
            <text x="138" y="60" text-anchor="middle" font-size="22">${form.icon}</text>
          </svg>
        `;
      }
      return `
        <svg viewBox="0 0 180 170">
          <ellipse cx="90" cy="152" rx="54" ry="10" fill="#d3e8fc" />
          <ellipse cx="90" cy="24" rx="28" ry="6" fill="none" stroke="#ffb800" stroke-width="3.5" />
          <path d="M48,96 Q14,62 30,44 Q50,62 62,84 Z" fill="${a}" stroke="${c}" stroke-width="2.5" />
          <path d="M132,96 Q166,62 150,44 Q130,62 118,84 Z" fill="${a}" stroke="${c}" stroke-width="2.5" />
          <circle cx="90" cy="92" r="44" fill="#ffffff" stroke="${c}" stroke-width="4" />
          <polygon points="82,48 90,26 98,48" fill="#ffb800" />
          <circle cx="75" cy="90" r="5.5" fill="#1d3247" />
          <circle cx="105" cy="90" r="5.5" fill="#1d3247" />
          <circle cx="77" cy="88" r="2" fill="#ffffff" />
          <circle cx="107" cy="88" r="2" fill="#ffffff" />
          <ellipse cx="64" cy="102" rx="7" ry="4" fill="#ff9aa2" opacity="0.8" />
          <ellipse cx="116" cy="102" rx="7" ry="4" fill="#ff9aa2" opacity="0.8" />
          <path d="M78,105 Q90,117 102,105" fill="none" stroke="#1d3247" stroke-width="3.2" stroke-linecap="round" />
          <text x="90" y="72" text-anchor="middle" font-size="20">${form.icon}</text>
        </svg>
      `;
    },

    renderPet() {
      const exp = this.state.pet.exp;
      const stageInfo = getPetStageInfo(exp);
      const form = DATA.PET_FORMS.find((f) => f.id === this.state.pet.form) || DATA.PET_FORMS[0];

      this.dom.petStageBadge.textContent = `${stageInfo.title} · ${form.name}`;
      this.dom.petNameHeading.textContent = `${stageInfo.name}`;
      this.dom.petExpNum.textContent = String(exp);
      this.dom.petSvgHost.innerHTML = this.buildPetSvg(stageInfo.stage, form);
      if (!this._petBubbleInitialized) {
        this.dom.petBubble.textContent = stageInfo.lines[0];
        this._petBubbleInitialized = true;
      }

      if (stageInfo.stage >= 4) {
        this.dom.petExpLabel.textContent = "已达到终极极光形态！";
        this.dom.petExpProgressText.textContent = `${exp} MAX`;
        this.dom.petExpFill.style.width = "100%";
      } else {
        const span = stageInfo.nextExp - stageInfo.minExp;
        const cur = exp - stageInfo.minExp;
        this.dom.petExpLabel.textContent = `距离进化为「${DATA.PET_STAGES[stageInfo.stage].name}」`;
        this.dom.petExpProgressText.textContent = `${exp} / ${stageInfo.nextExp}`;
        this.dom.petExpFill.style.width = `${Math.min(100, Math.round((cur / span) * 100))}%`;
      }

      this.dom.petFormsGrid.innerHTML = DATA.PET_FORMS.map((f) => `
        <button type="button" class="pet-form-btn ${f.id === form.id ? "active" : ""}" data-form="${f.id}">
          <span>${f.icon} ${f.name}</span>
          <small>${f.trait}</small>
        </button>
      `).join("");
      this.dom.petFormsGrid.querySelectorAll(".pet-form-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          SoundFX.tap();
          this.state.pet.form = btn.dataset.form;
          StorageManager.save(this.state);
          this.renderPet();
        });
      });

      const shortLabels = { 1: "冰雪蛋", 2: "小雪团", 3: "小骑士", 4: "极光兽" };
      this.dom.petRoadmap.innerHTML = DATA.PET_STAGES.map((s) => `
        <div class="roadmap-step ${exp >= s.minExp ? "unlocked" : ""}">
          <span class="rm-emoji">${s.emoji}</span>
          <span>${shortLabels[s.stage] || s.name.slice(0, 3)}</span>
        </div>
      `).join("");
    },

    interactWithPet(forceSpeak = false) {
      SoundFX.tap();
      const stageInfo = getPetStageInfo(this.state.pet.exp);
      const line = stageInfo.lines[Math.floor(Math.random() * stageInfo.lines.length)];
      this.dom.petBubble.textContent = line;
      VoiceSpeaker.speak(line, forceSpeak);

      // 冒出小爱心动画
      const hearts = this.dom.petHearts;
      hearts.innerHTML = "";
      for (let i = 0; i < 4; i++) {
        const h = document.createElement("span");
        h.className = "pet-heart";
        h.textContent = i % 2 === 0 ? "💖" : "✨";
        h.style.setProperty("--hx", `${(i - 1.5) * 28}px`);
        hearts.appendChild(h);
      }
      setTimeout(() => { hearts.innerHTML = ""; }, 950);
    },

    feedPet() {
      if (this.state.snowCoins < 3) {
        SoundFX.wrong();
        this.dom.petBubble.textContent = "雪花币不够 3 朵啦，快去冒险闯关赚雪花喂我吧！";
        return;
      }
      const prevStage = getPetStageInfo(this.state.pet.exp).stage;
      this.state.snowCoins -= 3;
      this.state.pet.exp += 15;
      StorageManager.save(this.state);

      const newStageInfo = getPetStageInfo(this.state.pet.exp);
      this.renderHeader();
      this.renderPet();

      if (newStageInfo.stage > prevStage) {
        SoundFX.evolve();
        const msg = `哇！小雪灵吃饱雪花，成功进化为「${newStageInfo.name}」啦！`;
        this.dom.petBubble.textContent = msg;
        VoiceSpeaker.speak(msg);
        this.openCelebration({
          icon: newStageInfo.emoji,
          title: `进化成功 · ${newStageInfo.name}！`,
          desc: `你的悉心陪伴让小雪灵长大啦！继续每天学习，解锁全部 4 种形态吧！`,
          primaryLabel: "摸摸进化后的雪灵！"
        });
      } else {
        SoundFX.correct();
        this.interactWithPet(false);
      }
    },

    /* ========================================================================
       闯关会话启动（主线21天关卡 / 自由4大微游戏 / 错题打雪怪 BOSS 战）
       ======================================================================== */
    pickQuestionsForMode(mode, termFilter, count = 3) {
      const pool = DATA.QUESTION_BANK[mode] || [];
      let list = termFilter === "all" ? [...pool] : pool.filter((q) => q.term === termFilter);
      if (list.length === 0) list = [...pool];
      return shuffle(list).slice(0, Math.min(count, list.length)).map((q) => ({ mode, q }));
    },

    startFreeMiniGame(mode) {
      const count = mode === "ice_match" ? 2 : 3;
      const items = this.pickQuestionsForMode(mode, this.state.settings.termFilter, count);
      this.launchQuizSession({
        type: "free",
        levelDay: null,
        mode,
        title: mode === "math_fight" ? "算术打雪仗" : mode === "drag_puzzle" ? "手指拖拽拼图" : mode === "ice_match" ? "冰雪连连看" : "古诗糖葫芦",
        items,
        rewardBonus: 0
      });
    },

    startAdventureLevel(level) {
      if (level.boss) {
        this.startBossBattle({
          title: `第 ${level.day} 关 · ${level.bossName}`,
          bossName: level.bossName,
          bossIcon: level.icon,
          taunt: level.bossTaunt,
          term: level.term,
          reward: level.reward,
          levelDay: level.day
        });
        return;
      }
      const count = level.mode === "ice_match" ? 2 : 3;
      const items = this.pickQuestionsForMode(level.mode, level.term, count);
      this.launchQuizSession({
        type: "level",
        levelDay: level.day,
        mode: level.mode,
        title: `第 ${level.day} 关 · ${level.title}`,
        items,
        rewardBonus: level.reward
      });
    },

    startBossBattle(opts) {
      // 优先抽取错题本里的题目，不足 4 题则用对应学期综合题补齐
      const chosen = [];
      const usedIds = new Set();
      for (const wid of shuffle(this.state.wrongIds)) {
        const found = findQuestionById(wid);
        if (found && chosen.length < 4) {
          chosen.push(found);
          usedIds.add(wid);
        }
      }
      const fallbackModes = ["math_fight", "drag_puzzle", "poem_chain", "ice_match"];
      let guard = 0;
      while (chosen.length < 4 && guard < 20) {
        const m = fallbackModes[guard % fallbackModes.length];
        const candidates = this.pickQuestionsForMode(m, opts.term || "all", 4);
        const fresh = candidates.find((c) => !usedIds.has(c.q.id));
        if (fresh) {
          chosen.push(fresh);
          usedIds.add(fresh.q.id);
        }
        guard += 1;
      }

      this.launchQuizSession({
        type: "boss",
        levelDay: opts.levelDay,
        mode: "boss",
        title: opts.title,
        items: chosen,
        rewardBonus: opts.reward,
        bossName: opts.bossName,
        bossIcon: opts.bossIcon,
        bossTaunt: opts.taunt
      });
    },

    launchQuizSession(cfg) {
      if (!cfg.items || cfg.items.length === 0) return;
      this.session = {
        type: cfg.type,
        levelDay: cfg.levelDay,
        mode: cfg.mode,
        title: cfg.title,
        items: cfg.items,
        index: 0,
        solvedCurrent: false,
        earnedCoins: 0,
        rewardBonus: cfg.rewardBonus || 0,
        combo: 0,
        bossHp: cfg.items.length,
        bossMaxHp: cfg.items.length,
        bossName: cfg.bossName || "",
        bossIcon: cfg.bossIcon || "👹",
        bossTaunt: cfg.bossTaunt || ""
      };

      this.dom.quizCategoryTitle.textContent = cfg.title;
      this.dom.quizSessionSnow.textContent = "0";
      this.dom.comboPill.classList.add("hidden");

      const isBoss = cfg.type === "boss";
      this.dom.bossArena.classList.toggle("hidden", !isBoss);
      if (isBoss) {
        this.dom.bossAvatar.textContent = this.session.bossIcon;
        this.dom.bossNameLabel.textContent = this.session.bossName;
        this.dom.bossTaunt.textContent = this.session.bossTaunt;
        this.renderBossHearts();
      }

      this.dom.quizModal.classList.remove("hidden");
      this.renderCurrentQuestion();
    },

    renderBossHearts() {
      const full = "❤️".repeat(Math.max(0, this.session.bossHp));
      const empty = "🤍".repeat(Math.max(0, this.session.bossMaxHp - this.session.bossHp));
      this.dom.bossHearts.textContent = full + empty;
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
      this.dom.quizTermBadge.textContent = isBoss ? "BOSS 战" : isPreview ? "下册预习" : "上册复习";
      this.dom.quizTermBadge.className = isBoss ? "quiz-badge boss" : isPreview ? "quiz-badge preview" : "quiz-badge";

      this.dom.quizPrompt.textContent = q.prompt;
      this.dom.quizFeedback.className = "quiz-feedback";
      this.dom.quizFeedback.textContent = "";
      this.dom.btnQuizNext.classList.add("hidden");

      if (mode === "math_fight") this.renderMathFight(q);
      else if (mode === "drag_puzzle") this.renderDragPuzzle(q);
      else if (mode === "ice_match") this.renderIceMatch(q);
      else if (mode === "poem_chain") this.renderPoemChain(q);

      if (q.speak) VoiceSpeaker.speak(q.speak);
    },

    /* ========================================================================
       微游戏 1：⛄ 算术打雪仗（飘浮靶球 + 连击 Combo）
       ======================================================================== */
    renderMathFight(q) {
      let dotsHtml = "";
      if (q.visual) {
        const make = (n, sym) => `<div class="dot-group">${Array.from({ length: n }, () => `<span>${sym}</span>`).join("")}</div>`;
        if (q.visual.op === "+") {
          dotsHtml = `<div class="math-visual-dots">${make(q.visual.a, "🔵")}<span>+</span>${make(q.visual.b, "🟠")}</div>`;
        } else {
          const remain = q.visual.a - q.visual.b;
          dotsHtml = `<div class="math-visual-dots"><div class="dot-group">${
            Array.from({ length: remain }, () => "<span>🔵</span>").join("") +
            Array.from({ length: q.visual.b }, () => `<span style="opacity:0.3;text-decoration:line-through;">🔵</span>`).join("")
          }</div></div>`;
        }
      }

      this.dom.quizStage.innerHTML = `<div class="fight-equation" id="fight-eq">${q.expr}</div>${dotsHtml}`;
      this.dom.quizChoices.className = "quiz-choices single-col";
      this.dom.quizChoices.innerHTML = `<div class="snowball-arena" id="snowball-arena"></div>`;
      const arena = document.getElementById("snowball-arena");

      shuffle(q.choices).forEach((val) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "target-ball";
        btn.textContent = `❄️ ${val}`;
        btn.addEventListener("click", () => {
          if (this.session.solvedCurrent) return;
          if (val === q.answer) {
            btn.classList.add("hit-ok");
            btn.textContent = `💥 ${val}`;
            const eq = document.getElementById("fight-eq");
            if (eq) eq.textContent = q.expr.replace("?", val);
            this.handleQuestionCorrect(q);
          } else {
            this.session.combo = 0;
            this.dom.comboPill.classList.add("hidden");
            SoundFX.wrong();
            StorageManager.recordAnswer(this.state, q.id, false);
            btn.classList.remove("hit-bad");
            void btn.offsetWidth;
            btn.classList.add("hit-bad");
            this.dom.quizFeedback.className = "quiz-feedback retry";
            this.dom.quizFeedback.textContent = "雪球打偏啦，再瞄准算一次～";
          }
        });
        arena.appendChild(btn);
      });
    },

    /* ========================================================================
       微游戏 2：🧩 手指拖拽图形拼图（真 Pointer 拖拽磁吸 + 点击兼容）
       ======================================================================== */
    buildGeoSvg(geoType, solved) {
      const mf = solved ? "#2a9d6f" : "#fff5e8";
      const ms = solved ? "#1f7d57" : "#ff7a3d";
      const md = solved ? "" : 'stroke-dasharray="6 4"';
      if (geoType === "square_from_triangles") {
        return `<svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="puzzle-drop-zone" viewBox="0 0 180 130"><polygon points="45,20 135,20 45,110" fill="#4fa8ff" stroke="#247fd1" stroke-width="2.5" /><polygon points="135,20 135,110 45,110" fill="${mf}" stroke="${ms}" stroke-width="2.8" ${md} />${solved ? "" : '<text x="108" y="88" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}</svg>`;
      }
      if (geoType === "rect_from_squares") {
        return `<svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="puzzle-drop-zone" viewBox="0 0 180 130"><rect x="26" y="33" width="64" height="64" rx="4" fill="#4fa8ff" stroke="#247fd1" stroke-width="2.5" /><rect x="90" y="33" width="64" height="64" rx="4" fill="${mf}" stroke="${ms}" stroke-width="2.8" ${md} />${solved ? "" : '<text x="122" y="73" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}</svg>`;
      }
      if (geoType === "house_roof") {
        return `<svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="puzzle-drop-zone" viewBox="0 0 180 130"><rect x="52" y="64" width="76" height="52" rx="4" fill="#ffd166" stroke="#d99a00" stroke-width="2.5" /><rect x="78" y="84" width="24" height="32" rx="3" fill="#ffffff" stroke="#d99a00" stroke-width="2" /><polygon points="90,14 40,64 140,64" fill="${solved ? "#e84855" : "#fff5e8"}" stroke="${solved ? "#c2303c" : "#ff7a3d"}" stroke-width="2.8" ${md} />${solved ? "" : '<text x="90" y="52" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}</svg>`;
      }
      return `<svg class="geo-puzzle-svg ${solved ? "solved" : ""}" id="puzzle-drop-zone" viewBox="0 0 180 130"><path d="M90,20 A46,46 0 0,0 90,112 Z" fill="#4fa8ff" stroke="#247fd1" stroke-width="2.5" /><path d="M90,20 A46,46 0 0,1 90,112 Z" fill="${mf}" stroke="${ms}" stroke-width="2.8" ${md} />${solved ? "" : '<text x="115" y="76" text-anchor="middle" font-size="22" font-weight="900" fill="#ff7a3d">?</text>'}</svg>`;
    },

    renderDragPuzzle(q) {
      if (q.kind === "pattern") {
        this.dom.quizStage.innerHTML = `
          <div class="pattern-row">
            ${q.sequence.map((tok) => tok === "__SLOT__"
              ? `<div class="pattern-tile drop-zone-active" id="puzzle-drop-zone">?</div>`
              : `<div class="pattern-tile">${tok}</div>`
            ).join("")}
          </div>
          <span class="drag-hint-pill">👆 按住下方积木拖进虚线框（直接点击也可以哦）</span>
        `;
      } else {
        this.dom.quizStage.innerHTML = `
          ${this.buildGeoSvg(q.geoType, false)}
          <span class="drag-hint-pill">👆 按住下方图形拖进虚线框（直接点击也可以哦）</span>
        `;
      }

      this.dom.quizChoices.className = "quiz-choices";
      this.dom.quizChoices.innerHTML = "";

      const evaluateChoice = (choice, btn) => {
        if (this.session.solvedCurrent) return;
        const dropZone = document.getElementById("puzzle-drop-zone");
        if (choice.value === q.answer) {
          if (q.kind === "pattern" && dropZone) {
            dropZone.textContent = choice.value;
            dropZone.classList.add("drop-zone-solved");
          } else {
            this.dom.quizStage.innerHTML = `${this.buildGeoSvg(q.geoType, true)}<span class="drag-hint-pill" style="color:#1b7f56;">✨ 咔哒！磁吸拼合成功！</span>`;
          }
          btn.classList.add("is-correct");
          this.handleQuestionCorrect(q);
        } else {
          this.session.combo = 0;
          this.dom.comboPill.classList.add("hidden");
          SoundFX.wrong();
          StorageManager.recordAnswer(this.state, q.id, false);
          btn.classList.remove("is-wrong");
          void btn.offsetWidth;
          btn.classList.add("is-wrong");
          this.dom.quizFeedback.className = "quiz-feedback retry";
          this.dom.quizFeedback.textContent = "这块积木形状对不上，再换一块试试～";
        }
      };

      shuffle(q.choices).forEach((choice) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball draggable-block";
        const symbol = choice.icon || choice.value;
        btn.innerHTML = `<span>${symbol}</span><span class="choice-sub">${choice.label}</span>`;

        // 支持真手指/鼠标拖拽磁吸 + 短按点击
        btn.addEventListener("pointerdown", (e) => {
          if (this.session.solvedCurrent) return;
          e.preventDefault();
          const startX = e.clientX;
          const startY = e.clientY;
          let moved = false;
          let ghost = null;

          const isNearDropZone = (x, y) => {
            const dz = document.getElementById("puzzle-drop-zone");
            if (!dz) return false;
            const rect = dz.getBoundingClientRect();
            const pad = 28; // 慷慨的儿童磁吸判定范围
            return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
          };

          const onMove = (ev) => {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            if (!moved && Math.hypot(dx, dy) > 8) {
              moved = true;
              ghost = document.createElement("div");
              ghost.className = "drag-ghost";
              ghost.textContent = symbol;
              document.body.appendChild(ghost);
            }
            if (ghost) {
              ghost.style.left = `${ev.clientX}px`;
              ghost.style.top = `${ev.clientY}px`;
              const dz = document.getElementById("puzzle-drop-zone");
              if (dz) dz.classList.toggle("drop-zone-hover", isNearDropZone(ev.clientX, ev.clientY));
            }
          };

          const onUp = (ev) => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
            const dz = document.getElementById("puzzle-drop-zone");
            if (dz) dz.classList.remove("drop-zone-hover");
            if (ghost) ghost.remove();

            if (!moved || isNearDropZone(ev.clientX, ev.clientY)) {
              evaluateChoice(choice, btn);
            }
          };

          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("pointercancel", onUp);
        });

        this.dom.quizChoices.appendChild(btn);
      });
    },

    /* ========================================================================
       微游戏 3：🧊 冰雪连连看（拼音 / 反义词 / 字谜 / 青字家族 / 量词配对）
       ======================================================================== */
    renderIceMatch(q) {
      const leftItems = shuffle(q.pairs.map((p, idx) => ({ idx, text: p.left })));
      const rightItems = shuffle(q.pairs.map((p, idx) => ({ idx, text: p.right })));
      let selectedLeft = null;
      let selectedRight = null;
      let matchedCount = 0;

      this.dom.quizStage.innerHTML = `<div class="drag-hint-pill">❄️ 点击左边和右边能配成一对的冰块，全部消除就过关！（已消除 <strong id="match-cnt">0</strong>/${q.pairs.length}）</div>`;
      this.dom.quizChoices.className = "quiz-choices single-col";
      this.dom.quizChoices.innerHTML = `
        <div class="ice-match-board">
          <div class="ice-col" id="ice-col-left"></div>
          <div class="ice-col" id="ice-col-right"></div>
        </div>
      `;

      const leftCol = document.getElementById("ice-col-left");
      const rightCol = document.getElementById("ice-col-right");

      const tryMatch = () => {
        if (!selectedLeft || !selectedRight) return;
        const lBtn = selectedLeft.btn;
        const rBtn = selectedRight.btn;
        if (selectedLeft.idx === selectedRight.idx) {
          SoundFX.correct();
          lBtn.classList.remove("selected");
          rBtn.classList.remove("selected");
          lBtn.classList.add("matched");
          rBtn.classList.add("matched");
          matchedCount += 1;
          const cntEl = document.getElementById("match-cnt");
          if (cntEl) cntEl.textContent = String(matchedCount);
          selectedLeft = null;
          selectedRight = null;
          if (matchedCount === q.pairs.length) {
            this.handleQuestionCorrect(q);
          }
        } else {
          SoundFX.wrong();
          StorageManager.recordAnswer(this.state, q.id, false);
          lBtn.classList.add("wrong");
          rBtn.classList.add("wrong");
          this.dom.quizFeedback.className = "quiz-feedback retry";
          this.dom.quizFeedback.textContent = "这两块冰块不是一对哦，再找找看～";
          const a = lBtn;
          const b = rBtn;
          selectedLeft = null;
          selectedRight = null;
          setTimeout(() => {
            a.classList.remove("selected", "wrong");
            b.classList.remove("selected", "wrong");
          }, 380);
        }
      };

      leftItems.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ice-tile";
        btn.textContent = item.text;
        btn.addEventListener("click", () => {
          if (btn.classList.contains("matched") || this.session.solvedCurrent) return;
          SoundFX.tap();
          leftCol.querySelectorAll(".ice-tile").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          selectedLeft = { idx: item.idx, btn };
          tryMatch();
        });
        leftCol.appendChild(btn);
      });

      rightItems.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ice-tile col-right";
        btn.textContent = item.text;
        btn.addEventListener("click", () => {
          if (btn.classList.contains("matched") || this.session.solvedCurrent) return;
          SoundFX.tap();
          rightCol.querySelectorAll(".ice-tile").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          selectedRight = { idx: item.idx, btn };
          tryMatch();
        });
        rightCol.appendChild(btn);
      });
    },

    /* ========================================================================
       微游戏 4：🍡 古诗糖葫芦接龙（按顺序串起整句古诗 + 朗读）
       ======================================================================== */
    renderPoemChain(q) {
      let stepIdx = 0;

      this.dom.quizStage.innerHTML = `
        <div class="poem-header-meta">${q.title} · ${q.author}</div>
        <div class="poem-lead-line">${q.leadLine}</div>
        <div class="skewer-track" id="skewer-track">
          ${q.targetChars.map((_, i) => `<div class="skewer-slot" id="skewer-slot-${i}">?</div>`).join("")}
        </div>
      `;

      const pool = shuffle([
        ...q.targetChars.map((ch, i) => ({ ch, py: q.targetPinyin[i] })),
        ...(q.distractors || [])
      ]);

      this.dom.quizChoices.className = "quiz-choices single-col";
      this.dom.quizChoices.innerHTML = `<div class="poem-pool-grid" id="poem-pool"></div>`;
      const poolHost = document.getElementById("poem-pool");

      pool.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-snowball";
        btn.innerHTML = `<span>${item.ch}</span><span class="choice-sub">${item.py}</span>`;
        btn.addEventListener("click", () => {
          if (this.session.solvedCurrent || btn.classList.contains("used")) return;
          const expected = q.targetChars[stepIdx];
          if (item.ch === expected) {
            SoundFX.tap();
            const slot = document.getElementById(`skewer-slot-${stepIdx}`);
            if (slot) {
              slot.textContent = item.ch;
              slot.classList.add("filled");
            }
            btn.classList.add("used");
            stepIdx += 1;
            this.dom.quizFeedback.className = "quiz-feedback success";
            this.dom.quizFeedback.textContent = stepIdx < q.targetChars.length ? "串对一颗！继续串下一个字～" : "🍡 整串古诗糖葫芦完成啦！";
            if (stepIdx >= q.targetChars.length) {
              if (q.fullSpeak) VoiceSpeaker.speak(q.fullSpeak);
              this.handleQuestionCorrect(q);
            }
          } else {
            SoundFX.wrong();
            StorageManager.recordAnswer(this.state, q.id, false);
            btn.classList.remove("is-wrong");
            void btn.offsetWidth;
            btn.classList.add("is-wrong");
            this.dom.quizFeedback.className = "quiz-feedback retry";
            this.dom.quizFeedback.textContent = `这个字还不对哦，想想第 ${stepIdx + 1} 个字念「${q.targetPinyin[stepIdx]}」！`;
          }
        });
        poolHost.appendChild(btn);
      });
    },

    /* ========================================================================
       统一答对结算（连击加币 + BOSS 掉血 + 点亮小雪人 + 雪灵加经验）
       ======================================================================== */
    handleQuestionCorrect(q) {
      this.session.solvedCurrent = true;
      this.session.combo += 1;
      const comboBonus = this.session.combo >= 2 ? 1 : 0;
      const earned = 2 + comboBonus;
      this.session.earnedCoins += earned;
      this.dom.quizSessionSnow.textContent = String(this.session.earnedCoins);

      if (this.session.combo >= 2) {
        this.dom.comboPill.textContent = `🔥 ${this.session.combo} 连击！+${comboBonus}❄️`;
        this.dom.comboPill.classList.remove("hidden");
      }

      const prevStage = getPetStageInfo(this.state.pet.exp).stage;
      StorageManager.recordAnswer(this.state, q.id, true, earned);
      const { newlyLit } = StorageManager.lightUpNextPart(this.state);
      const evolved = getPetStageInfo(this.state.pet.exp).stage > prevStage;

      this.renderHeader();
      if (newlyLit) this.triggerTownSparkle(newlyLit.id);

      // BOSS 战扣血动画
      if (this.session.type === "boss") {
        this.session.bossHp = Math.max(0, this.session.bossHp - 1);
        this.renderBossHearts();
        this.dom.bossAvatar.classList.remove("hit");
        void this.dom.bossAvatar.offsetWidth;
        this.dom.bossAvatar.classList.add("hit");
        SoundFX.bossHit();
        this.dom.bossTaunt.textContent = this.session.bossHp > 0
          ? "哎哟！被你的魔法雪球砸中了！"
          : "呜呜呜，我被打败逃跑啦！宝箱送给你！";
      } else {
        SoundFX.lightUp();
      }

      this.dom.quizFeedback.className = "quiz-feedback success";
      const litText = newlyLit ? ` 点亮雪人「${newlyLit.name}」✨` : "";
      const evoText = evolved ? " 🥚小雪灵进化啦！" : "";
      this.dom.quizFeedback.textContent = `🎉 太棒啦！+${earned} ❄️ 雪花币！${litText}${evoText}`;

      const isLast = this.session.index + 1 >= this.session.items.length;
      this.dom.btnQuizNext.textContent = isLast ? "领取通关大奖励 🏆" : "下一题 →";
      this.dom.btnQuizNext.classList.remove("hidden");
    },

    advanceQuestion() {
      if (this.session.index + 1 < this.session.items.length) {
        this.session.index += 1;
        this.renderCurrentQuestion();
        return;
      }

      // 完成整轮闯关
      let bonusText = "";
      if (this.session.type === "level" && this.session.levelDay) {
        const firstClear = !this.state.adventure.clearedDays.includes(this.session.levelDay);
        if (firstClear) {
          this.state.adventure.clearedDays.push(this.session.levelDay);
          StorageManager.awardCoins(this.state, this.session.rewardBonus, true);
          bonusText = `首次通关额外获得 +${this.session.rewardBonus} ❄️ 雪花币！`;
        } else {
          StorageManager.awardCoins(this.state, 3, true);
          bonusText = "复习通关获得 +3 ❄️ 雪花币！";
        }
      } else if (this.session.type === "boss") {
        if (this.session.levelDay && !this.state.adventure.clearedDays.includes(this.session.levelDay)) {
          this.state.adventure.clearedDays.push(this.session.levelDay);
        }
        this.state.gachaTickets += 1;
        StorageManager.awardCoins(this.state, this.session.rewardBonus, true);
        bonusText = `打败「${this.session.bossName}」！爆出大宝箱 +${this.session.rewardBonus} ❄️ 雪花币 & 1 张免费扭蛋券 🎟️！`;
      } else {
        bonusText = `本轮共收集 ${this.session.earnedCoins} ❄️ 雪花币，小雪灵也长大啦！`;
      }

      this.closeQuiz();
      SoundFX.evolve();
      VoiceSpeaker.speak("恭喜通关！快去冰雪小镇买装扮、抽扭蛋或者喂小雪灵吧！");

      this.openCelebration({
        icon: this.session.type === "boss" ? "🏆🎁" : "☃️🎉",
        title: this.session.type === "boss" ? "打败雪怪 BOSS 啦！" : "闯关大胜利！",
        desc: bonusText,
        primaryLabel: "去小镇逛逛 / 抽扭蛋",
        onPrimary: () => this.switchTab("town"),
        secondaryLabel: "留在这里继续闯关",
        onSecondary: () => {}
      });
    },

    /* -------------------- 通用庆祝弹窗 -------------------- */
    openCelebration({ icon, title, desc, primaryLabel, onPrimary, secondaryLabel, onSecondary }) {
      this.dom.celebrationIcon.textContent = icon || "✨";
      this.dom.celebrationTitle.textContent = title || "太棒了！";
      this.dom.celebrationDesc.textContent = desc || "";
      this.dom.btnCelPrimary.textContent = primaryLabel || "好的！";
      this.celebrationHandlers.primary = onPrimary || null;

      if (secondaryLabel) {
        this.dom.btnCelSecondary.textContent = secondaryLabel;
        this.dom.btnCelSecondary.classList.remove("hidden");
        this.celebrationHandlers.secondary = onSecondary || null;
      } else {
        this.dom.btnCelSecondary.classList.add("hidden");
        this.celebrationHandlers.secondary = null;
      }
      this.dom.celebrationModal.classList.remove("hidden");
    },

    /* -------------------- 家长成长中心 -------------------- */
    openParentModal() {
      const rec = StorageManager.ensureTodayRecord(this.state);
      this.dom.pTotalSnow.textContent = `${this.state.snowCoins} / 共${this.state.totalSnowflakes}❄️`;
      this.dom.pTotalDays.textContent = `${this.state.checkInDates.length} 天`;
      this.dom.pMapDone.textContent = `${this.state.adventure.clearedDays.length} / 21`;
      const acc = rec.answered > 0 ? Math.round((rec.correct / rec.answered) * 100) : 100;
      this.dom.pAccuracy.textContent = `${acc}%`;
      this.dom.pWrongNum.textContent = String(this.state.wrongIds.length);

      const checkSet = new Set(this.state.checkInDates);
      const wk = ["日", "一", "二", "三", "四", "五", "六"];
      const items = [];
      for (let offset = -6; offset <= 0; offset++) {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        const checked = checkSet.has(StorageManager.getTodayKey(offset));
        items.push(`
          <div class="cal-day ${checked ? "checked" : ""} ${offset === 0 ? "today" : ""}">
            <span>周${wk[d.getDay()]}</span>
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
