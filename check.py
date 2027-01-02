from build import approve
import json,re
s,x=map(json.loads,re.findall('^    (.+)$',open('README.md').read(),re.M))
s['byra']['until']=x[0]['until']='2099-01-01T00:00:00Z'
assert len(approve(x,s))==1
for change in [dict(url='https://www.example.org.fake/x'),dict(price=-1),dict(image='images/0.webp'),dict(lat=60)]:
    try: approve([dict(x[0],**change)],s)
    except (ValueError,TypeError,KeyError):continue
    raise AssertionError(change)
for k in ['paidPlacement','reviewed']:
    try:approve(x,{'byra':dict(s['byra'],**{k:False})})
    except ValueError:continue
    raise AssertionError(k)
x[0]['until']='2020-01-01T00:00:00Z'
assert approve(x,s)==[]
print('Import OK')
import sqlite3
from register import sync
db=sqlite3.connect(':memory:')
x[0]['until']='2099-01-01T00:00:00Z'
assert len(sync(db,x,s))==1
x[0]['price']=1000000
assert sync(db,x,s)[0]['price']==1000000
assert sync(db,[],s)==[]
print('Register OK')
