// ui.js — HUD, toast, narasi, panel (inventory, notebook, berkas, peta, pengaturan), kartu bab, CG, ending
import { S, DATA, META, saveMeta, el, $, spr, spriteURL, SP, has, bus, saveNow, hasSave, loadSave, loadCheckpoint, clearAll, sleep, U } from './core.js';
import * as L from './logic.js';
import { Audio } from './audio.js';
import { Scene } from './scene.js';
import { G } from './game.js';
import { Puzzles } from './puzzles.js';
import { Dialogue, Final } from './dialogue.js';
import { Board } from './board.js';

const SRC = { lobby: 'Lobi', admin: 'Ruang Admin', victor: 'Kamar Victor', daniel: 'Kamar Daniel', evelyn: 'Kamar Evelyn', arthur: 'Ruang Arthur', basement: 'Basement', room113: 'Kamar 113', elena_room: 'Kamar 105', hidden_space: 'Ruang Tersembunyi', laundry: 'Laundry', backyard: 'Halaman Belakang', storage_room: 'Penyimpanan', marcus: 'Kamar Marcus', corridor_2f: 'Koridor 2F', corridor_1f: 'Koridor 1F', vacant_room: 'Kamar Kosong', exterior: 'Eksterior', combine: 'Gabungan', dialogue: 'Dialog' };
const srcName = s => { const k = String(s || '').split(/[/.]/)[0]; return SRC[k] || k || ''; };

export const UI = {
  stage: null, modals: [], narr: null, cardOpen: false, fading: false, dots: {},
  busy() { return this.modals.length > 0 || !!this.narr || this.cardOpen || Dialogue.active || this.fading; },

  init() {
    const stage = this.stage = $('#stage');
    const fit = () => {
      const s = Math.min(innerWidth / 960, innerHeight / 540);
      stage.style.transform = `scale(${s})`; stage.style.left = (innerWidth - 960 * s) / 2 + 'px'; stage.style.top = (innerHeight - 540 * s) / 2 + 'px';
      document.body.classList.toggle('portrait', innerHeight > innerWidth && innerWidth < 760);
    };
    addEventListener('resize', fit); fit();
    this.buildHud(); this.buildBottom();
    Scene.init($('#scene'));
    Scene.onHover = (h, e) => this.hoverLabel(h, e);
    $('#scene').addEventListener('click', e => {
      if (this.busy()) return;
      const p = Scene.toNative(e); const h = Scene.hit(p.x, p.y);
      if (h) G.interact(h); else this.toast('Tidak ada apa-apa di sini. Tekan ◎ untuk melihat area ketuk.', null, 1800);
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (this.narr) this.narr.finish(); else this.closeTop(); }
      if ((e.key === ' ' || e.key === 'Enter') && this.narr) { e.preventDefault(); this.narr.finish(); }
    });
    document.addEventListener('pointerdown', () => Audio.unlock(), { once: false });
    bus.on('xp', () => this.refreshHud());
    $('#rot-continue').onclick = () => document.body.classList.remove('portrait');
  },

  // ---------- HUD ----------
  buildHud() {
    const hud = $('#hud'); hud.innerHTML = '';
    hud.append(
      el('div', 'hud-left', null, [el('div', 'hud-loc', { id: 'hud-loc' }), el('div', 'hud-ch', { id: 'hud-ch' })]),
      el('div', 'hud-xp', null, [el('div', 'xp-lv', { id: 'xp-lv' }), el('div', 'xp-bar', null, [el('i', '', { id: 'xp-fill' })]), el('div', 'xp-txt', { id: 'xp-txt' })]),
      el('div', 'hud-nav', { id: 'hud-nav' })
    );
    const nav = [['map', 'icon_nav_explore', 'Peta'], ['inventory', 'icon_nav_inventory', 'Inventory'], ['notebook', 'icon_nav_notebook', 'Notebook'], ['board', 'icon_nav_evidence_board', 'Papan Bukti'], ['files', 'icon_nav_character_files', 'Berkas'], ['settings', 'icon_nav_settings', 'Pengaturan']];
    nav.forEach(([id, ic, tip]) => {
      const b = el('button', 'navbtn', { 'data-nav': id, title: tip, 'aria-label': tip, onclick: () => { if (this.cardOpen || Dialogue.active || this.narr) return; Audio.sfx('sfx_ui_click', .5); this.openPanel(id); } }, [spr(ic, 3)]);
      b.append(el('b', 'dot'));
      $('#hud-nav').append(b);
    });
  },
  badge(id) { const b = $(`.navbtn[data-nav="${id}"]`); if (b && !(this.top && this.top.id === id)) b.classList.add('new'); },
  clearBadge(id) { const b = $(`.navbtn[data-nav="${id}"]`); if (b) b.classList.remove('new'); },
  refreshHud() {
    const d = L.LOCS[S.loc] || {};
    $('#hud-loc').textContent = d.name || '';
    const chn = DATA.chapters[S.ch];
    $('#hud-ch').textContent = chn ? chn.title : '';
    const lv = Math.floor(S.xp / 100) + 1;
    $('#xp-lv').textContent = 'Lv.' + lv; $('#xp-fill').style.width = (S.xp % 100) + '%';
    $('#xp-txt').textContent = L.LEVELS[Math.min(lv - 1, L.LEVELS.length - 1)];
  },

  // ---------- tombol bawah ----------
  buildBottom() {
    const b = $('#bottom'); b.innerHTML = '';
    b.append(el('div', 'bt-left', { id: 'bt-left' }), el('div', 'bt-right', { id: 'bt-right' }));
  },
  refreshBottom() {
    const l = $('#bt-left'), r = $('#bt-right'); l.innerHTML = ''; r.innerHTML = '';
    const d = L.LOCS[S.loc] || {};
    if (d.back) l.append(this.btn('◀ ' + (L.LOCS[d.back] || {}).name, () => G.back(), 'btn-back'));
    if (G.held) {
      const it = G.itemInfo(G.held);
      l.append(el('div', 'held', null, [spr(G.itemIcon(G.held), 2), el('span', '', { text: 'Dipakai: ' + it.name }), el('button', 'x', { text: '✕', onclick: () => G.setHeld(null) })]));
    }
    if (S.ch >= 8 && !S.flags.concluded) {
      r.append(this.btn(S.flags.timeline_ok ? 'Hadapi Arthur' : 'Susun Kronologi', async () => {
        if (this.busy()) return;
        if (!S.flags.timeline_ok) {
          if (!L.TIMELINE.every(t => has.ev(t.ev))) { this.toast('Bukti kronologi belum lengkap (jam lobi, CCTV, jam tangan, gundukan tanah, pintu 105).', 'icon_nav_notebook', 5200); return; }
          const ok = await Puzzles.run({ type: 'timeline', title: 'Kronologi Malam Itu' }); if (ok) { S.flags.timeline_ok = true; this.refreshBottom(); }
        } else await Final.run();
      }, 'btn-talk'));
    }
    for (const [c, n] of Object.entries(L.NPCS)) {
      if (n.at.includes(S.loc) && L.check(n.cond)) {
        const lbl = c === 'marcus' && S.loc === 'corridor_1f' && !S.flags.marcus_open ? 'Ketuk pintu 104' : 'Bicara: ' + n.name;
        r.append(this.btn(lbl, () => { if (!this.busy()) Dialogue.open(c); }, 'btn-talk'));
      }
    }
    r.append(this.btn('◎', () => { Scene.hint = !Scene.hint; META.hints = Scene.hint; saveMeta(); this.refreshBottom(); }, 'btn-hint' + (Scene.hint ? ' on' : ''), 'Tampilkan area ketuk'));
  },
  btn(text, fn, cls = '', title = '') { return el('button', 'btn ' + cls, { text, title, 'aria-label': title || text, onclick: () => { Audio.sfx('sfx_ui_click', .5); fn(); } }); },
  hoverLabel(h, e) {
    const t = $('#tip');
    if (!h || this.busy()) { t.style.display = 'none'; return; }
    t.textContent = h.label; t.style.display = 'block';
    const r = $('#stage').getBoundingClientRect(); const s = r.width / 960;
    t.style.left = Math.min(740, Math.max(8, (e.clientX - r.left) / s + 14)) + 'px'; t.style.top = Math.max(64, (e.clientY - r.top) / s - 36) + 'px';
    $('#scene').style.cursor = 'pointer';
  },

  // ---------- toast ----------
  toast(text, icon, ms = 3200) {
    const box = $('#toasts');
    while (box.children.length >= 3) box.firstChild.remove();
    const t = el('div', 'toast', null, [icon && SP.frames[icon] ? spr(icon, 2) : el('i', 'toast-dot'), el('span', '', { text })]);
    box.append(t); setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 400);
  },
  shake() { const s = $('#stage'); s.classList.add('shake'); setTimeout(() => s.classList.remove('shake'), 600); },
  async fade(on) {
    const f = $('#fade'); this.fading = true; f.classList.toggle('on', on); await sleep(230); if (!on) this.fading = false; return;
  },

  // ---------- narasi ----------
  narrate(text, opt = {}) {
    return new Promise(res => {
      if (this.narr) { const prev = this.narr; prev.finish(true); }
      const box = el('div', 'narr panel-d');
      if (opt.title) box.append(el('div', 'nameplate', { text: opt.title }));
      const body = el('p', 'narr-text'); box.append(body, el('div', 'narr-next', { text: '▼' }));
      $('#narr').append(box);
      const full = String(text); let i = 0, done = false;
      const speed = 70 * (META.textSpeed || 1);
      const tick = setInterval(() => { i += Math.max(1, Math.round(speed / 30)); body.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(tick); done = true; box.classList.add('done'); } }, 33);
      const api = {
        finish: force => {
          if (!done && !force) { clearInterval(tick); body.textContent = full; done = true; box.classList.add('done'); return; }
          clearInterval(tick); box.remove(); if (this.narr === api) this.narr = null; res();
          if (!this.narr) { G.soon(); }
        }
      };
      box.addEventListener('click', () => api.finish());
      this.narr = api;
      if (opt.sfx) Audio.sfx(opt.sfx);
    });
  },

  // ---------- modal ----------
  modal(id, title, build, opt = {}) {
    this.closeTop(true);
    const wrap = el('div', 'modal ' + (opt.cls || ''), { 'data-modal': id });
    const panel = el('div', 'mpanel');
    const head = el('div', 'mhead', null, [el('h2', '', { text: title }), el('button', 'mclose', { text: '✕', 'aria-label': 'Tutup', onclick: () => this.closeTop() })]);
    const body = el('div', 'mbody'); panel.append(head, body); wrap.append(panel);
    $('#panels').append(wrap);
    const m = { id, el: wrap, body, close: () => this._close(m), onClose: opt.onClose };
    this.modals.push(m); this.top = m; this.clearBadge(id);
    build(body, m);
    document.querySelectorAll('.navbtn').forEach(b => b.classList.toggle('active', b.dataset.nav === id));
    Audio.sfx('sfx_page_turn', .5);
    G.syncLoops();
    return m;
  },
  _close(m) {
    m.el.remove(); this.modals = this.modals.filter(x => x !== m); this.top = this.modals[this.modals.length - 1] || null;
    if (m.onClose) m.onClose();
    document.querySelectorAll('.navbtn').forEach(b => b.classList.toggle('active', !!this.top && b.dataset.nav === this.top.id));
    G.syncLoops(); if (!this.busy()) { G.soon(); G.refreshHotspots(); }
  },
  closeTop(silent) { const m = this.modals[this.modals.length - 1]; if (m) this._close(m); },
  closeAll() { [...this.modals].forEach(m => this._close(m)); },
  openPanel(id) {
    if (this.top && this.top.id === id) { this.closeTop(); return; }
    ({ map: () => this.mapPanel(), inventory: () => this.inventory(), notebook: () => this.notebook(), board: () => Board.open(), files: () => this.files(), settings: () => this.settings() })[id]();
  },

  // ---------- peta ----------
  mapPanel() {
    this.modal('map', 'Peta Ashwood Residence', body => {
      const wrap = el('div', 'mapwrap');
      wrap.append(el('img', 'mapimg', { src: 'assets/img/ui_map_ashwood.png', alt: 'Peta' }));
      const nodes = DATA.map_graph.nodes || [];
      for (const n of nodes) {
        const loc = L.MAP_NODE[n.id] || n.id; const d = L.LOCS[loc];
        const r = DATA.nodeRect[n.id]; if (!d || !r) continue;
        const ok = G.unlocked(loc), cur = S.loc === loc;
        const b = el('button', 'node' + (ok ? '' : ' locked') + (cur ? ' cur' : ''), {
          style: `left:${r[0] * U}px;top:${r[1] * U}px;width:${r[2] * U}px;height:${r[3] * U}px`, title: d.name, 'aria-label': d.name + (ok ? '' : ' (terkunci)'),
          onclick: async () => { if (!ok) { Audio.sfx('sfx_door_locked'); this.toast(d.reason || 'Terkunci.', 'icon_nav_explore', 4600); return; } this.closeTop(); await G.tryTravel(loc); }
        });
        if (!ok) b.append(el('span', 'lk', { text: '🔒' })); if (cur) b.append(el('i', 'here'));
        wrap.append(b);
      }
      body.append(wrap, el('p', 'maphint', { text: 'Ketuk ruangan untuk berpindah. Ruangan gelap masih terkunci.' }));
    }, { cls: 'wide' });
  },

  // ---------- inventory ----------
  inventory(sel, combining) {
    this.modal('inventory', 'Inventory', (body, m) => {
      m.sel = sel || null; m.combining = !!combining;
      const render = () => {
        body.innerHTML = '';
        const grid = el('div', 'inv-grid'); const det = el('div', 'inv-detail panel-i');
        const items = S.items;
        for (let i = 0; i < Math.max(15, items.length); i++) {
          const id = items[i]; const slot = el('button', 'slot' + (id && id === m.sel ? ' sel' : ''), { 'aria-label': id ? G.itemInfo(id).name : 'slot kosong' });
          if (id) {
            slot.append(spr(G.itemIcon(id), 3));
            slot.onclick = async () => {
              Audio.sfx('sfx_ui_click', .5);
              if (m.combining && m.sel && m.sel !== id) { const a = m.sel; m.combining = false; m.sel = null; await G.combine(a, id); render(); return; }
              m.sel = id; m.combining = false; render();
            };
          }
          grid.append(slot);
        }
        if (m.sel && has.item(m.sel)) {
          const it = G.itemInfo(m.sel);
          det.append(el('div', 'idet-head', null, [spr(G.itemIcon(m.sel), 3), el('h3', '', { text: it.name })]), el('p', '', { text: it.description }));
          const bt = el('div', 'idet-btn');
          if (L.DOCS[m.sel]) bt.append(this.btn('Baca', () => this.doc(m.sel)));
          bt.append(this.btn('Gunakan', () => { G.setHeld(m.sel); this.closeTop(); this.toast('Ketuk objek di ruangan untuk memakai ' + it.name + '.', G.itemIcon(m.sel), 3800); }));
          bt.append(this.btn(m.combining ? 'Pilih benda kedua…' : 'Gabungkan', () => { m.combining = true; render(); }, m.combining ? 'on' : ''));
          det.append(bt);
        } else det.append(el('p', 'dim', { text: items.length ? 'Pilih sebuah benda.' : 'Belum ada benda. Periksa ruangan dengan teliti.' }));
        body.append(grid, det);
      };
      render(); m.render = render;
    });
  },
  refreshInventory() { if (this.top && this.top.id === 'inventory' && this.top.render) this.top.render(); },
  doc(id) {
    const d = L.DOCS[id]; if (!d) return;
    S.seen['doc:' + id] = true;
    this.modal('doc', d.title, body => {
      const page = el('div', 'docpage');
      d.lines.forEach(ln => {
        const p = el('p', '');
        String(ln).split(/(\[\[.*?\]\])/).forEach(part => {
          if (part.startsWith('[[')) p.append(el('span', 'redact', { text: part.slice(2, -2) }));
          else p.append(part);
        });
        page.append(p);
      });
      body.append(page);
    }, { cls: 'doc' });
  },

  // ---------- notebook ----------
  notebook(tab = 'profile') {
    this.modal('notebook', 'Notebook', (body, m) => {
      const tabs = [['profile', 'Profil'], ['evidence', 'Bukti'], ['co', 'Kontradiksi'], ['notes', 'Catatan'], ['log', 'Dialog']];
      const bar = el('div', 'nb-tabs'); const page = el('div', 'nb-page');
      body.append(bar, page);
      const show = t => {
        bar.innerHTML = ''; page.innerHTML = '';
        tabs.forEach(([id, lbl]) => bar.append(el('button', 'nb-tab' + (id === t ? ' on' : ''), { text: lbl, onclick: () => { Audio.sfx('sfx_page_turn', .6); show(id); } })));
        const sc = el('div', 'nb-scroll'); page.append(sc);
        if (t === 'profile') {
          const lv = Math.floor(S.xp / 100) + 1;
          sc.append(el('h3', '', { text: `${L.LEVELS[Math.min(lv - 1, L.LEVELS.length - 1)]} — Level ${lv} (${S.xp % 100}/100 XP)` }));
          for (const k of ['observation', 'deduction', 'psychology', 'memory'])
            sc.append(el('div', 'skill', null, [spr('icon_skill_' + k, 2), el('b', '', { text: `${L.SKILL_NAMES[k]} Lv.${S.skills[k]}` }), el('span', '', { text: ' ' + L.SKILL_DESC[k] })]));
          const g = L.GOALS[S.ch];
          sc.append(el('h3', '', { text: 'Tujuan saat ini' }), el('p', '', { text: g ? g.hint : '' }));
          sc.append(el('p', 'dim', { text: `Bukti ${S.ev.length}/${DATA.evidence.evidence.length} · Kontradiksi ${S.co.solved.length}/${DATA.evidence.contradictions.length}` }));
        } else if (t === 'evidence') {
          if (!S.ev.length) sc.append(el('p', 'dim', { text: 'Belum ada bukti.' }));
          [...S.ev].reverse().forEach(id => { const e = DATA.evMap[id] || {}; sc.append(el('div', 'ev', null, [el('b', '', { text: e.label || id }), el('small', '', { text: ' — ' + srcName(e.source) }), el('div', 'evd', { text: e.label ? '' : '' })])); });
        } else if (t === 'co') {
          DATA.evidence.contradictions.forEach(c => {
            const solved = S.co.solved.includes(c.id), found = S.co.found.includes(c.id);
            sc.append(el('div', 'co ' + (solved ? 'ok' : found ? 'found' : ''), null, [
              el('b', '', { text: solved ? '✔ Terpecahkan' : found ? '! Terdeteksi' : '??? Kontradiksi tersembunyi' }),
              el('div', 'evd', { text: solved || found ? c.statement : 'Belum ditemukan.' }),
              solved ? el('div', 'evd good', { text: c.resolution_hint }) : null
            ]));
          });
          sc.append(this.btn('Buka Papan Bukti', () => Board.open()));
        } else if (t === 'notes') {
          if (!S.notes.length) sc.append(el('p', 'dim', { text: 'Belum ada catatan.' }));
          S.notes.forEach(n => sc.append(el('div', 'ev', null, [el('b', '', { text: n.title }), el('div', 'evd', { text: n.text })])));
        } else {
          const log = S.skills.memory >= 2 ? S.log : S.log.slice(-6);
          if (S.skills.memory < 2) sc.append(el('p', 'dim', { text: 'Memory Lv.1: hanya 6 percakapan terakhir yang teringat.' }));
          if (!log.length) sc.append(el('p', 'dim', { text: 'Belum ada percakapan.' }));
          [...log].reverse().forEach(l => sc.append(el('div', 'ev', null, [el('b', '', { text: l.who }), el('small', '', { text: ' — ' + l.q }), el('div', 'evd', { text: l.a })])));
        }
      };
      show(tab);
    }, { cls: 'wide nb' });
  },

  // ---------- berkas karakter ----------
  files() {
    this.modal('files', 'Berkas Karakter', body => {
      const grid = el('div', 'files');
      for (const [id, c] of Object.entries(L.CHAR_FILES)) {
        const lines = c.lines.filter(([cond]) => L.check(cond)).map(l => l[1]);
        const card = el('div', 'fcard', null, [
          el('div', 'fport', null, [spr(c.portrait, 2)]),
          el('div', 'fname', { text: c.name }), el('div', 'frole', { text: c.role }),
          el('div', 'ftext', null, lines.map(t => el('p', '', { text: '• ' + t })))
        ]);
        if (S.trust[id] != null) {
          const bar = el('div', 'ftrust', null, [el('span', '', { text: 'Kepercayaan' }), el('div', 'tbar', null, [el('i', '', { style: `width:${Math.max(0, S.trust[id]) / 6 * 100}%` })])]);
          card.append(bar);
        }
        grid.append(card);
      }
      body.append(grid);
    }, { cls: 'wide' });
  },

  // ---------- pengaturan ----------
  settings() {
    this.modal('settings', 'Pengaturan', body => {
      const row = (lbl, node) => el('label', 'srow', null, [el('span', '', { text: lbl }), node]);
      const slider = (v, fn) => el('input', '', { type: 'range', min: 0, max: 1, step: .05, value: v, oninput: e => fn(+e.target.value) });
      const chk = (v, fn) => el('input', '', { type: 'checkbox', checked: v ? '' : null, onchange: e => fn(e.target.checked) });
      body.append(
        row('Musik', slider(META.vol.music, v => Audio.setVol('music', v))),
        row('Efek suara', slider(META.vol.sfx, v => Audio.setVol('sfx', v))),
        row('Kecepatan teks', el('select', '', { onchange: e => { META.textSpeed = +e.target.value; saveMeta(); } }, [['Lambat', .6], ['Normal', 1], ['Cepat', 2], ['Instan', 20]].map(([t, v]) => el('option', '', { value: v, text: t, selected: META.textSpeed === v ? '' : null })))),
        row('Selalu tampilkan area ketuk (◎)', chk(META.hints, v => { META.hints = v; Scene.hint = v; saveMeta(); this.refreshBottom(); })),
        row('Kurangi jumpscare', chk(META.noScare, v => { META.noScare = v; saveMeta(); })),
        el('div', 'srow', null, [this.btn('Simpan sekarang', () => { saveNow(); this.toast('Permainan disimpan.', 'icon_nav_settings'); }), this.btn('Menu utama', () => { saveNow(); this.closeAll(); this.title(); }),
          this.btn('Hapus semua data', () => { if (confirm('Hapus semua progres dan ending?')) { clearAll(); location.reload(); } })]),
        el('p', 'dim', { text: 'Progres tersimpan otomatis di perangkat ini.' })
      );
    });
  },

  // ---------- layar penuh ----------
  cover(node, cls = '') { const c = $('#cover'); c.innerHTML = ''; c.className = 'on ' + cls; c.append(node); },
  uncover() { const c = $('#cover'); c.className = ''; c.innerHTML = ''; },
  async chapterCard(n) {
    this.cardOpen = true; Audio.sfx('sfx_ui_confirm');
    const ch = DATA.chapters[n] || { title: '', intro: '' };
    const card = el('div', 'chcard', null, [
      el('div', 'chnum', { text: n === 0 ? 'PROLOG' : 'BAB ' + n }), el('h1', '', { text: String(ch.title).replace(/^(Bab \d+|Prolog)\s*[—-]\s*/i, '') }),
      el('p', '', { text: ch.intro || '' }), el('small', '', { text: 'Ketuk untuk melanjutkan' })
    ]);
    this.cover(card, 'chapter');
    await new Promise(r => { card.onclick = r; setTimeout(r, 14000); });
    this.uncover(); this.cardOpen = false;
  },
  async cg(name, text, bgm) {
    this.cardOpen = true; if (bgm) G.setBgm(bgm);
    const node = el('div', 'cgview', null, [el('img', '', { src: `assets/img/${name}.png`, alt: name }), el('p', '', { text }), el('small', '', { text: 'Ketuk untuk melanjutkan' })]);
    this.cover(node, 'cg'); await new Promise(r => { node.onclick = r; setTimeout(r, 20000); });
    this.uncover(); this.cardOpen = false; G.setBgm(G.bgmFor(S.loc));
  },
  puzzle(def, key) { return Puzzles.run(def, key); },
  verdict(id) {
    const v = L.VERDICTS[id];
    return new Promise(res => {
      this.modal('verdict', 'Penilaian: ' + v.name, (body, m) => {
        m.noClose = true;
        body.append(el('p', 'vq', { text: v.q }), el('div', 'vbtn', null, [
          this.btn('Berbohong dengan sengaja', () => done('lie')), this.btn('Ingatan yang keliru', () => done('mistaken'))]));
        const done = async c => {
          const ok = G.setVerdict(id, c); m.close();
          Audio.sfx(ok ? 'sfx_clue_found' : 'sfx_evidence_wrong');
          await this.narrate((ok ? 'Penilaian tepat. ' : 'Penilaian Anda ternyata meleset. ') + v.explain, { title: v.name }); res();
        };
      });
    });
  },

  // ---------- judul ----------
  title() {
    Audio.bgm('bgm_title'); G.started = false; Dialogue.active = false;
    const node = el('div', 'titlescr');
    node.append(spr('logo_eyes_of_room_113', 3, 'logo'), el('p', 'sub', { text: 'Misteri investigasi pixel-art · Ashwood Residence' }));
    const menu = el('div', 'tmenu');
    if (hasSave()) menu.append(this.btn('Lanjutkan', () => this.startGame(loadSave())));
    menu.append(this.btn('Game Baru', () => { if (hasSave() && !confirm('Mulai baru? Progres otomatis akan ditimpa.')) return; this.startGame(null); }));
    if ((META.maxCh || 0) > 0) menu.append(this.btn('Pilih Bab', () => this.chapterSelect()));
    menu.append(this.btn('Pengaturan', () => { this.settings(); }));
    node.append(menu, el('p', 'dim', { text: `Ending ditemukan: ${META.endings.length}/5` }));
    this.cover(node, 'title');
  },
  chapterSelect() {
    this.modal('chsel', 'Pilih Bab', body => {
      for (let n = 0; n <= (META.maxCh || 0); n++) {
        const ch = DATA.chapters[n]; if (!ch) continue;
        body.append(this.btn(`${n === 0 ? 'Prolog' : 'Bab ' + n} · ${ch.title}`, () => { const st = loadCheckpoint(n); if (st) { this.closeAll(); this.startGame(st); } }, 'wideb'));
      }
    });
  },
  async startGame(st) {
    Audio.unlock(); Audio.preload(['sfx_ui_click', 'sfx_clue_found', 'sfx_item_pickup', 'sfx_door_creak']);
    this.closeAll(); this.uncover();
    if (st) { G.continueGame(st); } else { G.newGame(); }
    Scene.hint = !!META.hints;
    G.enter(S.loc, { silent: true }); this.refreshHud();
    if (!st) {
      await this.chapterCard(0);
      for (const l of L.PROLOG) await this.narrate(l);
      if (!META.tutorial) { META.tutorial = true; saveMeta(); for (const t of L.TUTORIAL) await this.narrate(t, { title: 'Petunjuk' }); }
    }
    G.soon();
  },

  // ---------- ending ----------
  async ending(endId) {
    this.cardOpen = true; this.closeAll(); Audio.stopLoop('sfx_heartbeat_loop'); G.setBgm('bgm_ending');
    const e = DATA.endings.find(x => x.asset === endId) || {};
    const need = DATA.evidence.evidence.length;
    const stats = [`Bukti ${S.ev.length}/${need}`, `Kontradiksi ${S.co.solved.length}/${DATA.evidence.contradictions.length}`, `Tautan keliru ${S.stats.wrongLinks}`, `Level ${Math.floor(S.xp / 100) + 1}`, `Ending ${META.endings.length}/5`];
    const node = el('div', 'endscr', null, [
      el('img', '', { src: `assets/img/${endId}.png`, alt: e.title || endId }),
      el('p', 'epi', { text: e.epilogue || '' }),
      el('p', 'stats', { text: stats.join(' · ') }),
      el('div', 'tmenu', null, [
        this.btn('Coba kesimpulan lain', () => { const st = loadCheckpoint(8); this.uncover(); this.cardOpen = false; if (st) { this.startGame(st); } else this.title(); }),
        this.btn('Menu utama', () => { this.cardOpen = false; this.title(); })])
    ]);
    this.cover(node, 'ending');
  }
};
