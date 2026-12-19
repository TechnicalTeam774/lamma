# يبني movies.js من ملفات data/movies/*.txt ويتأكد من كل سطر — شغّله من فولدر المشروع: python3 scripts/build-movies.py
import pathlib, re, json, sys, collections
ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / 'data' / 'movies'; OUT = ROOT / 'movies.js'
CODES = {'ho', 'ac', 'ro', 'co', 'dr', 'th', 'sf', 'an'}; ORG = {'ar', 'fr', 'in', 'kr', 'es'}
def slug(s): return re.sub(r'[^a-z0-9\u0600-\u06ff]+', '-', s.lower())
rows, errs, ids, titles = [], [], {}, collections.defaultdict(list)
for f in sorted(D.glob('*.txt')):
    for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
        line = line.strip()
        if not line or line.startswith('#'): continue
        p = line.split('|'); where = f'{f.name}:{n}'
        if len(p) != 8: errs.append(f'{where} fields={len(p)}'); continue
        k, c, g, t, o, y, gem, d = [x.strip() for x in p]
        if k not in ('f', 's'): errs.append(f'{where} type {k}')
        if c not in ORG: errs.append(f'{where} origin {c}')
        gs = g.split()
        if not gs or any(x not in CODES for x in gs) or len(set(gs)) != len(gs): errs.append(f'{where} genres {g}')
        if not t: errs.append(f'{where} empty title')
        try: y = int(y)
        except ValueError: errs.append(f'{where} year {y}'); continue
        if not 1925 <= y <= 2026: errs.append(f'{where} year {y}')
        if gem not in ('0', '1'): errs.append(f'{where} gem {gem}')
        if not 25 <= len(d) <= 240: errs.append(f'{where} desc length {len(d)}')
        if c == 'ar' and o == '-' and re.search(r'[\u0600-\u06ff]', t): errs.append(f'{where} arabic needs transliteration')
        oo = t if o == '-' else o
        mid = ('s-' if k == 's' else '') + slug(oo + '-' + str(y))
        if mid in ids: errs.append(f'{where} duplicate id {mid} (also {ids[mid]})')
        ids[mid] = where; titles[(k, t.lower())].append(where)
        rows.append([k, c, ' '.join(gs), t, '' if o == '-' else o, y, int(gem), d])
for key, ws in titles.items():
    if len(ws) > 1 and not all(r for r in ws): pass
dups = {k: v for k, v in titles.items() if len(v) > 1}
for k, v in dups.items(): print('note: same title twice', k, v)
if errs:
    print('\n'.join(errs[:60])); print('ERRORS', len(errs)); sys.exit(1)
js_rows = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)
OUT.write_text("""/* ===== لمّة — ترشيح أفلام ومسلسلات (الملف ده متولّد من data/movies بالسكريبت scripts/build-movies.py — عدّل هناك مش هنا) =====
   الوصف كله مكتوب من عندنا ومن غير حرق للأحداث. رابط IMDb بيفتح بحث بالاسم والسنة.
   كل صف: [نوع (f فيلم / s مسلسل), البلد, الأنواع, الاسم, اسم البحث, السنة, جوهرة مستخبية, الوصف] */
(function (root) {
'use strict';
var GC = { ho: 'horror', ac: 'action', ro: 'romance', co: 'comedy', dr: 'drama', th: 'thriller', sf: 'scifi', an: 'animation' };
var D = [
""" + js_rows + """
];
var slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9\\u0600-\\u06ff]+/g, '-'); };
var L = [], BY = {};
D.forEach(function (r) {
  var m = { k: r[0] === 's' ? 'series' : 'film', c: r[1], g: r[2].split(' ').map(function (x) { return GC[x]; }), t: r[3], o: r[4] || r[3], y: r[5], gem: !!r[6], d: r[7] };
  m.id = (m.k === 'series' ? 's-' : '') + slug(m.o + '-' + m.y); L.push(m); BY[m.id] = m;
});
var GENRES = ['horror', 'action', 'romance', 'comedy', 'drama', 'thriller', 'scifi', 'animation'];
var ORIGINS = ['ar', 'fr', 'in', 'kr', 'es'];
var GIC = { horror: '😱', action: '💥', romance: '❤️', comedy: '😂', drama: '🎭', thriller: '🕵️', scifi: '🚀', animation: '🎨' };
root.Movies = {
  list: L, GENRES: GENRES, ORIGINS: ORIGINS, GIC: GIC,
  /** بيقبل كمان أرقام النسخة 2.5.0 القديمة (كان قدامها البلد: ar- / fr- / in-) */
  get: function (id) { if (BY[id]) return BY[id]; var m = /^(ar|fr|in)-(.+)$/.exec(String(id)); return m ? BY[m[2]] || null : null; },
  /** f: { tab: 'film' | 'series' | 'gem', c: 'all' | بلد, g: 'all' | نوع } */
  filter: function (f) {
    var tab = f.tab || 'film', c = f.c || 'all', g = f.g || 'all';
    return L.filter(function (m) {
      if (tab === 'gem' ? !m.gem : m.k !== tab) return false;
      return (c === 'all' || m.c === c) && (g === 'all' || m.g.indexOf(g) >= 0);
    });
  },
  imdb: function (m) { return 'https://www.imdb.com/find/?s=tt&q=' + encodeURIComponent(m.o + ' ' + m.y); }
};
})(typeof window !== 'undefined' ? window : globalThis);
""", encoding='utf-8')
st = collections.Counter(); gem = collections.Counter(); gen = collections.Counter()
for r in rows:
    st[(r[0], r[1])] += 1
    if r[6]: gem[r[1]] += 1
    for x in r[2].split(): gen[(r[0], r[1], x)] += 1
print('total', len(rows), '| films', sum(v for k, v in st.items() if k[0] == 'f'), '| series', sum(v for k, v in st.items() if k[0] == 's'), '| gems', sum(gem.values()), dict(gem))
for k in ('f', 's'):
    print(('FILMS ' if k == 'f' else 'SERIES'), ' '.join(f'{c}:{st[(k, c)]}' for c in sorted(ORG)))
    for c in sorted(ORG):
        print('  ', c, ' '.join(f'{g}:{gen[(k, c, g)]}' for g in ['ho', 'ac', 'ro', 'co', 'dr', 'th', 'sf', 'an']))
print('bytes', OUT.stat().st_size)
