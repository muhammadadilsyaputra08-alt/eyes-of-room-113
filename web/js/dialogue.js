// dialogue.js — interogasi (topik → pendekatan → bukti), konfrontasi final, kesimpulan
import { S, DATA, el, $, spr, SP, has, META, sleep } from './core.js';
import * as L from './logic.js';
import { Audio } from './audio.js';
import { G } from './game.js';
import { UI } from './ui.js';

const portraitName = (char, expr) => {
  const n = `portrait_${char}_${expr || 'neutral'}`; return SP.frames[n] ? n : `portrait_${char}_neutral`;
};

export const Dialogue = {
  active: false, root: null, char: null,

  open(char) {
    const d = DATA['dlg_' + char]; if (!d) return;
    this.active = true; this.char = char; this.d = d;
    G.setBgm('bgm_interrogation'); Audio.duck(true); Audio.stopLoop('sfx_heartbeat_loop');
    const root = this.root = el('div', 'dlg'); $('#dlg').append(root); $('#dlg').classList.add('on');
    this.intro();
  },
  close() {
    this.active = false; this.root && this.root.remove(); $('#dlg').classList.remove('on');
    Audio.duck(false); G.setBgm(G.bgmFor(S.loc)); G.syncLoops();
    G.refreshHotspots(); UI.refreshBottom(); G.soon();
  },
  // tampilkan potret + kotak teks
  frame(expr, name, text) {
    const r = this.root; r.innerHTML = '';
    const por = el('div', 'dport'); const p = spr(portraitName(this.char, expr), 5); por.append(p);
    const alt = portraitName(this.char, 'talk');
    let t = 0; clearInterval(this._talk);
    if (text) this._talk = setInterval(() => { t++; p.style.backgroundImage = 'url(assets/atlas.png)'; const f = SP.frames[t % 2 ? alt : portraitName(this.char, expr)]; if (f) p.style.backgroundPosition = `-${f.x * 5}px -${f.y * 5}px`; }, 180);
    const box = el('div', 'dbox panel-d', null, [el('div', 'nameplate', { text: name || this.d.name }), el('p', 'dtext', { text: text || '' })]);
    const trust = Math.max(0, S.trust[this.char] || 0);
    const meter = el('div', 'dmeter', null, [el('span', '', { text: 'Kepercayaan' }), el('div', 'tbar', null, [el('i', '', { style: `width:${trust / 6 * 100}%` })])]);
    r.append(por, box, meter, el('button', 'dexit btn', { text: 'Akhiri', onclick: () => { clearInterval(this._talk); this.close(); } }));
    if (text) { this.type(box.querySelector('.dtext'), text); setTimeout(() => clearInterval(this._talk), Math.min(3500, text.length * 40)); }
    return r;
  },
  type(node, text) {
    let i = 0; clearInterval(this._ty);
    this._ty = setInterval(() => { i += Math.max(1, Math.round(70 * (META.textSpeed || 1) / 30)); node.textContent = text.slice(0, i); if (i >= text.length) clearInterval(this._ty); }, 33);
    this.root.querySelector('.dbox').onclick = () => { clearInterval(this._ty); node.textContent = text; };
  },
  intro() {
    const first = !S.dlg[this.char + '.met'];
    const line = first ? `${this.d.name} menatap Anda. (Pilih topik.)` : `${this.d.name} menunggu pertanyaan Anda.`;
    S.dlg[this.char + '.met'] = true; S.flags['talked_' + this.char] = true;
    this.updateTalked(); this.topics(line);
  },
  updateTalked() {
    const n = ['victor', 'evelyn', 'daniel', 'marcus'].filter(c => S.flags['talked_' + c]).length;
    if (n >= 3) S.flags.talked3 = true;
  },
  topics(line) {
    const r = this.frame('neutral', this.d.name, line);
    const list = el('div', 'dchoices');
    this.d.topics.forEach(t => list.append(el('button', 'choice', { text: t.question, onclick: () => { Audio.sfx('sfx_ui_click', .5); this.approach(t); } })));
    r.append(list);
  },
  approach(t) {
    const r = this.frame('neutral', 'Anda', t.question); r.querySelector('.dmeter').remove();
    const list = el('div', 'dchoices appr');
    const gate = this.d.trust_gate || 0; const gated = (S.trust[this.char] || 0) < gate;
    const mk = (icon, lbl, fn) => list.append(el('button', 'choice', { onclick: () => { Audio.sfx('sfx_ui_click', .5); fn(); } }, [spr(icon, 2), ' ' + lbl]));
    mk('icon_approach_casual', 'Tanya santai', () => this.respond(t, 'casual'));
    mk('icon_approach_direct', 'Tanya langsung', () => this.respond(t, 'direct'));
    mk('icon_approach_confront', 'Tunjukkan bukti…', () => this.pickEvidence(t));
    list.append(el('button', 'choice back', { text: '← Ganti topik', onclick: () => this.topics('Topik lain?') }));
    this.root.append(list);
    if (gated) this.root.querySelector('.dtext').textContent = this.d.name + ' belum mau bicara. Mungkin bukti yang tepat membuatnya membuka diri.';
  },
  pickEvidence(t) {
    const r = this.frame('neutral', 'Anda', 'Bukti mana yang akan Anda tunjukkan?');
    const grid = el('div', 'evgrid');
    const hintOn = S.skills.psychology >= 3;
    if (!S.ev.length) grid.append(el('p', 'dim', { text: 'Anda belum punya bukti.' }));
    S.ev.forEach(id => {
      const reacts = !!t.evidence[id];
      const b = el('button', 'evcard' + (hintOn && reacts ? ' hint' : ''), { text: G.evLabel(id), onclick: () => { Audio.sfx('sfx_ui_click', .5); this.respond(t, 'evidence', id); } });
      grid.append(b);
    });
    r.append(grid, el('button', 'choice back', { text: '← Kembali', onclick: () => this.approach(t) }));
    if (hintOn) r.append(el('small', 'dim hintnote', { text: 'Psychology: bukti bergaris emas memancing reaksi.' }));
  },
  respond(t, how, evId) {
    const ch = this.char; const gate = this.d.trust_gate || 0;
    let resp, key = `${ch}.${t.id}.${how}${evId ? '.' + evId : ''}`;
    const gated = (S.trust[ch] || 0) < gate && how !== 'evidence';
    if (gated) { resp = { text: L.GATE_TEXT[ch] || '(Tidak ada jawaban.)', expr: 'angry', trust: 0 }; key = null; }
    else if (how === 'evidence') resp = t.evidence[evId] || t.wrong_evidence;
    else resp = t[how];
    const isRight = how === 'evidence' && !!t.evidence[evId];
    const firstTime = key && !S.dlg[key];
    if (key) S.dlg[key] = true;
    if (firstTime) {
      G.addTrust(ch, resp.trust || 0);
      if (how === 'evidence') {
        if (isRight) {
          G.addXp(L.XP.dlgOk, 'dialog'); Audio.sfx('sfx_clue_found', .7);
          if (resp.unlock) { G.foundCo(resp.unlock); }
          const hook = L.DLG_HOOKS[`${ch}.${t.id}.${evId}`]; if (hook && hook.flag) G.setFlag(hook.flag);
        } else { S.stats.wrongEv++; Audio.sfx('sfx_evidence_wrong'); }
      }
      if (resp.trust) UI.toast(`${this.d.name}: kepercayaan ${resp.trust > 0 ? '+' : ''}${resp.trust}`, 'icon_skill_psychology', 2400);
      S.log.push({ who: this.d.name, q: t.question + (evId ? ' · ' + G.evLabel(evId) : ''), a: resp.text });
    }
    const r = this.frame(resp.expr, this.d.name, resp.text);
    if (!firstTime && key) r.querySelector('.dbox').append(el('small', 'dim', { text: '(jawaban yang sama)' }));
    const list = el('div', 'dchoices');
    list.append(el('button', 'choice', { text: 'Lanjut', onclick: () => this.topics('Ada lagi yang ingin Anda tanyakan?') }));
    r.append(list);
    autoSaveSoon();
  }
};
const autoSaveSoon = () => G.soon();

// ---------- konfrontasi final & kesimpulan ----------
export const Final = {
  async run() {
    const root = el('div', 'dlg'); $('#dlg').append(root); $('#dlg').classList.add('on');
    Dialogue.active = true; Dialogue.char = 'arthur'; Dialogue.root = root; Dialogue.d = DATA.dlg_arthur;
    G.setBgm('bgm_reveal'); Audio.duck(true);
    for (let i = 0; i < L.FINAL.length; i++) {
      const R = L.FINAL[i];
      let ok = false;
      Dialogue.frame('suspicious', 'Arthur', R.say);
      while (!ok) {
        const id = await this.pick(root);
        if (id === null) { Dialogue.frame('neutral', 'Arthur', 'Kau belum selesai?'); await sleep(300); }
        else if (R.accept.includes(id)) { ok = true; Audio.sfx('sfx_contradiction'); S.stats.finalOk = (S.stats.finalOk || 0) + 1; Dialogue.frame('talk', 'Arthur', R.ok); await this.next(root); }
        else { S.stats.wrongEv++; Audio.sfx('sfx_evidence_wrong'); Dialogue.frame('suspicious', 'Arthur', R.bad); await this.next(root, 'Coba bukti lain'); Dialogue.frame('suspicious', 'Arthur', R.say); }
      }
    }
    Dialogue.close();
    G.addXp(30);
    await this.conclude();
  },
  pick(root) {
    return new Promise(res => {
      const grid = el('div', 'evgrid'); const wrap = el('div', 'dchoices');
      S.ev.forEach(id => grid.append(el('button', 'evcard', { text: G.evLabel(id), onclick: () => { Audio.sfx('sfx_ui_click', .5); grid.remove(); wrap.remove(); res(id); } })));
      root.append(el('small', 'dim hintnote', { text: 'Tunjukkan bukti untuk membantah Arthur.' }), grid);
    });
  },
  next(root, label = 'Lanjut') {
    return new Promise(res => { const b = el('button', 'choice', { text: label, onclick: () => { b.remove(); res(); } }); root.append(el('div', 'dchoices', null, [b])); });
  },
  async conclude() {
    const ans = {};
    await new Promise(res => {
      UI.modal('conclude', 'Kesimpulan Akhir', (body, m) => {
        m.noClose = true; m.el.querySelector('.mclose').style.display = 'none';
        const q = (id, title, opts) => {
          const box = el('div', 'qbox', null, [el('h3', '', { text: title })]);
          opts.forEach(o => box.append(el('button', 'choice opt', { text: o.t, onclick: e => { ans[id] = o.id; [...box.querySelectorAll('.opt')].forEach(x => x.classList.remove('sel')); e.currentTarget.classList.add('sel'); chk(); } })));
          return box;
        };
        const go = el('button', 'btn disabled', { text: 'Serahkan kesimpulan', onclick: () => { if (ans.q1 && ans.q2) { m.close(); res(); } } });
        const chk = () => go.classList.toggle('disabled', !(ans.q1 && ans.q2));
        body.append(q('q1', '1. Siapa dalang pengawasan di balik kamar 113?', L.Q1), q('q2', '2. Apa yang terjadi pada Elena?', L.Q2), go);
      }, { cls: 'wide concl' });
    });
    UI.closeAll();
    const id = L.computeEnding(ans.q1, ans.q2);
    await G.finish(id, ans.q1, ans.q2);
  }
};
