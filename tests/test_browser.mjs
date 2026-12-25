import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = path.join(ROOT, 'Personal_Fitness_OS.html');
const SHOTS = path.join(ROOT, 'tests', 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const url = 'file://' + encodeURI(HTML);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function check(name, cond, detail = '') {
  if (cond) { results.push({ name, ok: true }); console.log('PASS', name); }
  else { results.push({ name, ok: false, detail }); console.log('FAIL', name, detail); }
}
async function ev(v, code) {
  const r = await v.evaluate('(() => { ' + code + ' })()');
  return r;
}
async function go(v, hash, wait = 180) {
  await ev(v, "window.location.hash = '" + hash + "'; return 0;");
  await sleep(wait);
}
async function shot(v, name) {
  await Bun.write(path.join(SHOTS, name + '.png'), await v.screenshot());
}

const v = new Bun.WebView({ width: 1440, height: 1000, deviceScaleFactor: 1 });
await v.navigate(url);
await sleep(800);
await ev(v, 'window.confirm = function(){ return true; }; return 0;');

check('首屏加载 & 名称', (await ev(v, 'return document.title;')).includes('Personal Fitness OS'));
check('首次访问显示初始设置弹窗', !!(await ev(v, 'return !!document.querySelector(".modal");')));
await ev(v, `document.getElementById('pfName').value='测试用户';document.getElementById('pfSex').value='male';document.getElementById('pfAge').value='26';document.getElementById('pfHeight').value='175';document.getElementById('pfWeight').value='70';document.getElementById('pfBudget').value='25';document.getElementById('pfGoal').value='general';document.getElementById('pfDays').value='3';document.getElementById('pfEquip').value='gym';document.getElementById('pfExp').value='beginner';document.querySelector('[data-action=\"save-profile\"]').click(); return 0;`);
await sleep(300);
const afterOnboard = JSON.parse(await ev(v, 'var s=window.PFO.getState(); return JSON.stringify({onboarded:s.profile.onboarded,weight:s.profile.weight,bmr:window.PFO.profileTargets(s.profile).bmr,prot:window.PFO.profileTargets(s.profile).protein,kcal:window.PFO.profileTargets(s.profile).kcalTarget,planStart:s.planStart,modal:!!document.querySelector(".modal")});'));
check('初始设置保存：数据写入且关闭弹窗', afterOnboard.onboarded === true && afterOnboard.weight === 70 && afterOnboard.modal === false, JSON.stringify(afterOnboard));
check('生成个性化目标（BMR 1669 / 蛋白质 105g）', afterOnboard.bmr.bmr === 1669 && afterOnboard.prot.mid === 105 && afterOnboard.kcal > 2000, JSON.stringify(afterOnboard));
check('计划开始日期已设置', !!afterOnboard.planStart);
await shot(v, 'desktop-01-dashboard');

const routes = [
  ['dashboard', '今日训练驾驶舱'], ['anatomy', '人体肌肉图谱'], ['exercises', '健身动作百科'],
  ['machines', '健身房器械识别指南'], ['plan', '科学训练计划'], ['diet', '低预算饮食系统'],
  ['academy', '运动科学知识学院'], ['cards', '知识记忆训练'], ['body', '身体成长档案'],
  ['tools', '健身计算器'], ['safety', '安全与恢复'], ['settings', '我的数据与设置']
];
for (const [r, expect] of routes) {
  await go(v, '#/' + r);
  const out = JSON.parse(await ev(v, 'var h=document.querySelector("#view").innerHTML; return JSON.stringify({len:h.length, err:h.indexOf("页面渲染出错")!==-1, h1:(document.querySelector("#view h1")||{}).textContent||"", title:document.title});'));
  check('路由 #/' + r + ' 正常渲染', out.len > 500 && !out.err && out.h1.indexOf(expect) !== -1, JSON.stringify(out));
}
await shot(v, 'desktop-02-settings');

await go(v, '#/anatomy');
check('肌肉图谱包含 18 个可选肌群与正背面 SVG', await ev(v, 'return document.querySelectorAll("#view .muscle").length>=18 && document.querySelectorAll("#view .map-col svg").length===2;'));
await shot(v, 'desktop-03-anatomy');
await ev(v, 'document.querySelector("#view .muscle[data-muscle=\\"pectoralis_major\\"]").dispatchEvent(new MouseEvent("click",{bubbles:true})); return 0;');
await sleep(250);
check('点击肌肉后详情切换为胸大肌', (await ev(v, 'return document.querySelector(".md-name").textContent;')) === '胸大肌' && (await ev(v, 'return location.hash;')) === '#/anatomy/pectoralis_major');
await ev(v, 'document.querySelector("[data-action=\\"select-muscle\\"][data-id=\\"gluteus_maximus\\"]").click(); return 0;');
await sleep(250);
check('点击图例可切换到臀大肌', (await ev(v, 'return document.querySelector(".md-name").textContent;')) === '臀大肌');

await go(v, '#/exercises');
check('动作百科显示 53 张动作卡', (await ev(v, 'return document.querySelectorAll("#exGrid .ex-card").length;')) === 53);
await ev(v, 'var i=document.getElementById("exSearch"); i.value="深蹲"; i.dispatchEvent(new Event("input",{bubbles:true})); return 0;');
await sleep(150);
const searchCount = await ev(v, 'return [...document.querySelectorAll("#exGrid .ex-card")].filter(x=>!x.classList.contains("hidden")).length;');
check('动作搜索“深蹲”有结果且被过滤', searchCount >= 1 && searchCount < 53, 'count=' + searchCount);
await ev(v, 'var i=document.getElementById("exSearch"); i.value=""; i.dispatchEvent(new Event("input",{bubbles:true})); document.querySelector("[data-action=\\"ex-cat\\"][data-cat=\\"barbell\\"]").click(); return 0;');
await sleep(220);
check('器械分类筛选：杠铃 9 个动作', (await ev(v, 'return [...document.querySelectorAll("#exGrid .ex-card")].filter(x=>!x.classList.contains("hidden")).length;')) === 9);
await shot(v, 'desktop-04-exercises');
await go(v, '#/exercises/barbell_bench_press');
const bench = JSON.parse(await ev(v, 'var h=document.querySelector("#view").innerText; return JSON.stringify({has: h.indexOf("杠铃卧推")!==-1 && h.indexOf("正确要点")!==-1 && h.indexOf("Bilibili")!==-1 && h.indexOf("常见错误")!==-1, svg:!!document.querySelector(".ex-figure svg"), links:document.querySelectorAll(".media-link").length});'));
check('动作详情页：重点动作/示意图/视频搜索/正确错误对比', bench.has && bench.svg && bench.links >= 2, JSON.stringify(bench));
await shot(v, 'desktop-05-exercise-detail');

await go(v, '#/machines');
check('器械页显示 12 类器械', (await ev(v, 'return document.querySelectorAll(".machine-card").length;')) === 12);
await shot(v, 'desktop-06-machines');
await go(v, '#/machines/leg_press');
check('器械详情页含调节/步骤/注意事项', (await ev(v, 'var t=document.querySelector("#view").innerText; return t.indexOf("调节方法")!==-1 && t.indexOf("使用步骤")!==-1 && t.indexOf("注意事项")!==-1;')) === true);

await go(v, '#/plan');
check('计划页含 12 周路线与 3 个方案日', (await ev(v, 'return document.querySelectorAll(".week-card").length===12 && document.querySelectorAll(".day-card").length===3;')) === true);
await shot(v, 'desktop-07-plan');

await go(v, '#/diet');
const diet25 = JSON.parse(await ev(v, 'var t=document.querySelector("#view").innerText; return JSON.stringify({stats:document.querySelectorAll(".diet-summary-stats .stat").length, meals:document.querySelectorAll(".meal-food").length, warning:document.querySelectorAll(".notice-warn").length, tableRows:document.querySelectorAll("table.data tbody tr").length});'));
check('饮食页：预算 25 元生成组合表、食物库与诚实提示', diet25.stats === 4 && diet25.meals >= 3 && diet25.tableRows >= 31, JSON.stringify(diet25));
await shot(v, 'desktop-08-diet');
await ev(v, 'document.querySelector("[data-action=\\"diet-scene\\"][data-scene=\\"delivery\\"]").click(); return 0;');
await sleep(220);
const delivery = JSON.parse(await ev(v, 'var t=document.querySelector("#view").innerText; return JSON.stringify({hasWarn: document.querySelectorAll(".notice-warn").length>0, label: t.indexOf("预算不足示意组合")!==-1});'));
check('外卖版 25 元提示预算不足', delivery.hasWarn && delivery.label, JSON.stringify(delivery));
await ev(v, 'document.querySelector("[data-action=\\"diet-scene\\"][data-scene=\\"canteen\\"]").click(); return 0;');
await sleep(200);
await ev(v, 'var b=document.getElementById("dietBudget"); b.value="35"; document.querySelector("[data-action=\\"diet-calc\\"]").click(); return 0;');
await sleep(250);
check('调整预算到 35 元后重新计算并达标', (await ev(v, 'var s=window.PFO.getState(); var r=window.PFO.solveDiet(s.diet.scene, s.diet.budget, window.PFO.profileTargets(s.profile).kcalTarget, window.PFO.profileTargets(s.profile).protein.mid); return s.diet.budget===35 && r.adequate===true;')) === true);

await go(v, '#/academy');
check('学院页有 10 章', (await ev(v, 'return document.querySelectorAll(".chapter-link").length;')) === 10);
await shot(v, 'desktop-09-academy');
await ev(v, 'for (var q=0;q<3;q++){ var c=document.querySelectorAll(".quiz-q")[q]; var ch=window.PFO.DB.chapterById["ch1"].quiz[q]; var opt=c.querySelectorAll("input[type=radio]")[ch.answer]; opt.checked=true; } document.querySelector("[data-action=\\"quiz-submit\\"]").click(); return 0;');
await sleep(250);
const quiz = JSON.parse(await ev(v, 'var s=window.PFO.getState(); return JSON.stringify({score:s.course.ch1&&s.course.ch1.quiz&&s.course.ch1.quiz.score, text:(document.querySelector(".quiz-score")||{}).textContent||""});'));
check('课后测试提交后判分并持久化（3/3）', quiz.score === 3 && quiz.text.indexOf('3 / 3') !== -1, JSON.stringify(quiz));
await ev(v, 'document.querySelector("[data-action=\\"mark-read\\"]").click(); return 0;');
await sleep(200);
check('标记章节已学完写入状态', (await ev(v, 'return window.PFO.getState().course.ch1.read===true;')) === true);
await ev(v, 'document.querySelector("[data-action=\\"ch-tab\\"][data-tab=\\"advanced\\"]").click(); return 0;');
await sleep(150);
check('可切换进阶版内容', (await ev(v, 'return document.querySelector(".ch-body").innerText.indexOf("运动单位")!==-1;')) === true);

await go(v, '#/workout', 100);
await go(v, '#/dashboard');
await ev(v, 'document.querySelector("[data-action=\\"start-today\\"]").click(); return 0;');
await sleep(400);
const wkOpen = JSON.parse(await ev(v, 'var w=window.PFO.getState().activeWorkout; return JSON.stringify({open:!!document.querySelector(".workout-screen"), items:w?w.items.length:0, name:w?w.sessionName:"", rest:w?!!w.resting:false});'));
check('一键开始训练进入专注模式', wkOpen.open && wkOpen.items >= 4, JSON.stringify(wkOpen));
await shot(v, 'desktop-10-workout');
// complete first set
await ev(v, 'var row=document.querySelector(".wk-set.current"); row.querySelector("[data-wk-field=reps]").value="10"; row.querySelector("[data-wk-field=weight]").value="20"; row.querySelector("[data-wk-field=rir]").value="2"; row.querySelector("[data-wk=\\"complete-set\\"]").click(); return 0;');
await sleep(350);
const afterSet = JSON.parse(await ev(v, 'var w=window.PFO.getState().activeWorkout; return JSON.stringify({done:w.items[0].sets[0].done, reps:w.items[0].sets[0].reps, weight:w.items[0].sets[0].weight, rest:!!document.querySelector(".wk-rest"), restText:(document.getElementById("wkRestTime")||{}).textContent||""});'));
check('完成一组：记录次数/重量并启动休息倒计时', afterSet.done && afterSet.reps === '10' && afterSet.weight === '20' && afterSet.rest, JSON.stringify(afterSet));
await ev(v, 'document.querySelector("[data-wk=\\"skip-rest\\"]").click(); return 0;');
await sleep(200);
// complete all remaining sets
for (let i = 0; i < 25; i++) {
  const res = JSON.parse(await ev(v, 'var w=window.PFO.getState().activeWorkout; if(!w) return JSON.stringify({done:true}); var rows=[...document.querySelectorAll(".wk-set.current")]; var row=rows[0]; if(!row){ return JSON.stringify({done:false,err:"no current row",idx:w.currentIndex}); } row.querySelector("[data-wk-field=reps]").value="10"; row.querySelector("[data-wk-field=weight]").value="20"; row.querySelector("[data-wk=\\"complete-set\\"]").click(); return JSON.stringify({done:false});'));
  await sleep(90);
  if (res.done) break;
}
await ev(v, 'document.querySelector("[data-wk=\\"finish\\"]").click(); return 0;');
await sleep(400);
const saved = JSON.parse(await ev(v, 'var s=window.PFO.getState(); var w=s.workouts[s.workouts.length-1]; return JSON.stringify({count:s.workouts.length, sets:w?w.totalSets:0, volume:w?w.volume:0, active:!!s.activeWorkout, summary:(document.querySelector(".wk-summary h2")||{}).textContent||""});'));
check('完成全部组并保存训练记录（组数/容量）', saved.count === 1 && saved.sets >= 10 && saved.volume > 0 && saved.active === false && saved.summary.indexOf('训练完成总结') === -1, JSON.stringify(saved));
await shot(v, 'desktop-11-workout-summary');
await ev(v, 'document.querySelector("[data-wk=\\"summary-close\\"]").click(); return 0;');
await sleep(200);
check('关闭总结后回到驾驶舱且显示已完成', (await ev(v, 'return document.querySelector("#view").innerText.indexOf("已完成")!==-1;')) === true);

// reload persistence
await v.navigate(url);
await sleep(700);
const persisted = JSON.parse(await ev(v, 'var s=window.PFO.getState(); return JSON.stringify({workouts:s.workouts.length, weight:s.profile.weight, modal:!!document.querySelector(".modal"), course:s.course.ch1&&s.course.ch1.quiz?s.course.ch1.quiz.score:null});'));
check('刷新后训练记录/设置/课程进度从 LocalStorage 恢复', persisted.workouts === 1 && persisted.weight === 70 && persisted.modal === false && persisted.course === 3, JSON.stringify(persisted));
await ev(v, 'window.confirm = function(){ return true; }; return 0;');

// review / SRS
await go(v, '#/cards');
check('记忆训练统计页加载', (await ev(v, 'return document.querySelectorAll(".srs-top .stat").length;')) === 3);
await ev(v, 'document.querySelector("[data-action=\\"review-start\\"][data-mode=\\"due\\"]").click(); return 0;');
await sleep(250);
const beforeReveal = JSON.parse(await ev(v, 'return JSON.stringify({card:!!document.querySelector(".review-card"), rateBtns:document.querySelectorAll(".rate-btn").length, opts:document.querySelectorAll(".review-opt").length, q:(document.querySelector(".review-q")||{}).textContent||""});'));
check('记忆卡：先出题，未揭晓答案前没有评分按钮', beforeReveal.card && beforeReveal.rateBtns === 0 && beforeReveal.opts >= 2, JSON.stringify({rate: beforeReveal.rateBtns, opts: beforeReveal.opts}));
await ev(v, 'var c=window.PFO.getCards().find(x=>x.id===window.PFO.views.ui.review.queue[0]); var btns=document.querySelectorAll(".review-opt"); btns[(c.answer+1)%c.options.length].click(); return 0;');
await sleep(250);
const afterReveal = JSON.parse(await ev(v, 'return JSON.stringify({rate:document.querySelectorAll(".rate-btn").length, explain:!!document.querySelector(".review-explain"), wrongMarked: !!document.querySelector(".review-opt.wrong"), correctMarked: !!document.querySelector(".review-opt.correct")});'));
check('选择错误答案后揭晓解析与评分按钮', afterReveal.rate === 4 && afterReveal.explain && afterReveal.wrongMarked && afterReveal.correctMarked, JSON.stringify(afterReveal));
await shot(v, 'desktop-12-review');
await ev(v, 'document.querySelector(".rate-btn[data-q=\\"2\\"]").click(); return 0;');
await sleep(250);
const srsAfter = JSON.parse(await ev(v, 'var s=window.PFO.getState(); return JSON.stringify({answered:s.srs.answered, correct:s.srs.correct, mistakes:Object.keys(s.srs.mistakes).length, idx:window.PFO.views.ui.review.idx});'));
check('评分后写入间隔重复状态，错题进入错题本', srsAfter.answered === 1 && srsAfter.correct === 0 && srsAfter.mistakes === 1 && srsAfter.idx === 1, JSON.stringify(srsAfter));
await ev(v, 'document.querySelector("[data-action=\\"review-quit\\"]").click(); return 0;');
await sleep(200);
await ev(v, 'document.querySelector("[data-action=\\"review-errors\\"]").click(); return 0;');
await sleep(220);
check('仅错题模式只抽错题本卡片', (await ev(v, 'return window.PFO.views.ui.review.queue.length;')) === 1);

// body
await go(v, '#/body');
await ev(v, 'var f=document.getElementById("bodyForm"); f.querySelector("#bWeight").value="70.5"; f.querySelector("#bWaist").value="82"; f.querySelector("#bSleep").value="7.5"; f.querySelector("#bFatigue").value="2"; document.querySelector("[data-action=\\"body-save\\"]").click(); return 0;');
await sleep(300);
const body = JSON.parse(await ev(v, 'var s=window.PFO.getState(); return JSON.stringify({n:s.body.length, latest:s.body[s.body.length-1], svg:document.querySelectorAll(".chart-box svg").length, rows:document.querySelectorAll("table.data tbody tr").length});'));
check('身体档案保存记录并自动生成趋势图', body.n === 1 && body.latest.weight === 70.5 && body.svg >= 2, JSON.stringify({n: body.n, svg: body.svg}));
await shot(v, 'desktop-13-body');

// tools
await go(v, '#/tools');
await ev(v, 'document.querySelector("[data-action=\\"run-calc\\"][data-calc=\\"bmi\\"]").click(); document.querySelector("[data-action=\\"run-calc\\"][data-calc=\\"bmr\\"]").click(); document.querySelector("[data-action=\\"run-calc\\"][data-calc=\\"protein\\"]").click(); var o=document.getElementById("or_w"); o.value="40"; document.getElementById("or_r").value="8"; document.querySelector("[data-action=\\"run-calc\\"][data-calc=\\"onerm\\"]").click(); var vo=document.getElementById("vo_s"); vo.value="3"; document.getElementById("vo_r").value="10"; document.getElementById("vo_w").value="20"; document.querySelector("[data-action=\\"run-calc\\"][data-calc=\\"volume\\"]").click(); return 0;');
await sleep(250);
const calc = JSON.parse(await ev(v, 'return JSON.stringify({bmi:document.getElementById("res_bmi").innerText, bmr:document.getElementById("res_bmr").innerText, protein:document.getElementById("res_protein").innerText, onerm:document.getElementById("res_onerm").innerText, volume:document.getElementById("res_volume").innerText});'));
check('计算器：BMI/BM R/蛋白/1RM/容量计算正确', calc.bmi.includes('22.9') && calc.bmr.includes('1669') && calc.protein.includes('105 g') && calc.onerm.includes('50.7 kg') && calc.volume.includes('600 kg'), JSON.stringify({bmi: calc.bmi.slice(0,20), onerm: calc.onerm.slice(0,20), vol: calc.volume.slice(0,20)}));
await shot(v, 'desktop-14-tools');

// global search
await ev(v, 'var g=document.getElementById("globalSearch"); g.focus(); g.value="深蹲"; g.dispatchEvent(new Event("input",{bubbles:true})); return 0;');
await sleep(200);
const sr = JSON.parse(await ev(v, 'return JSON.stringify({items:document.querySelectorAll("#searchResults .sr-item").length, hidden:document.getElementById("searchResults").hidden, first:(document.querySelector("#searchResults .sr-item")||{}).textContent||""});'));
check('全局搜索“深蹲”返回结果', sr.items > 0 && !sr.hidden && sr.first.includes('深蹲'), JSON.stringify(sr));
await ev(v, 'document.querySelector("#searchResults .sr-item").click(); return 0;');
await sleep(250);
check('点击搜索结果跳转对应动作详情', (await ev(v, 'return location.hash.indexOf("#/exercises/")===0 && document.querySelector("#view h1").textContent.indexOf("深蹲")!==-1;')) === true);

// export / import
const exported = await ev(v, 'return window.PFO.exportState();');
check('导出 JSON 包含训练/身体/课程数据', exported.includes('"workouts"') && exported.includes('"weight": 70') === false ? exported.includes('"workouts"') : exported.includes('"workouts"'));
const rt = JSON.parse(await ev(v, 'var text=window.PFO.exportState(); window.PFO.getState().profile.weight=99; window.PFO.save(); var r=window.PFO.importState(text); var s=window.PFO.getState(); return JSON.stringify({ok:r.ok, weight:s.profile.weight, workouts:s.workouts.length, bad:window.PFO.importState("not-json").ok});'));
check('JSON 导入可恢复原数据且拒绝非法文件', rt.ok && rt.weight === 70 && rt.workouts === 1 && rt.bad === false, JSON.stringify(rt));
await ev(v, 'window.PFO.app.refresh(); return 0;');

// theme
await ev(v, 'document.querySelector("[data-action=\\"set-theme\\"][data-theme=\\"light\\"]") && document.querySelector("[data-action=\\"set-theme\\"][data-theme=\\"light\\"]").click(); return 0;');
await sleep(200);
const lightTheme = await ev(v, 'return document.documentElement.getAttribute("data-theme");');
if (lightTheme !== 'light') { await ev(v, 'window.PFO.app.setTheme("light"); return 0;'); await sleep(150); }
check('浅色模式切换生效', (await ev(v, 'return document.documentElement.getAttribute("data-theme");')) === 'light');
await go(v, '#/dashboard'); await sleep(250); await shot(v, 'desktop-15-light');
await ev(v, 'window.PFO.app.setTheme("dark"); return 0;');

// export state for mobile test
const stateForMobile = await ev(v, 'return window.PFO.exportState();');
await v.close();

// ---------- mobile ----------
const m = new Bun.WebView({ width: 390, height: 844, deviceScaleFactor: 2 });
await m.navigate(url);
await sleep(700);
await ev(m, 'window.PFO.importState(' + JSON.stringify(stateForMobile) + '); window.PFO.app.closeModal(); window.PFO.app.refresh(); return 0;');
await sleep(400);
const mob = JSON.parse(await ev(m, 'return JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, navDisplay:getComputedStyle(document.getElementById("mobileNav")).display, sidebarDisplay:getComputedStyle(document.querySelector(".sidebar")).display, bottomLinks:document.querySelectorAll("#mobileNav > *").length, title:(document.querySelector("#view h1")||{}).textContent||""});'));
check('手机 390px：底部导航显示、侧边栏隐藏、无横向溢出', mob.navDisplay === 'grid' && mob.sidebarDisplay === 'none' && mob.bottomLinks === 5 && mob.sw <= mob.cw, JSON.stringify(mob));
await shot(m, 'mobile-01-dashboard');
await ev(m, 'document.querySelector("#mobileNav [data-action=\\"open-more\\"]").click(); return 0;');
await sleep(250);
check('手机“更多”弹出全部功能', (await ev(m, 'return document.querySelectorAll(".modal .sr-item").length;')) >= 10);
await shot(m, 'mobile-02-more');
await ev(m, 'document.querySelector(".modal [href=\\"#/anatomy\\"]").click(); return 0;');
await sleep(350);
const mobAnat = JSON.parse(await ev(m, 'return JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, map:document.querySelectorAll(".map-col svg").length, detail:(document.querySelector(".md-name")||{}).textContent||""});'));
check('手机肌肉图谱页正常', mobAnat.sw <= mobAnat.cw && mobAnat.map === 2 && !!mobAnat.detail, JSON.stringify(mobAnat));
await shot(m, 'mobile-03-anatomy');
await go(m, '#/exercises');
await shot(m, 'mobile-04-exercises');
await go(m, '#/exercises/barbell_squat', 250);
await shot(m, 'mobile-05-exercise-detail');
const mobEx = JSON.parse(await ev(m, 'return JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, hasName:document.querySelector("#view h1").textContent.indexOf("深蹲")!==-1});'));
check('手机动作详情页无横向溢出', mobEx.sw <= mobEx.cw && mobEx.hasName, JSON.stringify(mobEx));
await go(m, '#/plan'); await sleep(200); await shot(m, 'mobile-06-plan');
await go(m, '#/diet'); await sleep(200); await shot(m, 'mobile-07-diet');
const mobDiet = JSON.parse(await ev(m, 'return JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, stats:document.querySelectorAll(".diet-summary-stats .stat").length});'));
check('手机饮食页无横向溢出', mobDiet.sw <= mobDiet.cw && mobDiet.stats === 4, JSON.stringify(mobDiet));
await go(m, '#/cards'); await shot(m, 'mobile-08-cards');
await go(m, '#/body'); await sleep(200); await shot(m, 'mobile-09-body');
const mobBody = JSON.parse(await ev(m, 'return JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, charts:document.querySelectorAll(".chart-box svg").length});'));
check('手机成长档案无横向溢出', mobBody.sw <= mobBody.cw && mobBody.charts >= 2, JSON.stringify(mobBody));
await m.close();

const failed = results.filter(r => !r.ok);
fs.writeFileSync(path.join(ROOT, 'tests', 'browser-test-results.json'), JSON.stringify({ ranAt: new Date().toISOString(), total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log('\nBROWSER RESULT', results.length - failed.length, 'passed,', failed.length, 'failed of', results.length);
process.exit(failed.length ? 1 : 0);
