// audio.js — BGM (crossfade, ducking) & SFX via WebAudio. Aman bila audio tidak tersedia.
import { META, saveMeta } from './core.js';

const A = {
  ctx: null, master: null, bgmGain: null, sfxGain: null, buf: {}, loading: {},
  bgm: null, bgmName: null, loops: {}, duck: 1, ok: true
};
export const Audio = {
  unlock() {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) { A.ok = false; return; }
      A.ctx = new C();
      A.master = A.ctx.createGain(); A.master.connect(A.ctx.destination);
      A.bgmGain = A.ctx.createGain(); A.bgmGain.connect(A.master);
      A.sfxGain = A.ctx.createGain(); A.sfxGain.connect(A.master);
      Audio.applyVolumes();
    } catch { A.ok = false; }
  },
  applyVolumes() {
    if (!A.ctx) return;
    A.bgmGain.gain.value = META.vol.music * A.duck;
    A.sfxGain.gain.value = META.vol.sfx;
  },
  setVol(kind, v) { META.vol[kind] = v; saveMeta(); Audio.applyVolumes(); },
  async load(name) {
    if (A.buf[name]) return A.buf[name];
    if (!A.ctx) return null;
    if (A.loading[name]) return A.loading[name];
    const kind = name.startsWith('bgm_') ? 'bgm' : 'sfx';
    A.loading[name] = (async () => {
      try {
        const r = await fetch(`assets/audio/${kind}/${name}.ogg`);
        const ab = await r.arrayBuffer();
        const b = await new Promise((res, rej) => A.ctx.decodeAudioData(ab, res, rej));
        A.buf[name] = b; return b;
      } catch { return null; } finally { delete A.loading[name]; }
    })();
    return A.loading[name];
  },
  preload(names) { names.forEach(n => Audio.load(n)); },
  async sfx(name, vol = 1) {
    if (!A.ok || !A.ctx) return;
    const b = await Audio.load(name); if (!b) return;
    const s = A.ctx.createBufferSource(); s.buffer = b;
    const g = A.ctx.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(A.sfxGain); s.start();
    return s;
  },
  async loop(name, vol = 0.6) { // sfx berulang (radio, heartbeat)
    if (!A.ok || !A.ctx || A.loops[name]) return;
    const b = await Audio.load(name); if (!b || A.loops[name]) return;
    const s = A.ctx.createBufferSource(); s.buffer = b; s.loop = true;
    const g = A.ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(A.sfxGain); s.start();
    A.loops[name] = { s, g };
  },
  stopLoop(name, fade = 0.3) {
    const l = A.loops[name]; if (!l) return; delete A.loops[name];
    try { l.g.gain.linearRampToValueAtTime(0, A.ctx.currentTime + fade); l.s.stop(A.ctx.currentTime + fade + 0.05); } catch { /* */ }
  },
  async bgm(name, fade = 1.6) {
    if (!A.ok || !A.ctx || A.bgmName === name) return;
    A.bgmName = name;
    const b = await Audio.load(name); if (!b || A.bgmName !== name) return;
    const t = A.ctx.currentTime;
    const old = A.bgm;
    if (old) { try { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + fade); old.s.stop(t + fade + 0.1); } catch { /* */ } }
    const s = A.ctx.createBufferSource(); s.buffer = b; s.loop = true;
    const g = A.ctx.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, t + fade);
    s.connect(g); g.connect(A.bgmGain); s.start();
    A.bgm = { s, g };
  },
  stopBgm(fade = 1) {
    A.bgmName = null;
    if (!A.bgm || !A.ctx) return;
    const t = A.ctx.currentTime, o = A.bgm; A.bgm = null;
    try { o.g.gain.linearRampToValueAtTime(0, t + fade); o.s.stop(t + fade + 0.1); } catch { /* */ }
  },
  duck(on) { A.duck = on ? 0.5 : 1; Audio.applyVolumes(); },
  get current() { return A.bgmName; }
};
