// 빌드 뒤 검사: dist 의 인라인 <script> 가 전부 _headers CSP script-src 해시에 있는지.
// 없으면 실패 (CSP 강제라 그대로 올리면 지도가 안 뜸). Astro 올리면 섬(island) 스크립트 해시가 바뀔 수 있음
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const csp = readFileSync(join(DIST, '_headers'), 'utf8').match(/script-src ([^;]*)/)[1];
const allowed = new Set([...csp.matchAll(/'sha256-([^']+)'/g)].map((m) => m[1]));

const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});

const missing = new Map();
for (const f of walk(DIST)) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!m[1] || m[0].startsWith('<script type="application/ld+json"')) continue; // 데이터라 CSP 안 걸림
    const h = createHash('sha256').update(m[1]).digest('base64');
    if (!allowed.has(h)) missing.set(h, f);
  }
}
if (missing.size) {
  console.error('CSP 에 없는 인라인 script (public/_headers script-src 에 넣을 것):');
  for (const [h, f] of missing) console.error(`  'sha256-${h}'  (${f})`);
  process.exit(1);
}
console.log('csp ok');
