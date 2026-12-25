(function (root) {
  'use strict';
  var P = root.PFO, DB = P.DB;
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var fmt = function (n, d) { if (n === null || n === undefined || !isFinite(n)) return '—'; var p = Math.pow(10, d === undefined ? 0 : d); return String(Math.round(n * p) / p); };
  var ui = {
    selectedMuscle: 'pectoralis_major',
    exCat: 'all', exQ: '', exKeyOnly: false,
    chTab: 'novice', chapterId: 'ch1',
    review: { queue: [], idx: 0, revealed: false, selected: null, mode: null, sessionDone: null },
    dietScene: 'canteen'
  };
  var dietCache = {};

  function mName(id) { var m = DB.muscleById[id]; return m ? m.zh : id; }
  function exName(id) { var e = DB.exById[id]; return e ? e.zh : id; }
  function todayDaily() {
    var k = P.dateKey();
    var st = P.getState();
    if (!st.daily[k]) st.daily[k] = { water: 0, sleep: '', protein: '' };
    return st.daily[k];
  }
  function getDietForToday() {
    var st = P.getState(), t = P.profileTargets(st.profile);
    if (!t.kcalTarget || !t.protein) return null;
    var scene = st.diet.scene || 'canteen', budget = P.num(st.diet.budget) || P.num(st.profile.budget) || 25;
    var key = [scene, budget, t.kcalTarget, t.protein.mid].join('|');
    if (!dietCache[key]) dietCache[key] = P.solveDiet(scene, budget, t.kcalTarget, t.protein.mid, DB.foods);
    return dietCache[key];
  }
  function sceneName(s) { return ({ canteen: '食堂版', delivery: '外卖版', store: '便利店版', mixed: '混合版' })[s] || s; }
  function dailyKeyFor(d) { return P.dateKey(d); }

  /* ================= DASHBOARD ================= */
  function renderDashboard() {
    var st = P.getState(), p = st.profile;
    var now = new Date(), todayKey = P.dateKey(now);
    var t = P.profileTargets(p);
    var today = P.getTodayTraining(p, st.planStart, now);
    var daily = todayDaily();
    var week = P.getWeekCompletion(st.workouts, now);
    var doneToday = (st.workouts || []).some(function (w) { return w.date === todayKey; });
    var diet = getDietForToday();
    var incomplete = !p.onboarded || !p.weight || !p.height || !p.age;

    var html = '';
    html += '<div class="page-head"><div><h1>今日训练驾驶舱</h1><p class="page-sub">' + P.fmtDateZh(now) + ' · ' + (p.onboarded ? ('第 ' + today.week + ' 周 · ' + today.schedule.name) : '尚未完成初始设置') + '</p></div>' +
      '<div class="page-actions">' + (today.isRest ? '' : '<button class="btn btn-primary" type="button" data-action="start-today">开始训练</button>') + '<a class="btn btn-ghost" href="#/plan">查看计划</a></div></div>';

    if (incomplete) {
      html += '<div class="setup-banner"><div><b>先完成 1 分钟初始设置</b>：填写身高、体重、年龄、目标与每周训练天数，才能生成你的训练与饮食目标。未填写前不会显示捏造的个性化数字。</div><button class="btn btn-primary btn-sm" type="button" data-action="open-settings">填写身体数据</button></div>';
    }
    if (st.activeWorkout) {
      html += '<div class="resume-banner"><div><b>有一场未结束的训练</b>：' + esc(st.activeWorkout.sessionName || '训练') + ' · 已保存进度。</div><div style="display:flex;gap:8px"><button class="btn btn-primary btn-sm" type="button" data-action="resume-workout">继续训练</button><button class="btn btn-ghost btn-sm" type="button" data-action="discard-workout">放弃</button></div></div>';
    }

    html += '<div class="dash-top">';

    if (!today.isRest && today.session) {
      var s = today.session;
      var muscles = [];
      s.items.forEach(function (it) { (it.ex.primary || []).forEach(function (m) { if (muscles.indexOf(m) === -1) muscles.push(m); }); });
      html += '<section class="hero-card"><div class="hero-eyebrow">今天 · ' + esc(s.weekday) + ' · 第 ' + s.week + ' 周</div>' +
        '<h2 class="hero-title">' + esc(s.name) + ' · ' + esc(s.focus) + '</h2>' +
        '<p class="hero-desc">' + (doneToday ? '今天已完成一次训练，以下为计划内容，可复习动作或再练一次（注意恢复）。' : '按顺序完成以下动作。组间休息按标注执行，RIR 表示结束时还保留的余力次数。') + '</p>' +
        '<div class="today-focus">' + muscles.map(function (m) { return '<span class="pill pill-accent">' + esc(mName(m)) + '</span>'; }).join('') + '<span class="pill">预计 ' + s.estMinutes + ' 分钟</span><span class="pill">' + s.items.length + ' 个动作</span></div>' +
        '<div class="exercise-lines">' + s.items.map(function (it, i) {
          return '<div class="exercise-line"><span class="idx">' + (i + 1) + '</span><span class="nm">' + esc(it.name) + '</span><span class="sp">' + it.targetSets + ' 组 × ' + esc(it.reps) + ' · 休 ' + it.rest + 's · RIR ' + esc(it.rir) + '</span></div>';
        }).join('') + '</div>' +
        '<div class="today-actions"><button class="btn btn-primary btn-lg" type="button" data-action="start-today">开始训练</button>' +
        '<span class="muted small">完成一组后自动开始休息倒计时；也可跳过、替换动作或提前结束。</span></div></section>';
    } else {
      var nx = today.next;
      html += '<section class="hero-card rest-card"><div class="hero-eyebrow">今天 · ' + P.weekdayLabel(now) + ' · 第 ' + today.week + ' 周</div>' +
        '<h2 class="hero-title">今天休息，恢复也是训练的一部分</h2>' +
        '<p class="hero-desc">肌肉在休息与睡眠中修复。可以散步 20–30 分钟、做轻松拉伸，保证 7 小时以上睡眠。</p>' +
        (nx ? '<div class="exercise-lines"><div class="exercise-line"><span class="idx">→</span><span class="nm">下一次：' + esc(nx.session.name) + ' · ' + esc(nx.session.focus) + '</span><span class="sp">' + esc(nx.weekday) + ' · 第 ' + nx.week + ' 周 · 约 ' + nx.session.estMinutes + ' 分钟</span></div></div>' +
          '<div class="today-actions"><button class="btn btn-primary" type="button" data-action="start-next">提前开始下一次训练</button><a class="btn btn-ghost" href="#/safety">看恢复指南</a></div>' : '') + '</section>';
    }

    var plannedProtein = diet && diet.ok ? diet.protein : null;
    var loggedProtein = P.num(daily.protein);
    var proteinPct = t.protein ? Math.min(100, (loggedProtein || 0) / t.protein.mid * 100) : 0;
    html += '<div class="dash-right">' +
      '<section class="card card-pad"><div class="card-head"><h2>今日饮食</h2><a class="small" href="#/diet">调整方案</a></div>' +
      (t.protein ? '<div class="protein-ring-row">' + P.svg.donut(proteinPct, '蛋白质进度') + '<div class="diet-mini"><div>蛋白质目标 <b>' + t.protein.mid + ' g</b> <span class="faint">（' + ((P.num(p.weight) || 0) ? (p.goal === 'cut' ? 1.8 : (p.goal === 'muscle' ? 1.6 : 1.5)) : '—') + ' g/kg，范围 ' + t.protein.low + '–' + t.protein.high + ' g）</span></div>' +
        '<div style="margin-top:4px">今日已记录 <b>' + (loggedProtein !== null ? loggedProtein + ' g' : '未记录') + '</b></div>' +
        '<div>预算 <b>¥' + (P.num(st.diet.budget) || P.num(p.budget) || 25) + '</b> · ' + sceneName(st.diet.scene || 'canteen') + (diet && diet.ok ? ' · 方案约 <b>¥' + diet.cost + '</b> / ' + diet.protein + ' g 蛋白 / ' + diet.kcal + ' kcal' : '') + '</div></div></div>'
        : '<p class="diet-mini">填写体重后显示蛋白质目标与饮食方案。</p>') +
      (diet && diet.ok && diet.warnings.length ? '<div class="notice notice-warn" style="margin-top:10px">' + esc(diet.warnings[0]) + '</div>' : '') +
      '</section>' +
      '<section class="card card-pad"><div class="card-head"><h2>今日记录</h2><span class="card-sub">自动保存在本机</span></div>' +
      '<div class="quick-logs">' +
      '<div class="quick-log"><div class="ql-lab">饮水</div><div class="ql-val" id="waterVal">' + (P.num(daily.water) || 0) + ' ml</div><div class="ql-btns"><button class="mini-btn" type="button" data-action="water-add" data-ml="250">+250 ml</button><button class="mini-btn" type="button" data-action="water-add" data-ml="-250">−250</button></div></div>' +
      '<div class="quick-log"><div class="ql-lab">睡眠（小时）</div><div class="ql-btns" style="margin-top:6px"><input aria-label="睡眠小时" type="number" step="0.5" min="0" max="24" style="min-height:34px;padding:4px 8px" data-daily="sleep" value="' + esc(daily.sleep || '') + '" placeholder="如 7.5"><button class="mini-btn" type="button" data-action="save-daily">保存</button></div><div class="ql-btns"><span class="faint" style="font-size:10.5px">健康成人建议 7 小时以上</span></div></div>' +
      '<div class="quick-log"><div class="ql-lab">蛋白质摄入（g，可选）</div><div class="ql-btns" style="margin-top:6px"><input aria-label="蛋白质摄入克数" type="number" step="1" min="0" style="min-height:34px;padding:4px 8px" data-daily="protein" value="' + esc(daily.protein || '') + '" placeholder="如 90"><button class="mini-btn" type="button" data-action="save-daily">保存</button></div></div>' +
      '<div class="quick-log"><div class="ql-lab">今日训练</div><div class="ql-val" style="font-size:14px">' + (doneToday ? '已完成' : (today.isRest ? '休息日' : '未完成')) + '</div><div class="ql-btns"><span class="faint" style="font-size:10.5px">' + (doneToday ? '本周已练 ' + week.filter(function (d) { return d.done; }).length + ' 天' : '完成后自动记录') + '</span></div></div>' +
      '</div></section></div></div>';

    html += '<section class="card card-pad section-gap"><div class="card-head"><h2>本周训练节奏</h2><span class="card-sub">' + (today.schedule ? today.schedule.desc : '') + '</span></div><div class="week-strip">' +
      week.map(function (d) { return '<div class="week-day' + (d.done ? ' done' : '') + (d.isToday ? ' today' : '') + '"><b>' + d.wd + '</b>' + (d.done ? '已训练' : (d.isToday ? '今天' : '—')) + '</div>'; }).join('') +
      '</div></section>';

    if (today.next && !today.isRest) {
      html += '<section class="card card-pad section-gap"><div class="card-head"><h2>下一次训练</h2><span class="card-sub">' + esc(today.next.weekday) + ' · 第 ' + today.next.week + ' 周</span></div><div class="exercise-line"><span class="nm">' + esc(today.next.session.name) + ' · ' + esc(today.next.session.focus) + '</span><span class="sp">约 ' + today.next.session.estMinutes + ' 分钟 · ' + today.next.session.items.length + ' 个动作</span></div></section>';
    }
    return html;
  }

  /* ================= ANATOMY ================= */
  function renderAnatomy(params) {
    var st = P.getState();
    if (params.id && DB.muscleById[params.id]) ui.selectedMuscle = params.id;
    var sel = DB.muscleById[ui.selectedMuscle] || DB.muscles[0];
    var html = '<div class="page-head"><div><h1>人体肌肉图谱</h1><p class="page-sub">点击正面 / 背面示意 SVG 上的肌肉，或点击下方名称。图谱为自绘示意，用于学习发力与肌群关系，不是医学影像。</p></div></div>';
    html += '<div class="anatomy-layout"><section class="card map-panel"><div class="map-toolbar"><span class="card-sub">正面 · 背面（示意）</span><span class="pill pill-purple">' + DB.muscles.length + ' 个肌群位点</span></div>' +
      '<div class="map-wrap"><div class="map-col"><h3>正面 Front</h3>' + (DB.svgFront || '') + '</div><div class="map-col"><h3>背面 Back</h3>' + (DB.svgBack || '') + '</div></div>' +
      '<div class="map-legend">' + DB.muscles.map(function (m) { return '<button type="button" class="legend-btn' + (m.id === sel.id ? ' on' : '') + '" data-action="select-muscle" data-id="' + m.id + '">' + esc(m.zh) + '</button>'; }).join('') + '</div>' +
      '<p class="small muted" style="margin-top:10px">解剖学参考：OpenStax <em>Anatomy and Physiology 2e</em>（CC BY 4.0）与通用运动解剖教材；本 SVG 为原创简化示意。</p></section>';

    var synergists = (sel.synergists || []).map(function (id) { return '<button type="button" class="legend-btn" data-action="select-muscle" data-id="' + id + '">' + esc(mName(id)) + '</button>'; }).join('');
    var exercises = (sel.exercises || []).map(function (id) { return '<a class="ex-chip" href="#/exercises/' + id + '">' + esc(exName(id)) + '</a>'; }).join('');
    html += '<section class="card muscle-detail"><div class="md-head"><div><div class="md-name">' + esc(sel.zh) + '</div><div class="md-en">' + esc(sel.en) + ' · ' + (sel.view === 'front' ? '正面' : '背面') + ' · ' + esc(sel.group) + '</div></div><span class="pill pill-accent">' + esc(sel.group) + '</span></div>' +
      '<div class="md-block"><h4>解剖位置</h4><p>' + esc(sel.position) + '</p></div>' +
      '<div class="md-block"><h4>生理功能</h4><p>' + esc(sel.function) + '</p></div>' +
      '<div class="md-block"><h4>如何发力</h4><p>' + esc(sel.activation) + '</p></div>' +
      '<div class="md-block"><h4>常见训练错误</h4><ul>' + (sel.mistakes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="md-block"><h4>协同 / 相关肌群</h4><div class="chips-inline">' + synergists + '</div></div>' +
      '<div class="md-block"><h4>推荐训练动作</h4><div class="ex-chips">' + exercises + '</div></div>' +
      (sel.note ? '<p class="small muted" style="margin-top:10px">' + esc(sel.note) + '</p>' : '') + '</section></div>';
    return html;
  }

  /* ================= EXERCISES ================= */
  function renderExercises(params) {
    if (params.id && DB.exById[params.id]) return renderExerciseDetail(DB.exById[params.id]);
    var cats = [['all', '全部'], ['bodyweight', '徒手'], ['dumbbell', '哑铃'], ['barbell', '杠铃'], ['machine', '固定器械'], ['cable', '绳索']];
    var html = '<div class="page-head"><div><h1>健身动作百科</h1><p class="page-sub">' + DB.exercises.length + ' 个动作 · 按器械分类 · 点击卡片查看分步示意、发力要点、常见错误与新手训练量。带“重点”标签的是 12 个核心动作。</p></div></div>';
    html += '<div class="filter-bar"><div class="search-mini"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg><input id="exSearch" type="search" placeholder="搜索动作名称…" aria-label="搜索动作" value="' + esc(ui.exQ) + '"></div>' +
      '<div class="chips" id="exChips">' + cats.map(function (c) { return '<button type="button" class="chip' + (ui.exCat === c[0] ? ' on' : '') + '" data-action="ex-cat" data-cat="' + c[0] + '">' + c[1] + '</button>'; }).join('') +
      '<button type="button" class="chip' + (ui.exKeyOnly ? ' on' : '') + '" data-action="ex-key">仅重点动作</button></div></div>';
    html += '<div class="ex-grid" id="exGrid">' + DB.exercises.map(function (ex) {
      var search = (ex.zh + ' ' + ex.en + ' ' + ex.primary.map(mName).join(' ') + ' ' + ex.catLabel).toLowerCase();
      return '<a class="ex-card" href="#/exercises/' + ex.id + '" data-cat="' + ex.cat + '" data-key="' + (ex.key ? '1' : '0') + '" data-search="' + esc(search) + '">' +
        '<div class="ex-thumb">' + (ex.key ? '<span class="key-mark">重点动作</span>' : '') + P.svg.exercise(ex.pattern, { compact: true }) + '</div>' +
        '<div class="ex-body"><h3>' + esc(ex.zh) + '</h3><div class="en">' + esc(ex.en) + '</div><div class="meta"><span class="pill">' + esc(ex.catLabel) + '</span><span class="pill pill-accent">' + esc(mName(ex.primary[0])) + '</span><span class="pill">' + esc(ex.diffLabel) + '</span></div></div></a>';
    }).join('') + '</div><div class="empty hidden" id="exEmpty">没有匹配的动作，换个关键词或分类试试。</div><p class="small faint" style="margin-top:12px">动作示意图为原创简化线条图，用于理解姿势与运动轨迹；不能替代真人教学或教练现场纠正。</p>';
    return html;
  }
  function applyExerciseFilter() {
    if (typeof document === 'undefined') return;
    var cards = Array.prototype.slice.call(document.querySelectorAll('#exGrid .ex-card'));
    var q = (ui.exQ || '').trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var okCat = ui.exCat === 'all' || c.getAttribute('data-cat') === ui.exCat;
      var okKey = !ui.exKeyOnly || c.getAttribute('data-key') === '1';
      var okQ = !q || c.getAttribute('data-search').indexOf(q) !== -1;
      var show = okCat && okKey && okQ;
      c.classList.toggle('hidden', !show);
      if (show) shown++;
    });
    var empty = document.getElementById('exEmpty');
    if (empty) empty.classList.toggle('hidden', shown > 0);
  }
  function renderExerciseDetail(ex) {
    var st = P.getState();
    var bookmarked = !!st.bookmarks.exercises[ex.id];
    var html = '<div class="page-head"><div><a class="small" href="#/exercises">← 返回动作百科</a><h1 style="margin-top:6px">' + esc(ex.zh) + (ex.key ? ' <span class="pill pill-purple" style="vertical-align:middle">重点动作</span>' : '') + '</h1><p class="page-sub">' + esc(ex.en) + ' · ' + esc(ex.catLabel) + ' · 难度：' + esc(ex.diffLabel) + '</p></div>' +
      '<div class="page-actions"><button class="btn btn-ghost" type="button" data-action="bookmark-ex" data-id="' + ex.id + '">' + (bookmarked ? '已收藏' : '收藏动作') + '</button><button class="btn btn-primary" type="button" data-action="start-exercise" data-id="' + ex.id + '">单独练这个动作</button></div></div>';
    html += '<div class="ex-detail-grid"><div class="card ex-figure-card"><div class="ex-figure">' + P.svg.exercise(ex.pattern) + '</div><p class="figure-caption">分步示意图 · 起始 → 完成（原创线条图，非实拍）</p>' +
      '<div class="media-links">' + ex.videos.map(function (v, i) { return '<a class="media-link" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l14 8-14 8z"/></svg>' + esc(v.site) + '</a>'; }).join('') + '<a class="media-link" href="https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction" target="_blank" rel="noopener noreferrer">解剖参考 OpenStax</a></div>' +
      '<p class="small faint" style="margin-top:8px">' + esc(ex.videoNote) + ' YouTube 链接在部分网络环境可能无法直接访问，可优先使用 Bilibili 搜索。</p>' +
      '<div class="info-sec"><h3>训练量与难度</h3><p>' + esc(ex.volume) + '</p></div>' +
      '<div class="info-sec"><h3>替代动作</h3><div class="ex-chips">' + (ex.alt || []).map(function (id) { return '<a class="ex-chip" href="#/exercises/' + id + '">' + esc(exName(id)) + '</a>'; }).join('') + '</div></div></div>';

    html += '<div><section class="card card-pad"><div class="kv-grid"><div class="kv"><span class="k">主要训练肌肉</span><span class="v"><div class="ex-chips">' + ex.primary.map(function (id) { return '<a class="ex-chip" href="#/anatomy/' + id + '">' + esc(mName(id)) + '</a>'; }).join('') + '</div></span></div>' +
      '<div class="kv"><span class="k">次要训练肌肉</span><span class="v"><div class="ex-chips">' + (ex.secondary.length ? ex.secondary.map(function (id) { return '<a class="ex-chip" href="#/anatomy/' + id + '">' + esc(mName(id)) + '</a>'; }).join('') : '<span class="muted small">无 / 资料未单列</span>') + '</div></span></div></div>' +
      '<div class="info-sec"><h3>起始姿势</h3><p>' + esc(ex.start) + '</p></div>' +
      '<div class="info-sec"><h3>动作执行步骤</h3><ol class="number-list">' + ex.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="info-sec"><h3>呼吸方式</h3><p>' + esc(ex.breathing) + '</p></div>' +
      '<div class="info-sec"><h3>正确发力方式</h3><p>' + esc(ex.cue) + '</p></div></section>' +

      '<section class="card card-pad" style="margin-top:14px"><div class="info-sec" style="margin-top:0"><h3>正确要点 vs 常见错误</h3>' +
      '<div class="compare"><div class="compare-col good"><h4>正确要点</h4><p>' + esc(ex.cue) + '</p></div><div class="compare-col bad"><h4>常见错误</h4><ul>' + ex.mistakes.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div></div></div>' +
      '<div class="info-sec"><h3>安全注意事项</h3><div class="notice notice-warn">' + esc(ex.safety) + '</div></div></section></div></div>';
    return html;
  }

  /* ================= MACHINES ================= */
  function renderMachines(params) {
    if (params.id && DB.machineById[params.id]) {
      var m = DB.machineById[params.id];
      return '<div class="page-head"><div><a class="small" href="#/machines">← 返回器械识别</a><h1 style="margin-top:6px">' + esc(m.zh) + '</h1><p class="page-sub">' + esc(m.en) + '</p></div></div>' +
        '<div class="machine-detail-grid"><section class="card machine-big-icon">' + P.svg.machine(m.icon) + '<p class="figure-caption">器械外观示意图 · 原创线条图，以现场实物为准</p>' +
        '<div class="info-sec"><h3>是什么 / 用来做什么</h3><p>' + esc(m.purpose) + '</p></div><div class="info-sec"><h3>如何认出它</h3><p>' + esc(m.identify) + '</p></div></section>' +
        '<div><section class="card card-pad"><div class="info-sec" style="margin-top:0"><h3>调节方法</h3><ol class="number-list">' + m.adjust.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
        '<div class="info-sec"><h3>使用步骤</h3><ol class="number-list">' + m.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
        '<div class="info-sec"><h3>注意事项</h3><div class="notice notice-warn"><ul class="bullet-list warn">' + m.cautions.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div></div>' +
        '<p class="small faint" style="margin-top:12px">不确定器械怎么调时，先看机器上的图示或询问健身房工作人员，不要直接上大重量。</p></section></div></div>';
    }
    var html = '<div class="page-head"><div><h1>健身房器械识别指南</h1><p class="page-sub">' + DB.machines.length + ' 类常见器械：先认外观，再看用途、调节方法、使用步骤与注意事项。示意图为原创线条图，帮你在健身房快速对上号。</p></div></div>';
    html += '<div class="machine-grid">' + DB.machines.map(function (m) {
      return '<a class="machine-card" href="#/machines/' + m.id + '" style="text-decoration:none"><div class="machine-icon">' + P.svg.machine(m.icon) + '</div><h3>' + esc(m.zh) + '</h3><div class="en">' + esc(m.en) + '</div><p class="purpose">' + esc(m.purpose.split('。')[0]) + '。</p></a>';
    }).join('') + '</div><div class="notice" style="margin-top:16px">进入不熟悉的健身房时：先看有氧区（跑步机、椭圆机）→ 固定器械区（有靠垫和插片配重）→ 自由重量区（哑铃、杠铃、深蹲架、卧推架）。不确定就先问工作人员。</div>';
    return html;
  }

  /* ================= PLAN ================= */
  function renderPlan() {
    var st = P.getState(), p = st.profile;
    var now = new Date();
    var schedule = P.getSchedule(p);
    var wk = P.planWeekIndex(st.planStart, now);
    var winfo = P.getWeekInfo(st.planStart, now);
    var today = P.getTodayTraining(p, st.planStart, now);
    var html = '<div class="page-head"><div><h1>科学训练计划</h1><p class="page-sub">基于 ACSM/NSCA 新手抗阻原则的 12 周路线：先技术，再容量，最后强度；每周都有明确的学习目标、训练内容与进阶条件。</p></div>' +
      '<div class="page-actions"><button class="btn btn-ghost" type="button" data-action="open-settings">修改身体数据 / 器械</button>' + (!st.planStart ? '<button class="btn btn-primary" type="button" data-action="start-plan">从今天开始计划</button>' : '<button class="btn btn-ghost" type="button" data-action="restart-plan">重新开始 12 周</button>') + '</div></div>';

    if (!p.onboarded) html += '<div class="setup-banner"><div>请先完成初始设置（身高、体重、目标、每周天数），计划会按你的选择生成并显示个性化说明。</div><button class="btn btn-primary btn-sm" type="button" data-action="open-settings">去设置</button></div>';

    html += '<div class="plan-layout"><div>';
    html += '<div class="card card-pad"><div class="card-head"><div><h2>当前方案 · ' + esc(schedule.name) + '</h2><div class="card-sub">' + esc(schedule.desc) + '</div></div><div class="chips">' + ['2', '3', '4'].map(function (k) { return '<button type="button" class="chip' + (String(p.daysPerWeek) === k ? ' on' : '') + '" data-action="set-days" data-days="' + k + '">每周 ' + k + ' 练</button>'; }).join('') + '</div></div>';
    if (p.equipment === 'home') html += '<div class="notice notice-accent" style="margin-bottom:12px">当前为「居家徒手 + 哑铃」模式：杠铃/器械动作会自动替换为同肌群的哑铃或徒手替代动作（卡片中会标注原动作）。</div>';
    schedule.days.forEach(function (day) {
      var s = P.buildSession(day, wk, p);
      html += '<div class="day-card" style="margin-top:12px"><div class="day-head"><h3>' + esc(s.name) + '</h3><span class="pill">' + esc(s.focus) + '</span><span class="wd">' + esc(day.weekday) + ' · 预计 ' + s.estMinutes + ' 分钟</span></div><div class="plan-item-list">' +
        s.items.map(function (it) { return '<div class="plan-item"><span class="nm">' + esc(it.name) + (it.replacedFrom ? ' <span class="faint">（替代 ' + esc(it.replacedFrom) + '）</span>' : '') + '</span><span class="sp">' + it.targetSets + ' × ' + esc(it.reps) + ' · 休 ' + it.rest + 's · RIR ' + esc(it.rir) + '</span></div>'; }).join('') +
        '</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="start-day" data-day="' + day.key + '">开始这个训练</button><a class="btn btn-ghost btn-sm" href="#/exercises">查看动作百科</a></div></div>';
    });
    html += '</div>';

    html += '<div class="card card-pad" style="margin-top:14px"><div class="card-head"><h2>12 周成长路线图</h2><span class="card-sub">' + (st.planStart ? '当前第 ' + wk + ' 周' : '尚未开始 · 先浏览') + '</span></div><div class="roadmap">' +
      DB.plan.weeks.map(function (w) {
        return '<details class="week-card' + (w.week === wk && st.planStart ? ' cur' : '') + '"' + (w.week === wk && st.planStart ? ' open' : '') + '><summary><span class="wno">W' + String(w.week).padStart(2, '0') + '</span><span class="wtheme">' + esc(w.theme) + '</span><span class="wphase">' + esc(w.phase) + '</span></summary>' +
          '<div class="week-body"><div class="wb"><label>学习目标</label><p>' + esc(w.learn) + '</p></div><div class="wb"><label>训练内容</label><p>' + esc(w.train) + '</p></div><div class="wb"><label>技术掌握要求</label><p>' + esc(w.technique) + '</p></div><div class="wb"><label>恢复要求</label><p>' + esc(w.recovery) + '</p></div><div class="wb full"><label>进阶条件</label><p>' + esc(w.advance) + '</p></div></div></details>';
      }).join('') + '</div></div>';
    html += '</div>';

    html += '<aside class="plan-side"><section class="card card-pad week-progress"><div class="card-sub">计划进度</div><div class="num">第 ' + wk + ' / 12 周</div><div class="week-pills">' +
      DB.plan.weeks.map(function (w) { return '<div class="week-pill' + (w.week === wk ? ' cur' : (w.week < wk ? ' done' : '')) + '" title="第' + w.week + '周">' + w.week + '</div>'; }).join('') + '</div>' +
      (winfo ? '<div class="small muted"><b style="color:var(--ink2)">本周主题：' + esc(winfo.theme) + '</b><br>' + esc(winfo.phase) + ' · ' + (st.planStart ? '开始于 ' + esc(st.planStart) : '尚未开始') + '</div>' : '') +
      '<div class="small muted">新手默认 2–3 次全身训练；每次训练前 5–10 分钟热身，结束可做低强度放松。</div></section>' +
      '<section class="card card-pad"><div class="card-head"><h2>看懂三个词</h2></div><div class="small muted" style="display:flex;flex-direction:column;gap:7px"><div><b style="color:var(--ink2)">渐进超负荷</b>：随着适应逐步加重量、次数或组数，而不是每天都加。</div><div><b style="color:var(--ink2)">RIR</b>：一组结束时还能再做几次。RIR 2–3 = 保留 2–3 次余力。</div><div><b style="color:var(--ink2)">容量</b>：组数 × 次数 × 重量；增肌更常用“每肌群每周有效组数”衡量。</div></div><div style="margin-top:10px"><a class="btn btn-ghost btn-sm" href="#/academy/ch8">去学院学第 8 章</a></div></section>' +
      '<section class="card card-pad"><div class="card-head"><h2>安全提示</h2></div><p class="small muted">如果出现关节尖锐痛、胸闷、头晕或放射性麻木，立即停止训练并寻求专业帮助。不要盲目挑战极限重量。</p></section></aside></div>';
    return html;
  }

  /* ================= DIET ================= */
  function renderDiet() {
    var st = P.getState(), p = st.profile;
    var t = P.profileTargets(p);
    var scene = st.diet.scene || 'canteen';
    var budget = P.num(st.diet.budget) || P.num(p.budget) || 25;
    var hasTargets = !!(t.kcalTarget && t.protein);
    var res = hasTargets ? (dietCache[[scene, budget, t.kcalTarget, t.protein.mid].join('|')] || (dietCache[[scene, budget, t.kcalTarget, t.protein.mid].join('|')] = P.solveDiet(scene, budget, t.kcalTarget, t.protein.mid, DB.foods))) : null;

    var html = '<div class="page-head"><div><h1>¥25 低预算饮食系统</h1><p class="page-sub">以上海食堂、外卖、便利店为场景估算价格与营养（非实时价格）。默认预算不断强调：先保证蛋白质与总热量，再谈花得更少。</p></div></div>';
    if (!hasTargets) html += '<div class="setup-banner"><div>需要先在“我的数据”填写<strong>身高、体重、年龄、性别</strong>，才能计算热量与蛋白质目标并生成个性化组合。在此之前不会用默认体重编造结果。</div><button class="btn btn-primary btn-sm" type="button" data-action="open-settings">填写数据</button></div>';

    html += '<div class="card card-pad"><div class="diet-controls"><div class="field"><label>每日预算（元）</label><input id="dietBudget" type="number" min="5" max="200" step="1" value="' + budget + '"></div>' +
      '<div class="field"><label>饮食场景</label><div class="chips">' + [['canteen', '食堂版'], ['delivery', '外卖版'], ['store', '便利店版'], ['mixed', '混合版']].map(function (s) { return '<button type="button" class="chip' + (scene === s[0] ? ' on' : '') + '" data-action="diet-scene" data-scene="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>目标（来自你的数据）</label><div class="small muted" style="padding-top:6px">' + (t.kcalTarget ? '约 ' + t.kcalTarget + ' kcal · 蛋白质 ' + t.protein.mid + ' g (范围 ' + t.protein.low + '–' + t.protein.high + ' g)' : '填写数据后生成') + '</div></div>' +
      '<button class="btn btn-primary" type="button" data-action="diet-calc" style="margin-left:auto">重新计算</button></div>';

    if (res && res.ok) {
      var b = res.budget;
      html += '<div class="diet-summary-stats" style="margin-top:16px"><div class="stat"><div class="num">¥' + fmt(res.cost, 1) + '</div><div class="lab">方案估算花费 / 预算 ¥' + b + '</div><div class="sub">结余 ¥' + fmt(res.remaining, 1) + '</div></div>' +
        '<div class="stat"><div class="num">' + res.kcal + '</div><div class="lab">千卡 / 目标 ' + t.kcalTarget + '</div><div class="sub">目标来自 TDEE 估算</div></div>' +
        '<div class="stat"><div class="num">' + fmt(res.protein, 1) + ' g</div><div class="lab">蛋白质 / 目标 ' + t.protein.mid + ' g</div><div class="sub">每元约 ' + res.proteinPerYuan + ' g 蛋白质</div></div>' +
        '<div class="stat"><div class="num">' + res.carbs + ' / ' + res.fat + '</div><div class="lab">碳水 g / 脂肪 g</div><div class="sub">总热量由食物估算累加</div></div></div>';
      html += '<div class="macro-bars"><div class="macro-row p"><span>蛋白质</span><div class="bar"><i style="width:' + Math.min(100, res.protein / t.protein.mid * 100) + '%"></i></div><span class="val">' + fmt(res.protein, 1) + ' / ' + t.protein.mid + ' g</span></div>' +
        '<div class="macro-row c"><span>碳水</span><div class="bar"><i style="width:' + Math.min(100, res.carbs / 280 * 100) + '%"></i></div><span class="val">' + res.carbs + ' g</span></div>' +
        '<div class="macro-row f"><span>脂肪</span><div class="bar"><i style="width:' + Math.min(100, res.fat / 80 * 100) + '%"></i></div><span class="val">' + res.fat + ' g</span></div></div>' +
        '<p class="small faint" style="margin-top:6px">宏量条仅作相对示意（碳水/脂肪无个性化目标，按常见范围显示）。</p>';
      (res.warnings || []).forEach(function (w) { html += '<div class="notice notice-warn" style="margin-top:10px">' + esc(w) + '</div>'; });
      if (res.adequate) html += '<div class="notice notice-accent" style="margin-top:10px">该预算下可组合出接近热量与蛋白质目标的方案。请把估算当作起点，根据体重趋势与饥饿感调整。</div>';

      var slots = { breakfast: [], lunch: [], dinner: [], snack: [] };
      res.items.forEach(function (it) {
        var f = it.food, sl = f.slots || [];
        var primarySlot = (sl.indexOf('lunch') !== -1 || sl.indexOf('dinner') !== -1) ? 'main' : (sl.indexOf('breakfast') !== -1 ? 'breakfast' : 'snack');
        if (primarySlot === 'main') { slots.lunch.push(it); } else if (primarySlot === 'breakfast') { slots.breakfast.push(it); } else { slots.snack.push(it); }
      });
      function mealBlock(title, items) {
        if (!items.length) return '';
        return '<div class="meal-block"><h4>' + title + '</h4>' + items.map(function (it) {
          return '<div class="meal-food"><span>' + esc(it.food.name) + ' <span class="faint">× ' + it.count + '（' + esc(it.food.serving) + '）</span></span><span class="mf-r">¥' + fmt(it.subtotal, 1) + ' · ' + it.kcal + ' kcal · ' + fmt(it.protein, 1) + ' g 蛋白</span></div>';
        }).join('') + '</div>';
      }
      html += '<div class="card meal-card"><div class="card-head"><h2>' + sceneName(scene) + (res.adequate ? '参考组合' : '预算不足示意组合') + '</h2><span class="card-sub">共 ' + res.items.length + ' 种食物 · 覆盖早餐/午晚餐：' + ((res.coverage.breakfast ? '是' : '否') + ' / ' + ((res.coverage.lunch || res.coverage.dinner) ? '是' : '否')) + '</span></div>' +
        mealBlock('早餐与加餐', slots.breakfast.concat(slots.snack)) + mealBlock('午餐 / 晚餐', slots.lunch) + '</div>';
    } else if (res && !res.ok) {
      html += '<div class="notice notice-warn" style="margin-top:14px">' + esc(res.message) + '</div>';
    }
    html += '</div>';

    html += '<section class="card card-pad section-gap"><div class="card-head"><div><h2>食物营养与预算数据库</h2><div class="card-sub">' + DB.foods.length + ' 种常见食物 · 价格为 2025–2026 上海城市估算区间，非实时价格</div></div></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>食物</th><th>参考份量</th><th>估算价格</th><th>热量 kcal</th><th>蛋白质 g</th><th>碳水 g</th><th>脂肪 g</th><th>每元蛋白 g</th><th>适合场景</th><th>来源说明</th></tr></thead><tbody>' +
      DB.foods.map(function (f) {
        return '<tr><td><b>' + esc(f.name) + '</b></td><td>' + esc(f.serving) + '</td><td>¥' + f.price + ' <span class="faint">(' + esc(f.priceRange) + ')</span></td><td>' + f.kcal + '</td><td>' + f.protein + '</td><td>' + f.carbs + '</td><td>' + f.fat + '</td><td class="protein-yuan">' + fmt(f.protein / f.price, 1) + '</td><td>' + f.scenes.map(function (s) { return '<span class="pill" style="margin:1px">' + ({ canteen: '食堂', delivery: '外卖', store: '便利店', mixed: '通用' })[s] + '</span>'; }).join('') + '</td><td class="faint small">' + esc(f.source) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="small faint" style="margin-top:10px">' + esc(DB.foodsDisclaimer || '') + '</p></section>';

    html += '<div class="grid-2 section-gap"><section class="card card-pad"><div class="card-head"><h2>低预算蛋白质性价比排行</h2><span class="card-sub">每 1 元约获得多少克蛋白质</span></div><table class="data" style="min-width:0"><thead><tr><th>食物</th><th>价格</th><th>蛋白</th><th>每元蛋白</th></tr></thead><tbody>' +
      DB.foods.slice().sort(function (a, b) { return b.protein / b.price - a.protein / a.price; }).slice(0, 8).map(function (f) { return '<tr><td><b>' + esc(f.name) + '</b>（' + esc(f.serving) + '）</td><td>¥' + f.price + '</td><td>' + f.protein + ' g</td><td class="protein-yuan">' + fmt(f.protein / f.price, 1) + ' g</td></tr>'; }).join('') + '</tbody></table></section>' +
      '<section class="card card-pad"><div class="card-head"><h2>三个实用原则</h2></div><ul class="bullet-list" style="font-size:13px"><li><b>先凑蛋白质：</b>每个正餐都放一个“掌心大小”的蛋白来源：鸡蛋、鸡胸/鸡腿、鱼、豆腐、豆干、即食鸡胸或牛奶豆浆。</li><li><b>食堂最省：</b>一份荤菜 + 一份素菜 + 米饭 + 鸡蛋，通常比外卖轻食便宜且蛋白充足；避免油炸、糖醋和大量汤汁。</li><li><b>外卖/便利店看标注：</b>优先选清蒸、卤、烤、少油清汤；便利店可组合“即食鸡胸 + 饭团/玉米 + 无糖豆浆”。</li></ul><p class="small muted" style="margin-top:10px">不强制购买蛋白粉、肌酸或任何补剂；食物优先。特殊疾病（肾病、糖尿病等）请咨询医生或注册营养师。</p></section></div>';
    return html;
  }

  /* ================= ACADEMY ================= */
  function renderAcademy(params) {
    var st = P.getState();
    if (params.id && DB.chapterById[params.id]) ui.chapterId = params.id;
    var ch = DB.chapterById[ui.chapterId] || DB.chapters[0];
    var progress = st.course[ch.id] || {};
    var refs = (ch.refs || []).map(function (id) { return (DB.references || {})[id]; }).filter(Boolean);
    var html = '<div class="page-head"><div><h1>运动科学知识学院</h1><p class="page-sub">10 章 · 从解剖、能量代谢到独立制定计划。每章含小白版、进阶版、生活化类比、可视化、总结与课后测试；标注“争议/经验”的内容不是定论。</p></div></div>';
    html += '<div class="academy-layout"><aside class="chapter-list">' + DB.chapters.map(function (c) {
      var done = st.course[c.id] && st.course[c.id].read;
      return '<button type="button" class="chapter-link' + (c.id === ch.id ? ' on' : '') + '" data-action="goto-chapter" data-id="' + c.id + '"><span class="num">' + String(c.no).padStart(2, '0') + '</span><span class="t">' + esc(c.title) + '</span>' + (done ? '<span class="done-mark">已学</span>' : '') + '</button>';
    }).join('') + '</aside>';

    html += '<article class="card chapter-view"><div class="chapter-head"><div class="card-sub">第 ' + ch.no + ' 章 · 约 ' + ch.minutes + ' 分钟</div><h2>' + esc(ch.title) + '</h2><div class="sub">' + esc(ch.subtitle) + '</div></div>' +
      '<div class="chapter-visual"><div class="ch-visual-title">可视化 · 先看图建立直觉</div>' + P.svg.courseVisual(ch.visual, ch) + '</div>' +
      '<div class="ch-tabs"><button type="button" class="ch-tab' + (ui.chTab === 'novice' ? ' on' : '') + '" data-action="ch-tab" data-tab="novice">小白版</button><button type="button" class="ch-tab' + (ui.chTab === 'advanced' ? ' on' : '') + '" data-action="ch-tab" data-tab="advanced">科学原理进阶版</button></div>' +
      '<div class="ch-body">' + (ui.chTab === 'advanced' ? ch.advanced : ch.novice).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="analogy"><b>生活化类比 · </b>' + esc(ch.analogy) + '</div>' +
      '<div class="summary-box"><h4>本章要点</h4><ul class="bullet-list" style="font-size:12.5px">' + ch.summary.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';

    var quizKey = ch.id;
    var doneQuiz = st.course[ch.id] && st.course[ch.id].quiz;
    html += '<div class="quiz"><h3>课后测试 · 先答再看解析</h3>' +
      ch.quiz.map(function (q, qi) {
        var chosen = doneQuiz ? doneQuiz.picks[qi] : null;
        var opts = q.options.map(function (o, oi) {
          var cls = '';
          if (doneQuiz) { if (oi === q.answer) cls = ' correct'; else if (oi === chosen && chosen !== q.answer) cls = ' wrong'; }
          return '<label class="quiz-opt' + cls + '"><input type="radio" name="quiz_' + ch.id + '_' + qi + '" value="' + oi + '"' + (doneQuiz ? ' disabled' : '') + '>' + '<span>' + esc(o) + '</span></label>';
        }).join('');
        return '<div class="quiz-q" data-q="' + qi + '"><div class="qtext"><span class="qnum">Q' + (qi + 1) + '</span><span>' + esc(q.q) + ' <span class="pill' + (q.kind && q.kind.indexOf('争议') !== -1 ? ' pill-purple' : ' pill-accent') + '">' + esc(q.kind || '共识') + '</span></span></div>' + opts +
          (doneQuiz ? '<div class="quiz-explain">' + (chosen === q.answer ? '回答正确。' : '正确答案：' + esc(q.options[q.answer]) + '。') + ' ' + esc(q.explain) + '</div>' : '') + '</div>';
      }).join('') +
      '<div class="quiz-actions">' + (!doneQuiz ? '<button class="btn btn-primary" type="button" data-action="quiz-submit" data-id="' + ch.id + '">提交答案</button>' : '<span class="quiz-score">得分：' + doneQuiz.score + ' / ' + doneQuiz.total + '</span><button class="btn btn-ghost btn-sm" type="button" data-action="quiz-reset" data-id="' + ch.id + '">重做测试</button>') +
      '<span class="small muted" id="quizMsg"></span></div></div>';

    html += '<div class="refs"><h4>参考资料</h4>' + refs.map(function (r) { return '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title) + ' <span class="faint">— ' + esc(r.note) + '</span></a>'; }).join('') + '</div>';
    html += '<div class="chips" style="margin-top:14px"><button class="btn btn-ghost btn-sm" type="button" data-action="mark-read" data-id="' + ch.id + '">' + (progress.read ? '已标记学完' : '标记本章已学完') + '</button>' +
      (ch.no > 1 ? '<button class="btn btn-ghost btn-sm" type="button" data-action="goto-chapter" data-id="' + DB.chapters[ch.no - 2].id + '">← 上一章</button>' : '') +
      (ch.no < DB.chapters.length ? '<button class="btn btn-primary btn-sm" type="button" data-action="goto-chapter" data-id="' + DB.chapters[ch.no].id + '">下一章 →</button>' : '<a class="btn btn-primary btn-sm" href="#/cards">去记忆训练</a>') + '</div></article></div>';
    return html;
  }

  /* ================= CARDS / SRS ================= */
  function renderCards() {
    var st = P.getState(), srs = st.srs;
    var cards = P.getCards();
    var stats = P.srsStats(cards, srs);
    var rv = ui.review;
    var html = '<div class="page-head"><div><h1>知识记忆训练</h1><p class="page-sub">Anki 式间隔重复：先揭晓答案，再评价掌握程度。共 ' + stats.total + ' 张卡，覆盖肌肉位置、动作、器械、营养、训练原理与安全。</p></div><div class="page-actions"><a class="btn btn-ghost" href="#/academy">回学院</a></div></div>';

    if (rv.queue.length && rv.idx < rv.queue.length) {
      var cid = rv.queue[rv.idx];
      var card = cards.filter(function (c) { return c.id === cid; })[0];
      if (!card) { rv.idx = rv.queue.length; }
      else {
        var fav = !!srs.favorites[card.id];
        var isLast = rv.idx === rv.queue.length - 1;
        html += '<div class="review-shell"><div class="card review-card"><div class="review-meta"><div><span class="pill pill-purple">' + esc(card.deck) + '</span> <span class="pill">' + esc(modeName(rv.mode)) + '</span></div><div style="display:flex;gap:6px;align-items:center"><span class="small muted">' + (rv.idx + 1) + ' / ' + rv.queue.length + '</span><button class="mini-btn" type="button" data-action="review-fav" data-id="' + card.id + '">' + (fav ? '已收藏 ★' : '收藏 ☆') + '</button></div></div>' +
          '<div class="review-q">' + esc(card.q) + '</div>' +
          (card.figure ? '<div class="review-figure" aria-label="题目示意图">' + card.figure + '</div>' : '') +
          '<div class="review-options">' + card.options.map(function (o, oi) {
            var cls = '';
            if (rv.revealed) { if (oi === card.answer) cls = ' correct'; else if (oi === rv.selected) cls = ' wrong'; }
            return '<button type="button" class="review-opt' + cls + '" data-action="review-answer" data-idx="' + oi + '"' + (rv.revealed ? ' disabled' : '') + '>' + String.fromCharCode(65 + oi) + '. ' + esc(o) + '</button>';
          }).join('') + '</div>';
        if (rv.revealed) {
          var correct = rv.selected === card.answer;
          html += '<div class="review-explain"><b>' + (correct ? '回答正确' : '回答错误，正确答案：' + card.options[card.answer]) + '</b> · ' + esc(card.explain || '') + '</div>' +
            '<div class="small muted" style="margin-top:10px">这张卡你掌握得怎么样？（评价后进入' + (isLast ? '本轮总结' : '下一张') + '）</div>' +
            '<div class="rating-row"><button type="button" class="rate-btn again" data-action="review-rate" data-q="0">重来<small>10 分钟后</small></button><button type="button" class="rate-btn" data-action="review-rate" data-q="1">困难<small>较短间隔</small></button><button type="button" class="rate-btn" data-action="review-rate" data-q="2">一般<small>按间隔增长</small></button><button type="button" class="rate-btn" data-action="review-rate" data-q="3">简单<small>较长间隔</small></button></div>';
        } else {
          html += '<div class="small muted" style="margin-top:12px">先选择一个答案。选完才会揭晓正确答案与解析，之后才能评价掌握程度。</div>';
        }
        html += '</div><div class="chips" style="margin-top:12px;justify-content:center"><button class="btn btn-ghost btn-sm" type="button" data-action="review-quit">结束本轮</button></div></div>';
        return html;
      }
    }

    if (rv.sessionDone) {
      var sd = rv.sessionDone;
      html += '<div class="review-shell"><div class="card review-card"><h2 style="font-size:20px">本轮完成</h2><p class="muted" style="margin:8px 0 14px">共完成 ' + sd.total + ' 张卡片，答对 ' + sd.right + ' 张（' + Math.round(sd.right / Math.max(1, sd.total) * 100) + '%）。答错的卡片已进入错题本，可用“仅错题”重练。</p><div class="chips"><button class="btn btn-primary" type="button" data-action="review-start" data-mode="due">继续今日复习</button><button class="btn btn-ghost" type="button" data-action="review-errors">只练错题</button><button class="btn btn-ghost" type="button" data-action="review-start" data-mode="fav">复习收藏</button><button class="btn btn-ghost" type="button" data-action="review-clear-summary">返回统计</button></div></div></div>';
    } else {
      html += '<div class="srs-top"><section class="card card-pad"><div class="card-head"><h2>掌握度</h2><span class="card-sub">已掌握 = 复习间隔 ≥ 21 天</span></div><div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:28px;font-weight:700">' + stats.mastered + '</span><span class="muted">/ ' + stats.total + ' 张已掌握</span></div><div class="mastery-bar" style="margin-top:10px"><i style="width:' + (stats.total ? stats.mastered / stats.total * 100 : 0) + '%"></i></div><div class="grid-3" style="margin-top:12px"><div class="stat"><div class="num">' + stats.due + '</div><div class="lab">今日到期</div></div><div class="stat"><div class="num">' + stats.fresh + '</div><div class="lab">未学习新卡</div></div><div class="stat"><div class="num">' + (stats.accuracy === null ? '—' : stats.accuracy + '%') + '</div><div class="lab">累计正确率</div></div></div></section>' +
        '<section class="card card-pad"><div class="card-head"><h2>开始训练</h2><span class="card-sub">先揭晓答案，再评价</span></div><div class="chips"><button class="btn btn-primary" type="button" data-action="review-start" data-mode="due">今日复习（到期 + 新卡）</button><button class="btn btn-ghost" type="button" data-action="review-start" data-mode="all">抽全部卡片</button><button class="btn btn-ghost" type="button" data-action="review-errors">仅错题（' + stats.mistakes + '）</button><button class="btn btn-ghost" type="button" data-action="review-start" data-mode="fav">收藏（' + stats.favorites + '）</button></div><p class="small muted" style="margin-top:10px">今日到期 ' + stats.due + ' 张；新卡 ' + stats.fresh + ' 张。每轮最多 20 张，答错自动进入错题本。</p><div class="chips" style="margin-top:10px"><span class="pill">错题 ' + stats.mistakes + '</span><span class="pill">收藏 ' + stats.favorites + '</span><span class="pill">已学习 ' + stats.seen + '</span></div></section></div>';
      html += '<div class="card card-pad"><div class="card-head"><h2>图鉴 · 卡片 deck</h2><span class="card-sub">按主题分布</span></div><div class="table-wrap"><table class="data"><thead><tr><th>Deck</th><th>卡片数</th><th>已掌握</th><th>错题</th></tr></thead><tbody>';
      var decks = {};
      cards.forEach(function (c) {
        if (!decks[c.deck]) decks[c.deck] = { n: 0, m: 0, w: 0 };
        decks[c.deck].n++;
        if (srs.cards[c.id] && srs.cards[c.id].interval >= 21) decks[c.deck].m++;
        if (srs.mistakes[c.id]) decks[c.deck].w++;
      });
      Object.keys(decks).forEach(function (d) { html += '<tr><td>' + esc(d) + '</td><td>' + decks[d].n + '</td><td>' + decks[d].m + '</td><td>' + decks[d].w + '</td></tr>'; });
      html += '</tbody></table></div></div>';
    }
    return html;
  }
  function modeName(m) { return ({ due: '今日复习', all: '全部卡片', wrong: '仅错题', fav: '收藏复习' })[m] || '复习'; }

  /* ================= BODY ================= */
  function renderBody() {
    var st = P.getState();
    var entries = (st.body || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var workouts = (st.workouts || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || String(a.finishedAt || '').localeCompare(String(b.finishedAt || '')); });
    var last = entries[entries.length - 1] || {};
    var wPoints = entries.filter(function (e) { return P.num(e.weight) !== null; }).map(function (e) { return { x: e.date.slice(5), y: P.num(e.weight) }; });
    var waistPoints = entries.filter(function (e) { return P.num(e.waist) !== null; }).map(function (e) { return { x: e.date.slice(5), y: P.num(e.waist) }; });
    var armPoints = entries.filter(function (e) { return P.num(e.arm) !== null; }).map(function (e) { return { x: e.date.slice(5), y: P.num(e.arm) }; });
    var volPoints = workouts.slice(-12).map(function (w) { return { x: w.date.slice(5), y: Math.round(w.volume || 0) }; });

    var html = '<div class="page-head"><div><h1>身体成长档案</h1><p class="page-sub">记录体重、围度、睡眠、疲劳与训练容量。看 2–4 周趋势，不把单日体重波动当成脂肪增加或肌肉增长。</p></div></div>';
    html += '<div class="body-top"><section class="card card-pad"><div class="card-head"><h2>记录今天</h2><span class="card-sub">不填的项目留空即可</span></div><form id="bodyForm" class="form-grid-3"><div class="field"><label for="bDate">日期</label><input id="bDate" name="date" type="date" value="' + P.dateKey() + '"></div>' +
      '<div class="field"><label for="bWeight">体重（kg）</label><input id="bWeight" name="weight" type="number" step="0.1" min="20" max="300" value="' + (last.weight || '') + '" placeholder="如 70.5"></div>' +
      '<div class="field"><label for="bWaist">腰围（cm）</label><input id="bWaist" name="waist" type="number" step="0.5" min="30" max="200" value="' + (last.waist || '') + '" placeholder="肚脐水平"></div>' +
      '<div class="field"><label for="bChest">胸围（cm）</label><input id="bChest" name="chest" type="number" step="0.5" min="40" max="200" value="' + (last.chest || '') + '" placeholder="可选"></div>' +
      '<div class="field"><label for="bArm">臂围（cm）</label><input id="bArm" name="arm" type="number" step="0.5" min="10" max="100" value="' + (last.arm || '') + '" placeholder="屈臂/放松统一即可"></div>' +
      '<div class="field"><label for="bSleep">睡眠（小时）</label><input id="bSleep" name="sleep" type="number" step="0.5" min="0" max="24" value="' + (last.sleep || '') + '" placeholder="如 7.5"></div>' +
      '<div class="field"><label for="bFatigue">主观疲劳（1–5）</label><select id="bFatigue" name="fatigue"><option value="">未记录</option>' + [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (String(last.fatigue) === String(n) ? ' selected' : '') + '>' + n + ' · ' + ({ 1: '精神很好', 2: '正常', 3: '略累', 4: '很累', 5: '精疲力竭' })[n] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="bProtein">蛋白质摄入（g）</label><input id="bProtein" name="protein" type="number" step="1" min="0" max="500" value="' + (last.protein || '') + '" placeholder="可选"></div>' +
      '<div class="field"><label for="bCost">当日饮食花费（元）</label><input id="bCost" name="dietCost" type="number" step="0.5" min="0" max="500" value="' + (last.dietCost || '') + '" placeholder="如 25"></div>' +
      '</form><div class="chips" style="margin-top:12px"><button class="btn btn-primary" type="button" data-action="body-save">保存记录</button><span class="small muted" style="align-self:center">同一天可覆盖更新；记录只保存在本机。</span></div></section>' +
      '<section class="card card-pad"><div class="card-head"><h2>最新状态</h2><span class="card-sub">' + (entries.length ? entries.length + ' 条记录' : '尚无记录') + '</span></div><div class="grid-2"><div class="stat"><div class="num">' + (last.weight ? last.weight + ' kg' : '—') + '</div><div class="lab">最近体重</div></div><div class="stat"><div class="num">' + (last.waist ? last.waist + ' cm' : '—') + '</div><div class="lab">最近腰围</div></div><div class="stat"><div class="num">' + (last.sleep ? last.sleep + ' h' : '—') + '</div><div class="lab">最近睡眠</div></div><div class="stat"><div class="num">' + (workouts.length ? workouts.length : '0') + '</div><div class="lab">累计训练次数</div></div></div>' +
      '<div class="notice" style="margin-top:12px">体重短期波动主要来自水分、糖原、盐分与食物残渣。请在同一时间（如晨起如厕后、空腹）测量，并看 2–4 周的平均趋势。</div></section></div>';

    html += '<div class="grid-2 section-gap"><section class="card chart-box"><div class="chart-title">体重趋势（kg）</div><div class="chart-sub">同一条件测量更可靠；短期波动不做脂肪/肌肉结论</div>' + P.svg.lineChart(wPoints, { unit: ' kg', label: '体重趋势' }) + '</section>' +
      '<section class="card chart-box"><div class="chart-title">围度趋势（cm）</div><div class="chart-sub">实线：腰围 · 紫色：臂围</div>' + (waistPoints.length || armPoints.length ? P.svg.lineChart(waistPoints, { unit: ' cm', label: '腰围趋势' }) + (armPoints.length > 1 ? P.svg.lineChart(armPoints, { unit: ' cm', label: '臂围趋势', color: 'purple' }) : '') : '<div class="chart-empty">记录腰围或臂围后显示趋势。</div>') + '</section>' +
      '<section class="card chart-box"><div class="chart-title">训练容量趋势（kg）</div><div class="chart-sub">每次训练：Σ 组 × 次数 × 重量（最近 12 次）</div>' + P.svg.barChart(volPoints, { unit: ' kg', label: '训练容量' }) + '</section>' +
      '<section class="card card-pad"><div class="card-head"><h2>最近训练记录</h2><span class="card-sub">来自实时训练模式</span></div>' + (workouts.length ? '<div class="table-wrap"><table class="data" style="min-width:0"><thead><tr><th>日期</th><th>训练</th><th>组数</th><th>容量 kg</th><th>时长</th></tr></thead><tbody>' + workouts.slice(-8).reverse().map(function (w) { return '<tr><td>' + esc(w.date) + '</td><td>' + esc(w.sessionName || '训练') + '</td><td>' + (w.totalSets || 0) + '</td><td>' + Math.round(w.volume || 0) + '</td><td>' + Math.round((w.durationSec || 0) / 60) + ' 分钟</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="chart-empty">还没有训练记录。去 Dashboard 点击“开始训练”完成第一次吧。</div>') + '</section></div>';

    html += '<section class="card card-pad section-gap"><div class="card-head"><h2>身体记录明细</h2><span class="card-sub">可删除单条记录</span></div>';
    if (!entries.length) html += '<div class="empty">还没有身体记录。用上方表单记录第一条数据。</div>';
    else {
      html += '<div class="table-wrap"><table class="data"><thead><tr><th>日期</th><th>体重 kg</th><th>腰围 cm</th><th>胸围 cm</th><th>臂围 cm</th><th>睡眠 h</th><th>疲劳 1–5</th><th>蛋白 g</th><th>饮食 ¥</th><th></th></tr></thead><tbody>' +
        entries.slice().reverse().map(function (e, i) {
          return '<tr><td>' + esc(e.date) + '</td><td>' + (e.weight || '—') + '</td><td>' + (e.waist || '—') + '</td><td>' + (e.chest || '—') + '</td><td>' + (e.arm || '—') + '</td><td>' + (e.sleep || '—') + '</td><td>' + (e.fatigue || '—') + '</td><td>' + (e.protein || '—') + '</td><td>' + (e.dietCost || '—') + '</td><td><button class="mini-btn" type="button" data-action="body-delete" data-date="' + esc(e.date) + '">删除</button></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    html += '</section>';
    return html;
  }

  /* ================= TOOLS ================= */
  function fieldVal(id, fallback) { return fallback === null || fallback === undefined ? '' : fallback; }
  function renderTools() {
    var p = P.getState().profile;
    var has = { weight: P.num(p.weight), height: P.num(p.height), age: P.num(p.age), sex: p.sex };
    function field(id, label, value, type, extra) { return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'number') + '" ' + (extra || 'step="any" min="0"') + ' value="' + fieldVal(id, value) + '"></div>'; }
    var html = '<div class="page-head"><div><h1>健身计算器</h1><p class="page-sub">每个结果都标注公式、来源、适用条件与误差。没有填写必要数据时，不会生成虚假的个性化结果。</p></div></div><div class="calc-grid">';

    html += '<section class="card calc-card" data-calc="bmi"><h3>BMI 计算器</h3><div class="desc">筛查体重与身高关系，不区分肌肉与脂肪</div><div class="calc-form">' + field('cb_w', '体重（kg）', has.weight, 'number', 'step="0.1" min="20" max="300"') + field('cb_h', '身高（cm）', has.height, 'number', 'step="0.5" min="100" max="250"') + '</div><div class="calc-result" id="res_bmi"><span class="muted small">填写体重与身高后点击计算。</span></div><div class="formula"><b>公式：</b>BMI = 体重(kg) / 身高(m)²。<b>来源：</b>WHO 超重与肥胖事实表。<b>适用：</b>成人群体筛查；运动员/孕妇/儿童不适用。个体误差在于不能区分肌肉与脂肪，需结合腰围等。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="bmi">计算 BMI</button></div></section>';

    html += '<section class="card calc-card" data-calc="bmr"><h3>BMR 基础代谢率</h3><div class="desc">Mifflin-St Jeor 公式估算静息能量消耗</div><div class="calc-form">' + field('bmr_w', '体重（kg）', has.weight, 'number', 'step="0.1" min="20" max="300"') + field('bmr_h', '身高（cm）', has.height, 'number', 'step="0.5" min="100" max="250"') + field('bmr_a', '年龄（岁）', has.age, 'number', 'step="1" min="14" max="100"') + '<div class="field"><label for="bmr_s">生理性别</label><select id="bmr_s"><option value="male"' + (p.sex !== 'female' ? ' selected' : '') + '>男</option><option value="female"' + (p.sex === 'female' ? ' selected' : '') + '>女</option></select></div></div><div class="calc-result" id="res_bmr"><span class="muted small">填写四项后点击计算。</span></div><div class="formula"><b>公式：</b>男：10×体重 + 6.25×身高 − 5×年龄 + 5；女：同式 −161。<b>来源：</b>Mifflin et al. 1990（PMID 2182632）。<b>误差：</b>个体误差常见 ±10–15%，需用体重趋势校准。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="bmr">计算 BMR</button></div></section>';

    html += '<section class="card calc-card" data-calc="tdee"><h3>TDEE 每日能量消耗</h3><div class="desc">BMR × 活动系数</div><div class="calc-form">' + field('td_w', '体重（kg）', has.weight, 'number', 'step="0.1" min="20" max="300"') + field('td_h', '身高（cm）', has.height, 'number', 'step="0.5" min="100" max="250"') + field('td_a', '年龄（岁）', has.age, 'number', 'step="1" min="14" max="100"') + '<div class="field"><label for="td_s">生理性别</label><select id="td_s"><option value="male"' + (p.sex !== 'female' ? ' selected' : '') + '>男</option><option value="female"' + (p.sex === 'female' ? ' selected' : '') + '>女</option></select></div><div class="field"><label for="td_f">活动水平</label><select id="td_f">' + P.ACTIVITY_FACTORS.map(function (f) { return '<option value="' + f.factor + '"' + (Math.abs(f.factor - P.activityFactorForProfile(p)) < 0.02 ? ' selected' : '') + '>' + esc(f.label) + '（×' + f.factor + '）</option>'; }).join('') + '</select></div></div><div class="calc-result" id="res_tdee"><span class="muted small">填写后点击计算。</span></div><div class="formula"><b>公式：</b>TDEE = BMR（Mifflin-St Jeor）× 活动系数（1.2–1.9）。<b>来源：</b>Mifflin 1990；ACSM 运动处方指南。<b>误差：</b>活动系数为粗略分层，NEAT 个体差异大；建议以 2–4 周体重趋势校准。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="tdee">计算 TDEE</button></div></section>';

    html += '<section class="card calc-card" data-calc="protein"><h3>蛋白质需求</h3><div class="desc">按体重与目标估算每日蛋白质范围</div><div class="calc-form">' + field('pr_w', '体重（kg）', has.weight, 'number', 'step="0.1" min="20" max="300"') + '<div class="field"><label for="pr_g">训练目标</label><select id="pr_g"><option value="general"' + (p.goal === 'general' ? ' selected' : '') + '>一般健康 / 新手</option><option value="muscle"' + (p.goal === 'muscle' ? ' selected' : '') + '>增肌</option><option value="cut"' + (p.goal === 'cut' ? ' selected' : '') + '>减脂保留肌肉</option></select></div></div><div class="calc-result" id="res_protein"><span class="muted small">填写体重后点击计算。</span></div><div class="formula"><b>依据：</b>ISSN 立场声明：运动人群 1.4–2.0 g/kg/天；Morton 2018 显示约 1.6 g/kg/天之后增益趋平。<b>适用：</b>健康肾功能的成人；肾病等特殊人群须遵医嘱，不适用本计算器。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="protein">计算蛋白质需求</button></div></section>';

    html += '<section class="card calc-card" data-calc="budget"><h3>饮食预算计算器</h3><div class="desc">看给定预算下能否凑够蛋白质与热量（食堂场景）</div><div class="calc-form">' + field('bd_b', '每日预算（元）', P.num(p.budget) || 25, 'number', 'step="1" min="5" max="200"') + field('bd_w', '体重（kg）', has.weight, 'number', 'step="0.1" min="20" max="300"') + field('bd_k', '目标热量（kcal）', '', 'number', 'step="50" min="1000" max="5000" placeholder="可用 TDEE 计算器"') + '<div class="field"><label for="bd_s">场景</label><select id="bd_s"><option value="canteen">食堂</option><option value="store">便利店</option><option value="delivery">外卖</option><option value="mixed">混合</option></select></div></div><div class="calc-result" id="res_budget"><span class="muted small">填写预算、体重与目标热量后点击计算。</span></div><div class="formula"><b>方法：</b>用本页食物估算库在预算内搜索最接近目标的组合；价格与营养均为估算，不是实时价格或医疗处方。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="budget">检查可行性</button></div></section>';

    html += '<section class="card calc-card" data-calc="volume"><h3>训练容量计算器</h3><div class="desc">组数 × 次数 × 重量</div><div class="calc-form">' + field('vo_s', '组数', 3, 'number', 'step="1" min="1" max="20"') + field('vo_r', '每组次数', 10, 'number', 'step="1" min="1" max="100"') + field('vo_w', '重量（kg，徒手可填 0）', 20, 'number', 'step="0.5" min="0" max="1000"') + '<div class="field"><label>公式</label><div class="small muted" style="padding-top:10px">容量 = 组数 × 次数 × 重量</div></div></div><div class="calc-result" id="res_volume"><span class="muted small">修改数字后点击计算。</span></div><div class="formula"><b>说明：</b>总容量常用来追踪训练量趋势；不同动作的容量不可直接相加比较（重量与杠杆差异）。徒手动作可用自重估算或只记录次数。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="volume">计算容量</button></div></section>';

    html += '<section class="card calc-card" data-calc="onerm"><h3>1RM 估算器（Epley）</h3><div class="desc">由重量和次数估算最大单次重量</div><div class="calc-form">' + field('or_w', '重量（kg）', '', 'number', 'step="0.5" min="0" max="1000" placeholder="如 40"') + field('or_r', '完成次数（1–10 最可靠）', '', 'number', 'step="1" min="1" max="20" placeholder="如 8"') + '</div><div class="calc-result" id="res_onerm"><span class="muted small">填写重量与次数后点击计算。</span></div><div class="formula"><b>公式：</b>1RM ≈ 重量 × (1 + 次数 / 30)（Epley, 1985）。<b>适用：</b>约 1–10 次；次数越多误差越大。结果仅用于估算训练重量趋势，不要用估算值去挑战未受训的极限重量。</div><div class="chips" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="run-calc" data-calc="onerm">估算 1RM</button></div></section>';
    html += '</div>';
    return html;
  }
  function runCalc(name) {
    var el = document.getElementById('res_' + name);
    if (!el) return;
    function v(id) { var e = document.getElementById(id); return e ? e.value : ''; }
    function err(msg) { el.innerHTML = '<span class="notice notice-warn" style="padding:8px 10px">' + msg + '</span>'; }
    if (name === 'bmi') {
      var r = P.calcBMI(v('cb_w'), v('cb_h'));
      if (!r) return err('请填写有效的体重与身高（体重 kg，身高 cm）。');
      el.innerHTML = '<div class="big">' + r.bmi + '</div><div>' + esc(r.category) + '</div><div class="note">' + esc(r.note) + '</div>';
    } else if (name === 'bmr') {
      var r2 = P.calcBMR({ weight: P.num(v('bmr_w')), height: P.num(v('bmr_h')), age: P.num(v('bmr_a')), sex: v('bmr_s') });
      if (!r2) return err('请完整填写体重、身高、年龄与性别。');
      el.innerHTML = '<div class="big">' + r2.bmr + ' <span style="font-size:13px;font-weight:500">kcal / 天</span></div><div class="note">' + esc(r2.formula) + '；' + esc(r2.note) + '</div>';
    } else if (name === 'tdee') {
      var b = P.calcBMR({ weight: P.num(v('td_w')), height: P.num(v('td_h')), age: P.num(v('td_a')), sex: v('td_s') });
      if (!b) return err('请完整填写体重、身高、年龄与性别。');
      var f = P.num(v('td_f'));
      var r3 = P.calcTDEE(b.bmr, f);
      if (!r3) return err('请选择活动水平。');
      el.innerHTML = '<div class="big">' + r3.tdee + ' <span style="font-size:13px;font-weight:500">kcal / 天</span></div><div class="note">BMR ' + b.bmr + ' × ' + f + '；' + esc(r3.note) + '</div>';
    } else if (name === 'protein') {
      var r4 = P.proteinTargetForWeight(v('pr_w'), v('pr_g'));
      if (!r4) return err('请填写有效的体重（kg）。');
      var gf = v('pr_g');
      el.innerHTML = '<div class="big">' + r4.mid + ' g / 天</div><div>建议范围：' + r4.low + '–' + r4.high + ' g / 天（1.4–2.0 g/kg）</div><div class="note">目标选择：' + ({ general: '一般健康/新手', muscle: '增肌', cut: '减脂保留肌肉' })[gf] + '。健康肾功能成人适用；肾病等请遵医嘱。</div>';
    } else if (name === 'budget') {
      var bw = P.num(v('bd_w')), bk = P.num(v('bd_k')), bb = P.num(v('bd_b')), bs = v('bd_s');
      if (!bw || !bk || !bb) return err('请填写预算、体重与目标热量（目标热量可用 TDEE 计算器得到）。');
      var pt = P.proteinTargetForWeight(bw, 'general');
      var sol = P.solveDiet(bs, bb, bk, pt.mid, DB.foods);
      if (!sol.ok) return err(esc(sol.message));
      el.innerHTML = '<div class="big">¥' + fmt(sol.cost, 1) + ' <span style="font-size:13px;font-weight:500">/ 预算 ¥' + bb + '</span></div><div>方案约 ' + sol.kcal + ' kcal · 蛋白质 ' + fmt(sol.protein, 1) + ' g（目标 ' + pt.mid + ' g）</div>' + (sol.warnings.length ? '<div class="note" style="color:var(--amber)">' + sol.warnings.map(esc).join('<br>') + '</div>' : '<div class="note">在该预算下可接近目标（估算组合，可在饮食页查看明细与替换）。</div>');
    } else if (name === 'volume') {
      var s = P.num(v('vo_s')), rp = P.num(v('vo_r')), w = P.num(v('vo_w'));
      if (!s || !rp || w === null) return err('请填写组数、次数与重量（徒手可填 0）。');
      var vol = s * rp * w;
      el.innerHTML = '<div class="big">' + fmt(vol, 1) + ' kg</div><div>总次数：' + (s * rp) + ' 次 · 平均每次重量 ' + fmt(vol / (s * rp), 1) + ' kg</div><div class="note">仅用于同一动作的容量趋势追踪，不同动作之间不宜直接比较。</div>';
    } else if (name === 'onerm') {
      var r5 = P.calcEpley1RM(v('or_w'), v('or_r'));
      if (!r5) return err('请填写有效的重量与次数（1–20）。');
      el.innerHTML = '<div class="big">' + r5.value + ' kg</div><div class="note">' + esc(r5.note) + '</div>';
    }
  }

  /* ================= SAFETY ================= */
  function renderSafety() {
    var s = DB.safety || {};
    var html = '<div class="page-head"><div><h1>安全与恢复</h1><p class="page-sub">训练是为了更健康，不是忍痛比赛。分清正常训练反应与需要停下求助的信号。</p></div><div class="page-actions"><a class="btn btn-ghost" href="#/academy/ch9">学习第 9 章恢复科学</a></div></div>';
    if (s.comparison) {
      html += '<div class="safety-grid"><section class="card safety-card"><h3>正常训练反应 vs 需要警惕的信号</h3><div class="table-wrap" style="border:0"><table class="compare-table"><thead><tr><th class="ok">' + esc(s.comparison.normal.title) + '</th><th class="warn">' + esc(s.comparison.warning.title) + '</th></tr></thead><tbody><tr><td><ul class="bullet-list" style="font-size:12.5px">' + s.comparison.normal.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></td><td><ul class="bullet-list warn" style="font-size:12.5px">' + s.comparison.warning.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></td></tr></tbody></table></div></section>';
      html += '<div style="display:flex;flex-direction:column;gap:14px"><section class="card safety-card"><h3>' + esc(s.warmup.title) + '</h3><ol class="number-list" style="font-size:12.5px">' + s.warmup.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></section>' +
        '<section class="card safety-card"><h3>' + esc(s.recovery.title) + '</h3><ul class="bullet-list" style="font-size:12.5px">' + s.recovery.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section></div></div>';
    }
    if (s.stopnow) html += '<section class="card safety-card section-gap"><h3>' + esc(s.stopnow.title) + '</h3><div class="notice notice-danger"><ul class="bullet-list warn" style="font-size:12.5px">' + s.stopnow.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></section>';
    html += '<section class="card card-pad section-gap"><div class="card-head"><h2>动作技术为什么重要</h2></div><div class="grid-3"><div><b>安全</b><p class="small muted">正确轨迹让负荷落在目标肌肉与骨骼的承力方向，减少关节与腰椎代偿。</p></div><div><b>有效</b><p class="small muted">全幅度、可控的离心让目标肌群受到足够张力；借力与半程会减少刺激。</p></div><div><b>可进步</b><p class="small muted">技术稳定后才能公平比较重量与次数，渐进超负荷才有依据。</p></div></div></section>';
    if (s.note) html += '<div class="notice notice-warn section-gap">' + esc(s.note) + '</div>';
    return html;
  }

  /* ================= SETTINGS ================= */
  function profileFormHTML(inModal) {
    var p = P.getState().profile;
    function opt(v, label, cur) { return '<option value="' + v + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + label + '</option>'; }
    return '<form id="profileForm" class="form-grid-3">' +
      '<div class="field"><label for="pfName">称呼（可选）</label><input id="pfName" type="text" value="' + esc(p.name || '') + '" placeholder="怎么称呼你"></div>' +
      '<div class="field"><label for="pfSex">生理性别</label><select id="pfSex">' + opt('male', '男', p.sex) + opt('female', '女', p.sex) + '</select><small>用于 BMR 公式（Mifflin-St Jeor）</small></div>' +
      '<div class="field"><label for="pfAge">年龄（岁）</label><input id="pfAge" type="number" min="14" max="100" step="1" value="' + (p.age || '') + '" placeholder="必填，用于 BMR"></div>' +
      '<div class="field"><label for="pfHeight">身高（cm）</label><input id="pfHeight" type="number" min="120" max="230" step="0.5" value="' + (p.height || '') + '" placeholder="必填"></div>' +
      '<div class="field"><label for="pfWeight">体重（kg）</label><input id="pfWeight" type="number" min="30" max="300" step="0.1" value="' + (p.weight || '') + '" placeholder="必填"></div>' +
      '<div class="field"><label for="pfBudget">每日饮食预算（元）</label><input id="pfBudget" type="number" min="5" max="200" step="1" value="' + (p.budget || 25) + '"></div>' +
      '<div class="field"><label for="pfGoal">主要目标</label><select id="pfGoal">' + opt('general', '一般健康 / 新手适应', p.goal) + opt('muscle', '增肌优先', p.goal) + opt('cut', '减脂优先（保留肌肉）', p.goal) + '</select></div>' +
      '<div class="field"><label for="pfDays">每周可训练天数</label><select id="pfDays">' + opt('2', '每周 2 练（全身 A/B）', p.daysPerWeek) + opt('3', '每周 3 练（全身 A/B/C）', p.daysPerWeek) + opt('4', '每周 4 练（上下肢分化）', p.daysPerWeek) + '</select></div>' +
      '<div class="field"><label for="pfEquip">器械条件</label><select id="pfEquip">' + opt('gym', '健身房（器械齐全）', p.equipment) + opt('home', '居家（徒手 + 哑铃）', p.equipment) + '</select></div>' +
      '<div class="field"><label for="pfExp">训练经验</label><select id="pfExp">' + opt('beginner', '零基础 / 刚开始', p.experience) + opt('some', '有一点基础，动作不熟', p.experience) + '</select></div>' +
      '</form>';
  }
  function renderSettings() {
    var st = P.getState();
    var html = '<div class="page-head"><div><h1>我的数据与设置</h1><p class="page-sub">这些信息只保存在本机浏览器（LocalStorage），不会上传到任何服务器。身高、体重、年龄等数据用于计算训练与饮食目标。</p></div></div>';
    html += '<div class="settings-grid"><section class="card card-pad"><div class="card-head"><h2>个人数据</h2><button class="btn btn-primary btn-sm" type="button" data-action="save-profile">保存设置</button></div>' + profileFormHTML() + '<p class="small faint" style="margin-top:10px">未填写身高/体重/年龄时，Dashboard 与饮食模块不会生成个性化目标；计算器会提示缺少数据。</p></section>';
    html += '<div style="display:flex;flex-direction:column;gap:14px"><section class="card card-pad"><div class="card-head"><h2>外观</h2></div><div class="chips"><button class="btn btn-ghost btn-sm" type="button" data-action="set-theme" data-theme="dark">深色</button><button class="btn btn-ghost btn-sm" type="button" data-action="set-theme" data-theme="light">浅色</button></div><p class="small muted" style="margin-top:8px">当前：' + (st.ui.theme === 'light' ? '浅色' : '深色') + ' · 电脑端为左侧导航，手机端为底部导航。</p></section>' +
      '<section class="card card-pad"><div class="card-head"><h2>数据导入与导出</h2></div><p class="small muted">导出为 JSON 备份（包含身体记录、训练记录、课程进度与记忆卡进度）。换设备时可在新设备导入。</p><div class="data-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="export-data">导出 JSON</button><label class="btn btn-ghost btn-sm" style="cursor:pointer">导入 JSON<input id="importFile" type="file" accept="application/json,.json" style="display:none"></label></div><p class="small faint" style="margin-top:8px">当前数据：' + (st.workouts || []).length + ' 次训练 · ' + (st.body || []).length + ' 条身体记录 · ' + Object.keys(st.srs.cards || {}).length + ' 张卡片有复习记录</p></section>' +
      '<section class="card card-pad"><div class="card-head"><h2>危险操作</h2></div><p class="small muted">清空会删除本机浏览器里的全部 Personal Fitness OS 数据（不影响本文件）。建议先导出备份。</p><div class="data-actions"><button class="btn btn-danger btn-sm" type="button" data-action="reset-data">清空全部数据</button></div></section></div></div>';
    return html;
  }

  function renderNotFound() {
    return '<div class="empty"><h2 style="margin-bottom:8px">页面未找到</h2><p><a href="#/dashboard">返回今日驾驶舱</a></p></div>';
  }

  root.PFO.views = {
    ui: ui, esc: esc, fmt: fmt,
    dashboard: renderDashboard, anatomy: renderAnatomy, exercises: renderExercises, machines: renderMachines,
    plan: renderPlan, diet: renderDiet, academy: renderAcademy, cards: renderCards, body: renderBody,
    tools: renderTools, runCalc: runCalc, safety: renderSafety, settings: renderSettings,
    profileFormHTML: profileFormHTML, notFound: renderNotFound,
    applyExerciseFilter: applyExerciseFilter, modeName: modeName
  };
})(window);
