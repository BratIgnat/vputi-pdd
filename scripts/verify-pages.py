"""Wait for the exact published files. Only paths and status are printed."""
import concurrent.futures, hashlib, pathlib, sys, time, urllib.request, urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1]
url=(sys.argv[1] if len(sys.argv)>1 else 'https://bratignat.github.io/vputi-pdd/').rstrip('/')+'/'
files=[ROOT/'index.html', ROOT/'legacy.html', *sorted((ROOT/'content').glob('*.json')), *sorted((ROOT/'content').glob('*.mjs')),
       *sorted((ROOT/'design').glob('*.css')), *sorted((ROOT/'src').glob('*.mjs')),
       *sorted(p for p in (ROOT/'assets').rglob('*') if p.is_file() and not p.name.startswith('.'))]
expected={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).digest() for p in files}
deadline=time.monotonic()+300
def mismatch(item):
    path,digest=item
    try:
        request=urllib.request.Request(url+path+'?verify='+str(stamp),headers={'Cache-Control':'no-cache','User-Agent':'VPUTI-release-check'})
        with urllib.request.urlopen(request,timeout=20) as response:
            if hashlib.sha256(response.read()).digest()==digest:return None
    except (OSError,ValueError):
        pass
    return path

pending=expected
while True:
    stamp=time.time_ns()
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        failures=[path for path in pool.map(mismatch,pending.items()) if path]
    pending={path:expected[path] for path in failures}
    if not failures:
        print(f'PAGES_OK {len(expected)} exact files at {url}')
        break
    if time.monotonic()>=deadline:
        sys.exit('PAGES_NOT_READY: '+', '.join(failures))
    print(f'Waiting for Pages: {len(failures)} files pending',flush=True)
    time.sleep(10)
