(function (root) {
  'use strict';
  var P = root.PFO, DB = P.DB, esc = P.views.esc, ui = P.views.ui;
  var timer = null;
  var lastSummary = null;

  function overlay() {
    if (typeof document === 'undefined') return null;
    var el = document.getElementById('workoutOverlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'workoutOverlay';
      document.body.appendChild(el);
    }
    return el;
  }

  function defaultRir(rirText) {
    var s = String(rirText || '2–3');
    if (s.indexOf('1–2') !== -1) return 1;
    if (s.indexOf('3–4') !== -1) return 3;
    return 2;
  }

  function buildItems(session) {
    return session.items.map(function (it) {
      var sets = [];
      for (var i = 0; i < it.targetSets; i++) sets.push({ reps: '', weight: '', rir: defaultRir(it.rir), done: false });
      return { exId: it.exId, name: it.name, en: it.en, targetSets: it.targetSets, reps: it.reps, rest: it.rest, rir: it.rir, sets: sets, skipped: false, replacedFrom: it.replacedFrom || null };
    });
  }

  function activate(workout) {
    var st = P.getState();
    st.activeWorkout = workout;
    P.save();
    open();
  }

  function startFromTemplates(opts) {
    opts = opts || {};
    var st = P.getState(), p = st.profile, now = new Date();
    if (st.activeWorkout) return open();
    if (!st.planStart) { st.planStart = P.dateKey(now); }
    var today = P.getTodayTraining(p, st.planStart, now);
    var week = P.planWeekIndex(st.planStart, now);
    var session = null;
    if (opts.dayKey) {
      var day = today.schedule.days.filter(function (d) { return d.key === opts.dayKey; })[0];
      if (day) session = P.buildSession(day, week, p);
    } else if (opts.next) {
      session = today.next ? today.next.session : null;
    } else if (today.session) {
      session = today.session;
    } else if (today.next) {
      session = today.next.session;
    }
    if (!session) { P.app.toast('当前没有可开始的训练'); return; }
    var w = {
      id: P.uid('wk'), date: P.dateKey(now), sessionName: session.name + ' · ' + session.focus, dayKey: session.dayKey, week: session.week,
      startedAt: Date.now(), currentIndex: 0, items: buildItems(session), resting: null, finished: false
    };
    activate(w);
  }

  function startSingle(exId) {
    var st = P.getState();
    if (st.activeWorkout) { open(); return; }
    var ex = DB.exById[exId];
    if (!ex) return;
    var w = {
      id: P.uid('wk'), date: P.dateKey(new Date()), sessionName: '单词动作 · ' + ex.zh, dayKey: 'single', week: P.planWeekIndex(st.planStart, new Date()),
      startedAt: Date.now(), currentIndex: 0,
      items: buildItems({ items: [{ exId: ex.id, name: ex.zh, en: ex.en, targetSets: ex.pattern === 'plank' ? 2 : 3, reps: ex.pattern === 'plank' ? '30–45 秒' : '8–12', rest: 90, rir: '2–3' }] }),
      resting: null, finished: false
    };
    activate(w);
  }

  function open() {
    var el = overlay();
    if (!el) return;
    el.classList.remove('hidden');
    render();
    startTimer();
  }
  function minimize() {
    var el = overlay();
    if (el) el.classList.add('hidden');
    if (P.app && P.app.refresh) P.app.refresh();
  }
  function close() {
    var el = overlay();
    if (el) { el.innerHTML = ''; el.classList.add('hidden'); }
  }
  function abandon() {
    var st = P.getState();
    st.activeWorkout = null;
    P.save();
    close();
    if (P.app && P.app.refresh) P.app.refresh();
    P.app.toast('已放弃本次训练');
  }

  function currentItem(w) { return w.items[w.currentIndex]; }
  function totalSets(w) { return w.items.reduce(function (n, it) { return n + (it.skipped ? 0 : it.targetSets); }, 0); }
  function doneSets(w) { return w.items.reduce(function (n, it) { return n + (it.sets || []).filter(function (s) { return s.done; }).length; }, 0); }

  function render() {
    var st = P.getState(), w = st.activeWorkout;
    var el = overlay();
    if (!el) return;
    if (!w && !lastSummary) { el.innerHTML = ''; el.classList.add('hidden'); return; }
    if (!w && lastSummary) { el.innerHTML = renderSummary(lastSummary); return; }
    var idx = Math.min(w.currentIndex, w.items.length - 1);
    var it = w.items[idx];
    var ex = DB.exById[it.exId];
    var done = doneSets(w), total = totalSets(w);
    var pct = total ? Math.round(done / total * 100) : 0;
    var activeSetIdx = (it.sets || []).findIndex(function (s) { return !s.done; });
    if (activeSetIdx === -1) activeSetIdx = it.sets.length - 1;
    var lastRec = P.lastExerciseRecord(st.workouts, it.exId, w.id);
    var html = '<div class="workout-screen"><div class="wk-top"><button class="btn btn-ghost btn-sm" type="button" data-wk="minimize">退出专注（可恢复）</button><div class="wk-title">' + esc(w.sessionName) + '</div><div class="wk-elapsed" id="wkElapsed">00:00</div></div>' +
      '<div class="wk-progress"><i style="width:' + pct + '%"></i></div><div class="wk-body">';
    html += '<div class="wk-ex-list">' + w.items.map(function (x, i) {
      var cls = i === idx ? 'on' : ((x.sets || []).every(function (s) { return s.done; }) || x.skipped ? 'done' : '');
      return '<button type="button" class="wk-jump ' + cls + '" data-wk="jump" data-i="' + i + '">' + (i + 1) + '. ' + esc(x.name) + (x.skipped ? '（跳过）' : '') + '</button>';
    }).join('') + '</div>';
    html += '<div class="wk-ex" style="margin-top:10px"><div class="wk-ex-head"><div><h2>' + esc(it.name) + '</h2><div class="wk-en">' + esc(it.en || '') + (ex ? ' · ' + esc(ex.catLabel) : '') + '</div></div><span class="pill pill-accent">动作 ' + (idx + 1) + ' / ' + w.items.length + '</span></div>' +
      '<div class="wk-target">目标 ' + it.targetSets + ' 组 × ' + esc(it.reps) + ' 次 · 组间休息 ' + it.rest + ' 秒 · RIR ' + esc(it.rir) + (it.replacedFrom ? ' · 已替换自：' + esc(it.replacedFrom) : '') + '</div>' +
      '<div class="wk-figure">' + (ex ? P.svg.exercise(ex.pattern) : '') + '</div>' +
      '<div class="wk-last">' + (lastRec ? '上一次（' + esc(lastRec.date) + '）：<b>' + esc(lastRec.summary) + '</b>' : '上一次：<b>暂无记录</b>，这是你的第一次。') + '</div>' +
      '<div class="wk-sets"><div class="wk-set head"><span>组</span><span>实际次数</span><span>重量 kg</span><span>RIR(余力)</span><span></span></div>';
    it.sets.forEach(function (s, si) {
      var cls = s.done ? 'done' : (si === activeSetIdx ? 'current' : '');
      html += '<div class="wk-set ' + cls + '" data-s="' + si + '"><span class="sn">' + (si + 1) + '</span>' +
        '<input aria-label="第' + (si + 1) + '组次数" type="number" min="0" step="1" inputmode="numeric" placeholder="次数" data-wk-field="reps" data-i="' + idx + '" data-s="' + si + '" value="' + esc(s.reps) + '"' + (s.done ? ' disabled' : '') + '>' +
        '<input aria-label="第' + (si + 1) + '组重量" type="number" min="0" step="0.5" inputmode="decimal" placeholder="重量" data-wk-field="weight" data-i="' + idx + '" data-s="' + si + '" value="' + esc(s.weight) + '"' + (s.done ? ' disabled' : '') + '>' +
        '<select aria-label="第' + (si + 1) + '组 RIR" data-wk-field="rir" data-i="' + idx + '" data-s="' + si + '"' + (s.done ? ' disabled' : '') + '>' + [0, 1, 2, 3, 4].map(function (r) { return '<option value="' + r + '"' + (String(s.rir) === String(r) ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="check-btn" data-wk="complete-set" data-s="' + si + '"' + (s.done ? ' disabled' : '') + '>' + (s.done ? '已完成' : '完成本组') + '</button></div>';
    });
    html += '</div>';
    if (w.resting && w.resting.endsAt) {
      var remain = Math.max(0, Math.ceil((w.resting.endsAt - Date.now()) / 1000));
      html += '<div class="wk-rest' + (remain <= 0 ? ' rest-done' : '') + '" id="wkRest"><div><div class="small" style="color:var(--muted)">组间休息</div><b id="wkRestTime">' + formatSec(remain) + '</b></div><div class="chips"><button class="btn btn-ghost btn-sm" type="button" data-wk="add-rest">+30 秒</button><button class="btn btn-ghost btn-sm" type="button" data-wk="skip-rest">跳过休息</button></div></div>';
    }
    html += '<div class="wk-actions"><button class="btn btn-ghost btn-sm" type="button" data-wk="skip-ex">跳过动作</button><button class="btn btn-ghost btn-sm" type="button" data-wk="replace-ex">替换动作</button><button class="btn btn-primary btn-sm" type="button" data-wk="finish">完成训练</button><button class="btn btn-ghost btn-sm" type="button" data-wk="end-early">提前结束</button></div>';
    var next = w.items[idx + 1];
    if (next) html += '<div class="wk-next">下一动作：<b>' + esc(next.name) + '</b> · ' + next.targetSets + ' 组 × ' + esc(next.reps) + '</div>';
    html += '</div></div></div>';
    el.innerHTML = html;
    el.classList.remove('hidden');
    updateElapsed();
  }

  function formatSec(n) {
    n = Math.max(0, Math.floor(n));
    var m = Math.floor(n / 60), s = n % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function updateElapsed() {
    var st = P.getState(), w = st.activeWorkout;
    var el = document.getElementById('wkElapsed');
    if (!el || !w) return;
    var sec = Math.floor((Date.now() - (w.startedAt || Date.now())) / 1000);
    el.textContent = formatSec(sec);
  }
  function startTimer() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      var st = P.getState(), w = st.activeWorkout;
      if (!w) return;
      updateElapsed();
      if (w.resting && w.resting.endsAt) {
        var remain = Math.max(0, Math.ceil((w.resting.endsAt - Date.now()) / 1000));
        var t = document.getElementById('wkRestTime');
        var box = document.getElementById('wkRest');
        if (t) t.textContent = formatSec(remain);
        if (remain <= 0 && box && !box.classList.contains('rest-done')) {
          box.classList.add('rest-done');
          try {
            var AC = root.AudioContext || root.webkitAudioContext;
            if (AC) { var ac = new AC(); var o = ac.createOscillator(); var g = ac.createGain(); o.connect(g); g.connect(ac.destination); o.frequency.value = 660; g.gain.value = 0.05; o.start(); setTimeout(function () { o.stop(); ac.close(); }, 180); }
          } catch (e) { /* audio optional */ }
        }
      }
    }, 250);
  }

  function completeSet(setIdx) {
    var st = P.getState(), w = st.activeWorkout;
    if (!w) return;
    var idx = w.currentIndex, it = w.items[idx], s = it.sets[setIdx];
    if (!s || s.done) return;
    var row = document.querySelector('.wk-set[data-s="' + setIdx + '"]');
    var inputs = row ? row.querySelectorAll('[data-wk-field]') : [];
    var repsEl = row ? row.querySelector('[data-wk-field="reps"]') : null;
    var weightEl = row ? row.querySelector('[data-wk-field="weight"]') : null;
    var rirEl = row ? row.querySelector('[data-wk-field="rir"]') : null;
    var reps = P.num(repsEl ? repsEl.value : s.reps);
    if (reps === null || reps <= 0) { P.app.toast('请先填写本组实际完成次数（秒数动作可填秒数）'); return; }
    s.reps = String(reps);
    s.weight = weightEl && weightEl.value !== '' ? String(P.num(weightEl.value) || 0) : (s.weight || '0');
    s.rir = rirEl ? String(rirEl.value) : String(s.rir);
    s.done = true;
    var allDone = it.sets.every(function (x) { return x.done; });
    var anyRemaining = w.items.some(function (x, i) { return !x.skipped && (i > idx ? true : (i === idx ? !allDone : false)); });
    if (anyRemaining) w.resting = { endsAt: Date.now() + it.rest * 1000, total: it.rest };
    if (allDone) {
      var nextIdx = idx + 1;
      while (nextIdx < w.items.length && w.items[nextIdx].skipped) nextIdx++;
      if (nextIdx < w.items.length) w.currentIndex = nextIdx;
    }
    P.save();
    render();
  }

  function replaceExercise() {
    var st = P.getState(), w = st.activeWorkout;
    if (!w) return;
    var idx = w.currentIndex, it = w.items[idx], ex = DB.exById[it.exId];
    var candidates = [];
    function add(id) { if (id && id !== it.exId && DB.exById[id] && candidates.indexOf(id) === -1) candidates.push(id); }
    (ex.alt || []).forEach(add);
    DB.exercises.filter(function (x) { return x.primary.some(function (m) { return ex.primary.indexOf(m) !== -1; }) && x.id !== it.exId; }).forEach(function (x) { add(x.id); });
    var html = '<div class="modal-backdrop" data-modal-close><div class="modal" role="dialog" aria-modal="true" aria-label="替换动作"><div class="modal-head"><h2>替换动作：' + esc(it.name) + '</h2><button class="modal-close" type="button" data-modal-close aria-label="关闭">×</button></div><div class="modal-body"><p class="small muted" style="margin-bottom:10px">替换后本动作的组数/次数/休息沿用当前设置，完成记录会按新动作保存。</p><div class="chips" style="flex-direction:column;align-items:stretch">' +
      candidates.slice(0, 10).map(function (id) { var x = DB.exById[id]; var pm = DB.muscleById[x.primary[0]] ? DB.muscleById[x.primary[0]].zh : x.primary[0]; return '<button type="button" class="sr-item" style="border:1px solid var(--line);border-radius:9px" data-wk="pick-replace" data-id="' + id + '"><b>' + esc(x.zh) + '</b><span class="sr-sub">' + esc(x.en) + ' · ' + esc(x.catLabel) + ' · ' + esc(pm) + '</span></button>'; }).join('') +
      '</div></div><div class="modal-foot"><button class="btn btn-ghost" type="button" data-modal-close>取消</button></div></div></div>';
    P.app.openModalHTML(html);
  }

  function pickReplace(newId) {
    var st = P.getState(), w = st.activeWorkout;
    if (!w) return;
    var idx = w.currentIndex, it = w.items[idx], ne = DB.exById[newId];
    if (!ne) return;
    var oldName = it.name;
    it.replacedFrom = it.replacedFrom || oldName;
    it.exId = ne.id; it.name = ne.zh; it.en = ne.en;
    it.sets = [];
    for (var i = 0; i < it.targetSets; i++) it.sets.push({ reps: '', weight: '', rir: defaultRir(it.rir), done: false });
    w.resting = null;
    P.save();
    P.app.closeModal();
    render();
    P.app.toast('已替换为：' + ne.zh);
  }

  function skipExercise() {
    var st = P.getState(), w = st.activeWorkout;
    if (!w) return;
    var idx = w.currentIndex;
    w.items[idx].skipped = true;
    var next = idx + 1;
    while (next < w.items.length && w.items[next].skipped) next++;
    if (next >= w.items.length) { finish(true); return; }
    w.currentIndex = next;
    w.resting = null;
    P.save(); render();
  }

  function finish(force) {
    var st = P.getState(), w = st.activeWorkout;
    if (!w) return;
    var done = doneSets(w), total = totalSets(w);
    if (!force && done === 0) { P.app.toast('还没有完成任何一组。可以记录后再结束，或选择“提前结束”放弃。'); return; }
    if (!force && done < total && !root.confirm('还有 ' + (total - done) + ' 组未完成，确定结束并保存已完成部分吗？')) return;
    var totalReps = 0, volume = 0, setsDone = 0;
    var exOut = [];
    w.items.forEach(function (it) {
      var ds = (it.sets || []).filter(function (s) { return s.done; });
      if (!ds.length) return;
      ds.forEach(function (s) { setsDone++; totalReps += (P.num(s.reps) || 0); volume += (P.num(s.reps) || 0) * (P.num(s.weight) || 0); });
      exOut.push({ exId: it.exId, name: it.name, targetSets: it.targetSets, reps: it.reps, rest: it.rest, sets: ds.slice() });
    });
    var rec = {
      id: w.id, date: w.date, sessionName: w.sessionName, dayKey: w.dayKey, week: w.week,
      startedAt: w.startedAt, finishedAt: Date.now(), durationSec: Math.floor((Date.now() - (w.startedAt || Date.now())) / 1000),
      totalSets: setsDone, totalReps: totalReps, volume: Math.round(volume), items: exOut
    };
    if (setsDone > 0) {
      st.workouts = st.workouts || [];
      var existing = st.workouts.findIndex(function (x) { return x.id === w.id; });
      if (existing !== -1) st.workouts[existing] = rec; else st.workouts.push(rec);
    }
    st.activeWorkout = null;
    P.save();
    lastSummary = { rec: rec, partial: force && done < total };
    render();
    startTimer();
    if (P.app && P.app.refresh) P.app.refresh();
  }

  function renderSummary(s) {
    var rec = s.rec;
    var html = '<div class="workout-screen"><div class="wk-top"><div class="wk-title">训练完成总结</div><button class="btn btn-ghost btn-sm" type="button" data-wk="summary-close" style="margin-left:auto">关闭</button></div><div class="wk-summary"><h2>' + esc(rec.sessionName) + '</h2><p class="muted" style="margin-top:4px">' + esc(rec.date) + (s.partial ? ' · 提前结束，已保存已完成部分' : '') + '</p>';
    html += '<div class="sum-stats"><div class="stat"><div class="num">' + rec.totalSets + '</div><div class="lab">完成组数</div></div><div class="stat"><div class="num">' + Math.round(rec.volume) + ' kg</div><div class="lab">训练容量</div></div><div class="stat"><div class="num">' + rec.totalReps + '</div><div class="lab">总次数 / 秒数</div></div><div class="stat"><div class="num">' + Math.round(rec.durationSec / 60) + ' 分钟</div><div class="lab">训练时长</div></div></div>';
    if (rec.items.length) {
      html += '<div class="table-wrap"><table class="data"><thead><tr><th>动作</th><th>完成组次（次数 × 重量 · RIR）</th></tr></thead><tbody>' + rec.items.map(function (it) {
        return '<tr><td><b>' + esc(it.name) + '</b></td><td>' + it.sets.map(function (s) { return esc(s.reps) + (P.num(s.weight) ? ' × ' + s.weight + 'kg' : '') + ' · RIR ' + esc(s.rir); }).join('；') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    html += '<div class="notice notice-accent" style="margin-top:16px">已自动保存到训练记录与身体成长档案。记录里的 RIR 与重量用于下一次对比，不需要每天加重量。</div><div class="chips" style="margin-top:16px"><button class="btn btn-primary" type="button" data-wk="summary-close">返回今日驾驶舱</button><a class="btn btn-ghost" href="#/body" data-wk="summary-close">查看成长档案</a></div></div></div>';
    return html;
  }

  function handleClick(action, target) {
    if (action === 'complete-set') return completeSet(P.num(target.getAttribute('data-s')));
    if (action === 'skip-ex') {
      var st = P.getState(), w = st.activeWorkout;
      if (w && root.confirm && root.confirm('跳过当前动作？本动作不会记录为完成。')) return skipExercise();
      return;
    }
    if (action === 'replace-ex') return replaceExercise();
    if (action === 'pick-replace') return pickReplace(target.getAttribute('data-id'));
    if (action === 'finish') return finish(false);
    if (action === 'end-early') {
      var stt = P.getState(), ww = stt.activeWorkout;
      var doneN = ww ? doneSets(ww) : 0;
      if (!ww) return;
      if (doneN === 0) { if (root.confirm('还没有完成任何一组，确定放弃本次训练吗？')) abandon(); return; }
      if (root.confirm('提前结束并保存已完成的 ' + doneN + ' 组吗？')) finish(true);
      return;
    }
    if (action === 'minimize') return minimize();
    if (action === 'jump') {
      var s2 = P.getState(), w2 = s2.activeWorkout;
      if (!w2) return;
      var i = P.num(target.getAttribute('data-i'));
      if (i !== null && w2.items[i]) { w2.currentIndex = i; P.save(); render(); }
      return;
    }
    if (action === 'skip-rest') { var s3 = P.getState(); if (s3.activeWorkout) { s3.activeWorkout.resting = null; P.save(); render(); } return; }
    if (action === 'add-rest') { var s4 = P.getState(); if (s4.activeWorkout && s4.activeWorkout.resting) { s4.activeWorkout.resting.endsAt = Math.max(Date.now(), s4.activeWorkout.resting.endsAt) + 30000; s4.activeWorkout.resting.total += 30; P.save(); render(); } return; }
    if (action === 'summary-close') { lastSummary = null; var el = overlay(); if (el) { el.innerHTML = ''; el.classList.add('hidden'); } if (root.location && root.location.hash === '#/body') { P.app.closeModal(); } return; }
  }

  function handleField(target) {
    var st = P.getState(), w = st.activeWorkout;
    if (!w) return;
    var i = P.num(target.getAttribute('data-i')), s = P.num(target.getAttribute('data-s'));
    var field = target.getAttribute('data-wk-field');
    if (i === null || s === null || !w.items[i] || !w.items[i].sets[s]) return;
    w.items[i].sets[s][field] = target.value;
    P.save();
  }

  /* delegated event binding for workout overlay (installed once) */
  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-wk]') : null;
      if (!t) return;
      var action = t.getAttribute('data-wk');
      if (action === 'summary-close') {
        ev.preventDefault();
        lastSummary = null;
        var el = overlay();
        if (el) { el.innerHTML = ''; el.classList.add('hidden'); }
        if (root.location.hash === '#/body') P.app.navigate('#/body');
        return;
      }
      if (action === 'pick-replace') ev.stopPropagation();
      handleClick(action, t);
    });
    document.addEventListener('input', function (ev) {
      if (ev.target && ev.target.matches && ev.target.matches('[data-wk-field]')) handleField(ev.target);
    });
    document.addEventListener('change', function (ev) {
      if (ev.target && ev.target.matches && ev.target.matches('[data-wk-field]')) handleField(ev.target);
    });
  }

  root.PFO.workout = {
    startToday: function () { startFromTemplates({}); },
    startNext: function () { startFromTemplates({ next: true }); },
    startDay: function (dayKey) { startFromTemplates({ dayKey: dayKey }); },
    startSingle: startSingle,
    resume: open, open: open, minimize: minimize, close: close, abandon: abandon,
    render: render, finish: finish, completeSet: completeSet, handleClick: handleClick,
    _lastSummary: function () { return lastSummary; }
  };
})(window);
