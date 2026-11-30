"""נורות אדומות ממרכז הלמידה -> הפורטל (בלי נתונים בריפו).

שימוש:
  python tools/redl_serve.py <קובץ התוצאה של get_values מלשונית "נורות אדומות" A1:K>
הסקריפט ממיר את השורות ל-JSON ומגיש אותו ב-http://127.0.0.1:8798/redl.json לפורטל בלבד.
אחר כך, בפורטל הפתוח בכרום (רכז מחובר):
  const j=await (await fetch('http://127.0.0.1:8798/redl.json')).json(); await redlImport(j)
הקובץ המומר נשמר ליד קובץ הקלט (בתיקייה הזמנית), לא בריפו.
"""
import http.server, os, sys, json, datetime

ALLOW = {'https://yuvalgiat21-svg.github.io', 'http://127.0.0.1:8787'}


def convert(values):
    items = []
    for r in values[1:]:
        r = ([str(x).strip() for x in r] + [''] * 11)[:11]
        k, d, g, n, c, t, sev, det, hw, hs, hn = r
        if not (k and n and d):
            continue
        try:
            dd, mm, yy = d.split('/')
            iso = f'{yy}-{int(mm):02d}-{int(dd):02d}'
        except ValueError:
            continue
        it = {'k': k, 'd': iso, 'g': g, 'n': n, 'c': c, 't': t, 'sev': sev, 'det': det[:1500]}
        if hw: it['hw'] = hw
        if hs and hs != 'חדש': it['hs'] = hs
        if hn: it['hn'] = hn[:500]
        items.append(it)
    return {'date': datetime.date.today().strftime('%d.%m.%Y'),
            'src': 'גיליון "מיפוי ונורות אדומות" — חני מירו', 'items': items}


def main():
    src = sys.argv[1]
    obj = convert(json.load(open(src, encoding='utf-8'))['values'])
    data = json.dumps(obj, ensure_ascii=False).encode('utf-8')
    sys.stdout.reconfigure(encoding='utf-8')
    print(f'{len(obj["items"])} items, {len(data)} bytes — serving on http://127.0.0.1:8798/redl.json', flush=True)

    class H(http.server.BaseHTTPRequestHandler):
        def _cors(self):
            o = self.headers.get('Origin', '')
            if o in ALLOW:
                self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', '*')

        def do_OPTIONS(self):
            self.send_response(204); self._cors(); self.end_headers()

        def do_GET(self):
            if self.path.split('?')[0] != '/redl.json':
                self.send_response(404); self.end_headers(); return
            self.send_response(200); self._cors()
            self.send_header('Content-Type', 'application/json; charset=utf-8'); self.end_headers()
            self.wfile.write(data)

        def log_message(self, *a):
            pass

    http.server.ThreadingHTTPServer(('127.0.0.1', 8798), H).serve_forever()


if __name__ == '__main__':
    main()
