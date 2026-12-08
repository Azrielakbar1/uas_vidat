# INSIGHT REGISTER

Judul project: Perputaran Galon Pelanggan Depo Air Isi Ulang AZ-39

> File ini DIBUAT OTOMATIS oleh `scripts/02_processing.py`. Jangan mengetik angka manual di sini.
> Jika dataset berubah: jalankan `01_cleaning.py` lalu `02_processing.py`, kemudian perbarui laporan, dashboard, PPT, dan poster.

Aturan pakai:
1. Semua angka insight dan KPI di laporan, dashboard, PPT, dan poster WAJIB diambil dari file ini.
2. Dashboard membaca angka insight langsung dari `output/metrics.json` (sumber yang sama dengan file ini).

## Dataset

| Item | Nilai |
|---|---|
| File mentah | `data/dataset_raw.csv` |
| File bersih | `data/dataset_clean.csv` (9 kolom, hasil `01_cleaning.py`) |
| File olahan | `data/dataset_processed.csv` (9 kolom + 11 kolom turunan, dipakai dashboard) |
| Jumlah record | 1.000 |
| Jumlah variabel asli | 9 |
| Periode | 20 Februari sampai 3 April 2025 (43 hari) |
| Pelanggan terdaftar (kode C) | 90 pelanggan |
| Transaksi pembeli sekali (kode NN) | 58 transaksi |
| Catatan kolom | `kode_karyawan` adalah anonimisasi nama karyawan (di file mentah bernama `nama_karyawan`, di-rename saat cleaning) |

Kolom turunan: `hari_ke`, `minggu_ke` (blok 7 hari dari 20 Feb, minggu ke-7 hanya 1 hari), `nama_hari`, `periode` (Paruh 1 = hari 1 sampai 21, Paruh 2 = hari 22 sampai 43), `status_pelanggan` (Baru = transaksi pertama pelanggan di data atau kode NN), `pinjam_galon`, `jenis_transaksi` (Pinjam galon depo / Tukar galon), `selisih_galon`, `galon_belum_kembali`, `galon_lebih_kembali`, `harga_per_galon`.

## KPI final (5 KPI, semuanya tampil sebagai KPI card)

| No | KPI | Rumus | Nilai |
|---|---|---|---|
| 1 | Total Pesanan | Jumlah baris transaksi (`id_pesanan`) | **1.000 transaksi** |
| 2 | Total Galon Terjual | Sum `jumlah_galon_dipesan` | **2.285 galon** |
| 3 | Rata-rata Galon per Transaksi | Total Galon Terjual / Total Pesanan | **2,29 galon** |
| 4 | Persentase Galon Belum Kembali | Sum(max(`jumlah_galon_dipesan` - `galon_kembali`, 0)) / Sum(`jumlah_galon_dipesan`) x 100% | **29,5%** (674 dari 2.285 galon) |
| 5 | Galon Dipinjamkan Depo | Sum `galon_dipakai` | **373 galon** |

Aturan KPI 4: kelebihan galon kembali dihitung 0 dan tidak dikurangkan dari kekurangan transaksi lain.
Angka pendukung KPI 4: 360 transaksi kurang kembali, 84 transaksi kelebihan kembali (126 galon, tidak dinetting).
Angka pendukung lain: total omzet Rp21,48 juta, 84,0% transaksi berisi 1 sampai 3 galon.
Nilai finansial: harga satu galon kosong Rp55.000, sehingga 674 galon belum kembali senilai Rp37,1 juta.

## Insight utama (5 insight)

### Insight 1. Galon belum kembali berasal dari dua masalah berbeda (KONTRIBUSI)
- WHAT: Angka 29,5% galon belum kembali, atau 674 galon, terdiri dari dua bagian. Sebanyak 373 galon atau 55,3% adalah galon pinjaman depo, padahal transaksi pinjam hanya 15,9% dari seluruh transaksi. Sisanya, 301 galon atau 44,7%, adalah kekurangan galon kosong saat tukar biasa. Galon pinjaman ternyata bukan untuk pelanggan baru. Sebanyak 85,0% galon pinjaman dipinjam pelanggan lama, dan 33 dari 67 peminjam meminjam lebih dari sekali, C032 bahkan sampai 13 kali.
- WHY: Depo tidak punya catatan saldo pinjaman, jadi pelanggan yang pinjaman lamanya belum kembali tetap bisa meminjam lagi. Kekurangan saat tukar terjadi karena galon kosong tidak selalu dihitung di kasir.
- SO WHAT: Dua masalah ini butuh dua solusi berbeda. Jika hanya dilihat sebagai satu angka 29,5%, depo bisa salah sasaran. Dengan harga galon kosong Rp55.000, seluruh galon yang belum kembali senilai Rp37,1 juta, dan galon pinjaman sendiri senilai Rp20,5 juta.
- NOW WHAT: Untuk pinjaman, buat buku saldo pinjaman galon per pelanggan dengan tenggat kembali, dan pinjamkan galon lagi hanya jika pinjaman lama sudah kembali. Untuk kekurangan saat tukar, hitung galon kosong di kasir seperti pada Insight 5.
- Angka pendukung: 159 transaksi pinjam dari 67 kode pelanggan. Pada transaksi pinjam, galon belum kembali selalu sama dengan galon pinjaman karena galon_kembali bernilai 0.

### Insight 2. Galon makin laku, omzet justru turun (TREN dan GAP)
- WHAT: Dari Paruh 1, yaitu 20 Feb sampai 12 Mar, ke Paruh 2, yaitu 13 Mar sampai 3 Apr, galon terjual naik 10,6% dari 1.085 menjadi 1.200 galon. Sebaliknya, omzet turun 10,0% dari Rp11,31 juta menjadi Rp10,18 juta. Penyebabnya, porsi galon VIT dan CLEO turun dari 28,8% ke 15,7%. Pada minggu ke-1 porsinya 27,6%, sedangkan pada minggu ke-6 tinggal 7,4%.
- WHY: Harga per galon VIT Rp21.000 dan CLEO Rp23.000, sekitar 3,7 kali harga AZ yang Rp6.000. Kemungkinan pelanggan beralih ke AZ yang lebih murah. Penurunan ini bertepatan dengan bulan Ramadan 2025, 1 sampai 30 Maret, saat pengeluaran rumah tangga bergeser. Kemungkinan lain, pasokan VIT dan CLEO tersendat.
- SO WHAT: Depo yang terlihat ramai belum tentu untung. VIT dan CLEO hanya 21,9% galon tetapi 50,2% omzet, jadi kehilangan sedikit pembeli VIT atau CLEO berdampak besar ke pendapatan.
- NOW WHAT: Pantau omzet AZ, VIT, dan CLEO tiap minggu, bukan hanya jumlah galon. Pastikan stok VIT dan CLEO aman, dan tanyakan langsung ke pelanggan VIT atau CLEO yang berhenti membeli.
- Angka pendukung: omzet VIT+CLEO Paruh 1 Rp6,74 juta, Paruh 2 Rp4,05 juta.

### Insight 3. Sabtu adalah hari dengan galon tidak kembali terbanyak (ANOMALI dan POLA)
- WHAT: Pada hari Sabtu, 47,1% galon belum kembali, hampir 2 kali hari lain yang 26,9%, dengan selisih 20,2 poin persen. Pola ini konsisten karena 6 dari 6 hari Sabtu berada di atas rata-rata hari lain, dengan rentang 30,4% sampai 63,0%.
- WHY: Sabtu menjadi hari pelanggan meminjam galon. Sebanyak 25,6% transaksi Sabtu adalah pinjam galon, sedangkan hari lain hanya 14,4%, dan Sabtu menyumbang 22,8% seluruh galon pinjaman. Bahkan pada transaksi tukar biasa, Sabtu tetap lebih tinggi, 25,9% dibanding 14,5%, kemungkinan karena pelanggan akhir pekan tidak membawa galon kosong.
- SO WHAT: Satu hari dalam seminggu menyumbang 20,8% seluruh galon belum kembali, yaitu 140 galon senilai Rp7,7 juta.
- NOW WHAT: Catat Sabtu, tagih Senin, dan minta pembeli sekali membayar jaminan galon. Setiap Sabtu catat nama dan jumlah galon yang belum kembali dari pelanggan terdaftar, lalu tagih pada hari Senin. Pembeli sekali tidak bisa dihubungi kembali, jadi galon hanya dibawa pulang jika ada galon kosong pengganti atau uang jaminan galon yang dikembalikan saat galon kembali.
- Angka pendukung: pembeli sekali hanya menyumbang 13 galon atau 9,3% dari galon belum kembali hari Sabtu. Tanpa mereka, Sabtu tetap 46,5% dibanding hari lain 26,8%.

### Insight 4. 10 pelanggan inti: sumber omzet sekaligus pemegang galon terbanyak (KONSENTRASI)
- WHAT: Dari 90 pelanggan terdaftar, 10 pelanggan dengan pembelian terbanyak, atau 11,1% pelanggan, membeli 43,6% galon. Sementara itu, 10 pelanggan yang paling banyak menahan galon memegang 43,3% galon belum kembali, yaitu 292 galon, dan 8 di antaranya adalah pelanggan yang sama. Pelanggan C032 sendiri menahan 61 galon atau 9,1%.
- WHY: Pelanggan inti memesan paling sering dan dalam jumlah banyak, sehingga selisih kecil per transaksi menumpuk menjadi saldo galon besar.
- SO WHAT: Masalah galon tidak tersebar merata. Menangani 10 pelanggan sudah menyentuh hampir separuh galon yang belum kembali, yaitu 292 galon senilai Rp16,1 juta, tanpa perlu mengganggu pelanggan lain.
- NOW WHAT: Rekonsiliasi saldo galon 10 pelanggan inti setiap minggu, dan jadikan pengembalian tepat waktu sebagai syarat program loyalitas, misalnya diskon isi ulang ke-10.
- Angka pendukung: 10 pelanggan dengan omzet terbesar menyumbang 43,9% omzet. 10 pelanggan teratas berdasarkan galon belum kembali: C032 61 galon, C005 37 galon, C014 35 galon, C003 32 galon, C025 30 galon, C008 27 galon, C017 24 galon, C028 16 galon, C036 15 galon, C048 15 galon.

### Insight 5. Tingkat galon belum kembali berbeda antarkaryawan (GAP SOP)
- WHAT: Pada transaksi tukar galon biasa, galon belum kembali saat dilayani K02 sebesar 18,4%, lebih tinggi 4,5 poin persen dari K01 yang 13,9% dan K03 yang 14,3%. Gap ini tetap ada walau hari Sabtu dikeluarkan, dengan K02 17,3%, K01 12,3%, dan K03 13,5%.
- WHY: Belum ada SOP pengecekan galon kosong yang seragam, sehingga pengecekan bergantung pada kebiasaan masing-masing karyawan.
- SO WHAT: Jika K02 setara K01, sekitar 33 galon tambahan senilai Rp1,8 juta bisa kembali dalam periode ini. K03 yang bekerja sendiri melayani rata-rata 22,4 transaksi per hari, hampir sama dengan dua karyawan bergantian yang 23,5 transaksi per hari, tetapi tetap menjaga tingkat rendah. Jadi beban kerja kemungkinan bukan penyebabnya. Evaluasi penerapan SOP diperlukan untuk mengetahui penyebab perbedaan ini.
- NOW WHAT: Hitung stok galon kosong setiap ganti shift atau saat tutup depo, lalu cocokkan dengan catatan transaksi shift tersebut. Tinjau angka per karyawan tiap minggu sebagai bahan evaluasi, bukan hukuman.

## Ringkasan insight satu baris (untuk poster, PPT, dashboard)

1. 29,5% galon belum kembali = 373 galon pinjaman (85,0% dipinjam pelanggan lama) + 301 galon kurang saat tukar.
2. Galon terjual naik 10,6%, tetapi omzet turun 10,0% karena porsi VIT+CLEO turun dari 28,8% ke 15,7%.
3. Sabtu: 47,1% galon belum kembali, hampir 2 kali hari lain (26,9%), terjadi di 6 dari 6 Sabtu.
4. 10 pelanggan (11,1%) membeli 43,6% galon dan menahan 43,3% galon belum kembali.
5. Galon belum kembali saat dilayani K02 18,4% vs K01 13,9% (transaksi tukar biasa).

## Palet warna dan tampilan (dikunci, dipakai sama di dashboard, poster, PPT)

| Peran | Warna | Hex |
|---|---|---|
| Judul, teks penting | Biru navy | `#0E1B36` |
| AZ (galon utama) | Biru | `#2F5FA7` |
| Aksen (galon kembali, positif) | Biru air | `#5B8BD0` |
| Peringatan (galon belum kembali) | Oranye | `#FF6B35` |
| VIT | Hijau toska | `#1BA39C` |
| CLEO | Ungu | `#7A5AC8` |
| Teks utama | Abu gelap | `#1F2A37` |
| Pembanding yang tidak disorot | Abu muda | `#C3CAD6` |
| Teks sekunder, grid | Abu | `#6B7785` / `#E5E9EF` |
| Latar | Putih kebiruan | `#F5F8FC` |

Font: Poppins (judul), Inter (isi). Aturan: oranye hanya untuk hal yang perlu perhatian (galon belum kembali), sehingga mata langsung tertuju ke masalah. Palet kategori AZ/VIT/CLEO sudah lolos uji buta warna (validator dataviz: CVD dan kontras PASS).
