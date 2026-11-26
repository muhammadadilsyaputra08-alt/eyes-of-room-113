# Peta App — Eyes of Room 113

Game investigasi pixel-art 320x180 (skala 3x → 960x540), DOM untuk UI, canvas untuk adegan. Android = Capacitor membungkus `web/`.

## Struktur
```
web/index.html, sw.js, manifest.webmanifest
web/js/   core logic game ui dialogue board puzzles scene audio main
web/css/style.css
web/assets/{atlas.png/json, img/, audio/bgm, audio/sfx, data/*.json}
scripts/  gen-map.mjs  verify.mjs  patch-android.mjs
.github/workflows/android.yml
APP_MAP.json   (dibuat otomatis; jangan edit manual)
```
Aliran: `main.js` → `core.loadData/Sprites` → `UI.init` → title → `G.newGame` → `G.enter(loc)` → `Scene` (hotspot) → `G.interact` → aturan di `logic.js`.

## Modul
| File | Tanggung jawab |
|---|---|
| core.js | util, bus event, DATA, atlas sprite `spr()`, state `S`, save/checkpoint |
| logic.js | semua aturan deklaratif (data, bukan kode alur) |
| game.js | controller `G` |
| ui.js | HUD, panel, notebook, inventory, peta, pengaturan, ending |
| dialogue.js | `Dialogue` interogasi, `Final` konfrontasi 3 ronde + kesimpulan |
| board.js | Detective Board (kartu, tautan Mendukung/Bertentangan) |
| puzzles.js | widget puzzle |
| scene.js | render canvas, hit-test, efek |
| audio.js | WebAudio |

## Cara mengubah X
| Tugas | File & tempat |
|---|---|
| Tambah/ubah teks hotspot | `assets/data/hotspot_text.json` (+ `EXTRA_TEXT` di logic.js) |
| Hotspot baru / aturan interaksi (kunci, gate, puzzle, item) | `logic.js` → `RULES['<bg>.<id>']`; posisi di `assets/data/hotspots.json` |
| Lokasi terbuka kapan | `logic.js` → unlock conditions (`check()`: ch/flag/item/ev/co/trust/all/any/not) |
| Tujuan bab / auto-advance | `logic.js` → `GOALS`; teks bab `assets/data/chapters.json` |
| Bukti baru | `assets/data/evidence.json` + sumber (RULES / `ITEM_EV`) |
| Item baru / kombinasi | `assets/data/items.json`, `EXTRA_ITEMS`, combine di logic.js |
| Dialog NPC | `assets/data/dialogue_<npc>.json` |
| Kontradiksi / pasangan pendukung | evidence.json `contradictions`; `SUPPORTS` di logic.js |
| Ending / pertanyaan akhir | `logic.js` → `computeEnding`, Q1/Q2; `assets/data/endings.json` |
| Puzzle baru | widget di `puzzles.js` + definisi pada RULES (`puzzle:{type,...}`) |
| Tampilan UI | `css/style.css`, `ui.js` |
| Audio | `audio.js`; sfx: board_pin clock_tick clue_found combine_item contradiction dial_tick door_creak door_locked evidence_correct evidence_wrong footsteps_above gear_turn heartbeat_loop item_pickup jumpscare lamp_flicker lock_open page_turn radio_static_loop tape_play ui_click ui_confirm xp_up; bgm: title explore interrogation horror secret puzzle reveal ending |
| Versi/ikon/orientasi Android | `package.json`, `capacitor.config.json`, `scripts/patch-android.mjs` |

## Penyimpanan
`eor113.save.v1` (autosave), `eor113.meta.v1` (ending, volume, opsi), `eor113.ck.N` (checkpoint bab N). Ubah skema → naikkan `v` dan tangani migrasi di `core.loadSave`.

## Debug & uji
`window.__eor = {G, UI, Scene, Audio, Core, Logic, S, DATA}`. Bot Playwright: `tests/bot.py` (jalan penuh sampai Bab 8, tulis state), `tests/bot2.py <dir>` (puzzle, finale, screenshot). Kriteria lulus: `ERRORS []`.

## Build Android (CI)
Push ke `main` → job `check` (verify + map:check) → job `apk` (`cap add android`, patch landscape/fullscreen, `assembleDebug`) → artifact `eyes-of-room-113-apk`. Rilis bertanda tangan bila secrets ada: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` (opsional). Tag `v*` → GitHub Release.
Lokal: `npm install && npm run android:add && npm run android:debug` (butuh JDK 17 + Android SDK).
