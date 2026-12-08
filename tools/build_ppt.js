// Membuat PPT UAS 10 slide dari output/metrics.json (angka sama dengan INSIGHT_REGISTER.md)
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
let applyTheme = null; try { ({ applyTheme } = require("/mnt/skills/public/pptx/scripts/apply_theme.js")); } catch (e) { /* opsional */ }

const ROOT = path.resolve(__dirname, "..");
const M = JSON.parse(fs.readFileSync(path.join(ROOT, "output/metrics.json"), "utf8"));
const { kpi: k, i1, i2, i3, i4, i5, finansial: fn } = M;
const JT = (v) => `Rp${R(v / 1e6)} juta`;

const R = (x, n = 1) => Number(x).toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });
const F = (x) => Math.round(x).toLocaleString("de-DE");
const CH = (f) => path.join(ROOT, "output/charts", f);

const THEME = {
  name: "Galon AZ-39",
  headFontFace: "Arial",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "0E1B36", lt1: "FFFFFF", dk2: "0E1B36", lt2: "F2F5FA",
    accent1: "2F5FA7", accent2: "FF6B35", accent3: "1BA39C", accent4: "7A5AC8",
    accent5: "5B8BD0", accent6: "C3CAD6", hlink: "2F5FA7", folHlink: "7A5AC8",
  },
};
const HX = { navy: "0E1B36", az: "2F5FA7", vit: "1BA39C", cleo: "7A5AC8", air: "5B8BD0", oranye: "FF6B35",
  abu: "C3CAD6", teks: "0E1B36", teks2: "5A6478", grid: "DDE3EC", latar: "F2F5FA", oranyeMuda: "FFF1EB" };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.author = "Muhammad Azriel Akbar";
pres.title = "Perputaran Galon Pelanggan Depo Air Isi Ulang AZ-39";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "GELAP",
  background: { color: HX.navy },
  objects: [],
  slideNumber: { x: 12.6, y: 7.0, w: 0.5, h: 0.3, color: "BCD0EC", fontSize: 10 },
});
pres.defineSlideMaster({
  title: "ISI",
  background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 9.6, h: 0.65, fontSize: 28, bold: true,
      color: HX.navy, fontFace: "Arial", valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Perputaran Galon Depo AZ-39  |  UAS Visualisasi Data", options: { x: 0.6, y: 7.0, w: 8, h: 0.3,
      fontSize: 10, color: HX.teks2, margin: 0 } } },
  ],
  slideNumber: { x: 12.6, y: 7.0, w: 0.5, h: 0.3, color: HX.teks2, fontSize: 10 },
});

const kartu = (s, x, y, w, h, opt = {}) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: opt.fill || "FFFFFF" },
    line: { color: opt.line || HX.grid, width: opt.lw || 1 }, objectName: opt.name });
const teks = (s, t, o) => s.addText(t, Object.assign({ isTextBox: true, margin: 0, fontFace: "Calibri", color: HX.teks, valign: "top" }, o));
// gaya referensi: label tahap di kanan atas dan satu baris keterangan di bawah judul
const kepala = (s, tahap, sub) => {
  teks(s, tahap, { x: 9.0, y: 0.5, w: 3.7, h: 0.3, fontSize: 10, bold: true, color: HX.teks2, align: "right", charSpacing: 1 });
  teks(s, sub, { x: 0.6, y: 1.05, w: 11.5, h: 0.35, fontSize: 14, color: HX.teks2 });
};
// lingkaran bernomor sebagai pengganti ikon
const bulat = (s, x, y, d, warna, isi, fs = 18) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: warna }, line: { color: "FFFFFF", width: 3 },
    shadow: { type: "outer", blur: 6, offset: 2, angle: 90, color: "000000", opacity: 0.18 } });
  teks(s, isi, { x, y, w: d, h: d, fontSize: fs, bold: true, color: "FFFFFF", align: "center", valign: "middle", fontFace: "Arial" });
};
const bayang = { type: "outer", blur: 8, offset: 2, angle: 90, color: "000000", opacity: 0.08 };
const kartuB = (s, x, y, w, h, opt = {}) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: opt.fill || "FFFFFF" },
    line: { color: opt.line || HX.grid, width: 1 }, shadow: bayang, objectName: opt.name });

// ================= 1. Judul =================
pres.addSection({ title: "Pembuka" });
let s = pres.addSlide({ masterName: "GELAP", sectionTitle: "Pembuka" });
teks(s, "UAS Visualisasi Data 2026", { x: 0.7, y: 0.6, w: 8, h: 0.4, fontSize: 16, color: "BCD0EC", bold: true });
teks(s, "Perputaran Galon Pelanggan Depo Air Isi Ulang AZ-39", { x: 0.7, y: 1.2, w: 7.4, h: 2.2, fontSize: 40, bold: true,
  color: "FFFFFF", fontFace: "Arial" });
teks(s, "Ke mana galon depo pergi, dan kapan galon itu tidak kembali?", { x: 0.7, y: 3.5, w: 7.2, h: 0.5, fontSize: 18,
  color: "D6E7F5", italic: true });
teks(s, [
  { text: "Muhammad Azriel Akbar", options: { bold: true, color: "FFFFFF", fontSize: 20, breakLine: true } },
  { text: "NIM 2410817110011", options: { color: "D6E7F5", fontSize: 16, breakLine: true } },
  { text: "Teknologi Informasi, Fakultas Teknik", options: { color: "D6E7F5", fontSize: 16 } },
], { x: 0.7, y: 5.3, w: 7, h: 1.2 });
teks(s, F(k.galon_belum_kembali), { x: 8.6, y: 1.5, w: 4.2, h: 1.6, fontSize: 96, bold: true, color: HX.oranye, fontFace: "Arial", align: "right" });
teks(s, "galon belum kembali ke depo", { x: 8.6, y: 3.1, w: 4.2, h: 0.4, fontSize: 18, color: "FFFFFF", align: "right" });
teks(s, `dari ${F(k.total_galon)} galon terjual dalam ${F(k.total_pesanan)} transaksi, 20 Februari sampai 3 April 2025`,
  { x: 8.6, y: 3.6, w: 4.2, h: 0.8, fontSize: 14, color: "BCD0EC", align: "right" });
s.addNotes("Perkenalan diri, judul project. Buka dengan angka 674: dari 2.285 galon yang terjual, 674 belum kembali ke depo. Presentasi ini menjelaskan dari mana galon yang tidak kembali itu berasal dan apa yang bisa dilakukan.");

// ================= 2. Background, Problem, Urgensi =================
pres.addSection({ title: "Latar belakang" });
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Latar belakang" });
s.addText("Background, Problem & Urgensi", { placeholder: "title" });
kepala(s, "TAHAP 02 / LATAR BELAKANG", "Galon depo keluar tanpa catatan, jadi pemilik tidak tahu galonnya ada di siapa.");
const alur2 = [
  ["Problem", "Depo mencatat pesanan di buku manual. Galon pinjaman ke pelanggan tidak punya catatan, jadi pemilik tidak tahu siapa memegang galon depo dan berapa banyak.",
   HX.navy, "E8EDF5", "Akar masalah", ["Buku manual", "Tanpa catatan pinjaman", "Galon tidak terpantau"]],
  ["Impact", `Galon depo hilang tanpa terdeteksi. ${F(k.galon_dipinjamkan)} galon keluar sebagai pinjaman, dan sebagian besar belum kembali.`,
   HX.oranye, HX.oranyeMuda, "Dampak pada data", [`${F(k.galon_belum_kembali)} galon belum kembali`, `${R(k.pct_belum_kembali)}% dari ${F(k.total_galon)} galon`, `senilai ${JT(fn.nilai_blm)}`]],
  ["Kebutuhan Analisis", "Perlu tahu dari transaksi apa, hari apa, pelanggan siapa, dan saat dilayani siapa galon paling sering tidak kembali.",
   HX.az, "E6EEF8", "Yang dicari", ["Jenis transaksi dan hari", "Pelanggan dan karyawan", "Tindakan yang tepat sasaran"]],
];
alur2.forEach(([judul, isi, warna, muda, label, poin], i) => {
  const x = 0.6 + i * 4.15;
  kartuB(s, x, 1.65, 3.75, 4.95, { name: `kartu_${judul}` });
  teks(s, `BAGIAN 0${i + 1}`, { x: x + 1.25, y: 1.92, w: 2.3, h: 0.25, fontSize: 10, bold: true, color: HX.teks2, charSpacing: 1 });
  teks(s, judul, { x: x + 1.25, y: 2.15, w: 2.4, h: 0.75, fontSize: judul.length > 12 ? 17 : 20, bold: true, color: warna, fontFace: "Arial" });
  bulat(s, x + 0.3, 1.9, 0.75, warna, String(i + 1), 22);
  teks(s, isi, { x: x + 0.3, y: 3.0, w: 3.15, h: 1.55, fontSize: 14, color: HX.teks, lineSpacingMultiple: 1.05 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.3, y: 4.6, w: 3.15, h: 1.75, rectRadius: 0.08, fill: { color: muda }, line: { color: muda } });
  teks(s, label, { x: x + 0.5, y: 4.72, w: 2.8, h: 0.3, fontSize: 12, bold: true, color: warna });
  teks(s, poin.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < poin.length - 1 } })),
    { x: x + 0.5, y: 5.05, w: 2.85, h: 1.2, fontSize: 13, color: HX.teks, paraSpaceAfter: 3 });
  if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 3.82, y: 3.85, w: 0.28, h: 0.4, fill: { color: HX.abu }, line: { color: HX.abu } });
});
s.addNotes("Gunakan alur Problem, Impact, Kebutuhan Analisis. Tekankan bahwa masalahnya bukan penjualan, tetapi aset galon yang tidak terpantau.");

// ================= 3. Tujuan & Pertanyaan Analitik =================
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Latar belakang" });
s.addText("Tujuan & Pertanyaan Analitik", { placeholder: "title" });
kepala(s, "TAHAP 03 / TUJUAN", "Satu tujuan dipecah menjadi lima pertanyaan, dan setiap pertanyaan dijawab satu insight.");
// tujuan sebagai pita di atas, lalu lima pin bernomor yang tersambung satu garis
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.6, w: 12.1, h: 0.95, rectRadius: 0.1, fill: { color: HX.navy }, line: { color: HX.navy } });
teks(s, [{ text: "Tujuan  ", options: { bold: true, color: HX.oranye } },
  { text: "Memetakan perputaran galon depo dari 1.000 transaksi agar pemilik tahu di mana galon tidak kembali dan tindakan apa yang paling berdampak.", options: { color: "FFFFFF" } }],
  { x: 0.9, y: 1.6, w: 11.6, h: 0.95, fontSize: 16, valign: "middle" });
const tanya = [
  ["Q1", "Kontribusi", "Jenis transaksi apa yang paling banyak menyumbang galon belum kembali?", HX.oranye],
  ["Q2", "Tren", "Bagaimana tren galon dan omzet, serta komposisi AZ, VIT, CLEO dari waktu ke waktu?", HX.az],
  ["Q3", "Anomali", "Apakah ada hari tertentu dengan galon belum kembali yang tidak wajar?", HX.oranye],
  ["Q4", "Konsentrasi", "Seberapa terkumpul pembelian dan galon belum kembali pada pelanggan tertentu?", HX.az],
  ["Q5", "Gap SOP", "Apakah tingkat galon belum kembali berbeda antarkaryawan?", HX.oranye],
];
s.addShape(pres.shapes.LINE, { x: 1.85, y: 3.55, w: 9.6, h: 0, line: { color: HX.abu, width: 2.5, dashType: "dash" } });
tanya.forEach(([q, judul, isi, warna], i) => {
  const cx = 1.85 + i * 2.4;
  bulat(s, cx - 0.5, 3.05, 1.0, warna, q, 20);
  s.addShape(pres.shapes.LINE, { x: cx, y: 4.05, w: 0, h: 0.35, line: { color: warna, width: 2 } });
  kartuB(s, cx - 1.1, 4.4, 2.2, 2.25, { name: `pertanyaan_${q}` });
  teks(s, judul, { x: cx - 0.95, y: 4.55, w: 1.9, h: 0.35, fontSize: 15, bold: true, color: warna, align: "center", fontFace: "Arial" });
  teks(s, isi, { x: cx - 0.95, y: 4.95, w: 1.9, h: 1.25, fontSize: 12, color: HX.teks, align: "center" });
  teks(s, `Insight ${i + 1}`, { x: cx - 0.95, y: 6.25, w: 1.9, h: 0.3, fontSize: 11, bold: true, color: HX.teks2, align: "center" });
});
s.addNotes("Lima pertanyaan analitik ini adalah lanjutan tujuan di laporan UTS (tren, distribusi, pola peminjaman, frekuensi pelanggan), dipertajam menjadi pertanyaan yang bisa dijawab dengan angka.");

// ================= 4. Dataset =================
pres.addSection({ title: "Data" });
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Data" });
s.addText("Dataset", { placeholder: "title" });
const fakta = [["Sumber", "Buku transaksi manual depo, dicatat pegawai dan pemilik"], ["Jumlah", `${F(k.total_pesanan)} record, 9 variabel`],
  ["Periode", `20 Feb sampai 3 Apr 2025 (${k.jumlah_hari} hari)`], ["Pelanggan", `${k.pelanggan_terdaftar} pelanggan terdaftar + ${k.transaksi_nn} transaksi pembeli sekali (NN)`],
  ["Kondisi data", "Tanpa sel kosong dan duplikat, identitas pelanggan dan karyawan sudah dianonimkan"]];
kepala(s, "TAHAP 04 / DATASET", `${F(k.total_pesanan)} transaksi dari buku catatan depo selama ${k.jumlah_hari} hari.`);
fakta.forEach(([a, b], i) => {
  const y = 1.6 + i * 1.0, warna = [HX.navy, HX.az, HX.vit, HX.cleo, HX.oranye][i];
  kartuB(s, 0.6, y, 4.4, 0.85, { name: `fakta_${i + 1}` });
  s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: y + 0.12, w: 0.08, h: 0.61, fill: { color: warna }, line: { color: warna } });
  teks(s, a, { x: 0.85, y: y + 0.08, w: 4.0, h: 0.28, fontSize: 11, color: warna, bold: true });
  teks(s, b, { x: 0.85, y: y + 0.35, w: 4.05, h: 0.45, fontSize: 13, color: HX.teks });
});
const hdr = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HX.navy }, fontSize: 13 } });
const atribut = [
  ["id_pesanan", "Nomor unik transaksi (teks 4 digit)"], ["tanggal_pesanan", "Tanggal transaksi"],
  ["kode_pelanggan", "Kode anonim pelanggan (C001 dst., NN = pembeli sekali)"], ["jenis_galon", "AZ, VIT, atau CLEO"],
  ["jumlah_galon_dipesan", "Galon terisi yang dibeli"], ["galon_dipakai", "Galon pinjaman depo ke pelanggan"],
  ["galon_kembali", "Galon kosong yang dikembalikan"], ["total_harga", "Nilai transaksi (Rp)"],
  ["kode_karyawan", "Kode anonim karyawan (K01, K02, K03)"],
];
s.addTable([[hdr("Atribut"), hdr("Keterangan")], ...atribut.map(([a, b], i) => [
  { text: a, options: { fontFace: "Calibri", bold: true, color: HX.navy, fill: { color: i % 2 ? HX.latar : "FFFFFF" } } },
  { text: b, options: { color: HX.teks, fill: { color: i % 2 ? HX.latar : "FFFFFF" } } }])],
  { x: 5.3, y: 1.6, w: 7.4, colW: [2.5, 4.9], fontSize: 13, fontFace: "Calibri", border: { type: "solid", color: HX.grid, pt: 0.75 }, rowH: 0.48, valign: "middle" });
s.addNotes("Dataset sama dengan laporan UTS, diperluas dari 482 menjadi 1.000 record. Sebut K01 dan K02 bergantian sampai 24 Maret, mulai 25 Maret K03 bekerja sendiri.");

// ================= 5. Data Processing & KPI =================
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Data" });
s.addText("Data Processing & KPI", { placeholder: "title" });
const tahap = [
  ["Raw", "dataset_raw.csv\n1.000 baris, 9 kolom"],
  ["Cleaning", "Cek kosong, duplikat, 12 aturan data, rename kode_karyawan, id 4 digit, datetime"],
  ["Processing", "11 kolom turunan: minggu, hari, paruh, status pelanggan, pinjam galon, selisih galon"],
  ["KPI", "5 KPI + angka insight otomatis ke INSIGHT_REGISTER.md"],
  ["Visualization", "Dashboard Streamlit + Plotly, grafik laporan, PPT, poster"],
];
kepala(s, "TAHAP 05 / PENGOLAHAN DATA", "Alur dari data mentah sampai visualisasi, dengan 5 KPI sebagai hasil utamanya.");
// rantai lingkaran seperti referensi, keterangan bergantian di atas dan di bawah
const warnaTahap = [HX.teks2, HX.az, HX.vit, HX.oranye, HX.cleo];
s.addShape(pres.shapes.LINE, { x: 1.4, y: 2.9, w: 10.5, h: 0, line: { color: HX.grid, width: 6 } });
tahap.forEach(([j, isi], i) => {
  const cx = 1.65 + i * 2.5, atas = i % 2 === 0;
  s.addShape(pres.shapes.OVAL, { x: cx - 0.62, y: 2.28, w: 1.24, h: 1.24, fill: { color: "FFFFFF" }, line: { color: warnaTahap[i], width: 5 }, shadow: bayang });
  teks(s, j, { x: cx - 0.62, y: 2.28, w: 1.24, h: 1.24, fontSize: j.length > 9 ? 11 : 13, bold: true, color: warnaTahap[i], align: "center", valign: "middle", fontFace: "Arial" });
  const ky = atas ? 1.45 : 3.62;
  s.addShape(pres.shapes.LINE, { x: cx, y: atas ? 2.08 : 3.52, w: 0, h: 0.15, line: { color: warnaTahap[i], width: 1.5 } });
  teks(s, isi, { x: cx - 1.15, y: atas ? ky : ky + 0.05, w: 2.3, h: 0.62, fontSize: 10.5, color: HX.teks, align: "center", valign: atas ? "bottom" : "top" });
});
// menyamakan posisi kartu KPI dengan rantai di atas
const KPI_Y = 4.55;
const kpis = [
  [F(k.total_pesanan), "Total Pesanan", "transaksi"], [F(k.total_galon), "Total Galon Terjual", "galon"],
  [R(k.rata_galon_per_transaksi, 2), "Rata-rata Galon per Transaksi", "galon"],
  [`${R(k.pct_belum_kembali)}%`, "Persentase Galon Belum Kembali", `${F(k.galon_belum_kembali)} galon`],
  [F(k.galon_dipinjamkan), "Galon Dipinjamkan Depo", "galon"],
];
kpis.forEach(([v, l, sat], i) => {
  const x = 0.6 + i * 2.45, alert = i === 3;
  kartuB(s, x, KPI_Y, 2.25, 1.6, { fill: alert ? HX.oranye : "FFFFFF", line: alert ? HX.oranye : HX.grid, name: `kpi_${i + 1}` });
  s.addShape(pres.shapes.RECTANGLE, { x: x + 0.2, y: KPI_Y + 1.42, w: 1.85, h: 0.05, fill: { color: alert ? HX.navy : HX.az }, line: { color: alert ? HX.navy : HX.az } });
  teks(s, v, { x: x + 0.2, y: KPI_Y + 0.12, w: 1.95, h: 0.6, fontSize: 28, bold: true, color: alert ? "FFFFFF" : HX.navy, fontFace: "Arial" });
  teks(s, l, { x: x + 0.2, y: KPI_Y + 0.72, w: 1.95, h: 0.42, fontSize: 11.5, bold: true, color: alert ? "FFFFFF" : HX.teks });
  teks(s, sat, { x: x + 0.2, y: KPI_Y + 1.12, w: 1.95, h: 0.25, fontSize: 10.5, color: alert ? "FFF1EB" : HX.teks2 });
});
teks(s, "Galon belum kembali per transaksi = galon dipesan dikurangi galon kembali, minimal 0. Kelebihan galon kembali tidak dipakai untuk menutup kekurangan transaksi lain.",
  { x: 0.6, y: 6.3, w: 12.1, h: 0.4, fontSize: 11.5, color: HX.teks2, italic: true });
s.addNotes(`Jelaskan alur dari data mentah sampai visualisasi. Definisi KPI 4: kelebihan galon kembali (${k.transaksi_lebih_kembali} transaksi, ${k.galon_lebih_kembali} galon) tidak dipakai untuk menutup kekurangan transaksi lain, supaya galon yang tidak kembali tidak tersembunyi.`);

// ================= 6. Rancangan Visualisasi =================
pres.addSection({ title: "Visualisasi" });
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Visualisasi" });
s.addText("Rancangan Visualisasi", { placeholder: "title" });
kepala(s, "TAHAP 06 / RANCANGAN", "Setiap chart dipilih sesuai pertanyaan yang ingin dijawab.");
const rancang = [
  ["Stacked bar 100%", "Kontribusi pinjam galon", "membandingkan porsi transaksi dengan porsi galon belum kembali"],
  ["Line chart", "Tren harian", "melihat naik turun per hari, Sabtu ditandai lingkaran"],
  ["Stacked bar 100%", "Jenis galon per minggu", "pergeseran komposisi AZ, VIT, CLEO terlihat jelas"],
  ["Bar chart", "% per hari dan per karyawan", "perbandingan antarkategori, satu batang disorot oranye"],
  ["Treemap", "Peta pelanggan", "visualisasi tidak biasa: luas = frekuensi, warna = galon belum kembali"],
  ["Bar horizontal", "10 pelanggan teratas", "pelengkap treemap, urut terbesar"],
  ["Histogram", "Jumlah galon per transaksi", "melihat sebaran ukuran pesanan"],
];
s.addTable([[hdr("Chart"), hdr("Untuk"), hdr("Alasan")], ...rancang.map((r, i) => r.map((t, j) => ({ text: t,
  options: { bold: j === 0, color: j === 0 ? HX.navy : HX.teks, fill: { color: i % 2 ? HX.latar : "FFFFFF" } } })))],
  { x: 0.6, y: 1.6, w: 6.6, colW: [1.7, 1.9, 3.0], fontSize: 12, fontFace: "Calibri", border: { type: "solid", color: HX.grid, pt: 0.75 }, rowH: 0.56, valign: "middle" });
kartuB(s, 7.45, 1.6, 5.3, 3.95, { name: "bingkai_wireframe" });
s.addImage({ path: CH("wireframe_dashboard.png"), x: 7.5, y: 1.65, w: 5.2, h: 3.81, objectName: "wireframe" });
const ataur = [["Atas", "periode dan Filter"], ["Tengah", "KPI dan 5 kartu insight"], ["Bawah", "konteks dan rekomendasi"]];
ataur.forEach(([a, b], i) => {
  const x = 7.45 + i * 1.78;
  bulat(s, x, 5.75, 0.42, [HX.navy, HX.az, HX.oranye][i], String(i + 1), 12);
  teks(s, [{ text: a, options: { bold: true, color: HX.navy, breakLine: true } }, { text: b, options: { color: HX.teks2 } }],
    { x: x + 0.5, y: 5.7, w: 1.25, h: 0.75, fontSize: 11 });
});
s.addNotes("Pie chart dari rencana UTS diganti bar chart karena perbandingan antarkategori lebih mudah dibaca dengan panjang batang. Treemap tetap dipakai sebagai visualisasi tidak biasa untuk memetakan pelanggan inti, tetap, jarang, dan pembeli sekali, dilengkapi bar chart untuk peringkat. Palet AZ, VIT, CLEO sudah diuji aman untuk buta warna.");

// ================= 7. Dashboard Final =================
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Visualisasi" });
s.addText("Dashboard Final", { placeholder: "title" });
kepala(s, "TAHAP 07 / DASHBOARD", "Satu halaman berisi KPI, 5 insight, grafik, dan rekomendasi yang ikut berubah sesuai filter.");
const ssFull = path.join(ROOT, "screenshots/dashboard_full.png");
const ssTop = path.join(ROOT, "screenshots/dashboard_slide.png");
if (fs.existsSync(ssFull)) {
  // kiri: dashboard satu halaman penuh; tengah: bagian atas diperbesar agar terbaca
  kartuB(s, 0.6, 1.6, 2.95, 5.15, { name: "dashboard_penuh_bingkai" });
  s.addImage({ path: ssFull, x: 0.65, y: 1.65, w: 2.85, h: 5.05, sizing: { type: "contain", w: 2.85, h: 5.05 }, objectName: "screenshot_dashboard_penuh" });
  if (fs.existsSync(ssTop)) {
    kartuB(s, 3.75, 1.6, 5.5, 3.4, { name: "bingkai_atas" });
    s.addImage({ path: ssTop, x: 3.78, y: 1.63, w: 5.44, h: 3.34, objectName: "screenshot_dashboard_atas" });
  }
  teks(s, "Kiri: dashboard satu halaman penuh berisi KPI, 5 insight, grafik, dan rekomendasi.\nTengah: bagian KPI dan insight card diperbesar.\nDemo langsung menunjukkan filter dan detail WHAT, WHY, SO WHAT, NOW WHAT.",
    { x: 3.75, y: 5.2, w: 5.5, h: 1.5, fontSize: 12.5, color: HX.teks2 });
} else {
  kartu(s, 0.6, 1.4, 8.6, 5.3, { fill: "FFFFFF", line: HX.oranye, lw: 2, name: "screenshot_dashboard" });
  teks(s, "GANTI DENGAN SCREENSHOT DASHBOARD\n(streamlit run dashboard/app.py, lalu screenshot satu layar penuh)",
    { x: 0.9, y: 3.4, w: 8.0, h: 1.2, fontSize: 18, color: HX.oranye, bold: true, align: "center", valign: "middle" });
}
const komp = [["5 KPI card", "angka berubah sesuai filter"], ["5 insight card", "ringkasan + tombol Detail"],
  ["7 chart interaktif", "hover, zoom, toggle galon/omzet"], ["5 filter", "tanggal, jenis, karyawan, transaksi, status"],
  ["Callout dinamis", "teks insight ikut filter"], ["Rekomendasi + data", "5 aksi, tabel, unduh CSV"]];
komp.forEach(([a, b], i) => {
  const y = 1.6 + i * 0.86;
  kartuB(s, 9.5, y, 3.25, 0.74, { name: `komponen_${i + 1}` });
  teks(s, `0${i + 1}`, { x: 9.62, y, w: 0.55, h: 0.74, fontSize: 18, bold: true, color: i % 2 ? HX.az : HX.oranye, valign: "middle", fontFace: "Arial" });
  teks(s, a, { x: 10.2, y: y + 0.08, w: 2.5, h: 0.3, fontSize: 13, bold: true, color: HX.navy });
  teks(s, b, { x: 10.2, y: y + 0.38, w: 2.5, h: 0.3, fontSize: 10.5, color: HX.teks2 });
});
s.addNotes("DEMO LANGSUNG di slide ini. Urutan demo: 1. tunjukkan KPI dan 5 insight card, 2. filter jenis transaksi = Tukar galon, lihat persentase belum kembali turun ke sekitar 15,7%, 3. pilih karyawan K02 saja lalu K01 saja, 4. toggle komposisi ke Omzet, 5. arahkan kursor ke Sabtu di chart per hari.");

// ================= 8. Key Insights =================
pres.addSection({ title: "Insight" });
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Insight" });
s.addText("Key Insights", { placeholder: "title" });
kepala(s, "TAHAP 08 / INSIGHT", "Lima temuan dari data yang sama, dengan angka utama di setiap kartu.");
// label insight berbentuk pita berwarna, seperti di poster
const pita = (sl, x, y, w, t, warna) => {
  sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.32, rectRadius: 0.06, fill: { color: warna }, line: { color: warna } });
  teks(sl, t, { x: x + 0.12, y, w: w - 0.2, h: 0.32, fontSize: 10.5, bold: true, color: "FFFFFF", valign: "middle", charSpacing: 1 });
};
kartuB(s, 0.6, 1.6, 4.6, 5.15, { name: "insight1" });
pita(s, 0.85, 1.8, 2.55, "INSIGHT 1  KONTRIBUSI", HX.az);
teks(s, [
  { text: `${i1.blm_pinjam}`, options: { color: HX.oranye } }, { text: " + ", options: { color: HX.teks2 } },
  { text: `${i1.blm_tukar}`, options: { color: "D9824A" } },
], { x: 0.85, y: 2.2, w: 4.1, h: 0.85, fontSize: 50, bold: true, fontFace: "Arial", valign: "middle" });
teks(s, `galon: ${R(k.pct_belum_kembali)}% galon belum kembali berasal dari dua masalah, yaitu galon pinjaman dan galon kurang saat tukar. ${R(i1.pct_pinjam_lama)}% galon pinjaman dipinjam pelanggan lama, ${i1.top_peminjam} sampai ${i1.top_peminjam_kali} kali.`,
  { x: 0.85, y: 3.1, w: 4.1, h: 1.0, fontSize: 13.5 });
const nb = i1.blm_pinjam - i1.pinjam_lama;
s.addChart(pres.charts.BAR, [
  { name: "Galon pinjaman / pelanggan lama", labels: ["Belum kembali (674)", "Galon pinjaman (373)"], values: [i1.pct_blm_dari_pinjam, i1.pct_pinjam_lama] },
  { name: "Kurang saat tukar / pelanggan baru", labels: ["Belum kembali (674)", "Galon pinjaman (373)"], values: [i1.pct_blm_dari_tukar, Math.round((100 - i1.pct_pinjam_lama) * 10) / 10] },
], { x: 0.75, y: 4.15, w: 4.3, h: 2.5, barDir: "bar", barGrouping: "percentStacked", chartColors: [HX.oranye, "F6B48A"],
  showValue: true, dataLabelPosition: "ctr", dataLabelFormatCode: '0"%"', dataLabelColor: HX.teks, dataLabelFontSize: 12, dataLabelFontBold: true,
  dataLabelFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt", valAxisHidden: true, catAxisLabelColor: HX.teks, catAxisLabelFontSize: 11,
  valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: true, legendPos: "b", legendFontSize: 10, legendFontFace: "+mn-lt",
  barGapWidthPct: 55, catAxisOrientation: "maxMin" });
// grafik mini: dua seri bertumpuk agar satu batang bisa disorot oranye
const mini = (sl, x, y, w, h, labels, sorot, nilai, opt = {}) => {
  sl.addChart(pres.charts.BAR, [
    { name: "sorot", labels, values: labels.map((l, j) => (l === sorot ? nilai[j] : 0)) },
    { name: "lain", labels, values: labels.map((l, j) => (l === sorot ? 0 : nilai[j])) },
  ], Object.assign({ x, y, w, h, barDir: "col", barGrouping: "stacked", chartColors: [HX.oranye, opt.lain || HX.abu],
    valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
    catAxisLabelColor: HX.teks2, catAxisLabelFontSize: 9, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false, barGapWidthPct: 40 }, opt.extra || {}));
};
const hariS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const kecil = [
  ["INSIGHT 2  TREN", `+${R(i2.chg_galon)}% vs ${R(i2.chg_omzet)}%`, `Galon naik, omzet turun karena porsi VIT dan CLEO turun dari ${R(i2.premium_p1)}% ke ${R(i2.premium_p2)}%.`,
    (sl, x, y) => sl.addChart(pres.charts.BAR, [
      { name: "Paruh 1", labels: ["Galon", "Omzet"], values: [100, 100] },
      { name: "Paruh 2", labels: ["Galon", "Omzet"], values: [100 + i2.chg_galon, 100 + i2.chg_omzet] },
    ], { x, y, w: 3.1, h: 1.05, barDir: "col", barGrouping: "clustered", chartColors: [HX.abu, HX.az], valAxisHidden: true,
      valAxisMinVal: 70, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: true, legendPos: "r", legendFontSize: 9,
      legendFontFace: "+mn-lt", catAxisLabelColor: HX.teks2, catAxisLabelFontSize: 9, catAxisLabelFontFace: "+mn-lt", barGapWidthPct: 50 })],
  ["INSIGHT 3  ANOMALI", `Sabtu ${R(i3.pct_sabtu)}%`, `galon belum kembali, hampir 2x hari lain yang ${R(i3.pct_hari_lain)}%, di ${i3.sabtu_di_atas} dari ${i3.jumlah_sabtu} Sabtu.`,
    (sl, x, y) => mini(sl, x, y, 3.1, 1.05, hariS, "Sab", Object.values(M.chart.per_hari))],
  ["INSIGHT 4  KONSENTRASI", `${R(i4.pct_blm_top10)}%`, `galon belum kembali ditahan 10 pelanggan, atau ${R(i4.pct_pelanggan_top10)}% pelanggan. ${i4.top1_kode} menahan ${i4.top1_blm} galon.`,
    (sl, x, y) => mini(sl, x, y, 3.1, 1.05, i4.top10_blm_kode, i4.top1_kode, i4.top10_blm_nilai, { lain: HX.navy, extra: { catAxisLabelFontSize: 7 } })],
  ["INSIGHT 5  GAP SOP", `K02 ${R(i5.k02)}%`, `vs K01 ${R(i5.k01)}% galon belum kembali saat tukar. K03 sendiri tetap ${R(i5.k03)}%.`,
    (sl, x, y) => mini(sl, x, y, 3.1, 1.05, ["K01", "K02", "K03"], "K02", [i5.k01, i5.k02, i5.k03])],
];
kecil.forEach(([tag, big, isi, grafik], i) => {
  const x = 5.5 + (i % 2) * 3.65, y = 1.6 + Math.floor(i / 2) * 2.6;
  kartuB(s, x, y, 3.45, 2.5, { name: `insight${i + 2}` });
  pita(s, x + 0.2, y + 0.15, i === 2 ? 2.35 : 1.95, tag, [HX.az, HX.oranye, HX.oranye, HX.az][i]);
  teks(s, big, { x: x + 0.2, y: y + 0.5, w: 3.05, h: 0.4, fontSize: 20, bold: true, color: HX.navy, fontFace: "Arial", valign: "middle" });
  grafik(s, x + 0.15, y + 0.92);
  teks(s, isi, { x: x + 0.2, y: y + 1.97, w: 3.05, h: 0.5, fontSize: 10.5 });
});
s.addNotes("Bacakan dengan pola WHAT, WHY singkat. Insight 1 jadi pembuka: angka 29,5% sebenarnya dua masalah berbeda, yaitu galon pinjaman yang 85% justru dipinjam pelanggan lama yang meminjam berulang, dan kekurangan galon kosong saat tukar. Karena masalahnya beda, solusinya juga beda. Insight 2: penurunan VIT/CLEO bertepatan dengan Ramadan, ini kemungkinan, bukan kepastian. Insight 5: dibingkai sebagai SOP, bukan menyalahkan karyawan.");

// ================= 9. Impact & Recommendation =================
s = pres.addSlide({ masterName: "ISI", sectionTitle: "Insight" });
s.addText("Impact & Recommendation", { placeholder: "title" });
kepala(s, "TAHAP 09 / REKOMENDASI", "Setiap insight punya dampak yang bisa dihitung dan satu langkah sederhana.");
const rek = [
  [`${i1.blm_pinjam} galon pinjaman + ${i1.blm_tukar} kurang saat tukar`, `${i1.blm_pinjam} galon senilai ${JT(fn.nilai_pinjam)}, ${R(i1.pct_pinjam_lama)}% dipegang pelanggan lama`, "Buku catatan pinjaman, pinjam lagi hanya kalau galon lama sudah kembali"],
  [`Galon +${R(i2.chg_galon)}%, omzet ${R(i2.chg_omzet)}%`, `Omzet turun Rp${R(fn.omzet_turun / 1e6, 2)} juta. VIT dan CLEO ${R(i2.pct_galon_premium)}% galon tetapi ${R(i2.pct_omzet_premium)}% omzet`, "Pantau omzet AZ, VIT, CLEO tiap minggu, jaga stok VIT/CLEO"],
  [`Sabtu ${R(i3.pct_sabtu)}% vs ${R(i3.pct_hari_lain)}%`, `${i3.blm_sabtu} galon Sabtu senilai ${JT(fn.nilai_sabtu)}, ${R(i3.pct_blm_dari_sabtu)}% galon belum kembali`, "Catat Sabtu, tagih Senin, pembeli sekali bayar jaminan galon"],
  [`10 pelanggan = ${R(i4.pct_blm_top10)}%`, `${i4.blm_top10} galon senilai ${JT(fn.nilai_top10)} cukup ditangani lewat 10 pelanggan`, "Cek pelanggan utama setiap minggu + program loyalitas"],
  [`K02 ${R(i5.k02)}% vs K01 ${R(i5.k01)}%`, `Sekitar ${i5.potensi_galon} galon senilai ${JT(fn.nilai_potensi)} bisa kembali jika setara K01`, "Hitung galon kosong tiap ganti shift atau tutup depo"],
];
["Insight", "Impact", "Recommendation"].forEach((h, j) => {
  const x = [0.6, 4.8, 8.75][j], w = [3.9, 3.6, 3.9][j];
  teks(s, h.toUpperCase(), { x, y: 1.55, w, h: 0.35, fontSize: 12, bold: true, color: [HX.navy, HX.oranye, HX.az][j], charSpacing: 1 });
});
rek.forEach((r, i) => {
  const y = 1.98 + i * 0.93, h = 0.8, warna = i % 2 ? HX.az : HX.navy;
  // insight dalam panah bernomor, impact di kartu putih, rekomendasi di kartu dengan garis oranye
  s.addShape(pres.shapes.PENTAGON, { x: 0.6, y, w: 4.05, h, fill: { color: warna }, line: { color: warna }, shadow: bayang });
  teks(s, `0${i + 1}`, { x: 0.75, y, w: 0.6, h, fontSize: 20, bold: true, color: HX.oranye, valign: "middle", fontFace: "Arial" });
  teks(s, r[0], { x: 1.35, y, w: 2.95, h, fontSize: 13, bold: true, color: "FFFFFF", valign: "middle" });
  kartuB(s, 4.8, y, 3.75, h, { name: `impact_${i + 1}` });
  teks(s, r[1], { x: 4.95, y, w: 3.5, h, fontSize: 12.5, color: HX.teks, valign: "middle" });
  kartuB(s, 8.75, y, 3.95, h, { name: `rek_${i + 1}` });
  s.addShape(pres.shapes.RECTANGLE, { x: 8.75, y: y + 0.1, w: 0.07, h: h - 0.2, fill: { color: HX.oranye }, line: { color: HX.oranye } });
  teks(s, r[2], { x: 8.95, y, w: 3.65, h, fontSize: 13, bold: true, color: HX.az, valign: "middle" });
  s.addShape(pres.shapes.RIGHT_ARROW, { x: 8.57, y: y + 0.3, w: 0.16, h: 0.2, fill: { color: HX.abu }, line: { color: HX.abu } });
});
teks(s, `Total ${F(k.galon_belum_kembali)} galon belum kembali, senilai ${JT(fn.nilai_blm)} dengan harga galon kosong Rp${F(fn.harga_galon)}. Angka tiap baris saling tumpang tindih, jadi tidak dijumlahkan.`,
  { x: 0.6, y: 6.68, w: 12.1, h: 0.32, fontSize: 12.5, bold: true, color: HX.oranye });
s.addNotes(`Semua rekomendasi sederhana dan bisa langsung dijalankan tanpa aplikasi baru. Satu galon kosong harganya Rp55.000, jadi ${F(k.galon_belum_kembali)} galon yang belum kembali senilai ${JT(fn.nilai_blm)}. Angka per baris saling tumpang tindih, misalnya galon pinjaman C032 di hari Sabtu terhitung di baris pinjaman, Sabtu, dan 10 pelanggan. Prioritas: buku catatan pinjaman dan catat Sabtu, tagih Senin, karena keduanya menyentuh galon tidak kembali terbanyak.`);

// ================= 10. Poster & Kesimpulan =================
pres.addSection({ title: "Penutup" });
s = pres.addSlide({ masterName: "GELAP", sectionTitle: "Penutup" });
s.addImage({ path: path.join(ROOT, "poster/Poster_A3_GalonAZ39.png"), x: 0.6, y: 0.45, w: 4.67, h: 6.6, objectName: "poster" });
teks(s, "Poster A3 & Kesimpulan", { x: 5.8, y: 0.5, w: 7, h: 0.7, fontSize: 30, bold: true, color: "FFFFFF", fontFace: "Arial" });
const simpul = [
  `Galon belum kembali berasal dari dua masalah, yaitu ${i1.blm_pinjam} galon pinjaman dan ${i1.blm_tukar} galon kurang saat tukar. ${R(i1.pct_pinjam_lama)}% galon pinjaman dipinjam pelanggan lama.`,
  `Galon yang tidak kembali tidak merata. Sabtu, 10 pelanggan inti, dan gap antarkaryawan yang perlu evaluasi penerapan SOP adalah titik masuk paling efektif.`,
  `Volume naik tidak selalu berarti omzet naik. Omzet turun ${R(Math.abs(i2.chg_omzet))}%, jadi komposisi jenis galon perlu dipantau.`,
  `Pencatatan sederhana berupa buku catatan pinjaman dan hitung galon kosong tiap ganti shift sudah cukup untuk mulai mengurangi ${F(k.galon_belum_kembali)} galon yang belum kembali, senilai ${JT(fn.nilai_blm)}.`,
];
teks(s, simpul.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < simpul.length - 1, paraSpaceAfter: 12 } })),
  { x: 5.8, y: 1.45, w: 6.9, h: 3.9, fontSize: 17, color: "FFFFFF" });
kartu(s, 5.8, 5.55, 6.9, 1.2, { fill: "2F5FA7", line: "2F5FA7", name: "info_poster" });
teks(s, "Poster dicetak A3 dan dipajang di mading. Dashboard, kode, dan poster tersedia di GitHub dan LinkedIn.",
  { x: 6.05, y: 5.55, w: 6.4, h: 1.2, fontSize: 14, color: "D6E7F5", valign: "middle" });
s.addNotes("Tutup dengan kesimpulan dan ajakan bertanya. Sebutkan poster sudah dipajang di mading.");

(async () => {
  const out = path.join(ROOT, "presentasi/PPT_UAS_GalonAZ39.pptx");
  await pres.writeFile({ fileName: out });
  if (applyTheme) await applyTheme(out, THEME);
  console.log("OK", out);
})();
