// puzzles.js — mini-game: kunci angka, kombinasi mata, jam, audio, kronologi, roda gigi, tanda tersembunyi, slider, dokumen
import { S, DATA, IMG, el, spr, $, SP, has, shuffle, sleep, W, H } from './core.js';
import * as L from './logic.js';
import { Audio } from './audio.js';
import { G } from './game.js';
import { UI } from './ui.js';

const EYES = ['round', 'slit', 'cross', 'tri', 'blank'];

export const Puzzles = {
  run(def, key) {
    return new Promise(res => {
      let solved = false;
      Audio.bgm('bgm_puzzle');
      const m = UI.modal('puzzle', def.title || 'Puzzle', (body, m) => {
        const win = async (msg) => {
          if (solved) return; solved = true; Audio.sfx('sfx_lock_open');
          body.append(el('p', 'pz-ok', { text: msg || 'Berhasil!' }));
          await sleep(900); m.close();
        };
        const fn = Puzzles[def.type]; fn(body, def, win, m);
      }, { cls: 'pz', onClose: () => { G.setBgm(G.bgmFor(S.loc)); res(solved); } });
      return m;
    });
  },

  // ----- kunci angka -----
  numlock(body, d, win) {
    const val = Array(d.digits).fill(0); const msg = el('p', 'pz-msg', { text: 'Masukkan kode.' });
    const check = () => { if (val.join('') === d.code) win('Klik! Terbuka.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = 'Belum terbuka.'; } };
    if (d.style === 'wheel') {
      const row = el('div', 'wheels');
      val.forEach((_, i) => {
        const w = el('div', 'wheel'); const n = el('b', '', { text: '0' });
        const up = el('button', 'btn', { text: '▲', onclick: () => { val[i] = (val[i] + 1) % 10; n.textContent = val[i]; Audio.sfx('sfx_dial_tick', .6); } });
        const dn = el('button', 'btn', { text: '▼', onclick: () => { val[i] = (val[i] + 9) % 10; n.textContent = val[i]; Audio.sfx('sfx_dial_tick', .6); } });
        w.append(up, n, dn); row.append(w);
      });
      body.append(row, el('button', 'btn', { text: 'Coba buka', onclick: check }), msg);
    } else {
      let cur = ''; const disp = el('div', 'kdisp', { text: '—'.repeat(d.digits) });
      const pad = el('div', 'keypad');
      const upd = () => { disp.textContent = cur.padEnd(d.digits, '—'); };
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].forEach(k => pad.append(el('button', 'btn key', { text: String(k), onclick: () => {
        Audio.sfx('sfx_dial_tick', .6);
        if (k === 'C') cur = ''; else if (k === 'OK') { val.splice(0, val.length, ...cur.split('').map(Number)); if (cur === d.code) win('Klik! Terbuka.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = 'Kode salah.'; cur = ''; } }
        else if (cur.length < d.digits) cur += k; upd();
      } })));
      body.append(disp, pad, msg);
    }
  },

  // ----- empat simbol mata -----
  eyecombo(body, d, win) {
    const order = ['round', 'cross', 'slit', 'tri']; const cur = [4, 4, 4, 4]; const msg = el('p', 'pz-msg', { text: 'Putar tiap simbol sampai urutan fase pada berkas rekam medis terpenuhi.' });
    const row = el('div', 'eyes');
    const slots = cur.map((_, i) => { const b = el('button', 'eye', { onclick: () => { cur[i] = (cur[i] + 1) % 5; draw(); Audio.sfx('sfx_gear_turn', .5); } }); row.append(b); return b; });
    const draw = () => slots.forEach((b, i) => { b.innerHTML = ''; b.append(spr('puzzle_eye_' + EYES[cur[i]], 5)); });
    draw();
    const go = el('button', 'btn', { text: 'Kunci urutan', onclick: () => {
      const good = cur.filter((c, i) => EYES[c] === order[i]).length;
      if (good === 4) win('Keempat simbol terkunci.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = `${good} simbol di posisi yang tepat. Periksa urutan fase di rekam medis.`; }
    } });
    body.append(row, go, msg);
  },

  // ----- jam -----
  clock(body, d, win) {
    let h = 12, mi = 0; const face = el('div', 'clock'); face.append(spr('puzzle_clock_face', 4));
    const hh = spr('puzzle_clock_hand_hour', 4, 'hand'), mm = spr('puzzle_clock_hand_minute', 4, 'hand'); face.append(hh, mm);
    const digi = el('div', 'digi'); const msg = el('p', 'pz-msg', { text: 'Setel waktu pada jam kecil di balik lemari.' });
    const upd = () => { hh.style.transform = `translate(-50%,-100%) rotate(${(h % 12) * 30 + mi * .5}deg)`; mm.style.transform = `translate(-50%,-100%) rotate(${mi * 6}deg)`; digi.textContent = `${String(h).padStart(2, '0')}.${String(mi).padStart(2, '0')}`; };
    const b = (t, fn) => el('button', 'btn', { text: t, onclick: () => { fn(); Audio.sfx('sfx_clock_tick', .6); upd(); } });
    const ctr = el('div', 'clk-ctrl', null, [b('Jam −', () => h = h === 1 ? 24 : h - 1), b('Jam +', () => h = h % 24 + 1), b('Menit −1', () => mi = (mi + 59) % 60), b('Menit +1', () => mi = (mi + 1) % 60), b('Menit +5', () => mi = (mi + 5) % 60)]);
    const go = el('button', 'btn', { text: 'Setel', onclick: () => { if (h % 12 === d.h % 12 && mi === d.m) win('Klik. Mekanisme bergeser.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = 'Jam bergetar tetapi tidak mengunci. Waktunya belum tepat.'; } } });
    h = 12; mi = 0; upd(); body.append(face, digi, ctr, go, msg);
  },

  // ----- audio / rekaman -----
  audio(body, d, win) {
    const frame = el('div', 'aframe'); const wave = el('div', 'wave');
    for (let i = 0; i < 3; i++) wave.append(spr('ui_waveform_segment_' + i, 9));
    const head = el('i', 'phead'); wave.append(head);
    const msg = el('p', 'pz-msg', { text: 'Putar rekaman. Saat terdengar bagian yang berbeda (gelombang berubah bentuk), tekan "Tandai".' });
    let pos = 0, playing = false, t = null;
    const upd = () => { head.style.left = pos + '%'; };
    const play = el('button', 'btn', { text: '▶ Putar', onclick: () => {
      if (playing) { playing = false; clearInterval(t); play.textContent = '▶ Putar'; return; }
      playing = true; play.textContent = '❚❚ Jeda'; Audio.sfx('sfx_tape_play', .8);
      t = setInterval(() => { pos = Math.min(100, pos + 0.7); upd(); if (pos >= 100) { playing = false; clearInterval(t); play.textContent = '▶ Ulang'; pos = 0; } }, 50);
    } });
    const rew = el('button', 'btn', { text: '⏮', onclick: () => { pos = 0; upd(); } });
    const scrub = el('input', '', { type: 'range', min: 0, max: 100, value: 0, oninput: e => { pos = +e.target.value; upd(); } });
    setInterval(() => { if (!document.body.contains(scrub)) return; if (playing) scrub.value = pos; }, 80);
    const mark = el('button', 'btn', { text: 'Tandai suara ini', onclick: () => { if (pos >= 34 && pos <= 67) win('Suara itu... memanggil nama Anda.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = 'Hanya suara statis dan napas. Bukan bagian itu.'; } } });
    frame.append(wave); body.append(frame, scrub, el('div', 'aaction', null, [rew, play, mark]), msg);
    d.onStop = () => clearInterval(t);
  },

  // ----- kronologi -----
  timeline(body, d, win) {
    const slots = Array(5).fill(null); let sel = null; const msg = el('p', 'pz-msg', { text: 'Urutkan peristiwa malam itu: ketuk kartu, lalu ketuk slot waktu.' });
    const track = el('div', 'tltrack'); const tray = el('div', 'tltray');
    const render = () => {
      track.innerHTML = ''; tray.innerHTML = '';
      slots.forEach((c, i) => { const s = el('button', 'tlslot' + (c ? ' fill' : ''), { text: c ? c.text : (i + 1) + '', onclick: () => { if (c) { slots[i] = null; render(); } else if (sel) { slots[i] = sel; sel = null; Audio.sfx('sfx_board_pin', .6); render(); } } }); if (c) s.prepend(el('b', '', { text: c.time })); track.append(s); });
      shuffle(L.TIMELINE.filter(c => !slots.includes(c)), 7).forEach(c => tray.append(el('button', 'tlcard' + (sel === c ? ' sel' : ''), { text: c.text, onclick: () => { sel = sel === c ? null : c; render(); } })));
    };
    const go = el('button', 'btn', { text: 'Periksa kronologi', onclick: () => {
      if (slots.some(x => !x)) { msg.textContent = 'Isi semua slot dahulu.'; return; }
      const good = slots.filter((c, i) => c === L.TIMELINE[i]).length;
      if (good === 5) win('Kronologi malam itu terungkap.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = `${good}/5 berada di urutan yang benar. Perhatikan jam pada setiap bukti.`; }
    } });
    render(); body.append(track, tray, go, msg);
  },

  // ----- roda gigi -----
  gears(body, d, win) {
    const need = ['small', 'medium', 'large']; const slots = [null, null, null]; let sel = null; const msg = el('p', 'pz-msg', { text: 'Pasang roda gigi dari yang terkecil ke terbesar searah aliran uap (kiri → kanan).' });
    const row = el('div', 'gslots'); const tray = el('div', 'gtray');
    const render = () => {
      row.innerHTML = ''; tray.innerHTML = '';
      slots.forEach((g, i) => row.append(el('button', 'gslot', { onclick: () => { if (g) { slots[i] = null; render(); } else if (sel) { slots[i] = sel; sel = null; Audio.sfx('sfx_gear_turn', .7); render(); if (slots.every(Boolean)) verify(); } } }, [g ? spr('puzzle_gear_' + g, 4) : spr('puzzle_gear_slot', 5)])));
      need.filter(g => !slots.includes(g)).forEach(g => tray.append(el('button', 'gbtn' + (sel === g ? ' sel' : ''), { onclick: () => { sel = sel === g ? null : g; render(); } }, [spr('puzzle_gear_' + g, 3)])));
    };
    const verify = () => { if (slots.every((g, i) => g === need[i])) win('Roda gigi berputar serempak.'); else { Audio.sfx('sfx_evidence_wrong', .6); msg.textContent = 'Roda gigi tersangkut. Urutannya keliru.'; setTimeout(() => { slots.fill(null); render(); }, 700); } };
    render(); body.append(row, tray, msg);
  },

  // ----- tanda tersembunyi di dinding -----
  hiddenmarks(body, d, win) {
    const R = [128, 62, 44, 28]; const marks = [[9, 7], [24, 15], [36, 6]]; const found = [];
    const cv = el('canvas', 'zoomcv', { width: R[2], height: R[3] }); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    const bg = IMG.bg_basement; if (bg) c.drawImage(bg, R[0], R[1], R[2], R[3], 0, 0, R[2], R[3]);
    const wrap = el('div', 'zoomwrap'); const lens = spr('ui_magnifier_lens', 4, 'lens');
    wrap.append(cv, lens); const msg = el('p', 'pz-msg', { text: 'Gerakkan kaca pembesar dan ketuk goresan samar pada bata (0/3).' });
    const draw = () => { c.clearRect(0, 0, R[2], R[3]); if (bg) c.drawImage(bg, R[0], R[1], R[2], R[3], 0, 0, R[2], R[3]); found.forEach(i => { c.fillStyle = '#5fb8b0'; c.fillRect(marks[i][0] - 2, marks[i][1] - 1, 5, 2); c.fillRect(marks[i][0], marks[i][1] - 3, 1, 6); }); };
    wrap.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); lens.style.left = (e.clientX - r.left) + 'px'; lens.style.top = (e.clientY - r.top) + 'px'; });
    wrap.addEventListener('click', e => {
      const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * R[2], y = (e.clientY - r.top) / r.height * R[3];
      marks.forEach((m, i) => { if (!found.includes(i) && Math.hypot(m[0] - x, m[1] - y) < 4) { found.push(i); Audio.sfx('sfx_clue_found', .6); draw(); msg.textContent = `Gambar goresan ditemukan (${found.length}/3).`; if (found.length === 3) win('Goresan membentuk pupil celah vertikal.'); } });
    });
    draw(); body.append(wrap, msg);
  },

  // ----- lukisan miring -----
  slider(body, d, win) {
    const paint = el('div', 'paint', null, [el('i')]); const msg = el('p', 'pz-msg', { text: 'Putar lukisan sampai lurus.' });
    let ang = 17; const set = v => { ang = v; paint.style.transform = `rotate(${ang}deg)`; };
    const rng = el('input', '', { type: 'range', min: -30, max: 30, value: 17, step: 1, oninput: e => { set(+e.target.value); Audio.sfx('sfx_dial_tick', .3); } });
    rng.addEventListener('change', () => { if (Math.abs(ang) <= 1) win('Lukisan lurus. Ada sesuatu tergores di dinding.'); });
    set(17); body.append(paint, rng, msg);
  },

  // ----- log terhapus -----
  redactdoc(body, d, win) {
    const lines = [['21:41 login: daniel@ashwood-pc', null], ['21:43 CCTV_BACK_DOOR_2143.avi — ', 'DIHAPUS manual'], ['21:44 CCTV_BACK_DOOR_2144.avi — ', 'DIHAPUS manual'], ['21:46 CCTV_BACK_DOOR_2146.avi — ', 'DIHAPUS manual'], ['21:47 logout', null]];
    let n = 0; const msg = el('p', 'pz-msg', { text: 'Ketuk tiga entri yang tertutup bar hitam untuk memulihkannya (0/3).' }); const pg = el('div', 'logdoc');
    lines.forEach(([t, r]) => {
      const p = el('p', '', { text: t });
      if (r) { const b = el('button', 'redact bar', { text: '██████████', onclick: () => { if (b.dataset.on) return; b.dataset.on = 1; b.textContent = r; b.classList.add('on'); Audio.sfx('sfx_clue_found', .5); n++; msg.textContent = `Entri dipulihkan (${n}/3).`; if (n === 3) win('Penghapusan dilakukan dari akun Daniel.'); } }); p.append(b); }
      pg.append(p);
    });
    body.append(pg, msg);
  }
};
