# Crea docs/ (la versione web per iPhone, pubblicata con GitHub Pages) a partire da www/ e web/.
import shutil, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
docs = root / 'docs'
shutil.rmtree(docs, ignore_errors=True)
shutil.copytree(root / 'www', docs)
shutil.copytree(root / 'web', docs, dirs_exist_ok=True)
p = docs / 'index.html'
s = p.read_text().replace('</head>', '<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="icona-180.png">\n</head>')
s = s.replace('</body>', "<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');</script></body>")
p.write_text(s)
(docs / '.nojekyll').touch()
