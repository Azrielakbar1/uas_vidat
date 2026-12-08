import json, subprocess, sys, re
pdf=sys.argv[1]; import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); items=json.load(open('toc_items.json'))
try:
    n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',pdf],capture_output=True,text=True).stdout).group(1))
except (FileNotFoundError, AttributeError):  # pdfinfo tidak ada (misal di Windows): pakai pypdf
    from pypdf import PdfReader; n=len(PdfReader(pdf).pages)
txt=[subprocess.run(['pdftotext','-layout','-f',str(i),'-l',str(i),pdf,'-'],capture_output=True,text=True).stdout for i in range(1,n+1)]
lines=[[l.strip() for l in t.splitlines() if l.strip()] for t in txt]
def roman(i):
    v=[(10,'x'),(9,'ix'),(5,'v'),(4,'iv'),(1,'i')]; s=''
    for a,b in v:
        while i>=a: s+=b; i-=a
    return s
P={}
# front: first line of page equals title
for t in items['front']:
    for i,ls in enumerate(lines):
        if ls and ls[0]==t: P[t]=roman(i+1); break
p0=next(i for i,ls in enumerate(lines) if ls and ls[0]=='KONTEN')
norm=lambda s: re.sub(r'\s+',' ',s)
for t in items['isi']:
    for i in range(p0,n):
        if any(norm(l).startswith(norm(t)[:45]) for l in lines[i]): P[t]=i-p0+1; break
for kind,cnt in [('Tabel',items['tabel']),('Gambar',items['gambar'])]:
    for j in range(1,cnt+1):
        key=f'{kind} {j}.'
        for i in range(p0,n):
            if any(l.startswith(key) for l in lines[i]): P[key]=i-p0+1; break
miss=[t for t in items['isi'] if t not in P]+[t for t in items['front'] if t not in P]
print('missing',miss); json.dump(P,open('pages.json','w'),indent=1); print(P)
