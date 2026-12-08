"""
03_charts.py
Membuat grafik statis (PNG dan SVG) untuk laporan, PPT, dan poster.
Palet dan angka sama persis dengan dashboard (sumber: dataset_processed.csv dan metrics.json).

Output: output/charts/*.png (200 dpi) dan *.svg
Jalankan dari folder utama project:  python scripts/03_charts.py
"""
from pathlib import Path
import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "dashboard"))
import data_utils as du  # noqa: E402

OUT = ROOT / "output" / "charts"
OUT.mkdir(parents=True, exist_ok=True)
W = du.WARNA
R, F = du.fmt_des, du.fmt_ribu

tersedia = {f.name for f in font_manager.fontManager.ttflist}
FONT = "Inter" if "Inter" in tersedia else "DejaVu Sans"
plt.rcParams.update({
    "font.family": FONT, "font.size": 11, "axes.edgecolor": W["grid"], "axes.linewidth": 1,
    "axes.spines.top": False, "axes.spines.right": False, "axes.labelcolor": W["teks2"],
    "xtick.color": W["teks2"], "ytick.color": W["teks2"], "axes.titleweight": "bold",
    "axes.titlecolor": W["navy"], "axes.titlesize": 13, "axes.titlelocation": "left",
    "svg.fonttype": "path",
})


def simpan(fig, nama):
    fig.savefig(OUT / f"{nama}.png", dpi=200, bbox_inches="tight", facecolor="white")
    fig.savefig(OUT / f"{nama}.svg", bbox_inches="tight", transparent=True)
    plt.close(fig)


def grid_y(ax):
    ax.yaxis.grid(True, color=W["grid"], lw=1)
    ax.set_axisbelow(True)


df = du.load_data()
M = du.load_metrics()

# 1. Kontribusi transaksi pinjam galon -------------------------------------------
kt = du.kontribusi_transaksi(df).set_index("jenis_transaksi")
fig, ax = plt.subplots(figsize=(7.5, 2.8))
baris = ["% galon belum kembali", "% transaksi"]
for i, b in enumerate(baris):
    pj = kt.loc["Pinjam galon depo", b]
    ax.barh(i, pj, color=W["bocor"], height=0.55, edgecolor="white", linewidth=2)
    ax.barh(i, 100 - pj, left=pj, color=W["abu"], height=0.55, edgecolor="white", linewidth=2)
    ax.text(pj / 2, i, f"{R(pj)}%", ha="center", va="center", color="white", fontweight="bold", fontsize=13)
    ax.text(pj + (100 - pj) / 2, i, f"{R(100 - pj)}%", ha="center", va="center", color=W["teks"], fontsize=11)
ax.set_yticks([0, 1], ["Porsi galon\nbelum kembali", "Porsi jumlah\ntransaksi"])
ax.set_xlim(0, 100); ax.set_xticks([])
ax.spines[["bottom", "left"]].set_visible(False)
ax.tick_params(left=False)
ax.legend(handles=[plt.Rectangle((0, 0), 1, 1, color=W["bocor"]), plt.Rectangle((0, 0), 1, 1, color=W["abu"])],
          labels=["Pinjam galon depo", "Tukar galon"], loc="upper center", bbox_to_anchor=(0.5, -0.02),
          ncol=2, frameon=False)
simpan(fig, "c1_kontribusi_pinjam")

# 2a. Paruh 1 vs Paruh 2: galon naik, omzet turun ----------------------------------
i2 = M["i2"]
fig, ax = plt.subplots(figsize=(6.2, 3.6))
lbl = ["Galon terjual", "Omzet"]
p1 = [i2["galon_p1"], i2["omzet_p1"] / 1e6]
p2 = [i2["galon_p2"], i2["omzet_p2"] / 1e6]
chg = [i2["chg_galon"], i2["chg_omzet"]]
x = [0, 1.3]
for xi, a, b, c, l in zip(x, p1, p2, chg, lbl):
    ax.bar(xi - 0.22, 100, width=0.4, color=W["abu"], edgecolor="white", linewidth=2)
    warna = W["AZ"] if c > 0 else W["bocor"]
    ax.bar(xi + 0.22, 100 + c, width=0.4, color=warna, edgecolor="white", linewidth=2)
    tA = F(a) if l == "Galon terjual" else f"Rp{R(a, 2)} jt"
    tB = F(b) if l == "Galon terjual" else f"Rp{R(b, 2)} jt"
    ax.text(xi - 0.22, 101.5, tA, ha="center", fontsize=10, color=W["teks2"])
    ax.text(xi + 0.22, 100 + c + 1.5, f"{tB}\n{'+' if c > 0 else ''}{R(c)}%", ha="center",
            fontsize=11, color=warna, fontweight="bold")
ax.set_xticks(x, lbl, fontsize=12)
ax.set_ylim(70, 122); ax.set_yticks([])
ax.spines[["left"]].set_visible(False)
ax.axhline(100, color=W["teks2"], lw=0.8, ls=":")
ax.legend(handles=[plt.Rectangle((0, 0), 1, 1, color=W["abu"]), plt.Rectangle((0, 0), 1, 1, color=W["AZ"]),
                   plt.Rectangle((0, 0), 1, 1, color=W["bocor"])],
          labels=["Paruh 1 (20 Feb - 12 Mar) = 100", "Paruh 2 naik", "Paruh 2 turun"],
          loc="upper center", bbox_to_anchor=(0.5, -0.1), ncol=3, frameon=False, fontsize=9)
simpan(fig, "c2a_galon_vs_omzet")

# 2b. Komposisi jenis galon per minggu ----------------------------------------------
kom = du.komposisi_minggu(df)
fig, ax = plt.subplots(figsize=(7.2, 3.8))
bawah = pd.Series(0.0, index=kom.index)
for j in ["AZ", "VIT", "CLEO"]:
    ax.bar(kom.index, kom[j], bottom=bawah, color=W[j], label=j, width=0.65, edgecolor="white", linewidth=2)
    for xi, (v, b) in enumerate(zip(kom[j], bawah)):
        if v >= 6:
            ax.text(xi, b + v / 2, f"{R(v, 0)}%", ha="center", va="center", color="white", fontsize=9.5,
                    fontweight="bold")
    bawah += kom[j]
ax.set_ylim(0, 100); ax.set_ylabel("Porsi galon terjual (%)")
ax.set_xlabel("Minggu ke- (blok 7 hari mulai 20 Feb 2025)")
ax.legend(ncol=3, loc="upper center", bbox_to_anchor=(0.5, 1.12), frameon=False)
simpan(fig, "c2b_komposisi_minggu")

# 3. Persentase belum kembali per hari ----------------------------------------------
ph = du.per_hari(df)
fig, ax = plt.subplots(figsize=(7.2, 3.8))
warna = [W["bocor"] if h == "Sabtu" else W["abu"] for h in ph["nama_hari"]]
ax.bar(ph["nama_hari"], ph["pct_belum"], color=warna, width=0.62)
for xi, v in enumerate(ph["pct_belum"]):
    ax.text(xi, v + 1, f"{R(v)}%", ha="center", fontsize=10.5,
            color=W["bocor"] if ph["nama_hari"][xi] == "Sabtu" else W["teks"],
            fontweight="bold" if ph["nama_hari"][xi] == "Sabtu" else "normal")
ax.axhline(M["i3"]["pct_hari_lain"], color=W["teks2"], ls=":", lw=1,
           label=f"Rata-rata selain Sabtu: {R(M['i3']['pct_hari_lain'])}%")
ax.legend(loc="upper left", frameon=False, fontsize=9.5)
ax.set_ylim(0, 55); ax.set_ylabel("Galon belum kembali (%)")
grid_y(ax)
simpan(fig, "c3_belum_kembali_per_hari")

# 4. Top 10 pelanggan ---------------------------------------------------------------
tp = du.top_pelanggan(df).iloc[::-1]
fig, ax = plt.subplots(figsize=(6.4, 4.2))
cols = [W["navy"]] * (len(tp) - 1) + [W["bocor"]]
ax.barh(tp["kode_pelanggan"], tp["belum"], color=cols, height=0.62)
for yi, v in enumerate(tp["belum"]):
    ax.text(v + 0.8, yi, str(v), va="center", fontsize=10, color=W["teks"])
ax.set_xlabel("Galon belum kembali")
ax.set_xlim(0, tp["belum"].max() * 1.15)
ax.tick_params(left=False)
ax.xaxis.grid(True, color=W["grid"]); ax.set_axisbelow(True)
simpan(fig, "c4_top10_pelanggan")

# 5. Karyawan (transaksi tukar) ------------------------------------------------------
pk = du.per_karyawan_tukar(df)
fig, ax = plt.subplots(figsize=(5.2, 3.6))
mx = pk["pct_belum"].max()
ax.bar(pk["kode_karyawan"], pk["pct_belum"], width=0.55,
       color=[W["bocor"] if v == mx else W["abu"] for v in pk["pct_belum"]])
for xi, v in enumerate(pk["pct_belum"]):
    ax.text(xi, v + 0.5, f"{R(v)}%", ha="center", fontsize=11, fontweight="bold" if v == mx else "normal",
            color=W["bocor"] if v == mx else W["teks"])
ax.set_ylim(0, 23); ax.set_ylabel("Galon belum kembali (%)\ntransaksi tukar galon")
grid_y(ax)
simpan(fig, "c5_karyawan_tukar")

# 6. Tren harian --------------------------------------------------------------------
h = du.harian(df)
fig, ax = plt.subplots(figsize=(11, 3.9))
ax.axvspan(pd.Timestamp("2025-03-01"), pd.Timestamp("2025-03-30"), color=W["latar"], zorder=0)
ytop = h["galon"].max() * 1.12
ax.text(pd.Timestamp("2025-03-02"), ytop * 0.93, "Ramadan 2025", color=W["teks2"], fontsize=9)
ax.plot(h["tanggal_pesanan"], h["galon"], color=W["AZ"], lw=2, marker="o", ms=4, label="Galon terjual")
ax.plot(h["tanggal_pesanan"], h["belum"], color=W["bocor"], lw=2, marker="o", ms=4, label="Galon belum kembali")
sb = h[h["tanggal_pesanan"].dt.day_of_week == 5]
ax.scatter(sb["tanggal_pesanan"], sb["belum"], s=140, facecolors="none", edgecolors=W["bocor"], lw=1.8,
           label="Hari Sabtu", zorder=3)
ax.axvline(pd.Timestamp("2025-03-25"), color=W["teks2"], ls=":", lw=1)
ax.text(pd.Timestamp("2025-03-25") + pd.Timedelta(hours=8), ytop * 0.93, "K03 mulai sendiri", fontsize=9, color=W["teks2"])
ax.set_ylim(0, ytop); ax.set_ylabel("Galon per hari")
ax.xaxis.set_major_formatter(matplotlib.dates.DateFormatter("%d %b"))
ax.legend(ncol=3, loc="upper left", bbox_to_anchor=(0, 1.13), frameon=False)
grid_y(ax)
simpan(fig, "c6_tren_harian")

# 7. Distribusi jumlah galon --------------------------------------------------------
dj = du.distribusi_jumlah(df)
fig, ax = plt.subplots(figsize=(6, 3.6))
ax.bar(dj["jumlah"].astype(str), dj["transaksi"], color=W["AZ"], width=0.62)
for xi, v in enumerate(dj["transaksi"]):
    ax.text(xi, v + 5, str(v), ha="center", fontsize=10)
ax.set_xlabel("Jumlah galon dalam satu transaksi"); ax.set_ylabel("Jumlah transaksi")
grid_y(ax)
simpan(fig, "c7_distribusi_jumlah")

# 8. Treemap peta pelanggan (visualisasi tidak biasa, rencana UTS) -------------------
import squarify  # noqa: E402
from matplotlib.patches import Rectangle  # noqa: E402

sp = du.segmen_pelanggan(df)
seg = sp.groupby("segmen", sort=False).agg(transaksi=("transaksi", "sum"), n=("kode_pelanggan", "size"))
seg = seg.reindex([x for x in du.SEGMEN if x in seg.index]).sort_values("transaksi", ascending=False)
vmax = sp.loc[sp["segmen"] != "Pembeli sekali", "belum"].max()
STOP = list(zip((0.0, 0.5, 1.0), W["seq"]))


def warna_belum(v):
    t = min(v / vmax, 1) if vmax else 0
    for (t0, c0), (t1, c1) in zip(STOP, STOP[1:]):
        if t <= t1:
            f = (t - t0) / (t1 - t0)
            return tuple((a0 + (a1 - a0) * f) / 255 for a0, a1 in zip(c0, c1)), t


LEBAR, TINGGI, JUDUL = 100.0, 62.0, 3.4
fig, ax = plt.subplots(figsize=(10, 6.4))
kotak_seg = squarify.squarify(squarify.normalize_sizes(seg["transaksi"].tolist(), LEBAR, TINGGI), 0, 0, LEBAR, TINGGI)
for (nama, r), ks in zip(seg.iterrows(), kotak_seg):
    x, y, dx, dy = ks["x"], ks["y"], ks["dx"], ks["dy"]
    judul = f"{nama}, {r['n']}" if nama != "Pembeli sekali" else nama
    ax.text(x + 0.6, y + dy - 0.5, judul, ha="left", va="top", fontsize=9 if dy > 8 else 7.5,
            fontweight="bold", color=W["teks"])
    anak = sp[sp["segmen"] == nama].sort_values("transaksi", ascending=False)
    ih = max(dy - JUDUL, 0.1)
    kecil = squarify.squarify(squarify.normalize_sizes(anak["transaksi"].tolist(), dx, ih), x, y, dx, ih)
    for (_, c), kc in zip(anak.iterrows(), kecil):
        # kotak NN adalah gabungan 58 pembeli, jadi tidak diwarnai skala per pelanggan
        warna, t = (W["abu"], 0) if nama == "Pembeli sekali" else warna_belum(c["belum"])
        ax.add_patch(Rectangle((kc["x"], kc["y"]), kc["dx"], kc["dy"], facecolor=warna, edgecolor="white", lw=1.2))
        if kc["dx"] > 4.2 and kc["dy"] > 3.2:
            ax.text(kc["x"] + 0.5, kc["y"] + kc["dy"] - 0.5, f"{c['kode_pelanggan']}\n{c['transaksi']} trx",
                    ha="left", va="top", fontsize=7.5 if kc["dx"] > 7 else 6.2,
                    color="white" if t > 0.45 else W["teks"], fontweight="bold")
    ax.add_patch(Rectangle((x, y), dx, dy, fill=False, edgecolor="white", lw=3))
ax.set_xlim(0, LEBAR); ax.set_ylim(0, TINGGI); ax.axis("off")
ax.set_title("Peta pelanggan: luas = jumlah transaksi, warna = galon belum kembali", pad=8)
sm = plt.cm.ScalarMappable(cmap=matplotlib.colors.LinearSegmentedColormap.from_list(
    "oranye", [tuple(v / 255 for v in c) for _, c in STOP]), norm=plt.Normalize(0, vmax))
cb = fig.colorbar(sm, ax=ax, orientation="horizontal", fraction=0.04, pad=0.02, aspect=50)
cb.set_label("Galon belum kembali per pelanggan", color=W["teks2"]); cb.outline.set_visible(False)
simpan(fig, "c8_treemap_pelanggan")

print("Grafik tersimpan di", OUT)
