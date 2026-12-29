"""LINEA 同网络联机服务器。只用 Python 标准库。
只提供 linea.html 这一个文件, 其余路径一律 404; 比赛数据只在内存里转发, 不落盘。
用法: python linea_server.py [--local] [--port 8777] [--no-open]"""
import base64, hashlib, json, os, re, socket, struct, sys, threading, time, webbrowser, random
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
LOCAL = '--local' in sys.argv
PORT = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8777
MAXP, MAXMSG = 8, 2048
lock = threading.RLock()
players, state = {}, {'next': 1, 'busy': False, 'map': 0, 'len': 3, 'diff': 1, 'racers': set()}


def lan_ips():
    ips = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('192.0.2.1', 9)); ips.append(s.getsockname()[0]); s.close()
    except OSError: pass
    try: ips += socket.gethostbyname_ex(socket.gethostname())[2]
    except OSError: pass
    out = []
    for i in ips:
        if i not in out and not i.startswith(('127.', '169.254.')): out.append(i)
    return out[:3]


class Player:
    def __init__(self, sock): self.sock, self.id, self.name, self.paint, self.car, self.out = sock, 0, '', '', 0, threading.Lock()
    def send(self, m):
        d = m if isinstance(m, bytes) else json.dumps(m, ensure_ascii=False).encode()
        h = bytes([0x81]) + (bytes([len(d)]) if len(d) < 126 else bytes([126]) + struct.pack('>H', len(d)))
        try:
            with self.out: self.sock.sendall(h + d)
        except OSError: pass


def cast(m, skip=None):
    d = json.dumps(m, ensure_ascii=False).encode()
    with lock: ps = list(players.values())
    for p in ps:
        if p is not skip: p.send(d)


def roster():
    with lock:
        ps = [{'id': p.id, 'name': p.name, 'paint': p.paint, 'car': p.car} for p in sorted(players.values(), key=lambda q: q.id)]
        addr = [f'{i}:{PORT}' for i in lan_ips()] or [f'localhost:{PORT}']
        m = {'t': 'list', 'p': ps, 'busy': state['busy'], 'addr': addr}
    cast(m); cast({'t': 'opt', 'map': state['map'], 'len': state['len'], 'diff': state['diff']})


def num(v, lo, hi):
    v = float(v)
    if not lo <= v <= hi: raise ValueError
    return v


def handle(p, m):
    t = m.get('t')
    if t == 'hi' and not p.id:
        with lock:
            if len(players) >= MAXP: return False
            p.id = state['next']; state['next'] += 1
            p.name = ''.join(c for c in str(m.get('name', '')) if c.isprintable())[:10].strip() or f'车手{p.id}'
            p.paint = str(m.get('paint'))[:9]
            if not re.fullmatch('[0-9a-j]{4}[01]', p.paint): p.paint = '024b0'
            p.car = int(num(m.get('car', 0), 0, 5)); players[p.id] = p
        p.send({'t': 'you', 'id': p.id}); roster(); return True
    if not p.id: return True
    if t == 's':
        cast({'t': 's', 'id': p.id, 's': num(m['s'], -10, 1e6), 'x': num(m['x'], -50, 50), 'y': num(m['y'], -50, 50), 'v': num(m['v'], 0, 200),
              'a': num(m['a'], -1e4, 1e4), 'r': num(m['r'], -50, 50), 'b': int(bool(m.get('b'))), 'h': int(bool(m.get('h')))}, p)
    elif t == 'hit': cast({'t': 'hit', 'id': str(m['id'])[:24]}, p)
    elif t == 'ink': cast({'t': 'ink', 'from': p.id}, p)
    elif t == 'fin':
        cast({'t': 'fin', 'from': p.id, 'time': num(m['time'], 0, 1e5), 'score': int(num(m['score'], 0, 1e9))}); leave_race(p.id)
    elif t == 'out':
        cast({'t': 'out', 'from': p.id, 's': num(m['s'], -10, 1e6), 'score': int(num(m['score'], 0, 1e9))}); leave_race(p.id)
    elif t in ('opt', 'go'):
        with lock: host = min(players) == p.id
        if not host: return True
        if t == 'opt':
            state['map'], state['len'] = int(num(m['map'], 0, 7)), int(num(m['len'], 1, 8)); state['diff'] = int(num(m.get('diff', 1), 0, 2)); roster()
        elif not state['busy']:
            with lock: state['busy'] = True; state['racers'] = set(players)
            cast({'t': 'go', 'seed': random.randrange(1 << 30), 'map': state['map'], 'len': state['len'], 'diff': state['diff']}); roster()
    elif t == 'quit': leave_race(p.id)
    return True


def leave_race(pid):
    with lock:
        state['racers'].discard(pid); done = state['busy'] and not state['racers']
        if done: state['busy'] = False
    if done: roster()


class H(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/ws': return self.ws()
        if path not in ('/', '/linea.html'):
            self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers(); return
        d = open(os.path.join(ROOT, 'linea.html'), 'rb').read()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(d))); self.end_headers(); self.wfile.write(d)
    def ws(self):
        self.close_connection = True
        key, origin = self.headers.get('Sec-WebSocket-Key'), self.headers.get('Origin', '')
        # 只接受从本服务器页面发起的连接, 别的网站不能偷偷连进来
        if not key or origin.split('://')[-1] != self.headers.get('Host'):
            self.send_response(403); self.send_header('Content-Length', '0'); self.end_headers(); return
        acc = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
        self.send_response(101); self.send_header('Upgrade', 'websocket'); self.send_header('Connection', 'Upgrade'); self.send_header('Sec-WebSocket-Accept', acc); self.end_headers(); self.wfile.flush()
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        p = Player(self.connection); rd = self.rfile.read
        try:
            while True:
                h = rd(2)
                if len(h) < 2: break
                op, n = h[0] & 15, h[1] & 127
                if n == 126: n = struct.unpack('>H', rd(2))[0]
                if n > MAXMSG or not h[1] & 128: break
                mask, d = rd(4), rd(n)
                if op == 8: break
                if op != 1: continue
                d = bytes(b ^ mask[i & 3] for i, b in enumerate(d))
                try:
                    if not handle(p, json.loads(d)): break
                except (ValueError, KeyError, TypeError, AttributeError): pass
        except OSError: pass
        finally:
            if p.id:
                with lock: players.pop(p.id, None)
                leave_race(p.id); roster()


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    for PORT in range(PORT, PORT + 10):
        try: srv = ThreadingHTTPServer(('127.0.0.1' if LOCAL else '0.0.0.0', PORT), H); break
        except OSError: srv = None
    if not srv: sys.exit('端口都被占用了')
    srv.daemon_threads = True
    print('\n  LINEA 联机已开\n\n  叫朋友连同一个 WiFi, 用浏览器打开:\n')
    for i in lan_ips(): print(f'      http://{i}:{PORT}')
    print('\n  Windows 弹出防火墙提示时请点"允许"。\n  关掉这个窗口, 联机就结束。\n', flush=True)
    if '--no-open' not in sys.argv: threading.Timer(.6, webbrowser.open, [f'http://localhost:{PORT}/?mp']).start()
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
