"""Companion to Weekly site watch. No scheduled trigger or deployment."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import os
import re
import subprocess
import xml.etree.ElementTree as ET
from lxml import html

name = subprocess.check_output(['git','remote','get-url','origin'], text=True).strip().split('/')[-1].removesuffix('.git')
portal = name == 'motonory-a.github.io'
town = name == 'kaiun-site'
base = 'https://kaiun.nigihayahi03.com/' if town else 'https://motonory-a.github.io/' + ('' if portal else name+'/')
if name in {'ishiken369', 'my-first-project'}:
    base = 'https://nigihayahi03.com/' + name + '/'
files = set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0')[:-1])
counts, examples = Counter(), defaultdict(list)
listed, checked, peers, fingerprints = set(), set(), {}, {}
maps = set()
# Other GitHub Pages projects linked from the account's top-level sitemap.
projects = {'mukaebi/', 'ishiken369/', 'meshimusume369/'}
measurement = 'G-CX2WH9VGQ5'

def flag(kind, path):
    counts[kind] += 1
    if len(examples[kind]) < 12:
        examples[kind].append(path)

def read_map(path):
    if path in maps:
        return
    maps.add(path)
    try:
        tree = ET.parse(path)
    except (ET.ParseError, OSError):
        flag('sitemap unreadable', path)
        return
    index = tree.getroot().tag.endswith('sitemapindex')
    entries = tree.findall('./{*}sitemap/{*}loc' if index else './{*}url/{*}loc')
    if not entries:
        flag('empty sitemap',path)
    for loc in entries:
        url = (loc.text or '').strip()
        if not url.startswith(base) or '?' in url or '#' in url or '..' in unquote(url[len(base):]).split('/'):
            flag('invalid sitemap URL',path)
            continue
        rel = unquote(url[len(base):])
        if index:
            if rel in files:
                read_map(rel)
            else:
                flag('missing sitemap',rel)
            continue
        if url in listed:
            flag('repeated URL',rel)
        listed.add(url)
        if portal and rel in projects:
            continue
        target = rel + ('index.html' if url.endswith('/') else '')
        if target not in files or not Path(target).is_file() or not Path(target).stat().st_size:
            flag('missing page',target)
        elif target.removesuffix('index.html') != rel:
            flag('noncanonical sitemap URL',target)

def verify_tag(doc,path,rel):
    configs = doc.xpath('//script[@id="ga-page"]/text()')
    try:
        data = [json.loads(x) for x in configs]
    except ValueError:
        data = []
    expected = '../'*path.count('/')+'page-view.js'
    if path in ('kasuka/index.html','ufo/index.html','ishikano/index.html') and 'Google Analytics' not in doc.text_content():
        flag('privacy text',path)
    if (data != [dict(measurement=measurement,page=rel)] or
        doc.xpath('//script[contains(@src,"page-view.js")]/@src') != [expected] or
        doc.xpath('//script[contains(@src,"googletagmanager.com") or contains(text(),"gtag(")]')):
        flag('missing, duplicate or unisolated GA',path)

def verify(path):
    raw = Path(path).read_bytes()
    rel = path.removesuffix('index.html')
    url = base+rel
    # The large town archive uses the same static template throughout.
    if town:
        head,_,body=raw.partition(b'</head>')
        if re.findall(rb'<link rel="canonical" href="([^"]+)"',head) != [url.encode()]:
            flag('canonical',path)
        if b'noindex' in head.lower() and url in listed:
            flag('noindex in sitemap',path)
        if url not in listed and b'noindex' not in head.lower() and path not in {'privacy.html','terms.html','contact.html'}:
            flag('outside sitemap',path)
        text = re.sub(rb'<script.*?</script>|<[^>]+>|\s+',b'',body,flags=re.S)
    else:
        try:
            doc = html.fromstring(raw,parser=html.HTMLParser(encoding='utf-8'))
        except (ValueError,html.etree.ParserError):
            flag('HTML unreadable',path)
            return
        if portal and path.split('/')[0] in {'ishikano','enkai','kasuka','ufo'}:
            verify_tag(doc,path,rel)
        hidden = any(re.search(r'\b(noindex|none)\b',m.get('content',''),re.I)
                     for m in doc.iter('meta') if m.get('name','').lower() in ('robots','googlebot'))
        if not hidden and (path in ('enkai/find-en.html','page-view.html','ig/w1/review.html','preview.html') or
                           (name=='my-first-project' and path.startswith(('s/','works/')))):
            flag('expected noindex',path)
        if hidden:
            if url in listed:
                flag('noindex in sitemap',path)
            return
        if url not in listed and not (name=='japan-power-spots' and rel.endswith('/my-list/')):
            flag('outside sitemap',path)
        if doc.xpath('/html/head/link[@rel="canonical"]/@href') != [url]:
            flag('canonical',path)
        links=doc.xpath('/html/head/link[@rel="alternate" and @hreflang]')
        group={x.get('hreflang').lower():x.get('href','') for x in links}
        lang=doc.get('lang','').lower()
        if links and (len(group)!=len(links) or group.get(lang)!=url):
            flag('hreflang self or duplicate',path)
        peers[url]=(lang,group)
        text=''.join(''.join(doc.xpath('//body//text()[not(ancestor::script or ancestor::style)]')).split()).encode()
    if len(text)>80:
        digest=sha256(text).digest()
        if digest in fingerprints:
            flag('same body',path+' = '+fingerprints[digest])
        fingerprints[digest]=path

def probe_public():
    # Same fixed origin, no queries, redirects or personal data. Rotate samples
    # on large sites to avoid sending the entire archive to the public server.
    from datetime import date
    from http.client import HTTPSConnection
    from time import sleep
    urls = sorted(listed)
    if not urls:
        return
    start = (date.today().toordinal() // 7 * 96) % len(urls)
    sample = (urls[start:] + urls[:start])[:min(96,len(urls))]
    print(f'Live HTTPS sample {len(sample)} / {len(urls)}')
    for url in sample:
        conn = HTTPSConnection(urlsplit(base).hostname, timeout=5)
        try:
            conn.request('GET',urlsplit(url).path,headers={'User-Agent':'WeeklySiteWatch/1.0'})
            response = conn.getresponse()
            if response.status != 200 or not response.read(256):
                flag('HTTP '+str(response.status),url)
            if 'noindex' in response.getheader('X-Robots-Tag','').lower():
                flag('HTTP noindex',url)
        except Exception as exc:
            flag('HTTP '+type(exc).__name__,url)
        finally:
            conn.close()
        sleep(0.25)

def check():
    read_map('sitemap.xml')
    if portal:
        for m in ('kasuka/sitemap.xml','ufo/sitemap.xml'):
            read_map(m)
        for p,parts in {
          'page-view.html':[measurement,"page_referrer:''","page_location:'https://motonory-a.github.io/'", 'https://analytics.google.com'],
          'page-view.js':['no-referrer','config.page',measurement]
        }.items():
            code=Path(p).read_text() if p in files else ''
            if any(v not in code for v in parts) or re.search(r'(?:location\.(?:search|href)|document\.(?:referrer|title)|\.value\b|parent\.|URLSearchParams)',code.split('(() => {')[-1]):
                flag('GA isolation',p)
    notices={
      'motonory-a.github.io':['enkai/privacy.html','enkai/privacy-en.html','kasuka/index.html','ufo/index.html','ishikano/index.html'],
      'kippoui-hikkoshi':['index.html'],'japan-power-spots':['onsen/index.html','privacy/index.html'],
      'my-first-project':['privacy/index.html'],'kaiun-site':['privacy.html'],'ishiken369':['talk/privacy.html']}
    for path in notices.get(name,[]):
        if path not in files or not re.search(r'Google\s*(?:Analytics|アナリティクス)',Path(path).read_text(),re.I):
            flag('privacy notice',path)
    for path in sorted(files):
        if path.endswith('.html') and not path.startswith(('google','scripts/','tests/','ai-reports/','ai-requests/','.')):
            checked.add(path)
            verify(path)
    for url,(lang,group) in peers.items():
        for key,target in group.items():
            other,links=peers.get(target,('',{}))
            if (key!='x-default' and key!=other) or links.get(lang)!=url:
                flag('hreflang target or return',url)
    required=[]
    if portal:
        required=['enkai/privacy.html','enkai/privacy-en.html']
    if name=='japan-power-spots':
        required=[prefix+page for prefix in ('','en/','fr/','zh/','ko/','es/') for page in ('','ranking.html','gourmet.html','gourmet-guide.html','gourmet-shrine.html')]
    if name=='japan-power-spots':
        for path in required:
            if base+path not in listed:
                flag('missing sitemap entry',path)
    for path in required:
        expected=2 if portal else 6
        if len(set(peers.get(base+path,('',{}))[1])-{'x-default'})<expected:
            flag('missing language group',path)
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        probe_public()
    print(f'Sitemaps {len(maps)} / URLs {len(listed)} / HTML {len(checked)} / flags {sum(counts.values())}')
    print('~~~json')
    print(json.dumps(dict(counts=counts,examples=examples),ensure_ascii=False,indent=2).replace('~','\\u007e'))
    print('~~~')
    return bool(counts)

if __name__=='__main__':
    raise SystemExit(check())
