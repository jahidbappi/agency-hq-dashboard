"""Take verified SQLite backups before any local database work."""
import sqlite3,pathlib,datetime,hashlib,json
root=pathlib.Path('.wrangler/state/v3/d1')
out=pathlib.Path('backups')/datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
out.mkdir(parents=True,exist_ok=True)
manifest=[]
for p in root.rglob('*.sqlite'):
 target=out/(p.parent.name+'-'+p.name)
 with sqlite3.connect(f'file:{p}?mode=ro',uri=True) as src,sqlite3.connect(target) as dst:
  src.backup(dst)
  assert dst.execute('pragma integrity_check').fetchone()[0]=='ok'
 manifest.append({'source':str(p),'backup':str(target),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
(out/'manifest.json').write_text(json.dumps({'note':'New workspace; no existing business data' if not manifest else 'Verified local database backups','files':manifest},indent=2))
print(f'Verified {len(manifest)} database backup(s): {out}')
