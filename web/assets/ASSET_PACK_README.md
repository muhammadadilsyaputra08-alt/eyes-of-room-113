# Eyes of Room 113 — Asset Pack v1.4 (pixel art)

Gaya: **Ashwood Dim v1** — palet kusam hijau-abu & coklat, satu sumber cahaya hangat per ruangan, aksen **cyan dingin hanya untuk hal anomali**. Outline 1px gelap pada sprite, dither Bayer 4×4, grain tipis. Dibuat dengan skill digital-art-design-architect.

## Spesifikasi
- Latar & kartu ending 320×180 (x4 = 1280×720). Portrait 64×80. Ikon item 24×24, ikon UI 20×20, kursor 16×16. Overlay 320×180 transparan.
- Nearest-neighbor, skala integer. Palet 55 warna + transparan (`data/palette.json`, `.gpl`, `.png`).
- `native/` = ukuran asli, `x4/` = skala 4×. `atlas/` = atlas semua sprite (bukan latar/ending/overlay) + JSON frame.
- `data/hotspots.json` = 101 area klik di 17 ruangan (koordinat native), tipe: inspect, clue, item, lock, puzzle, audio, move.
- `data/ui_layout.json` = 9-slice, pivot portrait, definisi animasi: `anim_peephole` (4 frame), `anim_eye_pulse` (4 frame), `anim_corridor_flicker` (lampu koridor berkedip), `fx_hotspot_ping`.
- `bg_corridor_2f_figure` = frame jumpscare langka (siluet di depan pintu 113) — pakai sangat jarang.
- `docs/01_game_concept.md` = konsep game; `docs/02_map_and_level_design.md` = peta, lokasi, hotspot, matriks chapter; `docs/03_asset_usage_map.md` = aset → bagian game; `docs/04_audio_guide.md` = BGM/SFX dan pemicunya; `docs/05_text_and_dialogue_guide.md` = skema dialog & teks. Data mesin-baca: `data/map_graph.json`, `data/map_node_rects.json`, `data/asset_usage.json`.
- `audio/` = 8 BGM loop + 23 SFX (OGG; WAV loop di `audio/wav_loops`), `audio/audio_manifest.json`. `data/text/` = teks hotspot, item, bukti, dialog 5 karakter, chapter, ending. `data/validation_report.json` = cek referensi silang (0 hilang).
- `data/style_dna.json` + `style_lock.json` = Style DNA terkunci untuk aset berikutnya.

## Isi

### Latar (19 + layar judul + 3 varian koridor)
`bg_lobby` (320×180), `bg_corridor_2f` (320×180), `bg_victor_room` (320×180), `bg_basement` (320×180), `bg_room113` (320×180), `bg_exterior_night` (320×180), `bg_laundry` (320×180), `bg_backyard` (320×180), `bg_admin_office` (320×180), `bg_storage_room` (320×180), `bg_title_screen` (320×180), `bg_marcus_room` (320×180), `bg_evelyn_room` (320×180), `bg_daniel_room` (320×180), `bg_arthur_quarters` (320×180), `bg_corridor_2f_flicker_a` (320×180), `bg_corridor_2f_flicker_b` (320×180), `bg_corridor_2f_figure` (320×180), `bg_elena_room` (320×180), `bg_hidden_space` (320×180), `bg_corridor_1f` (320×180), `bg_vacant_room_2f` (320×180)

### CG pengungkapan (2)
`cg_behind_the_walls` (320×180), `cg_the_recording` (320×180)

### Kartu ending (5)
`end_wrong_conclusion` (320×180), `end_closed_case` (320×180), `end_truth_revealed` (320×180), `end_unseen_witness` (320×180), `end_eyes_never_close` (320×180)

### Portrait dialog (6 × 2 ekspresi)
`portrait_arthur_neutral` (64×80), `portrait_arthur_suspicious` (64×80), `portrait_arthur_blink` (64×80), `portrait_arthur_talk` (64×80), `portrait_victor_neutral` (64×80), `portrait_victor_angry` (64×80), `portrait_victor_blink` (64×80), `portrait_victor_talk` (64×80), `portrait_marcus_neutral` (64×80), `portrait_marcus_angry` (64×80), `portrait_marcus_blink` (64×80), `portrait_marcus_talk` (64×80), `portrait_evelyn_neutral` (64×80), `portrait_evelyn_watching` (64×80), `portrait_evelyn_blink` (64×80), `portrait_evelyn_talk` (64×80), `portrait_daniel_neutral` (64×80), `portrait_daniel_nervous` (64×80), `portrait_daniel_blink` (64×80), `portrait_daniel_talk` (64×80), `portrait_elena_neutral` (64×80), `portrait_elena_afraid` (64×80), `portrait_elena_blink` (64×80), `portrait_elena_talk` (64×80)

### Ikon item, navigasi, interogasi, skill RPG, kursor
`item_old_brass_key` (26×26), `item_rusty_key` (26×26), `item_torn_photo_a` (24×24), `item_torn_photo_b` (24×24), `item_photo_complete` (24×24), `item_cassette_tape` (24×24), `item_maintenance_note` (24×24), `item_room_register` (24×24), `item_broken_watch` (26×26), `item_medical_record` (24×24), `item_code_paper` (24×24), `item_tape_recorder` (24×24), `item_arthur_notebook` (24×24), `icon_nav_explore` (20×20), `icon_nav_inventory` (20×20), `icon_nav_notebook` (22×22), `icon_nav_evidence_board` (20×20), `icon_nav_character_files` (20×20), `icon_nav_settings` (20×20), `icon_approach_casual` (20×20), `icon_approach_direct` (20×20), `icon_approach_confront` (20×20), `icon_skill_observation` (20×20), `icon_skill_deduction` (20×20), `icon_skill_psychology` (20×20), `icon_skill_memory` (20×20), `cursor_inspect` (18×18), `cursor_take` (16×16), `cursor_move` (16×16), `cursor_talk` (16×16), `icon_audio_play` (16×16), `icon_audio_pause` (16×16), `icon_audio_rewind` (16×16)

### UI
`ui_map_ashwood` (320×180), `ui_dialogue_box` (304×56), `ui_nameplate` (88×14), `ui_choice_normal` (280×16), `ui_choice_hover` (280×16), `ui_meter_frame` (64×8), `ui_meter_fill_trust` (62×6), `ui_meter_fill_xp` (62×6), `ui_meter_fill_alert` (62×6), `ui_lock_digit_strip` (16×140), `ui_lock_wheel_window` (18×34), `ui_lock_body_3` (82×54), `ui_lock_shackle_cap` (18×12), `ui_keypad` (54×72), `ui_lock_dial` (58×58), `ui_lock_dial_knob` (28×28), `ui_timeline_track` (288×44), `ui_timeline_slot` (34×44), `ui_timeline_card` (36×46), `ui_timeline_marker` (12×14), `ui_doc_page` (102×134), `ui_doc_redact_bar` (40×6), `ui_doc_highlight` (44×12), `ui_magnifier_lens` (50×50), `ui_hidden_slot` (30×30), `ui_hidden_found_check` (12×12), `ui_audio_player_frame` (176×28), `ui_audio_scrub_handle` (10×16), `ui_waveform_segment_0` (32×20), `ui_waveform_segment_1` (32×20), `ui_waveform_segment_2` (32×20), `ui_evidence_slot` (30×30), `ui_evidence_slot_selected` (30×30), `ui_evidence_panel` (304×76), `ui_inventory_slot` (30×30), `ui_inventory_slot_selected` (30×30), `ui_inventory_panel` (168×76), `ui_inventory_detail_panel` (128×76), `ui_notebook_page` (304×168), `ui_notebook_tab_normal` (52×16), `ui_notebook_tab_active` (52×16), `ui_charfile_card` (150×102), `ui_hud_topbar` (320×19), `ui_toast` (168×22), `ui_chapter_card` (320×180), `ui_button_normal` (72×18), `ui_button_pressed` (72×18), `ui_toggle_off` (28×14), `ui_toggle_on` (28×14), `ui_slider_track` (96×8), `ui_slider_handle` (8×14)

### Detective Board
`board_tile` (32×32), `board_polaroid` (24×30), `board_notecard` (28×20), `board_pin_red` (7×7), `board_pin_cyan` (7×7), `marker_contradiction` (14×14), `marker_support` (14×14), `stamp_evidence` (60×14), `stamp_lie` (60×14), `board_photo_arthur` (40×50), `board_photo_victor` (40×50), `board_photo_marcus` (40×50), `board_photo_evelyn` (40×50), `board_photo_daniel` (40×50), `board_photo_elena` (40×50)

### Logo, simbol mata puzzle, efek, overlay, animasi
`fx_hotspot_ping_0` (24×24), `fx_hotspot_ping_1` (24×24), `fx_hotspot_ping_2` (24×24), `fx_hotspot_ping_3` (24×24), `puzzle_eye_round` (44×28), `puzzle_eye_slit` (44×28), `puzzle_eye_cross` (44×28), `puzzle_eye_tri` (44×28), `puzzle_eye_blank` (44×28), `logo_eyes_of_room_113` (226×80), `ov_vignette` (320×180), `ov_anomaly_eyes` (320×180), `anim_peephole_0` (32×32), `anim_peephole_1` (32×32), `anim_peephole_2` (32×32), `anim_peephole_3` (32×32), `anim_eye_pulse_0` (44×28), `anim_eye_pulse_1` (44×28), `anim_eye_pulse_2` (44×28), `anim_eye_pulse_3` (44×28), `puzzle_gear_small` (24×24), `puzzle_gear_medium` (32×32), `puzzle_gear_large` (42×42), `puzzle_gear_slot` (20×20), `puzzle_switch_off` (20×30), `puzzle_switch_on` (22×32), `puzzle_clock_face` (74×74), `puzzle_clock_hand_hour` (10×28), `puzzle_clock_hand_minute` (8×34), `fx_glint_0` (14×14), `fx_glint_1` (14×14), `fx_glint_2` (14×14), `fx_glint_3` (14×14)

## QA
- Deterministik: 185 aset; 0 piksel di luar palet, alpha biner, sprite tidak terpotong, semua latar/ending tepat 320×180 (`data/qa_report.json`).
- Validator style bawaan skill: 34/185 lulus (memakai k-means & satu `resolution`; aset ber-ukuran berbeda dan latar ber-cahaya dinilai FAIL walau 100% piksel ada di palet).

## Belum ada
Seri 02–05 (butuh konsep terpisah), audio rekaman profesional (audio saat ini disintesis dan belum didengar manusia), kode/logika game, terjemahan selain Bahasa Indonesia.
