/**
 * 星灵大冒险 · 冀教版一年级数学（2024秋上册 + 2025春下册）动态出题引擎 (math-engine.js)
 * 每次闯关按课本知识点规则实时生成全新题目、聪明干扰项与专属分步提示，21天不重样！
 * 覆盖 11 大核心模块：
 * [上册复习]
 *  1. split_compose   : 2~10 合与分
 *  2. add_sub_10      : 10以内加减法 / 凑十未知数 / 连加连减
 *  3. compare_num     : 数的认识、> < = 比大小、11~20 组成
 *  4. solid_shapes    : 认识立体图形（长方体/正方体/圆柱/球）
 *  5. word_picture    : 看图列式应用题（一共 / 还剩）
 *  6. make_ten_20     : 20以内进位加法（凑十法 9/8/7/6加几）
 * [2025春下册预习]
 *  7. break_ten_20    : 20以内退位减法（破十法 十几减9~2）
 *  8. classify_items  : 分类（一）（按类别/用途找不同类）
 *  9. place_100       : 100以内数的认识、数位（十位/个位）与比大小
 * 10. tens_add_sub    : 整十数加减 & 两位数加减整十数/一位数
 * 11. two_digit_calc  : 两位数加减两位数（不进退位 & 轻进位）
 */
window.MathQuestionEngine = (function () {
  "use strict";

  let seqCounter = 1;
  function nextId(prefix) {
    seqCounter += 1;
    return `dyn_${prefix}_${Date.now().toString(36)}_${seqCounter}`;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 生成贴近正确答案的“聪明干扰项”（不会出现荒谬数字，确保真正考计算）
  function makeNumChoices(ans, minVal = 0, maxVal = 99, deltas = [-2, -1, 1, 2, 10, -10]) {
    const set = new Set([ans]);
    const pool = shuffle(deltas);
    for (const d of pool) {
      if (set.size >= 4) break;
      const cand = ans + d;
      if (cand >= minVal && cand <= maxVal && cand !== ans) set.add(cand);
    }
    let step = 1;
    while (set.size < 4) {
      if (ans + step <= maxVal) set.add(ans + step);
      if (set.size < 4 && ans - step >= minVal) set.add(ans - step);
      step += 1;
    }
    return shuffle(Array.from(set));
  }

  /* ---------- 1. 上册：2~10 合与分 ---------- */
  function genSplitCompose() {
    const total = randInt(5, 10);
    const partA = randInt(1, total - 1);
    const partB = total - partA;
    const askSplit = Math.random() < 0.6;
    if (askSplit) {
      return {
        id: nextId("split"),
        term: "g1s1",
        expr: `${total} ➔ ${partA} 和 ( ? )`,
        prompt: `【合与分】${total} 可以分成 ${partA} 和几？`,
        speak: `${total}可以分成${partA}和几？`,
        visual: { op: "+", a: partA, b: partB, hideB: true },
        choices: makeNumChoices(partB, 1, 10, [-2, -1, 1, 2, 3]),
        answer: partB,
        hint: `想一想：${partA} 再添上 ${partB} 正好合成 ${total}！`
      };
    }
    return {
      id: nextId("compose"),
      term: "g1s1",
      expr: `${partA} 和 ${partB} 合成 ( ? )`,
      prompt: `【合与分】${partA} 和 ${partB} 合起来是多少？`,
      speak: `${partA}和${partB}合起来是几？`,
      visual: { op: "+", a: partA, b: partB },
      choices: makeNumChoices(total, 2, 12, [-2, -1, 1, 2]),
      answer: total,
      hint: `把左边 ${partA} 个和右边 ${partB} 个合在一起数，一共是 ${total}！`
    };
  }

  /* ---------- 2. 上册：10 以内加减法 / 未知数 / 连加连减 ---------- */
  function genAddSub10(variant = "mix") {
    const roll = variant === "add" ? 0 : variant === "sub" ? 1 : variant === "chain" ? 2 : randInt(0, 3);
    if (roll === 0) {
      const a = randInt(2, 8);
      const b = randInt(1, 10 - a);
      const ans = a + b;
      return {
        id: nextId("add10"),
        term: "g1s1",
        expr: `${a} + ${b} = ?`,
        prompt: "算一算，释放技能击败怪兽！",
        speak: `${a}加${b}等于几？`,
        visual: { op: "+", a, b },
        choices: makeNumChoices(ans, 1, 12, [-2, -1, 1, 2]),
        answer: ans,
        hint: `从大数 ${Math.max(a, b)} 往后接着数 ${Math.min(a, b)} 个，正好是 ${ans}！`
      };
    }
    if (roll === 1) {
      const a = randInt(5, 10);
      const b = randInt(1, a - 1);
      const ans = a - b;
      return {
        id: nextId("sub10"),
        term: "g1s1",
        expr: `${a} − ${b} = ?`,
        prompt: "算一算减法，释放技能出击！",
        speak: `${a}减${b}等于几？`,
        visual: { op: "-", a, b },
        choices: makeNumChoices(ans, 0, 10, [-2, -1, 1, 2]),
        answer: ans,
        hint: `想加算减：${b} 加 ${ans} 等于 ${a}，所以 ${a} 减 ${b} 等于 ${ans}！`
      };
    }
    if (roll === 2) {
      if (Math.random() < 0.55) {
        const a = randInt(1, 4);
        const b = randInt(1, 4);
        const c = randInt(1, Math.min(4, 10 - a - b));
        const ans = a + b + c;
        return {
          id: nextId("chainadd"),
          term: "g1s1",
          expr: `${a} + ${b} + ${c} = ?`,
          prompt: "【连加挑战】从左往右一步一步算！",
          speak: `${a}加${b}再加${c}等于几？`,
          choices: makeNumChoices(ans, 2, 12, [-2, -1, 1, 2]),
          answer: ans,
          hint: `先算 ${a} + ${b} = ${a + b}，再算 ${a + b} + ${c} = ${ans}！`
        };
      }
      const a = randInt(8, 10);
      const b = randInt(1, 4);
      const c = randInt(1, a - b - 1);
      const ans = a - b - c;
      return {
        id: nextId("chainsub"),
        term: "g1s1",
        expr: `${a} − ${b} − ${c} = ?`,
        prompt: "【连减挑战】从左往右仔细算！",
        speak: `${a}减${b}再减${c}等于几？`,
        choices: makeNumChoices(ans, 0, 10, [-2, -1, 1, 2]),
        answer: ans,
        hint: `先算 ${a} − ${b} = ${a - b}，再算 ${a - b} − ${c} = ${ans}！`
      };
    }
    // 凑十未知加数
    const a = randInt(1, 9);
    const ans = 10 - a;
    return {
      id: nextId("unk10"),
      term: "g1s1",
      expr: `${a} + ( ? ) = 10`,
      prompt: "【凑十好朋友】括号里填几正好等于 10？",
      speak: `${a}加几等于十？`,
      choices: makeNumChoices(ans, 1, 10, [-2, -1, 1, 2]),
      answer: ans,
      hint: `凑十歌记住哦：${a} 和 ${ans} 凑成 10！`
    };
  }

  /* ---------- 3. 上册：数的认识、> < = 比大小 & 11~20 组成 ---------- */
  function genCompareAndTeen(onlyTeen = false) {
    if (onlyTeen || Math.random() < 0.45) {
      const ones = randInt(1, 9);
      const num = 10 + ones;
      if (Math.random() < 0.55) {
        return {
          id: nextId("teen"),
          term: "g1s1",
          expr: `1 个十 + ${ones} 个一 = ?`,
          prompt: `【11~20的认识】1 个十和 ${ones} 个一合起来是多少？`,
          speak: `一个十和${ones}个一合起来是几？`,
          placeVisual: { tens: 1, ones },
          choices: makeNumChoices(num, 10, 20, [-2, -1, 1, 2, -10]),
          answer: num,
          hint: `1 个十是 10，加上 ${ones} 个一就是 ${num}！`
        };
      }
      const nextNum = randInt(11, 19);
      const askAfter = Math.random() < 0.5;
      const ans = askAfter ? nextNum + 1 : nextNum - 1;
      return {
        id: nextId("neighbor"),
        term: "g1s1",
        expr: askAfter ? `${nextNum} 后面相邻的数是 ?` : `${nextNum} 前面相邻的数是 ?`,
        prompt: `【相邻数】与 ${nextNum} 相邻，在它${askAfter ? "后面（大 1）" : "前面（小 1）"}的数是几？`,
        speak: `${nextNum}${askAfter ? "后面" : "前面"}紧挨着的数是几？`,
        choices: makeNumChoices(ans, 9, 20, [-2, -1, 1, 2]),
        answer: ans,
        hint: askAfter ? `${nextNum} 往后数 1 个是 ${ans}！` : `${nextNum} 往前数 1 个是 ${ans}！`
      };
    }
    // > < = 比大小（含算式比大小）
    const a = randInt(3, 8);
    const b = randInt(1, 7);
    const leftVal = a + b;
    const delta = pick([-2, -1, 0, 0, 1, 2]);
    const rightVal = Math.max(1, leftVal + delta);
    const ans = leftVal > rightVal ? ">" : leftVal < rightVal ? "<" : "=";
    return {
      id: nextId("cmp"),
      term: "g1s1",
      expr: `${a} + ${b}  ○  ${rightVal}`,
      prompt: "【比大小】圆圈里应该填 > 、< 还是 = ？",
      speak: `${a}加${b}和${rightVal}比大小，填大于号、小于号还是等于号？`,
      choices: [">", "<", "="],
      answer: ans,
      hint: `先算出左边 ${a} + ${b} = ${leftVal}，再和右边 ${rightVal} 比大小：${leftVal} ${ans} ${rightVal}！`
    };
  }

  /* ---------- 4. 上册：认识立体图形（长方体/正方体/圆柱/球） ---------- */
  const SOLID_BANK = [
    { expr: "⚽ 足球 / 🏀 篮球", prompt: "【立体图形】足球和篮球可以向任意方向滚来滚去，它们是什么立体图形？", speak: "足球和篮球可以到处滚动，它们是什么图形？", choices: ["球", "圆柱", "正方体", "长方体"], answer: "球", hint: "圆滚滚、没有平平的面、能往各个方向滚动的是「球」！" },
    { expr: "🎲 魔方 / 骰子", prompt: "【立体图形】魔方有 6 个完全一样、方方正正的面，它是什么立体图形？", speak: "魔方有六个一样大小的正方形面，它是什么图形？", choices: ["正方体", "长方体", "圆柱", "球"], answer: "正方体", hint: "六个面都一模一样方方正正的叫「正方体」！" },
    { expr: "🥫 易拉罐 / 水杯", prompt: "【立体图形】上下有两个平平的圆面、放倒能滚动，它是什么立体图形？", speak: "易拉罐上下有两个圆圆的底面，放倒能滚动，它是什么图形？", choices: ["圆柱", "球", "正方体", "长方体"], answer: "圆柱", hint: "像柱子一样上下一样粗、有两个圆面的是「圆柱」！" },
    { expr: "📦 牙膏盒 / 课本", prompt: "【立体图形】牙膏盒长长方方的，有 6 个平平的面，它是什么立体图形？", speak: "牙膏盒长长方方的，它是什么立体图形？", choices: ["长方体", "正方体", "圆柱", "球"], answer: "长方体", hint: "长长方方、相对的两个面一样大的是「长方体」！" },
    { expr: "🧱 搭高高积木", prompt: "【立体图形】下面哪种立体图形「最难」稳稳摞在一起搭高塔？", speak: "下面哪种立体图形最容易滚走，很难搭高？", choices: ["球", "正方体", "长方体", "圆柱竖放"], answer: "球", hint: "球没有平平的底面，放上去就会咕噜咕噜滚下来！" },
    { expr: "🥫 + 📦 辨特点", prompt: "【立体图形】既能平平地站稳，又能放倒咕噜噜滚的立体图形是？", speak: "既能站稳又能放倒滚动的是什么图形？", choices: ["圆柱", "正方体", "长方体", "球"], answer: "圆柱", hint: "圆柱竖着放有圆底能站稳，横着放侧面弯弯的能滚动！" }
  ];

  function genSolidShape() {
    const item = pick(SOLID_BANK);
    return { ...item, id: nextId("solid"), term: "g1s1" };
  }

  /* ---------- 5. 上册：看图列式应用题（一共 / 还剩） ---------- */
  function genWordPicture() {
    const themes = [
      { icon: "🍎", unit: "个苹果", verbAdd: "又摘来", verbSub: "吃掉了" },
      { icon: "🐥", unit: "只小鸡", verbAdd: "又跑来", verbSub: "走掉了" },
      { icon: "⭐", unit: "颗星星", verbAdd: "又贴上", verbSub: "送给伙伴" },
      { icon: "🎈", unit: "个气球", verbAdd: "又买来", verbSub: "飞走了" }
    ];
    const t = pick(themes);
    if (Math.random() < 0.52) {
      const a = randInt(3, 7);
      const b = randInt(2, 10 - a);
      const ans = a + b;
      return {
        id: nextId("wp_add"),
        term: "g1s1",
        expr: `${t.icon.repeat(a)}  +  ${t.icon.repeat(b)}`,
        prompt: `【看图列式】原来有 ${a} ${t.unit}，${t.verbAdd} ${b} ${t.unit}，一共有多少？`,
        speak: `原来有${a}${t.unit}，${t.verbAdd}${b}${t.unit}，一共有多少？`,
        choices: [`${a}+${b}=${ans}`, `${a}-${Math.min(a - 1, b)}=${a - Math.min(a - 1, b)}`, `${a}+${b}=${ans + 1}`, `${a}+${b}=${ans - 1}`],
        answer: `${a}+${b}=${ans}`,
        hint: `求「一共有多少」要把两部分合起来，用加法：${a} + ${b} = ${ans}！`
      };
    }
    const a = randInt(6, 10);
    const b = randInt(2, a - 1);
    const ans = a - b;
    return {
      id: nextId("wp_sub"),
      term: "g1s1",
      expr: `一共 ${a} 个 ${t.icon}，${t.verbSub} ${b} 个`,
      prompt: `【看图列式】一共有 ${a} ${t.unit}，${t.verbSub} ${b} ${t.unit}，还剩多少？`,
      speak: `一共有${a}${t.unit}，${t.verbSub}${b}${t.unit}，还剩多少？`,
      choices: [`${a}-${b}=${ans}`, `${a}+${b}=${a + b}`, `${a}-${b}=${ans + 1}`, `${a}-${b}=${Math.max(0, ans - 1)}`],
      answer: `${a}-${b}=${ans}`,
      hint: `求「还剩多少」要从总数里去掉拿走的部分，用减法：${a} − ${b} = ${ans}！`
    };
  }

  /* ---------- 6. 上册八单元：20 以内进位加法（凑十法） ---------- */
  function genMakeTen20() {
    const a = randInt(6, 9);
    const minB = 10 - a + 1;
    const b = randInt(minB, 9);
    const ans = a + b;
    const need = 10 - a;
    const rem = b - need;
    return {
      id: nextId("mk10"),
      term: "g1s1",
      expr: `${a} + ${b} = ?`,
      prompt: "【凑十法进位加】拆小数凑成 10，快速算出答案！",
      speak: `${a}加${b}等于几？用凑十法算一算。`,
      choices: makeNumChoices(ans, 11, 19, [-2, -1, 1, 2]),
      answer: ans,
      hint: `把 ${b} 分成 ${need} 和 ${rem}：先算 ${a} + ${need} = 10，再算 10 + ${rem} = ${ans}！`
    };
  }

  /* ---------- 7. 一下一单元：20 以内退位减法（破十法） ---------- */
  function genBreakTen20() {
    const a = randInt(11, 18);
    const ones = a % 10;
    const b = randInt(ones + 1, 9);
    const ans = a - b;
    const rem10 = 10 - b;
    return {
      id: nextId("bk10"),
      term: "g1s2",
      expr: `${a} − ${b} = ?`,
      prompt: "【一下·破十法】个位不够减，向 10 借一算算看！",
      speak: `${a}减${b}等于几？用破十法算一算。`,
      choices: makeNumChoices(ans, 2, 10, [-2, -1, 1, 2]),
      answer: ans,
      hint: `把 ${a} 分成 10 和 ${ones}：先算 10 − ${b} = ${rem10}，再算 ${rem10} + ${ones} = ${ans}！`
    };
  }

  /* ---------- 8. 一下二单元：分类（一） ---------- */
  const CLASSIFY_GROUPS = [
    { name: "水果", items: ["🍎 苹果", "🍌 香蕉", "🍇 葡萄", "🍉 西瓜", "🍓 草莓", "🍐 鸭梨"] },
    { name: "文具", items: ["✏️ 铅笔", "📏 尺子", "📖 课本", "🎒 书包", "✂️ 剪刀", "🖍️ 蜡笔"] },
    { name: "动物", items: ["🐶 小狗", "🐱 小猫", "🐼 熊猫", "🐰 兔子", "🐘 大象", "🐸 青蛙"] },
    { name: "交通工具", items: ["🚗 汽车", "🚂 火车", "✈️ 飞机", "🚢 轮船", "🚲 自行车", "🚌 公交车"] },
    { name: "服饰", items: ["👕 T恤", "👖 裤子", "🧢 帽子", "👟 运动鞋", "🧣 围巾", "🧤 手套"] }
  ];

  function genClassify() {
    const groups = shuffle(CLASSIFY_GROUPS);
    const mainG = groups[0];
    const oddG = groups[1];
    const three = shuffle(mainG.items).slice(0, 3);
    const odd = pick(oddG.items);
    return {
      id: nextId("cls"),
      term: "g1s2",
      expr: `找出不属于「${mainG.name}」的一项`,
      prompt: `【一下·分类（一）】下面 4 个物品中，哪一个和其他三个不是同一类？`,
      speak: `下面四个物品中，哪一个和其他三个不是同一类？`,
      choices: shuffle([...three, odd]),
      answer: odd,
      hint: `另外三个都是「${mainG.name}」，只有「${odd}」属于「${oddG.name}」！`
    };
  }

  /* ---------- 9. 一下三单元：100 以内数的认识与数位 ---------- */
  function genPlace100() {
    const type = randInt(0, 2);
    if (type === 0) {
      const tens = randInt(2, 9);
      const ones = randInt(1, 9);
      const ans = tens * 10 + ones;
      const swapped = ones * 10 + tens;
      const choiceSet = new Set([ans]);
      if (swapped !== ans) choiceSet.add(swapped);
      for (const c of makeNumChoices(ans, 10, 99, [-10, 10, -1, 1])) {
        if (choiceSet.size < 4) choiceSet.add(c);
      }
      return {
        id: nextId("p100"),
        term: "g1s2",
        expr: `${tens} 个十 + ${ones} 个一 = ?`,
        prompt: `【一下·100以内数位】十位上是 ${tens}，个位上是 ${ones}，这个数是多少？`,
        speak: `十位上是${tens}，个位上是${ones}，这个数是几？`,
        placeVisual: { tens, ones },
        choices: shuffle(Array.from(choiceSet)),
        answer: ans,
        hint: `十位写 ${tens} 表示 ${tens * 10}，个位写 ${ones} 表示 ${ones}，合起来写作 ${ans}！`
      };
    }
    if (type === 1) {
      const tens = randInt(2, 8);
      const num = tens * 10 + 9;
      const ans = num + 1;
      return {
        id: nextId("p100_inc"),
        term: "g1s2",
        expr: `${num} 添上 1 是 ?`,
        prompt: `【一下·拐弯数数】${num} 再往后数 1 个是多少？`,
        speak: `${num}再添上1是多少？`,
        choices: makeNumChoices(ans, 20, 100, [-10, 10, -1, 1, 2]),
        answer: ans,
        hint: `个位 9 添上 1 满十进一，${num} 后面是整十数 ${ans}！`
      };
    }
    // 100以内比大小
    const a = randInt(21, 95);
    let b = randInt(21, 95);
    if (a === b) b = Math.min(99, b + 5);
    const ans = a > b ? ">" : "<";
    return {
      id: nextId("p100_cmp"),
      term: "g1s2",
      expr: `${a}  ○  ${b}`,
      prompt: "【一下·100以内比大小】先比十位，再比个位，圆圈里填哪个符号？",
      speak: `${a}和${b}比大小，应该填大于号、小于号还是等于号？`,
      choices: [">", "<", "="],
      answer: ans,
      hint: `比两位数大小先看十位：${a} 的十位是 ${Math.floor(a / 10)}，${b} 的十位是 ${Math.floor(b / 10)}，所以 ${a} ${ans} ${b}！`
    };
  }

  /* ---------- 10. 一下三单元：整十数加减 & 两位数加减整十数/一位数 ---------- */
  function genTensAddSub(subType = "mix") {
    const roll = subType === "tens" ? 0 : subType === "ones" ? 2 : randInt(0, 2);
    if (roll === 0) {
      // 整十数加减整十数
      if (Math.random() < 0.55) {
        const t1 = randInt(1, 5);
        const t2 = randInt(1, 9 - t1);
        const a = t1 * 10, b = t2 * 10, ans = a + b;
        return {
          id: nextId("tadd"),
          term: "g1s2",
          expr: `${a} + ${b} = ?`,
          prompt: "【一下·整十数加减】把整十数看成几个十来算！",
          speak: `${a}加${b}等于多少？`,
          choices: makeNumChoices(ans, 10, 90, [-20, -10, 10, 20]),
          answer: ans,
          hint: `${t1} 个十加 ${t2} 个十等于 ${t1 + t2} 个十，就是 ${ans}！`
        };
      }
      const t1 = randInt(4, 9);
      const t2 = randInt(1, t1 - 1);
      const a = t1 * 10, b = t2 * 10, ans = a - b;
      return {
        id: nextId("tsub"),
        term: "g1s2",
        expr: `${a} − ${b} = ?`,
        prompt: "【一下·整十数加减】算一算还剩几个十？",
        speak: `${a}减${b}等于多少？`,
        choices: makeNumChoices(ans, 10, 90, [-20, -10, 10, 20]),
        answer: ans,
        hint: `${t1} 个十减 ${t2} 个十等于 ${t1 - t2} 个十，就是 ${ans}！`
      };
    }
    if (roll === 1) {
      // 两位数加减整十数
      const ones = randInt(1, 9);
      if (Math.random() < 0.55) {
        const t1 = randInt(2, 5);
        const t2 = randInt(1, 9 - t1);
        const a = t1 * 10 + ones, b = t2 * 10, ans = a + b;
        return {
          id: nextId("dtadd"),
          term: "g1s2",
          expr: `${a} + ${b} = ?`,
          prompt: "【一下·两位数加整十数】十位加十位，个位不变！",
          speak: `${a}加${b}等于多少？`,
          choices: makeNumChoices(ans, 20, 99, [-10, 10, -1, 1, 20]),
          answer: ans,
          hint: `十位 ${t1 * 10} + ${b} = ${(t1 + t2) * 10}，再加上个位 ${ones} 等于 ${ans}！`
        };
      }
      const t1 = randInt(4, 9);
      const t2 = randInt(1, t1 - 1);
      const a = t1 * 10 + ones, b = t2 * 10, ans = a - b;
      return {
        id: nextId("dtsub"),
        term: "g1s2",
        expr: `${a} − ${b} = ?`,
        prompt: "【一下·两位数减整十数】十位减十位，个位不变！",
        speak: `${a}减${b}等于多少？`,
        choices: makeNumChoices(ans, 10, 99, [-10, 10, -1, 1]),
        answer: ans,
        hint: `十位 ${t1 * 10} − ${b} = ${(t1 - t2) * 10}，再加上个位 ${ones} 等于 ${ans}！`
      };
    }
    // 两位数加减一位数
    const tens = randInt(2, 8);
    if (Math.random() < 0.55) {
      const ones = randInt(1, 7);
      const b = randInt(1, 9 - ones); // 先不进位或偶有进位
      const a = tens * 10 + ones, ans = a + b;
      return {
        id: nextId("d1add"),
        term: "g1s2",
        expr: `${a} + ${b} = ?`,
        prompt: "【一下·两位数加一位数】先把个位相加哦！",
        speak: `${a}加${b}等于多少？`,
        choices: makeNumChoices(ans, 20, 99, [-1, 1, 10, -10, 2]),
        answer: ans,
        hint: `个位 ${ones} + ${b} = ${ones + b}，加上十位 ${tens * 10} 等于 ${ans}！`
      };
    }
    const ones = randInt(3, 9);
    const b = randInt(1, ones - 1);
    const a = tens * 10 + ones, ans = a - b;
    return {
      id: nextId("d1sub"),
      term: "g1s2",
      expr: `${a} − ${b} = ?`,
      prompt: "【一下·两位数减一位数】先把个位相减哦！",
      speak: `${a}减${b}等于多少？`,
      choices: makeNumChoices(ans, 10, 99, [-1, 1, 10, -10, -2]),
      answer: ans,
      hint: `个位 ${ones} − ${b} = ${ones - b}，加上十位 ${tens * 10} 等于 ${ans}！`
    };
  }

  /* ---------- 11. 一下四单元：两位数加减两位数 ---------- */
  function genTwoDigitCalc(op = "mix") {
    const isAdd = op === "add" ? true : op === "sub" ? false : Math.random() < 0.52;
    if (isAdd) {
      const t1 = randInt(1, 5);
      const t2 = randInt(1, 8 - t1);
      const o1 = randInt(1, 6);
      const o2 = randInt(1, 9 - o1);
      const a = t1 * 10 + o1, b = t2 * 10 + o2, ans = a + b;
      return {
        id: nextId("ddadd"),
        term: "g1s2",
        expr: `${a} + ${b} = ?`,
        prompt: "【一下·两位数加两位数】相同数位对齐：个位加个位，十位加十位！",
        speak: `${a}加${b}等于多少？`,
        choices: makeNumChoices(ans, 20, 99, [-10, 10, -1, 1, 2]),
        answer: ans,
        hint: `个位 ${o1}+${o2}=${o1 + o2}，十位 ${t1}+${t2}=${t1 + t2}，合起来是 ${ans}！`
      };
    }
    const t1 = randInt(4, 9);
    const t2 = randInt(1, t1 - 1);
    const o1 = randInt(3, 9);
    const o2 = randInt(1, o1 - 1);
    const a = t1 * 10 + o1, b = t2 * 10 + o2, ans = a - b;
    return {
      id: nextId("ddsub"),
      term: "g1s2",
      expr: `${a} − ${b} = ?`,
      prompt: "【一下·两位数减两位数】相同数位对齐：个位减个位，十位减十位！",
      speak: `${a}减${b}等于多少？`,
      choices: makeNumChoices(ans, 10, 99, [-10, 10, -1, 1, -2]),
      answer: ans,
      hint: `个位 ${o1}−${o2}=${o1 - o2}，十位 ${t1}−${t2}=${t1 - t2}，合起来是 ${ans}！`
    };
  }

  /* ---------- 12. 上册：基数与序数「第几」 + 比高矮/长短/轻重 ---------- */
  const LINEUP_ANIMALS = [
    { emoji: "🐶", name: "小狗" }, { emoji: "🐱", name: "小猫" },
    { emoji: "🐰", name: "小兔" }, { emoji: "🐼", name: "熊猫" },
    { emoji: "🐸", name: "青蛙" }, { emoji: "🐥", name: "小鸡" },
    { emoji: "🦊", name: "狐狸" }, { emoji: "🐵", name: "小猴" }
  ];

  const SCALE_COMPARE_BANK = [
    { expr: "⚖️ 1个🍉 ＝ 3个🍎", prompt: "【比轻重】天平平衡时，1 个西瓜和 3 个苹果一样重，谁更重？", speak: "一个西瓜和三个苹果一样重，西瓜和苹果谁更重？", choices: ["🍉 西瓜更重", "🍎 苹果更重", "一样重", "无法比较"], answer: "🍉 西瓜更重", hint: "要 3 个苹果才能抵上 1 个西瓜，所以 1 个西瓜比 1 个苹果重得多！" },
    { expr: "⚖️ 1只🐶 ＝ 2只🐱", prompt: "【比轻重】跷跷板上 1 只小狗和 2 只小猫一样重，谁更轻？", speak: "一只小狗和两只小猫一样重，谁更轻？", choices: ["🐱 小猫更轻", "🐶 小狗更轻", "一样轻", "无法比较"], answer: "🐱 小猫更轻", hint: "2 只小猫才抵上 1 只小狗，所以 1 只小猫更轻！" },
    { expr: "🦒 身高 vs 🐰 身高 vs 🐘 身高", prompt: "【比高矮】长颈鹿比大象高，大象比小兔高，谁最矮？", speak: "长颈鹿比大象高，大象比小兔高，谁最矮？", choices: ["🐰 小兔最矮", "🐘 大象最矮", "🦒 长颈鹿最矮", "一样高"], answer: "🐰 小兔最矮", hint: "从高到矮排队：长颈鹿 > 大象 > 小兔，所以小兔最矮！" },
    { expr: "📏 绳子比长短", prompt: "【比长短】红绳子绕笔盒 2 圈，蓝绳子绕同一个笔盒 3 圈，哪根绳子更长？", speak: "红绳子绕笔盒两圈，蓝绳子绕同一个笔盒三圈，哪根绳子更长？", choices: ["🔵 蓝绳子更长", "🔴 红绳子更长", "一样长", "无法比较"], answer: "🔵 蓝绳子更长", hint: "绕的圈数越多，说明绳子越长！3 圈比 2 圈多，所以蓝绳子更长！" }
  ];

  function genOrdinalCompare() {
    const roll = randInt(0, 2);
    if (roll < 2) {
      const len = randInt(6, 7);
      const lineup = shuffle(LINEUP_ANIMALS).slice(0, len);
      const fromLeft = Math.random() < 0.6;
      const pos = randInt(2, len - 1); // 1-indexed
      const idx = fromLeft ? pos - 1 : len - pos;
      const target = lineup[idx];
      if (roll === 0) {
        const wrongChoices = shuffle(lineup.filter((a) => a.emoji !== target.emoji)).slice(0, 3);
        return {
          id: nextId("ord_who"),
          term: "g1s1",
          expr: `${fromLeft ? "➡️ 从左数" : "⬅️ 从右数"} 第 ${pos} 只`,
          lineupVisual: lineup.map((a) => a.emoji),
          prompt: `【基数与序数】一共 ${len} 只小动物排队，${fromLeft ? "从左往右" : "从右往左"}数，第 ${pos} 只是谁？`,
          speak: `一共${len}只小动物排队，${fromLeft ? "从左往右" : "从右往左"}数，第${pos}只是谁？`,
          choices: shuffle([target, ...wrongChoices]).map((a) => `${a.emoji} ${a.name}`),
          answer: `${target.emoji} ${target.name}`,
          hint: `${fromLeft ? "从左边第1只" : "从右边第1只"}开始一个个数到第 ${pos} 只，正好是 ${target.emoji} ${target.name}！`
        };
      }
      const ansText = `第 ${pos} 个`;
      const altNums = makeNumChoices(pos, 1, len, [-2, -1, 1, 2]).map((n) => `第 ${n} 个`);
      return {
        id: nextId("ord_pos"),
        term: "g1s1",
        expr: `${target.emoji} ${target.name} 排在第几个？`,
        lineupVisual: lineup.map((a) => a.emoji),
        prompt: `【基数与序数】${fromLeft ? "从左往右" : "从右往左"}数，${target.emoji} ${target.name} 排在第几个？`,
        speak: `${fromLeft ? "从左往右" : "从右往左"}数，${target.name}排在第几个？`,
        choices: shuffle(altNums),
        answer: ansText,
        hint: `伸出小手指${fromLeft ? "从左" : "从右"}开始数 1、2……数到 ${target.emoji} 正好是第 ${pos} 个！`
      };
    }
    const item = pick(SCALE_COMPARE_BANK);
    return { ...item, id: nextId("scale"), term: "g1s1" };
  }

  /* ---------- 13. 一下四单元进阶：两位数进位加 & 退位减 ---------- */
  function genTwoDigitRegroup(op = "mix") {
    const isAdd = op === "add" ? true : op === "sub" ? false : Math.random() < 0.52;
    if (isAdd) {
      if (Math.random() < 0.45) {
        // 两位数加一位数（进位）：如 28 + 5
        const t = randInt(2, 7);
        const o1 = randInt(5, 9);
        const b = randInt(10 - o1, 9);
        const a = t * 10 + o1, ans = a + b;
        return {
          id: nextId("rg_a1"),
          term: "g1s2",
          expr: `${a} + ${b} = ?`,
          prompt: "【一下进阶·进位加法】个位满十记得向十位进 1 哦！",
          speak: `${a}加${b}等于多少？注意个位满十进一。`,
          choices: makeNumChoices(ans, 20, 99, [-10, -1, 1, 10]),
          answer: ans,
          hint: `个位 ${o1}+${b}=${o1 + b}，满十进一，再加上十位 ${t * 10} 等于 ${ans}！`
        };
      }
      // 两位数加两位数（进位）：如 37 + 26
      const t1 = randInt(1, 5);
      const t2 = randInt(1, 7 - t1);
      const o1 = randInt(4, 9);
      const o2 = randInt(10 - o1, 9);
      const a = t1 * 10 + o1, b = t2 * 10 + o2, ans = a + b;
      return {
        id: nextId("rg_a2"),
        term: "g1s2",
        expr: `${a} + ${b} = ?`,
        prompt: "【一下进阶·两位数进位加】个位满十向十位进 1！",
        speak: `${a}加${b}等于多少？`,
        choices: makeNumChoices(ans, 20, 99, [-10, -1, 1, 10]),
        answer: ans,
        hint: `个位 ${o1}+${o2}=${o1 + o2}（写 ${ans % 10} 进 1），十位 ${t1}+${t2}+1=${Math.floor(ans / 10)}，等于 ${ans}！`
      };
    }
    if (Math.random() < 0.45) {
      // 两位数减一位数（退位）：如 43 - 6
      const t = randInt(2, 9);
      const o1 = randInt(1, 7);
      const b = randInt(o1 + 1, 9);
      const a = t * 10 + o1, ans = a - b;
      return {
        id: nextId("rg_s1"),
        term: "g1s2",
        expr: `${a} − ${b} = ?`,
        prompt: "【一下进阶·退位减法】个位不够减，向十位借 1 当 10！",
        speak: `${a}减${b}等于多少？注意退位。`,
        choices: makeNumChoices(ans, 10, 95, [-10, -1, 1, 10]),
        answer: ans,
        hint: `个位 ${o1} 不够减 ${b}，借 1 个十变成 ${10 + o1}−${b}=${10 + o1 - b}，十位剩 ${t - 1}，等于 ${ans}！`
      };
    }
    // 两位数减两位数（退位）：如 52 - 18
    const t1 = randInt(4, 9);
    const t2 = randInt(1, t1 - 2);
    const o1 = randInt(1, 7);
    const o2 = randInt(o1 + 1, 9);
    const a = t1 * 10 + o1, b = t2 * 10 + o2, ans = a - b;
    return {
      id: nextId("rg_s2"),
      term: "g1s2",
      expr: `${a} − ${b} = ?`,
      prompt: "【一下进阶·两位数退位减】个位不够减，向十位借 1 当 10！",
      speak: `${a}减${b}等于多少？`,
      choices: makeNumChoices(ans, 10, 90, [-10, -1, 1, 10]),
      answer: ans,
      hint: `个位 ${10 + o1}−${o2}=${10 + o1 - o2}，十位 ${t1} 借走 1 剩 ${t1 - 1}，${t1 - 1}−${t2}=${Math.floor(ans / 10)}，等于 ${ans}！`
    };
  }

  /* ---------- 14. 生活数学：认识钟表（整时 & 半时 & 过1小时） ---------- */
  function genClockTime() {
    const hour = randInt(1, 12);
    const roll = randInt(0, 2);
    if (roll === 0) {
      // 整时
      const ans = `${hour}时`;
      const alt = shuffle([
        `${(hour % 12) + 1}时`,
        `${hour === 1 ? 12 : hour - 1}时`,
        `${hour}时半`,
        `12时`
      ].filter((x) => x !== ans)).slice(0, 3);
      return {
        id: nextId("clk_full"),
        term: "g1s1",
        expr: "钟面上现在是几时？",
        clockVisual: { hour, minute: 0 },
        prompt: "【认识钟表】蓝长分针指向 12，红短时针指向几，就是几时整！",
        speak: "看一看钟面，现在是几时？",
        choices: shuffle([ans, ...alt]),
        answer: ans,
        hint: `长分针正好指着 12，短时针指着 ${hour}，所以现在是 ${hour} 时整（${hour}:00）！`
      };
    }
    if (roll === 1) {
      // 半时
      const ans = `${hour}时半`;
      const nextH = (hour % 12) + 1;
      const alt = shuffle([
        `${hour}时`,
        `${nextH}时半`,
        `${nextH}时`,
        `6时`
      ].filter((x) => x !== ans)).slice(0, 3);
      return {
        id: nextId("clk_half"),
        term: "g1s1",
        expr: "钟面上现在是几时半？",
        clockVisual: { hour, minute: 30 },
        prompt: "【认识钟表】蓝长分针指向 6 表示半时，看看红短时针刚走过数字几？",
        speak: "分针指向6，看一看钟面现在是几时半？",
        choices: shuffle([ans, ...alt]),
        answer: ans,
        hint: `分针指着 6 是半时，时针走过 ${hour} 在 ${hour} 和 ${nextH} 中间，所以是 ${hour} 时半（${hour}:30）！`
      };
    }
    // 过 1 小时是几时
    const afterH = (hour % 12) + 1;
    const ans = `${afterH}时`;
    const alt = shuffle([
      `${hour}时`,
      `${(afterH % 12) + 1}时`,
      `${hour === 1 ? 12 : hour - 1}时`
    ].filter((x) => x !== ans)).slice(0, 3);
    return {
      id: nextId("clk_next"),
      term: "g1s1",
      expr: `再过 1 小时是几时？`,
      clockVisual: { hour, minute: 0 },
      prompt: `【认识钟表】现在是 ${hour} 时，再过 1 小时是几时？`,
      speak: `现在钟面上是${hour}时，再过一小时是几时？`,
      choices: shuffle([ans, ...alt]),
      answer: ans,
      hint: `现在是 ${hour} 时，时针再往前走 1 大格就是 ${afterH} 时！`
    };
  }

  /* ---------- 15. 生活数学：认识人民币（元角分换算 & 购物找零） ---------- */
  function genRmbMoney() {
    const roll = randInt(0, 2);
    if (roll === 0) {
      // 元角换算：X 元 Y 角 = ? 角
      const yuan = randInt(1, 5);
      const jiao = randInt(1, 9);
      const ans = `${yuan * 10 + jiao}角`;
      const numOpts = makeNumChoices(yuan * 10 + jiao, 10, 99, [-10, 10, -1, 1]).map((n) => `${n}角`);
      return {
        id: nextId("rmb_conv"),
        term: "g1s2",
        expr: `${yuan}元${jiao}角 ＝ ( ? ) 角`,
        moneyVisual: [
          ...Array.from({ length: yuan }, () => ({ label: "1元", kind: "yuan" })),
          { label: `${jiao}角`, kind: "jiao" }
        ],
        prompt: `【认识人民币】1 元 = 10 角，${yuan} 元 ${jiao} 角一共是多少角？`,
        speak: `1元等于10角，${yuan}元${jiao}角一共是多少角？`,
        choices: shuffle(numOpts),
        answer: ans,
        hint: `${yuan} 元是 ${yuan * 10} 角，加上 ${jiao} 角就是 ${yuan * 10 + jiao} 角！`
      };
    }
    if (roll === 1) {
      // 角换算元角：15 角 = 1 元 5 角
      const yuan = randInt(1, 4);
      const jiao = randInt(1, 9);
      const totalJiao = yuan * 10 + jiao;
      const ans = `${yuan}元${jiao}角`;
      const alt = [
        `${yuan + 1}元${jiao}角`,
        `${jiao}元${yuan}角`,
        `${yuan}元${Math.max(1, (jiao % 9) + 1)}角`
      ].filter((x) => x !== ans);
      while (alt.length < 3) alt.push(`${yuan + 2}元${jiao}角`);
      return {
        id: nextId("rmb_split"),
        term: "g1s2",
        expr: `${totalJiao}角 ＝ ?`,
        moneyVisual: [{ label: `${totalJiao}角`, kind: "jiao" }],
        prompt: `【认识人民币】满 10 角换成 1 元，${totalJiao} 角等于几元几角？`,
        speak: `${totalJiao}角等于几元几角？`,
        choices: shuffle([ans, ...alt.slice(0, 3)]),
        answer: ans,
        hint: `把 ${totalJiao} 角分成 ${yuan * 10} 角和 ${jiao} 角，${yuan * 10} 角 = ${yuan} 元，合起来是 ${ans}！`
      };
    }
    // 小小收银员：购物找零
    const goods = shuffle([
      { icon: "✏️", name: "铅笔", price: randInt(2, 4) },
      { icon: "📓", name: "本子", price: randInt(3, 5) },
      { icon: "🍦", name: "雪糕", price: randInt(2, 5) },
      { icon: "🎈", name: "气球", price: randInt(1, 4) },
      { icon: "🧸", name: "挂件", price: randInt(4, 6) }
    ]);
    const g1 = goods[0], g2 = goods[1];
    const cost = g1.price + g2.price;
    const pay = cost <= 10 ? 10 : 20;
    const change = pay - cost;
    const ans = `${change}元`;
    const opts = makeNumChoices(change, 0, pay, [-2, -1, 1, 2]).map((n) => `${n}元`);
    return {
      id: nextId("rmb_shop"),
      term: "g1s2",
      expr: `${g1.icon}${g1.price}元 + ${g2.icon}${g2.price}元，付${pay}元找回？`,
      moneyVisual: [{ label: `付 ${pay}元`, kind: "bill" }, { label: `共花 ${cost}元`, kind: "cost" }],
      prompt: `【小小收银员】买${g1.name}（${g1.price}元）和${g2.name}（${g2.price}元），付 ${pay} 元应找回几元？`,
      speak: `买${g1.name}${g1.price}元和${g2.name}${g2.price}元，付${pay}元应找回几元？`,
      choices: shuffle(opts),
      answer: ans,
      hint: `先算一共花了 ${g1.price}+${g2.price}=${cost} 元，再算 ${pay}−${cost}=${change} 元！`
    };
  }

  /* ---------- 统一按专题批量生成不重复题目 ---------- */
  function generate(topic = "add_sub_10", count = 4) {
    const items = [];
    const seenExpr = new Set();
    let guard = 0;

    const makeOne = () => {
      switch (topic) {
        case "split_compose": return genSplitCompose();
        case "add_10": return genAddSub10("add");
        case "sub_10": return genAddSub10("sub");
        case "chain_10": return genAddSub10("chain");
        case "add_sub_10": return genAddSub10("mix");
        case "compare_num": return genCompareAndTeen(false);
        case "ordinal_compare": return genOrdinalCompare();
        case "s1_compare_ord": return pick([genOrdinalCompare, () => genCompareAndTeen(false)])();
        case "teen_11_20": return genCompareAndTeen(true);
        case "clock_time": return genClockTime();
        case "teen_and_clock": return pick([() => genCompareAndTeen(true), genClockTime])();
        case "solid_shapes": return genSolidShape();
        case "word_picture": return genWordPicture();
        case "make_ten_20": return genMakeTen20();
        case "g1s1_mix": return pick([genSplitCompose, genOrdinalCompare, () => genAddSub10("mix"), genClockTime, genWordPicture, genMakeTen20])();
        case "break_ten_20": return genBreakTen20();
        case "classify_items": return genClassify();
        case "place_100": return genPlace100();
        case "tens_only": return genTensAddSub("tens");
        case "tens_add_sub": return genTensAddSub("mix");
        case "two_digit_add": return Math.random() < 0.5 ? genTwoDigitCalc("add") : genTwoDigitRegroup("add");
        case "two_digit_sub": return Math.random() < 0.5 ? genTwoDigitCalc("sub") : genTwoDigitRegroup("sub");
        case "two_digit_regroup": return genTwoDigitRegroup("mix");
        case "two_digit_calc": return pick([() => genTwoDigitCalc("mix"), () => genTwoDigitRegroup("mix")])();
        case "rmb_money": return genRmbMoney();
        case "g1s2_mix": return pick([genBreakTen20, genClassify, genPlace100, () => genTensAddSub("mix"), () => genTwoDigitRegroup("mix"), genRmbMoney])();
        case "all_mix": return pick([genSplitCompose, genOrdinalCompare, genClockTime, genMakeTen20, genBreakTen20, genPlace100, () => genTwoDigitRegroup("mix"), genRmbMoney])();
        default: return genAddSub10("mix");
      }
    };

    while (items.length < count && guard < 48) {
      const q = makeOne();
      if (!seenExpr.has(q.expr)) {
        seenExpr.add(q.expr);
        items.push({ mode: "math_fight", q });
      }
      guard += 1;
    }
    return items;
  }

  return { generate };
})();
