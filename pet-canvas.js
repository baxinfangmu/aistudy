/**
 * 星灵大冒险 · 60fps Canvas 精灵渲染器、实时打怪战斗舞台与活场景草坪 (pet-canvas.js)
 * - PetRenderer: 12 只不同物种萌宠/恐龙（3阶进化：幼年→成长→究极皇冠羽翼）+ 4 类趣味怪兽
 * - BattleArena: 答题弹窗顶部的实时 60fps 技能打怪动画（火球/水泡/飞叶/闪电/冰箭/樱花/流星/彩虹光束 + 震屏 + 暴击飘字）
 * - PetSanctuary: 精灵屋顶部的 60fps 阳光草坪活场景（主力精灵 + 已收集伙伴自主蹦跳、点击放特效冒爱心）
 */
window.StarPetCanvas = (function () {
  "use strict";

  function drawPetSprite(ctx, pet, x, y, scale, stage, time, facing = 1) {
    if (!pet) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * scale, scale);

    const bob = Math.sin(time * 4.2) * 2.5;
    const blink = (time % 4.2) > 4.02;
    const bodyCol = pet.bodyColor || "#ff7849";
    const bellyCol = pet.bellyColor || "#ffe5b4";
    const accCol = pet.accentColor || "#ffd43b";

    // Shadow on ground
    ctx.fillStyle = "rgba(25, 55, 90, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 26, 22, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);

    // Stage 2 (究极形态) radiant aura & wings
    if (stage >= 2) {
      ctx.save();
      const pulse = 1 + Math.sin(time * 5) * 0.08;
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = "#ffd43b";
      ctx.beginPath();
      ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (stage >= 1) {
      // Cute flapping wings behind body
      const flap = Math.sin(time * 8) * 0.22;
      ctx.save();
      ctx.fillStyle = stage >= 2 ? "#ffe066" : "#ffffff";
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 1.8;
      // Left wing
      ctx.save();
      ctx.translate(-16, -2);
      ctx.rotate(-0.35 + flap);
      ctx.beginPath(); ctx.ellipse(-9, 0, 11, 6, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      // Right wing
      ctx.save();
      ctx.translate(16, -2);
      ctx.rotate(0.35 - flap);
      ctx.beginPath(); ctx.ellipse(9, 0, 11, 6, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // Species-specific tails / back spikes / ears
    const sp = pet.species;
    if (sp === "dino" || sp === "dragon") {
      // Tail
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = "#2b3a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 12);
      ctx.quadraticCurveTo(-30, 14, -32, 0);
      ctx.quadraticCurveTo(-24, 6, -14, 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Flame or rainbow tip on tail
      ctx.fillStyle = sp === "dragon" ? "#ff6b6b" : accCol;
      ctx.beginPath();
      ctx.arc(-32, -2, 5 + Math.sin(time * 10) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp === "bronto") {
      // Long cute neck & tail
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = "#2b3a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.quadraticCurveTo(-28, 16, -30, 4);
      ctx.quadraticCurveTo(-20, 8, -10, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (sp === "fox" || sp === "cat") {
      // Fluffy tail
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = "#2b3a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-21, 8, 11, 6, -0.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = bellyCol;
      ctx.beginPath();
      ctx.arc(-27, 4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp === "turtle") {
      // Gem shell behind
      ctx.fillStyle = "#087f5b";
      ctx.strokeStyle = "#2b3a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-4, 4, 21, Math.PI * 0.75, Math.PI * 2.05);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = accCol;
      ctx.beginPath(); ctx.arc(-10, -2, 5, 0, Math.PI * 2); ctx.fill();
    }

    // Main cute rounded body
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = "#2b3a4a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 20, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly patch
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(3, 9, 12, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Top ears / horns / leaf / horn
    if (sp === "bunny") {
      [-7, 7].forEach((ex, i) => {
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = "#2b3a4a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ex, -22, 5.5, 13, i === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffc9db";
        ctx.beginPath();
        ctx.ellipse(ex, -22, 2.5, 8, i === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (sp === "fox" || sp === "cat" || sp === "owl") {
      [[-14, -12, -17, -26, -4, -17], [14, -12, 17, -26, 4, -17]].forEach(([x1, y1, x2, y2, x3, y3]) => {
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = "#2b3a4a";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
      if (sp === "fox") {
        // Sprout leaf on top
        ctx.fillStyle = "#40c057";
        ctx.beginPath(); ctx.ellipse(2, -23, 7, 3.8, -0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (sp === "unicorn") {
      // Golden unicorn horn
      ctx.fillStyle = "#ffd43b";
      ctx.strokeStyle = "#b07d00";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(3, -33); ctx.lineTo(8, -16); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (sp === "dino" || sp === "dragon" || sp === "bronto") {
      // Cute dorsal spikes
      ctx.fillStyle = accCol;
      [-10, -2, 6].forEach((sy, idx) => {
        ctx.beginPath();
        ctx.arc(-14 + idx * 5, -15 + idx * 1.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (sp === "otter") {
      [-13, 13].forEach((ex) => {
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = "#2b3a4a";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ex, -14, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }

    // Little feet
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = "#2b3a4a";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(-8, 22, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(9, 22, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Eyes (big kawaii eyes with white highlight!)
    const eyeY = -4;
    [[-3, eyeY], [10, eyeY]].forEach(([ex, ey]) => {
      if (blink) {
        ctx.strokeStyle = "#1f2d3d";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(ex - 3.5, ey); ctx.lineTo(ex + 3.5, ey); ctx.stroke();
      } else {
        ctx.fillStyle = "#1f2d3d";
        ctx.beginPath(); ctx.arc(ex, ey, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex + 1.3, ey - 1.4, 1.7, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Rosy cheeks
    ctx.fillStyle = "rgba(255, 107, 139, 0.45)";
    ctx.beginPath(); ctx.arc(-9, 2, 3.2, 0, Math.PI * 2); ctx.arc(14, 2, 3.2, 0, Math.PI * 2); ctx.fill();

    // Cute beak / smile
    if (sp === "penguin" || sp === "owl") {
      ctx.fillStyle = "#ff922b";
      ctx.beginPath(); ctx.moveTo(1, -1); ctx.lineTo(7, -1); ctx.lineTo(4, 4.5); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = "#2b3a4a";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(4, 1, 4.2, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    }

    // Stage 2 golden crown!
    if (stage >= 2) {
      ctx.fillStyle = "#ffd43b";
      ctx.strokeStyle = "#c98500";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, -19); ctx.lineTo(-10, -29); ctx.lineTo(-3, -24);
      ctx.lineTo(0, -31); ctx.lineTo(3, -24); ctx.lineTo(10, -29); ctx.lineTo(8, -19);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  function drawMonsterSprite(ctx, monster, x, y, scale, time, hitFlash = 0) {
    if (!monster) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const bounce = Math.abs(Math.sin(time * 3.6)) * -5;
    // Shadow
    ctx.fillStyle = "rgba(25, 55, 90, 0.18)";
    ctx.beginPath(); ctx.ellipse(0, 26, 24, 7, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, bounce);

    const bodyCol = hitFlash > 0 ? "#ffffff" : monster.body;
    const accCol = hitFlash > 0 ? "#ffe3e3" : monster.accent;

    // Horns
    ctx.fillStyle = monster.horn || "#ffd43b";
    ctx.strokeStyle = "#2b2d42";
    ctx.lineWidth = 2;
    [[-13, -15, -21, -28, -5, -19], [13, -15, 21, -28, 5, -19]].forEach(([x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
      ctx.fill(); ctx.stroke();
    });

    // Boss crown if boss
    if (monster.style === "boss") {
      ctx.fillStyle = "#ff6b6b";
      ctx.beginPath();
      ctx.moveTo(-10, -20); ctx.lineTo(-12, -32); ctx.lineTo(0, -26); ctx.lineTo(12, -32); ctx.lineTo(10, -20);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Body blob
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = "#2b2d42";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (monster.style === "ghost") {
      ctx.arc(0, -2, 21, Math.PI, 0);
      ctx.lineTo(21, 18);
      ctx.quadraticCurveTo(14, 24, 7, 18);
      ctx.quadraticCurveTo(0, 24, -7, 18);
      ctx.quadraticCurveTo(-14, 24, -21, 18);
      ctx.closePath();
    } else {
      ctx.ellipse(0, 4, 23, 20, 0, 0, Math.PI * 2);
    }
    ctx.fill(); ctx.stroke();

    // Belly spot
    ctx.fillStyle = accCol;
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.ellipse(0, 10, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // Silly fierce eyes
    [[-8, -2], [6, -2]].forEach(([ex, ey], i) => {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2b2d42";
      ctx.beginPath(); ctx.arc(ex - 1, ey, 2.8, 0, Math.PI * 2); ctx.fill();
      // Cheeky eyebrow
      ctx.strokeStyle = "#2b2d42";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (i === 0) { ctx.moveTo(ex - 5, ey - 8); ctx.lineTo(ex + 5, ey - 5); }
      else { ctx.moveTo(ex - 5, ey - 5); ctx.lineTo(ex + 5, ey - 8); }
      ctx.stroke();
    });

    // Goofy fang smile
    ctx.fillStyle = "#2b2d42";
    ctx.beginPath(); ctx.arc(-1, 8, 7, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-2, 13); ctx.lineTo(0, 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1, 8); ctx.lineTo(3, 13); ctx.lineTo(5, 8); ctx.fill();

    ctx.restore();
  }

  /* ==========================================================================
     1. 实时 60fps 答题打怪战斗舞台 (BattleArena)
     ========================================================================== */
  const BattleArena = {
    canvas: null,
    ctx: null,
    width: 340,
    height: 132,
    rafId: null,
    time: 0,
    lastTime: 0,
    pet: null,
    petStage: 0,
    monster: null,
    monsterName: "",
    hp: 4,
    maxHp: 4,
    displayHp: 4,
    petDash: 0,
    monsterShake: 0,
    monsterHitFlash: 0,
    monsterDead: false,
    screenShake: 0,
    shieldAlpha: 0,
    projectiles: [],
    particles: [],
    popups: [],

    init(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.startLoop();
    },

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width || 340));
      const h = 132;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    setup(opts) {
      this.pet = opts.pet;
      this.petStage = opts.petStage || 0;
      this.monster = opts.monster;
      this.monsterName = opts.monsterName || opts.monster?.name || "调皮小怪兽";
      this.hp = opts.maxHp || 4;
      this.maxHp = opts.maxHp || 4;
      this.displayHp = this.hp;
      this.petDash = 0;
      this.monsterShake = 0;
      this.monsterHitFlash = 0;
      this.monsterDead = false;
      this.screenShake = 0;
      this.shieldAlpha = 0;
      this.projectiles = [];
      this.particles = [];
      this.popups = [];
      this.resize();
    },

    triggerAttack(combo = 1, newHp = null) {
      this.petDash = 1;
      const sx = 86;
      const sy = 76;
      const tx = this.width - 78;
      const ty = 74;
      const targetHp = newHp !== null ? newHp : Math.max(0, this.hp - 1);
      this.projectiles.push({
        type: this.pet?.skillType || "fireball",
        skillName: this.pet?.skillName || "星光冲击",
        sx, sy, tx, ty,
        t: 0,
        combo,
        targetHp
      });
    },

    triggerMiss() {
      this.shieldAlpha = 1;
      this.popups.push({ x: 76, y: 42, text: "🛡️ 守护护盾！再试试", color: "#339af0", life: 1.1 });
    },

    spawnImpact(x, y, type, combo, targetHp) {
      this.hp = targetHp;
      this.monsterHitFlash = 0.25;
      this.monsterShake = 0.35;
      this.screenShake = combo >= 2 ? 0.32 : 0.18;
      if (this.hp <= 0) this.monsterDead = true;

      const colorMap = {
        fireball: ["#ff6b35", "#ffd43b", "#ff8787"],
        bubble: ["#4dabf7", "#a5d8ff", "#ffffff"],
        leaf: ["#51cf66", "#94d82d", "#d8f5a2"],
        lightning: ["#ffd43b", "#fff3bf", "#74c0fc"],
        ice: ["#3bc9db", "#c5f6fa", "#ffffff"],
        petal: ["#ff87ab", "#fcc2d7", "#ffd43b"],
        star: ["#b197fc", "#ffd43b", "#ffffff"],
        rainbow: ["#ff6b6b", "#ffd43b", "#51cf66", "#339af0", "#cc5de8"]
      };
      const cols = colorMap[type] || colorMap.fireball;
      const count = this.monsterDead ? 34 : 18;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = (this.monsterDead ? 2.2 : 1.5) + Math.random() * 3.5;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          r: 3 + Math.random() * 4,
          color: cols[i % cols.length],
          life: 1
        });
      }

      const txt = this.monsterDead
        ? "🏆 击飞怪兽！"
        : combo >= 2
          ? `🔥 ${combo}连击 暴击!`
          : `💥 ${this.pet?.skillName || "命中"}!`;
      this.popups.push({ x: x - 12, y: y - 28, text: txt, color: combo >= 2 ? "#e8590c" : "#f03e3e", life: 1.25 });
    },

    drawProjectile(ctx, proj) {
      const p = proj.t;
      const x = proj.sx + (proj.tx - proj.sx) * p;
      const y = proj.sy + (proj.ty - proj.sy) * p - Math.sin(p * Math.PI) * 26;
      ctx.save();
      if (proj.type === "lightning" || proj.type === "rainbow") {
        // Beam from pet to projectile head
        ctx.strokeStyle = proj.type === "rainbow" ? "#ff6b6b" : "#ffd43b";
        ctx.lineWidth = proj.type === "rainbow" ? 10 : 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(proj.sx, proj.sy);
        ctx.lineTo((proj.sx + x) / 2, (proj.sy + y) / 2 + (Math.random() - 0.5) * 14);
        ctx.lineTo(x, y);
        ctx.stroke();
        if (proj.type === "rainbow") {
          ctx.strokeStyle = "#4dabf7";
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }
      // Glowing energy orb
      const glowCols = {
        fireball: "#ff6b35", bubble: "#4dabf7", leaf: "#40c057",
        lightning: "#ffd43b", ice: "#22b8cf", petal: "#f06595",
        star: "#9775fa", rainbow: "#ffd43b"
      };
      const col = glowCols[proj.type] || "#ff6b35";
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    },

    renderFrame(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      this.time += dt;

      ctx.save();
      if (this.screenShake > 0) {
        this.screenShake = Math.max(0, this.screenShake - dt);
        const mag = this.screenShake * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Sunny battle meadow sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#cdeeff");
      sky.addColorStop(0.62, "#eaf8ff");
      sky.addColorStop(0.62, "#8ce99a");
      sky.addColorStop(1, "#51cf66");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Soft hill curve
      ctx.fillStyle = "#b2f2bb";
      ctx.beginPath();
      ctx.ellipse(W * 0.3, H * 0.72, W * 0.55, 28, 0, Math.PI, 0);
      ctx.fill();

      // Drifting cloud
      const cloudX = ((this.time * 14) % (W + 80)) - 40;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(cloudX, 24, 10, 0, Math.PI * 2);
      ctx.arc(cloudX + 12, 22, 13, 0, Math.PI * 2);
      ctx.arc(cloudX + 25, 25, 9, 0, Math.PI * 2);
      ctx.fill();

      // Top HUD: Pet Name (left) vs Monster HP Bar (right)
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.beginPath(); ctx.roundRect(10, 8, 126, 24, 12); ctx.fill();
      ctx.fillStyle = "#1d3557";
      ctx.font = 'bold 11px "PingFang SC", sans-serif';
      ctx.textAlign = "left";
      const evoName = this.pet?.evolutions?.[this.petStage] || this.pet?.name || "小火龙仔";
      ctx.fillText(`Lv.${this.petStage + 1} ${evoName}`, 18, 24);

      // Monster HP pill
      this.displayHp += (this.hp - this.displayHp) * Math.min(1, dt * 8);
      const hpBoxW = 142;
      const hpBoxX = W - hpBoxW - 10;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath(); ctx.roundRect(hpBoxX, 8, hpBoxW, 28, 12); ctx.fill();
      ctx.fillStyle = "#c92a2a";
      ctx.font = 'bold 10px "PingFang SC", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(this.monsterName, hpBoxX + 8, 19);
      ctx.textAlign = "right";
      ctx.fillText(`${this.hp}/${this.maxHp}`, hpBoxX + hpBoxW - 8, 19);
      // HP track
      ctx.fillStyle = "#ffe3e3";
      ctx.beginPath(); ctx.roundRect(hpBoxX + 8, 23, hpBoxW - 16, 7, 4); ctx.fill();
      const hpRatio = Math.max(0, this.displayHp / Math.max(1, this.maxHp));
      ctx.fillStyle = hpRatio > 0.4 ? "#ff6b6b" : "#f59f00";
      if (hpRatio > 0) {
        ctx.beginPath(); ctx.roundRect(hpBoxX + 8, 23, (hpBoxW - 16) * hpRatio, 7, 4); ctx.fill();
      }

      // Draw Player Pet (left)
      if (this.petDash > 0) this.petDash = Math.max(0, this.petDash - dt * 3.5);
      const dashOffset = Math.sin(this.petDash * Math.PI) * 32;
      const petScale = 0.92 + this.petStage * 0.08;
      drawPetSprite(ctx, this.pet, 68 + dashOffset, 84, petScale, this.petStage, this.time, 1);

      // Gentle protective shield when wrong
      if (this.shieldAlpha > 0) {
        this.shieldAlpha = Math.max(0, this.shieldAlpha - dt * 1.1);
        ctx.save();
        ctx.globalAlpha = this.shieldAlpha * 0.5;
        ctx.fillStyle = "#74c0fc";
        ctx.strokeStyle = "#339af0";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(68, 82, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // Draw Monster (right)
      if (!this.monsterDead) {
        if (this.monsterShake > 0) this.monsterShake = Math.max(0, this.monsterShake - dt);
        if (this.monsterHitFlash > 0) this.monsterHitFlash = Math.max(0, this.monsterHitFlash - dt);
        const mShakeX = this.monsterShake > 0 ? Math.sin(this.time * 60) * 6 : 0;
        const mScale = this.monster?.style === "boss" ? 1.14 : 0.96;
        drawMonsterSprite(ctx, this.monster, W - 72 + mShakeX, 84, mScale, this.time, this.monsterHitFlash);
      }

      // Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const proj = this.projectiles[i];
        proj.t += dt * 3.2;
        if (proj.t >= 1) {
          this.spawnImpact(proj.tx, proj.ty, proj.type, proj.combo, proj.targetHp);
          this.projectiles.splice(i, 1);
        } else {
          this.drawProjectile(ctx, proj);
        }
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.vy += 0.1 * dt * 60;
        p.life -= dt * 1.4;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Floating damage/combo popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= dt * 26;
        pop.life -= dt;
        if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.5);
        ctx.font = '900 13px "PingFang SC", sans-serif';
        ctx.textAlign = "center";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.5;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
    },

    startLoop() {
      const tick = (now) => {
        const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
        this.lastTime = now;
        if (this.canvas && this.canvas.offsetParent !== null) {
          this.renderFrame(dt);
        }
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
  };

  /* ==========================================================================
     2. 精灵屋顶部 60fps 活场景草坪 (PetSanctuary)
     ========================================================================== */
  const PetSanctuary = {
    canvas: null,
    ctx: null,
    width: 340,
    height: 196,
    time: 0,
    lastTime: 0,
    activePet: null,
    activeStage: 0,
    companions: [], // [{ pet, stage, x, dir }]
    hearts: [],
    sparkles: [],
    jumpT: 0,

    init(canvas, onTap) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.resize();
      window.addEventListener("resize", () => this.resize());
      canvas.addEventListener("click", (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * this.width;
        const y = ((e.clientY - rect.top) / rect.height) * this.height;
        this.triggerCelebrate(x, y);
        if (onTap) onTap();
      });
      this.startLoop();
    },

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width || 340));
      const h = 196;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    setSquad(activePet, activeStage, otherPets) {
      this.activePet = activePet;
      this.activeStage = activeStage || 0;
      const slots = [48, this.width - 52, 92, this.width - 96];
      this.companions = (otherPets || []).slice(0, 4).map((item, idx) => ({
        pet: item.pet,
        stage: item.stage,
        baseX: slots[idx % slots.length],
        y: idx < 2 ? 124 : 148,
        phase: idx * 1.7
      }));
    },

    triggerCelebrate(x, y) {
      this.jumpT = 1;
      const cx = x || this.width / 2;
      const cy = y || 110;
      for (let i = 0; i < 6; i++) {
        this.hearts.push({
          x: cx + (Math.random() - 0.5) * 54,
          y: cy - 10,
          vy: 28 + Math.random() * 24,
          life: 1.2,
          sym: i % 2 === 0 ? "💖" : "✨"
        });
      }
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        this.sparkles.push({
          x: this.width / 2, y: 120,
          vx: Math.cos(ang) * (1.8 + Math.random() * 2),
          vy: Math.sin(ang) * (1.8 + Math.random() * 2) - 1,
          r: 3 + Math.random() * 3,
          color: ["#ffd43b", "#ff87ab", "#4dabf7", "#51cf66"][i % 4],
          life: 1
        });
      }
    },

    renderFrame(dt) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      this.time += dt;

      // Bright joyful sunny sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#8ce0ff");
      sky.addColorStop(0.55, "#dff6ff");
      sky.addColorStop(0.55, "#8ce99a");
      sky.addColorStop(1, "#40c057");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Warm sun with rotating rays
      ctx.save();
      ctx.translate(W - 44, 34);
      ctx.fillStyle = "rgba(255, 224, 102, 0.35)";
      ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(this.time * 3) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd43b";
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Drifting clouds
      [0, 1].forEach((ci) => {
        const cx = ((this.time * (10 + ci * 5) + ci * 170) % (W + 90)) - 45;
        const cy = 28 + ci * 22;
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.arc(cx + 13, cy - 3, 14, 0, Math.PI * 2);
        ctx.arc(cx + 27, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rolling meadow hills
      ctx.fillStyle = "#69db7c";
      ctx.beginPath(); ctx.ellipse(W * 0.25, H * 0.68, W * 0.5, 36, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#51cf66";
      ctx.beginPath(); ctx.ellipse(W * 0.78, H * 0.72, W * 0.5, 34, 0, Math.PI, 0); ctx.fill();

      // Swaying little wildflowers
      const flowerXs = [28, 76, W - 78, W - 26];
      flowerXs.forEach((fx, i) => {
        const sway = Math.sin(this.time * 2.5 + i) * 3;
        ctx.strokeStyle = "#2b8a3e";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx, H - 14); ctx.quadraticCurveTo(fx + sway, H - 24, fx + sway, H - 30); ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? "#ff87ab" : "#ffd43b";
        ctx.beginPath(); ctx.arc(fx + sway, H - 31, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(fx + sway, H - 31, 1.8, 0, Math.PI * 2); ctx.fill();
      });

      // Background companion pets roaming gently
      this.companions.forEach((c) => {
        const roam = Math.sin(this.time * 1.2 + c.phase) * 14;
        const facing = Math.cos(this.time * 1.2 + c.phase) >= 0 ? 1 : -1;
        drawPetSprite(ctx, c.pet, c.baseX + roam, c.y, 0.72, c.stage, this.time + c.phase, facing);
      });

      // Main active pet front-and-center!
      if (this.jumpT > 0) this.jumpT = Math.max(0, this.jumpT - dt * 2.1);
      const jumpH = Math.sin(this.jumpT * Math.PI) * 38;
      const mainScale = 1.28 + this.activeStage * 0.1;
      drawPetSprite(ctx, this.activePet, W / 2, 136 - jumpH, mainScale, this.activeStage, this.time, 1);

      // Sparkles & hearts
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const p = this.sparkles[i];
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.vy += 0.08 * dt * 60;
        p.life -= dt * 1.3;
        if (p.life <= 0) { this.sparkles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const h = this.hearts[i];
        h.y -= h.vy * dt;
        h.life -= dt;
        if (h.life <= 0) { this.hearts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, h.life);
        ctx.font = "18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(h.sym, h.x, h.y);
        ctx.restore();
      }

      // Tap hint pill
      ctx.fillStyle = "rgba(255,255,255,0.84)";
      ctx.beginPath(); ctx.roundRect(W / 2 - 86, H - 24, 172, 18, 9); ctx.fill();
      ctx.fillStyle = "#1b4332";
      ctx.font = 'bold 10px "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("👆 摸一摸精灵，听它夸夸你！", W / 2, H - 12);
    },

    startLoop() {
      const tick = (now) => {
        const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
        this.lastTime = now;
        if (this.canvas && this.canvas.offsetParent !== null) {
          this.renderFrame(dt);
        }
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
  };

  /* 静态渲染小头像到 Canvas（用于精灵图鉴卡片和首页伴学伙伴） */
  function renderThumbnail(canvas, pet, stage = 0, locked = false) {
    if (!canvas || !pet) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (locked) ctx.filter = "brightness(0.18) opacity(0.35)";
    drawPetSprite(ctx, pet, w / 2, h / 2 + 6, (w / 76) * 0.92, stage, 0.4, 1);
    ctx.restore();
  }

  return {
    drawPetSprite,
    drawMonsterSprite,
    BattleArena,
    PetSanctuary,
    renderThumbnail
  };
})();
