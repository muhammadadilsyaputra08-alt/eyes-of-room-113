// core.js — utilitas, state, penyimpanan, loader data, sprite atlas
export const W = 320, H = 180, U = 3; // resolusi native, skala desain 3x => 960x540

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, cls, attrs, kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  if (kids) for (const c of [].concat(kids)) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export function shuffle(a, seed) {
  a = a.slice();
  let s = seed || (Math.random() * 1e9) | 0;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- event bus ----------
const L = {};
export const bus = {
  on(n, f) { (L[n] ||= []).push(f); return () => bus.off(n, f); },
  off(n, f) { L[n] = (L[n] || []).filter(x => x !== f); },
  emit(n, ...a) { (L[n] || []).slice().forEach(f => { try { f(...a); } catch (e) { console.error('[bus]', n, e); } }); }
};

// ---------- data ----------
export const DATA = {};
export async function loadData() {
  const get = async f => { const r = await fetch('assets/data/' + f); if (!r.ok) throw new Error('gagal memuat ' + f); return r.json(); };
  const files = ['chapters', 'endings', 'evidence', 'items', 'hotspot_text', 'hotspots', 'map_graph', 'map_node_rects', 'ui_layout', 'audio_manifest'];
  const res = await Promise.all(files.map(f => get(f + '.json')));
  files.forEach((f, i) => DATA[f] = res[i]);
  for (const c of ['arthur', 'victor', 'marcus', 'evelyn', 'daniel']) DATA['dlg_' + c] = await get(`dialogue_${c}.json`);
  DATA.evMap = Object.fromEntries(DATA.evidence.evidence.map(e => [e.id, e]));
  DATA.coMap = Object.fromEntries(DATA.evidence.contradictions.map(e => [e.id, e]));
  DATA.itemMap = Object.fromEntries(DATA.items.items.map(e => [e.id, e]));
  DATA.htText = {};
  for (const e of DATA.hotspot_text.entries) DATA.htText[e.scene.replace(/^bg_/, '') + '.' + e.id] = e;
  DATA.nodeRect = Object.fromEntries(DATA.map_node_rects.map(n => [n.id, n.rect]));
}

// ---------- sprite atlas ----------
export const SP = { img: null, frames: {}, w: 0, h: 0, urls: {} };
export async function loadSprites() {
  const j = await (await fetch('assets/atlas.json')).json();
  SP.frames = j.frames; SP.w = j.size.w; SP.h = j.size.h;
  SP.img = await loadImg('assets/atlas.png');
}
export function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + src)); i.src = src; });
}
export function spriteURL(name) {
  if (SP.urls[name]) return SP.urls[name];
  const f = SP.frames[name]; if (!f) return '';
  const c = document.createElement('canvas'); c.width = f.w; c.height = f.h;
  c.getContext('2d').drawImage(SP.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  return (SP.urls[name] = c.toDataURL());
}
// elemen sprite berbasis background atlas (skala bulat)
export function spr(name, scale = U, cls = '') {
  const f = SP.frames[name];
  const d = el('span', 'spr ' + cls);
  if (!f) { d.style.cssText = 'display:inline-block;width:' + 8 * scale + 'px;height:' + 8 * scale + 'px'; return d; }
  d.style.cssText = `width:${f.w * scale}px;height:${f.h * scale}px;background-image:url(assets/atlas.png);` +
    `background-size:${SP.w * scale}px ${SP.h * scale}px;background-position:-${f.x * scale}px -${f.y * scale}px`;
  d.dataset.sprite = name;
  return d;
}
export function setSprite(node, name, scale = U) {
  const f = SP.frames[name]; if (!f) return;
  node.style.width = f.w * scale + 'px'; node.style.height = f.h * scale + 'px';
  node.style.backgroundImage = 'url(assets/atlas.png)';
  node.style.backgroundSize = `${SP.w * scale}px ${SP.h * scale}px`;
  node.style.backgroundPosition = `-${f.x * scale}px -${f.y * scale}px`;
  node.dataset.sprite = name;
}
// gambar mandiri (bg/ending/dll.)
export const IMG = {};
export async function loadImages(names) {
  await Promise.all(names.map(async n => { IMG[n] = await loadImg(`assets/img/${n}.png`); }));
}

// ---------- state ----------
export const SAVE_KEY = 'eor113.save.v1';
export const META_KEY = 'eor113.meta.v1';
export const CK_KEY = n => `eor113.ck.${n}`;

export function newState() {
  return {
    v: 1, ch: 0, loc: 'exterior', xp: 0, t0: Date.now(), play: 0,
    items: [], ev: [], notes: [], hs: {}, flags: {},
    trust: { arthur: 1, victor: 0, marcus: 0, evelyn: 1, daniel: 0 },
    skills: { observation: 2, deduction: 1, psychology: 2, memory: 1 },
    co: { found: [], solved: [] },
    links: [], supp: [], board: { pos: {}, placed: [] },
    dlg: {}, log: [], verdict: {}, stats: { wrongLinks: 0, wrongEv: 0, hints: 0 }, seen: {}
  };
}
export let S = newState();
export function setState(s) { S = s; bus.emit('state:replaced'); }
export function loadMeta() {
  try { return Object.assign({ endings: [], vol: { music: 0.7, sfx: 0.9 }, textSpeed: 1, hints: false, noScare: false, tutorial: false, maxCh: 0 }, JSON.parse(localStorage.getItem(META_KEY) || '{}')); }
  catch { return { endings: [], vol: { music: 0.7, sfx: 0.9 }, textSpeed: 1, hints: false, noScare: false, tutorial: false, maxCh: 0 }; }
}
export const META = loadMeta();
export function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch { /* storage penuh/diblokir */ } }
let saveTimer = 0;
export function saveNow() {
  try { S.play += 0; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* abaikan */ }
}
export function autosave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }
export function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
export function loadSave() {
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY)); if (j && j.v === 1) return Object.assign(newState(), j); } catch { /* rusak */ }
  return null;
}
export function saveCheckpoint(n) { try { localStorage.setItem(CK_KEY(n), JSON.stringify(S)); META.maxCh = Math.max(META.maxCh || 0, n); saveMeta(); } catch { /* */ } }
export function loadCheckpoint(n) {
  try { const j = JSON.parse(localStorage.getItem(CK_KEY(n))); if (j && j.v === 1) return Object.assign(newState(), j); } catch { /* */ }
  return null;
}
export function clearAll() {
  try { Object.keys(localStorage).filter(k => k.startsWith('eor113.')).forEach(k => localStorage.removeItem(k)); } catch { /* */ }
}
export const has = {
  item: id => S.items.includes(id),
  ev: id => S.ev.includes(id),
  flag: f => !!S.flags[f],
  co: id => S.co.solved.includes(id)
};
