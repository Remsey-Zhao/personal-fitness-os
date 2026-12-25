import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const muscles = json('data/muscles.json');
const exercises = json('data/exercises.json');
const machines = json('data/machines.json');
const foods = json('data/foods.json');
const courses = json('data/courses.json');
const references = json('data/references.json');
const plan = json('data/plan.json');
const safety = json('data/safety.json');
const cardsExtra = json('data/cards_extra.json');

const data = {
  _meta: {
    app: 'Personal Fitness OS',
    version: '1.0.0',
    builtAt: new Date().toISOString(),
    source: '工作区资料与公开运动科学来源整理（见 docs/SOURCES.md）',
    note: '全部数据内嵌于本 HTML，可离线运行；用户数据仅保存在本机浏览器 LocalStorage。'
  },
  muscles: muscles.muscles,
  exercises: exercises.exercises,
  exercisesMeta: { source: exercises._source, note: exercises._note, categories: exercises.categories },
  machines: machines.machines,
  foods: foods.foods,
  foodsDisclaimer: foods._disclaimer,
  foodsSource: foods._source,
  courses,
  chapters: courses.chapters,
  references: references.references,
  plan,
  safety,
  cardsExtra,
  svgFront: read('assets/muscles-front.svg'),
  svgBack: read('assets/muscles-back.svg')
};

let html = read('src/index.html');
const css = read('src/styles.css');
html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + css + '\n</style>');

const scripts = ['js/core.js', 'js/svg.js', 'js/views.js', 'js/workout.js', 'js/app.js'];
for (const s of scripts) {
  const code = read('src/' + s);
  html = html.replace('<script src="' + s + '"></script>', '<script>\n' + code + '\n</script>');
}
const dataScript = '<script>window.PFO_DATA = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';\nwindow.PFO_BUILD = ' + JSON.stringify(data._meta) + ';</script>\n';
html = html.replace('<script>\n(function (root) {\n  \'use strict\';\n\n  var DB = root.PFO_DATA', dataScript + '<script>\n(function (root) {\n  \'use strict\';\n\n  var DB = root.PFO_DATA');
if (!html.includes('window.PFO_DATA = ')) {
  html = html.replace('<body>', '<body>\n' + dataScript);
}

fs.writeFileSync(path.join(ROOT, 'Personal_Fitness_OS.html'), html, 'utf8');
console.log('Built Personal_Fitness_OS.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
console.log('cards data:', muscles.muscles.length, 'muscles ·', exercises.exercises.length, 'exercises ·', foods.foods.length, 'foods ·', courses.chapters.length, 'chapters ·', plan.weeks.length, 'weeks');
