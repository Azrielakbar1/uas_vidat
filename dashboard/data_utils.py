"""
Fungsi olah data untuk dashboard (pure pandas, tanpa Streamlit/Plotly).
Dipisah agar bisa diuji tanpa menjalankan dashboard.
"""
from pathlib import Path
import json
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "dataset_processed.csv"
METRICS = ROOT / "output" / "metrics.json"
REGISTER = ROOT / "INSIGHT_REGISTER.md"

NAMA_HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
JENIS = ["AZ", "VIT", "CLEO"]

# Palet dashboard disamakan dengan poster (7 Des 2026): Midnight Navy #0E1B36, Dark Blue #2F5FA7,
# Sunset Orange #FF6B35. VIT dan CLEO tetap teal dan ungu. Lolos validator palet dataviz terhadap kartu putih.
WARNA = {
    "navy": "#0E1B36",       # judul, teks penting
    "AZ": "#2F5FA7",
    "VIT": "#1BA39C",
    "CLEO": "#7A5AC8",
    "kembali": "#5B8BD0",    # galon kembali / normal
    "bocor": "#FF6B35",      # galon belum kembali / perlu perhatian
    "abu": "#C3CAD6",        # pembanding yang tidak disorot
    "teks": "#0E1B36",
    "teks2": "#5A6478",
    "grid": "#DDE3EC",
    "latar": "#F2F5FA",
    # warna permukaan untuk dashboard
    "kartu": "#FFFFFF",
    "grid2": "#E8ECF2",
    "sorot": "#EEF2F8",
    "catatan": "#E6EEF8",
    "catatan_label": "#2F5FA7",
    "stabilo": "#BCD0EC",    # stabilo tipis di angka kalimat penjelas
    "caption": "#4A5468",
    "seq": [(255, 226, 214), (255, 107, 53), (163, 52, 14)],
}

# Tema gelap: hue sama dengan palet poster, langkah disesuaikan supaya terbaca di latar gelap.
# Divalidasi dengan validator palet dataviz terhadap kartu #161B22, semua cek lolos.
WARNA_GELAP = {
    "navy": "#8FB0D6",
    "AZ": "#4C80D0",
    "VIT": "#26A88A",
    "CLEO": "#9C84E6",
    "kembali": "#6F9BDB",
    "bocor": "#F5652F",
    "abu": "#6B7685",
    "teks": "#E6EAF0",
    "teks2": "#9AA4B2",
    "grid": "#2A313C",
    "latar": "#0D1117",
    "kartu": "#161B22",
    "grid2": "#222934",
    "sorot": "#1C232D",
    "catatan": "#172A48",
    "catatan_label": "#8FB4EA",
    "stabilo": "#2B4A7A",
    "caption": "#A3ADBA",
    "seq": [(64, 36, 24), (245, 101, 47), (255, 190, 160)],
}


def load_data() -> pd.DataFrame:
    df = pd.read_csv(DATA, dtype={"id_pesanan": str}, parse_dates=["tanggal_pesanan"])
    df["pinjam_galon"] = df["pinjam_galon"].astype(str).str.lower().eq("true")
    return df


def load_metrics() -> dict:
    return json.loads(METRICS.read_text(encoding="utf-8"))


def load_detail_insight() -> dict:
    """WHAT, WHY, SO WHAT, NOW WHAT tiap insight, dibaca dari INSIGHT_REGISTER.md (sumber yang sama dengan laporan)."""
    import re
    teks = REGISTER.read_text(encoding="utf-8")
    hasil = {}
    for blok in re.split(r"^### Insight ", teks, flags=re.M)[1:]:
        no = int(blok.split(".", 1)[0])
        hasil[no] = {k: m.group(1).strip() for k in ["WHAT", "WHY", "SO WHAT", "NOW WHAT"]
                     if (m := re.search(rf"^- {k}: (.+)$", blok, flags=re.M))}
    return hasil


def filter_data(df, tgl_awal, tgl_akhir, jenis, karyawan, transaksi, status):
    m = (
        df["tanggal_pesanan"].between(pd.Timestamp(tgl_awal), pd.Timestamp(tgl_akhir))
        & df["jenis_galon"].isin(jenis)
        & df["kode_karyawan"].isin(karyawan)
        & df["jenis_transaksi"].isin(transaksi)
        & df["status_pelanggan"].isin(status)
    )
    return df[m]


def kpi(df) -> dict:
    n = len(df)
    galon = int(df["jumlah_galon_dipesan"].sum())
    blm = int(df["galon_belum_kembali"].sum())
    return {
        "total_pesanan": n,
        "total_galon": galon,
        "rata": galon / n if n else 0.0,
        "pct_blm": blm / galon * 100 if galon else 0.0,
        "galon_blm": blm,
        "dipinjamkan": int(df["galon_dipakai"].sum()),
        "omzet": int(df["total_harga"].sum()),
    }


def harian(df) -> pd.DataFrame:
    g = df.groupby("tanggal_pesanan").agg(
        galon=("jumlah_galon_dipesan", "sum"),
        belum=("galon_belum_kembali", "sum"),
        transaksi=("id_pesanan", "size"),
        omzet=("total_harga", "sum"),
    ).reset_index()
    g["pct_belum"] = g["belum"] / g["galon"] * 100
    return g


def komposisi_minggu(df, nilai="jumlah_galon_dipesan") -> pd.DataFrame:
    """Porsi (%) tiap jenis galon per minggu. Minggu ke-7 (1 hari) dibuang agar tidak menyesatkan."""
    d = df[df["minggu_ke"] <= 6]
    t = d.pivot_table(index="minggu_ke", columns="jenis_galon", values=nilai,
                      aggfunc="sum", fill_value=0)
    t = t.reindex(columns=[j for j in JENIS if j in t.columns])
    total = t.sum(axis=1)
    pct = t.div(total.where(total > 0), axis=0).fillna(0) * 100
    pct.index = [f"M{i}" for i in pct.index]
    return pct


def per_hari(df) -> pd.DataFrame:
    g = df.groupby("nama_hari").agg(
        galon=("jumlah_galon_dipesan", "sum"), belum=("galon_belum_kembali", "sum"),
        transaksi=("id_pesanan", "size"),
    ).reindex(NAMA_HARI).dropna().reset_index()
    g["pct_belum"] = g["belum"] / g["galon"] * 100
    return g


def kontribusi_transaksi(df) -> pd.DataFrame:
    """Porsi jumlah transaksi vs porsi galon belum kembali per jenis transaksi."""
    g = df.groupby("jenis_transaksi").agg(
        transaksi=("id_pesanan", "size"), belum=("galon_belum_kembali", "sum"))
    g["% transaksi"] = g["transaksi"] / g["transaksi"].sum() * 100
    tot_b = g["belum"].sum()
    g["% galon belum kembali"] = g["belum"] / tot_b * 100 if tot_b else 0
    return g.reset_index()


def pct_pinjam_lama(df) -> float:
    """Porsi galon pinjaman yang dipinjam pelanggan berstatus Lama."""
    tot = df["galon_dipakai"].sum()
    return df.loc[df["status_pelanggan"] == "Lama", "galon_dipakai"].sum() / tot * 100 if tot else 0.0


def top_pelanggan(df, n=10) -> pd.DataFrame:
    d = df[~df["kode_pelanggan"].str.startswith("NN")]
    g = d.groupby("kode_pelanggan").agg(
        belum=("galon_belum_kembali", "sum"), galon=("jumlah_galon_dipesan", "sum"),
        transaksi=("id_pesanan", "size"),
    )
    g = g[g["belum"] > 0].sort_values(["belum", "galon"], ascending=False).head(n)
    return g.reset_index()


def per_karyawan_tukar(df) -> pd.DataFrame:
    d = df[~df["pinjam_galon"]]
    g = d.groupby("kode_karyawan").agg(
        galon=("jumlah_galon_dipesan", "sum"), belum=("galon_belum_kembali", "sum"),
        transaksi=("id_pesanan", "size"),
    )
    g["pct_belum"] = g["belum"] / g["galon"] * 100
    return g.reset_index()


def distribusi_jumlah(df) -> pd.DataFrame:
    g = df["jumlah_galon_dipesan"].value_counts().sort_index().rename_axis("jumlah").reset_index(name="transaksi")
    return g


def kpi_harian(df) -> pd.DataFrame:
    """Nilai KPI per hari untuk sparkline di KPI card."""
    g = df.groupby("tanggal_pesanan").agg(
        transaksi=("id_pesanan", "size"), galon=("jumlah_galon_dipesan", "sum"),
        belum=("galon_belum_kembali", "sum"), dipinjam=("galon_dipakai", "sum"),
    )
    g["rata"] = g["galon"] / g["transaksi"]
    g["pct_belum"] = g["belum"] / g["galon"] * 100
    return g


def bagi_dua_periode(df):
    """Membagi data terfilter menjadi paruh awal dan paruh akhir (berdasarkan jumlah hari) untuk delta KPI."""
    hari = sorted(df["tanggal_pesanan"].unique())
    if len(hari) < 2:
        return None, None
    batas = hari[len(hari) // 2]
    return df[df["tanggal_pesanan"] < batas], df[df["tanggal_pesanan"] >= batas]


SEGMEN = ["Pelanggan inti", "Pelanggan tetap", "Pelanggan jarang", "Pembeli sekali"]


def segmen_pelanggan(df) -> pd.DataFrame:
    """Satu baris per pelanggan untuk treemap: frekuensi transaksi, galon, galon belum kembali, dan segmennya.

    Pelanggan inti   = 10 pelanggan terdaftar dengan transaksi terbanyak (pada data terfilter)
    Pelanggan tetap  = pelanggan terdaftar lain dengan 3 transaksi atau lebih
    Pelanggan jarang = pelanggan terdaftar dengan 1 sampai 2 transaksi
    Pembeli sekali   = semua kode NN, digabung menjadi satu kotak (tiap kode hanya muncul sekali)
    """
    nn = df["kode_pelanggan"].str.startswith("NN")
    g = df[~nn].groupby("kode_pelanggan").agg(
        transaksi=("id_pesanan", "size"), galon=("jumlah_galon_dipesan", "sum"),
        belum=("galon_belum_kembali", "sum")).reset_index()
    g = g.sort_values(["transaksi", "galon"], ascending=False)
    g["segmen"] = "Pelanggan tetap"
    g.loc[g["transaksi"] <= 2, "segmen"] = "Pelanggan jarang"
    g.loc[g.index[:10], "segmen"] = "Pelanggan inti"
    if nn.any():
        d = df[nn]
        g = pd.concat([g, pd.DataFrame([{"kode_pelanggan": f"NN, {nn.sum()} pembeli", "transaksi": int(nn.sum()),
                                         "galon": int(d["jumlah_galon_dipesan"].sum()),
                                         "belum": int(d["galon_belum_kembali"].sum()), "segmen": "Pembeli sekali"}])],
                      ignore_index=True)
    return g


def fmt_ribu(x) -> str:
    return f"{int(round(x)):,}".replace(",", ".")


def fmt_des(x, n=1) -> str:
    return f"{x:,.{n}f}".replace(",", "X").replace(".", ",").replace("X", ".")
