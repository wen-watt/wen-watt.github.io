#!/usr/bin/env python3
"""The day each picture came to this site, read from git (the first commit that holds the file): tools/media/picture-dates.json.
It is the day of publication here, not the day the picture was made. build_meta.py writes it as uploadDate into the ImageObject of a page.
A new picture that is not in git yet gets today's date. A date that stands in the file is never changed. Run before tools/meta/build_meta.py."""
import datetime, html, json, os, re, subprocess
os.chdir(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))); OUT = 'tools/media/picture-dates.json'
D = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}; S = 'https://wen-watt.github.io/'; want = set()
for f in subprocess.check_output(['git', 'ls-files', '-c', '-o', '--exclude-standard', '*.html', 'sitemap.xml'], text=True).split('\n'):
    if f and os.path.exists(f): want |= {html.unescape(x) for x in re.findall(re.escape(S) + r'([^"<>\s?#]+\.(?:jpe?g|png|gif|webp|svg))', open(f, encoding='utf-8').read())}
new = {f for f in want if f not in D and os.path.exists(f)}
if new:
    first, day = {}, ''
    for l in subprocess.check_output(['git', '-c', 'core.quotePath=false', 'log', '--reverse', '--no-renames', '--diff-filter=A', '--name-only', '--format=@%cs'], text=True).split('\n'):
        if l.startswith('@'): day = l[1:]
        elif l: first.setdefault(l, day)
    today = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')
    for f in new: D[f] = first.get(f, today)
    open(OUT, 'w', encoding='utf-8').write(json.dumps(dict(sorted(D.items())), ensure_ascii=False, indent=0) + '\n')
print(len(D), 'pictures,', len(new), 'new')
