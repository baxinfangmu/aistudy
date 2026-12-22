/**
 * 星灵大冒险 · 60fps Canvas 物理交互数学动画实验室 (visual-labs.js)
 * 借鉴 edu-ai-builders/math-viz-kit（V1动态跃迁、V3分步揭示、V5操作先于符号）与 QiMath：
 * 1. 凑十法 & 破十法实验室（十格框抛物线飞块 + 手指直接拖块入框 + 满十金光合体）
 * 2. 数轴青蛙跳一跳（荷塘水波 + 青蛙重力抛物线起跳 + 水花粒子 + 点荷叶自由探索）
 * 3. 平面图形魔法剪拼（180°丝滑旋转贴合动画 + 手指拖拽与旋转磁力吸附）
 * 4. 规律蒸汽小火车（冒烟滚轮蒸汽机车进站 + 手指拖货箱装车 + 鸣笛发车动画）
 */
window.VisualMathLabs = (function () {
  "use strict";

  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutBack(x) { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function spawnSparkles(arr, x, y, color, count = 14) {
    const palette = Array.isArray(color) ? color : [color, "#ffd43b", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.4 + Math.random() * 3.2;
      arr.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        r: 2.5 + Math.random() * 3.5,
        color: palette[i % palette.length],
        life: 1
      });
    }
  }

  function updateAndDrawParticles(ctx, arr, dt) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += 0.09 * dt * 60;
      p.life -= dt * 1.5;
      if (p.life <= 0) {
        arr.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function draw3DBlock(ctx, x, y, size, fill, topGlow, scale = 1, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + size / 2, y + size / 2);
    ctx.scale(scale, scale);
    const s = size;
    // Drop shadow
    ctx.fillStyle = "rgba(18, 42, 74, 0.14)";
    drawRoundedRect(ctx, -s / 2, -s / 2 + 3, s, s, 8);
    ctx.fill();
    // Main body
    ctx.fillStyle = fill;
    drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 8);
    ctx.fill();
    // Gloss highlight
    ctx.fillStyle = topGlow || "rgba(255,255,255,0.34)";
    drawRoundedRect(ctx, -s / 2 + 3, -s / 2 + 3, s - 6, s * 0.36, 5);
    ctx.fill();
    // Subtle border
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, -s / 2 + 0.5, -s / 2 + 0.5, s - 1, s - 1, 8);
    ctx.stroke();
    ctx.restore();
  }

  /* ==========================================================================
     总控制器
     ========================================================================== */
  const VisualMathLabs = {
    canvas: null,
    ctx: null,
    controlsHost: null,
    captionHost: null,
    formulaHost: null,
    btnDemo: null,
    btnReset: null,
    callbacks: {},
    activeLabId: "lab_make_ten",
    rafId: null,
    lastTime: 0,
    width: 340,
    height: 290,
    particles: [],
    drag: null,

    // 各实验室独立状态
    state: {
      make10: {
        mode: "make10", // make10 | break10
        a: 8,
        b: 5,
        moved: 0,        // 已移入十格框（或已从10格破出）的数量
        animating: false,
        flying: null,    // { sx, sy, tx, ty, t, color }
        frameGlow: 0,
        completed: false
      },
      numline: {
        mode: "add",     // add | sub
        start: 6,
        steps: 5,
        frogPos: 6,      // 连续浮点位置
        frogJumpT: 0,    // 0..1 当前一跳进度
        jumping: false,
        fromVal: 6,
        toVal: 6,
        remainingHops: 0,
        arcs: [],        // [{ from, to, dir }]
        ripples: [],     // [{ x, y, r, life }]
        completed: false,
        idlePhase: 0
      },
      shapes: {
        preset: 0,       // 0: 两三角拼正方形, 1: 两三角拼平行四边形, 2: 几何块拼小房子
        pieces: [],      // [{ id, kind, x, y, rot, targetX, targetY, targetRot, color, locked, size }]
        animating: false,
        animT: 0,
        completed: false,
        seamFlash: 0
      },
      pattern: {
        preset: 0,       // 0: AB红蓝, 1: AAB星月, 2: 数字1,3,5,7,?
        trainX: -260,
        targetTrainX: 28,
        phase: "entering", // entering | waiting | departing
        wheelAngle: 0,
        smoke: [],
        smokeTimer: 0,
        filledVal: null,
        crates: [],      // [{ val, label, bg, x, y, homeX, homeY, w, h }]
        animFlying: null,
        completed: false
      },
      place: {
        tens: 2,
        ones: 8,
        animType: null, // null | "carry" | "borrow"
        animT: 0,
        completed: false
      },
      clock: {
        totalMinutes: 8 * 60, // 0..1439 (default 08:00)
        animating: false,
        startMinutes: 8 * 60,
        targetMinutes: 8 * 60,
        animT: 0,
        completed: false
      }
    },

    init(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext("2d");
      this.controlsHost = opts.controlsHost;
      this.captionHost = opts.captionHost;
      this.formulaHost = opts.formulaHost;
      this.btnDemo = opts.btnDemo;
      this.btnReset = opts.btnReset;
      this.callbacks = opts.callbacks || {};

      this.bindPointerEvents();
      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.loadLab("lab_make_ten", false);
      this.startLoop();
    },

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(290, Math.round(rect.width || 336));
      const h = 290;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.activeLabId === "lab_shapes") this.initShapesPreset(this.state.shapes.preset, false);
      if (this.activeLabId === "lab_pattern") this.layoutPatternCrates();
    },

    speak(text) {
      if (this.callbacks.speak) this.callbacks.speak(text);
    },

    sfx(name) {
      if (this.callbacks.sfx) this.callbacks.sfx(name);
    },

    loadLab(labId, shouldSpeak = false) {
      this.activeLabId = labId;
      this.particles = [];
      this.drag = null;

      if (labId === "lab_make_ten") {
        this.resetMake10();
      } else if (labId === "lab_number_line") {
        this.resetNumberLine();
      } else if (labId === "lab_place_value") {
        this.resetPlaceValue();
      } else if (labId === "lab_clock") {
        this.resetClock();
      } else if (labId === "lab_shapes") {
        this.initShapesPreset(this.state.shapes.preset, true);
      } else if (labId === "lab_pattern") {
        this.initPatternPreset(this.state.pattern.preset);
      }

      this.renderControls();
      this.updateCaption();
      if (shouldSpeak) {
        const text = this.captionHost ? this.captionHost.textContent : "";
        if (text) this.speak(text);
      }
    },

    runDemo() {
      if (this.activeLabId === "lab_make_ten") this.startMake10Demo();
      else if (this.activeLabId === "lab_number_line") this.startFrogDemo();
      else if (this.activeLabId === "lab_place_value") this.startPlaceDemo();
      else if (this.activeLabId === "lab_clock") this.startClockDemo();
      else if (this.activeLabId === "lab_shapes") this.startShapesDemo();
      else if (this.activeLabId === "lab_pattern") this.startPatternDemo();
    },

    resetCurrent() {
      this.loadLab(this.activeLabId, false);
    },

    /* ========================================================================
       LAB 1: 凑十法 & 破十法（十格框抛物线飞块 + 手指拖块入框）
       ======================================================================== */
    resetMake10() {
      const s = this.state.make10;
      if (s.mode === "make10") {
        if (s.a < 6 || s.a > 9) s.a = 8;
        if (s.b < 10 - s.a + 1 || s.b > 9) s.b = Math.max(10 - s.a + 2, 5);
      } else {
        if (s.a < 11 || s.a > 18) s.a = 13;
        const ones = s.a % 10;
        if (s.b <= ones || s.b > 9) s.b = Math.min(9, ones + 3);
      }
      s.moved = 0;
      s.animating = false;
      s.flying = null;
      s.frameGlow = 0;
      s.completed = false;
      this.updateCaption();
    },

    getMake10Geometry() {
      const W = this.width;
      const bs = Math.min(36, Math.floor((W - 84) / 5.4));
      const gap = 6;
      const fw = 5 * bs + 4 * gap + 14;
      const fh = 2 * bs + gap + 14;
      const fx = Math.round((W - fw) / 2);
      const fy = 40;
      const slotPos = (idx) => ({
        x: fx + 7 + (idx % 5) * (bs + gap),
        y: fy + 7 + Math.floor(idx / 5) * (bs + gap)
      });
      const rowY = fy + fh + 42;
      return { bs, gap, fw, fh, fx, fy, slotPos, rowY };
    },

    startMake10Demo() {
      const s = this.state.make10;
      if (s.completed) this.resetMake10();
      s.animating = true;
      this.launchNextMake10Block();
    },

    launchNextMake10Block() {
      const s = this.state.make10;
      const g = this.getMake10Geometry();
      if (s.mode === "make10") {
        const need = 10 - s.a;
        if (s.moved >= need) {
          s.animating = false;
          s.completed = true;
          s.frameGlow = 1;
          spawnSparkles(this.particles, this.width / 2, g.fy + g.fh / 2, ["#ffd43b", "#38d9a9", "#4dabf7"], 26);
          this.sfx("lightUp");
          const rem = s.b - need;
          this.speak(`太棒了！${s.a}加${need}凑成10，10加${rem}等于${s.a + s.b}！`);
          this.updateCaption();
          return;
        }
        const remCount = s.b - s.moved;
        const startX = this.getBottomBlockX(remCount - 1, remCount, g.bs, g.gap);
        const target = g.slotPos(s.a + s.moved);
        s.flying = { sx: startX, sy: g.rowY, tx: target.x, ty: target.y, t: 0, color: "#ff922b" };
        this.sfx("tap");
      } else {
        // 破十法：从十格框里飞走 b 块！
        if (s.moved >= s.b) {
          s.animating = false;
          s.completed = true;
          s.frameGlow = 1;
          spawnSparkles(this.particles, this.width / 2, g.fy + g.fh / 2, ["#ff6b6b", "#ffd43b", "#38d9a9"], 24);
          this.sfx("lightUp");
          const leftIn10 = 10 - s.b;
          const ones = s.a % 10;
          this.speak(`破十成功！10减${s.b}等于${leftIn10}，加上个位的${ones}，一共等于${s.a - s.b}！`);
          this.updateCaption();
          return;
        }
        const slotIdx = 9 - s.moved;
        const src = g.slotPos(slotIdx);
        s.flying = {
          sx: src.x, sy: src.y,
          tx: this.width - 36, ty: 16,
          t: 0, color: "#ff6b6b", fadeOut: true
        };
        this.sfx("tap");
      }
    },

    getBottomBlockX(idx, total, bs, gap) {
      const rowW = total * bs + Math.max(0, total - 1) * gap;
      return Math.round((this.width - rowW) / 2) + idx * (bs + gap);
    },

    drawMake10(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const s = this.state.make10;
      const g = this.getMake10Geometry();

      // Clean warm cream lab canvas
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#f5faff");
      bgGrad.addColorStop(1, "#eef5ff");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Title banner inside canvas
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 14px "PingFang SC", "Noto Sans SC", sans-serif';
      ctx.textAlign = "center";
      if (s.mode === "make10") {
        const need = 10 - s.a;
        const leftNeed = Math.max(0, need - s.moved);
        ctx.fillText(
          s.completed
            ? `✨ 十格框满 10 啦！10 + ${s.b - need} = ${s.a + s.b}`
            : `把下方橙色积木拖进十格框，再放 ${leftNeed} 块凑满 10！`,
          W / 2, 22
        );
      } else {
        const leftTake = Math.max(0, s.b - s.moved);
        ctx.fillText(
          s.completed
            ? `✨ 破十完成！框里剩 ${10 - s.b} + 外面 ${s.a % 10} = ${s.a - s.b}`
            : `个位 ${s.a % 10} 不够减 ${s.b}！点或演示从十格框拿走 ${leftTake} 块`,
          W / 2, 22
        );
      }

      // Ten-Frame outer container
      if (s.frameGlow > 0) s.frameGlow = Math.max(0.35, s.frameGlow - dt * 0.6);
      ctx.save();
      if (s.completed) {
        ctx.shadowColor = "rgba(255, 190, 11, 0.55)";
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = s.completed ? "#f59f00" : "#bfd7f2";
      ctx.lineWidth = s.completed ? 3 : 2;
      drawRoundedRect(ctx, g.fx, g.fy, g.fw, g.fh, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 10 Slots
      const filledBlue = s.mode === "make10" ? s.a : Math.max(0, 10 - s.moved - (s.flying ? 1 : 0));
      const filledOrange = s.mode === "make10" ? s.moved : 0;

      for (let i = 0; i < 10; i++) {
        const pos = g.slotPos(i);
        ctx.fillStyle = "#eef4fb";
        ctx.strokeStyle = "#d5e4f5";
        ctx.lineWidth = 1.2;
        drawRoundedRect(ctx, pos.x, pos.y, g.bs, g.bs, 8);
        ctx.fill();
        ctx.stroke();

        if (i < filledBlue) {
          draw3DBlock(ctx, pos.x, pos.y, g.bs, "#339af0", "rgba(255,255,255,0.4)");
        } else if (i < filledBlue + filledOrange) {
          draw3DBlock(ctx, pos.x, pos.y, g.bs, "#20c997", "rgba(255,255,255,0.45)");
        } else if (s.mode === "make10" && i < 10) {
          // Subtle dashed invite in empty slot
          ctx.save();
          ctx.strokeStyle = "rgba(255, 146, 43, 0.45)";
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, pos.x + 3, pos.y + 3, g.bs - 6, g.bs - 6, 6);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Label under ten frame
      ctx.fillStyle = s.completed ? "#e67700" : "#5c7a99";
      ctx.font = 'bold 12px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      if (s.mode === "make10") {
        ctx.fillText(`十格框：${s.a + s.moved} / 10`, W / 2, g.fy + g.fh + 18);
      } else {
        ctx.fillText(`整十框里还剩：${10 - s.moved} 块（已拿走 ${s.moved} / ${s.b}）`, W / 2, g.fy + g.fh + 18);
      }

      // Bottom tray blocks
      if (s.mode === "make10") {
        const remCount = s.b - s.moved - (s.flying ? 1 : 0);
        const dragIdx = this.drag && this.drag.lab === "make10" ? this.drag.idx : -1;
        for (let i = 0; i < remCount; i++) {
          if (i === dragIdx) continue;
          const bx = this.getBottomBlockX(i, remCount, g.bs, g.gap);
          draw3DBlock(ctx, bx, g.rowY, g.bs, "#ff922b", "rgba(255,255,255,0.4)");
        }
        ctx.fillStyle = "#8a5a18";
        ctx.font = '700 12px "PingFang SC", sans-serif';
        ctx.fillText(remCount > 0 ? `下面还有 ${remCount} 块（手指可拖进框里）` : "全部移入完成！", W / 2, g.rowY + g.bs + 20);
      } else {
        const ones = s.a % 10;
        for (let i = 0; i < ones; i++) {
          const bx = this.getBottomBlockX(i, ones, g.bs, g.gap);
          draw3DBlock(ctx, bx, g.rowY, g.bs, "#ff922b", "rgba(255,255,255,0.4)");
        }
        ctx.fillStyle = "#8a5a18";
        ctx.font = '700 12px "PingFang SC", sans-serif';
        ctx.fillText(`个位保留的 ${ones} 块（点十格框蓝色块也可亲手拿走）`, W / 2, g.rowY + g.bs + 20);
      }

      // Flying animation block
      if (s.flying) {
        s.flying.t += dt * 2.4;
        const p = Math.min(1, s.flying.t);
        const ep = easeInOutCubic(p);
        const cx = s.flying.sx + (s.flying.tx - s.flying.sx) * ep;
        const cy = s.flying.sy + (s.flying.ty - s.flying.sy) * ep - Math.sin(p * Math.PI) * 48;
        const alpha = s.flying.fadeOut ? 1 - p * 0.85 : 1;
        draw3DBlock(ctx, cx, cy, g.bs, s.flying.color, "rgba(255,255,255,0.5)", 1 + Math.sin(p * Math.PI) * 0.14, alpha);
        if (p >= 1) {
          const fx = s.flying.tx + g.bs / 2;
          const fy = s.flying.ty + g.bs / 2;
          s.flying = null;
          s.moved += 1;
          spawnSparkles(this.particles, fx, fy, s.mode === "make10" ? "#20c997" : "#ff6b6b", 10);
          this.sfx("correct");
          if (s.animating) {
            this.launchNextMake10Block();
          } else {
            this.checkMake10Complete();
          }
        }
      }

      // Active dragged block
      if (this.drag && this.drag.lab === "make10") {
        draw3DBlock(ctx, this.drag.x - g.bs / 2, this.drag.y - g.bs / 2, g.bs, "#ff922b", "rgba(255,255,255,0.55)", 1.14);
      }

      updateAndDrawParticles(ctx, this.particles, dt);
    },

    checkMake10Complete() {
      const s = this.state.make10;
      const g = this.getMake10Geometry();
      const target = s.mode === "make10" ? 10 - s.a : s.b;
      if (s.moved >= target && !s.completed) {
        s.completed = true;
        s.frameGlow = 1;
        spawnSparkles(this.particles, this.width / 2, g.fy + g.fh / 2, ["#ffd43b", "#38d9a9", "#4dabf7"], 28);
        this.sfx("lightUp");
        if (s.mode === "make10") {
          this.speak(`太棒了！${s.a}加${target}凑成10，再加${s.b - target}等于${s.a + s.b}！`);
        } else {
          this.speak(`破十成功！10减${s.b}等于${10 - s.b}，加上${s.a % 10}等于${s.a - s.b}！`);
        }
        this.updateCaption();
      } else {
        this.updateCaption();
      }
    },

    /* ========================================================================
       LAB 2: 数轴青蛙跳一跳（荷塘水波 + 重力抛物线跳跃 + 点击任意荷叶探索）
       ======================================================================== */
    resetNumberLine() {
      const s = this.state.numline;
      if (s.mode === "add") {
        s.start = Math.min(10, Math.max(1, s.start));
        s.steps = Math.min(15 - s.start, Math.max(1, s.steps));
      } else {
        s.start = Math.min(15, Math.max(5, s.start));
        s.steps = Math.min(s.start, Math.max(1, s.steps));
      }
      s.frogPos = s.start;
      s.jumping = false;
      s.remainingHops = 0;
      s.arcs = [];
      s.ripples = [];
      s.completed = false;
      this.updateCaption();
    },

    startFrogDemo() {
      const s = this.state.numline;
      this.resetNumberLine();
      s.remainingHops = s.steps;
      this.beginNextFrogHop();
    },

    beginNextFrogHop() {
      const s = this.state.numline;
      if (s.remainingHops <= 0) {
        s.jumping = false;
        s.completed = true;
        const ans = s.mode === "add" ? s.start + s.steps : s.start - s.steps;
        const pos = this.getPadXY(ans);
        spawnSparkles(this.particles, pos.x, pos.y - 18, ["#ffd43b", "#69db7c", "#4dabf7"], 24);
        this.sfx("lightUp");
        this.speak(`跳到啦！${s.start}${s.mode === "add" ? "加" : "减"}${s.steps}等于${ans}！`);
        this.updateCaption();
        return;
      }
      const dir = s.mode === "add" ? 1 : -1;
      s.fromVal = Math.round(s.frogPos);
      s.toVal = s.fromVal + dir;
      s.frogJumpT = 0;
      s.jumping = true;
      s.remainingHops -= 1;
      this.sfx("tap");
    },

    getPadXY(n) {
      const maxN = 15;
      const padL = 22;
      const padR = this.width - 22;
      const stepW = (padR - padL) / maxN;
      return { x: padL + n * stepW, y: 192, stepW };
    },

    drawNumberLine(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const s = this.state.numline;
      s.idlePhase += dt * 3.5;

      // Sky + Pond water background
      const sky = ctx.createLinearGradient(0, 0, 0, 155);
      sky.addColorStop(0, "#d8f3ff");
      sky.addColorStop(1, "#f1fbff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 155);

      const pond = ctx.createLinearGradient(0, 155, 0, H);
      pond.addColorStop(0, "#74c0fc");
      pond.addColorStop(1, "#339af0");
      ctx.fillStyle = pond;
      ctx.fillRect(0, 155, W, H - 155);

      // Animated water shimmer lines
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const wy = 228 + i * 16;
        const shift = Math.sin(s.idlePhase * 0.6 + i * 1.4) * 14;
        ctx.beginPath();
        ctx.moveTo(30 + shift + i * 24, wy);
        ctx.lineTo(110 + shift + i * 24, wy);
        ctx.stroke();
      }

      // Header instruction
      ctx.fillStyle = "#16425b";
      ctx.font = 'bold 14px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      const opText = s.mode === "add" ? `+ ${s.steps}（向右跳 ${s.steps} 格）` : `- ${s.steps}（向左跳 ${s.steps} 格）`;
      ctx.fillText(`小青蛙从 ${s.start} 出发：${s.start} ${opText}`, W / 2, 24);

      // Update ripples
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += dt * 36;
        rp.life -= dt * 1.4;
        if (rp.life <= 0) { s.ripples.splice(i, 1); continue; }
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,255,${rp.life * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Number line axis bar
      const p0 = this.getPadXY(0);
      const p15 = this.getPadXY(15);
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p15.x, p15.y);
      ctx.stroke();

      // Completed jump arcs
      s.arcs.forEach((arc, idx) => {
        const a = this.getPadXY(arc.from);
        const b = this.getPadXY(arc.to);
        const mx = (a.x + b.x) / 2;
        const my = a.y - 54;
        ctx.save();
        ctx.strokeStyle = arc.dir > 0 ? "#ff922b" : "#f06595";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 12);
        ctx.quadraticCurveTo(mx, my, b.x, b.y - 12);
        ctx.stroke();
        ctx.fillStyle = arc.dir > 0 ? "#e8590c" : "#d6336c";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(arc.dir > 0 ? "+1" : "-1", mx, my + 12);
        ctx.restore();
      });

      // Lily pads (0..15)
      for (let n = 0; n <= 15; n++) {
        const p = this.getPadXY(n);
        const isCurrent = Math.round(s.frogPos) === n && !s.jumping;
        const isStart = n === s.start;
        const padR = isCurrent ? 11 : 9;
        ctx.save();
        ctx.fillStyle = isCurrent ? "#40c057" : isStart ? "#69db7c" : "#8ce99a";
        ctx.strokeStyle = "#2b8a3e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, padR, padR * 0.62, 0, 0.25, Math.PI * 2 - 0.15);
        ctx.lineTo(p.x, p.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Number label underneath
        ctx.fillStyle = isCurrent ? "#fff3bf" : "#ffffff";
        ctx.font = `${isCurrent ? "900 12px" : "700 10px"} sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(String(n), p.x, p.y + 22);
        ctx.restore();
      }

      // Frog physics animation
      let frogX = this.getPadXY(s.frogPos).x;
      let frogY = this.getPadXY(s.frogPos).y - 18;
      let scaleX = 1, scaleY = 1;

      if (s.jumping) {
        s.frogJumpT += dt * 2.3;
        const p = Math.min(1, s.frogJumpT);
        const a = this.getPadXY(s.fromVal);
        const b = this.getPadXY(s.toVal);
        frogX = a.x + (b.x - a.x) * p;
        const arcH = Math.sin(p * Math.PI) * 64;
        frogY = a.y - 18 - arcH;
        // Squash & stretch
        if (p < 0.2) { scaleX = 0.88; scaleY = 1.15; }
        else if (p > 0.85) { scaleX = 1.18; scaleY = 0.84; }

        if (p >= 1) {
          s.frogPos = s.toVal;
          s.arcs.push({ from: s.fromVal, to: s.toVal, dir: s.toVal > s.fromVal ? 1 : -1 });
          s.ripples.push({ x: b.x, y: b.y, r: 8, life: 1 });
          spawnSparkles(this.particles, b.x, b.y - 6, ["#ffffff", "#a5d8ff"], 7);
          this.sfx("correct");
          this.beginNextFrogHop();
        }
      } else {
        // Gentle idle breathing
        frogY += Math.sin(s.idlePhase) * 2.2;
      }

      this.drawCuteFrog(ctx, frogX, frogY, scaleX, scaleY);

      // Tip footer
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("💡 也可以直接用手指点任意一片荷叶，让小青蛙跳过去！", W / 2, H - 14);

      updateAndDrawParticles(ctx, this.particles, dt);
    },

    drawCuteFrog(ctx, x, y, sx = 1, sy = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      // Legs
      ctx.fillStyle = "#2f9e44";
      ctx.beginPath(); ctx.ellipse(-12, 10, 7, 5, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, 10, 7, 5, 0.3, 0, Math.PI * 2); ctx.fill();
      // Body
      ctx.fillStyle = "#51cf66";
      ctx.strokeStyle = "#2b8a3e";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 2, 16, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Belly
      ctx.fillStyle = "#d3f9d8";
      ctx.beginPath(); ctx.ellipse(0, 6, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
      // Eyes
      [-7, 7].forEach((ex) => {
        ctx.fillStyle = "#51cf66";
        ctx.beginPath(); ctx.arc(ex, -10, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex, -10, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1a2b42";
        ctx.beginPath(); ctx.arc(ex + 1, -10, 2.3, 0, Math.PI * 2); ctx.fill();
      });
      // Cheeks & smile
      ctx.fillStyle = "rgba(255, 135, 135, 0.55)";
      ctx.beginPath(); ctx.arc(-9, 1, 3, 0, Math.PI * 2); ctx.arc(9, 1, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1b4332";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.restore();
    },

    /* ========================================================================
       LAB 3: 平面图形魔法剪拼（180°丝滑旋转吸附 + 手指拖拽旋转拼合）
       ======================================================================== */
    initShapesPreset(presetIdx, resetToast = true) {
      const s = this.state.shapes;
      s.preset = presetIdx;
      s.animating = false;
      s.animT = 0;
      s.completed = false;
      s.seamFlash = 0;
      const cx = this.width / 2;
      const cy = 148;
      const sz = 84;

      if (presetIdx === 0) {
        // 两个直角三角形拼成一个正方形
        s.pieces = [
          { id: "t1", kind: "rtri", size: sz, color: "#4dabf7", x: cx - 72, y: cy, rot: 0, startX: cx - 72, startY: cy, startRot: 0, targetX: cx, targetY: cy, targetRot: 0, locked: false },
          { id: "t2", kind: "rtri", size: sz, color: "#ff922b", x: cx + 72, y: cy, rot: 0, startX: cx + 72, startY: cy, startRot: 0, targetX: cx, targetY: cy, targetRot: 180, locked: false }
        ];
      } else if (presetIdx === 1) {
        // 两个直角三角形拼成平行四边形
        s.pieces = [
          { id: "p1", kind: "rtri", size: sz, color: "#51cf66", x: cx - 76, y: cy + 10, rot: 0, startX: cx - 76, startY: cy + 10, startRot: 0, targetX: cx - sz / 2, targetY: cy, targetRot: 0, locked: false },
          { id: "p2", kind: "rtri", size: sz, color: "#cc5de8", x: cx + 76, y: cy + 10, rot: 0, startX: cx + 76, startY: cy + 10, startRot: 0, targetX: cx + sz / 2, targetY: cy, targetRot: 180, locked: false }
        ];
      } else {
        // 三角形屋顶 + 正方形墙壁 = 小房子
        s.pieces = [
          { id: "h1", kind: "square", size: 74, color: "#ffd43b", x: cx - 76, y: cy + 36, rot: 0, startX: cx - 76, startY: cy + 36, startRot: 0, targetX: cx, targetY: cy + 28, targetRot: 0, locked: false },
          { id: "h2", kind: "roof", size: 92, color: "#ff6b6b", x: cx + 76, y: cy + 20, rot: 0, startX: cx + 76, startY: cy + 20, startRot: 0, targetX: cx, targetY: cy - 34, targetRot: 0, locked: false }
        ];
      }
      if (resetToast) this.updateCaption();
    },

    startShapesDemo() {
      const s = this.state.shapes;
      if (s.completed) this.initShapesPreset(s.preset, false);
      s.pieces.forEach((p) => {
        p.startX = p.x; p.startY = p.y; p.startRot = p.rot;
      });
      s.animating = true;
      s.animT = 0;
      this.sfx("tap");
    },

    drawShapeGeometry(ctx, kind, size) {
      const h = size / 2;
      ctx.beginPath();
      if (kind === "rtri") {
        // Right triangle occupying bottom-left half of a square centered at (0,0)
        ctx.moveTo(-h, -h);
        ctx.lineTo(-h, h);
        ctx.lineTo(h, h);
        ctx.closePath();
      } else if (kind === "square") {
        ctx.rect(-h, -h, size, size);
      } else if (kind === "roof") {
        ctx.moveTo(0, -size * 0.34);
        ctx.lineTo(size * 0.56, size * 0.3);
        ctx.lineTo(-size * 0.56, size * 0.3);
        ctx.closePath();
      }
    },

    drawShapesLab(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const s = this.state.shapes;

      // Blueprint grid background
      ctx.fillStyle = "#f8fbff";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(74, 144, 226, 0.12)";
      ctx.lineWidth = 1;
      for (let x = 20; x < W; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 20; y < H; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      const titles = ["把两块直角三角形拼成【正方形】", "把两块直角三角形拼成【平行四边形】", "把屋顶和墙壁拼成【小房子】"];
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 14px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(s.completed ? "✨ 拼合成功！边缘严丝合缝！" : titles[s.preset], W / 2, 24);

      // Update animation
      if (s.animating) {
        s.animT += dt * 0.95;
        const ep = easeInOutCubic(Math.min(1, s.animT));
        s.pieces.forEach((p) => {
          p.x = p.startX + (p.targetX - p.startX) * ep;
          p.y = p.startY + (p.targetY - p.startY) * ep;
          p.rot = p.startRot + (p.targetRot - p.startRot) * ep;
        });
        if (s.animT >= 1) {
          s.animating = false;
          s.pieces.forEach((p) => { p.x = p.targetX; p.y = p.targetY; p.rot = p.targetRot; p.locked = true; });
          this.completeShapesLab();
        }
      }

      // Draw dashed target silhouette
      s.pieces.forEach((p) => {
        ctx.save();
        ctx.translate(p.targetX, p.targetY);
        ctx.rotate((p.targetRot * Math.PI) / 180);
        this.drawShapeGeometry(ctx, p.kind, p.size);
        ctx.fillStyle = "rgba(51, 154, 240, 0.08)";
        ctx.fill();
        ctx.strokeStyle = s.completed ? "#f59f00" : "rgba(51, 154, 240, 0.55)";
        ctx.lineWidth = s.completed ? 3 : 2;
        if (!s.completed) ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.restore();
      });

      // Draw pieces
      s.pieces.forEach((p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        this.drawShapeGeometry(ctx, p.kind, p.size);
        ctx.fillStyle = p.color;
        ctx.shadowColor = "rgba(18, 42, 74, 0.16)";
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      });

      // Seam flash celebration
      if (s.seamFlash > 0) {
        s.seamFlash = Math.max(0, s.seamFlash - dt * 1.4);
        ctx.save();
        ctx.globalAlpha = s.seamFlash;
        ctx.strokeStyle = "#ffd43b";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(W / 2, 148, 58 + (1 - s.seamFlash) * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#5b7390";
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("💡 手指拖动图形到虚线框内；轻点橙色/紫色块可旋转 180°！", W / 2, H - 14);

      updateAndDrawParticles(ctx, this.particles, dt);
    },

    completeShapesLab() {
      const s = this.state.shapes;
      if (s.completed) return;
      s.completed = true;
      s.seamFlash = 1;
      spawnSparkles(this.particles, this.width / 2, 148, ["#ffd43b", "#ff6b6b", "#4dabf7", "#51cf66"], 28);
      this.sfx("lightUp");
      const lines = [
        "太棒了！两个完全一样的直角三角形，旋转贴合就变成了正方形！",
        "厉害！旋转后并排对齐，拼出了一个帅气的平行四边形！",
        "哇！三角形屋顶加正方形墙壁，拼出了温暖的小房子！"
      ];
      this.speak(lines[s.preset]);
      this.updateCaption();
    },

    /* ========================================================================
       LAB 4: 规律蒸汽小火车（冒烟滚轮动画 + 拖拽装车 + 鸣笛发车）
       ======================================================================== */
    getPatternSpec(idx) {
      const specs = [
        { name: "AB 红蓝节奏", seq: ["🔴", "🔵", "🔴", "🔵", "🔴"], answer: "🔵", choices: ["🔵", "🔴", "🟡"], ruleText: "规律：🔴🔵 两个一循环，红后面一定是 🔵！", speakRule: "规律是红、蓝两个一循环，红色后面一定是蓝色！" },
        { name: "AAB 星月节奏", seq: ["⭐", "⭐", "🌙", "⭐", "⭐"], answer: "🌙", choices: ["🌙", "⭐", "☀️"], ruleText: "规律：⭐⭐🌙 三个一循环，两颗星后面是 🌙！", speakRule: "规律是星星、星星、月亮三个一循环，两颗星后面是月亮！" },
        { name: "数字 +2 火车", seq: ["1", "3", "5", "7"], answer: "9", choices: ["8", "9", "10"], ruleText: "规律：每次多 2（1、3、5、7），7 + 2 = 9！", speakRule: "规律是每次多二，一、三、五、七，七加二等于九！" }
      ];
      return specs[idx] || specs[0];
    },

    initPatternPreset(idx) {
      const s = this.state.pattern;
      s.preset = idx;
      s.trainX = -220;
      s.targetTrainX = 16;
      s.phase = "entering";
      s.filledVal = null;
      s.animFlying = null;
      s.completed = false;
      s.smoke = [];
      this.layoutPatternCrates();
      this.updateCaption();
    },

    layoutPatternCrates() {
      const s = this.state.pattern;
      const spec = this.getPatternSpec(s.preset);
      const cw = 68, ch = 48, gap = 16;
      const totalW = spec.choices.length * cw + (spec.choices.length - 1) * gap;
      const startX = Math.round((this.width - totalW) / 2);
      const y = 216;
      s.crates = spec.choices.map((val, i) => ({
        val,
        x: startX + i * (cw + gap),
        y,
        homeX: startX + i * (cw + gap),
        homeY: y,
        w: cw,
        h: ch
      }));
    },

    startPatternDemo() {
      const s = this.state.pattern;
      if (s.completed) this.initPatternPreset(s.preset);
      s.trainX = s.targetTrainX;
      s.phase = "waiting";
      const spec = this.getPatternSpec(s.preset);
      const targetCrate = s.crates.find((c) => c.val === spec.answer);
      const slot = this.getMissingCarRect();
      if (targetCrate) {
        s.animFlying = {
          val: targetCrate.val,
          sx: targetCrate.homeX, sy: targetCrate.homeY,
          tx: slot.x, ty: slot.y,
          t: 0
        };
        this.sfx("tap");
      }
    },

    getMissingCarRect() {
      const s = this.state.pattern;
      const spec = this.getPatternSpec(s.preset);
      const carW = 40;
      const gap = 6;
      const firstCarX = s.trainX + 62;
      const idx = spec.seq.length;
      return { x: firstCarX + idx * (carW + gap), y: 112, w: carW, h: 42 };
    },

    drawPatternLab(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const s = this.state.pattern;
      const spec = this.getPatternSpec(s.preset);

      // Sky + Hills + Railway
      const sky = ctx.createLinearGradient(0, 0, 0, 175);
      sky.addColorStop(0, "#d4f1ff");
      sky.addColorStop(1, "#f2fbff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 175);

      ctx.fillStyle = "#b2f2bb";
      ctx.fillRect(0, 162, W, H - 162);

      // Rails & wooden sleepers
      ctx.fillStyle = "#8d6e63";
      for (let x = 6; x < W; x += 18) ctx.fillRect(x, 162, 10, 6);
      ctx.fillStyle = "#495057";
      ctx.fillRect(0, 160, W, 4);

      // Header text
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 14px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        s.completed ? "🚂 嘟嘟——规律补全，小火车出发啦！" : `观察车厢规律，把正确的货箱拖进「?」车厢！`,
        W / 2, 24
      );

      // Train motion
      if (s.phase === "entering") {
        s.trainX += (s.targetTrainX - s.trainX) * Math.min(1, dt * 6);
        s.wheelAngle += dt * 9;
        if (Math.abs(s.trainX - s.targetTrainX) < 1) {
          s.trainX = s.targetTrainX;
          s.phase = "waiting";
        }
      } else if (s.phase === "departing") {
        s.trainX += dt * 150;
        s.wheelAngle += dt * 15;
        if (s.trainX > W + 40) s.trainX = -260;
      }

      // Smoke particles from locomotive chimney
      s.smokeTimer += dt;
      if (s.smokeTimer > (s.phase === "departing" ? 0.08 : 0.24)) {
        s.smokeTimer = 0;
        s.smoke.push({ x: s.trainX + 16, y: 84, r: 5, life: 1 });
      }
      for (let i = s.smoke.length - 1; i >= 0; i--) {
        const sm = s.smoke[i];
        sm.y -= dt * 32;
        sm.x -= dt * 14;
        sm.r += dt * 12;
        sm.life -= dt * 0.85;
        if (sm.life <= 0) { s.smoke.splice(i, 1); continue; }
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${sm.life * 0.85})`;
        ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Draw Locomotive
      const lx = s.trainX;
      ctx.save();
      // Chimney
      ctx.fillStyle = "#343a40";
      drawRoundedRect(ctx, lx + 10, 88, 12, 24, 3); ctx.fill();
      // Boiler + Cab
      ctx.fillStyle = "#ff6b6b";
      drawRoundedRect(ctx, lx + 4, 108, 52, 46, 10); ctx.fill();
      ctx.fillStyle = "#ffd43b";
      drawRoundedRect(ctx, lx + 28, 96, 26, 22, 6); ctx.fill();
      ctx.fillStyle = "#a5d8ff";
      drawRoundedRect(ctx, lx + 33, 100, 16, 12, 3); ctx.fill();
      // Wheels
      [lx + 16, lx + 44].forEach((wx) => this.drawWheel(ctx, wx, 156, 9, s.wheelAngle));
      ctx.restore();

      // Draw Sequence Cars + Missing Car
      const carW = 40;
      const gap = 6;
      const firstCarX = lx + 62;
      const allCars = [...spec.seq, s.filledVal || "?"];
      allCars.forEach((val, i) => {
        const cx = firstCarX + i * (carW + gap);
        const isMissing = i === spec.seq.length && !s.filledVal;
        // Coupler
        ctx.fillStyle = "#495057";
        ctx.fillRect(cx - gap, 142, gap, 4);

        ctx.save();
        ctx.fillStyle = isMissing ? "#fff9db" : "#ffffff";
        ctx.strokeStyle = isMissing ? "#f59f00" : "#74c0fc";
        ctx.lineWidth = isMissing ? 2.5 : 2;
        if (isMissing) ctx.setLineDash([5, 3]);
        drawRoundedRect(ctx, cx, 112, carW, 42, 9);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = isMissing ? "#e67700" : "#1d3557";
        ctx.font = 'bold 20px "PingFang SC", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(val, cx + carW / 2, 133);
        ctx.restore();

        this.drawWheel(ctx, cx + 11, 157, 7, s.wheelAngle);
        this.drawWheel(ctx, cx + carW - 11, 157, 7, s.wheelAngle);
      });

      // Platform Crates (draggable)
      if (!s.completed) {
        ctx.fillStyle = "#2b5836";
        ctx.font = 'bold 12px "PingFang SC", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("👇 拖动（或轻点）正确货箱装上火车：", W / 2, 202);

        s.crates.forEach((c, idx) => {
          const isDragging = this.drag && this.drag.lab === "pattern" && this.drag.idx === idx;
          if (isDragging) return;
          this.drawCrate(ctx, c.x, c.y, c.w, c.h, c.val, 1);
        });
      }

      // Demo flying crate
      if (s.animFlying) {
        s.animFlying.t += dt * 1.8;
        const p = Math.min(1, s.animFlying.t);
        const ep = easeInOutCubic(p);
        const fx = s.animFlying.sx + (s.animFlying.tx - s.animFlying.sx) * ep;
        const fy = s.animFlying.sy + (s.animFlying.ty - s.animFlying.sy) * ep - Math.sin(p * Math.PI) * 35;
        this.drawCrate(ctx, fx, fy, 48, 42, s.animFlying.val, 1.08);
        if (p >= 1) {
          const val = s.animFlying.val;
          s.animFlying = null;
          this.acceptPatternCrate(val);
        }
      }

      // Active dragged crate
      if (this.drag && this.drag.lab === "pattern") {
        const c = s.crates[this.drag.idx];
        this.drawCrate(ctx, this.drag.x - c.w / 2, this.drag.y - c.h / 2, c.w, c.h, c.val, 1.12);
      }

      updateAndDrawParticles(ctx, this.particles, dt);
    },

    drawWheel(ctx, x, y, r, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = "#343a40";
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#dee2e6";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-r + 2, 0); ctx.lineTo(r - 2, 0); ctx.moveTo(0, -r + 2); ctx.lineTo(0, r - 2); ctx.stroke();
      ctx.restore();
    },

    drawCrate(ctx, x, y, w, h, val, scale = 1) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(scale, scale);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#339af0";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "rgba(25, 65, 120, 0.16)";
      ctx.shadowBlur = 8;
      drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 22px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(val, 0, 1);
      ctx.restore();
    },

    acceptPatternCrate(val) {
      const s = this.state.pattern;
      const spec = this.getPatternSpec(s.preset);
      const slot = this.getMissingCarRect();
      if (val === spec.answer) {
        s.filledVal = val;
        s.completed = true;
        s.phase = "departing";
        spawnSparkles(this.particles, slot.x + slot.w / 2, slot.y + slot.h / 2, ["#ffd43b", "#51cf66", "#339af0", "#ff6b6b"], 28);
        this.sfx("lightUp");
        this.speak(`嘟嘟！答对啦！${spec.speakRule || spec.ruleText}`);
        this.updateCaption();
      } else {
        this.sfx("wrong");
        this.speak("再仔细看看前面车厢是怎么排队的哦！");
      }
    },

    /* ========================================================================
       LAB 5: 十位个位积木实验室（满十进一 / 退一当十 60fps 物理合体与拆散）
       ======================================================================== */
    numToZh(n) {
      const d = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
      if (n < 10) return d[n];
      const t = Math.floor(n / 10), o = n % 10;
      return `${t === 1 ? "" : d[t]}十${o === 0 ? "" : d[o]}`;
    },

    resetPlaceValue() {
      const s = this.state.place;
      s.tens = 2;
      s.ones = 9;
      s.animType = null;
      s.animT = 0;
      s.completed = false;
      this.updateCaption();
    },

    startPlaceDemo() {
      const s = this.state.place;
      if (s.animType) return;
      // 如果个位不是 9，先设为 29 演示最经典的“29 + 1 满十进一变 30”！
      if (s.ones < 9) {
        s.tens = Math.min(8, Math.max(1, s.tens));
        s.ones = 9;
      }
      this.changePlaceValue(1);
    },

    changePlaceValue(delta) {
      const s = this.state.place;
      if (s.animType) return;
      const cur = s.tens * 10 + s.ones;
      const next = cur + delta;
      if (next < 0 || next > 99) {
        this.sfx("wrong");
        return;
      }
      if (delta === 1 && s.ones === 9) {
        // 触发满十进一动画！
        s.ones = 10;
        s.animType = "carry";
        s.animT = 0;
        this.sfx("tap");
        return;
      }
      if (delta === -1 && s.ones === 0 && s.tens > 0) {
        // 触发退一当十动画！
        s.animType = "borrow";
        s.animT = 0;
        this.sfx("tap");
        return;
      }
      s.tens = Math.floor(next / 10);
      s.ones = next % 10;
      this.sfx("tap");
      this.renderControls();
      this.updateCaption();
    },

    drawTenRod(ctx, x, y, w, h) {
      ctx.save();
      ctx.fillStyle = "#40c057";
      ctx.strokeStyle = "#2b8a3e";
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();
      // 10 小格刻度线
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1;
      const seg = h / 10;
      for (let i = 1; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 1, y + i * seg);
        ctx.lineTo(x + w - 1, y + i * seg);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawPlaceValue(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const s = this.state.place;

      // Clean warm background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#f5fbff");
      bg.addColorStop(1, "#eef9f1");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const val = s.animType === "carry" ? s.tens * 10 + 9 : s.tens * 10 + s.ones;
      // Top big number readout
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 14px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        s.animType === "carry"
          ? "✨ 满十进一！10 个黄色方块合体成 1 根十位绿条！"
          : s.animType === "borrow"
            ? "✨ 退一当十！1 根十位绿条拆成 10 个黄色方块！"
            : `当前数字：${val}（读作：${this.numToZh(val)}）`,
        W / 2, 23
      );

      // Two columns: Tens (left) | Ones (right)
      const colGap = 10;
      const colW = Math.floor((W - 32 - colGap) / 2);
      const colY = 38;
      const colH = 210;
      const leftX = 16;
      const rightX = 16 + colW + colGap;

      // Tens Card
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#8ce99a";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, leftX, colY, colW, colH, 14);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#2b8a3e";
      ctx.font = '900 13px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(`十位：${s.tens} 个十`, leftX + colW / 2, colY + 20);

      // Draw Ten-Rods (up to 9)
      const rodW = Math.min(13, Math.floor((colW - 24) / 9) - 2);
      const rodH = 128;
      const rodGap = 3;
      const drawTensCount = s.animType === "borrow" ? s.tens - 1 : s.tens;
      const rodsRowW = drawTensCount * rodW + Math.max(0, drawTensCount - 1) * rodGap;
      const rodStartX = leftX + (colW - rodsRowW) / 2;
      for (let i = 0; i < drawTensCount; i++) {
        this.drawTenRod(ctx, rodStartX + i * (rodW + rodGap), colY + 34, rodW, rodH);
      }

      // Tens digit footer
      ctx.fillStyle = "#ebfbee";
      drawRoundedRect(ctx, leftX + 18, colY + colH - 36, colW - 36, 28, 9);
      ctx.fill();
      ctx.fillStyle = "#2b8a3e";
      ctx.font = '900 18px "PingFang SC", sans-serif';
      ctx.fillText(String(s.tens), leftX + colW / 2, colY + colH - 16);

      // Ones Card
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#ffd8a8";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, rightX, colY, colW, colH, 14);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#d9480f";
      ctx.font = '900 13px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(`个位：${s.animType === "carry" ? 10 : s.ones} 个一`, rightX + colW / 2, colY + 20);

      // Draw Ones blocks (2 cols × 5 rows)
      const obSize = 21;
      const obGap = 5;
      const gridW = 2 * obSize + obGap;
      const gridStartX = rightX + (colW - gridW) / 2;
      const gridStartY = colY + 36;
      const oneSlot = (i) => ({
        x: gridStartX + (i % 2) * (obSize + obGap),
        y: gridStartY + Math.floor(i / 2) * (obSize + obGap)
      });

      if (!s.animType) {
        for (let i = 0; i < s.ones; i++) {
          const p = oneSlot(i);
          draw3DBlock(ctx, p.x, p.y, obSize, "#ffa94d", "rgba(255,255,255,0.45)");
        }
      } else if (s.animType === "carry") {
        s.animT += dt * 1.15;
        const p = Math.min(1, s.animT);
        if (p < 0.48) {
          // 10 yellow blocks squeeze into a tall stack in the Ones column
          const ep = easeInOutCubic(p / 0.48);
          for (let i = 0; i < 10; i++) {
            const src = oneSlot(i);
            const tx = rightX + colW / 2 - rodW / 2;
            const ty = colY + 34 + i * (rodH / 10);
            const bx = src.x + (tx - src.x) * ep;
            const by = src.y + (ty - src.y) * ep;
            draw3DBlock(ctx, bx, by, obSize * (1 - ep * 0.38), "#ffa94d", "rgba(255,255,255,0.5)");
          }
        } else {
          // Fused green Ten-Rod glides into Tens column!
          const ep = easeInOutCubic((p - 0.48) / 0.52);
          const sx = rightX + colW / 2 - rodW / 2;
          const tx = leftX + colW / 2 + (s.tens * (rodW + rodGap)) / 2;
          const gx = sx + (tx - sx) * ep;
          const gy = colY + 34 - Math.sin(ep * Math.PI) * 26;
          this.drawTenRod(ctx, gx, gy, rodW, rodH);
        }
        if (p >= 1) {
          s.animType = null;
          s.tens += 1;
          s.ones = 0;
          s.completed = true;
          spawnSparkles(this.particles, leftX + colW / 2, colY + 95, ["#40c057", "#ffd43b", "#ffffff"], 26);
          this.sfx("lightUp");
          const nv = s.tens * 10;
          this.speak(`满十进一！10个一合体变成1个十，现在是${nv}！`);
          this.renderControls();
          this.updateCaption();
        }
      } else if (s.animType === "borrow") {
        s.animT += dt * 1.2;
        const p = Math.min(1, s.animT);
        if (p < 0.45) {
          const ep = easeInOutCubic(p / 0.45);
          const sx = leftX + colW / 2;
          const tx = rightX + colW / 2 - rodW / 2;
          this.drawTenRod(ctx, sx + (tx - sx) * ep, colY + 34 - Math.sin(ep * Math.PI) * 24, rodW, rodH);
        } else {
          const ep = easeOutCubic((p - 0.45) / 0.55);
          for (let i = 0; i < 9; i++) {
            const dst = oneSlot(i);
            const sx = rightX + colW / 2 - obSize / 2;
            const sy = colY + 34 + i * (rodH / 10);
            draw3DBlock(ctx, sx + (dst.x - sx) * ep, sy + (dst.y - sy) * ep, obSize, "#ffa94d", "rgba(255,255,255,0.45)");
          }
        }
        if (p >= 1) {
          s.animType = null;
          s.tens -= 1;
          s.ones = 9;
          s.completed = true;
          spawnSparkles(this.particles, rightX + colW / 2, colY + 100, ["#ffa94d", "#ffd43b"], 20);
          this.sfx("lightUp");
          const nv = s.tens * 10 + 9;
          this.speak(`退一当十！1个十拆成10个一，拿走1个还剩${nv}！`);
          this.renderControls();
          this.updateCaption();
        }
      }

      // Ones digit footer
      ctx.fillStyle = "#fff4e6";
      drawRoundedRect(ctx, rightX + 18, colY + colH - 36, colW - 36, 28, 9);
      ctx.fill();
      ctx.fillStyle = "#d9480f";
      ctx.font = '900 18px "PingFang SC", sans-serif';
      ctx.fillText(String(s.animType === "carry" ? 0 : s.ones), rightX + colW / 2, colY + colH - 16);

      ctx.fillStyle = "#5b7390";
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("💡 点击左边绿框 +10，点击右边橙框 +1，试试满十进一！", W / 2, H - 14);

      updateAndDrawParticles(ctx, this.particles, dt);
    },

    /* ========================================================================
       LAB 6: 魔法时钟拨针实验室（手指拖动分针旋转 · 时针平滑联动 · 整/半时强吸附）
       ======================================================================== */
    getClockGeometry() {
      const W = this.width;
      const cx = Math.round(W * 0.36);
      const cy = 152;
      const R = Math.min(82, Math.floor(W * 0.245));
      const cardX = cx + R + 14;
      const cardW = Math.max(96, W - cardX - 10);
      return { cx, cy, R, cardX, cardW };
    },

    normClockMin(m) {
      return ((Math.round(m) % 1440) + 1440) % 1440;
    },

    formatClockInfo(totalMinutes) {
      const norm = this.normClockMin(totalMinutes);
      const h24 = Math.floor(norm / 60);
      const min = norm % 60;
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      const digital = `${String(h24).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
      const zh = min === 0 ? `${h12}时整` : min === 30 ? `${h12}时半` : `${h12}时${min}分`;
      let sceneIcon = "☀️";
      let sceneText = "白天学习玩耍";
      let accent = "#339af0";
      if (h24 === 7 && min < 30) { sceneIcon = "🌅"; sceneText = "起床刷牙"; accent = "#ff922b"; }
      else if (h24 === 8 && min < 30) { sceneIcon = "🎒"; sceneText = "上学读书"; accent = "#339af0"; }
      else if (h24 === 12 && min < 30) { sceneIcon = "🍱"; sceneText = "吃午饭啦"; accent = "#40c057"; }
      else if (h24 === 15 && min >= 15 && min <= 45) { sceneIcon = "⚽"; sceneText = "课间玩耍"; accent = "#20c997"; }
      else if (h24 === 18 && min < 30) { sceneIcon = "🍽️"; sceneText = "吃晚饭"; accent = "#f76707"; }
      else if (h24 === 21 && min < 30) { sceneIcon = "🌙"; sceneText = "盖被睡觉"; accent = "#7950f2"; }
      else if (h24 >= 21 || h24 < 6) { sceneIcon = "🌙"; sceneText = "甜美梦乡"; accent = "#7950f2"; }
      else if (h24 < 9) { sceneIcon = "🌅"; sceneText = "元气早晨"; accent = "#ff922b"; }
      else if (h24 >= 18) { sceneIcon = "🌆"; sceneText = "温暖傍晚"; accent = "#f76707"; }
      return { norm, h24, h12, min, digital, zh, sceneIcon, sceneText, accent };
    },

    resetClock() {
      const s = this.state.clock;
      s.totalMinutes = 8 * 60;
      s.animating = false;
      s.startMinutes = 8 * 60;
      s.targetMinutes = 8 * 60;
      s.animT = 0;
      s.completed = false;
      this.updateCaption();
    },

    setClockPreset(totalMinutes, speakIt = true) {
      const s = this.state.clock;
      s.animating = false;
      s.totalMinutes = this.normClockMin(totalMinutes);
      s.completed = true;
      const g = this.getClockGeometry();
      spawnSparkles(this.particles, g.cx, g.cy, ["#ffd43b", "#4dabf7", "#51cf66"], 16);
      this.sfx("correct");
      this.updateCaption();
      if (speakIt) {
        const info = this.formatClockInfo(s.totalMinutes);
        this.speak(`${info.zh}，${info.sceneText}！`);
      }
    },

    stepClock(deltaMin) {
      const s = this.state.clock;
      if (s.animating) return;
      s.startMinutes = s.totalMinutes;
      s.targetMinutes = s.totalMinutes + deltaMin;
      s.animating = true;
      s.animT = 0;
      this.sfx("tap");
    },

    startClockDemo() {
      const s = this.state.clock;
      if (s.animating) return;
      s.startMinutes = s.totalMinutes;
      s.targetMinutes = s.totalMinutes + 30;
      s.animating = true;
      s.animT = 0;
      this.sfx("tap");
    },

    drawClockLab(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const s = this.state.clock;

      // Smooth step / demo animation
      if (s.animating) {
        s.animT += dt * 1.45;
        const p = Math.min(1, s.animT);
        const ep = easeInOutCubic(p);
        s.totalMinutes = s.startMinutes + (s.targetMinutes - s.startMinutes) * ep;
        if (p >= 1) {
          s.animating = false;
          s.totalMinutes = this.normClockMin(s.targetMinutes);
          s.completed = true;
          const gDone = this.getClockGeometry();
          spawnSparkles(this.particles, gDone.cx, gDone.cy, ["#ffd43b", "#339af0", "#ff6b6b"], 20);
          this.sfx("lightUp");
          const infoDone = this.formatClockInfo(s.totalMinutes);
          this.speak(`滴答！现在是${infoDone.zh}，${infoDone.sceneText}！`);
          this.updateCaption();
        }
      }

      const info = this.formatClockInfo(s.totalMinutes);
      const isEvening = info.h24 >= 19 || info.h24 < 6;

      // Sky-tinted background matching day/night
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      if (isEvening) {
        bg.addColorStop(0, "#e5ecff");
        bg.addColorStop(1, "#f4f1ff");
      } else {
        bg.addColorStop(0, "#f2faff");
        bg.addColorStop(1, "#fff8eb");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Title banner
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 14px "PingFang SC", "Noto Sans SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        info.min === 0
          ? `✨ 分针指 12，时针指 ${info.h12} → ${info.h12}时整！`
          : info.min === 30
            ? `✨ 分针指 6，时针过 ${info.h12} → ${info.h12}时半！`
            : `拖动蓝色分针，看看红色时针怎么跟着走！`,
        W / 2, 24
      );

      const g = this.getClockGeometry();
      const { cx, cy, R } = g;

      // Clock drop shadow & rim
      ctx.save();
      ctx.fillStyle = "rgba(25, 65, 120, 0.14)";
      ctx.beginPath(); ctx.arc(cx, cy + 5, R + 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#4dabf7";
      ctx.strokeStyle = "#1971c2";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R + 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Clock face
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

      // Highlight 12 & 6 subtle arcs for 整时/半时
      ctx.fillStyle = info.min === 0 ? "rgba(255, 212, 59, 0.25)" : "rgba(255,255,255,0)";
      ctx.beginPath(); ctx.arc(cx, cy - R + 17, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = info.min === 30 ? "rgba(64, 192, 87, 0.25)" : "rgba(255,255,255,0)";
      ctx.beginPath(); ctx.arc(cx, cy + R - 17, 13, 0, Math.PI * 2); ctx.fill();

      // 60 tick marks
      for (let i = 0; i < 60; i++) {
        const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isHour = i % 5 === 0;
        const rIn = isHour ? R - 10 : R - 5;
        ctx.strokeStyle = isHour ? "#334e68" : "#bcccdc";
        ctx.lineWidth = isHour ? 2.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
        ctx.lineTo(cx + Math.cos(ang) * (R - 1), cy + Math.sin(ang) * (R - 1));
        ctx.stroke();
      }

      // 12 numerals
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let n = 1; n <= 12; n++) {
        const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
        const nr = R - 20;
        const isKey = n === 12 || n === 6 || n === 3 || n === 9;
        ctx.fillStyle = n === 12 || n === 6 ? "#1971c2" : "#1d3557";
        ctx.font = `${isKey ? "900 14px" : "700 12px"} "PingFang SC", sans-serif`;
        ctx.fillText(String(n), cx + Math.cos(ang) * nr, cy + Math.sin(ang) * nr);
      }

      // Exact coupled angles (smooth continuous float)
      const normF = ((s.totalMinutes % 1440) + 1440) % 1440;
      const minAngle = ((normF % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      const hourAngle = (((normF / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2;

      // Red hour hand (short, thick)
      const hLen = R * 0.48;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#fa5252";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(hourAngle) * hLen, cy + Math.sin(hourAngle) * hLen);
      ctx.stroke();

      // Blue minute hand (long, draggable handle)
      const mLen = R * 0.74;
      const mx = cx + Math.cos(minAngle) * mLen;
      const my = cy + Math.sin(minAngle) * mLen;
      ctx.strokeStyle = "#228be6";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(mx, my);
      ctx.stroke();

      // Handle circle with subtle glow pulse
      const isDragging = this.drag && this.drag.lab === "clock";
      ctx.save();
      ctx.shadowColor = "rgba(34, 139, 230, 0.55)";
      ctx.shadowBlur = isDragging ? 14 : 9;
      ctx.fillStyle = isDragging ? "#1971c2" : "#339af0";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(mx, my, isDragging ? 12 : 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Center pin
      ctx.fillStyle = "#1d3557";
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd43b";
      ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Right-side info card
      const cardY = 66;
      const cardH = 172;
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = info.accent;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "rgba(25, 65, 120, 0.1)";
      ctx.shadowBlur = 10;
      drawRoundedRect(ctx, g.cardX, cardY, g.cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      const midX = g.cardX + g.cardW / 2;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Digital HH:MM
      ctx.fillStyle = info.accent;
      ctx.font = '900 24px "PingFang SC", ui-monospace, monospace';
      ctx.fillText(info.digital, midX, cardY + 34);

      // Chinese reading
      ctx.fillStyle = "#1d3557";
      ctx.font = '900 16px "PingFang SC", sans-serif';
      ctx.fillText(info.zh, midX, cardY + 66);

      // Divider
      ctx.strokeStyle = "#e7f1fa";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(g.cardX + 12, cardY + 86);
      ctx.lineTo(g.cardX + g.cardW - 12, cardY + 86);
      ctx.stroke();

      // Routine icon & label
      ctx.font = '32px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.fillText(info.sceneIcon, midX, cardY + 118);
      ctx.fillStyle = "#486581";
      ctx.font = '800 13px "PingFang SC", sans-serif';
      ctx.fillText(info.sceneText, midX, cardY + 150);
      ctx.restore();

      // Legend pills bottom
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#5b7390";
      ctx.fillText("🔴 短针是时针（慢） · 🔵 长针是分针（可拖动旋转）", W / 2, H - 14);

      updateAndDrawParticles(ctx, this.particles, dt);
    },

    /* ========================================================================
       统一触摸拖拽交互（Pointer Events — iPhone Safari 原生流畅支持）
       ======================================================================== */
    getCanvasPt(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * this.width,
        y: ((e.clientY - rect.top) / rect.height) * this.height
      };
    },

    bindPointerEvents() {
      const cvs = this.canvas;
      cvs.addEventListener("pointerdown", (e) => {
        const pt = this.getCanvasPt(e);

        if (this.activeLabId === "lab_place_value") {
          if (pt.y >= 36 && pt.y <= 255) {
            if (pt.x < this.width / 2) this.changePlaceValue(10);
            else this.changePlaceValue(1);
          }
          return;
        }

        if (this.activeLabId === "lab_clock") {
          const s = this.state.clock;
          if (s.animating) return;
          const g = this.getClockGeometry();
          if (Math.hypot(pt.x - g.cx, pt.y - g.cy) <= g.R + 22) {
            e.preventDefault();
            cvs.setPointerCapture(e.pointerId);
            const ang = Math.atan2(pt.y - g.cy, pt.x - g.cx);
            this.drag = { lab: "clock", lastAngle: ang };
            this.sfx("tap");
          }
          return;
        }

        if (this.activeLabId === "lab_make_ten") {
          const s = this.state.make10;
          if (s.animating || s.flying || s.completed) return;
          const g = this.getMake10Geometry();
          if (s.mode === "make10") {
            const remCount = s.b - s.moved;
            for (let i = 0; i < remCount; i++) {
              const bx = this.getBottomBlockX(i, remCount, g.bs, g.gap);
              if (pt.x >= bx - 6 && pt.x <= bx + g.bs + 6 && pt.y >= g.rowY - 6 && pt.y <= g.rowY + g.bs + 6) {
                e.preventDefault();
                cvs.setPointerCapture(e.pointerId);
                this.drag = { lab: "make10", idx: i, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y };
                this.sfx("tap");
                return;
              }
            }
          } else {
            // 破十法：点击十格框中任意蓝色块即可拿走 1 块！
            if (pt.x >= g.fx && pt.x <= g.fx + g.fw && pt.y >= g.fy && pt.y <= g.fy + g.fh) {
              const slotIdx = 9 - s.moved;
              const src = g.slotPos(slotIdx);
              s.flying = { sx: src.x, sy: src.y, tx: this.width - 36, ty: 16, t: 0, color: "#ff6b6b", fadeOut: true };
              this.sfx("tap");
            }
          }
          return;
        }

        if (this.activeLabId === "lab_number_line") {
          const s = this.state.numline;
          if (s.jumping) return;
          // 查找被点击的荷叶
          for (let n = 0; n <= 15; n++) {
            const p = this.getPadXY(n);
            if (Math.hypot(pt.x - p.x, pt.y - p.y) < 18) {
              const cur = Math.round(s.frogPos);
              if (n === cur) return;
              s.mode = n > cur ? "add" : "sub";
              s.start = cur;
              s.steps = Math.abs(n - cur);
              s.arcs = [];
              s.completed = false;
              s.remainingHops = s.steps;
              this.renderControls();
              this.beginNextFrogHop();
              return;
            }
          }
          return;
        }

        if (this.activeLabId === "lab_shapes") {
          const s = this.state.shapes;
          if (s.animating || s.completed) return;
          for (let i = s.pieces.length - 1; i >= 0; i--) {
            const p = s.pieces[i];
            if (p.locked) continue;
            if (Math.hypot(pt.x - p.x, pt.y - p.y) < p.size * 0.62) {
              e.preventDefault();
              cvs.setPointerCapture(e.pointerId);
              this.drag = { lab: "shapes", piece: p, dx: pt.x - p.x, dy: pt.y - p.y, startX: pt.x, startY: pt.y, moved: false };
              this.sfx("tap");
              return;
            }
          }
          return;
        }

        if (this.activeLabId === "lab_pattern") {
          const s = this.state.pattern;
          if (s.completed || s.animFlying || s.phase !== "waiting") return;
          for (let i = 0; i < s.crates.length; i++) {
            const c = s.crates[i];
            if (pt.x >= c.x && pt.x <= c.x + c.w && pt.y >= c.y && pt.y <= c.y + c.h) {
              e.preventDefault();
              cvs.setPointerCapture(e.pointerId);
              this.drag = { lab: "pattern", idx: i, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y };
              this.sfx("tap");
              return;
            }
          }
        }
      });

      cvs.addEventListener("pointermove", (e) => {
        if (!this.drag) return;
        e.preventDefault();
        const pt = this.getCanvasPt(e);
        if (this.drag.lab === "make10" || this.drag.lab === "pattern") {
          this.drag.x = pt.x;
          this.drag.y = pt.y;
        } else if (this.drag.lab === "clock") {
          const s = this.state.clock;
          const g = this.getClockGeometry();
          const ang = Math.atan2(pt.y - g.cy, pt.x - g.cx);
          let delta = ang - this.drag.lastAngle;
          if (delta > Math.PI) delta -= Math.PI * 2;
          if (delta < -Math.PI) delta += Math.PI * 2;
          this.drag.lastAngle = ang;
          s.totalMinutes = ((s.totalMinutes + (delta / (Math.PI * 2)) * 60) % 1440 + 1440) % 1440;
          this.updateCaption();
        } else if (this.drag.lab === "shapes") {
          if (Math.hypot(pt.x - this.drag.startX, pt.y - this.drag.startY) > 6) this.drag.moved = true;
          this.drag.piece.x = pt.x - this.drag.dx;
          this.drag.piece.y = pt.y - this.drag.dy;
        }
      });

      const endDrag = (e) => {
        if (!this.drag) return;
        const pt = this.getCanvasPt(e);
        const d = this.drag;
        this.drag = null;

        if (d.lab === "clock") {
          const s = this.state.clock;
          const g = this.getClockGeometry();
          const norm = ((s.totalMinutes % 1440) + 1440) % 1440;
          const h = Math.floor(norm / 60);
          let m = norm % 60;
          // Strong snap ±4 min around :00 / :30, otherwise snap to nearest 5 min
          if (m <= 4) m = 0;
          else if (m >= 56) { m = 0; s.totalMinutes = ((h + 1) % 24) * 60; }
          else if (Math.abs(m - 30) <= 4) m = 30;
          else m = Math.round(m / 5) * 5;
          if (!(norm % 60 >= 56)) {
            s.totalMinutes = ((h % 24) * 60 + (m % 60) + (m >= 60 ? 60 : 0)) % 1440;
          }
          s.completed = true;
          spawnSparkles(this.particles, g.cx, g.cy, ["#ffd43b", "#4dabf7", "#51cf66"], 16);
          this.sfx("correct");
          const info = this.formatClockInfo(s.totalMinutes);
          this.speak(`${info.zh}，${info.sceneText}！`);
          this.updateCaption();
        } else if (d.lab === "make10") {
          const s = this.state.make10;
          const g = this.getMake10Geometry();
          const tapped = Math.hypot(pt.x - d.startX, pt.y - d.startY) < 10;
          const inFrame = pt.x >= g.fx - 16 && pt.x <= g.fx + g.fw + 16 && pt.y >= g.fy - 16 && pt.y <= g.fy + g.fh + 26;
          if (inFrame || tapped) {
            const need = 10 - s.a;
            if (s.moved < need) {
              const target = g.slotPos(s.a + s.moved);
              s.moved += 1;
              spawnSparkles(this.particles, target.x + g.bs / 2, target.y + g.bs / 2, "#20c997", 12);
              this.sfx("correct");
              this.checkMake10Complete();
            }
          }
        } else if (d.lab === "shapes") {
          const p = d.piece;
          const s = this.state.shapes;
          if (!d.moved) {
            // 轻点旋转 180°
            p.rot = (p.rot + 180) % 360;
            this.sfx("tap");
          }
          const angleDiff = Math.abs(((p.rot - p.targetRot + 540) % 360) - 180);
          const angleOk = p.kind !== "rtri" || angleDiff < 15;
          if (Math.hypot(p.x - p.targetX, p.y - p.targetY) < 38 && angleOk) {
            p.x = p.targetX; p.y = p.targetY; p.rot = p.targetRot; p.locked = true;
            spawnSparkles(this.particles, p.x, p.y, "#ffd43b", 12);
            this.sfx("correct");
            if (s.pieces.every((pc) => pc.locked)) this.completeShapesLab();
          }
        } else if (d.lab === "pattern") {
          const s = this.state.pattern;
          const c = s.crates[d.idx];
          const slot = this.getMissingCarRect();
          const tapped = Math.hypot(pt.x - d.startX, pt.y - d.startY) < 10;
          const inSlot = pt.x >= slot.x - 24 && pt.x <= slot.x + slot.w + 24 && pt.y >= slot.y - 24 && pt.y <= slot.y + slot.h + 24;
          if (inSlot || tapped) {
            this.acceptPatternCrate(c.val);
          }
        }
      };

      cvs.addEventListener("pointerup", endDrag);
      cvs.addEventListener("pointercancel", endDrag);
    },

    /* ========================================================================
       顶部交互控制栏 & 教学法结论公式揭示（操作先于符号）
       ======================================================================== */
    renderControls() {
      const host = this.controlsHost;
      if (!host) return;
      host.innerHTML = "";

      if (this.activeLabId === "lab_make_ten") {
        const s = this.state.make10;
        host.innerHTML = `
          <div class="lab-seg-row">
            <button type="button" class="lab-seg-btn ${s.mode === "make10" ? "active" : ""}" data-m="make10">➕ 凑十法（加法）</button>
            <button type="button" class="lab-seg-btn ${s.mode === "break10" ? "active" : ""}" data-m="break10">➖ 破十法（减法）</button>
          </div>
          <div class="lab-stepper-row">
            <span>题目：</span>
            <button type="button" class="step-mini-btn" id="mk-a-minus">−</button>
            <strong class="step-num">${s.a}</strong>
            <button type="button" class="step-mini-btn" id="mk-a-plus">+</button>
            <strong class="step-op">${s.mode === "make10" ? "+" : "−"}</strong>
            <button type="button" class="step-mini-btn" id="mk-b-minus">−</button>
            <strong class="step-num">${s.b}</strong>
            <button type="button" class="step-mini-btn" id="mk-b-plus">+</button>
          </div>
        `;
        host.querySelectorAll(".lab-seg-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            s.mode = btn.dataset.m;
            if (s.mode === "make10") { s.a = 8; s.b = 5; } else { s.a = 13; s.b = 5; }
            this.resetMake10();
            this.renderControls();
          });
        });
        document.getElementById("mk-a-minus").addEventListener("click", () => {
          s.a = s.mode === "make10" ? Math.max(6, s.a - 1) : Math.max(11, s.a - 1);
          this.resetMake10(); this.renderControls();
        });
        document.getElementById("mk-a-plus").addEventListener("click", () => {
          s.a = s.mode === "make10" ? Math.min(9, s.a + 1) : Math.min(18, s.a + 1);
          this.resetMake10(); this.renderControls();
        });
        document.getElementById("mk-b-minus").addEventListener("click", () => {
          const minB = s.mode === "make10" ? 10 - s.a + 1 : (s.a % 10) + 1;
          s.b = Math.max(minB, s.b - 1);
          this.resetMake10(); this.renderControls();
        });
        document.getElementById("mk-b-plus").addEventListener("click", () => {
          s.b = Math.min(9, s.b + 1);
          this.resetMake10(); this.renderControls();
        });
      } else if (this.activeLabId === "lab_number_line") {
        const s = this.state.numline;
        host.innerHTML = `
          <div class="lab-seg-row">
            <button type="button" class="lab-seg-btn ${s.mode === "add" ? "active" : ""}" data-m="add">➡️ 加法向右跳</button>
            <button type="button" class="lab-seg-btn ${s.mode === "sub" ? "active" : ""}" data-m="sub">⬅️ 减法向左跳</button>
          </div>
          <div class="lab-stepper-row">
            <span>起点</span>
            <button type="button" class="step-mini-btn" id="nl-a-minus">−</button>
            <strong class="step-num">${s.start}</strong>
            <button type="button" class="step-mini-btn" id="nl-a-plus">+</button>
            <span>跳</span>
            <button type="button" class="step-mini-btn" id="nl-b-minus">−</button>
            <strong class="step-num">${s.steps}</strong>
            <button type="button" class="step-mini-btn" id="nl-b-plus">+</button>
            <span>格</span>
          </div>
        `;
        host.querySelectorAll(".lab-seg-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            s.mode = btn.dataset.m;
            if (s.mode === "add") { s.start = 6; s.steps = 5; } else { s.start = 12; s.steps = 5; }
            this.resetNumberLine(); this.renderControls();
          });
        });
        document.getElementById("nl-a-minus").addEventListener("click", () => { s.start = Math.max(s.mode === "add" ? 1 : 4, s.start - 1); this.resetNumberLine(); this.renderControls(); });
        document.getElementById("nl-a-plus").addEventListener("click", () => { s.start = Math.min(s.mode === "add" ? 10 : 15, s.start + 1); this.resetNumberLine(); this.renderControls(); });
        document.getElementById("nl-b-minus").addEventListener("click", () => { s.steps = Math.max(1, s.steps - 1); this.resetNumberLine(); this.renderControls(); });
        document.getElementById("nl-b-plus").addEventListener("click", () => {
          const maxS = s.mode === "add" ? 15 - s.start : s.start;
          s.steps = Math.min(maxS, s.steps + 1);
          this.resetNumberLine(); this.renderControls();
        });
      } else if (this.activeLabId === "lab_shapes") {
        const s = this.state.shapes;
        host.innerHTML = `
          <div class="lab-seg-row">
            <button type="button" class="lab-seg-btn ${s.preset === 0 ? "active" : ""}" data-p="0">🟦 拼正方形</button>
            <button type="button" class="lab-seg-btn ${s.preset === 1 ? "active" : ""}" data-p="1">🔷 平行四边形</button>
            <button type="button" class="lab-seg-btn ${s.preset === 2 ? "active" : ""}" data-p="2">🏠 拼小房子</button>
          </div>
        `;
        host.querySelectorAll(".lab-seg-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.initShapesPreset(Number(btn.dataset.p), true);
            this.renderControls();
          });
        });
      } else if (this.activeLabId === "lab_pattern") {
        const s = this.state.pattern;
        host.innerHTML = `
          <div class="lab-seg-row">
            <button type="button" class="lab-seg-btn ${s.preset === 0 ? "active" : ""}" data-p="0">🔴🔵 AB节奏</button>
            <button type="button" class="lab-seg-btn ${s.preset === 1 ? "active" : ""}" data-p="1">⭐🌙 AAB节奏</button>
            <button type="button" class="lab-seg-btn ${s.preset === 2 ? "active" : ""}" data-p="2">🔢 数字火车</button>
          </div>
        `;
        host.querySelectorAll(".lab-seg-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.initPatternPreset(Number(btn.dataset.p));
            this.renderControls();
          });
        });
      } else if (this.activeLabId === "lab_place_value") {
        const s = this.state.place;
        const val = s.tens * 10 + s.ones;
        host.innerHTML = `
          <div class="lab-stepper-row">
            <button type="button" class="step-mini-btn wide" id="pv-m10">−10</button>
            <button type="button" class="step-mini-btn wide" id="pv-m1">−1</button>
            <strong class="step-num">${val}</strong>
            <button type="button" class="step-mini-btn wide" id="pv-p1">+1</button>
            <button type="button" class="step-mini-btn wide" id="pv-p10">+10</button>
          </div>
        `;
        document.getElementById("pv-m10").addEventListener("click", () => this.changePlaceValue(-10));
        document.getElementById("pv-m1").addEventListener("click", () => this.changePlaceValue(-1));
        document.getElementById("pv-p1").addEventListener("click", () => this.changePlaceValue(1));
        document.getElementById("pv-p10").addEventListener("click", () => this.changePlaceValue(10));
      } else if (this.activeLabId === "lab_clock") {
        host.innerHTML = `
          <div class="lab-seg-row">
            <button type="button" class="lab-seg-btn" data-min="420">🌅 7:00</button>
            <button type="button" class="lab-seg-btn" data-min="720">🍱 12:00</button>
            <button type="button" class="lab-seg-btn" data-min="930">⚽ 3:30</button>
          </div>
          <div class="lab-stepper-row">
            <button type="button" class="step-mini-btn wide" id="ck-m30">−30分</button>
            <button type="button" class="step-mini-btn wide" id="ck-p30">+30分</button>
            <button type="button" class="step-mini-btn wide" id="ck-p60">+1时</button>
          </div>
        `;
        host.querySelectorAll(".lab-seg-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.setClockPreset(Number(btn.dataset.min), true);
          });
        });
        document.getElementById("ck-m30").addEventListener("click", () => this.stepClock(-30));
        document.getElementById("ck-p30").addEventListener("click", () => this.stepClock(30));
        document.getElementById("ck-p60").addEventListener("click", () => this.stepClock(60));
      }
    },

    updateCaption() {
      if (!this.captionHost || !this.formulaHost) return;
      if (this.activeLabId === "lab_make_ten") {
        const s = this.state.make10;
        if (s.mode === "make10") {
          const need = 10 - s.a;
          const rem = s.b - need;
          this.captionHost.textContent = s.completed
            ? `拆小数凑大数：把 ${s.b} 分成 ${need} 和 ${rem}，${s.a} 先和 ${need} 凑满 10，再加剩下的 ${rem}，秒出答案 ${s.a + s.b}！`
            : `先看动作再看算式：点「▶ 演示物理动画」或直接把下方橙色积木拖进十格框里，帮 ${s.a} 凑满 10！`;
          this.formulaHost.textContent = s.completed
            ? `${s.a} + ${s.b} = (${s.a} + ${need}) + ${rem} = 10 + ${rem} = ${s.a + s.b}`
            : `先动手凑满十格框，算式密码就会解锁 ✨`;
          this.formulaHost.classList.toggle("revealed", s.completed);
        } else {
          const ones = s.a % 10;
          const rem10 = 10 - s.b;
          this.captionHost.textContent = s.completed
            ? `破十法口诀：个位 ${ones} 不够减 ${s.b}，把 ${s.a} 拆成 10 和 ${ones}，先用 10 减 ${s.b} 得 ${rem10}，再加 ${ones} 等于 ${s.a - s.b}！`
            : `点「▶ 演示物理动画」或直接点蓝色十格框拿走 ${s.b} 块，看看还剩多少！`;
          this.formulaHost.textContent = s.completed
            ? `${s.a} − ${s.b} = (10 − ${s.b}) + ${ones} = ${rem10} + ${ones} = ${s.a - s.b}`
            : `从整十框里拿走 ${s.b} 块，解锁破十算式 ✨`;
          this.formulaHost.classList.toggle("revealed", s.completed);
        }
      } else if (this.activeLabId === "lab_number_line") {
        const s = this.state.numline;
        const ans = s.mode === "add" ? s.start + s.steps : s.start - s.steps;
        this.captionHost.textContent = s.completed
          ? `小青蛙从 ${s.start} 出发，向${s.mode === "add" ? "右" : "左"}连续跳了 ${s.steps} 格，稳稳落在 ${ans} 号荷叶上！`
          : `点击「▶ 演示物理动画」看青蛙一格一格抛物线起跳，也可以直接点任意荷叶探索！`;
        this.formulaHost.textContent = s.completed
          ? `${s.start} ${s.mode === "add" ? "+" : "−"} ${s.steps} = ${ans}`
          : `点击演示或荷叶，点亮数轴跳跃公式 🐸`;
        this.formulaHost.classList.toggle("revealed", s.completed);
      } else if (this.activeLabId === "lab_place_value") {
        const s = this.state.place;
        const val = s.tens * 10 + s.ones;
        this.captionHost.textContent = s.completed
          ? `太神奇啦！10 个一合起来正好等于 1 个十，反过来 1 个十也能拆成 10 个一。现在数字是 ${val}（${s.tens}个十 + ${s.ones}个一）！`
          : `现在是 ${val}（${s.tens} 个十和 ${s.ones} 个一），点「▶ 演示物理动画」或点「+1」看看个位满 10 会发生什么魔法！`;
        this.formulaHost.textContent = `${val} = ${s.tens * 10} + ${s.ones}（${s.tens} 个十和 ${s.ones} 个一 · 读作：${this.numToZh(val)}）`;
        this.formulaHost.classList.toggle("revealed", s.completed);
      } else if (this.activeLabId === "lab_clock") {
        const s = this.state.clock;
        const info = this.formatClockInfo(s.totalMinutes);
        if (s.completed) {
          this.captionHost.textContent = `现在是 ${info.digital}（${info.zh} · ${info.sceneText}）。记住口诀：分针指 12 是整时，分针指 6 是半时！`;
          this.formulaHost.textContent =
            info.min === 0
              ? `整时秘籍：分针指 12，时针指 ${info.h12} → ${info.h12}时整（${info.digital}）`
              : info.min === 30
                ? `半时秘籍：分针指 6，时针走过 ${info.h12} → ${info.h12}时半（${info.digital}）`
                : `⏰ ${info.digital} = ${info.zh}（再走 ${info.min < 30 ? 30 - info.min : 60 - info.min} 分就到${info.min < 30 ? "半时" : "整时"}啦！）`;
        } else {
          this.captionHost.textContent = `当前 ${info.digital}（${info.zh} · ${info.sceneText}）。点「▶ 演示物理动画」看分针往前走半小时，也可以亲手拖动蓝色分针旋转！`;
          this.formulaHost.textContent = `拨动分针或点演示，解锁整时/半时口诀 ⏰`;
        }
        this.formulaHost.classList.toggle("revealed", s.completed);
      } else if (this.activeLabId === "lab_shapes") {
        const s = this.state.shapes;
        const formulas = [
          "2 个完全相同的直角三角形 ➔ 1 个正方形",
          "2 个完全相同的直角三角形（错位旋转）➔ 1 个平行四边形",
          "1 个三角形屋顶 + 1 个正方形墙壁 ➔ 1 座小房子"
        ];
        this.captionHost.textContent = s.completed
          ? `太棒啦！你亲眼见证了图形旋转贴合的魔法，以后做平面图形题再也不会错！`
          : `点「▶ 演示物理动画」看自动 180° 丝滑旋转贴合，或者自己拖图形、轻点旋转来拼！`;
        this.formulaHost.textContent = s.completed ? formulas[s.preset] : "拼合成功后解锁几何规律卡片 🔺";
        this.formulaHost.classList.toggle("revealed", s.completed);
      } else if (this.activeLabId === "lab_pattern") {
        const s = this.state.pattern;
        const spec = this.getPatternSpec(s.preset);
        this.captionHost.textContent = s.completed
          ? spec.ruleText
          : `观察前面车厢是怎么循环排列的，把站台上正确的货箱拖进「?」车厢就能发车！`;
        this.formulaHost.textContent = s.completed ? `✅ ${spec.name}：答案是「${spec.answer}」` : "装上正确货箱解锁规律秘籍 🚂";
        this.formulaHost.classList.toggle("revealed", s.completed);
      }
    },

    startLoop() {
      const tick = (now) => {
        const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
        this.lastTime = now;
        if (this.canvas && this.canvas.offsetParent !== null) {
          if (this.activeLabId === "lab_make_ten") this.drawMake10(dt);
          else if (this.activeLabId === "lab_number_line") this.drawNumberLine(dt);
          else if (this.activeLabId === "lab_place_value") this.drawPlaceValue(dt);
          else if (this.activeLabId === "lab_clock") this.drawClockLab(dt);
          else if (this.activeLabId === "lab_shapes") this.drawShapesLab(dt);
          else if (this.activeLabId === "lab_pattern") this.drawPatternLab(dt);
        }
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
  };

  return VisualMathLabs;
})();
