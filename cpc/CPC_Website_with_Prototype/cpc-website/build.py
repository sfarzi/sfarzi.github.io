"""Build a single offline HTML document from the documented source files.
Run with Python 3: python build.py. No dependencies or network access required.
The source figure PNGs are bundled in assets and inlined as data URIs.
"""
from pathlib import Path
import base64
root=Path(__file__).resolve().parent
src=root/'src'
html=(src/'index.template.html').read_text()
for key,name in [('CSS','style.css'),('CONTENT','content.js'),('ENGINE','engine.js'),('APP','app.js')]:
    content=(src/name).read_text()
    if key=='APP':
        for token,filename in [('WHY','double-invisibility.png'),('REALITIES','three-realities.png'),('WORKFLOW','workflow.png')]:
            uri='data:image/png;base64,'+base64.b64encode((root/'assets'/filename).read_bytes()).decode()
            content=content.replace(f'__FIG_{token}__',uri)
    html=html.replace(f'/*__{key}__*/',content)
(root/'index.html').write_text(html)
print('Built',root/'index.html',len(html),'characters')
