"""
Wireframe dashboard sesuai tata letak final (7 Des 2026), palet poster.
Hasil: output/charts/wireframe_dashboard.png (dipakai PPT slide 6 dan laporan).
Jalankan: python tools/wireframe_dashboard.py
"""
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "charts" / "wireframe_dashboard.png"

NAVY, BIRU, ORANYE = "#0E1B36", "#2F5FA7", "#FF6B35"
LATAR, GARIS, ABU2, ORANYE_MUDA = "#F2F5FA", "#C9D2DF", "#5A6478", "#FFF1EB"
from matplotlib import font_manager
_ada = {f.name for f in font_manager.fontManager.ttflist}
plt.rcParams["font.family"] = next(f for f in ["Inter", "Segoe UI", "DejaVu Sans"] if f in _ada)

W, H = 1800, 1320
fig = plt.figure(figsize=(W / 100, H / 100), dpi=100)
ax = fig.add_axes([0, 0, 1, 1])
ax.set_xlim(0, W)
ax.set_ylim(H, 0)
ax.axis("off")
fig.patch.set_facecolor(LATAR)


def kotak(x, y, w, h, judul, sub=None, isi="white", garis=GARIS, lebar=1.6, atas=None, warna_judul="black", tebal=False):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=10",
                                facecolor=isi, edgecolor=garis, linewidth=lebar))
    if atas:
        ax.add_patch(FancyBboxPatch((x, y), w, 7, boxstyle="round,pad=0,rounding_size=3",
                                    facecolor=atas, edgecolor="none"))
    ax.text(x + 16, y + 30, judul, fontsize=15, color=warna_judul, va="center",
            fontweight="bold" if tebal else "normal")
    if sub:
        ax.text(x + 16, y + 58, sub, fontsize=12.5, color=ABU2, va="center")


# judul dan bar kontrol
ax.text(40, 48, "Judul + periode data", fontsize=26, color=NAVY, fontweight="bold", va="center")
x = 40
for label in ["Semua | Periode 1 | Periode 2 | Khusus", "Filter", "Anotasi"]:
    w = 18 + len(label) * 9.2
    ax.add_patch(FancyBboxPatch((x, 88), w, 36, boxstyle="round,pad=0,rounding_size=8",
                                facecolor="white", edgecolor=GARIS, linewidth=1.4))
    ax.text(x + 12, 106, label, fontsize=13, color=ABU2, va="center")
    x += w + 14

# KPI
ax.text(40, 160, "Ringkasan", fontsize=17, color=NAVY, fontweight="bold", va="center")
kw, gap = 330, 12.5
for i in range(5):
    kotak(40 + i * (kw + gap), 180, kw, 110, f"KPI {i + 1}" + (" (sorot)" if i == 3 else ""),
          "angka + delta + sparkline", atas=ORANYE if i == 3 else BIRU)

# lima insight
ax.text(40, 325, "Lima insight utama", fontsize=17, color=NAVY, fontweight="bold", va="center")
kotak(40, 345, 760, 300, "Insight 1 Kontribusi", "stacked bar kontribusi pinjam galon + kalimat penjelas + Aksi")
kotak(816, 345, 944, 300, "Insight 2 Tren", "100% stacked bar jenis galon per minggu, toggle galon atau omzet")
kw3 = [470, 680, 528]
x = 40
isi3 = [("Insight 3 Anomali", "bar % galon belum kembali per hari, Sabtu disorot"),
        ("Insight 4 Konsentrasi", "treemap pelanggan atau peringkat 10 pelanggan"),
        ("Insight 5 Gap SOP", "bar % per karyawan saat tukar galon")]
for w, (j, s) in zip(kw3, isi3):
    kotak(x, 662, w, 300, j, s)
    x += w + 21

# konteks
ax.text(40, 997, "Konteks", fontsize=17, color=NAVY, fontweight="bold", va="center")
kotak(40, 1017, 1150, 150, "Line chart: tren harian", "Ramadan dan pergantian karyawan sebagai anotasi")
kotak(1206, 1017, 554, 150, "Histogram: jumlah galon per transaksi")

# rekomendasi dan data
kotak(40, 1182, 1720, 58, "Impact & Recommendation: 5 kartu langkah", garis=NAVY, lebar=2.6,
      warna_judul=NAVY, tebal=True)
kotak(40, 1252, 1720, 58, "Data transaksi sesuai filter + unduh CSV")

fig.savefig(OUT, dpi=100, facecolor=LATAR)
print("tersimpan", OUT)
