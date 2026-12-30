"""Read-only inspection of Git-tracked pages. Run from the repository root."""
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit, urljoin, unquote
import json
import mimetypes
import posixpath
import shutil
import subprocess

from lxml import html
from playwright.sync_api import sync_playwright

ROOT = Path.cwd()
LIMIT = 500 * 1024
REPO = subprocess.check_output(['git','remote','get-url','origin'], text=True).strip().split('/')[-1].removesuffix('.git')
HOST = 'motonory-a.github.io'
PREFIX = '/' if REPO == HOST else '/' + REPO + '/'
if REPO in {'ishiken369', 'my-first-project'}:
    HOST = 'nigihayahi03.com'
if REPO == 'kaiun-site':
    HOST, PREFIX = 'kaiun.nigihayahi03.com', '/'
FILES = set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0')[:-1])
counts, examples = Counter(), defaultdict(list)
external = set()

def warn(kind, page, detail=''):
    counts[kind] += 1
    if len(examples[kind]) < 30:
        examples[kind].append([page, detail[:200]])

def resolve(name):
    name = posixpath.normpath('/' + unquote(name)).lstrip('/')
    if name in FILES:
        return name
    for suffix in ['/index.html', '.html']:
        candidate = (name + suffix).lstrip('/')
        if candidate in FILES:
            return candidate

@lru_cache(maxsize=100000)
def target(folder, href):
    try:
        url = urlsplit(urljoin('https://' + HOST + PREFIX + folder, href))
    except ValueError:
        return False
    if url.scheme not in ('http','https'):
        return True
    if url.hostname != HOST or not url.path.startswith(PREFIX):
        if (url.scheme == 'https' and url.hostname and url.netloc == url.hostname
                and not url.query and url.path.isascii() and len(url.path)<300
                and url.hostname.isascii() and '.' in url.hostname):
            external.add((url.hostname,url.path or '/'))
        return True
    name = url.path[len(PREFIX):]
    if REPO == HOST and name.split('/')[0] in {'japan-power-spots','ishiken369','kippoui-hikkoshi','my-first-project','kaiun-site','aki-reishi','meshimusume369','mukaebi'}:
        return True
    return bool(resolve(name))

def scan(file):
    raw = Path(file).read_bytes()
    try:
        doc = html.fromstring(raw, parser=html.HTMLParser(encoding='utf-8'))
    except (ValueError, html.etree.ParserError):
        warn('HTML',file)
        return
    if not doc.xpath('/html/head/title[normalize-space()]'):
        warn('題名',file)
    if not any(n.get('name','').lower() == 'description' and n.get('content','').strip() for n in doc.iter('meta')):
        warn('説明',file)
    if not any('G-CX2WH9VGQ5' in (n.text or '') for n in doc.iter('script') if n.get('type') != 'application/ld+json'):
        warn('GA',file)
    folder = file.rpartition('/')[0]
    folder = folder + '/' if folder else ''
    refs = set()
    for n in doc.iter('a','img','source','script','link','video','audio','iframe'):
        ref = (n.get('href') or n.get('src') or '').strip()
        if ref and not ref.startswith(('#','data:','javascript:','mailto:','tel:')):
            refs.add(ref)
        if n.get('srcset') and 'data:' not in n.get('srcset'):
            refs.update(x.split()[0] for x in n.get('srcset').split(',') if x.strip())
    for ref in sorted(refs):
        if not target(folder,ref):
            warn('リンク', file, ref.split('?')[0].split('#')[0])

def local(route):
    url = urlsplit(route.request.url)
    if url.netloc == 'watch.invalid' and url.path.startswith(PREFIX):
        name = resolve(url.path[len(PREFIX):])
        if name and not name.startswith('.') and Path(name).is_file() and Path(name).resolve().is_relative_to(ROOT):
            return route.fulfill(path=name, content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream')
    route.abort()

def mobile(samples):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
        for width in [320,390]:
            for file in samples:
                context = browser.new_context(viewport={"width":width,"height":844}, screen={"width":width,"height":844}, is_mobile=True, service_workers='block')
                context.route('**/*', local)
                context.route_web_socket('**/*', lambda ws: ws.close())
                try:
                    p = context.new_page()
                    p.goto('https://watch.invalid'+PREFIX+file,timeout=15000)
                    p.wait_for_timeout(650)
                    over = p.evaluate('Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-Math.min(document.documentElement.clientWidth,screen.width)')
                    if over > 1:
                        warn('横幅',file,f'{width}px +{over}px')
                except Exception as e:
                    warn('描画未完了',file,type(e).__name__)
                finally:
                    context.close()
        browser.close()

def check_external(item):
    # Only read public HTTPS documents. Pin a validated IP, keep TLS hostname
    # verification and do not follow redirects or send cookies / query strings.
    from http.client import HTTPSConnection
    from ipaddress import ip_address
    from socket import getaddrinfo, SOCK_STREAM, create_connection
    host, path = item
    try:
        addresses = getaddrinfo(host,443,type=SOCK_STREAM)
        ip = addresses[0][4][0]
        if not ip_address(ip).is_global or ip_address(ip).is_multicast:
            return '対象外'
        connection = HTTPSConnection(host, timeout=5)
        connection._create_connection = lambda *a, **kw: create_connection((ip,443),timeout=5)
        try:
            connection.request('HEAD',path,headers={'User-Agent':'WeeklySiteWatch/1.0'})
            code = connection.getresponse().status
            return str(code) if code >= 400 else ''
        finally:
            connection.close()
    except Exception as error:
        return type(error).__name__

def probe():
    import datetime
    from concurrent.futures import ThreadPoolExecutor
    links = sorted(external)
    if not links:
        return
    start = (datetime.date.today().toordinal() // 7 * 40) % len(links)
    batch = (links[start:] + links[:start])[:40]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for (host,path), result in zip(batch,pool.map(check_external,batch)):
            if result:
                warn('外部リンク' if result in ('404','410') else '外部未確認',host+path,result)
    print(f'外部HTTPS {len(batch)} / {len(links)} 件（週替わり、HEAD）',flush=True)

def report():
    pages = sorted(f for f in FILES if f.endswith(('.html','.htm')) and not f.startswith(('google','.','node_modules/','scripts/','tests/','ai-reports/','ai-requests/')) and Path(f).is_file())
    images = 0
    for f in sorted(FILES):
        if f.lower().endswith(('.jpg','.jpeg','.png','.webp','.avif','.gif','.svg')) and Path(f).is_file():
            images += 1
            size = Path(f).stat().st_size
            if size > LIMIT:
                warn('画像',f,str(size)+' bytes')
    for file in pages:
        scan(file)
    print(f'HTML {len(pages)} / images {images} (>500 KiB)',flush=True)
    print('静的な同一サイト内の参照・題名・説明・GA ID。各区分の例は先頭30件。')
    samples = [f for f in pages if f == 'index.html' or
               (f.endswith('/index.html') and f.count('/') == 1 and REPO != 'kaiun-site') or
               f in ('shibuya/index.html','chiyoda/index.html','onsen/legal/privacy.html','onsen/legal/terms.html')
               or (f.endswith(('/finder/index.html','/plan/index.html','/my-list/index.html')) and f.split('/')[0] in ('en','zh','es','fr','ko'))]
    for manifest in sorted(Path('.github/watch-pages').glob('*.txt')):
        for entry in manifest.read_text().splitlines():
            if entry not in pages:
                warn('指定ページなし',manifest.as_posix(),entry)
            elif entry not in samples:
                samples.append(entry)
    if not samples:
        raise RuntimeError('No entry pages')
    print(f'\n320/390 px 各 {len(samples)} ページ（外部通信を遮断）',flush=True)
    mobile(samples)
    import os
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        probe()
    print('\n~~~json')
    print(json.dumps(dict(counts=counts, examples=examples, mobile=samples),ensure_ascii=False,indent=2).replace('~','\\u007e'))
    print('~~~')

if __name__ == '__main__':
    report()
