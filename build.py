import csv,json,sys,shutil,re,math
from pathlib import Path
from datetime import datetime,timezone
def check(ok):
    if not ok: raise ValueError('Kontrollera källan, rättigheter, länk, datum och objektdata.')
def approve(rows,sources):
    out=[]
    seen=set()
    for x in rows:
        s=sources[x['source']]
        check(s['reviewed'] is True and s['brand'].strip())
        check(re.fullmatch(r'[a-z0-9.-]+',s['host']))
        check(x['url'].startswith('https://'+s['host']+'/'))
        check(type(x['premium']) is bool and (not x['premium'] or s['paidPlacement'] is True))
        check(x['type'] in ['Villa','Lägenhet','Radhus','Fritidshus'])
        check(all(isinstance(x[k],str) and x[k].strip() for k in ['street','city','district','id']))
        check(all(type(x[k]) in (float,int) and math.isfinite(x[k]) and x[k]>0 for k in ['area','price','rooms']))
        if x.get('lat') is not None or x.get('lng') is not None:
            check(54<x['lat']<70 and 10<x['lng']<25)
        if x.get('image'):
            check(s['photoRights'] is True and re.fullmatch(r'images/[A-Za-z0-9_-]+\.(jpg|webp|png)',x['image']) and Path(x['image']).is_file())
        until=min(datetime.fromisoformat(d) for d in [x['until'],s['until']])
        if until<=datetime.now(timezone.utc):continue
        check(x['id'] not in seen and x['url'] not in seen)
        seen.update([x['id'],x['url']])
        y={k:x.get(k) for k in 'street city district id price type rooms area url image premium lat lng'.split()}
        out.append(dict(y,brand=s['brand'],until=until.isoformat()))
    return out
if __name__=='__main__':
    demo='--demo' in sys.argv
    if demo:
        homes=[
        dict(id='a',street='Lindallén 12',city='Gävle',district='Villastaden',price=4295000,rooms=6,area=158,type='Villa',image='images/0.webp',brand='Exempelmäklarna',premium=True,lat=60.668,lng=17.128),
        dict(id='b',street='Solgränd 8',city='Uppsala',district='Luthagen',price=2895000,rooms=3,area=76,type='Lägenhet',image='images/1.webp',brand='Demo',lat=59.864,lng=17.623),
        dict(id='c',street='Bryggstigen 4',city='Sandviken',district='Storsjön',price=1895000,rooms=4,area=89,type='Fritidshus',image='images/2.webp',brand='Demo',lat=60.6,lng=16.78),
        dict(id='d',street='Tallhöjden 16',city='Gävle',district='Bomhus',price=3795000,rooms=5,area=136,type='Villa',image='images/3.webp',brand='Demo',lat=60.659,lng=17.21)]
    else:
        from register import sync
        import sqlite3
        with sqlite3.connect('local.sqlite') as db:
            homes=sync(db,json.load(open('objects.json')),json.load(open('sources.json')))
        if not homes: print('Extern sökning utan egna objekt')
    places=sorted(set(r[0] for r in list(csv.reader(open('Aiorter.csv',encoding='utf-8-sig'),delimiter=';'))[1:] if r))
    js='const demo='+json.dumps(demo)+',homes='+json.dumps(homes)+',places='+json.dumps(places)+';'
    dest=Path('dist')
    if dest.exists():shutil.rmtree(dest)
    shutil.copytree('vendor',dest/'vendor')
    (dest/'images').mkdir(parents=True,exist_ok=True)
    (dest/'data.js').write_text(js.replace('<',r'\u003c'))
    for f in ['app.js','index.html','CNAME','images/sommar.webp']:shutil.copy(f,dest/f)
    for x in homes:
        if x.get('image'):shutil.copy(x['image'],dest/'images')
    print(len(places),len(homes))
