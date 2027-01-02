import csv,json,sys,shutil,re,math
from pathlib import Path
from urllib.parse import urlsplit,urldefrag
from datetime import datetime,timezone
def check(ok):
    if not ok: raise ValueError('Kontrollera källan, rättigheter, länk, datum och objektdata.')
def approve(rows,sources):
    check(isinstance(rows,list) and isinstance(sources,dict))
    out=[]
    seen=set()
    for x in rows:
        check(isinstance(x,dict) and isinstance(x.get('source'),str) and x['source'] in sources)
        x={k:v.strip() if isinstance(v,str) else v for k,v in x.items()}
        s=sources[x['source']]
        check(s['reviewed'] is True and s['brand'].strip())
        check(re.fullmatch(r'[a-z0-9.-]+',s['host']))
        check(isinstance(x['url'],str) and not re.search(r'[\\\s\x00-\x1f]',x['url']))
        u=urlsplit(x['url'])
        check(u.scheme=='https' and u.netloc==s['host'] and u.path.startswith('/') and len(u.path)>1)
        check(all(isinstance(x.get(k),str) and 0<len(x[k])<=150 for k in ['street','city','district','id']))
        check(all(v is None or (type(v) in (float,int) and math.isfinite(v) and 0<=v<=1e10) for v in [x.get('fee'),x.get('previousPrice')]))
        check(x.get('previousPrice') is None or x['previousPrice']>0)
        check(x.get('built') is None or type(x['built']) is int and 1000<=x['built']<=datetime.now().year+10)
        check(x.get('energy') in (None,'A','B','C','D','E','F','G'))
        check(type(x['premium']) is bool and (not x['premium'] or s['paidPlacement'] is True))
        check(x['type'] in ['Villa','Lägenhet','Radhus','Fritidshus'])
        check(all(isinstance(x[k],str) and x[k].strip() for k in ['street','city','district','id']))
        check(all(type(x[k]) in (float,int) and math.isfinite(x[k]) and x[k]>0 for k in ['area','price','rooms']))
        if x.get('lat') is not None or x.get('lng') is not None:
            check(all(type(x.get(k)) in (int,float) for k in ('lat','lng')))
            check(54<x['lat']<70 and 10<x['lng']<25)
        if x.get('image'):
            check(s['photoRights'] is True and re.fullmatch(r'images/[A-Za-z0-9_-]+\.(jpg|webp|png)',x['image']) and Path(x['image']).is_file())
            file=Path(x['image'])
            check(not file.is_symlink() and file.resolve().parent==Path('images').resolve() and 0<file.stat().st_size<=10000000)
            with file.open('rb') as img:
                sig=img.read(12)
            check({'jpg':sig.startswith(bytes.fromhex('ffd8ff')),'png':sig.startswith(bytes.fromhex('89504e470d0a1a0a')),'webp':sig.startswith(b'RIFF') and sig[8:]==b'WEBP'}[file.suffix[1:]])
        dates=[datetime.fromisoformat(d) for d in [x['until'],s['until']]]
        check(all(d.tzinfo for d in dates))
        until=min(dates)
        if until<=datetime.now(timezone.utc):continue
        check(x['id'] not in seen and urldefrag(x['url']).url not in seen)
        seen.update([x['id'],urldefrag(x['url']).url])
        y={k:x.get(k) for k in 'street city district id price type rooms area url image premium lat lng previousPrice built energy fee'.split()}
        out.append(dict(y,brand=s['brand'],until=until.isoformat()))
    return out
if __name__=='__main__':
    demo='--demo' in sys.argv
    if demo:
        homes=[
        dict(id='a',built=1928,previousPrice=4495000,fee=4200,energy='D',street='Lindallén 12',city='Gävle',district='Villastaden',price=4295000,rooms=6,area=158,type='Villa',image='images/0.webp',brand='Exempelmäklarna',premium=True,lat=60.668,lng=17.128),
        dict(id='b',built=1942,fee=3800,energy='C',street='Solgränd 8',city='Uppsala',district='Luthagen',price=2895000,rooms=3,area=76,type='Lägenhet',image='images/1.webp',brand='Demo',lat=59.864,lng=17.623),
        dict(id='c',built=1972,previousPrice=2195000,fee=1900,street='Bryggstigen 4',city='Sandviken',district='Storsjön',price=1895000,rooms=4,area=89,type='Fritidshus',image='images/2.webp',brand='Demo',lat=60.6,lng=16.78),
        dict(id='d',built=2019,energy='B',fee=3200,street='Tallhöjden 16',city='Gävle',district='Bomhus',price=3795000,rooms=5,area=136,type='Villa',image='images/3.webp',brand='Demo',lat=60.659,lng=17.21)]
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
