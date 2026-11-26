// logic.js — aturan permainan (data deklaratif): lokasi, hotspot, puzzle, bab, ending
import { S } from './core.js';

export const XP = { clue: 5, item: 3, solve: 20, puzzle: 15, support: 8, dlgOk: 6, verdict: 10, chapter: 25, flavor: 5 };
export const LEVELS = ['Novice Detective', 'Junior Investigator', 'Field Investigator', 'Senior Investigator', 'Chief Inspector', 'Master Detective'];
export const SKILL_ORDER = ['deduction', 'memory', 'observation', 'psychology'];
export const SKILL_NAMES = { observation: 'Observation', deduction: 'Deduction', psychology: 'Psychology', memory: 'Memory' };
export const SKILL_DESC = {
  observation: 'Menampilkan denyut petunjuk pada objek yang belum diperiksa.',
  deduction: 'Membuka tombol Petunjuk pada Detective Board.',
  psychology: 'Menandai bukti yang akan memancing reaksi saat interogasi.',
  memory: 'Mengakses seluruh riwayat dialog di Notebook.'
};

// evaluator kondisi
export function check(c, s = S) {
  if (!c) return true;
  if (c.ch != null && s.ch < c.ch) return false;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.item && !s.items.includes(c.item)) return false;
  if (c.ev && !c.ev.every(e => s.ev.includes(e))) return false;
  if (c.co && !s.co.solved.includes(c.co)) return false;
  if (c.trust) for (const k in c.trust) if ((s.trust[k] || 0) < c.trust[k]) return false;
  if (c.all && !c.all.every(x => check(x, s))) return false;
  if (c.any && !c.any.some(x => check(x, s))) return false;
  if (c.not && check(c.not, s)) return false;
  return true;
}

// ---------- lokasi ----------
export const LOCS = {
  exterior: { bg: 'bg_exterior_night', name: 'Eksterior Ashwood', back: null, floor: 'G' },
  lobby: { bg: 'bg_lobby', name: 'Lobi / Resepsi', back: 'exterior', floor: '1F' },
  corridor_2f: { bg: 'bg_corridor_2f', name: 'Koridor Lantai 2', back: 'lobby', floor: '2F' },
  vacant_rooms_2f: { bg: 'bg_vacant_room_2f', name: 'Kamar Kosong 106–112', back: 'corridor_2f', floor: '2F', cond: { ch: 2 }, reason: 'Pintu-pintu ini terkunci. Belum ada alasan untuk membukanya.' },
  admin_office: { bg: 'bg_admin_office', name: 'Ruang Administrasi', back: 'lobby', floor: '1F', cond: { ch: 1 }, reason: 'Ruang administrasi dikunci. Arthur belum mengizinkan Anda masuk.' },
  arthur_quarters: { bg: 'bg_arthur_quarters', name: 'Ruang Pribadi Arthur', back: 'lobby', floor: '1F', cond: { ch: 4 }, reason: 'Pintu pribadi Arthur terkunci rapat. Belum ada alasan kuat untuk membukanya.' },
  corridor_1f: { bg: 'bg_corridor_1f', name: 'Koridor Lantai 1', back: 'lobby', floor: '1F', cond: { ch: 1 }, reason: 'Koridor penghuni belum bisa Anda masuki.' },
  room_101: { bg: 'bg_evelyn_room', name: 'Kamar 101 — Evelyn', back: 'corridor_1f', floor: '1F', cond: { ch: 2 }, reason: 'Belum waktunya mengetuk pintu penghuni.' },
  room_102: { bg: 'bg_daniel_room', name: 'Kamar 102 — Daniel', back: 'corridor_1f', floor: '1F', cond: { ch: 2 }, reason: 'Belum waktunya mengetuk pintu penghuni.' },
  room_103: { bg: 'bg_victor_room', name: 'Kamar 103 — Victor', back: 'corridor_1f', floor: '1F', cond: { ch: 2 }, reason: 'Belum waktunya mengetuk pintu penghuni.' },
  room_104: { bg: 'bg_marcus_room', name: 'Kamar 104 — Marcus', back: 'corridor_1f', floor: '1F', cond: { ch: 2, flag: 'marcus_open' }, reason: 'Terkunci dari dalam. Marcus tidak membuka pintu untuk orang asing. Mungkin ia mau bicara bila Anda membawa bukti yang tepat.' },
  room_105: { bg: 'bg_elena_room', name: 'Kamar 105 — Tak Tercatat', back: 'corridor_1f', floor: '1F', cond: { flag: 'door105_open' }, reason: 'Pintu 105 tidak tercatat di daftar dan terkunci. Kuncinya hilang dari papan kunci.' },
  laundry: { bg: 'bg_laundry', name: 'Ruang Laundry', back: 'corridor_1f', floor: '1F', cond: { ch: 2 }, reason: 'Pintu laundry terkunci.' },
  storage_room: { bg: 'bg_storage_room', name: 'Ruang Penyimpanan', back: 'corridor_1f', floor: '1F', cond: { ch: 4 }, reason: 'Ruang penyimpanan terkunci. Belum ada alasan untuk membukanya.' },
  backyard: { bg: 'bg_backyard', name: 'Halaman Belakang', back: 'exterior', floor: 'G', cond: { ch: 3 }, reason: 'Jalan ke halaman belakang dipagari. Belum ada alasan untuk ke sana.' },
  basement: { bg: 'bg_basement', name: 'Basement', back: 'corridor_1f', floor: 'B', cond: { flag: 'basement_open' }, reason: 'Pintu baja basement dirantai dengan gembok berkarat. Butuh kunci.' },
  room_113: { bg: 'bg_room113', name: 'Kamar 113', back: 'corridor_2f', floor: '2F', cond: { flag: 'door113_open' }, reason: 'Pintu 113 dipaku papan. Anda belum menemukan cara masuk.' },
  hidden_space: { bg: 'bg_hidden_space', name: 'Ruang Tersembunyi', back: 'room_105', floor: '—', cond: { flag: 'hidden_open' }, reason: 'Dinding tak memberi jalan. Belum.' }
};
// id node peta -> id lokasi
export const MAP_NODE = { stairs_2f: 'corridor_2f' };

// ---------- hotspot ----------
// target pindah ruangan untuk hotspot bertipe move
export const MOVES = {
  'lobby.stairs_up': 'corridor_2f',
  'corridor_2f.door_112': 'vacant_rooms_2f',
  'corridor_1f.door_101': 'room_101', 'corridor_1f.door_102': 'room_102',
  'corridor_1f.door_103': 'room_103', 'corridor_1f.door_104': 'room_104',
  'basement.stairs_up': 'corridor_1f',
  'exterior_night.front_door': 'lobby', 'exterior_night.side_path': 'backyard',
  'backyard.back_door': 'corridor_1f', 'backyard.fence_gap': 'exterior'
};
// hotspot tambahan (tidak ada di paket aset)
export const EXTRA_HOTSPOTS = {
  exterior: [
    { id: 'front_door', rect: [144, 118, 25, 34], label: 'Pintu depan Ashwood', type: 'move' },
    { id: 'window_113', rect: [153, 77, 16, 17], label: 'Jendela dipapani', type: 'inspect' },
    { id: 'notice_board', rect: [96, 97, 31, 13], label: 'Papan pengumuman', type: 'inspect' },
    { id: 'side_path', rect: [2, 140, 34, 36], label: 'Jalan setapak ke belakang', type: 'move' }
  ],
  corridor_1f: [{ id: 'carpet', rect: [96, 148, 70, 26], label: 'Ujung karpet menggembung', type: 'item' }]
};
export const EXTRA_TEXT = {
  'exterior_night.front_door': { text: 'Pintu kayu tua Ashwood Residence. Engselnya berkarat, tapi tidak terkunci.' },
  'exterior_night.window_113': { text: 'Satu jendela lantai dua dipapani dari dalam. Di sela papan, tampak cahaya cyan samar yang berdenyut pelan.' },
  'exterior_night.notice_board': { text: 'Papan pengumuman: "Dilarang mendekati kamar 113. Pengelola tidak bertanggung jawab." Tintanya baru, kertasnya sangat tua.' },
  'exterior_night.side_path': { text: 'Jalan setapak gelap menuju halaman belakang.' },
  'corridor_1f.carpet': { text: 'Ujung karpet menggembung. Di bawahnya terselip kunci kuningan kecil berukir bunga — jatuh dari saku seseorang, atau sengaja disembunyikan.', gives_item: 'item_old_brass_key' }
};
export const ITEM_EV = { item_broken_watch: 'ev_broken_watch_time' };
export const EXTRA_ITEMS = {
  item_key_113: { id: 'item_key_113', name: 'Kunci Gembok 113', description: 'Kunci kecil berlabel "113" dari lemari arsip. Gembok di balik papan pintu 113 mungkin cocok.', icon: 'item_rusty_key' },
  item_key_105: { id: 'item_key_105', name: 'Kunci Kamar 105', description: 'Kunci yang hilang dari papan kunci. Ada pita merah kecil terikat di lubangnya.', icon: 'item_old_brass_key' }
};

// kunci hotspot = <nama latar tanpa 'bg_'>.<id hotspot>
// aturan khusus hotspot. gate = syarat agar hotspot "aktif" (sebelum itu hanya teks).
export const RULES = {
  'corridor_2f.door_113': { door: { to: 'room_113', flag: 'door113_open', cond: { ch: 5, item: 'item_key_113' }, locked: 'Papan-papan itu bukan satu-satunya penghalang. Di baliknya ada gembok kecil — Anda butuh kuncinya, dan waktunya belum tepat.', locked2: 'Di balik papan terselip gembok kecil berlabel 113. Anda belum punya kuncinya.', open: 'Kunci berlabel 113 masuk ke gembok kecil di balik papan. Papan-papan itu ternyata hanya hiasan. Pintu 113 terbuka.' } },
  'corridor_1f.door_105': { door: { to: 'room_105', flag: 'door105_open', cond: { ch: 5, item: 'item_key_105' }, locked: 'Pintu 105 terkunci. Anda belum punya alasan kuat — atau kunci — untuk membukanya.', locked2: 'Lubang kuncinya bersih dan baru dilumasi. Kunci 105 harus ada di suatu tempat.', open: 'Kunci berpita merah itu pas. Pintu 105 berderit terbuka.' } },
  'corridor_1f.basement_door': { door: { to: 'basement', flag: 'basement_open', cond: { ch: 4, item: 'item_rusty_key' }, locked: 'Pintu baja basement dirantai dengan gembok berkarat. Butuh kunci besar.', locked2: 'Pintu baja basement dirantai dengan gembok berkarat. Butuh kunci besar.', open: 'Kunci berkarat itu memutar gembok dengan suara kasar. Rantai jatuh. Tangga basement terbuka.' } },
  'victor_room.dresser_drawer': { needs: 'item_old_brass_key', hint: 'Lubang kuncinya kecil dan berukir bunga. Kunci yang cocok mungkin ada di koridor.', open: { text: 'Kunci kuningan itu pas. Di dalam laci: foto seorang gadis kecil dan surat-surat yang tak pernah dikirim. Victor kehilangan anaknya — dan kebiasaan minumnya bermula dari sana. Ini bukan tentang Elena.', xp: 10, flag: 'victor_drawer' }, after: 'Laci yang sudah terbuka. Foto gadis kecil itu menatap Anda dari tumpukan surat.' },
  'admin_office.desk_drawer': { needs: 'item_old_brass_key', hint: 'Laci meja terkunci dengan kunci kecil.', open: { text: 'Kunci kuningan itu pas. Di dalam laci: catatan perawatan gedung dengan satu baris dilingkari tinta merah.', items: ['item_maintenance_note'], xp: 5 }, after: 'Laci sudah kosong, hanya debu dan klip kertas.' },
  'admin_office.filing_cabinet': { puzzle: { type: 'numlock', style: 'wheel', digits: 3, code: '417', title: 'Lemari Arsip — Kombinasi 3 Angka' }, puzzleGate: { flag: 'cabinet_code_known' }, puzzleGateText: 'Lemari arsip terkunci kombinasi 3 angka. Anda belum tahu kodenya. Mungkin ada catatan yang saling melengkapi.', open: { text: 'Klik. Laci teratas bergeser. Di antara berkas tenant lama ada kunci kecil berlabel "113" dan daftar penghuni lama — Elena Voss memang pernah menyewa 105 setahun lalu.', items: ['item_key_113'], xp: 15, flag: 'cabinet_open' }, after: 'Lemari arsip terbuka. Berkas-berkas lama berbau apak.' },
  'daniel_room.desk_drawer': { gate: { trust: { daniel: 3 } }, gateText: 'Laci meja terkunci. Daniel menatap tajam dari kursinya: "Jangan sentuh itu." Ia belum cukup percaya pada Anda.', open: { text: 'Daniel menghela napas dan menyodorkan kuncinya sendiri. "Pak Arthur menyuruhku menyimpan ini. Aku tak pernah tahu untuk apa." Di dalam laci: kunci kamar 105 dengan pita merah kecil.', items: ['item_key_105'], xp: 15, flag: 'daniel_drawer' }, after: 'Laci Daniel kini kosong.' },
  'marcus_room.door_locks': { flavorOnly: true },
  'marcus_room.footlocker': { gate: { trust: { marcus: 4 } }, gateText: 'Peti pakaian terkunci. Marcus melirik Anda: "Itu urusanku." Ia belum percaya sejauh itu.', open: { text: 'Marcus membukanya sendiri: seragam lama, dua surat dari anaknya, dan sebuah rosario. Tak ada hubungannya dengan Elena. Hanya manusia yang berusaha tenang.', xp: 10, flag: 'marcus_footlocker' }, after: 'Peti Marcus sudah terbuka. Isinya hanya kenangan.' },
  'arthur_quarters.instrument_cabinet': { needs: 'item_old_brass_key', hint: 'Lemari instrumen terkunci dengan gembok kuningan kecil.', open: { text: 'Kunci kuningan itu pas. Instrumen medis tua berjajar rapi: spekulum, lampu senter pupil, dan buku latihan observasi dengan sketsa mata berbagai bentuk.', xp: 8, flag: 'cabinet_arthur_open' }, after: 'Instrumen-instrumen itu berkilau, terawat seperti peninggalan suci.' },
  'arthur_quarters.wall_safe': { puzzle: { type: 'numlock', style: 'keypad', digits: 4, code: '2147', title: 'Brankas — Kode 4 Angka' }, puzzleGate: { item: 'item_broken_watch' }, puzzleGateText: 'Brankas dengan papan angka 4 digit. Anda belum punya petunjuk kodenya. Mungkin ada benda yang berhenti pada waktu penting.', open: { text: 'Pintu brankas terbuka. Di dalamnya hanya satu amplop: surat penugasan lama — "Lanjutkan observasi. Mata tidak boleh menutup." — dicap simbol mata tanpa nama pengirim.', xp: 15, flag: 'safe_open' }, after: 'Brankas kosong, hanya amplop kosong dengan cap simbol mata.' },
  'storage_room.locked_trunk': { needs: 'item_rusty_key', hint: 'Gembok tua itu berkarat sama seperti kunci besar yang pernah Anda lihat.', open: { text: 'Kunci berkarat itu memutar gembok. Di dalam peti: seragam perawat usang dan daftar nama pasien dengan banyak coretan. Nama-nama itu tak asing.', xp: 10, flag: 'trunk_open' }, after: 'Peti terbuka. Seragam perawat itu berbau kamper.' },
  'room113.archive_box': { puzzle: { type: 'eyecombo', title: 'Kotak Arsip — Empat Simbol Mata' }, puzzleGate: { ev: ['ev_eye_round', 'ev_eye_slit', 'ev_eye_cross', 'ev_eye_tri', 'ev_medical_record'] }, puzzleGateText: 'Kotak arsip dengan empat lubang berbentuk mata. Anda belum mengenali semua simbolnya, dan belum tahu urutannya. Rekam medis lama mungkin menjelaskan.', open: { text: 'Keempat simbol berputar dan mengunci. Kotak terbuka: berkas "Ruang Observasi 113" — fungsinya tidak tercantum di daftar apartemen. Tanda tangan di tiap halaman: A. Whitmore.', xp: 25, flag: 'box_open' }, after: 'Kotak arsip sudah terbuka. Berkas Ruang Observasi 113 tersimpan rapi di dalamnya.' },
  'basement.eye_symbol_wall': { puzzle: { type: 'hiddenmarks', title: 'Dinding Bata — Cari Tanda Tersembunyi', marks: 3 }, open: { text: 'Di antara bata ada tiga goresan halus yang membentuk pupil celah vertikal. Seseorang mengecatnya berulang-ulang.', xp: 10 } },
  'basement.boiler_valve': { puzzle: { type: 'gears', title: 'Katup Boiler — Susun Roda Gigi' }, open: { text: 'Roda gigi berputar dan menahan tuas. Katup menutup, tekanan turun. Genangan di lantai mulai surut: peti-peti di sudut kini bisa dijangkau.', xp: 12, flag: 'boiler_ok' }, after: 'Katup sudah menutup. Pipa-pipa berdengung pelan.' },
  'basement.crates': { gate: { flag: 'boiler_ok' }, gateText: 'Peti-peti kayu terendam genangan air. Jangan dekati sebelum tekanan boiler turun.', second: { cond: { ch: 7, flag: 'evelyn_admits' }, text: 'Di dasar peti rumah sakit, terbungkus plastik: foto lama berwarna sepia. Arthur muda berdiri di samping seseorang yang wajahnya sama persis dengan Elena. Tanggal di baliknya: puluhan tahun sebelum Elena lahir.', evidence: 'ev_old_photo_basement', flag: 'old_photo' } },
  'evelyn_room.tilted_painting': { puzzle: { type: 'slider', title: 'Lukisan Miring — Luruskan' }, open: { text: 'Lukisan itu lurus. Di baliknya terlihat simbol mata dengan pupil silang, digores dengan benda tajam.', xp: 10 } },
  'daniel_room.pc_tower': { puzzle: { type: 'redactdoc', title: 'Log Sistem — Pulihkan Entri Terhapus' }, open: { text: 'Tiga entri terpulihkan: berkas CCTV 21.43–21.47 dihapus manual dari akun pengguna "Daniel".', xp: 10 } },
  'elena_room.wardrobe_gap': { gate: { ch: 7 }, gateText: 'Lemari dengan celah di belakangnya. Udara dingin keluar dari sana, tetapi mekanismenya macet dan Anda belum bisa memahaminya.', puzzle: { type: 'clock', title: 'Jam di Balik Lemari — Setel Waktunya', h: 9, m: 47 }, puzzleGate: { all: [{ item: 'item_maintenance_note' }, { item: 'item_broken_watch' }] }, puzzleGateText: 'Di balik pintu lemari ada jam kecil yang macet. Anda belum tahu waktu berapa yang harus disetel.', open: { text: 'Jam itu bergeser ke 21.47. Klik. Dinding belakang lemari membuka sebuah celah sempit menuju sesuatu yang tak ada di denah mana pun.', xp: 25, flag: 'hidden_open', travel: 'hidden_space' } },
  'victor_room.radio': { audio: 'radio' },
  'room113.tape_recorder': { audio: 'recorder' }
};

// ---------- NPC ----------
export const NPCS = {
  arthur: { name: 'Arthur', at: ['lobby'], cond: { ch: 1 } },
  evelyn: { name: 'Evelyn', at: ['room_101'], cond: { ch: 2 } },
  daniel: { name: 'Daniel', at: ['room_102'], cond: { ch: 2 } },
  victor: { name: 'Victor', at: ['room_103'], cond: { ch: 2 } },
  marcus: { name: 'Marcus', at: ['corridor_1f', 'room_104'], cond: { ch: 2 } }
};
export const GATE_TEXT = { marcus: '(Tak ada jawaban dari balik pintu. Hanya suara rantai bergeser.)' };
// hook dialog: "char.topic.evid" -> efek
export const DLG_HOOKS = {
  'evelyn.elena.ev_hidden_notes': { flag: 'evelyn_admits' },
  'arthur.room_113.ev_observation_wall': { flag: 'arthur_admits_113' }
};

// ---------- bab ----------
export const GOALS = {
  0: { all: [{ ev: ['ev_door_113'] }], hint: 'Masuk ke lobi, naik ke koridor lantai 2, dan lihat pintu 113.' },
  1: { all: [{ flag: 'talked_arthur' }, { item: 'item_room_register' }, { flag: 'visit_corridor_1f' }], hint: 'Bicara dengan Arthur, ambil buku daftar penghuni, dan periksa koridor lantai 1.' },
  2: { all: [{ co: 'co_victor_evelyn' }, { flag: 'talked3' }], hint: 'Interogasi minimal 3 penghuni, lalu hubungkan kesaksian Victor dan Evelyn di Detective Board.' },
  3: { all: [{ ev: ['ev_fresh_mound', 'ev_footprints'] }, { co: 'co_time_2130_2145' }, { co: 'co_arthur_elena' }, { flag: 'ch3_flicker_seen' }], hint: 'Selidiki halaman belakang, kunci waktu kejadian (21.30 vs 21.45), dan patahkan kebohongan Arthur soal Elena. Kunjungi koridor lantai 2 lagi.' },
  4: { all: [{ ev: ['ev_diploma', 'ev_medical_record', 'ev_hospital_crate'] }, { flag: 'basement_open' }], hint: 'Masuki ruang pribadi Arthur dan basement (perlu kunci besar). Cari masa lalu Arthur.' },
  5: { all: [{ flag: 'box_open' }], hint: 'Masuk ke kamar 113 dan buka kotak arsip dengan empat simbol mata.' },
  6: { all: [{ co: 'co_arthur_113' }, { co: 'co_daniel_footage' }, { co: 'co_victor_night' }, { flag: 'verdict_victor' }, { flag: 'verdict_daniel' }], hint: 'Patahkan kesaksian ulang Arthur, Daniel, dan Victor; putuskan siapa berbohong dan siapa keliru.' },
  7: { all: [{ ev: ['ev_hidden_notes', 'ev_archives_stolen'] }, { flag: 'evelyn_admits' }], hint: 'Temukan ruang tersembunyi di balik dinding dan konfrontasi Evelyn dengan catatan yang ditemukan.' },
  8: { all: [{ flag: 'concluded' }], hint: 'Susun kronologi, hadapi Arthur, lalu tentukan kesimpulan.' }
};
export const BGM_CHAIN = {
  0: ['bgm_explore'], 1: ['bgm_explore'], 2: ['bgm_interrogation'], 3: ['bgm_explore', 'bgm_horror'], 4: ['bgm_secret'],
  5: ['bgm_secret', 'bgm_horror'], 6: ['bgm_interrogation'], 7: ['bgm_horror', 'bgm_reveal'], 8: ['bgm_reveal', 'bgm_ending']
};

// ---------- Detective Board ----------
export const SUPPORTS = [
  { a: 'ev_footprints', b: 'ev_fresh_mound', why: 'Jejak sepatu mengarah ke tanah yang baru digali.' },
  { a: 'ev_cctv_2145', b: 'ev_footprints', why: 'Dua orang di rekaman CCTV, dua pasang jejak di tanah.' },
  { a: 'ev_muddy_shoes', b: 'ev_fresh_mound', why: 'Tanah di sepatu Victor sama dengan tanah halaman belakang.' },
  { a: 'ev_wet_jacket', b: 'ev_muddy_shoes', why: 'Jaket besar yang lembap dan sepatu bertanah: Victor memang keluar malam itu.' },
  { a: 'ev_medical_record', b: 'ev_hospital_crate', why: 'Berkas Pasien 113 berasal dari peti arsip rumah sakit jiwa.' },
  { a: 'ev_diploma', b: 'ev_medical_record', why: 'Arthur adalah Kepala Observasi — dialah dokter pengamat di berkas itu.' },
  { a: 'ev_observation_wall', b: 'ev_peephole_113', why: 'Dinding foto dan lubang intip: 113 adalah ruang observasi.' },
  { a: 'ev_observation_notes', b: 'ev_hidden_notes', why: 'Catatan Arthur dan catatan tersembunyi saling mengonfirmasi pengawasan bertahun-tahun.' },
  { a: 'ev_elena_photos', b: 'ev_elena_camera', why: 'Elena memotret para penghuni dari sudut tersembunyi: ia sedang menyelidiki.' },
  { a: 'ev_scarf_elena', b: 'ev_empty_hook', why: 'Syal Elena ada di kamar 113, padahal kaitnya di 105 kosong. Seseorang membawanya.' },
  { a: 'ev_hidden_candle', b: 'ev_hidden_notes', why: 'Lilin masih hangat: seseorang tinggal di balik dinding.' },
  { a: 'ev_two_cups', b: 'ev_hidden_candle', why: 'Dua cangkir teh di kamar Evelyn, lilin hangat di balik dinding: Evelyn melayani seseorang.' },
  { a: 'ev_door_105', b: 'ev_key_missing', why: 'Lantai depan 105 disapu dan kuncinya hilang: ada yang menghapus jejak.' },
  { a: 'ev_register_no113', b: 'ev_notice_113', why: '113 dihapus dari daftar dan dilarang didekati: sengaja disembunyikan.' },
  { a: 'ev_marcus_tally', b: 'ev_marcus_parole', why: 'Goresan hitungan adalah hari-hari Marcus di penjara, bukan petunjuk kasus.' }
];
export const KEY_EVIDENCE = ['ev_observation_wall', 'ev_observation_notes', 'ev_hidden_notes', 'ev_archives_stolen', 'ev_elena_photos', 'ev_two_cups', 'ev_diploma', 'ev_medical_record', 'ev_peephole_113'];

export const VERDICTS = {
  co_victor_night: { who: 'victor', name: 'Victor Hale', q: 'Victor berkata ia tidak keluar kamar, padahal rekaman dan sepatunya menunjukkan sebaliknya. Ia sengaja berbohong, atau ingatannya yang keliru?', correct: 'mistaken', explain: 'Victor memang mabuk berat dan ingatannya berlubang; ia mengakui keluar "cari udara". Itu ingatan yang keliru, bukan kebohongan yang disengaja.' },
  co_daniel_footage: { who: 'daniel', name: 'Daniel Price', q: 'Daniel menyangkal menyentuh rekaman, padahal log menunjukkan penghapusan manual. Berbohong, atau ingatan keliru?', correct: 'lie', explain: 'Daniel menghapus empat menit rekaman atas permintaan seseorang. Itu penghapusan yang disengaja.' }
};

// ---------- timeline ----------
export const TIMELINE = [
  { ev: 'ev_clock_2130', time: '21.30', text: 'Elena terakhir terlihat; jam lobi berhenti' },
  { ev: 'ev_cctv_2145', time: '21.45', text: 'Dua orang keluar lewat pintu belakang (CCTV)' },
  { ev: 'ev_broken_watch_time', time: '21.47', text: 'Jam tangan retak di halaman' },
  { ev: 'ev_fresh_mound', time: 'Larut', text: 'Tanah baru digali; jejak menuju pagar' },
  { ev: 'ev_door_105', time: 'Pagi', text: 'Lantai depan 105 disapu; kunci hilang' }
];

// ---------- konfrontasi final dengan Arthur ----------
export const FINAL = [
  { say: 'Kau tak punya apa pun yang membuktikan saya mengawasi mereka. Itu hanya kebiasaan seorang tua yang pelupa.', accept: ['ev_observation_wall', 'ev_observation_notes', 'ev_peephole_113', 'ev_archives_stolen'], ok: 'Dinding foto itu... benang itu... Baiklah. Sepuluh tahun pertama hanya untuk memahami mereka. Setelah itu, kebiasaan. Mereka tak pernah tahu — dan tak pernah terluka.', bad: 'Itu tidak membuktikan apa pun. Kau mengada-ada.' },
  { say: 'Saya seorang dokter. Saya menolong orang, bukan mengintai mereka.', accept: ['ev_diploma', 'ev_medical_record', 'ev_hospital_crate'], ok: 'Pasien 113... Aku tak pernah selesai mengamatinya. Jadi aku mencari pasien yang baru. Orang-orang di gedung ini. Mereka bahkan tak tahu mereka pasienku.', bad: 'Surat itu tidak ada hubungannya dengan saya.' },
  { say: 'Elena sendiri yang pergi. Saya tidak menyentuhnya, sumpah demi apa pun.', accept: ['ev_elena_photos', 'ev_elena_camera', 'ev_hidden_notes', 'ev_two_cups', 'ev_hidden_candle'], ok: 'Anak itu... memotretku yang memotret mereka. Aku membiarkannya. Aku tak tahu ke mana ia pergi — sungguh. Aku hanya tahu: ia tidak mati. Aku masih menemukan lilin hangat di tempat yang tak seharusnya.', bad: 'Aku tidak mengerti maksudmu.' }
];
export const Q1 = [
  { id: 'arthur', t: 'Arthur Whitmore — ia mengawasi seluruh penghuni lewat kamar 113.' },
  { id: 'victor', t: 'Victor Hale — ia mengintai dan menyakiti Elena.' },
  { id: 'marcus', t: 'Marcus Reed — masa lalunya kembali menghantui.' },
  { id: 'daniel', t: 'Daniel Price — ia mengendalikan rekaman dan semua orang.' },
  { id: 'evelyn', t: 'Evelyn Cross — ia yang mengintai dari balik pintu.' }
];
export const Q2 = [
  { id: 'killed', t: 'Elena dibunuh dan dikubur di halaman belakang.' },
  { id: 'unknown', t: 'Elena kabur sendirian malam itu dan tak ada yang tahu ke mana.' },
  { id: 'hidden', t: 'Elena menyembunyikan diri, dibantu Evelyn, setelah menemukan ruang observasi.' }
];

export function computeEnding(q1, q2, s = S) {
  if (q1 !== 'arthur' || q2 === 'killed') return 'end_wrong_conclusion';
  if (q2 !== 'hidden') return 'end_closed_case';
  const proof = KEY_EVIDENCE.filter(e => s.ev.includes(e)).length;
  const rec = s.ev.includes('ev_recording_113');
  if (!(rec && proof >= 5 && s.flags.box_open)) return 'end_unseen_witness';
  const secret = s.ev.includes('ev_old_photo_basement') && s.items.includes('item_photo_complete') && s.co.solved.length >= 6 &&
    s.flags.safe_open && s.ev.includes('ev_elena_camera') && s.ev.includes('ev_vacant_scratches');
  return secret ? 'end_eyes_never_close' : 'end_truth_revealed';
}

// ---------- dokumen yang bisa dibaca ----------
export const DOCS = {
  item_medical_record: {
    title: 'Berkas Observasi — Pasien 113',
    lines: ['RUMAH SAKIT JIWA ST. VERA', 'BERKAS OBSERVASI — PASIEN NO. 113', 'Pasien: [[██████████]]', 'Dokter pengamat: A. Whitmore, Kepala Observasi', 'Metode: pengamatan terus-menerus melalui celah dinding. Pasien tidak boleh tahu dirinya diamati.', 'Penanda fase (urutan WAJIB): Fase I pupil BULAT · Fase II pupil SILANG · Fase III pupil CELAH · Fase IV pupil SEGITIGA.', 'Catatan margin: "Mata yang mengawasi tidak boleh menutup."']
  },
  item_code_paper: { title: 'Kertas Kode', lines: ['Angka dicoret-coret berulang kali:', '4 · ? · 7', 'Kolom tengah dicoret hingga sobek.'] },
  item_arthur_notebook: { title: 'Buku Catatan Arthur', lines: ['Penghuni mana yang paling kuingat? Selalu yang bernomor satu.', 'Penghuni 101: di pintu pukul 21 setiap malam.', 'Kolom tengah kombinasi: angka itu — "nomor satu".', 'Simbol mata pupil BULAT dicap di sampul.'] },
  item_maintenance_note: { title: 'Catatan Perawatan Gedung', lines: ['Atap lobi: bocor — tambal.', 'Boiler basement: awasi tekanan.', 'Dinding antara 105 dan 113: JANGAN DIBUKA.', 'Jam kecil di balik lemari 105: macet. Bila perlu disetel, samakan dengan jam tangan yang berhenti pada malam itu.'] },
  item_room_register: { title: 'Buku Daftar Penghuni', lines: ['Kamar 101–112 terisi rapi dengan tulisan tangan.', 'Kamar 113 tidak ada dalam daftar.', 'Kamar 105 dicoret tebal.'] },
  item_broken_watch: { title: 'Jam Tangan Retak', lines: ['Kaca retak. Jarum berhenti pukul 21.47.', 'Di balik penutup ada ukiran "E.V."'] },
  item_photo_complete: { title: 'Foto Lengkap', lines: ['Arthur muda berdiri bersama seorang perempuan di depan gedung rumah sakit.', 'Wajah perempuan itu terlalu mirip seseorang yang Anda cari.'] }
};

export const CHAR_FILES = {
  arthur: { name: 'Arthur Whitmore', role: 'Pemilik Ashwood · 76 th', portrait: 'portrait_arthur_neutral', lines: [
    [null, 'Ramah, tetapi tahu terlalu banyak tentang penghuninya. Selalu mencatat di buku kecil.'],
    [{ ev: ['ev_diploma'] }, 'Dulu Kepala Observasi di sebuah rumah sakit jiwa.'],
    [{ co: 'co_arthur_elena' }, 'Berbohong tentang Elena: ia mengenalnya.'],
    [{ co: 'co_arthur_113' }, 'Mengakui 113 sebagai "ruang catatan".'],
    [{ ev: ['ev_old_photo_basement'] }, 'Ada foto lama dirinya bersama seseorang yang wajahnya sama dengan Elena.']] },
  victor: { name: 'Victor Hale', role: 'Penyewa 103 · 48 th', portrait: 'portrait_victor_neutral', lines: [
    [null, 'Mantan pekerja konstruksi; sering mabuk. Mengaku mendengar suara perempuan dari lantai atas.'],
    [{ flag: 'victor_drawer' }, 'Kehilangan putrinya. Minumnya bermula dari sana.'],
    [{ co: 'co_victor_night' }, 'Keluar ke halaman malam itu; ingatannya berlubang.']] },
  marcus: { name: 'Marcus Reed', role: 'Penyewa 104 · 41 th', portrait: 'portrait_marcus_neutral', lines: [
    [null, 'Mantan narapidana. Tertutup, selalu mengunci pintu.'],
    [{ ev: ['ev_marcus_parole'] }, 'Bebas bersyarat. Hidupnya ingin tenang.'],
    [{ flag: 'marcus_footlocker' }, 'Menyimpan kenangan anaknya — tak terkait Elena.']] },
  evelyn: { name: 'Evelyn Cross', role: 'Penyewa 101 · 63 th', portrait: 'portrait_evelyn_neutral', lines: [
    [null, 'Belasan tahun di gedung ini. Mengamati koridor lewat lubang pintu.'],
    [{ ev: ['ev_two_cups'] }, 'Dua cangkir teh: satu masih hangat.'],
    [{ flag: 'evelyn_admits' }, 'Mengaku: Elena aman. Elena memintanya diam.']] },
  daniel: { name: 'Daniel Price', role: 'Penyewa 102 · 29 th', portrait: 'portrait_daniel_neutral', lines: [
    [null, 'Teknisi komputer, penyendiri. Punya rekaman CCTV pribadi.'],
    [{ co: 'co_daniel_footage' }, 'Menghapus empat menit rekaman atas permintaan seseorang.'],
    [{ flag: 'daniel_drawer' }, 'Menyimpan kunci 105 untuk Arthur.']] },
  elena: { name: 'Elena Voss', role: 'Orang hilang · 23 th', portrait: 'portrait_elena_neutral', lines: [
    [null, 'Dilaporkan hilang. Terakhir terlihat sekitar Ashwood Residence pukul 21.30.'],
    [{ ev: ['ev_elena_photos'] }, 'Memotret penghuni dari sudut tersembunyi: ia sedang menyelidiki.'],
    [{ ev: ['ev_hidden_notes'] }, 'Bersembunyi di balik dinding; catatannya menyingkap pengawasan Arthur.']] }
};

export const PROLOG = [
  'Laporan orang hilang: Elena Voss, 23 tahun. Terakhir terlihat di sekitar Ashwood Residence, sebuah apartemen tua di kawasan kota yang mulai ditinggalkan.',
  'Dua hari lalu, sebuah pesan tanpa nama masuk ke ponsel Anda: "Datanglah ke Ashwood. Lihat kamar 113." Nomor pengirimnya tak bisa dilacak.',
  'Anda tiba larut malam. Dari jendela lantai dua, satu jendela dipapani — dan seperti ada cahaya cyan samar di baliknya.',
  'Tidak semua yang terlihat menyeramkan adalah hantu. Tidak semua orang yang tampak baik tidak bersalah. Masuklah.'
];
export const TUTORIAL = [
  'Ketuk objek di ruangan untuk memeriksanya. Tombol ◎ di kanan bawah menampilkan semua area ketuk.',
  'Ikon di bilah atas: Peta, Inventory, Notebook, Papan Bukti, Berkas Karakter, Pengaturan.',
  'Bukti masuk otomatis ke Notebook dan Papan Bukti. Hubungkan yang bertentangan dengan penanda merah.'
];
