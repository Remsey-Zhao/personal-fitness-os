import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const muscles = J('data/muscles.json').muscles;
const exercises = J('data/exercises.json').exercises;
const machines = J('data/machines.json').machines;
const foods = J('data/foods.json').foods;
const courses = J('data/courses.json');
const plan = J('data/plan.json');
const safety = J('data/safety.json');
const cardsExtra = J('data/cards_extra.json');
const references = J('data/references.json').references;

globalThis.PFO_DATA = {
  muscles, exercises, machines, foods, courses, chapters: courses.chapters, plan, safety, cardsExtra, references,
  foodsDisclaimer: J('data/foods.json')._disclaimer,
  svgFront: fs.readFileSync(path.join(ROOT, 'assets/muscles-front.svg'), 'utf8'),
  svgBack: fs.readFileSync(path.join(ROOT, 'assets/muscles-back.svg'), 'utf8')
};
await import('../src/js/core.js');
const P = globalThis.PFO;

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '—', e.message); }
}

t('data: 18 muscles with required fields', () => {
  assert.equal(muscles.length, 18);
  const req = ['id', 'zh', 'en', 'position', 'function', 'activation', 'exercises', 'mistakes', 'synergists'];
  for (const m of muscles) for (const k of req) assert.ok(m[k] && (Array.isArray(m[k]) ? m[k].length : true), m.id + ' missing ' + k);
  for (const m of muscles) assert.ok(['front', 'back'].includes(m.view), m.id);
});
t('data: >=40 exercises with complete fields and valid refs', () => {
  assert.ok(exercises.length >= 40, 'count ' + exercises.length);
  const req = ['id', 'zh', 'en', 'cat', 'pattern', 'diff', 'primary', 'secondary', 'start', 'steps', 'breathing', 'cue', 'mistakes', 'safety', 'volume', 'alt', 'videos'];
  const mids = new Set(muscles.map(m => m.id)), eids = new Set(exercises.map(e => e.id));
  for (const e of exercises) {
    for (const k of req) assert.ok(e[k] !== undefined && (Array.isArray(e[k]) ? e[k].length : String(e[k]).length), e.id + ' missing ' + k);
    for (const id of [...e.primary, ...e.secondary]) assert.ok(mids.has(id), e.id + ' bad muscle ' + id);
    for (const id of e.alt) assert.ok(eids.has(id), e.id + ' bad alt ' + id);
    for (const v of e.videos) assert.ok(/^https:\/\//.test(v.url), e.id + ' bad video url');
  }
  assert.equal(exercises.filter(e => e.key).length, 12);
});
t('data: 12 machines, 31 foods, 10 chapters, 12 weeks', () => {
  assert.equal(machines.length, 12);
  assert.equal(foods.length, 31);
  assert.equal(courses.chapters.length, 10);
  assert.equal(plan.weeks.length, 12);
  assert.equal(plan.schedules['2'].days.length, 2);
  assert.equal(plan.schedules['3'].days.length, 3);
  assert.equal(plan.schedules['4'].days.length, 4);
  assert.ok(safety.stopnow.items.length >= 3);
  assert.ok(cardsExtra.cards.length >= 20);
  for (const f of foods) { assert.ok(f.price > 0 && f.kcal > 0 && f.protein >= 0 && f.source); }
});
t('data: every course chapter has novice/advanced/quiz/refs', () => {
  const refIds = new Set(Object.keys(references));
  for (const c of courses.chapters) {
    assert.ok(c.novice.length >= 2 && c.advanced.length >= 2 && c.analogy && c.summary.length >= 3 && c.quiz.length >= 3 && c.refs.length >= 1, c.id);
    for (const r of c.refs) assert.ok(refIds.has(r), c.id + ' missing ref ' + r);
    for (const q of c.quiz) { assert.ok(q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length && q.explain, c.id); }
  }
});
t('data: plan exercise references valid & templates cover machines/home', () => {
  const eids = new Set(exercises.map(e => e.id));
  for (const k of Object.keys(plan.schedules)) for (const d of plan.schedules[k].days) for (const it of d.items) assert.ok(eids.has(it.id), k + '/' + d.key + ' ' + it.id);
});
t('calc BMI / BMR / TDEE / protein / 1RM', () => {
  assert.equal(P.calcBMI(70, 175).bmi, 22.9);
  assert.ok(P.calcBMI(70, 175).category.includes('正常'));
  assert.equal(P.calcBMR({ sex: 'male', age: 26, height: 175, weight: 70 }).bmr, 1669);
  assert.equal(P.calcBMR({ sex: 'female', age: 26, height: 165, weight: 60 }).bmr, 1340);
  assert.equal(P.calcTDEE(1669, 1.55).tdee, 2587);
  assert.equal(P.calcEpley1RM(40, 8).value, 50.7);
  assert.equal(P.calcEpley1RM(40, 15).reliable, false);
  assert.equal(P.calcBMI('', 175), null);
  assert.equal(P.calcBMR({ sex: 'male', age: null, height: 175, weight: 70 }), null);
});
t('protein targets & profile targets without data do not fabricate', () => {
  const p = P.proteinTargetForWeight(70, 'muscle');
  assert.deepEqual(p, { low: 98, mid: 112, high: 140 });
  assert.equal(P.proteinTargetForWeight('', 'muscle'), null);
  const target = P.profileTargets({ sex: 'male', age: 26, height: 175, weight: 70, goal: 'general', daysPerWeek: 3 });
  assert.ok(target.kcalTarget > 2000 && target.protein.mid === 105);
  const empty = P.profileTargets({});
  assert.equal(empty.kcalTarget, null);
  assert.equal(empty.protein, null);
});
t('diet solver: 25 yuan canteen returns a feasible plan and honest warnings', () => {
  const res = P.solveDiet('canteen', 25, 2400, 100);
  assert.ok(res.ok, res.message);
  assert.ok(res.cost <= 25.001, 'cost ' + res.cost);
  assert.ok(res.items.length >= 2);
  assert.ok(res.protein >= 70 && res.kcal >= 1600, 'too deficient: ' + res.protein + 'g / ' + res.kcal + 'kcal');
  assert.ok(Array.isArray(res.warnings));
  console.log('   -> canteen 25 (target 2400/100): cost', res.cost, 'kcal', res.kcal, 'protein', res.protein, 'warnings', res.warnings.length);
});
t('diet solver: 35 yuan canteen meets 2400/100', () => {
  const res = P.solveDiet('canteen', 35, 2400, 100);
  assert.ok(res.ok);
  assert.ok(res.protein >= 90, 'protein ' + res.protein);
  assert.ok(res.kcal >= 2040, 'kcal ' + res.kcal);
  console.log('   -> canteen 35: cost', res.cost, 'kcal', res.kcal, 'protein', res.protein, 'warnings', res.warnings.length);
});
t('diet solver: low budget warns instead of hiding deficit', () => {
  const res = P.solveDiet('canteen', 8, 2400, 110);
  assert.ok(res.ok);
  assert.ok(res.warnings.length >= 2, 'expected warnings, got ' + res.warnings.length);
  assert.ok(res.protein < 110);
});
t('diet solver: all 4 scenes return a plan within 25 yuan', () => {
  for (const scene of ['canteen', 'delivery', 'store', 'mixed']) {
    const res = P.solveDiet(scene, 25, 2300, 105);
    assert.ok(res.ok, scene + ' ' + res.message);
    assert.ok(res.cost <= 25.001, scene + ' cost');
    console.log('   ->', scene, 'cost', res.cost, 'kcal', res.kcal, 'protein', res.protein, 'warn', res.warnings.length);
  }
});
t('diet solver: missing targets returns error, no fake number', () => {
  const res = P.solveDiet('canteen', 25, null, null);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'missing_targets');
});
t('plan: week index, session build, week adjustments, home substitution', () => {
  const profile = { sex: 'male', age: 26, height: 175, weight: 70, goal: 'muscle', daysPerWeek: 3, equipment: 'gym' };
  const start = '2026-12-21'; // Monday
  assert.equal(P.planWeekIndex(start, new Date(2026, 11, 25)), 1);
  assert.equal(P.planWeekIndex(start, new Date(2026, 11, 28)), 2);
  assert.equal(P.planWeekIndex(start, new Date(2028, 0, 1)), 12);
  const day = P.getSchedule(profile).days[0];
  const s1 = P.buildSession(day, 1, profile);
  const s5 = P.buildSession(day, 5, profile);
  assert.ok(s1.items.length >= 4 && s1.estMinutes > 20);
  assert.ok(s5.items[0].targetSets >= s1.items[0].targetSets, 'week 5 volume should not be less than week 1');
  assert.equal(s1.items[0].rir, '3–4');
  const home = P.getSchedule(profile).days[0];
  const hs = P.buildSession(home, 3, Object.assign({}, profile, { equipment: 'home' }));
  const bad = hs.items.filter(it => !['bodyweight', 'dumbbell'].includes(it.ex.cat));
  assert.equal(bad.length, 0, 'home plan still has gym-only: ' + bad.map(x => x.name).join(','));
});
t('cards: generated count, unique ids, valid answers, options unique', () => {
  const cards = P.getCards();
  assert.ok(cards.length >= 150, 'cards ' + cards.length);
  const ids = new Set();
  for (const c of cards) {
    assert.ok(!ids.has(c.id), 'dup ' + c.id); ids.add(c.id);
    assert.ok(c.q && c.options.length >= 2 && c.answer >= 0 && c.answer < c.options.length, c.id);
    assert.equal(new Set(c.options).size, c.options.length, c.id + ' duplicate options');
    assert.ok(c.deck && c.explain, c.id);
  }
  console.log('   -> cards:', cards.length);
});
t('SRS: state machine, stats, mistakes, favorites', () => {
  const srs = { cards: {}, favorites: {}, mistakes: {}, answered: 0, correct: 0 };
  const now = 1_800_000_000_000;
  let r = P.rateCard(srs, 'c1', 2, now);
  assert.equal(r.interval, 1); assert.equal(r.reps, 1); assert.equal(r.due, now + 86400000);
  r = P.rateCard(srs, 'c1', 2, now + 1000);
  assert.equal(r.reps, 2); assert.ok(r.interval >= 2);
  r = P.rateCard(srs, 'c1', 0, now);
  assert.equal(r.interval, 0); assert.equal(r.lapses, 1); assert.ok(r.due <= now + 10 * 60 * 1000 + 1);
  for (let i = 0; i < 8; i++) P.rateCard(srs, 'c2', 3, now);
  assert.ok(srs.cards.c2.interval >= 21, 'mastered interval ' + srs.cards.c2.interval);
  P.recordAnswer(srs, 'c1', false, now); P.recordAnswer(srs, 'c1', true, now);
  assert.equal(srs.answered, 2); assert.equal(srs.correct, 1); assert.ok(srs.mistakes.c1);
  const cards = [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }];
  const st = P.srsStats(cards, srs, now);
  assert.equal(st.total, 3); assert.equal(st.seen, 2); assert.equal(st.mastered, 1); assert.equal(st.mistakes, 1); assert.equal(st.accuracy, 50);
});
t('export / import roundtrip', () => {
  const st = P.defaultState();
  st.profile.weight = 70; st.workouts.push({ id: 'w1', date: '2026-12-25' });
  P.setState(st);
  const text = P.exportState();
  P.resetState();
  assert.equal(P.getState().profile.weight, null);
  const res = P.importState(text);
  assert.ok(res.ok);
  assert.equal(P.getState().profile.weight, 70);
  assert.equal(P.getState().workouts.length, 1);
  assert.equal(P.importState('not json').ok, false);
  assert.equal(P.importState('{"foo":1}').ok, false);
});
t('week completion helper', () => {
  const workouts = [{ id: 'a', date: '2026-12-21' }, { id: 'b', date: '2026-12-23' }];
  const w = P.getWeekCompletion(workouts, new Date(2026, 11, 25));
  assert.equal(w.filter(d => d.done).length, 2);
  assert.equal(w.find(d => d.isToday).wd, '五');
});

console.log('\nRESULT', pass, 'passed,', fail, 'failed');
process.exit(fail ? 1 : 0);
