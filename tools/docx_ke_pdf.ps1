# Mengubah .docx menjadi .pdf memakai Microsoft Word (Windows).
# Pemakaian: powershell -ExecutionPolicy Bypass -File tools\docx_ke_pdf.ps1 <file.docx> <file.pdf>
param([string]$Docx, [string]$Pdf)
$Docx = (Resolve-Path $Docx).Path
$Pdf = [System.IO.Path]::GetFullPath($Pdf)
$word = New-Object -ComObject Word.Application
$word.Visible = $false
try {
    $d = $word.Documents.Open($Docx, $false, $true)
    $d.Fields.Update() | Out-Null
    $d.SaveAs([ref]$Pdf, [ref]17)   # 17 = wdFormatPDF
    $d.Close([ref]$false)
    Write-Output "PDF: $Pdf"
} finally {
    try { $word.Quit() } catch { }
}
