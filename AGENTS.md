# AGENTS.md — panduan AI untuk repo ini

Baca `APP_MAP.json` (mesin) dan `docs/APP_MAP.md` (manusia) SEBELUM membuka kode. Jangan membaca seluruh `logic.js`; cari bagian lewat peta.

## Alur kerja update
1. Tentukan tugas di tabel "Cara mengubah X" (docs/APP_MAP.md) → buka hanya file yang disebut.
2. Ubah kode di `web/` saja. Folder `android/` dibuat ulang CI (`cap add`), jangan di-commit.
3. `npm run map` (regenerasi APP_MAP.json) lalu `npm run verify`.
4. Uji: `npm run serve` + `python3 tests/bot.py` (walkthrough) dan `tests/bot2.py <dir_shot>` (puzzle/finale). Harus `ERRORS []`.
5. Commit; push ke `main` → GitHub Actions membangun APK. Tag `vX.Y.Z` → rilis.

## Aturan
- Tanpa build web, tanpa dependensi runtime. Hanya ES modules.
- Data cerita ada di `web/assets/data/*.json`; aturan permainan di `web/js/logic.js`. Kunci hotspot: `<bg tanpa "bg_">.<id>`.
- Hanya nama sfx/bgm yang ada di `docs/APP_MAP.md` yang boleh dipakai.
- Jangan commit keystore/rahasia. Penandatanganan lewat GitHub Secrets.
- Naikkan `version` di package.json untuk rilis; versionCode = nomor run CI.
