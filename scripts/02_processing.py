"""
02_processing.py
Processing, perhitungan KPI, dan perhitungan angka insight.

Input : data/dataset_clean.csv
Output: data/dataset_processed.csv  (dataset + kolom turunan, dipakai dashboard)
        output/metrics.json          (semua angka KPI dan insight, dibaca dashboard)
        output/tables/*.csv          (tabel ringkasan)
        INSIGHT_REGISTER.md          (dibuat ulang otomatis dari angka di atas)

Jalankan dari folder utama project:  python scripts/02_processing.py
"""
from pathlib import Path
import json
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
CLEAN = ROOT / "data" / "dataset_clean.csv"
PROCESSED = ROOT / "data" / "dataset_processed.csv"
METRICS = ROOT / "output" / "metrics.json"
TABLES = ROOT / "output" / "tables"
REGISTER = ROOT / "INSIGHT_REGISTER.md"

NAMA_HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]


# ---------- format angka gaya Indonesia ----------
def ribu(x) -> str:
    return f"{int(round(x)):,}".replace(",", ".")


def des(x, n=1) -> str:
    return f"{x:,.{n}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def rp_jt(x) -> str:
    return f"Rp{des(x / 1e6, 2)} juta"


def pct(a, b) -> float:
    return float(a) / float(b) * 100 if b else 0.0


# ---------- 1. kolom turunan ----------
def tambah_kolom_turunan(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    awal = df["tanggal_pesanan"].min()
    df["hari_ke"] = (df["tanggal_pesanan"] - awal).dt.days + 1
    # minggu ke: blok 7 hari dihitung dari 20 Feb 2025 (minggu ke-7 hanya 1 hari, 3 Apr)
    df["minggu_ke"] = (df["hari_ke"] - 1) // 7 + 1
    df["nama_hari"] = df["tanggal_pesanan"].dt.day_of_week.map(lambda i: NAMA_HARI[i])
    df["periode"] = np.where(df["hari_ke"] <= 21, "Paruh 1 (20 Feb - 12 Mar)",
                             "Paruh 2 (13 Mar - 3 Apr)")
    # status pelanggan: Baru = transaksi pertama pelanggan di data atau kode NN (pembeli sekali)
    urutan = df.groupby("kode_pelanggan").cumcount()
    df["status_pelanggan"] = np.where(
        (urutan == 0) | df["kode_pelanggan"].str.startswith("NN"), "Baru", "Lama")
    # pinjam galon: transaksi yang memakai galon pinjaman depo
    df["pinjam_galon"] = df["galon_dipakai"] > 0
    df["jenis_transaksi"] = np.where(df["pinjam_galon"], "Pinjam galon depo", "Tukar galon")
    df["selisih_galon"] = df["galon_kembali"] - df["jumlah_galon_dipesan"]
    df["galon_belum_kembali"] = (-df["selisih_galon"]).clip(lower=0)
    df["galon_lebih_kembali"] = df["selisih_galon"].clip(lower=0)
    df["harga_per_galon"] = df["total_harga"] / df["jumlah_galon_dipesan"]
    return df


def ringkas(g: pd.DataFrame) -> pd.Series:
    galon = g["jumlah_galon_dipesan"].sum()
    blm = g["galon_belum_kembali"].sum()
    return pd.Series({
        "transaksi": len(g),
        "galon": galon,
        "galon_belum_kembali": blm,
        "pct_belum_kembali": round(pct(blm, galon), 1),
        "galon_dipinjamkan": g["galon_dipakai"].sum(),
        "omzet": g["total_harga"].sum(),
    })


def main() -> None:
    df = pd.read_csv(CLEAN, dtype={"id_pesanan": str}, parse_dates=["tanggal_pesanan"])
    df = tambah_kolom_turunan(df)
    df.to_csv(PROCESSED, index=False, date_format="%Y-%m-%d")
    m = {}

    # ---------- 2. KPI ----------
    tot_trx = len(df)
    tot_galon = int(df["jumlah_galon_dipesan"].sum())
    tot_blm = int(df["galon_belum_kembali"].sum())
    m["kpi"] = {
        "total_pesanan": tot_trx,
        "total_galon": tot_galon,
        "rata_galon_per_transaksi": round(tot_galon / tot_trx, 2),
        "galon_belum_kembali": tot_blm,
        "pct_belum_kembali": round(pct(tot_blm, tot_galon), 1),
        "galon_dipinjamkan": int(df["galon_dipakai"].sum()),
        "transaksi_kurang_kembali": int((df["galon_belum_kembali"] > 0).sum()),
        "transaksi_lebih_kembali": int((df["galon_lebih_kembali"] > 0).sum()),
        "galon_lebih_kembali": int(df["galon_lebih_kembali"].sum()),
        "total_omzet": int(df["total_harga"].sum()),
        "jumlah_hari": int(df["tanggal_pesanan"].nunique()),
        "pelanggan_terdaftar": int(df.loc[~df["kode_pelanggan"].str.startswith("NN"), "kode_pelanggan"].nunique()),
        "transaksi_nn": int(df["kode_pelanggan"].str.startswith("NN").sum()),
    }

    # ---------- 3. Tabel ringkasan ----------
    tabel = {
        "per_jenis_galon": df.groupby("jenis_galon").apply(ringkas, include_groups=False),
        "per_jenis_transaksi": df.groupby("jenis_transaksi").apply(ringkas, include_groups=False),
        "per_karyawan": df.groupby("kode_karyawan").apply(ringkas, include_groups=False),
        "per_minggu": df.groupby("minggu_ke").apply(ringkas, include_groups=False),
        "per_periode": df.groupby("periode").apply(ringkas, include_groups=False),
        "per_hari": df.groupby("nama_hari").apply(ringkas, include_groups=False).reindex(NAMA_HARI),
        "per_tanggal": df.groupby("tanggal_pesanan").apply(ringkas, include_groups=False),
        "per_status_pelanggan": df.groupby("status_pelanggan").apply(ringkas, include_groups=False),
    }
    for nama, t in tabel.items():
        t.to_csv(TABLES / f"{nama}.csv")

    # ---------- 4. Insight 1: kontribusi transaksi pinjam galon ----------
    pj = df[df["pinjam_galon"]]
    tk = df[~df["pinjam_galon"]]
    m["i1"] = {
        "trx_pinjam": len(pj),
        "pct_trx_pinjam": round(pct(len(pj), tot_trx), 1),
        "blm_pinjam": int(pj["galon_belum_kembali"].sum()),
        "pct_blm_dari_pinjam": round(pct(pj["galon_belum_kembali"].sum(), tot_blm), 1),
        "pct_belum_kembali_tukar": round(pct(tk["galon_belum_kembali"].sum(), tk["jumlah_galon_dipesan"].sum()), 1),
        "blm_tukar": int(tk["galon_belum_kembali"].sum()),
        "galon_tukar": int(tk["jumlah_galon_dipesan"].sum()),
        "pelanggan_pinjam": int(pj["kode_pelanggan"].nunique()),
        "pct_blm_dari_tukar": round(pct(tk["galon_belum_kembali"].sum(), tot_blm), 1),
        # siapa peminjamnya: status Lama = sudah pernah bertransaksi sebelumnya di data
        "pinjam_lama": int(pj.loc[pj["status_pelanggan"] == "Lama", "galon_dipakai"].sum()),
        "pct_pinjam_lama": round(pct(pj.loc[pj["status_pelanggan"] == "Lama", "galon_dipakai"].sum(), pj["galon_dipakai"].sum()), 1),
        "pelanggan_pinjam_berulang": int((pj.groupby("kode_pelanggan").size() > 1).sum()),
    }
    _kali = pj.groupby("kode_pelanggan").size().sort_values(ascending=False)
    m["i1"]["top_peminjam"], m["i1"]["top_peminjam_kali"] = _kali.index[0], int(_kali.iloc[0])

    # ---------- 5. Insight 2: volume naik, omzet turun (pergeseran jenis galon) ----------
    per = tabel["per_periode"]
    p1, p2 = per.index[0], per.index[1]
    mix = pd.crosstab(df["periode"], df["jenis_galon"], values=df["jumlah_galon_dipesan"],
                      aggfunc="sum", normalize="index") * 100
    mix_m = pd.crosstab(df["minggu_ke"], df["jenis_galon"], values=df["jumlah_galon_dipesan"],
                        aggfunc="sum", normalize="index").fillna(0) * 100
    hpg = df.groupby("jenis_galon")["harga_per_galon"].median()
    m["i2"] = {
        "galon_p1": int(per.loc[p1, "galon"]), "galon_p2": int(per.loc[p2, "galon"]),
        "omzet_p1": int(per.loc[p1, "omzet"]), "omzet_p2": int(per.loc[p2, "omzet"]),
        "chg_galon": round(pct(per.loc[p2, "galon"] - per.loc[p1, "galon"], per.loc[p1, "galon"]), 1),
        "chg_omzet": round(pct(per.loc[p2, "omzet"] - per.loc[p1, "omzet"], per.loc[p1, "omzet"]), 1),
        "premium_p1": round(mix.loc[p1, ["VIT", "CLEO"]].sum(), 1),
        "premium_p2": round(mix.loc[p2, ["VIT", "CLEO"]].sum(), 1),
        "premium_m1": round(mix_m.loc[1, ["VIT", "CLEO"]].sum(), 1),
        "premium_m6": round(mix_m.loc[6, ["VIT", "CLEO"]].sum(), 1),
        "harga_az": int(hpg["AZ"]), "harga_vit": int(hpg["VIT"]), "harga_cleo": int(hpg["CLEO"]),
        "omzet_premium_p1": int(df[(df["periode"] == p1) & (df["jenis_galon"] != "AZ")]["total_harga"].sum()),
        "omzet_premium_p2": int(df[(df["periode"] == p2) & (df["jenis_galon"] != "AZ")]["total_harga"].sum()),
        "pct_omzet_premium": round(pct(df[df["jenis_galon"] != "AZ"]["total_harga"].sum(), df["total_harga"].sum()), 1),
        "pct_galon_premium": round(pct(df[df["jenis_galon"] != "AZ"]["jumlah_galon_dipesan"].sum(), tot_galon), 1),
    }
    m["i2"]["rasio_harga"] = round(((m["i2"]["harga_vit"] + m["i2"]["harga_cleo"]) / 2) / m["i2"]["harga_az"], 1)

    # ---------- 6. Insight 3: anomali hari Sabtu ----------
    sab = df[df["nama_hari"] == "Sabtu"]
    lain = df[df["nama_hari"] != "Sabtu"]
    per_sabtu = sab.groupby("tanggal_pesanan").apply(ringkas, include_groups=False)
    pct_lain = pct(lain["galon_belum_kembali"].sum(), lain["jumlah_galon_dipesan"].sum())
    sab_tk, lain_tk = sab[~sab["pinjam_galon"]], lain[~lain["pinjam_galon"]]
    m["i3"] = {
        "pct_sabtu": round(pct(sab["galon_belum_kembali"].sum(), sab["jumlah_galon_dipesan"].sum()), 1),
        "pct_hari_lain": round(pct_lain, 1),
        "jumlah_sabtu": len(per_sabtu),
        "sabtu_di_atas": int((per_sabtu["pct_belum_kembali"] > pct_lain).sum()),
        "pinjam_sabtu": int(sab["galon_dipakai"].sum()),
        "pct_pinjam_sabtu": round(pct(sab["galon_dipakai"].sum(), df["galon_dipakai"].sum()), 1),
        "pct_trx_pinjam_sabtu": round(pct(sab["pinjam_galon"].sum(), len(sab)), 1),
        "pct_trx_pinjam_lain": round(pct(lain["pinjam_galon"].sum(), len(lain)), 1),
        "pct_tukar_sabtu": round(pct(sab_tk["galon_belum_kembali"].sum(), sab_tk["jumlah_galon_dipesan"].sum()), 1),
        "pct_tukar_lain": round(pct(lain_tk["galon_belum_kembali"].sum(), lain_tk["jumlah_galon_dipesan"].sum()), 1),
        "blm_sabtu": int(sab["galon_belum_kembali"].sum()),
        "pct_blm_dari_sabtu": round(pct(sab["galon_belum_kembali"].sum(), tot_blm), 1),
        "sabtu_min": round(per_sabtu["pct_belum_kembali"].min(), 1),
        "sabtu_max": round(per_sabtu["pct_belum_kembali"].max(), 1),
    }
    m["i3"]["selisih_pp"] = round(m["i3"]["pct_sabtu"] - m["i3"]["pct_hari_lain"], 1)
    # pembeli sekali (kode NN) di hari Sabtu: tidak bisa ditagih, jadi ditangani dengan jaminan galon
    sab_nn = sab[sab["kode_pelanggan"].str.startswith("NN")]
    sab_c = sab[~sab["kode_pelanggan"].str.startswith("NN")]
    lain_c = lain[~lain["kode_pelanggan"].str.startswith("NN")]
    m["i3"]["blm_sabtu_nn"] = int(sab_nn["galon_belum_kembali"].sum())
    m["i3"]["pct_blm_sabtu_nn"] = round(pct(sab_nn["galon_belum_kembali"].sum(), sab["galon_belum_kembali"].sum()), 1)
    m["i3"]["pct_sabtu_tanpa_nn"] = round(pct(sab_c["galon_belum_kembali"].sum(), sab_c["jumlah_galon_dipesan"].sum()), 1)
    m["i3"]["pct_lain_tanpa_nn"] = round(pct(lain_c["galon_belum_kembali"].sum(), lain_c["jumlah_galon_dipesan"].sum()), 1)

    # ---------- 7. Insight 4: konsentrasi pelanggan ----------
    reg = df[~df["kode_pelanggan"].str.startswith("NN")]
    pel = reg.groupby("kode_pelanggan").agg(
        transaksi=("id_pesanan", "size"), galon=("jumlah_galon_dipesan", "sum"),
        omzet=("total_harga", "sum"), galon_belum_kembali=("galon_belum_kembali", "sum"),
        galon_dipinjamkan=("galon_dipakai", "sum"), galon_lebih_kembali=("galon_lebih_kembali", "sum"))
    pel["saldo_galon_bersih"] = pel["galon_belum_kembali"] - pel["galon_lebih_kembali"]
    pel.sort_values("galon", ascending=False).to_csv(TABLES / "per_pelanggan.csv")
    top_g = pel.sort_values("galon", ascending=False).head(10)
    top_b = pel.sort_values(["galon_belum_kembali", "galon"], ascending=False).head(10)
    irisan = sorted(set(top_g.index) & set(top_b.index))
    m["i4"] = {
        "n_pelanggan": len(pel),
        "pct_pelanggan_top10": round(pct(10, len(pel)), 1),
        "pct_galon_top10": round(pct(top_g["galon"].sum(), tot_galon), 1),
        "pct_omzet_top10": round(pct(pel.sort_values("omzet", ascending=False).head(10)["omzet"].sum(), df["total_harga"].sum()), 1),
        "pct_blm_top10": round(pct(top_b["galon_belum_kembali"].sum(), tot_blm), 1),
        "blm_top10": int(top_b["galon_belum_kembali"].sum()),
        "top1_kode": top_b.index[0], "top1_blm": int(top_b.iloc[0]["galon_belum_kembali"]),
        "top1_pct": round(pct(top_b.iloc[0]["galon_belum_kembali"], tot_blm), 1),
        "irisan": len(irisan), "irisan_kode": irisan,
        "top10_blm_kode": list(top_b.index),
        "top10_blm_nilai": [int(x) for x in top_b["galon_belum_kembali"]],
        "pct_trx_top10": round(pct(pel.sort_values("transaksi", ascending=False).head(10)["transaksi"].sum(), tot_trx), 1),
    }

    # ---------- 8. Insight 5: gap SOP antar karyawan (transaksi tukar galon saja) ----------
    kar = tk.groupby("kode_karyawan").apply(ringkas, include_groups=False)
    tk_nosab = tk[tk["nama_hari"] != "Sabtu"].groupby("kode_karyawan").apply(ringkas, include_groups=False)
    m["i5"] = {
        "k01": kar.loc["K01", "pct_belum_kembali"], "k02": kar.loc["K02", "pct_belum_kembali"],
        "k03": kar.loc["K03", "pct_belum_kembali"],
        "k01_nosab": tk_nosab.loc["K01", "pct_belum_kembali"], "k02_nosab": tk_nosab.loc["K02", "pct_belum_kembali"],
        "k03_nosab": tk_nosab.loc["K03", "pct_belum_kembali"],
        "blm_k02": int(kar.loc["K02", "galon_belum_kembali"]), "galon_k02": int(kar.loc["K02", "galon"]),
    }
    m["i5"]["gap_pp"] = round(m["i5"]["k02"] - m["i5"]["k01"], 1)
    # potensi galon yang terselamatkan jika K02 setara K01
    m["i5"]["potensi_galon"] = int(round(m["i5"]["galon_k02"] * (m["i5"]["k02"] - m["i5"]["k01"]) / 100))
    hk = df.groupby(df["hari_ke"] >= 34)
    m["i5"]["trx_per_hari_k01k02"] = round(len(df[df["hari_ke"] <= 33]) / 33, 1)
    m["i5"]["trx_per_hari_k03"] = round(len(df[df["hari_ke"] >= 34]) / 10, 1)

    # ---------- 8b. Nilai finansial (saran dosen 8 Des 2026) ----------
    # Harga satu galon kosong di depo menurut pemilik: Rp55.000. Galon yang tidak kembali harus diganti galon baru.
    HARGA_GALON = 55000
    m["finansial"] = {
        "harga_galon": HARGA_GALON,
        "nilai_blm": m["kpi"]["galon_belum_kembali"] * HARGA_GALON,
        "nilai_pinjam": m["i1"]["blm_pinjam"] * HARGA_GALON,
        "nilai_sabtu": m["i3"]["blm_sabtu"] * HARGA_GALON,
        "nilai_top10": m["i4"]["blm_top10"] * HARGA_GALON,
        "nilai_potensi": m["i5"]["potensi_galon"] * HARGA_GALON,
        "omzet_turun": m["i2"]["omzet_p1"] - m["i2"]["omzet_p2"],
    }

    # ---------- 9. Data untuk chart ----------
    m["chart"] = {
        "mix_minggu": {str(k): {j: round(v, 1) for j, v in r.items()} for k, r in mix_m.iterrows()},
        "per_hari": tabel["per_hari"]["pct_belum_kembali"].to_dict(),
        "distribusi_jumlah": df["jumlah_galon_dipesan"].value_counts().sort_index().to_dict(),
    }
    m["distribusi"] = {
        "pct_1_3_galon": round(pct((df["jumlah_galon_dipesan"] <= 3).sum(), tot_trx), 1),
    }

    METRICS.write_text(json.dumps(m, indent=2, ensure_ascii=False, default=lambda o: o.item() if hasattr(o, "item") else str(o)), encoding="utf-8")
    tulis_register(m)
    print("Selesai. KPI:", m["kpi"])


def tulis_register(m: dict) -> None:
    k, i1, i2, i3, i4, i5 = m["kpi"], m["i1"], m["i2"], m["i3"], m["i4"], m["i5"]
    fn = m["finansial"]

    def jt(v):
        return f"Rp{des(v / 1e6)} juta"

    teks = f"""# INSIGHT REGISTER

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
| Jumlah record | {ribu(k['total_pesanan'])} |
| Jumlah variabel asli | 9 |
| Periode | 20 Februari sampai 3 April 2025 ({k['jumlah_hari']} hari) |
| Pelanggan terdaftar (kode C) | {k['pelanggan_terdaftar']} pelanggan |
| Transaksi pembeli sekali (kode NN) | {k['transaksi_nn']} transaksi |
| Catatan kolom | `kode_karyawan` adalah anonimisasi nama karyawan (di file mentah bernama `nama_karyawan`, di-rename saat cleaning) |

Kolom turunan: `hari_ke`, `minggu_ke` (blok 7 hari dari 20 Feb, minggu ke-7 hanya 1 hari), `nama_hari`, `periode` (Paruh 1 = hari 1 sampai 21, Paruh 2 = hari 22 sampai 43), `status_pelanggan` (Baru = transaksi pertama pelanggan di data atau kode NN), `pinjam_galon`, `jenis_transaksi` (Pinjam galon depo / Tukar galon), `selisih_galon`, `galon_belum_kembali`, `galon_lebih_kembali`, `harga_per_galon`.

## KPI final (5 KPI, semuanya tampil sebagai KPI card)

| No | KPI | Rumus | Nilai |
|---|---|---|---|
| 1 | Total Pesanan | Jumlah baris transaksi (`id_pesanan`) | **{ribu(k['total_pesanan'])} transaksi** |
| 2 | Total Galon Terjual | Sum `jumlah_galon_dipesan` | **{ribu(k['total_galon'])} galon** |
| 3 | Rata-rata Galon per Transaksi | Total Galon Terjual / Total Pesanan | **{des(k['rata_galon_per_transaksi'], 2)} galon** |
| 4 | Persentase Galon Belum Kembali | Sum(max(`jumlah_galon_dipesan` - `galon_kembali`, 0)) / Sum(`jumlah_galon_dipesan`) x 100% | **{des(k['pct_belum_kembali'])}%** ({ribu(k['galon_belum_kembali'])} dari {ribu(k['total_galon'])} galon) |
| 5 | Galon Dipinjamkan Depo | Sum `galon_dipakai` | **{ribu(k['galon_dipinjamkan'])} galon** |

Aturan KPI 4: kelebihan galon kembali dihitung 0 dan tidak dikurangkan dari kekurangan transaksi lain.
Angka pendukung KPI 4: {k['transaksi_kurang_kembali']} transaksi kurang kembali, {k['transaksi_lebih_kembali']} transaksi kelebihan kembali ({k['galon_lebih_kembali']} galon, tidak dinetting).
Angka pendukung lain: total omzet {rp_jt(k['total_omzet'])}, {des(m['distribusi']['pct_1_3_galon'])}% transaksi berisi 1 sampai 3 galon.
Nilai finansial: harga satu galon kosong Rp{ribu(fn['harga_galon'])}, sehingga {ribu(k['galon_belum_kembali'])} galon belum kembali senilai {jt(fn['nilai_blm'])}.

## Insight utama (5 insight)

### Insight 1. Galon belum kembali berasal dari dua masalah berbeda (KONTRIBUSI)
- WHAT: Angka {des(k['pct_belum_kembali'])}% galon belum kembali, atau {ribu(k['galon_belum_kembali'])} galon, terdiri dari dua bagian. Sebanyak {i1['blm_pinjam']} galon atau {des(i1['pct_blm_dari_pinjam'])}% adalah galon pinjaman depo, padahal transaksi pinjam hanya {des(i1['pct_trx_pinjam'])}% dari seluruh transaksi. Sisanya, {i1['blm_tukar']} galon atau {des(i1['pct_blm_dari_tukar'])}%, adalah kekurangan galon kosong saat tukar biasa. Galon pinjaman ternyata bukan untuk pelanggan baru. Sebanyak {des(i1['pct_pinjam_lama'])}% galon pinjaman dipinjam pelanggan lama, dan {i1['pelanggan_pinjam_berulang']} dari {i1['pelanggan_pinjam']} peminjam meminjam lebih dari sekali, {i1['top_peminjam']} bahkan sampai {i1['top_peminjam_kali']} kali.
- WHY: Depo tidak punya catatan saldo pinjaman, jadi pelanggan yang pinjaman lamanya belum kembali tetap bisa meminjam lagi. Kekurangan saat tukar terjadi karena galon kosong tidak selalu dihitung di kasir.
- SO WHAT: Dua masalah ini butuh dua solusi berbeda. Jika hanya dilihat sebagai satu angka {des(k['pct_belum_kembali'])}%, depo bisa salah sasaran. Dengan harga galon kosong Rp{ribu(fn['harga_galon'])}, seluruh galon yang belum kembali senilai {jt(fn['nilai_blm'])}, dan galon pinjaman sendiri senilai {jt(fn['nilai_pinjam'])}.
- NOW WHAT: Untuk pinjaman, buat buku saldo pinjaman galon per pelanggan dengan tenggat kembali, dan pinjamkan galon lagi hanya jika pinjaman lama sudah kembali. Untuk kekurangan saat tukar, hitung galon kosong di kasir seperti pada Insight 5.
- Angka pendukung: {i1['trx_pinjam']} transaksi pinjam dari {i1['pelanggan_pinjam']} kode pelanggan. Pada transaksi pinjam, galon belum kembali selalu sama dengan galon pinjaman karena galon_kembali bernilai 0.

### Insight 2. Galon makin laku, omzet justru turun (TREN dan GAP)
- WHAT: Dari Paruh 1, yaitu 20 Feb sampai 12 Mar, ke Paruh 2, yaitu 13 Mar sampai 3 Apr, galon terjual naik {des(i2['chg_galon'])}% dari {ribu(i2['galon_p1'])} menjadi {ribu(i2['galon_p2'])} galon. Sebaliknya, omzet turun {des(abs(i2['chg_omzet']))}% dari {rp_jt(i2['omzet_p1'])} menjadi {rp_jt(i2['omzet_p2'])}. Penyebabnya, porsi galon VIT dan CLEO turun dari {des(i2['premium_p1'])}% ke {des(i2['premium_p2'])}%. Pada minggu ke-1 porsinya {des(i2['premium_m1'])}%, sedangkan pada minggu ke-6 tinggal {des(i2['premium_m6'])}%.
- WHY: Harga per galon VIT Rp{ribu(i2['harga_vit'])} dan CLEO Rp{ribu(i2['harga_cleo'])}, sekitar {des(i2['rasio_harga'])} kali harga AZ yang Rp{ribu(i2['harga_az'])}. Kemungkinan pelanggan beralih ke AZ yang lebih murah. Penurunan ini bertepatan dengan bulan Ramadan 2025, 1 sampai 30 Maret, saat pengeluaran rumah tangga bergeser. Kemungkinan lain, pasokan VIT dan CLEO tersendat.
- SO WHAT: Depo yang terlihat ramai belum tentu untung. VIT dan CLEO hanya {des(i2['pct_galon_premium'])}% galon tetapi {des(i2['pct_omzet_premium'])}% omzet, jadi kehilangan sedikit pembeli VIT atau CLEO berdampak besar ke pendapatan.
- NOW WHAT: Pantau omzet AZ, VIT, dan CLEO tiap minggu, bukan hanya jumlah galon. Pastikan stok VIT dan CLEO aman, dan tanyakan langsung ke pelanggan VIT atau CLEO yang berhenti membeli.
- Angka pendukung: omzet VIT+CLEO Paruh 1 {rp_jt(i2['omzet_premium_p1'])}, Paruh 2 {rp_jt(i2['omzet_premium_p2'])}.

### Insight 3. Sabtu adalah hari dengan galon tidak kembali terbanyak (ANOMALI dan POLA)
- WHAT: Pada hari Sabtu, {des(i3['pct_sabtu'])}% galon belum kembali, hampir 2 kali hari lain yang {des(i3['pct_hari_lain'])}%, dengan selisih {des(i3['selisih_pp'])} poin persen. Pola ini konsisten karena {i3['sabtu_di_atas']} dari {i3['jumlah_sabtu']} hari Sabtu berada di atas rata-rata hari lain, dengan rentang {des(i3['sabtu_min'])}% sampai {des(i3['sabtu_max'])}%.
- WHY: Sabtu menjadi hari pelanggan meminjam galon. Sebanyak {des(i3['pct_trx_pinjam_sabtu'])}% transaksi Sabtu adalah pinjam galon, sedangkan hari lain hanya {des(i3['pct_trx_pinjam_lain'])}%, dan Sabtu menyumbang {des(i3['pct_pinjam_sabtu'])}% seluruh galon pinjaman. Bahkan pada transaksi tukar biasa, Sabtu tetap lebih tinggi, {des(i3['pct_tukar_sabtu'])}% dibanding {des(i3['pct_tukar_lain'])}%, kemungkinan karena pelanggan akhir pekan tidak membawa galon kosong.
- SO WHAT: Satu hari dalam seminggu menyumbang {des(i3['pct_blm_dari_sabtu'])}% seluruh galon belum kembali, yaitu {i3['blm_sabtu']} galon senilai {jt(fn['nilai_sabtu'])}.
- NOW WHAT: Catat Sabtu, tagih Senin, dan minta pembeli sekali membayar jaminan galon. Setiap Sabtu catat nama dan jumlah galon yang belum kembali dari pelanggan terdaftar, lalu tagih pada hari Senin. Pembeli sekali tidak bisa dihubungi kembali, jadi galon hanya dibawa pulang jika ada galon kosong pengganti atau uang jaminan galon yang dikembalikan saat galon kembali.
- Angka pendukung: pembeli sekali hanya menyumbang {i3['blm_sabtu_nn']} galon atau {des(i3['pct_blm_sabtu_nn'])}% dari galon belum kembali hari Sabtu. Tanpa mereka, Sabtu tetap {des(i3['pct_sabtu_tanpa_nn'])}% dibanding hari lain {des(i3['pct_lain_tanpa_nn'])}%.

### Insight 4. 10 pelanggan inti: sumber omzet sekaligus pemegang galon terbanyak (KONSENTRASI)
- WHAT: Dari {i4['n_pelanggan']} pelanggan terdaftar, 10 pelanggan dengan pembelian terbanyak, atau {des(i4['pct_pelanggan_top10'])}% pelanggan, membeli {des(i4['pct_galon_top10'])}% galon. Sementara itu, 10 pelanggan yang paling banyak menahan galon memegang {des(i4['pct_blm_top10'])}% galon belum kembali, yaitu {i4['blm_top10']} galon, dan {i4['irisan']} di antaranya adalah pelanggan yang sama. Pelanggan {i4['top1_kode']} sendiri menahan {i4['top1_blm']} galon atau {des(i4['top1_pct'])}%.
- WHY: Pelanggan inti memesan paling sering dan dalam jumlah banyak, sehingga selisih kecil per transaksi menumpuk menjadi saldo galon besar.
- SO WHAT: Masalah galon tidak tersebar merata. Menangani 10 pelanggan sudah menyentuh hampir separuh galon yang belum kembali, yaitu {i4['blm_top10']} galon senilai {jt(fn['nilai_top10'])}, tanpa perlu mengganggu pelanggan lain.
- NOW WHAT: Rekonsiliasi saldo galon 10 pelanggan inti setiap minggu, dan jadikan pengembalian tepat waktu sebagai syarat program loyalitas, misalnya diskon isi ulang ke-10.
- Angka pendukung: 10 pelanggan dengan omzet terbesar menyumbang {des(i4['pct_omzet_top10'])}% omzet. 10 pelanggan teratas berdasarkan galon belum kembali: {', '.join(f'{a} {b} galon' for a, b in zip(i4['top10_blm_kode'], i4['top10_blm_nilai']))}.

### Insight 5. Tingkat galon belum kembali berbeda antarkaryawan (GAP SOP)
- WHAT: Pada transaksi tukar galon biasa, galon belum kembali saat dilayani K02 sebesar {des(i5['k02'])}%, lebih tinggi {des(i5['gap_pp'])} poin persen dari K01 yang {des(i5['k01'])}% dan K03 yang {des(i5['k03'])}%. Gap ini tetap ada walau hari Sabtu dikeluarkan, dengan K02 {des(i5['k02_nosab'])}%, K01 {des(i5['k01_nosab'])}%, dan K03 {des(i5['k03_nosab'])}%.
- WHY: Belum ada SOP pengecekan galon kosong yang seragam, sehingga pengecekan bergantung pada kebiasaan masing-masing karyawan.
- SO WHAT: Jika K02 setara K01, sekitar {i5['potensi_galon']} galon tambahan senilai {jt(fn['nilai_potensi'])} bisa kembali dalam periode ini. K03 yang bekerja sendiri melayani rata-rata {des(i5['trx_per_hari_k03'])} transaksi per hari, hampir sama dengan dua karyawan bergantian yang {des(i5['trx_per_hari_k01k02'])} transaksi per hari, tetapi tetap menjaga tingkat rendah. Jadi beban kerja kemungkinan bukan penyebabnya. Evaluasi penerapan SOP diperlukan untuk mengetahui penyebab perbedaan ini.
- NOW WHAT: Hitung stok galon kosong setiap ganti shift atau saat tutup depo, lalu cocokkan dengan catatan transaksi shift tersebut. Tinjau angka per karyawan tiap minggu sebagai bahan evaluasi, bukan hukuman.

## Ringkasan insight satu baris (untuk poster, PPT, dashboard)

1. {des(k['pct_belum_kembali'])}% galon belum kembali = {i1['blm_pinjam']} galon pinjaman ({des(i1['pct_pinjam_lama'])}% dipinjam pelanggan lama) + {i1['blm_tukar']} galon kurang saat tukar.
2. Galon terjual naik {des(i2['chg_galon'])}%, tetapi omzet turun {des(abs(i2['chg_omzet']))}% karena porsi VIT+CLEO turun dari {des(i2['premium_p1'])}% ke {des(i2['premium_p2'])}%.
3. Sabtu: {des(i3['pct_sabtu'])}% galon belum kembali, hampir 2 kali hari lain ({des(i3['pct_hari_lain'])}%), terjadi di {i3['sabtu_di_atas']} dari {i3['jumlah_sabtu']} Sabtu.
4. 10 pelanggan ({des(i4['pct_pelanggan_top10'])}%) membeli {des(i4['pct_galon_top10'])}% galon dan menahan {des(i4['pct_blm_top10'])}% galon belum kembali.
5. Galon belum kembali saat dilayani K02 {des(i5['k02'])}% vs K01 {des(i5['k01'])}% (transaksi tukar biasa).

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
"""
    REGISTER.write_text(teks, encoding="utf-8")


if __name__ == "__main__":
    main()
