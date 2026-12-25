"""Wait for the exact published files. Only paths and status are printed."""
import hashlib, pathlib, sys, time, urllib.request, urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1]
url=(sys.argv[1] if len(sys.argv)>1 else 'https://bratignat.github.io/vputi-pdd/').rstrip('/')+'/'
files=[ROOT/'index.html',ROOT/'content/chapter-01.json',ROOT/'design/app.css',*sorted((ROOT/'src').glob('*.mjs')),*sorted((ROOT/'assets/audio').glob('*')),*sorted((ROOT/'assets/scenes').glob('*.webp')), ROOT/'content/simulations-01.json']
expected={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).digest() for p in files}
deadline=time.monotonic()+300
while True:
    stamp=time.time_ns()
    failures=[]
    for path,digest in expected.items():
        try:
            request=urllib.request.Request(url+path+'?verify='+str(stamp),headers={'Cache-Control':'no-cache','User-Agent':'VPUTI-release-check'})
            with urllib.request.urlopen(request,timeout=12) as response:
                if hashlib.sha256(response.read()).digest()!=digest:failures.append(path)
        except (OSError,ValueError):failures.append(path)
    if not failures:
        print(f'PAGES_OK {len(expected)} exact files at {url}')
        break
    if time.monotonic()>=deadline:
        sys.exit('PAGES_NOT_READY: '+', '.join(failures))
    print(f'Waiting for Pages: {len(failures)} files pending',flush=True)
    time.sleep(10)
