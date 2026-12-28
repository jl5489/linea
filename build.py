"""把 src/ 里的文件按编号拼成单一的 linea.html。用法: python build.py"""
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
js = '\n'.join(p.read_text(encoding='utf-8') for p in sorted(src.glob('*.js')))
html = (src / '00_head.html').read_text(encoding='utf-8') + js + '</script>\n</body>\n</html>\n'
(root / 'linea.html').write_text(html, encoding='utf-8', newline='\n')
print('linea.html', len(html.encode('utf-8')) // 1024, 'KB')
