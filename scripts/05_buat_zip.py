"""
05_buat_zip.py
Membuat ZIP pengumpulan: Nama_NIM_VISDAT_JudulProject.zip
Isi: Laporan (.pdf), Presentasi (.pptx), File Dashboard (folder project dashboard + data + scripts),
     Poster A3 (.pdf dan .png), Link GitHub (.txt), Link LinkedIn (.txt).
Jalankan dari folder utama project:  python scripts/05_buat_zip.py
"""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
NAMA = "MuhammadAzrielAkbar_2410817110011_VISDAT_PerputaranGalonDepoAZ39"
out = ROOT / "kumpul" / f"{NAMA}.zip"

wajib = {
    "Laporan UAS": ROOT / "laporan" / "LaporanUAS_2410817110011_MuhammadAzrielAkbar.pdf",
    "Presentasi UAS": ROOT / "presentasi" / "PPT_UAS_GalonAZ39.pptx",
    "Poster A3 (PDF)": ROOT / "poster" / "Poster_A3_GalonAZ39.pdf",
    "Poster A3 (PNG)": ROOT / "poster" / "Poster_A3_GalonAZ39.png",
    "Link GitHub": ROOT / "kumpul" / "Link_GitHub.txt",
    "Link LinkedIn": ROOT / "kumpul" / "Link_LinkedIn.txt",
}
for nama, p in wajib.items():
    if not p.exists():
        raise SystemExit(f"Belum ada: {nama} ({p})")
for nama in ["Link_GitHub.txt", "Link_LinkedIn.txt"]:
    if "USERNAME" in (ROOT / "kumpul" / nama).read_text() or "ISI-TAUTAN" in (ROOT / "kumpul" / nama).read_text():
        raise SystemExit(f"Isi dulu tautan asli di kumpul/{nama}")

dashboard_files = [ROOT / "requirements.txt", ROOT / "README.md", ROOT / "INSIGHT_REGISTER.md",
                   ROOT / ".streamlit" / "config.toml"]
for folder in ["dashboard", "scripts", "data"]:
    dashboard_files += [p for p in (ROOT / folder).rglob("*") if p.is_file() and "__pycache__" not in p.parts]
dashboard_files += [ROOT / "output" / "metrics.json"]

with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for p in wajib.values():
        z.write(p, p.name)
    for p in dashboard_files:
        z.write(p, Path("File_Dashboard_Streamlit") / p.relative_to(ROOT))
print("ZIP dibuat:", out)
