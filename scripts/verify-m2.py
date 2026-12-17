"""Extra offline checks for a built site. Run after the generators."""
import re, sys
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

root = Path(sys.argv[1]).resolve()
ids, links, errors = {}, [], set()
class Scan(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if not value:
                continue
            if key == 'id':
                if value in ids[file]:
                    errors.add(f'{file.name}: duplicate id {value}')
                ids[file].add(value)
            if key in ('src','href','poster','data-src'):
                links.append((file,value))

for file in root.rglob('*.html'):
    ids[file] = set()
    parser = Scan()
    parser.feed(file.read_text('utf8'))
    parser.close()
for file in root.rglob('*.css'):
    css = re.sub(r'/\*.*?\*/','',file.read_text('utf8'),flags=re.S)
    for groups in re.findall(r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)""", css):
        links.append((file,''.join(groups).strip()))
if not ids:
    sys.exit("No pages")
anchors=set()
for file, value in links:
    url=urlsplit(value)
    if url.scheme or url.netloc:
        continue
    path=unquote(url.path)
    target=(file.parent/path).resolve() if path else file
    if not target.is_relative_to(root) or not target.is_file() or '\\' in path:
        errors.add(f'{file.name}: broken path {value}')
    elif target in ids and url.fragment and unquote(url.fragment) not in ids[target]:
        anchors.add((target.name,url.fragment))
for f in root.rglob('*'):
    if f.suffix.lower() in ('.webp','.jpg','.jpeg','.png','.gif','.avif','.svg') and f.stat().st_size>1024**2:
        print('Review image > 1 MiB:',f.name)
for pair in sorted(anchors):
    print('Check dynamic anchor:',*pair)
print('Checked',len(ids),'HTML files,',len(links),'references')
if errors:
    print(*sorted(errors)[:25],sep='\n')
    sys.exit(1)
