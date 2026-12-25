(function (root) {
  'use strict';
  var P = root.PFO, DB = P.DB;
  var viewEl, modalRoot, toastEl;
  var NAV = [
    { group: '训练', items: [
      { id: 'dashboard', label: '今日驾驶舱', icon: 'M4 13h6V4H4v9zm10 7h6v-9h-6v9zM4 20h6v-4H4v4zM14 11h6V4h-6v7z' },
      { id: 'plan', label: '训练计划', icon: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5' },
      { id: 'exercises', label: '动作百科', icon: 'M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12' },
      { id: 'anatomy', label: '肌肉图谱', icon: 'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 8l5 2 5-2M9 10l3 5 3-5M12 15v6M8 21l4-3 4 3' },
      { id: 'machines', label: '器械识别', icon: 'M4 20V8h4v12M16 20V8h4v12M8 12h8M12 12V4' }
    ] },
    { group: '营养', items: [
      { id: 'diet', label: '低预算饮食', icon: 'M5 4v7a3 3 0 0 0 6 0V4M8 4v17M16 4c2 2 3 5 3 8h-5c0-3 1-6 2-8zM16 12v9' }
    ] },
    { group: '学习', items: [
      { id: 'academy', label: '知识学院', icon: 'M3 7l9-4 9 4-9 4-9-4zM6 10v5c3 2 9 2 12 0v-5' },
      { id: 'cards', label: '记忆训练', icon: 'M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9h6M9 13h6M9 17h3' },
      { id: 'body', label: '成长档案', icon: 'M4 19V5M4 19h16M8 15l3-4 3 2 5-6' }
    ] },
    { group: '工具', items: [
      { id: 'tools', label: '健身计算器', icon: 'M6 3h12v18H6zM9 7h6M9 11h1M12 11h1M15 11h1M9 15h1M12 15h1M15 15h1M9 18h7' },
      { id: 'safety', label: '安全与恢复', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM12 8v5M12 16h.01' }
    ] }
  ];
  var MOBILE = [
    { id: 'dashboard', label: '今日', icon: 'M4 13h6V4H4v9zm10 7h6v-9h-6v9zM4 20h6v-4H4v4zM14 11h6V4h-6v7z' },
    { id: 'exercises', label: '动作', icon: 'M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12' },
    { id: 'academy', label: '学院', icon: 'M3 7l9-4 9 4-9 4-9-4zM6 10v5c3 2 9 2 12 0v-5' },
    { id: 'cards', label: '记忆', icon: 'M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9h6M9 13h6' },
    { id: 'more', label: '更多', icon: 'M5 12h.01M12 12h.01M19 12h.01' }
  ];

  function icon(name, paths) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (paths || '') + '"' + (name === 'more' ? ' stroke-width="3"' : '') + '/></svg>';
  }
  function parseHash() {
    var h = (root.location.hash || '#/dashboard').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    return { name: parts[0] || 'dashboard', id: parts[1] ? decodeURIComponent(parts[1]) : null };
  }
  function navigate(hash) {
    if (root.location.hash === hash) render();
    else root.location.hash = hash;
  }
  function setActiveNav(view) {
    document.querySelectorAll('#sideNav a').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-view') === view ? 'page' : 'false'); });
    document.querySelectorAll('#mobileNav [data-view]').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-view') === view ? 'page' : 'false'); });
  }
  function renderNav() {
    document.getElementById('sideNav').innerHTML = NAV.map(function (g) {
      return '<div class="nav-group">' + g.group + '</div>' + g.items.map(function (it) {
        return '<a href="#/' + it.id + '" data-view="' + it.id + '">' + icon(it.id, it.icon) + '<span>' + it.label + '</span></a>';
      }).join('');
    }).join('') + '<div class="nav-group">设置</div><a href="#/settings" data-view="settings">' + icon('settings', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M4.9 4.9l2.1 2.1M16.9 16.9l2.1 2.1M2 12h3M19 12h3M4.9 19.1l2.1-2.1M16.9 7.1l2.1-2.1') + '<span>我的数据</span></a>';
    document.getElementById('mobileNav').innerHTML = MOBILE.map(function (it) {
      if (it.id === 'more') return '<button type="button" data-action="open-more">' + icon('more', it.icon) + '<span>' + it.label + '</span></button>';
      return '<a href="#/' + it.id + '" data-view="' + it.id + '">' + icon(it.id, it.icon) + '<span>' + it.label + '</span></a>';
    }).join('');
  }

  function applyTheme() {
    var st = P.getState();
    var theme = st.ui.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var label = document.getElementById('themeLabel');
    if (label) label.textContent = theme === 'light' ? '深色模式' : '浅色模式';
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? 'light' : 'dark');
  }
  function setTheme(theme) {
    var st = P.getState(); st.ui.theme = theme === 'light' ? 'light' : 'dark'; P.save(); applyTheme();
  }

  function toast(msg) {
    if (!toastEl) toastEl = document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  function openModalHTML(html) {
    modalRoot.innerHTML = html;
    modalRoot.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modalRoot.innerHTML = '';
    document.body.style.overflow = '';
  }

  function openSettingsModal(firstRun) {
    var html = '<div class="modal-backdrop" data-modal-close><div class="modal" role="dialog" aria-modal="true" aria-label="我的数据">' +
      '<div class="modal-head"><h2>' + (firstRun ? '欢迎使用 Personal Fitness OS' : '我的数据与设置') + '</h2><button class="modal-close" type="button" data-modal-close aria-label="关闭">×</button></div>' +
      '<div class="modal-body">' +
      (firstRun ? '<p class="small muted" style="margin-bottom:12px">花 1 分钟填写身体数据，系统会据此生成训练与饮食目标。所有数据只保存在这台设备的浏览器里，不上传服务器；不填的项目不会编造默认值。</p>' : '') +
      P.views.profileFormHTML(true) + '<p class="small faint" style="margin-top:10px">数据仅保存在本机 LocalStorage；可随时导出 JSON 备份。</p></div>' +
      '<div class="modal-foot">' + (firstRun ? '<button class="btn btn-ghost" type="button" data-action="onboard-later">稍后再填</button>' : '<button class="btn btn-ghost" type="button" data-modal-close>取消</button>') +
      '<button class="btn btn-primary" type="button" data-action="save-profile">保存并生成我的目标</button></div></div></div>';
    openModalHTML(html);
  }

  function readProfileForm() {
    function v(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
    return {
      name: v('pfName'), sex: v('pfSex') || 'male', age: P.num(v('pfAge')), height: P.num(v('pfHeight')), weight: P.num(v('pfWeight')),
      budget: P.num(v('pfBudget')) || 25, goal: v('pfGoal') || 'general', daysPerWeek: P.num(v('pfDays')) || 3,
      equipment: v('pfEquip') || 'gym', experience: v('pfExp') || 'beginner'
    };
  }
  function saveProfile() {
    var f = readProfileForm();
    if (!f.age || f.age < 14 || f.age > 100) return toast('请填写有效年龄（14–100 岁）');
    if (!f.height || f.height < 120 || f.height > 230) return toast('请填写有效身高（120–230 cm）');
    if (!f.weight || f.weight < 30 || f.weight > 300) return toast('请填写有效体重（30–300 kg）');
    if (!f.budget || f.budget < 5) f.budget = 25;
    var st = P.getState();
    st.profile = Object.assign({}, st.profile, f, { onboarded: true });
    if (!st.planStart) st.planStart = P.dateKey();
    if (!st.diet.budget) st.diet.budget = f.budget;
    st.diet.budget = f.budget;
    P.save();
    closeModal();
    refresh();
    applyTheme();
    toast('已保存。训练与饮食目标已根据你的数据生成。');
  }

  function openMoreMenu() {
    var links = NAV.reduce(function (a, g) { return a.concat(g.items); }, []).concat([{ id: 'settings', label: '我的数据与设置' }]);
    openModalHTML('<div class="modal-backdrop" data-modal-close><div class="modal" role="dialog" aria-modal="true" aria-label="全部功能"><div class="modal-head"><h2>全部功能</h2><button class="modal-close" type="button" data-modal-close aria-label="关闭">×</button></div><div class="modal-body"><div class="chips" style="flex-direction:column;align-items:stretch;gap:6px">' +
      links.map(function (it) { return '<a class="sr-item" style="border:1px solid var(--line);border-radius:10px;padding:11px 12px" href="#/' + it.id + '" data-action="modal-nav"><b>' + it.label + '</b></a>'; }).join('') + '</div></div></div></div>');
  }

  function afterRender(route) {
    if (route.name === 'anatomy') {
      document.querySelectorAll('#view .muscle').forEach(function (g) {
        var active = g.getAttribute('data-muscle') === P.views.ui.selectedMuscle;
        g.classList.toggle('active', active);
        g.addEventListener('click', function () { P.views.ui.selectedMuscle = g.getAttribute('data-muscle'); navigate('#/anatomy/' + g.getAttribute('data-muscle')); });
        g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); g.click(); } });
      });
    }
    if (route.name === 'exercises' && !route.id) {
      var inp = document.getElementById('exSearch');
      if (inp) inp.addEventListener('input', function () { P.views.ui.exQ = inp.value; P.views.applyExerciseFilter(); });
      P.views.applyExerciseFilter();
    }
  }

  function render() {
    var route = parseHash();
    var name = P.views[route.name] ? route.name : 'notFound';
    var html;
    try {
      html = route.name === 'notFound' ? P.views.notFound() : P.views[route.name](route);
    } catch (err) {
      html = '<div class="notice notice-danger">页面渲染出错：' + P.views.esc(err.message) + '</div>';
      if (root.console) console.error(err);
    }
    viewEl.innerHTML = html;
    var titles = { dashboard: '今日驾驶舱', anatomy: '肌肉图谱', exercises: '动作百科', machines: '器械识别', plan: '训练计划', diet: '低预算饮食', academy: '知识学院', cards: '记忆训练', body: '成长档案', tools: '健身计算器', safety: '安全与恢复', settings: '我的数据', notFound: '未找到' };
    document.title = (titles[name] || 'Personal Fitness OS') + ' · Personal Fitness OS';
    setActiveNav(name === 'notFound' ? '' : name);
    afterRender(route);
    viewEl.scrollTop = 0;
    if (typeof root.scrollTo === 'function' && !root.__pfoNoScroll) { try { root.scrollTo(0, 0); } catch (e) {} }
  }
  function refresh() { render(); }

  /* ---------- review session ---------- */
  function shuffle(a) { return P.seededShuffle(a, Date.now() % 2147483647); }
  function startReview(mode) {
    var st = P.getState(), srs = st.srs, cards = P.getCards(), now = Date.now();
    var pool;
    if (mode === 'wrong') pool = cards.filter(function (c) { return srs.mistakes[c.id]; });
    else if (mode === 'fav') pool = cards.filter(function (c) { return srs.favorites[c.id]; });
    else if (mode === 'all') pool = cards.slice();
    else pool = cards.filter(function (c) { var r = srs.cards[c.id]; return !r || r.due <= now; });
    if (!pool.length) {
      toast(mode === 'wrong' ? '错题本是空的。' : (mode === 'fav' ? '还没有收藏卡片。' : '今天没有到期卡片，可以选“抽全部卡片”。'));
      return;
    }
    var queue = shuffle(pool).slice(0, mode === 'due' ? 20 : 20);
    P.views.ui.review = { queue: queue.map(function (c) { return c.id; }), idx: 0, revealed: false, selected: null, mode: mode, sessionDone: null, right: 0, total: 0 };
    refresh();
  }
  function currentCard() {
    var rv = P.views.ui.review;
    var id = rv.queue[rv.idx];
    return P.getCards().filter(function (c) { return c.id === id; })[0];
  }
  function reviewAnswer(idx) {
    var rv = P.views.ui.review;
    if (rv.revealed) return;
    var card = currentCard();
    if (!card) return;
    rv.selected = idx;
    rv.revealed = true;
    var correct = idx === card.answer;
    var srs = P.getState().srs;
    P.recordAnswer(srs, card.id, correct);
    rv.total = (rv.total || 0) + 1;
    if (correct) rv.right = (rv.right || 0) + 1;
    P.save();
    refresh();
  }
  function reviewRate(q) {
    var rv = P.views.ui.review;
    if (!rv.revealed) return;
    var card = currentCard();
    if (!card) return;
    var srs = P.getState().srs;
    P.rateCard(srs, card.id, q);
    if (rv.selected === card.answer && rv.mode === 'wrong' && srs.mistakes[card.id]) delete srs.mistakes[card.id];
    P.save();
    if (rv.idx >= rv.queue.length - 1) {
      rv.sessionDone = { total: rv.total || 0, right: rv.right || 0 };
      rv.queue = []; rv.idx = 0; rv.revealed = false; rv.selected = null;
    } else {
      rv.idx++; rv.revealed = false; rv.selected = null;
    }
    refresh();
  }

  /* ---------- actions ---------- */
  var ACTIONS = {
    'open-settings': function () { openSettingsModal(false); },
    'onboard-later': function () { var st = P.getState(); st.ui.onboardDismissed = true; P.save(); closeModal(); refresh(); },
    'save-profile': function () { saveProfile(); },
    'set-theme': function (t) { setTheme(t.getAttribute('data-theme')); },
    'open-more': openMoreMenu,
    'modal-nav': function (t, ev) { ev.preventDefault(); var href = t.getAttribute('href'); closeModal(); navigate(href); },
    'start-today': function () { P.workout.startToday(); },
    'start-next': function () { P.workout.startNext(); },
    'start-day': function (t) { P.workout.startDay(t.getAttribute('data-day')); },
    'resume-workout': function () { P.workout.resume(); },
    'discard-workout': function () { if (root.confirm('放弃当前未完成的训练？已填写的组不会保存。')) P.workout.abandon(); },
    'start-exercise': function (t) { P.workout.startSingle(t.getAttribute('data-id')); },
    'water-add': function (t) {
      var d = todayDaily(); d.water = Math.max(0, (P.num(d.water) || 0) + (P.num(t.getAttribute('data-ml')) || 0)); P.save(); refresh(); toast('饮水已更新：' + d.water + ' ml');
    },
    'save-daily': function () {
      var d = todayDaily();
      var s = document.querySelector('[data-daily="sleep"]'), pr = document.querySelector('[data-daily="protein"]');
      var sl = s ? P.num(s.value) : null, pv = pr ? P.num(pr.value) : null;
      if (sl !== null && (sl < 0 || sl > 24)) return toast('睡眠小时数应在 0–24 之间');
      d.sleep = sl === null ? '' : sl; d.protein = pv === null ? '' : pv; P.save(); refresh(); toast('今日记录已保存');
    },
    'select-muscle': function (t) { var id = t.getAttribute('data-id'); P.views.ui.selectedMuscle = id; navigate('#/anatomy/' + id); },
    'ex-cat': function (t) { P.views.ui.exCat = t.getAttribute('data-cat'); refresh(); },
    'ex-key': function () { P.views.ui.exKeyOnly = !P.views.ui.exKeyOnly; refresh(); },
    'bookmark-ex': function (t) {
      var st = P.getState(), id = t.getAttribute('data-id');
      if (st.bookmarks.exercises[id]) delete st.bookmarks.exercises[id]; else st.bookmarks.exercises[id] = true;
      P.save(); refresh(); toast(st.bookmarks.exercises[id] ? '已收藏动作' : '已取消收藏');
    },
    'set-days': function (t) {
      var st = P.getState(), d = P.num(t.getAttribute('data-days'));
      if (!d) return;
      st.profile.daysPerWeek = d;
      if (!st.planStart) st.planStart = P.dateKey();
      P.save(); refresh(); toast('已切换为每周 ' + d + ' 练方案');
    },
    'start-plan': function () { var st = P.getState(); st.planStart = P.dateKey(); P.save(); refresh(); toast('12 周计划从今天开始，加油。'); },
    'restart-plan': function () { if (root.confirm('重新从第 1 周开始 12 周计划？历史训练记录会保留。')) { var st = P.getState(); st.planStart = P.dateKey(); P.save(); refresh(); toast('已从第 1 周重新开始'); } },
    'diet-scene': function (t) { var st = P.getState(); st.diet.scene = t.getAttribute('data-scene'); P.save(); refresh(); },
    'diet-calc': function () {
      var b = document.getElementById('dietBudget');
      var v = b ? P.num(b.value) : null;
      if (v === null || v < 5 || v > 200) return toast('请输入 5–200 元之间的每日预算');
      var st = P.getState(); st.diet.budget = v; st.profile.budget = v; P.save(); refresh(); toast('已按 ¥' + v + ' 预算重新计算');
    },
    'goto-chapter': function (t) { P.views.ui.chapterId = t.getAttribute('data-id'); navigate('#/academy/' + t.getAttribute('data-id')); },
    'ch-tab': function (t) { P.views.ui.chTab = t.getAttribute('data-tab'); refresh(); },
    'mark-read': function (t) {
      var st = P.getState(), id = t.getAttribute('data-id'); st.course[id] = st.course[id] || {}; st.course[id].read = true; P.save(); refresh(); toast('已标记本章学完');
    },
    'quiz-submit': function (t) {
      var id = t.getAttribute('data-id'), ch = DB.chapterById[id];
      var picks = [], all = true;
      ch.quiz.forEach(function (q, qi) {
        var sel = document.querySelector('input[name="quiz_' + id + '_' + qi + '"]:checked');
        if (!sel) { all = false; picks.push(-1); } else picks.push(Number(sel.value));
      });
      if (!all) return toast('还有题目未作答，请先选完每道题。');
      var score = picks.filter(function (p, i) { return p === ch.quiz[i].answer; }).length;
      var st = P.getState(); st.course[id] = st.course[id] || {}; st.course[id].quiz = { score: score, total: ch.quiz.length, picks: picks, at: Date.now() };
      P.save(); refresh();
      var msg = document.getElementById('quizMsg');
      if (msg) msg.textContent = '';
      toast('测试已提交：' + score + ' / ' + ch.quiz.length);
      var el = document.querySelector('.quiz-actions'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    },
    'quiz-reset': function (t) { var st = P.getState(), id = t.getAttribute('data-id'); if (st.course[id]) delete st.course[id].quiz; P.save(); refresh(); },
    'review-start': function (t) { startReview(t.getAttribute('data-mode')); },
    'review-errors': function () { startReview('wrong'); },
    'review-answer': function (t) { reviewAnswer(P.num(t.getAttribute('data-idx'))); },
    'review-rate': function (t) { reviewRate(P.num(t.getAttribute('data-q'))); },
    'review-quit': function () { P.views.ui.review = { queue: [], idx: 0, revealed: false, selected: null, mode: null, sessionDone: null }; refresh(); },
    'review-clear-summary': function () { P.views.ui.review.sessionDone = null; refresh(); },
    'review-fav': function (t) { var srs = P.getState().srs, id = t.getAttribute('data-id'); if (srs.favorites[id]) delete srs.favorites[id]; else srs.favorites[id] = true; P.save(); refresh(); },
    'body-save': function () {
      var form = document.getElementById('bodyForm');
      if (!form) return;
      var fd = {};
      Array.prototype.forEach.call(form.querySelectorAll('input,select'), function (el) { if (el.name) fd[el.name] = el.value.trim(); });
      if (!fd.date) return toast('请选择日期');
      var entry = { date: fd.date };
      ['weight', 'waist', 'chest', 'arm', 'sleep', 'fatigue', 'protein', 'dietCost'].forEach(function (k) { var v = P.num(fd[k]); if (v !== null) entry[k] = v; });
      var metrics = ['weight', 'waist', 'chest', 'arm', 'sleep', 'fatigue', 'protein', 'dietCost'].filter(function (k) { return entry[k] !== undefined; });
      if (!metrics.length) return toast('请至少填写一项数据再保存');
      var st = P.getState();
      st.body = st.body || [];
      var i = st.body.findIndex(function (e) { return e.date === entry.date; });
      if (i !== -1) st.body[i] = entry; else st.body.push(entry);
      if (entry.sleep !== undefined) { st.daily[entry.date] = st.daily[entry.date] || { water: 0 }; st.daily[entry.date].sleep = entry.sleep; }
      if (entry.protein !== undefined) { st.daily[entry.date] = st.daily[entry.date] || { water: 0 }; st.daily[entry.date].protein = entry.protein; }
      P.save(); refresh(); toast(i !== -1 ? '已更新 ' + entry.date + ' 的记录' : '已保存 ' + entry.date + ' 的记录');
    },
    'body-delete': function (t) { var date = t.getAttribute('data-date'); if (root.confirm('删除 ' + date + ' 的身体记录？')) { var st = P.getState(); st.body = (st.body || []).filter(function (e) { return e.date !== date; }); P.save(); refresh(); toast('已删除'); } },
    'run-calc': function (t) { P.views.runCalc(t.getAttribute('data-calc')); },
    'export-data': function () {
      var text = P.exportState();
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = 'Personal_Fitness_OS_backup_' + P.dateKey() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      var st = P.getState(); st.settings.lastBackup = new Date().toISOString(); P.save(); toast('已导出 JSON 备份');
      refresh();
    },
    'reset-data': function () {
      if (!root.confirm('确定清空全部本机数据吗？此操作不可撤销。建议先导出备份。')) return;
      if (!root.confirm('再次确认：清空后身体记录、训练记录、课程与记忆卡进度都会消失。继续？')) return;
      P.resetState(); applyTheme(); closeModal(); P.views.ui.review = { queue: [], idx: 0, revealed: false, selected: null, mode: null, sessionDone: null }; refresh(); toast('已清空全部数据');
    }
  };

  /* ---------- global search ---------- */
  var searchIndex = null;
  function buildSearchIndex() {
    if (searchIndex) return searchIndex;
    var idx = [];
    DB.muscles.forEach(function (m) { idx.push({ type: '肌肉', title: m.zh, sub: m.en + ' · ' + m.group, hash: '#/anatomy/' + m.id, keys: (m.zh + ' ' + m.en + ' ' + m.group).toLowerCase() }); });
    DB.exercises.forEach(function (e) { idx.push({ type: '动作', title: e.zh, sub: e.en + ' · ' + e.catLabel, hash: '#/exercises/' + e.id, keys: (e.zh + ' ' + e.en + ' ' + e.catLabel + ' ' + e.primary.map(function (m) { return DB.muscleById[m].zh; }).join(' ')).toLowerCase() }); });
    DB.machines.forEach(function (m) { idx.push({ type: '器械', title: m.zh, sub: m.en, hash: '#/machines/' + m.id, keys: (m.zh + ' ' + m.en + ' ' + m.purpose).toLowerCase() }); });
    (DB.chapters || []).forEach(function (c) { idx.push({ type: '课程', title: '第 ' + c.no + ' 章 · ' + c.title, sub: c.subtitle, hash: '#/academy/' + c.id, keys: (c.title + ' ' + c.subtitle).toLowerCase() }); });
    DB.foods.forEach(function (f) { idx.push({ type: '食物', title: f.name, sub: '¥' + f.price + ' · 蛋白 ' + f.protein + 'g', hash: '#/diet', keys: (f.name + ' ' + f.category).toLowerCase() }); });
    searchIndex = idx;
    return idx;
  }
  function doSearch(q) {
    var box = document.getElementById('searchResults');
    if (!box) return;
    q = (q || '').trim().toLowerCase();
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    var all = buildSearchIndex();
    var hits = all.filter(function (x) { return x.keys.indexOf(q) !== -1; }).slice(0, 12);
    if (!hits.length) { box.innerHTML = '<div class="sr-empty">没有找到 “' + P.views.esc(q) + '”。可以试试“深蹲”“胸大肌”“跑步机”“蛋白质”。</div>'; box.hidden = false; return; }
    box.innerHTML = hits.map(function (h, i) { return '<button type="button" class="sr-item" role="option" data-search-hash="' + h.hash + '"' + (i === 0 ? ' data-first="1"' : '') + '><span class="sr-type">' + h.type + '</span><span>' + P.views.esc(h.title) + '</span><span class="sr-sub">' + P.views.esc(h.sub) + '</span></button>'; }).join('');
    box.hidden = false;
  }

  /* ---------- boot ---------- */
  function handleActionClick(ev) {
    var t = ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!t) return false;
    var action = t.getAttribute('data-action');
    if (action === 'modal-nav') { ev.preventDefault(); var href = t.getAttribute('href'); closeModal(); navigate(href); return true; }
    if (ACTIONS[action]) { ev.preventDefault(); ACTIONS[action](t, ev); return true; }
    return false;
  }

  function init() {
    P.loadState();
    viewEl = document.getElementById('view');
    modalRoot = document.getElementById('modalRoot');
    toastEl = document.getElementById('toast');
    applyTheme();
    renderNav();

    document.addEventListener('click', function (ev) {
      if (handleActionClick(ev)) return;
      var closeT = ev.target.closest ? ev.target.closest('[data-modal-close]') : null;
      if (closeT) {
        if (ev.target === closeT && closeT.classList.contains('modal-backdrop')) closeModal();
        else if (closeT.classList.contains('modal-close') || closeT.tagName === 'BUTTON') closeModal();
        return;
      }
      var sr = ev.target.closest ? ev.target.closest('[data-search-hash]') : null;
      if (sr) { document.getElementById('globalSearch').value = ''; document.getElementById('searchResults').hidden = true; navigate(sr.getAttribute('data-search-hash')); return; }
      var navA = ev.target.closest ? ev.target.closest('#mobileNav a') : null;
      if (navA) setActiveNav(navA.getAttribute('data-view'));
    });

    document.getElementById('themeToggle').addEventListener('click', function () { setTheme(P.getState().ui.theme === 'light' ? 'dark' : 'light'); });
    document.getElementById('themeToggleMobile').addEventListener('click', function () { setTheme(P.getState().ui.theme === 'light' ? 'dark' : 'light'); });
    document.getElementById('openSettings').addEventListener('click', function () { openSettingsModal(false); });

    var gs = document.getElementById('globalSearch');
    gs.addEventListener('input', function () { doSearch(gs.value); });
    gs.addEventListener('focus', function () { if (gs.value.trim()) doSearch(gs.value); });
    gs.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { var first = document.querySelector('#searchResults [data-first]'); if (first) { ev.preventDefault(); gs.value = ''; document.getElementById('searchResults').hidden = true; navigate(first.getAttribute('data-search-hash')); } }
      if (ev.key === 'Escape') { gs.value = ''; document.getElementById('searchResults').hidden = true; gs.blur(); }
    });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest || !ev.target.closest('.search-wrap')) { var box = document.getElementById('searchResults'); if (box) box.hidden = true; }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { ev.preventDefault(); var g = document.getElementById('globalSearch'); if (g) g.focus(); }
      if (ev.key === 'Escape' && modalRoot && modalRoot.innerHTML) closeModal();
    });
    document.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'importFile') {
        var file = ev.target.files && ev.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var res = P.importState(String(reader.result || ''));
          if (!res.ok) { toast('导入失败：' + res.error); return; }
          closeModal(); applyTheme(); P.views.ui.review = { queue: [], idx: 0, revealed: false, selected: null, mode: null, sessionDone: null }; refresh(); toast('数据已导入并恢复');
        };
        reader.readAsText(file);
      }
    });

    root.addEventListener('hashchange', render);
    render();

    var st = P.getState();
    if (!st.profile.onboarded && !st.ui.onboardDismissed) {
      setTimeout(function () { if (!P.getState().profile.onboarded) openSettingsModal(true); }, 350);
    }
  }

  root.PFO.app = { render: render, refresh: refresh, navigate: navigate, toast: toast, openModalHTML: openModalHTML, closeModal: closeModal, openSettingsModal: openSettingsModal, setTheme: setTheme };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(window);
