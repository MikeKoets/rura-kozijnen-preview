"""Controleer een begrensde set presentatiemodellen bij Rura, één per keer."""
import argparse
import html
import json
import re
import time
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
FILE = ROOT / 'bronprijzen.js'
source = FILE.read_text()
prices = json.loads(source.split('const bronPrijzen = ')[1].strip().rstrip(';'))
data = json.loads((ROOT / 'maatwerk-data.js').read_text().split('=',1)[1].strip().rstrip(';'))
day = datetime.now(ZoneInfo('Europe/Amsterdam')).date().isoformat()
outside = 'prod_color_profile_exterior'
inside = 'prod_color_inside'
sash = 'prod_color_moving_part_profile_exterior'
glass = 'type_of_glass'
profile = 'prod_profile_types'
width = 'prod_external_width_in_mm'
height = 'prod_external_height_in_mm'
direction = 'prod_draairichting__volgorde'

def variants(model, w):
    fields = {data['fields'][i]['key']:data['fields'][i] for i in data['models'][model]}
    base = dict(prices[model][0][0])
    base[width] = str(w)
    def option(key, i):
        return fields[key]['codes'][i]
    def finish(i):
        return {key:option(key,i) for key in (outside,sash) if key in base}
    yield base
    for i in (5,4,6,1,2,3,7,8):
        yield {**base,**finish(i)}
    # Every individual selectable option, excluding custom colour requests.
    for key,field in fields.items():
        for code in field.get('codes',[]):
            # Rura fails on mixed exterior colours for this particular sash.
            if model=='1181' and key in (outside,sash) and not (key==outside and code=='cream_white'):continue
            if code and code not in (base.get(key),'andere_kleur'):
                yield {**base,key:code}
    for i in (5,4,6):
        colored = {**base,**finish(i)}
        yield {**colored,inside:option(inside,i)}
        for key,index in [(glass,6),(glass,1),(profile,1),('ventilation_grille',1),('product_scale',0),('pre_drilling_free',1)]:
            yield {**colored,key:option(key,index)}
        if model=='1181':
            for key in (direction,'prod_inzethor','prod_kruk'):
                yield {**colored,key:option(key,1)}
    for index in (1,2):
        yield {**base,profile:option(profile,index),glass:option(glass,6)}

def examples():
    for model,w in [('487',1000),('487',2000),('1181',1000)]:
        for values in variants(model,w):
            yield model,values
    # One alternative glass option for each remaining model at its standard size.
    for model,records in prices.items():
        if model in ('487','1181'):continue
        values=dict(records[0][0])
        field=next(data['fields'][i] for i in data['models'][model] if data['fields'][i]['key']==glass)
        options=[v for v in field['codes'] if v and v!=values[glass] and 'no_glass' not in v]
        if options:
            choice=next((v for v in options if v.endswith('_triple_glass')),options[0])
            yield model,{**values,glass:choice}

def fetch(model, values):
    payload=dict(values,action='nls_fetch_price_data',productId=model,quantity='1')
    with urlopen('https://rurakozijnen.nl/wp-admin/admin-ajax.php',urlencode(payload).encode(),timeout=15) as result:
        response=json.load(result)
    if str(response['product_id'])!=model or response['user_type']!='normal_user' or response['posted_data']!=payload:
        raise ValueError('Afwijkende aanvraag of klantgroep')
    def text(key):
        return html.unescape(re.sub('<[^>]*>',' ',response[key]))
    def cents(key):
        match=re.search(r'€\s*([\d.]+,\d{2})\b',text(key))
        if not match:
            raise ValueError('Prijs ontbreekt')
        return int(Decimal(match[1].replace('.','').replace(',','.'))*100)
    price=cents('sticky_price')
    if price<=0 or price!=cents('woo_price'):
        raise ValueError('Afwijkende bedragen')
    def find(pattern):
        m=re.search(pattern,text('woo_price'),re.I)
        return m[1].strip() if m else ''
    return [sorted(values.items()),price,find(r'([\d,.]+)%\s*korting'),find(r'Verwachte levertijd\s*([^.]+)'),find(r'Verwachte datum\s*:\s*(\d{1,2}\s+[a-z]+\s+\d{4})')]

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    cache=json.loads(args.cache.read_text()) if args.cache.exists() else {}
    key=lambda model,v:json.dumps([day,model,v],sort_keys=True)
    known={key(m,dict(row[0])) for m,rows in prices.items() for row in rows}
    jobs={key(m,v):(m,v) for m,v in examples() if key(m,v) not in known}
    print('Nieuwe combinaties',len(jobs),flush=True)
    if args.fetch:
        failures=0
        for index,(k,(m,v)) in enumerate(jobs.items()):
            if k in cache:continue
            start=time.monotonic()
            try:
                cache[k]=fetch(m,v)
            except HTTPError as exc:
                if exc.code!=500:raise
                print('Geen bronprijs',m,exc.code,flush=True)
                cache[k]=None
            except (KeyError,ValueError) as exc:
                print('Niet verifieerbaar',m,exc,flush=True)
                cache[k]=None
            failures=failures+1 if cache[k] is None else 0
            if failures>=3:raise RuntimeError('Bron tijdelijk niet beschikbaar')
            args.cache.write_text(json.dumps(cache,ensure_ascii=False))
            if index%15==0:print(index+1,m,cache[k][1] if cache[k] else '-',flush=True)
            time.sleep(max(.25,1.05-(time.monotonic()-start)))
    if args.apply:
        if f'const bronPrijsDatum = "{day}"' not in source:
            raise ValueError('Ververs eerst de basisprijzen en de controledatum.')
        for k,(m,v) in jobs.items():
            row=cache[k]
            if row is None:continue
            if dict(row[0])!=v or row[1]<=0:raise ValueError(k)
            prices[m].append(row)
        FILE.write_text(source.split('const bronPrijzen = ')[0]+'const bronPrijzen = '+json.dumps(prices,ensure_ascii=False,separators=(',',':'))+';\n')

if __name__=='__main__':
    main()
