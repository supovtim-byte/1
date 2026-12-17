"""Build only the public Metelitsa 2 site, without generating or reading earlier sites."""
from pathlib import Path
from html import unescape
import os, re, shutil, subprocess, sys, tempfile
from urllib.parse import unquote, urlsplit

root = Path(__file__).resolve().parents[1]
work = root / 'work'
work.mkdir(exist_ok=True)
demos = {'service-template-figma.html','service-chistka-i-profilaktika-preview-figma.html'}
snapshots = ['reviews.json','clinic-ratings.json']

def copy_assets(source, out):
    # Scan the rendered pages, including templates, data-src, inline styles and JSON.
    # Keep documents and licence files regardless of whether a page links to them.
    def text(path):
        return unquote(unescape(path.read_text(encoding='utf8')))
    content = '\n'.join(text(p) for p in out.iterdir()
                        if p.suffix in {'.html', '.js', '.css', '.json'})
    resources = [p for p in (source/'assets').rglob('*') if p.is_file()]
    content += '\n' + '\n'.join(text(p) for p in resources if p.suffix == '.svg')
    included = set()
    for p in resources:
        rel = p.relative_to(source)
        if p.name in content or p.suffix.lower() in {'.txt','.pdf'} or 'documents' in rel.parts:
            (out/rel).parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(p,out/rel)
            included.add(rel.as_posix())
    for path in re.findall(r"""(?:url\(\s*["']?|["'])(?:\./)?(assets/[^"'?#\n]+?\.[a-zA-Z0-9]{2,5})(?=["'?#)])""",content):
        if path not in included:
            raise ValueError('Missing public asset: '+path)
    print(f'Assets: {len(included)} of {len(resources)} ({sum((out/p).stat().st_size for p in included)/1e6:.2f} MB)')


def build(tmp):
    dist = tmp / 'dist'
    for name in ['scripts','data','templates','dist']:
        def ignore(path, names):
            if Path(path) == root/'dist':
                return {n for n in names if not n.endswith(('.css','.js','.json'))
                        or n.startswith(('legacy-', 'temporary-', 'search-index')) or n == 'site.js'}
            if Path(path) == root/'templates':
                return {n for n in names if n != 'next' and not n.endswith('-figma.html')}
            return set()
        shutil.copytree(root/name,tmp/name,ignore=ignore)
    for file in tmp.rglob('*'):
        if file.suffix in {'.html','.css','.js','.mjs','.py','.json'} and file.is_file():
            data = file.read_bytes()
            if b'\r\n' in data:
                file.write_bytes(data.replace(b'\r\n',b'\n'))
    shutil.copytree(root/'dist/assets',dist/'assets',copy_function=shutil.copyfile)
    for name in snapshots:
        if not (dist/name).is_file():
            raise SystemExit('Missing dist/'+name+'; restore the published data first.')
    generators = ['next-form-compat'] + [name+'-figma' for name in (
        'home','milk-service','calm','prices','doctor','services','search',
        'info','authorities','tax','temporary','contacts','about','children')]
    for name in generators:
        subprocess.run(['node', 'scripts/generate-'+name+'.mjs'],cwd=tmp,
                       env={**os.environ, 'M2_PYTHON':sys.executable},check=True)
    tests = sorted(str(p.relative_to(tmp)) for p in (tmp/'scripts').glob('*.test.mjs'))
    subprocess.run(['node','--test',*tests],cwd=tmp,check=True)
    for test in ('ratings.test.py','reviews.test.py'):
        subprocess.run([sys.executable,'-B','-X','utf8','scripts/'+test],cwd=tmp,check=True)
    out = work/('site-'+tmp.name)

    pages = {p.name for p in dist.glob('*-figma.html')} - demos
    if len(pages) < 55 or 'index-figma.html' not in pages:
        raise ValueError('Incomplete site')
    files = pages | set(snapshots)
    for name in pages:
        html = (dist/name).read_text(encoding='utf8')
        for url in re.findall(r'''(?:href|src)=["']([^"']+)["']''',html):
            link = urlsplit(url)
            if link.scheme or link.netloc or not link.path:
                continue
            path = unquote(link.path).removeprefix('./')
            if path.startswith('assets/'):
                if '..' in Path(path).parts or not (dist/path).is_file():
                    raise ValueError((name,path))
                continue
            if path not in pages and not re.fullmatch(r'[\w.-]+\.(?:css|js)',path):
                raise ValueError((name,path))
            files.add(path)
    out.mkdir()
    for name in sorted(files):
        if name.endswith('.js'):
            subprocess.run(['node','--check',dist/name],check=True)
        shutil.copy2(dist/name,out/name)
    for page in re.findall(r'[\w-]+\.html',(out/'search-index-figma.js').read_text(encoding='utf8')):
        if page not in pages:
            raise ValueError('Search: '+page)
    shutil.copy2(out/'index-figma.html',out/'index.html')
    copy_assets(dist,out)
    subprocess.run([sys.executable,'-X','utf8',root/'scripts/verify-m2.py',out],check=True)
    target=work/('candidate' if '--candidate' in sys.argv else 'site')
    if target.exists():
        backup=tmp/'previous-site'
        if not (target/'.m2-build').is_file():
            raise ValueError('Unmanaged site folder')
        target.rename(backup)
    try:
        (out/'.m2-build').touch()
        out.rename(target)
    except OSError:
        if (tmp/'previous-site').exists():
            (tmp/'previous-site').rename(target)
        raise
    print(len(pages),'pages:',target)

with tempfile.TemporaryDirectory(dir=work) as folder:
    build(Path(folder))

