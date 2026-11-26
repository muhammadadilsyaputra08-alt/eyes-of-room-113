// Menghasilkan APP_MAP.json: peta modul, ekspor, impor, data, aturan. Gunakan --check di CI.
import fs from 'node:fs';
import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..');
const W = path.join(R, 'web');
const rd = f => fs.readFileSync(path.join(W, f), 'utf8');
const NOTES = {
  'core.js': 'util, bus, DATA loader, sprite atlas, state+save (localStorage)',
  'logic.js': 'ATURAN deklaratif: unlock lokasi, RULES hotspot, GOALS bab, SUPPORTS, VERDICTS, TIMELINE, FINAL, ending, DOCS',
  'game.js': 'controller G: bukti/item/xp/trust, bab, travel, interact, combine, kontradiksi, papan',
  'ui.js': 'UI DOM: HUD, panel, notebook, inventory, peta, pengaturan, title, ending',
  'dialogue.js': 'interogasi (Dialogue) dan konfrontasi akhir (Final)',
  'board.js': 'modal Detective Board',
  'puzzles.js': 'widget puzzle (numlock, eyecombo, clock, audio, timeline, gears, hiddenmarks, slider, redactdoc)',
  'scene.js': 'renderer canvas + hit-test hotspot + efek horor',
  'audio.js': 'WebAudio bgm/sfx',
  'main.js': 'boot, expose window.__eor'
};
const jsFiles = fs.readdirSync(path.join(W, 'js')).filter(f => f.endsWith('.js')).sort();
const modules = {};
for (const f of jsFiles) {
  const s = rd('js/' + f);
  modules[f] = {
    purpose: NOTES[f] || '',
    lines: s.split('\n').length,
    imports: [...new Set([...s.matchAll(/from\s+'\.\/(\w+\.js)'/g)].map(m => m[1]))].sort(),
    exports: [...s.matchAll(/^export\s+(?:const|let|function|async function|class)\s+(\w+)/gm)].map(m => m[1])
  };
}
const dataDir = path.join(W, 'assets/data');
const data = Object.fromEntries(fs.readdirSync(dataDir).sort().map(f => [f, fs.statSync(path.join(dataDir, f)).size]));
const count = d => fs.readdirSync(path.join(W, d)).length;
const logic = rd('js/logic.js');
const topLevel = [...logic.matchAll(/^export\s+(?:const|function)\s+(\w+)/gm)].map(m => m[1]);
const map = {
  app: 'Eyes of Room 113', appId: 'com.eyesofroom113.game',
  stack: 'vanilla ES modules (web/) + Capacitor Android; tanpa build web',
  entry: 'web/index.html -> js/main.js',
  modules,
  logicSections: topLevel,
  dataFiles: data,
  assets: { img: count('assets/img'), bgm: count('assets/audio/bgm'), sfx: count('assets/audio/sfx') },
  storageKeys: ['eor113.save.v1', 'eor113.meta.v1', 'eor113.ck.N'],
  debug: 'window.__eor = {G, UI, Scene, Audio, Core, Logic, S, DATA}',
  tasks: 'lihat docs/APP_MAP.md bagian "Cara mengubah X"'
};
const out = JSON.stringify(map, null, 2) + '\n';
const file = path.join(R, 'APP_MAP.json');
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (cur !== out) { console.error('APP_MAP.json usang. Jalankan: npm run map'); process.exit(1); }
  console.log('APP_MAP.json mutakhir');
} else { fs.writeFileSync(file, out); console.log('APP_MAP.json ditulis'); }
