"""Downloads one city's places from Overture Maps into api/data/overture-<city>.json.
   pip install pyarrow fsspec aiohttp requests && python api/scripts/overture.py ballari 15.1394 76.9214 5831,583276
The last part lists how the city's own PIN codes start. Records with a PIN from anywhere else are dropped: some shops are pinned to the wrong town.
Reads only the parts of the public files that cover the city, about 7 km each way. No account or key is needed."""
import json, pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor
import fsspec, requests
import pyarrow.parquet as pq

city, lat, lng, pins = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), tuple(sys.argv[4].split(','))
if not re.fullmatch('[a-z]+', city): sys.exit('City code: small letters only')
BASE = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
get = lambda q: requests.get(BASE + '?list-type=2&' + q, timeout=30).text
release = sorted(re.findall(r'<Prefix>release/([^<]+)/</Prefix>', get('prefix=release/&delimiter=/')))[-1]
keys = re.findall(r'<Key>([^<]+parquet)</Key>', get(f'prefix=release/{release}/theme=places/type=place/'))
X0, X1, Y0, Y1 = lng - .0655, lng + .0655, lat - .0635, lat + .0635
http = fsspec.filesystem('http', client_kwargs={'trust_env': True})

def scan(key):
    f = pq.ParquetFile(http.open(BASE + key, block_size=1 << 20)); m = f.metadata
    ix = {m.schema.column(i).path: i for i in range(m.num_columns)}; out = []
    for g in range(m.num_row_groups):
        s = lambda c: m.row_group(g).column(ix['bbox.' + c]).statistics
        if s('xmin').min > X1 or s('xmax').max < X0 or s('ymin').min > Y1 or s('ymax').max < Y0: continue
        for r in f.read_row_group(g, columns=['id', 'names', 'taxonomy', 'basic_category', 'confidence', 'phones', 'addresses', 'bbox', 'operating_status']).to_pylist():
            b, a = r['bbox'], (r['addresses'] or [{}])[0]
            if not (X0 <= b['xmin'] <= X1 and Y0 <= b['ymin'] <= Y1) or (r['confidence'] or 0) < .5 or 'closed' in (r['operating_status'] or '') or not r['names'] or not r['basic_category']: continue
            pin = re.sub(r'\D', '', a.get('postcode') or '')
            if len(pin) >= 5 and not pin.startswith(pins): continue
            row = dict(id=r['id'], name=r['names']['primary'], type=(r['taxonomy'] or {}).get('primary') or '', basic=r['basic_category'], score=round(r['confidence'], 2), lat=round(b['ymin'], 6), lng=round(b['xmin'], 6))
            if r['phones']: row['phone'] = r['phones'][0]
            if (a.get('freeform') or '').strip(): row['address'] = ' '.join(a['freeform'].split())
            out.append(row)
    return out

with ThreadPoolExecutor(8) as pool: rows = sorted((r for part in pool.map(scan, keys) for r in part), key=lambda r: r['id'])
if not rows: sys.exit('No places found. Check the position.')
to = pathlib.Path(__file__).parent.parent / 'data' / f'overture-{city}.json'
head = dict(source='Overture Maps Foundation, overturemaps.org', release=release, licence='CDLA-Permissive-2.0 (cdla.dev/permissive-2-0); some records Apache-2.0 (Foursquare) or CC0-1.0 (AllThePlaces)')
to.write_text(json.dumps(head, ensure_ascii=False)[:-1] + ', "places": [\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]}\n', encoding='utf-8')
print(len(rows), 'places saved to', to)
