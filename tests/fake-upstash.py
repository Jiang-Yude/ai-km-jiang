#!/usr/bin/env python3
"""假 Upstash REST（只做 POST /pipeline），用 fakeredis 跑，含 Lua（EVAL）。
給 tests/member-reco.test.mjs 用：需要裝了 fakeredis[lua] 的 python，
用環境變數 FAKE_UPSTASH_PY 指給測試。啟動後印出 PORT=<埠號>。只聽 127.0.0.1。"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

import fakeredis

r = fakeredis.FakeRedis()


def conv(v):
    if isinstance(v, bytes):
        return v.decode('utf-8')
    if isinstance(v, (list, tuple, set)):
        return [conv(x) for x in v]
    # Upstash 的 HGETALL 回扁平的 [欄位, 值, …]（2026-12-05 補：原本變成字串，讀不到收藏與閱讀紀錄）
    if isinstance(v, dict):
        return [conv(x) for kv in v.items() for x in kv]
    if isinstance(v, bool):
        return int(v)
    if v is None or isinstance(v, (int, str)):
        return v
    if isinstance(v, float):
        return str(v)
    return str(v)


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if self.path == '/flush':
            r.flushall()
            out = {'ok': True}
        else:
            out = []
            for cmd in json.loads(body):
                try:
                    res = conv(r.execute_command(*cmd))
                    # Upstash 回 WITHSCORES 是扁平的 [成員, 分數, …]
                    if 'WITHSCORES' in [str(x).upper() for x in cmd] and res and isinstance(res[0], list):
                        res = [str(x) for pair in res for x in pair]
                    out.append({'result': res})
                except Exception as e:  # noqa: BLE001
                    out.append({'error': str(e)})
        data = json.dumps(out).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


srv = HTTPServer(('127.0.0.1', 0), H)
print('PORT=%d' % srv.server_address[1], flush=True)
try:
    srv.serve_forever()
except KeyboardInterrupt:
    sys.exit(0)
