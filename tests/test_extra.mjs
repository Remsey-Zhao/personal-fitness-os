import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = 'file://' + encodeURI(path.join(ROOT, 'Personal_Fitness_OS.html'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, cond, detail = '') { results.push({ name, ok: !!cond }); console.log(cond ? 'PASS' : 'FAIL', name, cond ? '' : detail); }
async function ev(v, code) { return await v.evaluate('(() => { ' + code + ' })()'); }

const v = new Bun.WebView({ width: 1280, height: 900, deviceScaleFactor: 1 });
await v.navigate(url);
await sleep(700);
await ev(v, 'window.confirm = function(){ return true; }; window.PFO.app.closeModal(); return 0;');
const state = JSON.parse(await ev(v, 'var s=window.PFO.defaultState(); s.profile={name:"测试",sex:"male",age:26,height:175,weight:70,goal:"general",daysPerWeek:3,experience:"beginner",equipment:"gym",budget:25,onboarded:true}; s.planStart=window.PFO.dateKey(); return JSON.stringify(s);'));
await ev(v, 'window.PFO.importState(' + JSON.stringify(JSON.stringify({ app: 'Personal Fitness OS', version: 1, state })) + '); window.PFO.app.refresh(); return 0;');
await sleep(300);

const cardsInfo = JSON.parse(await ev(v, 'var cs=window.PFO.getCards(); var mach=cs.filter(c=>c.id.indexOf("machine_")===0); var exname=cs.filter(c=>c.id.indexOf("ex_name_")===0); return JSON.stringify({total:cs.length, mach:mach.length, withFig:mach.filter(c=>c.figure).length, exname:exname.length});'));
check('记忆卡补充：动作名称识别卡与器械示意图卡', cardsInfo.exname === 53 && cardsInfo.mach === 12 && cardsInfo.withFig === 12 && cardsInfo.total > 230, JSON.stringify(cardsInfo));

// start & replace
await ev(v, 'document.querySelector("[data-action=\\"start-today\\"]").click(); return 0;');
await sleep(350);
await ev(v, 'document.querySelector("[data-wk=\\"replace-ex\\"]").click(); return 0;');
await sleep(200);
const modal = await ev(v, 'return document.querySelectorAll("[data-wk=\\"pick-replace\\"]").length;');
check('替换动作弹窗列出候选动作', modal > 0, 'count=' + modal);
const beforeName = await ev(v, 'return window.PFO.getState().activeWorkout.items[0].name;');
await ev(v, 'document.querySelector("[data-wk=\\"pick-replace\\"]").click(); return 0;');
await sleep(300);
const replaced = JSON.parse(await ev(v, 'var w=window.PFO.getState().activeWorkout; return JSON.stringify({name:w.items[0].name, from:w.items[0].replacedFrom, before:"' + beforeName.replace(/"/g, '') + '"});'));
check('替换动作后更新名称并记录原动作', replaced.from === replaced.before && replaced.name !== replaced.before, JSON.stringify(replaced));

// complete one set then early end
await ev(v, 'var row=document.querySelector(".wk-set.current"); row.querySelector("[data-wk-field=reps]").value="8"; row.querySelector("[data-wk-field=weight]").value="15"; row.querySelector("[data-wk=\\"complete-set\\"]").click(); return 0;');
await sleep(300);
await ev(v, 'document.querySelector("[data-wk=\\"end-early\\"]").click(); return 0;');
await sleep(350);
const partial = JSON.parse(await ev(v, 'var s=window.PFO.getState(); var w=s.workouts[s.workouts.length-1]; return JSON.stringify({count:s.workouts.length, sets:w?w.totalSets:0, vol:w?w.volume:0, active:!!s.activeWorkout, summary:(document.querySelector(".wk-summary")||{}).innerText||""});'));
check('提前结束：保存部分组数并显示部分总结', partial.count === 1 && partial.sets === 1 && partial.vol === 120 && partial.active === false && partial.summary.indexOf('提前结束') !== -1, JSON.stringify({ count: partial.count, sets: partial.sets, vol: partial.vol, active: partial.active }));
await ev(v, 'document.querySelector("[data-wk=\\"summary-close\\"]").click(); return 0;');
await sleep(200);

// skip / minimize / resume / abandon
await ev(v, 'document.querySelector("[data-action=\\"start-today\\"]").click(); return 0;');
await sleep(300);
await ev(v, 'document.querySelector("[data-wk=\\"skip-ex\\"]").click(); return 0;');
await sleep(250);
const skipped = JSON.parse(await ev(v, 'var w=window.PFO.getState().activeWorkout; return JSON.stringify({skip:w.items[0].skipped, idx:w.currentIndex});'));
check('跳过动作：标记 skipped 并移到下一动作', skipped.skip === true && skipped.idx === 1, JSON.stringify(skipped));
await ev(v, 'document.querySelector("[data-wk=\\"minimize\\"]").click(); return 0;');
await sleep(200);
const min = JSON.parse(await ev(v, 'return JSON.stringify({hidden:document.getElementById("workoutOverlay").classList.contains("hidden"), active:!!window.PFO.getState().activeWorkout, banner:document.querySelector("#view").innerText.indexOf("有一场未结束的训练")!==-1});'));
check('退出专注保留进度，驾驶舱显示继续训练', min.hidden && min.active && min.banner, JSON.stringify(min));
await ev(v, 'document.querySelector("[data-action=\\"resume-workout\\"]").click(); return 0;');
await sleep(250);
check('恢复训练重新打开专注界面', (await ev(v, 'return !document.getElementById("workoutOverlay").classList.contains("hidden");')) === true);
await ev(v, 'document.querySelector("[data-wk=\\"end-early\\"]").click(); return 0;');
await sleep(300);
const abandoned = JSON.parse(await ev(v, 'return JSON.stringify({active:!!window.PFO.getState().activeWorkout, workouts:window.PFO.getState().workouts.length});'));
check('无完成组时提前结束：放弃并不写入空记录', abandoned.active === false && abandoned.workouts === 1, JSON.stringify(abandoned));

await v.close();
const failed = results.filter(r => !r.ok).length;
fs.writeFileSync(path.join(ROOT, 'tests', 'extra-test-results.json'), JSON.stringify({ ranAt: new Date().toISOString(), total: results.length, passed: results.length - failed, failed, results }, null, 2));
console.log('\nEXTRA RESULT', results.length - failed, 'passed,', failed, 'failed of', results.length);
process.exit(failed ? 1 : 0);
