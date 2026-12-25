(function (root) {
  'use strict';

  var DB = root.PFO_DATA || {};
  var STORAGE_KEY = 'pfo_state_v1';

  function defaultState() {
    return {
      version: 1,
      profile: {
        name: '', sex: 'male', age: null, height: null, weight: null,
        goal: 'general', daysPerWeek: 3, experience: 'beginner', equipment: 'gym',
        budget: 25, onboarded: false
      },
      planStart: null,
      ui: { theme: 'dark' },
      daily: {},
      body: [],
      workouts: [],
      activeWorkout: null,
      srs: { cards: {}, favorites: {}, mistakes: {}, answered: 0, correct: 0 },
      course: {},
      diet: { scene: 'canteen', budget: 25 },
      bookmarks: { exercises: {} },
      settings: { lastBackup: null }
    };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function mergeDeep(base, patch) {
    if (Array.isArray(base) || Array.isArray(patch)) return patch === undefined ? base : patch;
    if (typeof base !== 'object' || base === null || typeof patch !== 'object' || patch === null) {
      return patch === undefined ? base : patch;
    }
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(patch).forEach(function (k) {
      out[k] = (k in base) ? mergeDeep(base[k], patch[k]) : patch[k];
    });
    return out;
  }

  var state = defaultState();

  function loadState() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        state = mergeDeep(defaultState(), parsed);
      } else {
        state = defaultState();
      }
    } catch (e) {
      state = defaultState();
    }
    return state;
  }

  function getState() { return state; }
  function setState(next) { state = next; save(); return state; }
  function save() {
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* storage unavailable: app still works in-memory */ }
  }
  function resetState() { state = defaultState(); save(); return state; }

  function exportState() {
    return JSON.stringify({ app: 'Personal Fitness OS', version: 1, exportedAt: new Date().toISOString(), state: state }, null, 2);
  }

  function importState(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return { ok: false, error: '不是有效的 JSON 文件' }; }
    var incoming = parsed && parsed.app === 'Personal Fitness OS' && parsed.state ? parsed.state : (parsed && parsed.profile ? parsed : null);
    if (!incoming || typeof incoming !== 'object' || !incoming.profile) return { ok: false, error: '文件结构不符合 Personal Fitness OS 备份格式' };
    state = mergeDeep(defaultState(), incoming);
    save();
    return { ok: true, state: state };
  }

  function num(v) {
    if (v === '' || v === null || v === undefined) return null;
    var n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function round(n, d) {
    if (n === null || n === undefined || !Number.isFinite(n)) return null;
    var p = Math.pow(10, d === undefined ? 1 : d);
    return Math.round(n * p) / p;
  }

  function dateKey(d) {
    var x = d ? new Date(d) : new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function parseKey(k) {
    if (!k) return null;
    var p = String(k).split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function startOfDay(d) {
    var x = new Date(d || new Date());
    return new Date(x.getFullYear(), x.getMonth(), x.getDate());
  }
  function daysBetween(a, b) {
    return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
  }
  function addDays(d, n) {
    var x = new Date(d || new Date());
    x.setDate(x.getDate() + n);
    return x;
  }
  function startOfWeek(d) {
    var x = startOfDay(d || new Date());
    var wd = x.getDay();
    var diff = wd === 0 ? -6 : 1 - wd;
    return addDays(x, diff);
  }
  var WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function weekdayLabel(d) { return WEEKDAYS[new Date(d || new Date()).getDay()]; }

  /* ---------- calculations ---------- */
  function calcBMI(weightKg, heightCm) {
    var w = num(weightKg), h = num(heightCm);
    if (!w || !h || w <= 0 || h <= 0) return null;
    var bmi = w / Math.pow(h / 100, 2);
    var cat;
    if (bmi < 18.5) cat = '偏瘦（WHO 标准）';
    else if (bmi < 25) cat = '正常范围（WHO 标准）';
    else if (bmi < 30) cat = '超重（WHO 标准）';
    else cat = '肥胖（WHO 标准）';
    return { bmi: round(bmi, 1), category: cat, note: 'BMI = 体重(kg) / 身高(m)²，仅用于筛查，不区分肌肉与脂肪。' };
  }

  function calcBMR(p) {
    var weight = num(p.weight), height = num(p.height), age = num(p.age);
    if (!weight || !height || !age || !p.sex) return null;
    var base = 10 * weight + 6.25 * height - 5 * age;
    var bmr = p.sex === 'female' ? base - 161 : base + 5;
    if (bmr <= 0) return null;
    return { bmr: Math.round(bmr), formula: 'Mifflin-St Jeor (1990)', note: '估算值，个体误差约 ±10–15%，需用实际体重趋势校准。' };
  }

  var ACTIVITY_FACTORS = [
    { key: 'sedentary', label: '久坐（几乎不运动）', factor: 1.2 },
    { key: 'light', label: '轻度活动（每周 1–2 次运动）', factor: 1.375 },
    { key: 'moderate', label: '中等活动（每周 3–4 次运动）', factor: 1.55 },
    { key: 'high', label: '高活动（每周 5–6 次运动）', factor: 1.725 },
    { key: 'veryhigh', label: '很高（体力劳动或每天高强度训练）', factor: 1.9 }
  ];

  function activityFactorForProfile(p) {
    var d = num(p.daysPerWeek) || 0;
    if (d <= 1) return 1.2;
    if (d === 2) return 1.375;
    if (d === 3) return 1.45;
    return 1.55;
  }

  function calcTDEE(bmr, factor) {
    var f = num(factor);
    if (!bmr || !f) return null;
    return { tdee: Math.round(bmr * f), note: 'TDEE = BMR × 活动系数；只是估算起点，个体差异明显。' };
  }

  function proteinTargetForWeight(weight, goal) {
    var w = num(weight);
    if (!w || w <= 0) return null;
    var midFactor = goal === 'cut' ? 1.8 : (goal === 'muscle' ? 1.6 : 1.5);
    return { low: Math.round(w * 1.4), mid: Math.round(w * midFactor), high: Math.round(w * 2.0) };
  }

  function profileTargets(p) {
    p = p || state.profile;
    var bmi = calcBMI(p.weight, p.height);
    var bmr = calcBMR(p);
    var factor = activityFactorForProfile(p);
    var tdee = bmr ? Math.round(bmr.bmr * factor) : null;
    var kcalTarget = null, kcalNote = '';
    if (tdee) {
      if (p.goal === 'cut') { kcalTarget = Math.max(1200, Math.round(tdee * 0.85)); kcalNote = '减脂：TDEE 约 −15%（不低于 1200 kcal）'; }
      else if (p.goal === 'muscle') { kcalTarget = tdee + 200; kcalNote = '增肌：TDEE 约 +200 kcal'; }
      else { kcalTarget = tdee; kcalNote = '一般健康：按 TDEE 维持'; }
    }
    var prot = proteinTargetForWeight(p.weight, p.goal);
    return { bmi: bmi, bmr: bmr, tdee: tdee, kcalTarget: kcalTarget, kcalNote: kcalNote, protein: prot, factor: factor };
  }

  function calcEpley1RM(weight, reps) {
    var w = num(weight), r = num(reps);
    if (!w || !r || w <= 0 || r < 1) return null;
    var value = w * (1 + r / 30);
    var reliable = r <= 10;
    return { value: round(value, 1), reliable: reliable, note: reliable ? 'Epley 公式：重量 × (1 + 次数 / 30)，适用于约 1–10 次；仅用于估算趋势，不是实测 1RM。' : '次数超过 10 次时 Epley 公式误差明显增大，结果仅供参考，不建议作为训练重量依据。' };
  }

  /* ---------- plan ---------- */
  function getSchedule(profile) {
    var p = profile || state.profile;
    var key = String(p.daysPerWeek || 3);
    var schedules = (DB.plan && DB.plan.schedules) || {};
    return schedules[key] || schedules['3'];
  }
  function planWeekIndex(planStart, now) {
    if (!planStart) return 1;
    var start = parseKey(planStart);
    var days = daysBetween(start, now || new Date());
    return Math.min(12, Math.max(1, Math.floor(days / 7) + 1));
  }
  function getWeekInfo(planStart, now) {
    var wk = planWeekIndex(planStart, now);
    var weeks = (DB.plan && DB.plan.weeks) || [];
    return weeks[wk - 1] || weeks[0] || null;
  }
  function isStrengthExercise(ex) {
    return ['plank', 'crunch', 'leg_raise', 'twist', 'dead_bug', 'cardio'].indexOf(ex.pattern) === -1;
  }
  function pickHomeExercise(ex) {
    if (!ex || ex.cat === 'bodyweight' || ex.cat === 'dumbbell') return ex;
    var all = DB.exercises || [];
    var byPrimary = all.filter(function (x) {
      return x.id !== ex.id && (x.cat === 'dumbbell' || x.cat === 'bodyweight') &&
        x.primary.some(function (m) { return ex.primary.indexOf(m) !== -1; });
    }).sort(function (a, b) { return (a.cat === 'dumbbell' ? 0 : 1) - (b.cat === 'dumbbell' ? 0 : 1) || a.diff - b.diff; });
    if (byPrimary.length) return byPrimary[0];
    var byPattern = all.filter(function (x) {
      return x.id !== ex.id && (x.cat === 'dumbbell' || x.cat === 'bodyweight') && x.pattern === ex.pattern;
    }).sort(function (a, b) { return a.diff - b.diff; });
    return byPattern[0] || ex;
  }

  function buildSession(day, week, profile) {
    var p = profile || state.profile;
    var items = (day.items || []).map(function (it) {
      var ex = DB.exById[it.id];
      if (!ex) return null;
      var replacedFrom = null;
      if (p.equipment === 'home') {
        var home = pickHomeExercise(ex);
        if (home && home.id !== ex.id) { replacedFrom = ex.zh; ex = home; }
      }
      var sets = it.sets, reps = it.reps, rir = it.rir || '2–3';
      if (week <= 2 || week === 12) {
        sets = Math.max(2, sets - 1);
        rir = '3–4';
      } else if (week >= 5 && week <= 8 && isStrengthExercise(ex)) {
        sets = Math.min(4, sets + 1);
      } else if (week >= 9 && week <= 11 && isStrengthExercise(ex)) {
        sets = Math.min(4, sets + 1);
        if (ex.diff >= 2 && String(reps).indexOf('/') === -1 && parseInt(reps, 10) <= 12) reps = '6–10';
        rir = '1–2';
      }
      return {
        exId: ex.id, ex: ex, targetSets: sets, reps: reps, rir: rir, rest: it.rest,
        replacedFrom: replacedFrom, name: ex.zh, en: ex.en
      };
    }).filter(Boolean);
    var minutes = 8;
    items.forEach(function (it) {
      var work = it.ex.pattern === 'plank' ? 0.6 : 0.75;
      minutes += it.targetSets * (work + it.rest / 60);
    });
    return {
      dayKey: day.key, name: day.name, focus: day.focus, weekday: day.weekday, week: week,
      items: items, estMinutes: Math.round(minutes)
    };
  }

  function getTodayTraining(profile, planStart, now) {
    var p = profile || state.profile;
    var d = now || new Date();
    var schedule = getSchedule(p);
    var week = planWeekIndex(planStart, d);
    var wd = d.getDay();
    var todayDay = null, nextDay = null, nextOffset = null;
    schedule.days.forEach(function (day) {
      var dayNum = WEEKDAYS.indexOf(day.weekday);
      if (dayNum === wd) todayDay = day;
    });
    var todayNumber = wd;
    for (var i = 1; i <= 7; i++) {
      var probe = (todayNumber + i) % 7;
      for (var j = 0; j < schedule.days.length; j++) {
        if (WEEKDAYS.indexOf(schedule.days[j].weekday) === probe) {
          nextDay = schedule.days[j]; nextOffset = i; break;
        }
      }
      if (nextDay) break;
    }
    var nextWeek = week;
    if (nextOffset && (wd + nextOffset) >= 7) nextWeek = Math.min(12, week + 1);
    var nextDate = addDays(d, nextOffset || 0);
    return {
      isRest: !todayDay,
      week: week,
      schedule: schedule,
      session: todayDay ? buildSession(todayDay, week, p) : null,
      next: nextDay ? { day: nextDay, session: buildSession(nextDay, nextWeek, p), offset: nextOffset, date: dateKey(nextDate), weekday: WEEKDAYS[nextDate.getDay()], week: nextWeek } : null
    };
  }

  function getWeekCompletion(workouts, now) {
    var start = startOfWeek(now), end = addDays(start, 7);
    var days = [];
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i);
      var key = dateKey(d);
      var done = (workouts || []).filter(function (w) { return w.date === key; }).length;
      days.push({ key: key, wd: WEEKDAYS[d.getDay()].replace('周', ''), isToday: dateKey(now) === key, done: done > 0, count: done });
    }
    return days;
  }

  function lastExerciseRecord(workouts, exId, excludeId) {
    var list = (workouts || []).filter(function (w) {
      if (excludeId && w.id === excludeId) return false;
      return (w.items || []).some(function (it) { return it.exId === exId && (it.sets || []).some(function (s) { return s.done; }); });
    });
    if (!list.length) return null;
    list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || String(b.finishedAt || '').localeCompare(String(a.finishedAt || '')); });
    var w = list[0];
    var item = w.items.filter(function (it) { return it.exId === exId; })[0];
    var sets = (item.sets || []).filter(function (s) { return s.done; });
    return { date: w.date, sets: sets, summary: sets.map(function (s) { return (s.weight ? s.weight + 'kg × ' : '') + (s.reps || '?') + (s.weight ? '' : ' 次'); }).join('，') };
  }

  /* ---------- diet solver ---------- */
  function solveDiet(scene, budget, kcalTarget, proteinTarget, foods) {
    var foodsList = foods || DB.foods || [];
    var b = num(budget), kt = num(kcalTarget), pt = num(proteinTarget);
    if (!kt || !pt) return { ok: false, reason: 'missing_targets', message: '缺少热量或蛋白质目标：请先在“我的数据”填写身高、体重等基础信息。' };
    if (b === null || b <= 0) return { ok: false, reason: 'missing_budget', message: '请输入有效的每日预算。' };
    var pool = foodsList.filter(function (f) { return f.scenes.indexOf(scene) !== -1; });
    if (!pool.length) return { ok: false, reason: 'no_foods', message: '当前场景没有可用食物。' };

    function score(s) {
      var pd = Math.max(0, pt - s.protein) / pt;
      var kd = Math.max(0, kt - s.kcal) / kt;
      var ko = Math.max(0, s.kcal - kt * 1.15) / kt;
      var penalty = pd * 22 + kd * 46 + ko * 22;
      if (s.slots.breakfast === 0) penalty += 2.5;
      if (s.slots.lunch + s.slots.dinner === 0) penalty += 4;
      if (s.distinct < 3) penalty += (3 - s.distinct) * 1.8;
      var bonus = Math.min(s.protein, pt) * 0.008 - s.cost * 0.008;
      return bonus - penalty;
    }
    function sig(s) {
      return Object.keys(s.counts).sort().map(function (k) { return k + ':' + s.counts[k]; }).join('|');
    }
    function addFood(s, f) {
      var counts = Object.assign({}, s.counts);
      counts[f.id] = (counts[f.id] || 0) + 1;
      var slots = { breakfast: s.slots.breakfast, lunch: s.slots.lunch, dinner: s.slots.dinner };
      (f.slots || []).forEach(function (sl) { if (sl in slots) slots[sl] += 1; });
      return {
        counts: counts, cost: s.cost + f.price, kcal: s.kcal + f.kcal, protein: s.protein + f.protein,
        carbs: s.carbs + f.carbs, fat: s.fat + f.fat, slots: slots, distinct: Object.keys(counts).length
      };
    }
    function adequate(s) {
      return s.protein >= pt * 0.9 && s.kcal >= kt * 0.88 && s.kcal <= kt * 1.15;
    }
    function dpFor(lam, cap) {
      var units = Math.floor(cap * 2 + 1e-6);
      var dp = new Array(units + 1).fill(null);
      dp[0] = { value: 0, cost: 0, kcal: 0, protein: 0, carbs: 0, fat: 0, counts: {}, slots: { breakfast: 0, lunch: 0, dinner: 0 }, distinct: 0 };
      pool.forEach(function (f) {
        var cu = Math.round(f.price * 2);
        if (cu > units) return;
        for (var rep = 0; rep < 3; rep++) {
          for (var c = units; c >= cu; c--) {
            var prev = dp[c - cu];
            if (!prev) continue;
            var val = prev.value + lam * f.protein + (1 - lam) * (f.kcal / 20);
            if (!dp[c] || val > dp[c].value + 1e-9) {
              var counts = Object.assign({}, prev.counts);
              counts[f.id] = (counts[f.id] || 0) + 1;
              var slots = Object.assign({}, prev.slots);
              (f.slots || []).forEach(function (sl) { if (sl in slots) slots[sl]++; });
              dp[c] = { value: val, cost: prev.cost + f.price, kcal: prev.kcal + f.kcal, protein: prev.protein + f.protein, carbs: prev.carbs + f.carbs, fat: prev.fat + f.fat, counts: counts, slots: slots, distinct: Object.keys(counts).length };
            }
          }
        }
      });
      var bestDp = null;
      dp.forEach(function (s) { if (s && s.kcal > 0) { s.score = score(s); if (!bestDp || s.score > bestDp.score) bestDp = s; } });
      return bestDp;
    }
    function planFor(cap) {
      var candidates = [];
      var beam = [{ counts: {}, cost: 0, kcal: 0, protein: 0, carbs: 0, fat: 0, slots: { breakfast: 0, lunch: 0, dinner: 0 }, distinct: 0 }];
      for (var step = 0; step < 12; step++) {
        var next = [], seen = {};
        beam.forEach(function (s) {
          pool.forEach(function (f) {
            if ((s.counts[f.id] || 0) >= 3) return;
            if (s.cost + f.price > cap + 0.01) return;
            var ns = addFood(s, f);
            var key = sig(ns);
            if (seen[key]) return;
            seen[key] = 1;
            ns.score = score(ns);
            next.push(ns);
          });
        });
        if (!next.length) break;
        next.sort(function (a, c) { return c.score - a.score; });
        beam = next.slice(0, 100);
      }
      var bb = beam.filter(function (s) { return s.kcal > 0 && s.cost <= cap + 0.01; }).sort(function (a, c) { return c.score - a.score; })[0];
      if (bb) candidates.push(bb);
      [0.05, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96].forEach(function (lam) {
        var d = dpFor(lam, cap);
        if (d) candidates.push(d);
      });
      candidates.sort(function (a, c) { return c.score - a.score; });
      return candidates[0] || null;
    }
    var best = planFor(b);
    if (!best) return { ok: false, reason: 'no_solution', message: '在给定预算下无法组合出可行方案。' };
    var okPlan = adequate(best);
    var minBudget = null;
    if (!okPlan) {
      var lo = Math.ceil(b), hi = Math.max(lo + 4, Math.ceil(b * 1.5));
      var hiPlan = null;
      for (var tries = 0; tries < 6; tries++) {
        hiPlan = planFor(hi);
        if (hiPlan && adequate(hiPlan)) break;
        hi = Math.ceil(hi * 1.5);
        if (hi > 150) break;
      }
      if (hiPlan && adequate(hiPlan)) {
        var L = lo, H = hi;
        while (L < H) {
          var mid = Math.floor((L + H) / 2);
          var mp = planFor(mid);
          if (mp && adequate(mp)) H = mid; else L = mid + 1;
        }
        minBudget = L;
      }
    }
    var items = Object.keys(best.counts).map(function (id) {
      var f = pool.filter(function (x) { return x.id === id; })[0];
      return { food: f, count: best.counts[id], subtotal: round(f.price * best.counts[id], 1), kcal: Math.round(f.kcal * best.counts[id]), protein: round(f.protein * best.counts[id], 1) };
    }).sort(function (a, c) { return c.protein - a.protein; });
    var warnings = [];
    if (!okPlan) {
      var budgetHint = minBudget ? '要让该场景同时接近热量与蛋白目标，预算至少约需 ¥' + minBudget + '。' : '即使提高预算，该场景的食物库也难以同时满足目标，建议改用“混合版”或增加食物种类。';
      warnings.push('预算不足：当前组合约 ' + Math.round(best.kcal) + ' kcal（目标 ' + kt + ' 的 ' + Math.round(best.kcal / kt * 100) + '%）、蛋白质 ' + round(best.protein, 0) + ' g（目标 ' + pt + ' g 的 ' + Math.round(best.protein / pt * 100) + '%）。这不是一份达标方案，不建议长期按此执行。' + budgetHint);
    }
    if (best.protein < pt * 0.9 && !okPlan) warnings.push('蛋白质偏低：优先增加鸡蛋、豆腐/豆干、牛奶/无糖豆浆、鸡胸或即食鸡胸，减少低蛋白高油菜品。');
    if (best.kcal < kt * 0.85 && !okPlan) warnings.push('热量偏低：增加米饭、馒头、红薯、燕麦等主食；极端低热量会影响训练恢复与基本营养。');
    if (best.kcal > kt * 1.15) warnings.push('方案总热量超出目标 15% 以上，可减少一份主食或油炸/重油菜品。');
    if (b < 10) warnings.push('每日预算低于 ¥10 很难同时满足成年人的基本蛋白与热量需求，不建议长期维持。');
    return {
      ok: true, adequate: okPlan, minBudget: minBudget, scene: scene, budget: b, cost: round(best.cost, 1), remaining: round(b - best.cost, 1),
      kcal: Math.round(best.kcal), protein: round(best.protein, 1), carbs: round(best.carbs, 1), fat: round(best.fat, 1),
      proteinPerYuan: round(best.protein / Math.max(0.01, best.cost), 1),
      targets: { kcal: kt, protein: pt }, warnings: warnings, items: items,
      coverage: { breakfast: best.slots.breakfast > 0, lunch: best.slots.lunch > 0, dinner: best.slots.dinner > 0 }
    };
  }

  /* ---------- flashcards & SRS ---------- */
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededShuffle(arr, seed) {
    var a = arr.slice(), s = seed || 1;
    for (var i = a.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      var j = s % (i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function makeChoice(card, correct, distractors, seedKey) {
    var opts = [correct].concat(distractors);
    var unique = [];
    opts.forEach(function (o) { if (unique.indexOf(o) === -1) unique.push(o); });
    while (unique.length < 4 && distractors.length) {
      for (var i = 0; i < distractors.length && unique.length < 4; i++) {
        var cand = distractors[i] + '（干扰项）';
        if (unique.indexOf(cand) === -1) unique.push(cand);
      }
      break;
    }
    var shuffled = seededShuffle(unique, hashStr(seedKey));
    card.options = shuffled;
    card.answer = shuffled.indexOf(correct);
    return card;
  }

  function buildCards() {
    var cards = [];
    var muscles = DB.muscles || [];
    var exercises = DB.exercises || [];
    var machines = DB.machines || [];
    var foods = DB.foods || [];
    var courses = (DB.courses && DB.courses.chapters) || [];
    var extra = (DB.cardsExtra && DB.cardsExtra.cards) || [];

    muscles.forEach(function (m, idx) {
      var others = muscles.filter(function (x) { return x.id !== m.id; });
      var dNames = seededShuffle(others, hashStr('fn' + m.id)).slice(0, 3).map(function (x) { return x.zh; });
      var c1 = { id: 'muscle_fn_' + m.id, deck: '肌肉功能', kind: '肌肉识别', q: '哪块肌肉的主要功能是：' + m.function };
      c1.explain = m.zh + '（' + m.en + '）：' + m.position + ' 主要功能：' + m.function;
      cards.push(makeChoice(c1, m.zh, dNames, c1.id));
      var dPos = seededShuffle(others, hashStr('pos' + m.id)).slice(0, 3).map(function (x) { return x.position; });
      var c2 = { id: 'muscle_pos_' + m.id, deck: '肌肉位置', kind: '肌肉识别', q: '「' + m.zh + '」的解剖位置是？' };
      c2.explain = m.zh + '（' + m.en + '）：' + m.position;
      cards.push(makeChoice(c2, m.position, dPos, c2.id));
    });

    exercises.forEach(function (ex) {
      var primaryId = ex.primary[0];
      var primaryMuscle = DB.muscleById[primaryId];
      var others = muscles.filter(function (x) { return x.id !== primaryId; });
      var d = seededShuffle(others, hashStr('ex' + ex.id)).slice(0, 3).map(function (x) { return x.zh; });
      var c = { id: 'ex_muscle_' + ex.id, deck: '动作与肌群', kind: '动作匹配', q: '「' + ex.zh + '」（' + ex.en + '）主要训练哪个肌群？' };
      var primaryName = primaryMuscle ? primaryMuscle.zh : primaryId;
      var secondaryNames = ex.secondary.map(function (id) { return DB.muscleById[id] ? DB.muscleById[id].zh : id; });
      c.explain = '主要：' + primaryName + '；次要：' + (secondaryNames.length ? secondaryNames.join('、') : '无') + '。';
      cards.push(makeChoice(c, primaryName, d, c.id));
      var nameDistractors = seededShuffle(exercises.filter(function (x) { return x.id !== ex.id; }), hashStr('exname' + ex.id)).slice(0, 3).map(function (x) { return x.zh; });
      var cn = { id: 'ex_name_' + ex.id, deck: '动作名称', kind: '动作名称识别', q: '动作英文名「' + ex.en + '」对应的中文名称是？' };
      cn.explain = ex.en + ' = ' + ex.zh + '（' + ex.catLabel + ' · ' + ex.diffLabel + ' · 主要训练 ' + primaryName + '）。';
      cards.push(makeChoice(cn, ex.zh, nameDistractors, cn.id));
    });

    machines.forEach(function (m) {
      var names = machines.map(function (x) { return x.zh; });
      var d = seededShuffle(names.filter(function (n) { return n !== m.zh; }), hashStr('mach' + m.id)).slice(0, 3);
      var c = { id: 'machine_' + m.id, deck: '器械识别', kind: '器械识别', q: '看示意图识别器械，并选出它的名称：' + m.purpose };
      c.explain = m.zh + '（' + m.en + '）。' + m.identify;
      if (root.PFO && root.PFO.svg) c.figure = root.PFO.svg.machine(m.icon);
      cards.push(makeChoice(c, m.zh, d, c.id));
    });

    foods.forEach(function (f) {
      var opts = [round(f.protein, 1), round(f.protein * 1.6, 1), round(f.protein * 0.5, 1), round(f.protein + 12, 1)];
      var unique = [];
      opts.forEach(function (o) { if (unique.indexOf(o) === -1) unique.push(o); });
      while (unique.length < 4) unique.push(round(unique[unique.length - 1] + 2.5, 1));
      var c = { id: 'food_protein_' + f.id, deck: '食物营养', kind: '营养知识', q: '「' + f.name + '」一份（' + f.serving + '）大约含多少蛋白质？' };
      c.options = seededShuffle(unique, hashStr('food' + f.id));
      c.answer = c.options.indexOf(round(f.protein, 1));
      c.explain = '约 ' + f.protein + ' g 蛋白质、' + f.kcal + ' kcal，估算价 ¥' + f.price + '；每元约获得 ' + round(f.protein / f.price, 1) + ' g 蛋白质。';
      cards.push(c);
    });

    courses.forEach(function (ch) {
      (ch.quiz || []).forEach(function (q, i) {
        var c = { id: 'quiz_' + ch.id + '_' + i, deck: '课程测试 · ' + ch.title, kind: q.kind || '课程测试', q: q.q, options: q.options.slice(), answer: q.answer, explain: q.explain };
        cards.push(c);
      });
    });

    extra.forEach(function (c) {
      cards.push({ id: c.id, deck: c.deck, kind: c.kind || '知识', q: c.q, options: c.options.slice(), answer: c.answer, explain: c.explain });
    });

    return cards;
  }

  function cardState(id, srs) {
    var rec = srs.cards[id];
    if (!rec) return { due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0, last: null };
    return rec;
  }

  function rateCard(srs, id, quality, nowMs) {
    var now = nowMs || Date.now();
    var rec = Object.assign({}, cardState(id, srs));
    if (quality === 0) {
      rec.lapses = (rec.lapses || 0) + 1;
      rec.reps = 0;
      rec.interval = 0;
      rec.due = now + 10 * 60 * 1000;
    } else {
      if (quality === 1) { rec.ease = Math.max(1.3, rec.ease - 0.15); rec.interval = rec.reps === 0 ? 1 : Math.max(1, Math.round(rec.interval * 1.2)); }
      else if (quality === 2) { rec.interval = rec.reps === 0 ? 1 : Math.max(1, Math.round(rec.interval * rec.ease)); }
      else { rec.ease = Math.min(3.2, rec.ease + 0.15); rec.interval = rec.reps === 0 ? 4 : Math.max(2, Math.round(rec.interval * rec.ease * 1.25)); }
      rec.interval = Math.min(180, rec.interval);
      rec.reps = (rec.reps || 0) + 1;
      rec.due = now + rec.interval * 86400000;
    }
    rec.last = now;
    srs.cards[id] = rec;
    return rec;
  }

  function recordAnswer(srs, cardId, correct, nowMs) {
    var now = nowMs || Date.now();
    srs.answered = (srs.answered || 0) + 1;
    if (correct) srs.correct = (srs.correct || 0) + 1;
    if (!correct) {
      srs.mistakes[cardId] = { count: ((srs.mistakes[cardId] || {}).count || 0) + 1, last: now };
    }
    return srs;
  }

  function cardDueState(card, srs, nowMs) {
    var now = nowMs || Date.now();
    var rec = srs.cards[card.id];
    if (!rec) return 'new';
    if (rec.due <= now) return 'due';
    return 'scheduled';
  }

  function srsStats(cards, srs, nowMs) {
    var now = nowMs || Date.now();
    var total = cards.length, seen = 0, mastered = 0, due = 0, fresh = 0, favor = 0, mistakes = 0;
    cards.forEach(function (c) {
      var rec = srs.cards[c.id];
      if (srs.favorites[c.id]) favor++;
      if (srs.mistakes[c.id]) mistakes++;
      if (!rec) { fresh++; return; }
      seen++;
      if (rec.interval >= 21) mastered++;
      if (rec.due <= now) due++;
    });
    var acc = srs.answered ? Math.round((srs.correct || 0) / srs.answered * 100) : null;
    return { total: total, seen: seen, fresh: fresh, due: due, mastered: mastered, favorites: favor, mistakes: mistakes, accuracy: acc, answered: srs.answered || 0 };
  }

  /* ---------- misc ---------- */
  function kcalFromMacros(p, c, f) { return Math.round(p * 4 + c * 4 + f * 9); }
  function fmtDateZh(d) {
    var x = d ? new Date(d) : new Date();
    return (x.getMonth() + 1) + ' 月 ' + x.getDate() + ' 日 · ' + WEEKDAYS[x.getDay()];
  }
  function uid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }

  function buildLookups() {
    DB.muscleById = {};
    (DB.muscles || []).forEach(function (m) { DB.muscleById[m.id] = m; });
    DB.exById = {};
    (DB.exercises || []).forEach(function (e) { DB.exById[e.id] = e; });
    DB.machineById = {};
    (DB.machines || []).forEach(function (m) { DB.machineById[m.id] = m; });
    DB.foodById = {};
    (DB.foods || []).forEach(function (f) { DB.foodById[f.id] = f; });
    DB.chapterById = {};
    ((DB.courses && DB.courses.chapters) || []).forEach(function (c) { DB.chapterById[c.id] = c; });
    DB.cards = null;
  }
  buildLookups();

  function getCards() {
    if (!DB.cards) DB.cards = buildCards();
    return DB.cards;
  }

  root.PFO = {
    DB: DB,
    STORAGE_KEY: STORAGE_KEY,
    defaultState: defaultState,
    loadState: loadState, getState: getState, setState: setState, save: save, resetState: resetState,
    exportState: exportState, importState: importState,
    num: num, round: round, clone: clone,
    dateKey: dateKey, parseKey: parseKey, startOfDay: startOfDay, daysBetween: daysBetween, addDays: addDays,
    startOfWeek: startOfWeek, weekdayLabel: weekdayLabel, WEEKDAYS: WEEKDAYS,
    calcBMI: calcBMI, calcBMR: calcBMR, calcTDEE: calcTDEE, calcEpley1RM: calcEpley1RM,
    proteinTargetForWeight: proteinTargetForWeight, profileTargets: profileTargets,
    ACTIVITY_FACTORS: ACTIVITY_FACTORS, activityFactorForProfile: activityFactorForProfile,
    getSchedule: getSchedule, planWeekIndex: planWeekIndex, getWeekInfo: getWeekInfo,
    buildSession: buildSession, getTodayTraining: getTodayTraining, getWeekCompletion: getWeekCompletion,
    pickHomeExercise: pickHomeExercise, lastExerciseRecord: lastExerciseRecord,
    solveDiet: solveDiet,
    getCards: getCards, srsStats: srsStats, rateCard: rateCard, recordAnswer: recordAnswer,
    cardDueState: cardDueState, cardState: cardState, seededShuffle: seededShuffle, hashStr: hashStr,
    kcalFromMacros: kcalFromMacros, fmtDateZh: fmtDateZh, uid: uid, mergeDeep: mergeDeep
  };
})(typeof window !== 'undefined' ? window : globalThis);
