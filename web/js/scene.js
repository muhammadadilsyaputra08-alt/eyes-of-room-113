// scene.js — render kanvas 320x180: latar, efek, overlay horor, denyut hotspot
import { W, H, IMG, SP, META, S } from './core.js';

export const Scene = {
  canvas: null, ctx: null, bg: 'bg_lobby', hs: [], hover: null, hint: false,
  tension: 0, anomalyUntil: 0, flick: null, figureUntil: 0, anims: [], frozen: false, t0: performance.now(), onHover: null,
  init(canvas) {
    this.canvas = canvas; canvas.width = W; canvas.height = H;
    this.ctx = canvas.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    const loop = () => { this.render(performance.now()); this._raf = setTimeout(() => requestAnimationFrame(loop), 1000 / 30); };
    requestAnimationFrame(loop);
    canvas.addEventListener('pointermove', e => {
      const p = this.toNative(e); const h = this.hit(p.x, p.y);
      if (h !== this.hover) { this.hover = h; this.onHover && this.onHover(h, e); }
      else if (h) this.onHover && this.onHover(h, e);
    });
    canvas.addEventListener('pointerleave', () => { this.hover = null; this.onHover && this.onHover(null); });
  },
  toNative(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  },
  setBg(name) { this.bg = name; },
  setHotspots(list) { this.hs = list; this.hover = null; },
  hit(x, y) {
    if (y < 19) return null; // di bawah HUD
    for (let i = this.hs.length - 1; i >= 0; i--) {
      const h = this.hs[i], [rx, ry, rw, rh] = h.rect;
      if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return h;
    }
    return null;
  },
  playFlicker(cb) {
    if (this.bg !== 'bg_corridor_2f') { cb && cb(); return; }
    this.flick = { t: performance.now(), seq: ['bg_corridor_2f', 'bg_corridor_2f_flicker_a', 'bg_corridor_2f_flicker_b', 'bg_corridor_2f_flicker_a', 'bg_corridor_2f'], fps: 10, cb };
  },
  playFigure(ms = 900) { this.figureUntil = performance.now() + ms; },
  playAnim(name, x, y, fps = 3, frames = 4, loop = false) {
    this.anims.push({ name, x, y, fps, frames, loop, t: performance.now() });
  },
  anomaly(ms = 700) { this.anomalyUntil = performance.now() + ms; },
  drawSprite(name, x, y, a = 1) {
    const f = SP.frames[name]; if (!f) return;
    const c = this.ctx; if (a !== 1) c.globalAlpha = a;
    c.drawImage(SP.img, f.x, f.y, f.w, f.h, Math.round(x), Math.round(y), f.w, f.h);
    if (a !== 1) c.globalAlpha = 1;
  },
  render(now) {
    const c = this.ctx; if (!c) return;
    let bg = this.bg;
    if (this.figureUntil > now && bg === 'bg_corridor_2f') bg = 'bg_corridor_2f_figure';
    else if (this.flick) {
      const i = Math.floor((now - this.flick.t) / 1000 * this.flick.fps);
      if (i >= this.flick.seq.length) { const cb = this.flick.cb; this.flick = null; cb && cb(); } else bg = this.flick.seq[i];
    }
    const img = IMG[bg]; c.clearRect(0, 0, W, H);
    if (img) c.drawImage(img, 0, 0);
    // pulsa hotspot
    const fr = Math.floor(now / 160) % 4;
    for (const h of this.hs) {
      if (!h.ping) continue;
      const [rx, ry, rw, rh] = h.rect;
      this.drawSprite('fx_hotspot_ping_' + fr, rx + rw / 2 - 12, Math.max(20, ry + rh / 2 - 12), 0.9);
      if (this.hint) { c.strokeStyle = 'rgba(95,184,176,.45)'; c.lineWidth = 1; c.strokeRect(rx + .5, ry + .5, rw, rh); }
    }
    if (this.hint) for (const h of this.hs) {
      if (h.ping) continue; const [rx, ry, rw, rh] = h.rect;
      c.strokeStyle = h.done ? 'rgba(160,160,160,.28)' : 'rgba(236,200,108,.5)'; c.lineWidth = 1; c.strokeRect(rx + .5, ry + .5, rw, rh);
    }
    // hover
    if (this.hover && !this.frozen) {
      const [rx, ry, rw, rh] = this.hover.rect;
      c.strokeStyle = 'rgba(251,233,168,.9)'; c.lineWidth = 1; c.strokeRect(rx + .5, ry + .5, rw, rh);
    }
    // animasi sprite sekali jalan/loop
    this.anims = this.anims.filter(a => {
      const i = Math.floor((now - a.t) / 1000 * a.fps);
      if (!a.loop && i >= a.frames) return false;
      this.drawSprite(`${a.name}_${i % a.frames}`, a.x, a.y); return true;
    });
    // overlay horor
    const v = IMG.ov_vignette;
    if (v) { c.globalAlpha = Math.min(1, 0.55 + this.tension * 0.45); c.drawImage(v, 0, 0); c.globalAlpha = 1; }
    if (IMG.ov_anomaly_eyes && now < this.anomalyUntil) {
      const k = (this.anomalyUntil - now) / 700;
      c.globalAlpha = Math.max(0, Math.min(1, Math.sin(k * Math.PI))) * 0.85; c.drawImage(IMG.ov_anomaly_eyes, 0, 0); c.globalAlpha = 1;
    }
  }
};
