// anchors.mjs - build every place of a compiled film in a headless browser and print its anchors and item boxes as JSON.
//   node tools/anchors.mjs <work dir> <place>=<set> [<place>=<set> ...]     -> stdout: { "<place>": { anchors, boxes } }
// tools/compile.py calls this after it writes work/sets/*.js, so camera targets come from the same code that draws the set.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(ROOT, 'engine', 'templates', 'threejs_film');
const [, , workDir, ...pairs] = process.argv;
if (!workDir || !pairs.length) { console.error('usage: node tools/anchors.mjs <work dir> <place>=<set> ...'); process.exit(2); }
const EP = path.resolve(workDir);
const ROOTS = { kit: KIT, ep: EP };
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/page.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><body></body>'); }
  const m = /^\/(kit|ep)\/(.*)$/.exec(u); const f = m && path.normalize(path.join(ROOTS[m[1]], m[2]));
  if (!f || !f.startsWith(ROOTS[m[1]]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') errors.push(m.text()); });
await page.goto(BASE + '/page.html');
const out = {};
for (const pr of pairs) {
  const [place, set] = pr.split('=');
  const res = await page.evaluate(async ({ set }) => {
    const THREE = await import('/kit/vendor/three.module.js');
    const B2T = p => new THREE.Vector3(p[0], p[2], -p[1]);
    const toon = (color, opt = {}) => new THREE.MeshToonMaterial({ color, ...opt });
    const scene = new THREE.Scene();
    const mod = await import('/ep/sets/' + set + '.js');
    const built = (await mod.build(THREE, scene, {}, { THREE, B2T, toon, film: {}, place: {}, light: {} })) || {};
    return { anchors: built.anchors || {}, boxes: built.boxes || {} };
  }, { set }).catch(e => ({ error: String(e) }));
  out[place] = res;
}
if (errors.length) out._warnings = [...new Set(errors)];
process.stdout.write(JSON.stringify(out));
await browser.close(); server.close();
