// game.js — controller: navigasi, interaksi hotspot, bukti, bab, kontradiksi, kombinasi, kejadian horor
import { S, setState, DATA, has, bus, autosave, saveNow, saveCheckpoint, META, saveMeta, newState, rnd, pick } from './core.js';
import * as L from './logic.js';
import { Audio } from './audio.js';
import { Scene } from './scene.js';
import { UI } from './ui.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export const G = {
  held: null, started: false, timers: [],

  // ---------- data helper ----------
  itemInfo(id) { return L.EXTRA_ITEMS[id] || DATA.itemMap[id] || { id, name: id, description: '' }; },
  itemIcon(id) { const i = L.EXTRA_ITEMS[id]; return i ? i.icon : id; },
  evLabel(id) { return (DATA.evMap[id] || {}).label || id; },
  locName(id) { return (L.LOCS[id] || {}).name || id; },
  text(key) { return Object.assign({}, DATA.htText[key] || {}, L.EXTRA_TEXT[key] || {}); },
  unlocked(loc) { const d = L.LOCS[loc]; return !!d && L.check(d.cond); },

  // ---------- perolehan ----------
  addXp(n, why) {
    if (!n) return;
    const before = Math.floor(S.xp / 100) + 1; S.xp += n;
    const after = Math.floor(S.xp / 100) + 1;
    bus.emit('xp', n, why);
    for (let lv = before + 1; lv <= after; lv++) {
      const sk = L.SKILL_ORDER[(lv - 2) % 4]; S.skills[sk]++;
      Audio.sfx('sfx_xp_up');
      UI.toast(`Level ${lv} — ${L.LEVELS[Math.min(lv - 1, L.LEVELS.length - 1)]}! ${L.SKILL_NAMES[sk]} naik ke Lv.${S.skills[sk]}`, 'icon_skill_' + sk, 4200);
    }
    autosave(); this.refreshHotspots();
  },
  gainEv(id, silent) {
    if (!id || has.ev(id)) return false;
    S.ev.push(id); this.addXp(L.XP.clue, 'bukti');
    if (!silent) { Audio.sfx('sfx_clue_found'); UI.toast('Bukti baru: ' + this.evLabel(id), 'icon_nav_notebook'); }
    UI.badge('notebook'); bus.emit('evidence', id); this.soon();
    return true;
  },
  gainItem(id, silent) {
    if (!id || has.item(id) || S.flags['got:' + id]) return false;
    S.flags['got:' + id] = true; S.items.push(id); this.addXp(L.XP.item, 'item');
    if (!silent) { Audio.sfx('sfx_item_pickup'); UI.toast('Item: ' + this.itemInfo(id).name, this.itemIcon(id)); }
    UI.badge('inventory'); bus.emit('item', id); if (L.ITEM_EV[id]) this.gainEv(L.ITEM_EV[id], silent); this.soon();
    return true;
  },
  removeItem(id) { S.items = S.items.filter(x => x !== id); if (this.held === id) this.setHeld(null); },
  addNote(id, title, text) { if (S.notes.some(n => n.id === id)) return; S.notes.push({ id, title, text }); UI.badge('notebook'); autosave(); },
  setFlag(f, v = true) { S.flags[f] = v; autosave(); this.soon(); },
  addTrust(c, n) {
    if (!n) return; const old = S.trust[c] || 0; S.trust[c] = Math.max(-2, Math.min(6, old + n));
    if (c === 'marcus' && S.trust.marcus >= 2 && !S.flags.marcus_open) { S.flags.marcus_open = true; UI.toast('Marcus membuka pintu 104.', 'icon_nav_character_files', 3600); Audio.sfx('sfx_lock_open'); }
    autosave(); this.soon();
  },
  setHeld(id) { this.held = id; UI.refreshBottom(); },

  // ---------- bab ----------
  soon() { clearTimeout(this._gt); this._gt = setTimeout(() => this.checkGoal(), 500); },
  goalProgress() {
    const g = L.GOALS[S.ch]; if (!g) return 1;
    const parts = g.all || []; if (!parts.length) return 0;
    const done = parts.filter(p => L.check(p)).length; return done / parts.length;
  },
  checkGoal() {
    if (!this.started || S.ch >= 8) return;
    if (UI.busy()) { clearTimeout(this._gt); this._gt = setTimeout(() => this.checkGoal(), 700); return; }
    const g = L.GOALS[S.ch];
    if (g && L.check(g)) { this.advance(); return; }
    // bgm tahap 2
    const chain = L.BGM_CHAIN[S.ch] || []; if (chain.length > 1 && this.goalProgress() >= 0.5) this.setBgm(chain[1]);
  },
  async advance() {
    if (this._adv) return; this._adv = true;
    S.ch++; this.addXp(L.XP.chapter, 'bab');
    saveCheckpoint(S.ch); saveNow();
    await UI.chapterCard(S.ch);
    this._adv = false;
    this.enter(S.loc, { silent: true });
    const news = Object.entries(L.LOCS).filter(([, d]) => d.cond && d.cond.ch === S.ch && !(d.cond.flag)).map(([, d]) => d.name);
    if (news.length) UI.toast('Area baru: ' + news.join(', '), 'icon_nav_explore', 4800);
    bus.emit('chapter', S.ch);
  },
  bgmFor(loc) {
    const chain = L.BGM_CHAIN[S.ch] || ['bgm_explore'];
    if (['room_113', 'hidden_space'].includes(loc)) return S.ch >= 7 ? 'bgm_horror' : 'bgm_secret';
    if (loc === 'basement' || (S.ch >= 4 && ['arthur_quarters', 'storage_room'].includes(loc))) return 'bgm_secret';
    if (S.ch >= 3 && loc === 'corridor_2f') return 'bgm_horror';
    const stage2 = chain.length > 1 && this.goalProgress() >= 0.5;
    return stage2 ? chain[1] : chain[0];
  },
  setBgm(n) { Audio.bgm(n); },

  // ---------- navigasi ----------
  tension() {
    let t = S.ch >= 3 ? 0.1 : 0; const d = { room_113: .35, hidden_space: .4, basement: .3, corridor_2f: .25, vacant_rooms_2f: .2, room_105: .2 }[S.loc] || 0;
    t += d * (S.ch >= 5 ? 1.3 : 1); if (S.ch >= 7) t += .15; return Math.min(1, t);
  },
  hotspotsFor(loc) {
    const d = L.LOCS[loc]; if (!d) return [];
    const list = (DATA.hotspots[d.bg] || []).map(h => ({ ...h }));
    (L.EXTRA_HOTSPOTS[loc] || []).forEach(h => list.push({ ...h }));
    return list.map(h => {
      const key = d.bg.replace(/^bg_/, '') + '.' + h.id;
      const r = L.RULES[key] || {};
      const done = !!S.hs[key] && (!(r.puzzle || r.needs || r.open || r.second) || !!S.flags['open:' + key]) && (!r.second || !!S.flags.old_photo);
      let ping = false;
      const o = S.skills.observation;
      if (!done && h.type !== 'move') {
        if (['clue', 'item'].includes(h.type) && o >= 2) ping = true;
        if (['lock', 'puzzle', 'audio'].includes(h.type) && o >= 3) ping = true;
        if (h.type === 'inspect' && o >= 4) ping = !S.hs[key];
      }
      return { ...h, key, done, ping };
    });
  },
  refreshHotspots() { Scene.setHotspots(this.hotspotsFor(S.loc)); },
  enter(loc, opt = {}) {
    S.loc = loc; const d = L.LOCS[loc];
    Scene.setBg(d.bg); this.refreshHotspots();
    Scene.tension = this.tension();
    this.setBgm(this.bgmFor(loc));
    this.syncLoops();
    if (loc === 'corridor_1f') S.flags.visit_corridor_1f = true;
    UI.refreshHud(); UI.refreshBottom();
    clearTimeout(this._peep);
    if (S.ch >= 3 && ['corridor_1f', 'room_101'].includes(loc)) this.schedulePeep();
    if (!opt.silent) this.arrivalEvents(loc);
    this.soon(); autosave();
  },
  syncLoops() {
    if (Scene.tension >= 0.55 && !UI.busy()) Audio.loop('sfx_heartbeat_loop', Math.min(.55, Scene.tension * .6)); else Audio.stopLoop('sfx_heartbeat_loop');
  },
  schedulePeep() {
    clearTimeout(this._peep);
    this._peep = setTimeout(() => {
      if (!['corridor_1f', 'room_101'].includes(S.loc)) return;
      const at = S.loc === 'corridor_1f' ? [14, 56] : [258, 56];
      Scene.playAnim('anim_peephole', at[0], at[1], 3, 4, false);
      this.schedulePeep();
    }, rnd(9000, 15000));
  },
  arrivalEvents(loc) {
    if (loc === 'corridor_2f' && S.ch >= 3) {
      S.flags.ch3_flicker_seen = true;
      Audio.sfx('sfx_lamp_flicker');
      if (S.ch >= 5 && !S.flags.scare_done) {
        S.flags.scare_done = true;
        Scene.playFlicker(() => {
          if (!META.noScare) { Scene.playFigure(900); Audio.sfx('sfx_jumpscare'); UI.shake(); }
          Audio.loop('sfx_heartbeat_loop', .5); setTimeout(() => this.syncLoops(), 5000);
        });
      } else Scene.playFlicker();
    }
    if (S.ch >= 3 && ['lobby', 'corridor_1f'].includes(loc) && !S.flags['steps_' + S.ch]) {
      S.flags['steps_' + S.ch] = true; setTimeout(() => { Audio.sfx('sfx_footsteps_above', .8); UI.toast('Langkah kaki dari lantai atas — padahal lantai dua kosong.', 'icon_skill_observation', 4200); }, 1200);
    }
    if (loc === 'lobby' && S.ch === 3 && !S.flags.moved_register) {
      S.flags.moved_register = true;
      setTimeout(() => UI.narrate('Buku daftar penghuni yang tadi Anda letakkan... ada di sisi meja yang lain. Seseorang memindahkannya. Seseorang tahu setiap langkah Anda.', { title: 'Seseorang mengawasi' }), 900);
    }
    if (loc === 'hidden_space' && !S.seen.cg_walls) { S.seen.cg_walls = true; setTimeout(() => UI.cg('cg_behind_the_walls', 'Di balik dinding apartemen ada ruang yang tidak ada di denah mana pun. Selama bertahun-tahun, seseorang melihat semuanya dari sini.', 'bgm_reveal'), 700); }
    if (loc === 'corridor_2f' && !S.seen.hear113 && S.ch === 1) { S.seen.hear113 = true; setTimeout(() => { Audio.sfx('sfx_footsteps_above', .8); UI.toast('Dari lantai dua terdengar sesuatu bergeser.', 'icon_skill_observation', 3800); }, 900); }
    // acak: kejadian anomali
    clearTimeout(this._anom);
    if (S.ch >= 3) this._anom = setTimeout(function again() { if (!UI.busy()) { Scene.anomaly(); Audio.sfx('sfx_lamp_flicker', .5); } G._anom = setTimeout(again, rnd(28000, 50000)); }, rnd(14000, 28000));
  },
  async tryTravel(loc, opts = {}) {
    const d = L.LOCS[loc]; if (!d) return false;
    if (!this.unlocked(loc)) { Audio.sfx('sfx_door_locked'); UI.toast(d.reason || 'Terkunci.', 'icon_nav_explore', 4600); return false; }
    if (loc === S.loc) return true;
    if (!opts.quiet && !['lobby', 'exterior'].includes(loc)) Audio.sfx('sfx_door_creak', .6);
    await UI.fade(true);
    this.enter(loc);
    await UI.fade(false);
    return true;
  },
  back() { const b = (L.LOCS[S.loc] || {}).back; if (b) this.tryTravel(b, { quiet: true }); },

  // ---------- interaksi hotspot ----------
  async interact(h) {
    if (UI.busy()) return;
    const key = h.key || (S.loc + '.' + h.id); const rule = L.RULES[key] || {}; const tx = this.text(key);
    const firstTime = !S.hs[key]; S.hs[key] = true;
    Audio.sfx('sfx_ui_click', .6);
    const label = h.label;

    if (h.type === 'move') {
      const to = L.MOVES[key];
      if (to) {
        if (this.unlocked(to)) { await this.tryTravel(to); return; }
        await UI.narrate(tx.text || label, { title: label });
        await this.tryTravel(to); return;
      }
      Audio.sfx('sfx_door_locked'); await UI.narrate(tx.text || label, { title: label }); return;
    }

    // mekanisme item yang sedang dipegang
    if (this.held) {
      const need = rule.needs || (rule.door && rule.door.cond && rule.door.cond.item);
      if (need && need !== this.held) { Audio.sfx('sfx_evidence_wrong'); UI.toast('Benda itu tidak cocok di sini.', this.itemIcon(this.held)); return; }
      if (!need) { Audio.sfx('sfx_evidence_wrong'); UI.toast('Tidak ada gunanya memakai itu di sini.', this.itemIcon(this.held)); return; }
      this.setHeld(null);
    }

    if (rule.gate && !L.check(rule.gate)) { await UI.narrate(rule.gateText || tx.text, { title: label }); return; }

    if (rule.audio) { await this.audioSpot(rule.audio, key, tx, label); return; }

    const hasLock = !!(rule.needs || rule.puzzle || (rule.open && !rule.second && !rule.door));
    const opened = !!S.flags['open:' + key];

    // pintu
    if (rule.door) {
      const d = rule.door;
      if (tx.gives_evidence) this.gainEv(tx.gives_evidence);
      if (S.flags[d.flag]) { await this.tryTravel(d.to); return; }
      if (L.check(d.cond)) {
        S.flags[d.flag] = true; Audio.sfx('sfx_lock_open'); this.addXp(10);
        await UI.narrate(d.open, { title: label }); await this.tryTravel(d.to); return;
      }
      const chOk = d.cond.ch == null || S.ch >= d.cond.ch;
      Audio.sfx('sfx_door_locked');
      await UI.narrate(tx.text && firstTime ? tx.text + '\n\n' + (chOk ? d.locked2 : d.locked) : (chOk ? d.locked2 : d.locked), { title: label });
      return;
    }

    // hotspot tanpa kunci
    if (!hasLock) {
      let gained = false;
      if (tx.gives_item && this.gainItem(tx.gives_item)) gained = true;
      if (tx.gives_evidence && this.gainEv(tx.gives_evidence)) gained = true;
      if (firstTime && !gained && (h.type === 'inspect')) this.addXp(1);
      await UI.narrate(tx.text || label, { title: label });
      if (rule.second && L.check(rule.second.cond) && !S.flags[rule.second.flag]) {
        S.flags[rule.second.flag] = true; this.gainEv(rule.second.evidence); this.addXp(15);
        await UI.narrate(rule.second.text, { title: label });
      }
      if (rule.open && !opened && !hasLock) { /* tidak dipakai */ }
      if (tx.gives_item === 'item_tape_recorder') this.tapeHint();
      return;
    }

    // hotspot terkunci / puzzle
    if (opened) { await UI.narrate(rule.after || tx.text || label, { title: label }); return; }
    // kunci berbasis item
    if (rule.needs) {
      if (has.item(rule.needs)) { await UI.narrate(tx.text, { title: label }); await this.applyOpen(key, rule, tx, label); return; }
      await UI.narrate((tx.text || '') + (rule.hint ? '\n\n' + rule.hint : ''), { title: label }); return;
    }
    if (rule.puzzle) {
      if (rule.puzzleGate && !L.check(rule.puzzleGate)) { await UI.narrate(rule.puzzleGateText || tx.text, { title: label }); return; }
      if (firstTime && tx.text) await UI.narrate(tx.text, { title: label });
      const ok = await UI.puzzle(rule.puzzle, key);
      if (ok) { this.addXp(L.XP.puzzle, 'puzzle'); await this.applyOpen(key, rule, tx, label); }
      return;
    }
    // gate + open otomatis (laci Daniel, peti Marcus, katup boiler ditangani puzzle)
    if (rule.open) {
      if (tx.text) await UI.narrate(tx.text, { title: label });
      await this.applyOpen(key, rule, tx, label);
    }
  },
  async applyOpen(key, rule, tx, label) {
    const o = rule.open; if (!o) return;
    S.flags['open:' + key] = true; Audio.sfx('sfx_lock_open');
    if (o.flag) S.flags[o.flag] = true;
    (o.items || []).forEach(i => this.gainItem(i));
    (o.ev || []).forEach(e => this.gainEv(e));
    if (tx.gives_item) this.gainItem(tx.gives_item);
    if (tx.gives_evidence) this.gainEv(tx.gives_evidence);
    this.addXp(o.xp || 0);
    this.refreshHotspots(); autosave();
    await UI.narrate(o.text, { title: label });
    if (o.travel) await this.tryTravel(o.travel);
    this.soon();
  },
  async audioSpot(kind, key, tx, label) {
    S.hs[key] = true;
    if (kind === 'radio') {
      Audio.loop('sfx_radio_static_loop', .5);
      await UI.narrate(tx.text, { title: label });
      if (tx.gives_evidence) this.gainEv(tx.gives_evidence);
      Audio.stopLoop('sfx_radio_static_loop', .8);
    } else {
      if (tx.gives_item) this.gainItem(tx.gives_item);
      await UI.narrate(tx.text, { title: label }); this.tapeHint();
    }
    this.refreshHotspots();
  },
  tapeHint() {
    if (has.item('item_tape_recorder') && has.item('item_cassette_tape') && !has.ev('ev_recording_113')) UI.toast('Gabungkan kaset dan tape recorder di Inventory.', 'item_cassette_tape', 4600);
  },

  // ---------- kombinasi ----------
  async combine(a, b) {
    const combo = DATA.items.combinations.find(c => c.inputs.includes(a) && c.inputs.includes(b) && a !== b);
    if (!combo) { Audio.sfx('sfx_evidence_wrong'); UI.toast('Kedua benda itu tidak bisa digabungkan.', 'icon_nav_inventory'); return false; }
    Audio.sfx(combo.sfx || 'sfx_combine_item');
    const r = combo.result;
    if (r === 'item_photo_complete') {
      this.removeItem(a); this.removeItem(b); this.gainItem(r); this.addXp(10);
      UI.refreshInventory && UI.refreshInventory();
      await UI.narrate('Dua sobekan itu menyatu: Arthur muda berdiri bersama seorang perempuan. Wajahnya terlalu mirip seseorang yang Anda cari. Foto ini bisa dipasang di Detective Board.', { title: 'Foto Lengkap' });
    } else if (r === 'ev_recording_113') {
      if (has.ev(r)) { UI.toast('Rekaman itu sudah Anda dengar.', 'item_cassette_tape'); return true; }
      UI.closeAll();
      await UI.puzzle({ type: 'audio', title: 'Rekaman Kaset — Putar dan Cari Suaranya' }, 'recording');
      this.gainEv(r); this.addXp(15);
      await UI.cg('cg_the_recording', 'Di ujung rekaman, ada suara yang memanggil nama Anda — padahal saat rekaman ini dibuat, tak seorang pun di Ashwood tahu siapa Anda.', 'bgm_horror');
    } else if (r === 'puzzle_combo_cabinet_code') {
      if (S.flags.cabinet_code_known) { UI.toast('Anda sudah tahu kodenya: 4 · 1 · 7.', 'item_code_paper'); return true; }
      S.flags.cabinet_code_known = true; this.addXp(10);
      this.addNote('note_cabinet', 'Kode Lemari Arsip', 'Kertas kode: 4 · ? · 7. Catatan Arthur: kolom tengah = "nomor satu". Kombinasi: 4 · 1 · 7.');
      UI.closeAll();
      await UI.narrate('Kertas kode: 4 · ? · 7. Buku Arthur: "Penghuni yang paling kuingat selalu yang bernomor satu" — kolom tengahnya 1. Kombinasi lemari arsip: 4 · 1 · 7.', { title: 'Kode terungkap' });
    }
    autosave(); this.soon(); return true;
  },

  // ---------- kontradiksi ----------
  foundCo(id) {
    if (S.co.found.includes(id) || S.co.solved.includes(id)) return false;
    S.co.found.push(id); Audio.sfx('sfx_contradiction'); this.addXp(5);
    UI.toast('Kontradiksi ditemukan! Hubungkan buktinya di Papan Bukti.', 'icon_nav_evidence_board', 4600);
    UI.badge('board'); UI.badge('notebook'); autosave(); return true;
  },
  async solveCo(id) {
    if (S.co.solved.includes(id)) return false;
    if (!S.co.found.includes(id)) S.co.found.push(id);
    S.co.solved.push(id); this.addXp(L.XP.solve, 'kontradiksi');
    Audio.sfx('sfx_contradiction'); autosave();
    const co = DATA.coMap[id];
    UI.toast('Kontradiksi terpecahkan: ' + co.resolution_hint, 'icon_skill_deduction', 6000);
    const v = L.VERDICTS[id];
    if (v) { await sleep(900); await UI.verdict(id); }
    this.soon(); return true;
  },
  setVerdict(id, choice) {
    const v = L.VERDICTS[id]; S.verdict[id] = choice;
    S.flags['verdict_' + v.who] = true;
    const ok = choice === v.correct;
    if (ok) { this.addXp(L.XP.verdict); this.addTrust(v.who, 1); } else { this.addTrust(v.who, -2); S.stats.wrongEv++; }
    autosave(); this.soon(); return ok;
  },
  linkable(id) { return id in DATA.evMap; },
  link(a, b, rel) { // rel: 'support' | 'contra'
    const key = [a, b].sort().join('|');
    if (S.links.some(l => [l.a, l.b].sort().join('|') === key)) return { dup: true };
    const rec = { a, b, rel, ok: null };
    const ea = this.linkable(a), eb = this.linkable(b);
    let msg = 'Catatan hipotesis tersimpan.';
    if (ea && eb) {
      const co = DATA.evidence.contradictions.find(c => c.evidence.includes(a) && c.evidence.includes(b));
      const sup = L.SUPPORTS.find(s => (s.a === a && s.b === b) || (s.a === b && s.b === a));
      if (co && rel === 'contra') { rec.ok = true; rec.co = co.id; msg = null; }
      else if (sup && rel === 'support') {
        rec.ok = true; rec.sup = true; msg = 'Saling menguatkan: ' + sup.why;
        const sk = [sup.a, sup.b].join('|'); if (!S.supp.includes(sk)) { S.supp.push(sk); this.addXp(L.XP.support); }
      } else {
        rec.ok = false; S.stats.wrongLinks++;
        if (co && rel === 'support') msg = 'Pernyataan dan bukti ini justru saling bertentangan.';
        else if (sup && rel === 'contra') msg = 'Bukti-bukti ini justru saling menguatkan.';
        else msg = 'Hubungan ini belum tampak kuat. Pasang tautan hanya bila ada dasarnya.';
      }
    }
    S.links.push(rec); autosave();
    return { rec, msg };
  },
  unlink(i) { S.links.splice(i, 1); autosave(); },
  boardHint() {
    if (S.skills.deduction < 2) return null;
    const c = DATA.evidence.contradictions.find(c => !S.co.solved.includes(c.id) && c.evidence.filter(e => has.ev(e)).length >= 2);
    S.stats.hints++;
    if (!c) return 'Belum ada pasangan bukti yang menonjol. Kumpulkan lebih banyak bukti.';
    return `Petunjuk: bandingkan "${this.evLabel(c.evidence[0])}" dengan "${this.evLabel(c.evidence[1])}". ${c.resolution_hint}`;
  },

  // ---------- mulai/akhiri ----------
  newGame() {
    setState(newState()); S.t0 = Date.now(); this.held = null; this.started = true;
    saveCheckpoint(0);
  },
  continueGame(st) { setState(st); this.held = null; this.started = true; },
  async finish(endId, q1, q2) {
    S.flags.concluded = true; S.flags.ending = endId;
    if (!META.endings.includes(endId)) { META.endings.push(endId); saveMeta(); }
    saveNow(); this.started = true;
    await UI.ending(endId);
  }
};
