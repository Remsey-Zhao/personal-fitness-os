import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const refs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/references.json'), 'utf8')).references;
const ex = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/exercises.json'), 'utf8')).exercises;

const urls = new Map();
for (const [id, r] of Object.entries(refs)) urls.set(r.url, { kind: 'reference', id, title: r.title });
for (const e of ex) for (const v of e.videos) if (!urls.has(v.url)) urls.set(v.url, { kind: 'video-search', id: e.id, title: v.site + ' · ' + e.zh });

async function check(url) {
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36' } });
    return { status: res.status, ok: res.status >= 200 && res.status < 400 };
  } catch (e) {
    return { status: 0, ok: false, error: String(e.message || e).slice(0, 120) };
  }
}

const entries = [...urls.entries()];
const out = [];
let idx = 0;
async function worker() {
  while (idx < entries.length) {
    const i = idx++;
    const [url, meta] = entries[i];
    const res = await check(url);
    out.push({ url, ...meta, ...res });
    process.stdout.write(res.ok ? '.' : 'x');
  }
}
await Promise.all(Array.from({ length: 8 }, () => worker()));
out.sort((a, b) => a.kind.localeCompare(b.kind) || a.url.localeCompare(b.url));
const summary = {
  ranAt: new Date().toISOString(),
  note: 'HTTP 状态由本机网络环境直接请求得到；403/503 可能是站点反爬、WAF 或需浏览器人工打开，不等同于链接失效。Google/YouTube 在某些网络环境不可直接访问。',
  total: out.length,
  ok: out.filter(x => x.ok).length,
  notOk: out.filter(x => !x.ok).length,
  results: out
};
fs.writeFileSync(path.join(ROOT, 'tests/link-check.json'), JSON.stringify(summary, null, 2));
const byKind = {};
for (const r of out) { byKind[r.kind] = byKind[r.kind] || { ok: 0, bad: 0 }; if (r.ok) byKind[r.kind].ok++; else byKind[r.kind].bad++; }
console.log('\nlink check', summary.ok + '/' + summary.total, JSON.stringify(byKind));
for (const r of out.filter(x => !x.ok)) console.log('NOT-OK', r.status, r.kind, r.title.slice(0, 42), r.url.slice(0, 110), r.error || '');
