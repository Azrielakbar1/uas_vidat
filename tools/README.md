# tools/ (pembuat PPT dan laporan)

File di sini dipakai untuk membuat ulang PPT dan laporan dari `output/metrics.json`. Tidak wajib diunggah ke GitHub.

| File | Fungsi | Butuh |
|---|---|---|
| `build_ppt.js` | Membuat `presentasi/PPT_UAS_GalonAZ39.pptx` | Node.js + `npm install pptxgenjs` |
| `build_laporan.js` | Membuat `laporan/LaporanUAS_...docx` | Node.js + `npm install docx` |
| `pages.py` | Membaca nomor halaman dari PDF laporan untuk Daftar Isi | `pdftotext`/`pdfinfo` (poppler) |
| `pages.json` | Nomor halaman hasil terakhir | |
| `cover.png`, `cover.html` | Sampul laporan | |

Cara membuat ulang laporan (2 kali build agar nomor halaman Daftar Isi benar):
1. `node tools/build_laporan.js` (tanpa nomor halaman)
2. Ubah .docx ke PDF: `powershell -ExecutionPolicy Bypass -File tools/docx_ke_pdf.ps1 <docx> <pdf>` (pakai Word), atau LibreOffice `soffice --headless --convert-to pdf`
3. `python tools/pages.py laporan/LaporanUAS_2410817110011_MuhammadAzrielAkbar.pdf`
4. `node tools/build_laporan.js tools/pages.json`, lalu ubah lagi ke PDF.

PERHATIAN: build ulang menimpa .docx. Jika screenshot dashboard atau lembar konsultasi sudah ditempel manual di Word, tempel ulang atau edit .docx langsung (misal dengan python-docx) alih-alih build ulang.
Jika screenshot disimpan di `screenshots/dashboard_full.png`, kedua builder otomatis memakainya.
