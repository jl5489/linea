"""把 src/ 里的文件按编号拼成单一的 linea.html。用法: python build.py"""
import re
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
js = '\n'.join(p.read_text(encoding='utf-8') for p in sorted(src.glob('*.js')))
html = (src / '00_head.html').read_text(encoding='utf-8') + js + '</script>\n</body>\n</html>\n'
(root / 'linea.html').write_text(html, encoding='utf-8', newline='\n')
# 网站首页: 转到游戏, 保留 ?room= 。聊天软件的链接预览读的是这一页, 所以带上同样的标签
tags = ''.join(re.findall(r'<(?:meta (?:name="(?:description|twitter)|property)|link )[^\n]*\n', html))
(root / 'index.html').write_text('<!DOCTYPE html><meta charset="utf-8"><title>LINEA 线外</title>\n' + tags + '<script>location.replace("linea.html"+location.search)</script><a href="linea.html">开始玩 LINEA</a>\n', encoding='utf-8', newline='\n')
print('linea.html', len(html.encode('utf-8')) // 1024, 'KB')
