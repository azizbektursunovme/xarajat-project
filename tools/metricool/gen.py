# Builds one Playwright script per post for scheduling in Metricool (see tools/metricool/README.md).
#   python tools/metricool/gen.py "<folder with izohlar.txt and the media>" [out_dir=.playwright-mcp]
# izohlar.txt blocks look like:
#   == 2026-12-08T20:00  Reel  1-8dek-reel.mp4 (muqova: 1-8dek-reel-muqova.jpg)
#   <caption lines>
#   ALT 1: <alt text for image 1>
# Each script opens the 8 PM cell of that day in the Metricool calendar, sets the type, types the caption,
# uploads the media (and the Reel cover), adds alt texts, presses Schedule and reports the toast.
import json, re, io, datetime, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.abspath(sys.argv[1]) + os.sep
OUTD = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else '.playwright-mcp') + os.sep
os.makedirs(OUTD, exist_ok=True)
src = io.open(DIR + 'izohlar.txt', encoding='utf-8').read()
blocks = re.split(r'^== ', src, flags=re.M)[1:]
cols = {'Sun': 181, 'Mon': 339, 'Tue': 497, 'Wed': 656, 'Thu': 814, 'Fri': 972, 'Sat': 1130}  # day columns at a 1280×900 viewport
tpl = io.open(os.path.join(HERE, 'tpl.js'), encoding='utf-8').read()
for b in blocks:
    head, body = b.split('\n', 1)
    date = head.split('T')[0].strip()
    parts = head.split()
    typ, media = parts[1], parts[2]
    m = re.search(r'muqova: ([^)]+)\)', head)
    cover = m.group(1).strip() if m else None
    cap, alts = [], []
    for l in body.strip('\n').split('\n'):
        if l.startswith('ALT '):
            alts.append(l.split(': ', 1)[1])
        else:
            cap.append(l)
    while cap and cap[-1] == '':
        cap.pop()
    cap = [l + ' ' if l.rstrip().endswith('@xarajatttbot') else l for l in cap]  # a space so the @mention popup doesn't eat Enter
    d = datetime.date.fromisoformat(date)
    sunday = d - datetime.timedelta(days=(d.weekday() + 1) % 7)
    P = dict(date=date, label=d.strftime('%b ') + str(d.day) + ', ' + str(d.year) + ' 8:00 PM', x=cols[d.strftime('%a')], week=sunday.strftime('%b ') + str(sunday.day),
             type=typ, kind='video' if media.endswith('.mp4') else 'image', media=[DIR + media], cover=(DIR + cover) if cover else None, lines=cap, alts=alts)
    for p in P['media'] + ([P['cover']] if P['cover'] else []):
        assert os.path.exists(p), p
    io.open(OUTD + 'post-' + date + '.js', 'w', encoding='utf-8').write(tpl.replace('__P__', json.dumps(P, ensure_ascii=False)))
    print(date, typ, P['week'], P['label'], 'alts', len(alts), 'cover', bool(cover))
