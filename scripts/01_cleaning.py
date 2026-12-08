"""
01_cleaning.py
Verifikasi dan pembersihan dataset pesanan galon Depo Air Isi Ulang AZ-39.

Input : data/dataset_raw.csv  (1.000 record, 9 variabel)
Output: data/dataset_clean.csv
        output/tables/laporan_cleaning.txt

Langkah:
1. Cek struktur (jumlah baris, kolom, tipe data).
2. Cek data kosong dan duplikat.
3. Cek aturan data yang sudah dikunci (validasi bisnis).
4. Rename nama_karyawan -> kode_karyawan (anonimisasi).
5. id_pesanan jadi teks 4 digit (0001 ... 1000), tanggal jadi datetime.

Jalankan dari folder utama project:  python scripts/01_cleaning.py
"""
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "dataset_raw.csv"
CLEAN = ROOT / "data" / "dataset_clean.csv"
LOG = ROOT / "output" / "tables" / "laporan_cleaning.txt"

KOLOM_WAJIB = [
    "id_pesanan", "tanggal_pesanan", "kode_pelanggan", "jenis_galon",
    "jumlah_galon_dipesan", "galon_dipakai", "galon_kembali",
    "total_harga", "nama_karyawan",
]

log = []


def catat(teks: str) -> None:
    print(teks)
    log.append(teks)


def cek(kondisi: bool, pesan: str) -> None:
    status = "OK  " if kondisi else "GAGAL"
    catat(f"[{status}] {pesan}")
    if not kondisi:
        raise SystemExit(f"Validasi gagal: {pesan}")


def main() -> None:
    df = pd.read_csv(RAW)
    catat("=== 1. Struktur data mentah ===")
    catat(f"Jumlah baris: {len(df)} | Jumlah kolom: {df.shape[1]}")
    cek(list(df.columns) == KOLOM_WAJIB, "Nama dan urutan 9 kolom sesuai")
    cek(len(df) == 1000, "Jumlah record 1.000")

    catat("\n=== 2. Data kosong dan duplikat ===")
    catat(f"Sel kosong per kolom: {df.isna().sum().to_dict()}")
    cek(df.isna().sum().sum() == 0, "Tidak ada sel kosong")
    cek(df.duplicated().sum() == 0, "Tidak ada baris duplikat")
    cek(df["id_pesanan"].is_unique, "id_pesanan unik")

    catat("\n=== 3. Validasi aturan data ===")
    df["tanggal_pesanan"] = pd.to_datetime(df["tanggal_pesanan"], format="%Y-%m-%d")
    cek(df["tanggal_pesanan"].min() == pd.Timestamp("2025-02-20"), "Tanggal awal 20 Feb 2025")
    cek(df["tanggal_pesanan"].max() == pd.Timestamp("2025-04-03"), "Tanggal akhir 3 Apr 2025")
    cek(df["tanggal_pesanan"].nunique() == 43, "Ada 43 hari transaksi")
    cek(set(df["jenis_galon"]) == {"AZ", "VIT", "CLEO"}, "Jenis galon hanya AZ, VIT, CLEO")
    cek((df["jumlah_galon_dipesan"] >= 1).all(), "Jumlah galon dipesan minimal 1")
    cek((df[["galon_dipakai", "galon_kembali", "total_harga"]] >= 0).all().all(),
        "Tidak ada nilai negatif")
    cek((df["galon_dipakai"] <= df["jumlah_galon_dipesan"]).all(),
        "Galon dipinjamkan tidak melebihi galon dipesan")
    cek(df.loc[df["jenis_galon"] != "AZ", "jumlah_galon_dipesan"].max() <= 5,
        "VIT dan CLEO maksimal 5 galon per pesanan")
    sepuluh = df[df["jumlah_galon_dipesan"] == 10]
    cek(len(sepuluh) == 1 and sepuluh.iloc[0]["kode_pelanggan"] == "C029"
        and sepuluh.iloc[0]["tanggal_pesanan"] == pd.Timestamp("2025-03-31"),
        "Hanya 1 pesanan 10 galon (C029, 31 Mar 2025)")
    hari_ke = (df["tanggal_pesanan"] - df["tanggal_pesanan"].min()).dt.days + 1
    cek(set(df.loc[hari_ke <= 33, "nama_karyawan"]) == {"K01", "K02"},
        "K01 dan K02 bergantian sampai hari ke-33")
    cek(set(df.loc[hari_ke >= 34, "nama_karyawan"]) == {"K03"},
        "K03 sendiri mulai hari ke-34")
    nn = df[df["kode_pelanggan"].str.startswith("NN")]["kode_pelanggan"]
    cek(nn.is_unique, f"Kode NN unik setiap kemunculan ({len(nn)} transaksi)")

    catat("\n=== 4. Transformasi ===")
    df = df.rename(columns={"nama_karyawan": "kode_karyawan"})
    catat("Rename kolom nama_karyawan -> kode_karyawan")
    df["id_pesanan"] = df["id_pesanan"].astype(int).map(lambda x: f"{x:04d}")
    catat("id_pesanan diubah menjadi teks 4 digit (contoh: 0001)")
    for kol in ["kode_pelanggan", "jenis_galon", "kode_karyawan"]:
        df[kol] = df[kol].astype(str).str.strip().str.upper()
    catat("Teks kategori dirapikan (spasi dibuang, huruf besar)")
    df = df.sort_values(["tanggal_pesanan", "id_pesanan"]).reset_index(drop=True)

    df.to_csv(CLEAN, index=False, date_format="%Y-%m-%d")
    catat(f"\nDisimpan: {CLEAN.relative_to(ROOT)} ({len(df)} baris, {df.shape[1]} kolom)")
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text("\n".join(log), encoding="utf-8")


if __name__ == "__main__":
    main()
