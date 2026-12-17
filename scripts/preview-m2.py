"""Open the local preview on Windows. Keep the server running after launch."""
from pathlib import Path
import subprocess, sys, time, webbrowser
from urllib.request import urlopen

root = Path(__file__).resolve().parents[1]
site = root/'work/site'
url = 'http://127.0.0.1:5176/'

def ready():
    try:
        with urlopen(url,timeout=2) as response:
            return response.read() == (site/'index.html').read_bytes()
    except OSError:
        return False

if not (site/'.m2-build').is_file():
    subprocess.run([sys.executable,'-X','utf8','scripts/build-m2.py'],cwd=root,check=True)
if not ready():
    server = subprocess.Popen([sys.executable,'-m','http.server','5176','--bind','127.0.0.1','--directory','work/site'],
        cwd=root,creationflags=subprocess.CREATE_NO_WINDOW,stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(30):
        time.sleep(.15)
        if ready():
            break
        if server.poll() is not None:
            raise SystemExit('Port 5176 unavailable. Close the other local server.')
    else:
        raise SystemExit('Preview failed to start.')
if '--check' not in sys.argv:
    webbrowser.open(url)

