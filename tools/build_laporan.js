// Laporan UAS (lanjutan laporan UTS). Angka diambil dari output/metrics.json.
// Pemakaian: node build_laporan.js [pages.json]  (pages.json = nomor halaman hasil render pass 1)
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, AlignmentType, HeadingLevel,
  WidthType, ShadingType, BorderStyle, PageBreak, Footer, PageNumber, NumberFormat, LevelFormat,
  HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType, PositionalTab,
  PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader, SectionType, TabStopType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const M = JSON.parse(fs.readFileSync(path.join(ROOT, "output/metrics.json"), "utf8"));
const { kpi: k, i1, i2, i3, i4, i5, finansial: fn } = M;
const JT = (v) => `Rp${R(v / 1e6)} juta`;

const PAGES = process.argv[2] && fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : {};
const R = (x, n = 1) => Number(x).toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });
const F = (x) => Math.round(x).toLocaleString("de-DE");
const CH = (f) => path.join(ROOT, "output/charts", f);
const FONT = "Times New Roman";
const LINE = 360; // 1,5 spasi

// ---------- helper ----------
function runs(text, base = {}) {
  // **tebal** dan _miring_ sederhana
  const out = [];
  // _miring_ hanya jika garis bawah tidak menempel ke huruf/angka (agar URL dan nama kolom seperti galon_dipakai aman)
  const re = /(\*\*[^*]+\*\*|(?<![A-Za-z0-9])_[^_]+_(?![A-Za-z0-9]))/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (text, o = {}) => new Paragraph({
  children: runs(text), alignment: o.align || AlignmentType.JUSTIFIED,
  indent: o.noIndent ? undefined : { firstLine: o.firstLine ?? 567 },
  spacing: { line: LINE, after: o.after ?? 0, before: o.before ?? 0 }, keepNext: o.keepNext,
});
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const CENTER_TITLE = (t) => new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, children: [new TextRun(t)] });
const BR = () => new Paragraph({ children: [new PageBreak()] });
const BUL = (text, lvl = 0) => new Paragraph({ children: runs(text), numbering: { reference: "bul", level: lvl },
  alignment: AlignmentType.JUSTIFIED, spacing: { line: LINE } });
let numRef = 0;
const NUMLIST = (items) => { const ref = `num${numRef++}`; numConfigs.push(ref);
  return items.map((t) => new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0 },
    alignment: AlignmentType.JUSTIFIED, spacing: { line: LINE } })); };
const numConfigs = [];

const CAP_TABEL = [], CAP_GAMBAR = [];
const capTabel = (t) => { CAP_TABEL.push(t); return new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true,
  spacing: { before: 120, after: 80 }, children: [new TextRun({ text: `Tabel ${CAP_TABEL.length}. ${t}`, size: 22 })] }); };
const capGambar = (t) => { CAP_GAMBAR.push(t); return new Paragraph({ alignment: AlignmentType.CENTER,
  spacing: { before: 60, after: 200 }, children: [new TextRun({ text: `Gambar ${CAP_GAMBAR.length}. ${t}`, size: 22 })] }); };

function sizeOf(file) { // baca ukuran PNG
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
function IMG(file, widthPx = 560) {
  const { w, h } = sizeOf(file);
  return new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120 },
    children: [new ImageRun({ type: "png", data: fs.readFileSync(file),
      transformation: { width: widthPx, height: Math.round(widthPx * h / w) },
      altText: { title: path.basename(file), description: path.basename(file), name: path.basename(file) } })] });
}

const BORDER = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
function TABLE(header, rows, widths, opt = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (t, i, isH) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA }, borders: BORDERS,
    shading: isH ? { fill: "D9E2F3", type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: opt.center && opt.center.includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: runs(String(t), { size: opt.size || 22, bold: isH || undefined }) })],
  });
  return new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: header.map((t, i) => cell(t, i, true)) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, i, false)) }))] });
}

// ---------- isi ----------
const TOC_ITEMS = []; // [level, teks]
const h1 = (t) => { TOC_ITEMS.push([0, t]); return H1(t); };
const h2 = (t) => { TOC_ITEMS.push([1, t]); return H2(t); };

const isi = [];
isi.push(CENTER_TITLE("KONTEN")); TOC_ITEMS.push([-1, "KONTEN"]);

// 1. Judul (sama dengan UTS)
isi.push(h1("1. Judul"));
isi.push(P("Perputaran Galon Pelanggan Depo Air Isi Ulang AZ-39", { noIndent: true }));

// 2. Urgensi (teks UTS dipertahankan)
isi.push(h1("2. Urgensi"));
isi.push(h2("2.1 Impact"));
[
  "Depo air isi ulang masih mengandalkan pencatatan manual melalui buku transaksi untuk memantau pesanan pelanggan, harga, dan perputaran penggunaan galon. Metode pencatatan tersebut belum mampu memberikan gambaran pola operasional secara sistematis kepada pemilik depo, sehingga keputusan operasional masih cenderung didasarkan pada perkiraan daripada hasil analisis data. Kondisi ini juga ditemukan pada usaha mikro dan kecil, termasuk usaha di bidang makanan dan minuman F&B, yang masih menggunakan pencatatan manual karena dinilai lebih praktis untuk mencatat transaksi harian, meskipun metode tersebut menyulitkan proses analisis data [1].",
  "Visualisasi data memiliki peran penting dalam mendukung pengambilan keputusan bisnis dan operasional. Data transaksi dalam jumlah besar, mulai dari ribuan hingga jutaan baris, sulit dipahami secara langsung tanpa melalui proses pengolahan terlebih dahulu. Melalui visualisasi, data tersebut dapat disajikan dalam bentuk grafis yang memudahkan pemilik usaha dalam mengenali pola, membandingkan nilai, dan mengidentifikasi tren dalam waktu yang relatif singkat. Dengan demikian, pemilik usaha dapat mengambil keputusan berdasarkan informasi yang terukur, bukan semata-mata berdasarkan ingatan atau intuisi [2].",
  "Visualisasi data transaksi galon dapat membantu pemilik depo mengidentifikasi pola operasional yang sebelumnya sulit diketahui melalui catatan harian. Analisis tersebut mencakup preferensi pelanggan terhadap berbagai merek galon, konsentrasi pesanan berdasarkan jenis dan jumlah galon, serta perputaran galon yang dipinjamkan kepada pelanggan dan dikembalikan ke depo. Hasil visualisasi diharapkan dapat memberikan informasi yang lebih terstruktur mengenai kondisi operasional depo, sehingga pemilik usaha dapat menggunakan hasil analisis tersebut sebagai dasar dalam mengambil keputusan bisnis yang tepat dan berbasis data.",
  "Keberlangsungan operasional depo air isi ulang juga berkaitan dengan upaya memenuhi kebutuhan masyarakat terhadap air minum yang mudah dijangkau. Depo air isi ulang menjadi salah satu alternatif penyedia air minum bagi masyarakat karena menawarkan pilihan yang lebih praktis dan terjangkau dibandingkan air minum dalam kemasan botol, sehingga keberadaannya terus berkembang. Sejumlah penelitian mengenai penyediaan air minum berbasis komunitas juga menunjukkan bahwa sistem penyediaan yang dikelola dengan baik dapat mendukung akses masyarakat terhadap air minum yang aman serta memberikan manfaat sosial dan ekonomi bagi lingkungan sekitar [3]. Dengan demikian, operasional depo yang berjalan efisien dan andal, termasuk dalam hal pemantauan perputaran galon, juga dapat berkontribusi pada keberlanjutan penyediaan air bersih bagi pelanggannya.",
].forEach((t) => isi.push(P(t)));
isi.push(h2("2.2 Masalah"));
[
  "Permasalahan utama yang melatarbelakangi analisis ini adalah belum adanya pemantauan sistematis terhadap galon yang dipinjamkan ke pelanggan namun belum dikembalikan. Setiap kali pelanggan baru memesan galon tanpa membawa galon kosong miliknya sendiri, depo meminjamkan galon kosong sebagai gantinya. Tanpa pencatatan yang terstruktur, pemilik depo tidak dapat mengetahui berapa banyak galon yang sedang beredar di tangan pelanggan pada satu waktu, pelanggan mana saja yang belum mengembalikan galon dalam waktu lama, maupun seberapa besar risiko kerugian aset dari galon yang tidak kembali. Minimnya pemantauan atas aset yang beredar seperti ini merupakan celah umum dalam pengendalian internal persediaan, yang jika dibiarkan dapat berujung pada kerugian usaha yang tidak terdeteksi.",
  "Permasalahan lainnya adalah belum terpetakannya pola pemesanan pelanggan secara sistematis. Depo belum memiliki gambaran mengenai proporsi pelanggan baru dibanding pelanggan lama pada satu periode, maupun konsistensi jumlah pesanan tiap pelanggan dari waktu ke waktu, padahal pola ini penting untuk memahami loyalitas pelanggan sekaligus menjadi konteks pendukung dalam membaca pola peminjaman galon itu sendiri. Pelanggan baru, misalnya, cenderung lebih berisiko belum mengembalikan galon dibanding pelanggan lama yang sudah terbiasa dengan siklus pemesanan dan pengembalian di depo.",
].forEach((t) => isi.push(P(t)));
isi.push(h2("2.3 Tujuan"));
isi.push(P("Tujuan analisis data ditulis secara spesifik dan terstruktur, yaitu:", { noIndent: true }));
NUMLIST([
  "Menganalisis tren volume pemesanan galon dari waktu ke waktu. Analisis ini dilakukan dengan membandingkan jumlah pesanan harian atau mingguan serta proporsi setiap jenis galon, yaitu AZ, VIT, dan CLEO, untuk mengidentifikasi fluktuasi volume pemesanan dan perubahan komposisi jenis galon selama periode pengamatan.",
  "Mengidentifikasi distribusi jumlah galon dalam setiap transaksi. Analisis ini dilakukan dengan mengamati persebaran jumlah galon yang dipesan untuk mengetahui rentang jumlah pesanan yang paling umum serta frekuensi transaksi dengan jumlah pesanan yang lebih besar.",
  "Menggambarkan pola penggunaan galon dan frekuensi pemesanan pelanggan. Analisis ini dilakukan dengan membandingkan proporsi transaksi yang mencatat penggunaan galon pinjaman dengan transaksi yang tidak mencatat penggunaan galon pinjaman, serta memetakan frekuensi pemesanan setiap pelanggan untuk mengetahui pola transaksi yang tercatat selama periode pengamatan.",
  "Menyajikan hasil analisis melalui minimal lima bentuk visualisasi data yang relevan.",
]).forEach((p) => isi.push(p));
isi.push(P("Pada tahap UAS, keempat tujuan tersebut dipertajam menjadi lima pertanyaan analitik yang masing-masing dijawab oleh satu insight pada Bagian 10:", { before: 120 }));
NUMLIST([
  "Jenis transaksi apa yang paling banyak menyumbang galon belum kembali? (Insight 1)",
  "Bagaimana tren volume galon dan omzet, serta komposisi AZ, VIT, dan CLEO dari waktu ke waktu? (Insight 2)",
  "Apakah ada hari tertentu dengan tingkat galon belum kembali yang tidak wajar? (Insight 3)",
  "Seberapa terkonsentrasi pembelian dan galon belum kembali pada pelanggan tertentu? (Insight 4)",
  "Apakah tingkat galon belum kembali berbeda menurut karyawan yang melayani? (Insight 5)",
]).forEach((p) => isi.push(p));

// 3. Dataset (bagian sumber TIDAK diubah dari UTS)
isi.push(h1("3. Dataset"));
isi.push(P("**Nama dataset:** Perputaran Galon Pelanggan Depo Air Isi Ulang AZ-39.", { noIndent: true }));
isi.push(P("**Sumber dataset:** Dataset dikumpulkan berdasarkan buku transaksi manual depo, yang dicatat oleh pegawai dan pemilik depo.", { noIndent: true }));
isi.push(P("**Deskripsi dataset:** Dataset berisi catatan pemesanan dan perputaran galon air isi ulang, mencakup identitas transaksi, identitas pelanggan yang sudah dibuat anonim, jenis galon yang dipesan, jumlah galon yang dipesan, jumlah galon yang dipinjamkan/dipakai pelanggan baru, jumlah galon kosong yang dikembalikan, total harga transaksi, dan karyawan yang melayani. Dataset dibuat untuk memetakan pola perputaran galon dari waktu ke waktu. Variabel dapat dilihat pada Tabel 1.", { noIndent: true }));
isi.push(capTabel("Variabel Utama Dataset Galon"));
const T1H = ["id_ pesanan", "tanggal_ pesanan", "kode_ pelanggan", "jenis_ galon", "jumlah_galon_ dipesan", "galon_ dipakai", "galon_ kembali", "total_ harga", "kode_ karyawan"];
const T1 = [["0001", "2/20/2025", "C001", "AZ", "1", "0", "3", "6000", "K02"], ["0002", "2/20/2025", "C001", "AZ", "1", "0", "1", "5000", "K01"],
  ["0003", "2/20/2025", "C002", "AZ", "1", "0", "1", "5000", "K01"], ["0004", "2/20/2025", "C002", "AZ", "1", "0", "1", "7500", "K02"],
  ["0005", "2/20/2025", "C002", "AZ", "1", "0", "1", "6000", "K02"], ["…", "…", "…", "…", "…", "…", "…", "…", "…"],
  ["0478", "3/12/2025", "C065", "AZ", "2", "0", "2", "12000", "K02"], ["0479", "3/12/2025", "C028", "AZ", "1", "0", "1", "6000", "K01"],
  ["0480", "3/12/2025", "C045", "VIT", "3", "3", "0", "63000", "K01"], ["0481", "3/12/2025", "C011", "VIT", "1", "0", "0", "21000", "K01"],
  ["0482", "3/12/2025", "C070", "AZ", "1", "0", "1", "6000", "K02"], ["…", "…", "…", "…", "…", "…", "…", "…", "…"],
  ["1000", "4/3/2025", "…", "…", "…", "…", "…", "…", "K03"]];
isi.push(TABLE(T1H, T1, [800, 1100, 1000, 800, 1150, 850, 850, 900, 1000], { size: 18, center: [0, 1, 2, 3, 4, 5, 6, 7, 8] }));

// 4. Jumlah dataset
isi.push(h1("4. Jumlah Dataset"));
isi.push(P(`Jumlah data/record: ${F(k.total_pesanan)} (laporan UTS memakai 482 record pertama, sedangkan laporan UAS memakai seluruh ${F(k.total_pesanan)} record).`, { noIndent: true }));
isi.push(P(`Periode data: 20 Februari 2025 sampai 3 April 2025 (${k.jumlah_hari} hari). Sampai 24 Maret 2025 (hari ke-33) dua karyawan (K01 dan K02) bekerja secara shift bergantian, lalu mulai 25 Maret 2025 satu karyawan (K03) bekerja sendiri.`, { noIndent: true }));
isi.push(P(`Jumlah variabel: 9 Variabel. Data mencakup ${k.pelanggan_terdaftar} pelanggan terdaftar (kode C) dan ${k.transaksi_nn} transaksi pembeli sekali (kode NN, unik setiap kemunculan).`, { noIndent: true }));

// 5-7 bagian UTS (dipertahankan, tools diperbarui)
isi.push(h1("5. Rencana Visualisasi"));
isi.push(P("Visualisasi akan berfokus kepada detail transaksi harian dan mingguan agar pola perputaran galon terlihat jelas. Untuk Pendekatan dan jenis Visualisasi:", { noIndent: true }));
NUMLIST([
  "Line chart untuk tren volume pemesanan harian dan mingguan, untuk melihat fluktuasi dan untuk melihat hari-hari yang sepi atau ramai.",
  "Stacked bar chart untuk proporsi jenis galon (AZ, VIT, CLEO) per minggu, untuk menunjukkan pola penurunan proporsi VIT dan CLEO terhadap AZ dari waktu ke waktu.",
  "Histogram untuk menunjukkan distribusi jumlah galon per pesanan.",
  "Pie Chart untuk proporsi galon yang dipakai/dipinjamkan dengan tidak, sebagai pendekatan awal terhadap isu pemantauan galon yang tidak kembali.",
  "Treemap untuk pelanggan dengan frekuensi pemesanan tertinggi, untuk memetakan pola pelanggan tetap dengan pelanggan baru.",
]).forEach((p) => isi.push(p));
isi.push(P("Realisasi dan penyesuaian rencana ini dijelaskan pada Bagian 9.", { before: 80 }));

isi.push(h1("6. Tools yang Digunakan"));
isi.push(P("Tools yang digunakan untuk laporan ini bisa dilihat di Tabel 2.", { noIndent: true }));
isi.push(capTabel("Tools yang digunakan"));
isi.push(TABLE(["TOOLS", "PERUNTUKAN"], [
  ["Python (pandas, numPy)", "untuk pengolahan dataset (cleaning, processing, perhitungan KPI dan insight)"],
  ["Matplotlib", "untuk proses visualisasi data statis (grafik laporan dan poster)."],
  ["Plotly", "untuk grafik interaktif pada dashboard (hover, zoom, toggle)."],
  ["Streamlit", "untuk membangun dashboard interaktif berbasis web lengkap dengan filter."],
  ["Google Sheets/Microsoft Excel", "untuk pengecekan awal, pembersihan ringan, dan verifikasi format data sebelum dianalisis."],
  ["GitHub", "untuk menyimpan dataset, script, dashboard, screenshot, dan poster secara publik."],
], [3400, 5600]));

isi.push(h1("7. Rencana Visualisasi yang dapat dibuat"));
isi.push(P("Rencana Visualisasi dapat dilihat di Tabel 3.", { noIndent: true }));
isi.push(capTabel("Rencana Visualisasi"));
isi.push(TABLE(["No.", "Aspek yang Divisualisasikan", "Jenis Visualisasi", "Tujuan"], [
  ["1", "Tren jumlah pesanan harian/mingguan (tanggal_pesanan, jumlah_galon_dipesan)", "Line chart", "Menunjukkan fluktuasi volume pesanan dari waktu ke waktu dan mengidentifikasi hari/minggu ramai atau sepi"],
  ["2", "Proporsi jenis galon yang dipesan per minggu (jenis_galon)", "Stacked bar chart", "Menunjukkan perbandingan dan pergeseran proporsi AZ, VIT, CLEO dari waktu ke waktu"],
  ["3", "Distribusi jumlah galon per pesanan (jumlah_galon_dipesan)", "Histogram", "Menunjukkan bahwa mayoritas pesanan berada di rentang kecil (1-3 galon) dan pesanan besar sangat jarang terjadi"],
  ["4", "Proporsi galon yang dipinjamkan ke pelanggan baru vs tidak (galon_dipakai)", "Pie chart", "Menunjukkan seberapa besar porsi pelanggan baru hasil promosi yang belum punya galon sendiri, terkait isu akses air bersih"],
  ["5", "Frekuensi pemesanan per pelanggan (kode_pelanggan)", "Treemap", "Memetakan pelanggan dengan frekuensi pesanan tertinggi untuk membedakan pelanggan loyal dan pelanggan baru"],
], [600, 3000, 1800, 3600]));

// 8. Pengolahan data
isi.push(h1("8. Pengolahan Data"));
isi.push(P("Pengolahan data mengikuti alur Raw, Cleaning, Processing, KPI, lalu Visualization. Seluruh langkah ditulis sebagai script Python sehingga hasilnya dapat diulang dan angka di laporan, dashboard, PPT, dan poster berasal dari sumber yang sama, yaitu file INSIGHT_REGISTER.md dan output/metrics.json yang dibuat otomatis."));
isi.push(h2("8.1 Cleaning"));
isi.push(P(`Script scripts/01_cleaning.py memeriksa struktur, data kosong, duplikat, dan aturan bisnis dataset. Seluruh ${F(k.total_pesanan)} record lolos pemeriksaan sehingga tidak ada baris yang dibuang. Ringkasan pemeriksaan dapat dilihat pada Tabel 4.`));
isi.push(capTabel("Hasil pemeriksaan dan pembersihan data"));
isi.push(TABLE(["Pemeriksaan / tindakan", "Hasil"], [
  ["Jumlah baris dan kolom", "1.000 baris, 9 kolom sesuai urutan"], ["Sel kosong dan baris duplikat", "0 sel kosong, 0 duplikat, id_pesanan unik"],
  ["Rentang tanggal", "20 Feb sampai 3 Apr 2025, 43 hari transaksi"], ["Jenis galon", "Hanya AZ, VIT, CLEO"],
  ["Nilai negatif dan logika galon", "Tidak ada, galon_dipakai tidak melebihi galon dipesan"],
  ["Batas pesanan VIT dan CLEO", "Maksimal 5 galon per pesanan"], ["Pesanan 10 galon", "Hanya 1 (pedagang C029, 31 Mar 2025)"],
  ["Jadwal karyawan", "K01 dan K02 sampai hari ke-33, K03 sendiri mulai hari ke-34"], ["Kode NN", "58 transaksi, setiap kode unik"],
  ["Rename kolom", "nama_karyawan menjadi kode_karyawan (anonimisasi)"], ["Format id_pesanan", "Teks 4 digit (0001 sampai 1000)"],
  ["Format tanggal", "Diubah menjadi tipe datetime"],
], [4200, 4800]));
isi.push(h2("8.2 Processing"));
isi.push(P("Script scripts/02_processing.py menambahkan kolom turunan yang dibutuhkan analisis (Tabel 5), lalu menyimpan hasilnya sebagai data/dataset_processed.csv yang dibaca dashboard."));
isi.push(capTabel("Kolom turunan hasil processing"));
isi.push(TABLE(["Kolom", "Keterangan"], [
  ["hari_ke, minggu_ke", "Urutan hari (1 sampai 43) dan blok 7 hari mulai 20 Feb (minggu ke-7 hanya 1 hari)"],
  ["nama_hari", "Senin sampai Minggu"], ["periode", "Paruh 1 (20 Feb sampai 12 Mar) dan Paruh 2 (13 Mar sampai 3 Apr)"],
  ["status_pelanggan", "Baru = transaksi pertama pelanggan di data atau kode NN, Lama = sudah pernah transaksi"],
  ["pinjam_galon, jenis_transaksi", "Pinjam galon depo jika galon_dipakai lebih dari 0, selain itu Tukar galon"],
  ["selisih_galon", "galon_kembali dikurangi jumlah_galon_dipesan"],
  ["galon_belum_kembali", "max(jumlah_galon_dipesan minus galon_kembali, 0)"],
  ["galon_lebih_kembali", "max(galon_kembali minus jumlah_galon_dipesan, 0)"], ["harga_per_galon", "total_harga dibagi jumlah_galon_dipesan"],
], [3000, 6000]));
isi.push(h2("8.3 Key Performance Indicator (KPI)"));
isi.push(P(`Lima KPI ditetapkan dan seluruhnya ditampilkan sebagai KPI card di dashboard (Tabel 6). Pada KPI persentase galon belum kembali, kelebihan galon kembali (${k.transaksi_lebih_kembali} transaksi, ${k.galon_lebih_kembali} galon) dihitung 0 dan tidak dipakai untuk menutup kekurangan transaksi lain, agar galon yang tidak kembali tidak tersamarkan.`));
isi.push(capTabel("Lima KPI final"));
isi.push(TABLE(["No", "KPI", "Rumus", "Nilai"], [
  ["1", "Total Pesanan", "Jumlah baris transaksi", `${F(k.total_pesanan)} transaksi`],
  ["2", "Total Galon Terjual", "Sum jumlah_galon_dipesan", `${F(k.total_galon)} galon`],
  ["3", "Rata-rata Galon per Transaksi", "Total galon dibagi total pesanan", `${R(k.rata_galon_per_transaksi, 2)} galon`],
  ["4", "Persentase Galon Belum Kembali", "Sum galon_belum_kembali dibagi total galon x 100%", `${R(k.pct_belum_kembali)}% (${F(k.galon_belum_kembali)} galon)`],
  ["5", "Galon Dipinjamkan Depo", "Sum galon_dipakai", `${F(k.galon_dipinjamkan)} galon`],
], [600, 2800, 3300, 2300], { center: [0] }));

// 9. Visualisasi & dashboard
isi.push(h1("9. Visualisasi dan Dashboard"));
isi.push(h2("9.1 Realisasi Rancangan Visualisasi"));
isi.push(P("Rencana visualisasi pada laporan UTS (Bagian 7) berisi lima grafik. Pada UAS, tiga grafik direalisasikan dengan penyesuaian, satu grafik tetap sama, satu grafik diganti, dan beberapa grafik baru ditambahkan karena muncul dari temuan analisis. Setiap perbedaan beserta alasannya dijelaskan pada Tabel 7."));
isi.push(capTabel("Perbandingan rencana visualisasi UTS dan realisasi UAS"));
isi.push(TABLE(["Rencana UTS", "Realisasi UAS", "Perbedaan dan alasan"], [
  ["Line chart tren jumlah pesanan harian dan mingguan", "Line chart tren harian galon terjual dan galon belum kembali",
   "Garis galon belum kembali ditambahkan karena fokus UAS adalah KPI galon belum kembali, sehingga naik turunnya perlu terlihat bersama penjualan. Tampilan mingguan dipindah ke grafik komposisi per minggu agar tidak dobel. Hari Sabtu ditandai lingkaran, periode Ramadan dan pergantian karyawan diberi anotasi."],
  ["Stacked bar chart proporsi jenis galon per minggu", "Stacked bar 100% jenis galon per minggu, dapat diganti antara jumlah galon dan omzet",
   `Pilihan omzet ditambahkan karena analisis menemukan galon terjual naik ${R(i2.chg_galon)}% tetapi omzet turun ${R(Math.abs(i2.chg_omzet))}%. Penurunan ini hanya terlihat jika porsi VIT dan CLEO dihitung dari omzet, karena harga keduanya jauh lebih mahal dari AZ.`],
  ["Histogram distribusi jumlah galon per pesanan", "Histogram jumlah galon per transaksi",
   "Tidak berubah. Jumlah galon berupa bilangan bulat 1 sampai 10, sehingga setiap batang mewakili satu nilai."],
  ["Pie chart proporsi galon yang dipinjamkan ke pelanggan baru vs tidak", "Stacked bar 100% porsi transaksi dan porsi galon belum kembali",
   `Diganti karena dua alasan. Pertama, data menunjukkan ${R(i1.pct_pinjam_lama)}% galon pinjaman justru dipinjam pelanggan lama, sehingga pembagian pelanggan baru dan tidak baru menjadi kurang relevan, dan KPI 5 diganti nama menjadi Galon Dipinjamkan Depo. Kedua, insight membutuhkan dua ukuran sekaligus, yaitu ${R(i1.pct_trx_pinjam)}% transaksi pinjam yang menyumbang ${R(i1.pct_blm_dari_pinjam)}% galon belum kembali. Pie chart hanya dapat menampilkan satu ukuran, dan sudutnya lebih sulit dibandingkan daripada panjang batang.`],
  ["Treemap frekuensi pemesanan per pelanggan", "Treemap peta pelanggan dengan warna galon belum kembali, dilengkapi bar horizontal 10 pelanggan teratas",
   `Warna ditambahkan karena Insight 4 menemukan 10 pelanggan menahan ${R(i4.pct_blm_top10)}% galon belum kembali. Pelanggan dikelompokkan menjadi pelanggan inti, tetap, jarang, dan pembeli sekali, karena status pelanggan baru pada data hanya berarti transaksi pertama. Bar horizontal ditambahkan karena luas kotak sulit dibandingkan dengan tepat.`],
  ["Tidak ada", "Bar chart persentase galon belum kembali per hari",
   `Ditambahkan setelah analisis menemukan anomali hari Sabtu, yaitu ${R(i3.pct_sabtu)}% galon belum kembali dibanding ${R(i3.pct_hari_lain)}% pada hari lain.`],
  ["Tidak ada", "Bar chart persentase galon belum kembali per karyawan saat tukar galon",
   `Ditambahkan untuk Insight 5, yaitu K02 ${R(i5.k02)}% dibanding K01 ${R(i5.k01)}%. Hanya transaksi tukar galon yang dihitung agar transaksi pinjam tidak membuat perbandingan antarkaryawan berat sebelah.`],
  ["Tidak ada", "Bar chart perubahan galon terjual dan omzet", "Dipakai di laporan dan PPT untuk menunjukkan arah perubahan galon dan omzet secara langsung pada Insight 2."],
  ["Tidak ada", "KPI card dengan grafik kecil per hari", "Ketentuan UAS mewajibkan KPI card. Lima KPI hasil konsultasi pertama ditampilkan bersama pergerakan hariannya."],
], [2500, 2700, 3800]));
isi.push(P("Tools juga bertambah dari rencana UTS. Rencana UTS hanya memakai Matplotlib untuk visualisasi statis. UAS mewajibkan dashboard dengan filter dan interaktivitas, sehingga ditambahkan Plotly untuk grafik interaktif dan Streamlit untuk dashboard. Pilihan ini sesuai hasil konsultasi kedua, yaitu tools bebas dipilih selama visualisasinya mudah dibaca orang awam.", { before: 120 }));
isi.push(P(`Palet warna dikunci dan dipakai sama di dashboard, PPT, dan poster: biru navy (#0E1B36) untuk judul, biru (#2F5FA7) untuk AZ, hijau toska (#1BA39C) untuk VIT, ungu (#7A5AC8) untuk CLEO, dan oranye (#FF6B35) khusus untuk hal yang perlu perhatian, yaitu galon belum kembali. Palet kategori AZ, VIT, CLEO telah diuji dengan validator warna sehingga tetap dapat dibedakan oleh penderita buta warna.`, { before: 120 }));
isi.push(h2("9.2 Dashboard Final"));
isi.push(P("Dashboard dibangun dengan Streamlit dan Plotly (dashboard/app.py) dan dijalankan dengan perintah streamlit run dashboard/app.py. Susunan dashboard mengikuti hierarki visual dari atas ke bawah: judul dan periode, lima KPI card, lima insight card, grafik utama, lalu rekomendasi (Gambar 1). Pengguna dapat memfilter rentang tanggal, jenis galon, karyawan, jenis transaksi, dan status pelanggan. KPI, grafik, dan callout teks ikut berubah sesuai filter, sedangkan insight card menampilkan angka dari seluruh data agar sama dengan laporan, PPT, dan poster."));
isi.push(IMG(CH("wireframe_dashboard.png"), 520));
isi.push(capGambar("Rancangan tata letak dashboard"));
const ss = path.join(ROOT, "screenshots/dashboard_full.png");
if (fs.existsSync(ss)) { isi.push(IMG(ss, 580)); }
else {
  isi.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 200, after: 0 },
    border: { top: { style: BorderStyle.SINGLE, size: 12, color: "E8742C" }, bottom: { style: BorderStyle.SINGLE, size: 12, color: "E8742C" },
      left: { style: BorderStyle.SINGLE, size: 12, color: "E8742C" }, right: { style: BorderStyle.SINGLE, size: 12, color: "E8742C" } },
    children: [new TextRun({ text: "[GANTI DENGAN SCREENSHOT DASHBOARD FINAL]", bold: true, color: "E8742C", break: 0 }),
      new TextRun({ text: "Jalankan streamlit run dashboard/app.py, ambil screenshot satu halaman penuh, simpan sebagai screenshots/dashboard_full.png.", break: 1, size: 20, color: "E8742C" })] }));
}
isi.push(capGambar("Tampilan dashboard final"));

// 10. Insight
isi.push(h1("10. Insight"));
isi.push(P("Bagian ini menyajikan lima insight utama dengan pola WHAT, WHY, SO WHAT, dan NOW WHAT. Kelima insight ini sama dengan yang ditampilkan pada dashboard, PPT, dan poster."));
const insight = [
  { t: "10.1 Insight 1: Galon belum kembali berasal dari dua masalah berbeda", img: "c1_kontribusi_pinjam.png", cap: "Porsi transaksi dan porsi galon belum kembali menurut jenis transaksi",
    w: `Angka ${R(k.pct_belum_kembali)}% galon belum kembali (${F(k.galon_belum_kembali)} galon) terdiri dari dua bagian. Sebanyak ${i1.blm_pinjam} galon (${R(i1.pct_blm_dari_pinjam)}%) adalah galon pinjaman depo, padahal transaksi pinjam hanya ${R(i1.pct_trx_pinjam)}% dari seluruh transaksi (${i1.trx_pinjam} dari ${F(k.total_pesanan)}). Sisanya, ${i1.blm_tukar} galon (${R(i1.pct_blm_dari_tukar)}%), adalah kekurangan galon kosong saat tukar biasa (${R(i1.pct_belum_kembali_tukar)}% dari ${F(i1.galon_tukar)} galon tukar). Galon pinjaman ternyata bukan untuk pelanggan baru: ${R(i1.pct_pinjam_lama)}% (${i1.pinjam_lama} galon) dipinjam pelanggan lama, dan ${i1.pelanggan_pinjam_berulang} dari ${i1.pelanggan_pinjam} peminjam meminjam lebih dari sekali (${i1.top_peminjam} sampai ${i1.top_peminjam_kali} kali).`,
    y: "Depo tidak memiliki catatan saldo pinjaman, sehingga pelanggan yang pinjaman lamanya belum kembali tetap dapat meminjam lagi. Kekurangan saat tukar terjadi karena galon kosong tidak selalu dihitung di kasir.",
    s: `Dua masalah ini membutuhkan dua solusi yang berbeda. Jika hanya dilihat sebagai satu angka ${R(k.pct_belum_kembali)}%, tindakan depo dapat salah sasaran.`,
    n: "Untuk pinjaman, membuat buku atau sheet saldo pinjaman galon per pelanggan dengan tenggat pengembalian, dan pinjaman baru hanya diberikan jika pinjaman lama sudah kembali. Untuk kekurangan saat tukar, menghitung galon kosong di kasir (lihat Insight 5)." },
  { t: "10.2 Insight 2: Galon makin laku, omzet justru turun", img: "c2a_galon_vs_omzet.png", img2: "c2b_komposisi_minggu.png", cap: "Perubahan galon terjual dan omzet dari Paruh 1 ke Paruh 2", cap2: "Komposisi jenis galon terjual per minggu",
    w: `Dari Paruh 1 (20 Februari sampai 12 Maret) ke Paruh 2 (13 Maret sampai 3 April), galon terjual naik ${R(i2.chg_galon)}% (${F(i2.galon_p1)} menjadi ${F(i2.galon_p2)} galon), tetapi omzet turun ${R(Math.abs(i2.chg_omzet))}% (Rp${R(i2.omzet_p1 / 1e6, 2)} juta menjadi Rp${R(i2.omzet_p2 / 1e6, 2)} juta). Porsi galon VIT dan CLEO turun dari ${R(i2.premium_p1)}% menjadi ${R(i2.premium_p2)}%; pada minggu ke-1 porsinya ${R(i2.premium_m1)}%, sedangkan pada minggu ke-6 tinggal ${R(i2.premium_m6)}%.`,
    y: `Harga per galon VIT (Rp${F(i2.harga_vit)}) dan CLEO (Rp${F(i2.harga_cleo)}) sekitar ${R(i2.rasio_harga)} kali AZ (Rp${F(i2.harga_az)}). Kemungkinan pelanggan beralih ke AZ yang lebih murah. Penurunan ini bertepatan dengan bulan Ramadan 2025 (1 sampai 30 Maret) saat pengeluaran rumah tangga bergeser. Kemungkinan lain adalah pasokan VIT dan CLEO yang tersendat. Dugaan ini perlu dikonfirmasi ke pemilik depo.`,
    s: `Depo yang terlihat ramai belum tentu untung. VIT dan CLEO hanya ${R(i2.pct_galon_premium)}% dari galon terjual, tetapi menyumbang ${R(i2.pct_omzet_premium)}% omzet, sehingga kehilangan sedikit pembeli VIT atau CLEO berdampak besar pada pendapatan.`,
    n: "Memantau omzet AZ, VIT, dan CLEO setiap minggu (bukan hanya jumlah galon), memastikan stok VIT dan CLEO aman, dan menanyakan langsung kepada pelanggan VIT dan CLEO yang berhenti membeli." },
  { t: "10.3 Insight 3: Sabtu adalah hari dengan galon tidak kembali terbanyak", img: "c3_belum_kembali_per_hari.png", img2: "c6_tren_harian.png", cap: "Persentase galon belum kembali per hari", cap2: "Tren harian galon terjual dan galon belum kembali",
    w: `Pada hari Sabtu, ${R(i3.pct_sabtu)}% galon belum kembali, hampir dua kali hari lain (${R(i3.pct_hari_lain)}%), dengan selisih ${R(i3.selisih_pp)} poin persen. Pola ini konsisten: ${i3.sabtu_di_atas} dari ${i3.jumlah_sabtu} hari Sabtu berada di atas rata-rata hari lain, dengan rentang ${R(i3.sabtu_min)}% sampai ${R(i3.sabtu_max)}%.`,
    y: `Sabtu menjadi hari pelanggan meminjam galon: ${R(i3.pct_trx_pinjam_sabtu)}% transaksi Sabtu adalah pinjam galon, dibandingkan ${R(i3.pct_trx_pinjam_lain)}% pada hari lain, dan Sabtu menyumbang ${R(i3.pct_pinjam_sabtu)}% seluruh galon pinjaman. Bahkan pada transaksi tukar biasa, Sabtu tetap lebih tinggi (${R(i3.pct_tukar_sabtu)}% dibanding ${R(i3.pct_tukar_lain)}%), kemungkinan karena pelanggan akhir pekan tidak membawa galon kosong.`,
    s: `Satu hari dalam seminggu menyumbang ${R(i3.pct_blm_dari_sabtu)}% seluruh galon belum kembali (${i3.blm_sabtu} galon).`,
    n: `Catat Sabtu, tagih Senin, dan minta pembeli sekali membayar jaminan galon. Setiap hari Sabtu mencatat nama dan jumlah galon yang belum kembali dari pelanggan terdaftar, lalu menagihnya pada hari Senin. Pembeli sekali (kode NN) tidak dapat dihubungi kembali, sehingga galon hanya dibawa pulang jika ada galon kosong pengganti atau uang jaminan galon yang dikembalikan saat galon kembali. Pembeli sekali hanya menyumbang ${i3.blm_sabtu_nn} galon (${R(i3.pct_blm_sabtu_nn)}%) dari galon belum kembali hari Sabtu. Tanpa mereka, Sabtu tetap ${R(i3.pct_sabtu_tanpa_nn)}% dibanding hari lain ${R(i3.pct_lain_tanpa_nn)}%.` },
  { t: "10.4 Insight 4: Sepuluh pelanggan inti menahan hampir separuh galon", img: "c4_top10_pelanggan.png", cap: "Sepuluh pelanggan dengan galon belum kembali terbanyak", img2: "c8_treemap_pelanggan.png", cap2: "Peta pelanggan (treemap) menurut frekuensi transaksi dan galon belum kembali",
    w: `Dari ${i4.n_pelanggan} pelanggan terdaftar, 10 pelanggan dengan pembelian terbanyak (${R(i4.pct_pelanggan_top10)}% pelanggan) membeli ${R(i4.pct_galon_top10)}% galon. Sementara itu, 10 pelanggan yang paling banyak menahan galon memegang ${R(i4.pct_blm_top10)}% galon belum kembali (${i4.blm_top10} galon), dan ${i4.irisan} di antaranya adalah pelanggan yang sama. Pelanggan ${i4.top1_kode} sendiri menahan ${i4.top1_blm} galon (${R(i4.top1_pct)}%).`,
    y: "Pelanggan inti memesan paling sering dan dalam jumlah banyak, sehingga selisih kecil pada setiap transaksi menumpuk menjadi saldo galon yang besar.",
    s: "Masalah galon tidak tersebar merata. Menangani 10 pelanggan sudah menyentuh hampir separuh galon yang belum kembali tanpa perlu mengganggu pelanggan lain.",
    n: "Melakukan rekonsiliasi saldo galon 10 pelanggan inti setiap minggu, dan menjadikan pengembalian tepat waktu sebagai syarat program loyalitas (misalnya diskon isi ulang ke-10)." },
  { t: "10.5 Insight 5: Tingkat galon belum kembali berbeda antarkaryawan", img: "c5_karyawan_tukar.png", cap: "Persentase galon belum kembali per karyawan pada transaksi tukar galon",
    w: `Pada transaksi tukar galon biasa, galon belum kembali saat dilayani K02 sebesar ${R(i5.k02)}%, lebih tinggi ${R(i5.gap_pp)} poin persen dari K01 (${R(i5.k01)}%) dan K03 (${R(i5.k03)}%). Gap tetap ada walaupun hari Sabtu dikeluarkan (K02 ${R(i5.k02_nosab)}%, K01 ${R(i5.k01_nosab)}%, K03 ${R(i5.k03_nosab)}%).`,
    y: "Belum ada SOP pengecekan galon kosong yang seragam, sehingga pengecekan bergantung pada kebiasaan masing-masing karyawan.",
    s: `Jika K02 setara K01, sekitar ${i5.potensi_galon} galon tambahan dapat kembali dalam periode ini. K03 yang bekerja sendiri (rata-rata ${R(i5.trx_per_hari_k03)} transaksi per hari, hampir sama dengan dua karyawan bergantian ${R(i5.trx_per_hari_k01k02)} transaksi per hari) tetap menjaga tingkat rendah, sehingga beban kerja kemungkinan bukan penyebabnya.`,
    n: "Menghitung stok galon kosong setiap ganti shift atau saat tutup depo, lalu mencocokkannya dengan catatan transaksi shift tersebut. Angka per karyawan ditinjau setiap minggu sebagai bahan evaluasi, bukan hukuman." },
];
// Teks WHAT, WHY, SO WHAT, NOW WHAT diambil dari INSIGHT_REGISTER.md (dibuat 02_processing.py), sama dengan dashboard.
const REG = (() => {
  const t = fs.readFileSync(path.join(ROOT, "INSIGHT_REGISTER.md"), "utf8");
  const out = {};
  t.split(/^### Insight /m).slice(1).forEach((b) => {
    const no = parseInt(b, 10);
    const ambil = (k) => { const m = b.match(new RegExp("^- " + k + ": (.+)$", "m")); return m ? m[1].trim() : ""; };
    out[no] = { w: ambil("WHAT"), y: ambil("WHY"), s: ambil("SO WHAT"), n: ambil("NOW WHAT") };
  });
  return out;
})();
insight.forEach((x, i) => Object.assign(x, REG[i + 1]));
insight.forEach((x) => {
  isi.push(h2(x.t));
  isi.push(P(`**WHAT.** ${x.w}`, { noIndent: true, after: 60 }));
  isi.push(P(`**WHY.** ${x.y}`, { noIndent: true, after: 60 }));
  isi.push(P(`**SO WHAT.** ${x.s}`, { noIndent: true, after: 60 }));
  isi.push(P(`**NOW WHAT.** ${x.n}`, { noIndent: true, after: 60 }));
  isi.push(IMG(CH(x.img), x.img.startsWith("c1") ? 520 : 470)); isi.push(capGambar(x.cap));
  if (x.img2) { isi.push(IMG(CH(x.img2), x.img2.startsWith("c6") || x.img2.startsWith("c8") ? 580 : 470)); isi.push(capGambar(x.cap2)); }
});
isi.push(P(`Sebagai pelengkap tujuan kedua, ${R(M.distribusi.pct_1_3_galon)}% transaksi berisi 1 sampai 3 galon dengan rata-rata ${R(k.rata_galon_per_transaksi, 2)} galon per transaksi, dan hanya ada satu pesanan 10 galon dari pelanggan pedagang (Gambar ${CAP_GAMBAR.length + 1}).`));
isi.push(IMG(CH("c7_distribusi_jumlah.png"), 420)); isi.push(capGambar("Distribusi jumlah galon per transaksi"));

// 11. Impact & rekomendasi
isi.push(h1("11. Impact dan Rekomendasi"));
isi.push(P(`Tabel berikut merangkum alur Insight, Impact, dan Recommendation. Seluruh rekomendasi bersifat sederhana dan dapat langsung dijalankan tanpa aplikasi baru. Dampak finansial dihitung dari harga satu galon kosong di depo, yaitu Rp${F(fn.harga_galon)}, karena setiap galon yang tidak kembali harus diganti dengan galon baru. Dengan harga tersebut, ${F(k.galon_belum_kembali)} galon yang belum kembali senilai ${JT(fn.nilai_blm)}.`));
isi.push(capTabel("Insight, impact, dan rekomendasi"));
isi.push(TABLE(["Insight", "Impact", "Recommendation"], [
  [`${i1.blm_pinjam} galon pinjaman dan ${i1.blm_tukar} galon kurang saat tukar`, `${i1.blm_pinjam} galon senilai ${JT(fn.nilai_pinjam)}, ${R(i1.pct_pinjam_lama)}% dipegang pelanggan lama tanpa catatan`, "Buku catatan pinjaman, pinjam lagi hanya kalau galon lama sudah kembali"],
  [`Galon naik ${R(i2.chg_galon)}%, omzet turun ${R(Math.abs(i2.chg_omzet))}%`, `Omzet turun Rp${R(fn.omzet_turun / 1e6, 2)} juta. VIT dan CLEO ${R(i2.pct_galon_premium)}% galon tetapi ${R(i2.pct_omzet_premium)}% omzet`, "Pantau omzet AZ, VIT, CLEO setiap minggu, jaga stok VIT dan CLEO"],
  [`Sabtu ${R(i3.pct_sabtu)}% vs hari lain ${R(i3.pct_hari_lain)}%`, `${i3.blm_sabtu} galon senilai ${JT(fn.nilai_sabtu)}, atau ${R(i3.pct_blm_dari_sabtu)}% galon belum kembali`, "Catat Sabtu, tagih Senin, pembeli sekali bayar jaminan galon"],
  [`10 pelanggan menahan ${R(i4.pct_blm_top10)}% galon belum kembali`, `${i4.blm_top10} galon senilai ${JT(fn.nilai_top10)} cukup ditangani lewat 10 pelanggan`, "Cek pelanggan utama setiap minggu dan program loyalitas"],
  [`K02 ${R(i5.k02)}% vs K01 ${R(i5.k01)}% saat tukar galon`, `Sekitar ${i5.potensi_galon} galon senilai ${JT(fn.nilai_potensi)} dapat kembali jika setara K01`, "Hitung galon kosong tiap ganti shift atau tutup depo"],
], [3200, 2800, 3000]));
isi.push(P("Nilai pada kolom Impact saling tumpang tindih sehingga tidak dijumlahkan. Contohnya, galon pinjaman pelanggan inti pada hari Sabtu terhitung pada baris pinjaman, Sabtu, dan 10 pelanggan sekaligus. Nilai ini adalah nilai galon yang masih tertahan di luar depo, bukan kerugian pasti, karena sebagian galon dapat kembali setelah periode data berakhir.", { before: 120 }));

// 12. Poster
isi.push(h1("12. Poster A3"));
isi.push(P("Poster A3 disusun sebagai data story dengan alur Judul/Hook, Masalah, Visualisasi Utama, Key Insights, lalu Impact dan Recommendation (Gambar " + (CAP_GAMBAR.length + 1) + "). Visual utama berupa 100 ikon galon yang memperlihatkan bahwa dari setiap 100 galon yang keluar, sekitar 29 tidak kembali dan 16 di antaranya adalah galon pinjaman. Poster dicetak ukuran A3 dan dipajang di mading."));
isi.push(IMG(path.join(ROOT, "poster/Poster_A3_GalonAZ39.png"), 430)); isi.push(capGambar("Poster A3 final"));

// 13. Kesimpulan
isi.push(h1("13. Kesimpulan"));
NUMLIST([
  `Dari ${F(k.total_galon)} galon yang terjual selama ${k.jumlah_hari} hari, ${F(k.galon_belum_kembali)} galon atau ${R(k.pct_belum_kembali)}% belum kembali ke depo, senilai ${JT(fn.nilai_blm)}. Angka ini berasal dari dua masalah, yaitu ${i1.blm_pinjam} galon pinjaman yang ${R(i1.pct_pinjam_lama)}% di antaranya dipinjam pelanggan lama, dan ${i1.blm_tukar} galon kurang saat tukar.`,
  `Galon yang tidak kembali tidak tersebar merata. Hari Sabtu dengan ${R(i3.pct_sabtu)}%, 10 pelanggan inti dengan ${R(i4.pct_blm_top10)}%, dan gap antarkaryawan sebesar ${R(i5.gap_pp)} poin yang perlu dievaluasi melalui penerapan SOP adalah titik masuk tindakan yang paling efektif.`,
  `Kenaikan volume galon tidak selalu berarti kenaikan omzet. Pergeseran dari VIT dan CLEO ke AZ membuat omzet turun ${R(Math.abs(i2.chg_omzet))}% walaupun galon terjual naik ${R(i2.chg_galon)}%.`,
  `Pencatatan sederhana berupa buku catatan pinjaman, catat Sabtu tagih Senin, dan hitung galon kosong tiap ganti shift sudah cukup untuk mulai mengurangi galon depo yang tidak kembali.`,
]).forEach((p) => isi.push(p));
isi.push(P("Keterbatasan analisis ini adalah periode data yang hanya 43 hari, sehingga pola musiman belum dapat dipastikan, dan bagian WHY pada setiap insight masih berupa dugaan yang perlu dikonfirmasi kepada pemilik dan karyawan depo.", { before: 120 }));

// 14. Tautan
isi.push(h1("14. Tautan Project"));
isi.push(P("Repository GitHub: https://github.com/Azrielakbar1/dashboard_visdat_uas_az39", { noIndent: true }));
isi.push(P("Postingan LinkedIn: [isi tautan LinkedIn]", { noIndent: true }));

// Daftar pustaka
isi.push(BR());
isi.push(CENTER_TITLE("DAFTAR PUSTAKA")); TOC_ITEMS.push([-1, "DAFTAR PUSTAKA"]);
[
  "[1] K. F. I. Nurzahwa, A. Pakaya, D. A. Tajeli, M. Z. A. Sugala and F. Mohehu, \"TANTANGAN DIGITALISASI SISTEM INFORMASI AKUNTANSI PADA UMKM: PERSPEKTIF PELAKU USAHA,\" _Jurnal Ilmiah Manajemen dan Bisnis._ 2026.",
  "[2] S. H. K. Nisa' and R. Y. Rusdianto, \"Pemanfaatan Visualisasi Data dalam Meningkatkan Pengambilan Keputusan Bisnis,\" _Jurnal Informasi, Sains, dan Teknologi,_ 2024.",
  "[3] I. M. Djaja, B. Wispriyono, G. P. Aryati, Nurmalasari and N. M. Putri, \"Pengembangan Akses Air Minum di Pedesaan: Penyediaan Air BerbasisMasyarakat untuk Mencapai Akses Air Minum Aman di Banjar Dauh Peken, Bali,\" _Journal of Public Health and Community Services,_ 2022.",
].forEach((t) => isi.push(new Paragraph({ children: runs(t), alignment: AlignmentType.LEFT, indent: { left: 400, hanging: 400 }, spacing: { line: LINE, after: 160 } })));

// Lampiran
isi.push(BR());
isi.push(CENTER_TITLE("LAMPIRAN")); TOC_ITEMS.push([-1, "LAMPIRAN"]);
isi.push(new Paragraph({ children: [new TextRun("Lampiran 1. Lembar Konsultasi")], spacing: { after: 200 } }));
// foto lembar konsultasi (5 kali, sudah diparaf dosen)
isi.push(IMG(path.join(ROOT, "laporan/lampiran/lembar_konsultasi.png"), 520));

// ---------- halaman depan ----------
const tocLine = (txt, lvl, page) => new Paragraph({
  indent: lvl > 0 ? { left: 400 * lvl } : undefined, spacing: { line: 300, after: 120 },
  tabStops: [{ type: TabStopType.RIGHT, position: 7937, leader: "dot" }],
  children: [new TextRun(txt), new TextRun({ text: "\t" + String(page ?? "") })],
});
const front = [];
front.push(CENTER_TITLE("HALAMAN PERSEMBAHAN"));
front.push(P("Laporan ini saya persembahkan kepada kedua orang tua saya, Bapak Noor Khalis dan Ibu Farhayati yang senantiasa memberi doa, motivasi, pengorbanan, serta nasihat selama saya membuat laporan ini.", { after: 200 }));
front.push(P("Saya persembahkan laporan ini untuk kedua dosen pengampu saya, Bapak Achmad Mujaddid Islami S.Kom., dan Ibu Erika Maulidiya S.Kom., M.Kom. dan Bang Mohammad Zaki Firmansah S.Kom. yang selalu memberi masukan dan ide sehingga saya bisa menyelesaikan tanggung jawab saya."));
front.push(BR());
front.push(CENTER_TITLE("DAFTAR ISI"));
const frontTitles = ["HALAMAN PERSEMBAHAN", "DAFTAR ISI", "DAFTAR TABEL", "DAFTAR GAMBAR", "DAFTAR LAMPIRAN"];
frontTitles.forEach((t) => front.push(tocLine(t, 0, PAGES[t])));
TOC_ITEMS.forEach(([lvl, t]) => front.push(tocLine(t, Math.max(lvl, 0), PAGES[t])));
front.push(BR());
front.push(CENTER_TITLE("DAFTAR TABEL"));
CAP_TABEL.forEach((t, i) => front.push(tocLine(`Tabel ${i + 1}. ${t}`, 0, PAGES[`Tabel ${i + 1}.`])));
front.push(BR());
front.push(CENTER_TITLE("DAFTAR GAMBAR"));
CAP_GAMBAR.forEach((t, i) => front.push(tocLine(`Gambar ${i + 1}. ${t}`, 0, PAGES[`Gambar ${i + 1}.`])));
front.push(BR());
front.push(CENTER_TITLE("DAFTAR LAMPIRAN"));
front.push(tocLine("Lampiran 1. Lembar Konsultasi", 0, PAGES["LAMPIRAN"]));

// ---------- dokumen ----------
const A4 = { width: 11906, height: 16838 };
const MARGIN = { top: 1701, right: 1701, bottom: 1701, left: 2268 }; // 3/3/3/4 cm
const footer = (fmt) => ({ default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
  children: [new TextRun({ children: [PageNumber.CURRENT], size: 22 })] })] }) });

const cover = fs.readFileSync(path.join(__dirname, "cover.png"));
const doc = new Document({
  creator: "Muhammad Azriel Akbar", title: "Laporan UAS Visualisasi Data - Perputaran Galon Depo AZ-39",
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 28, bold: true },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 24, bold: true },
        paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 24, bold: true },
        paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, indent: { left: 284 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 24, bold: true, italics: true },
        paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ...numConfigs.map((ref) => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] })),
  ] },
  sections: [
    { properties: { page: { size: A4, margin: { top: 0, right: 0, bottom: 0, left: 0 } } },
      children: [new Paragraph({ children: [new ImageRun({ type: "png", data: cover, transformation: { width: 794, height: 1123 },
        altText: { title: "Sampul", description: "Sampul laporan", name: "sampul" },
        floating: { horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
          verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true,
          wrap: { type: TextWrappingType.NONE } } })] })] },
    { properties: { type: SectionType.NEXT_PAGE, page: { size: A4, margin: MARGIN, pageNumbers: { start: 2, formatType: NumberFormat.LOWER_ROMAN } } },
      footers: footer(), children: front },
    { properties: { type: SectionType.NEXT_PAGE, page: { size: A4, margin: MARGIN, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
      footers: footer(), children: isi },
  ],
});

// simpan daftar judul untuk pass 2
fs.writeFileSync(path.join(__dirname, "toc_items.json"), JSON.stringify({
  front: frontTitles, isi: TOC_ITEMS.map((x) => x[1]), tabel: CAP_TABEL.length, gambar: CAP_GAMBAR.length }));
Packer.toBuffer(doc).then((b) => {
  const out = path.join(ROOT, "laporan/LaporanUAS_2410817110011_MuhammadAzrielAkbar.docx");
  fs.writeFileSync(out, b); console.log("OK", out);
});
