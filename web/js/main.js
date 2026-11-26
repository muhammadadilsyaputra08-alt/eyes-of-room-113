// main.js — boot: muat data, sprite, gambar, tampilkan judul
import { loadData, loadSprites, loadImages, DATA, META, $ } from './core.js';
import { UI } from './ui.js';
import { G } from './game.js';
import { Scene } from './scene.js';
import { Audio } from './audio.js';
import * as Core from './core.js';
import * as Logic from './logic.js';

async function boot() {
  const bar = $('#bootbar'); const step = p => { bar.style.width = p + '%'; };
  try {
    step(10); await loadData(); step(35); await loadSprites(); step(55);
    const bgs = Object.values(Logic.LOCS).map(l => l.bg).concat(['bg_corridor_2f_flicker_a', 'bg_corridor_2f_flicker_b', 'bg_corridor_2f_figure', 'ov_vignette', 'ov_anomaly_eyes']);
    await loadImages([...new Set(bgs)]); step(100);
  } catch (e) {
    $('#boot p').textContent = 'Gagal memuat: ' + e.message + ' (buka lewat server web, bukan file://)'; console.error(e); return;
  }
  $('#boot').remove(); $('#stage').hidden = false;
  UI.init(); Scene.hint = !!META.hints;
  UI.title();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__eor = { G, UI, Scene, Audio, Core, Logic, S: () => Core.S, DATA };
}
boot();
