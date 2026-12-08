# Perputaran Galon Pelanggan Depo Air Isi Ulang AZ-39

Dashboard dan data story tentang **ke mana galon depo pergi, dan kapan galon itu tidak kembali**.
Project UAS Visualisasi Data 2026, Muhammad Azriel Akbar (NIM 2410817110011), Teknologi Informasi, Fakultas Teknik.

![Poster](poster/Poster_A3_GalonAZ39.png)

## Problem

Depo air isi ulang AZ-39 mencatat pesanan di buku manual. Galon pinjaman ke pelanggan keluar tanpa catatan, sehingga pemilik tidak tahu siapa memegang galon depo, berapa banyak, dan kapan galon itu kembali. Galon depo bisa hilang tanpa terdeteksi. Selama 43 hari, 674 galon belum kembali, senilai Rp37,1 juta dengan harga galon kosong Rp55.000.

## Dataset

| Item | Keterangan |
|---|---|
| Sumber | Buku transaksi manual depo, dicatat pegawai dan pemilik |
| Jumlah | 1.000 transaksi, 9 variabel |
| Periode | 20 Februari sampai 3 April 2025 (43 hari) |
| Atribut | id_pesanan, tanggal_pesanan, kode_pelanggan, jenis_galon (AZ, VIT, CLEO), jumlah_galon_dipesan, galon_dipakai, galon_kembali, total_harga, kode_karyawan |
| Privasi | Pelanggan dan karyawan sudah dianonimkan (C001, NN001, K01) |

Dataset tidak disertakan di repository ini. Script membaca file `data/dataset_raw.csv`, lalu menghasilkan `data/dataset_clean.csv` dan `data/dataset_processed.csv` dengan 11 kolom turunan.

## Tools

Python (pandas, NumPy), Plotly, Streamlit, Matplotlib.

## Cara menjalankan

```bash
pip install -r requirements.txt
python scripts/01_cleaning.py      # verifikasi + cleaning
python scripts/02_processing.py    # kolom turunan, KPI, insight -> INSIGHT_REGISTER.md
python scripts/03_charts.py        # grafik statis untuk laporan dan PPT
streamlit run dashboard/app.py     # dashboard interaktif
```

## Dashboard

![Dashboard](screenshots/dashboard_full.png)

Isi dashboard: 5 KPI card, 5 insight card, 7 grafik interaktif (Plotly) termasuk treemap peta pelanggan, pilihan periode dan 4 filter (jenis galon, karyawan, jenis transaksi, status pelanggan), kalimat penjelas yang ikut filter, rekomendasi, serta tabel data yang bisa diunduh. Tersedia tema terang dan gelap.

| KPI | Nilai |
|---|---|
| Total Pesanan | 1.000 transaksi |
| Total Galon Terjual | 2.285 galon |
| Rata-rata Galon per Transaksi | 2,29 galon |
| Persentase Galon Belum Kembali | **29,5%** (674 galon) |
| Galon Dipinjamkan Depo | 373 galon |

## Key Insights

1. **Kontribusi.** 29,5% galon belum kembali berasal dari dua masalah berbeda: 373 galon pinjaman (85,0% justru dipinjam pelanggan lama, C032 sampai 13 kali) dan 301 galon kurang saat tukar galon.
2. **Tren.** Dari Periode 1 ke Periode 2, galon terjual naik 10,6%, tetapi omzet turun 10,0%, karena porsi VIT dan CLEO (harga sekitar 3,7 kali AZ) turun dari 28,8% ke 15,7%.
3. **Anomali.** Hari Sabtu 47,1% galon belum kembali, hampir 2 kali hari lain (26,9%), dan terjadi di 6 dari 6 Sabtu.
4. **Konsentrasi.** 10 pelanggan (11,1% pelanggan terdaftar) menahan 43,3% galon belum kembali, C032 sendiri 61 galon.
5. **Gap SOP.** Saat tukar galon, galon belum kembali saat dilayani K02 18,4% vs K01 13,9% dan K03 14,3%. Evaluasi penerapan SOP diperlukan untuk mengetahui penyebab perbedaan ini.

Detail lengkap (WHAT, WHY, SO WHAT, NOW WHAT) ada di [`INSIGHT_REGISTER.md`](INSIGHT_REGISTER.md).

## Recommendation

| No | Rekomendasi | Dampak |
|---|---|---|
| 1 | Buku catatan pinjaman, pinjam lagi hanya kalau galon lama sudah kembali | 373 galon, senilai Rp20,5 juta |
| 2 | Catat Sabtu, tagih Senin, pembeli sekali bayar jaminan galon | 140 galon, senilai Rp7,7 juta |
| 3 | Cek galon 10 pelanggan utama setiap minggu | 292 galon, senilai Rp16,1 juta |
| 4 | Hitung galon kosong setiap ganti shift atau saat tutup depo | sekitar 33 galon, senilai Rp1,8 juta |
| 5 | Pantau omzet AZ, VIT, dan CLEO setiap minggu | omzet turun Rp1,13 juta di Periode 2 |

Nilai dihitung dengan harga galon kosong Rp55.000. Angka dampak saling tumpang tindih, jadi tidak dijumlahkan.

## Struktur folder

```
data/          dataset, tidak diunggah ke repository
scripts/       01_cleaning, 02_processing, 03_charts, 05_buat_zip
dashboard/     app.py (Streamlit) dan data_utils.py
output/        metrics.json, tabel ringkasan, grafik
poster/        poster A3 final (PDF dan PNG, disusun di Figma) dan wireframe
presentasi/    PPT presentasi UAS
tools/         pembuat PPT, laporan, dan wireframe dashboard
screenshots/   screenshot dashboard
```
