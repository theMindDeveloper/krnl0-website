"""Emit shared site navigation in plain HTML for GitHub Pages. Run after editing a partial."""
from pathlib import Path
import re, hashlib, sys
base = Path(__file__).resolve().parent
read = lambda file: file.read_text(encoding="utf-8")
items = [("index.html", "Overview"), ("index.html#tools", "Features"),
         ("server.html", "Server"), ("trmnl.html", "E-ink"), ("health.html", "Health"), ("skill.html", "AI skill")]
icons = {
    "AI skill": "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",
    "Overview": "M3 4h8v8H3zM15 4h6v16h-6zM3 16h8v4H3z",
    "Features": "M12 2v20M2 12h20M5 5l14 14M19 5 5 19",
    "Server": "M3 4h18v6H3zM3 14h18v6H3zM6 7h1M6 17h1",
    "E-ink": "M2 5h20v14H2zM6 9h6M6 13h12",
    "Health": "M1 12h5l4-9 5 18 3-9h5",
}
glyphs = [
    [67,70,76,120,76,70,67], [126,67,67,126,76,70,67],
    [99,115,123,111,103,99,99], [96,96,96,96,96,96,127],
    [62,99,103,107,115,99,62], [8,28,62,107,8,8,8],
]
def pixel_logo():
    out = []
    for i, rows in enumerate(glyphs):
        out.append(f'<g transform="translate({[0,8,16,24,32,41][i]} 0)">')
        for y, row in enumerate(rows):
            for x in range(7):
                if row & (64 >> x):
                    out.append(f'<rect x="{x}" y="{y}" width=".945" height=".945" rx=".105"/>')
        out.append('</g>')
    return ''.join(out)
for page in ('index','health','server','trmnl','download','privacy','skill','404'):
    file = base.parent / (page+'.html')
    text = read(file)
    if "--assets-only" not in sys.argv:
        if 'studio26.css' not in text:
            prefix = '/' if page=='404' else ''
            text = text.replace('</head>', f'<link rel="stylesheet" href="{prefix}studio26.css">\n</head>')
        version = re.search(r'data-krnl-v[^>]*>([\d.]+)',text)
        nav = []
        for path, label in items:
            active = ' aria-current="page"' if path == file.name else ''
            if page=='index' and '#' in path:
                path = path.removeprefix('index.html')
            nav.append(f'<a href="{path}"{active}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{icons[label]}"/></svg>{label}</a>')
        head = read(base/'header.html').replace('{{links}}',''.join(nav)).strip()
        foot = read(base/'footer.html').replace('{{pixels}}',pixel_logo()).replace('{{version}}',version[1] if version else '0.21.1').strip()
        text = re.sub(r'<header class="hd\b.*?</header>', lambda _:head,text,count=1,flags=re.S)
        text = re.sub(r'<footer class="(?:ft|site-foot)\b.*?</footer>',lambda _:foot,text,count=1,flags=re.S)
    def stamp(m):
        if "--assets-only" in sys.argv and len(sys.argv)>2 and Path(m[1]).stem not in sys.argv[2:]:
            return m[0]
        asset = base.parent / m[1].lstrip("/")
        return m[1]+'?v='+hashlib.sha256(asset.read_bytes()).hexdigest()[:10]
    text = re.sub(r'(?<=")(/?(?:skill|build|studio26|edition|live|navigation|study|v21|frame|ink|chapters|refine)\.(?:css|js))(?:\?v=\w+)?(?=")',stamp,text)
    if text != read(file): file.write_text(text,encoding="utf-8",newline="\n")

