# Crea docs/ (la versione web per iPhone, pubblicata con GitHub Pages) a partire da www/ e web/.
import json, re, shutil, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
docs = root / 'docs'
# versione: letta dal manifest, usata dal gioco per capire se c'e' un aggiornamento
m = (root / 'AndroidManifest.xml').read_text()
v = json.dumps({'code': int(re.search(r'versionCode="(\d+)"', m)[1]), 'name': re.search(r'versionName="([^"]+)"', m)[1]})
(root / 'www' / 'version.js').write_text(f'window.APP_VERSION = {v};\n')
(root / 'update').mkdir(exist_ok=True)
(root / 'update' / 'version.json').write_text(v + '\n')
shutil.rmtree(docs, ignore_errors=True)
shutil.copytree(root / 'www', docs)
shutil.copytree(root / 'web', docs, dirs_exist_ok=True)
p = docs / 'index.html'
s = p.read_text().replace('</head>', '<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="icona-180.png">\n</head>')
s = s.replace('</body>', "<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');</script></body>")
p.write_text(s)
(docs / '.nojekyll').touch()
(docs / 'version.json').write_text(v + '\n')
