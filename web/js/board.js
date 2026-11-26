// board.js — Detective Board: kartu bukti, tautan mendukung/bertentangan, deteksi kontradiksi
import { S, DATA, el, spr, SP, spriteURL } from './core.js';
import { Audio } from './audio.js';
import { G } from './game.js';
import { UI } from './ui.js';

const BW = 888, BH = 280, CW = 124, CH = 52;
const PEOPLE = ['arthur', 'victor', 'marcus', 'evelyn', 'daniel', 'elena'];
const NAMES = { arthur: 'Arthur', victor: 'Victor', marcus: 'Marcus', evelyn: 'Evelyn', daniel: 'Daniel', elena: 'Elena' };

export const Board = {
  open() {
    UI.modal('board', 'Papan Bukti (Detective Board)', (body, m) => {
      const st = { sel: null, mode: null };
      const bar = el('div', 'bd-bar'); const area = el('div', 'bd-area'); const tray = el('div', 'bd-tray');
      area.style.backgroundImage = `url(${spriteURL('board_tile')})`;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'bd-svg'); svg.setAttribute('viewBox', `0 0 ${BW} ${BH}`);
      const layer = el('div', 'bd-layer'); const mk = el('div', 'bd-markers');
      area.append(svg, layer, mk); body.append(bar, area, tray);
      const status = el('span', 'bd-status', { text: 'Ketuk kartu di bawah untuk memasangnya. Ketuk dua kartu lalu pilih jenis hubungan.' });

      const kind = id => id.startsWith('p_') ? 'person' : id.startsWith('item_') ? 'item' : 'ev';
      const label = id => kind(id) === 'person' ? NAMES[id.slice(2)] : kind(id) === 'item' ? G.itemInfo(id).name : G.evLabel(id);
      const center = id => { const p = S.board.pos[id]; const w = kind(id) === 'person' ? 80 : CW, h = kind(id) === 'person' ? 100 : CH; return { x: p.x + w / 2, y: p.y + h / 2 }; };
      const avail = () => [...PEOPLE.map(p => 'p_' + p), ...S.ev, ...S.items];

      const setSel = id => { st.sel = id; render(); };
      const render = () => {
        // bersihkan kartu yang tidak lagi valid
        S.board.placed = S.board.placed.filter(id => avail().includes(id));
        layer.innerHTML = ''; mk.innerHTML = ''; svg.innerHTML = ''; tray.innerHTML = '';
        // tautan
        S.links = S.links.filter(l => S.board.placed.includes(l.a) && S.board.placed.includes(l.b));
        S.links.forEach((l, i) => {
          const A = center(l.a), B = center(l.b);
          const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          ln.setAttribute('x1', A.x); ln.setAttribute('y1', A.y); ln.setAttribute('x2', B.x); ln.setAttribute('y2', B.y);
          ln.setAttribute('stroke', l.ok === false ? '#8a8a99' : l.rel === 'contra' ? '#d4464f' : '#5fb8b0'); ln.setAttribute('stroke-width', 4);
          if (l.ok === false || l.ok === null) ln.setAttribute('stroke-dasharray', '10 8');
          svg.append(ln);
          const icon = l.ok === false ? null : l.rel === 'contra' ? 'marker_contradiction' : 'marker_support';
          const mkb = el('button', 'bd-mk' + (l.ok === false ? ' bad' : ''), { style: `left:${(A.x + B.x) / 2 - 14}px;top:${(A.y + B.y) / 2 - 14}px`, title: 'Ketuk untuk melepas tautan', 'aria-label': 'Hapus tautan', onclick: () => { G.unlink(i); Audio.sfx('sfx_ui_click', .5); render(); } });
          if (icon) mkb.append(spr(icon, 2)); else mkb.textContent = '?';
          mk.append(mkb);
        });
        // kartu
        S.board.placed.forEach(id => {
          const p = S.board.pos[id]; const k = kind(id);
          const c = el('div', 'bd-card ' + k + (st.sel === id ? ' sel' : '') + (st.sel2 === id ? ' sel2' : ''), { style: `left:${p.x}px;top:${p.y}px` });
          if (k === 'person') c.append(spr('board_photo_' + id.slice(2), 2), el('span', '', { text: label(id) }));
          else { if (k === 'item') c.append(spr(G.itemIcon(id), 2)); c.append(el('span', '', { text: label(id) })); }
          c.append(spr(k === 'person' ? 'board_pin_cyan' : 'board_pin_red', 3, 'pin'));
          c.addEventListener('pointerdown', e => dragStart(e, id, c));
          layer.append(c);
        });
        // tray
        avail().filter(id => !S.board.placed.includes(id)).forEach(id => {
          const k = kind(id);
          tray.append(el('button', 'tray-card ' + k, { text: label(id), onclick: () => { Audio.sfx('sfx_board_pin', .8); S.board.pos[id] = { x: 40 + Math.random() * (BW - 240), y: 20 + Math.random() * (BH - 160) }; S.board.placed.push(id); st.sel = id; render(); } }));
        });
        if (!tray.children.length) tray.append(el('span', 'dim', { text: 'Semua kartu sudah dipasang.' }));
        updBar();
      };
      let drag = null;
      const dragStart = (e, id, node) => {
        e.preventDefault(); const r = layer.getBoundingClientRect(); const sc = r.width / BW;
        drag = { id, node, sx: e.clientX, sy: e.clientY, ox: S.board.pos[id].x, oy: S.board.pos[id].y, sc, moved: false };
        node.setPointerCapture(e.pointerId);
        node.onpointermove = ev => {
          const dx = (ev.clientX - drag.sx) / sc, dy = (ev.clientY - drag.sy) / sc;
          if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
          if (drag.moved) { const w = kind(id) === 'person' ? 80 : CW, h = kind(id) === 'person' ? 100 : CH; S.board.pos[id] = { x: Math.max(0, Math.min(BW - w, drag.ox + dx)), y: Math.max(0, Math.min(BH - h, drag.oy + dy)) }; node.style.left = S.board.pos[id].x + 'px'; node.style.top = S.board.pos[id].y + 'px'; }
        };
        node.onpointerup = () => { node.onpointermove = null; node.onpointerup = null; const d = drag; drag = null; if (d.moved) { render(); return; } tap(id); };
      };
      const tap = id => {
        Audio.sfx('sfx_ui_click', .5);
        if (st.mode && st.sel && st.sel !== id) { doLink(st.sel, id, st.mode); return; }
        st.sel = st.sel === id ? null : id; st.mode = null; render();
      };
      const doLink = async (a, b, rel) => {
        const r = G.link(a, b, rel); st.mode = null; st.sel = null;
        if (r.dup) { UI.toast('Kedua kartu sudah terhubung.', 'icon_nav_evidence_board'); render(); return; }
        Audio.sfx('sfx_board_pin');
        if (r.rec.co) { render(); await G.solveCo(r.rec.co); } else { render(); }
        if (r.msg) { UI.toast(r.msg, r.rec.ok === false ? 'icon_skill_deduction' : 'icon_nav_evidence_board', 4600); if (r.rec.ok === false) Audio.sfx('sfx_evidence_wrong', .6); }
      };
      const updBar = () => {
        bar.innerHTML = '';
        const b = (t, fn, cls = '', dis = false) => bar.append(el('button', 'btn ' + cls + (dis ? ' disabled' : ''), { text: t, onclick: () => { if (!dis) fn(); } }));
        const hasSel = !!st.sel;
        b('Mendukung ✓', () => { st.mode = 'support'; status.textContent = 'Pilih kartu kedua yang MENDUKUNG kartu terpilih.'; updBar(); }, st.mode === 'support' ? 'on' : '', !hasSel);
        b('Bertentangan ✗', () => { st.mode = 'contra'; status.textContent = 'Pilih kartu kedua yang BERTENTANGAN dengan kartu terpilih.'; updBar(); }, st.mode === 'contra' ? 'on' : '', !hasSel);
        b('Lepas kartu', () => { S.board.placed = S.board.placed.filter(x => x !== st.sel); S.links = S.links.filter(l => l.a !== st.sel && l.b !== st.sel); st.sel = null; st.mode = null; render(); }, '', !hasSel);
        if (S.skills.deduction >= 2) b('Petunjuk', () => { UI.toast(G.boardHint(), 'icon_skill_deduction', 7000); });
        bar.append(status);
      };
      m.refresh = render; render();
    }, { cls: 'wide board' });
  }
};
