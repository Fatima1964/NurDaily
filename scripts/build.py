"""Build the self-contained worker and SQL migration for deployment."""
from pathlib import Path
import base64, hashlib, json, shutil
root=Path(__file__).resolve().parent.parent
# Check the upstream text and its original license block before packaging.
if hashlib.sha256((root/'ui/assets/tanzil-uthmani.xml').read_bytes()).hexdigest() != '5ea5cbab9b4d031613a819a70822aff75e7c4500dea4946fc554b1bf84b7468a':
    raise ValueError("The bundled Quran text differs from the reviewed Tanzil 1.1 file.")
dist=root/'dist'
if dist.exists(): shutil.rmtree(dist)
(dist/'server').mkdir(parents=True)
mime={'.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.webp':'image/webp','.mp3':'audio/mpeg','.ttf':'font/ttf','.woff':'font/woff','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'}
assets={}
for path in sorted((root/'ui').rglob('*')):
    if not path.is_file():continue
    binary=path.suffix in ('.webp','.mp3','.ttf','.woff')
    assets['/'+path.relative_to(root/'ui').as_posix()]={'type':mime[path.suffix],'binary':binary,'body':base64.b64encode(path.read_bytes()).decode() if binary else path.read_bytes().decode('utf-8')}
assets['/']=assets['/index.html']
worker='const ASSETS='+json.dumps(assets,ensure_ascii=False,separators=(',',':'))+';\n'+(root/'ui/routine.js').read_text()+'\n'+(root/'server/calendar.mjs').read_text()+'\n'+(root/'server/worker.mjs').read_text()
(dist/'server/index.js').write_text(worker)
shutil.copytree(root/'drizzle',dist/'drizzle')
print('Built worker:',len(worker.encode()),'bytes')
