// Verifikasi statis: JSON valid, referensi aset ada, impor modul valid, tanpa rahasia.
import fs from 'node:fs';
import path from 'node:path';
const W = path.resolve(import.meta.dirname, '..', 'web');
let err = 0; const bad = m => { console.error('GAGAL:', m); err++; };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(W);
for (const f of files.filter(f => f.endsWith('.json') || f.endsWith('.webmanifest'))) try { JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { bad('JSON ' + f); }
for (const f of files.filter(f => f.endsWith('.js'))) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/from\s+'(\.\/[^']+)'/g)) if (!fs.existsSync(path.join(path.dirname(f), m[1]))) bad(`impor ${m[1]} di ${f}`);
  if (/(api[_-]?key|secret|password)\s*[:=]\s*['"][^'"]{8,}/i.test(s)) bad('kemungkinan rahasia di ' + f);
}
const am = JSON.parse(fs.readFileSync(path.join(W, 'assets/data/audio_manifest.json'), 'utf8'));
const atlas = JSON.parse(fs.readFileSync(path.join(W, 'assets/atlas.json'), 'utf8'));
if (!Object.keys(atlas.frames).length) bad('atlas kosong');
for (const m of fs.readFileSync(path.join(W, 'index.html'), 'utf8').matchAll(/(?:src|href)="([^"#]+)"/g)) if (!fs.existsSync(path.join(W, m[1]))) bad('index.html -> ' + m[1]);
console.log(err ? `${err} masalah` : 'verify OK (' + files.length + ' file)');
process.exit(err ? 1 : 0);
