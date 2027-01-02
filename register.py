"""Lokalt register. Varje inläsning är ett komplett aktuellt urval."""
import json,sqlite3,sys
from pathlib import Path
from build import approve

def sync(db,rows,sources):
    valid=approve(rows,sources)
    with db:
        db.execute('CREATE TABLE IF NOT EXISTS listings(id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)')
        db.execute('CREATE TEMP TABLE IF NOT EXISTS live(id TEXT PRIMARY KEY)')
        db.execute('DELETE FROM live')
        for x in valid:
            db.execute('INSERT INTO live VALUES (?)',(x['id'],))
            db.execute('INSERT INTO listings(id,payload) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=CURRENT_TIMESTAMP WHERE listings.payload<>excluded.payload',(x['id'],json.dumps(x,sort_keys=True)))
        db.execute('DELETE FROM listings WHERE id NOT IN (SELECT id FROM live)')
        return [json.loads(x[0]) for x in db.execute('SELECT payload FROM listings ORDER BY rowid')]
if __name__=='__main__':
    db=sqlite3.connect('local.sqlite')
    rows=sync(db,json.loads(Path('objects.json').read_text()),json.loads(Path('sources.json').read_text()))
    print('Antal aktuella objekt',len(rows))
