# Builds the CV page from content.json (`npm run cv`); scripts/cv-pdf.cjs prints it to PDF.
import html, json, re, sys
src, fonts, out = sys.argv[1:4]
d = json.load(open(src))
p = d['profile']
e = html.escape

def when_key(w):
    # sort newest first by the start date, e.g. "Sept 2024 - Now"
    m = re.search(r'(\d{4})', w)
    months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split()
    mo = next((i for i, n in enumerate(months) if w.lower().startswith(n)), 0)
    return (int(m.group(1)) if m else 0, mo)

work = sorted([x for x in d['experience'] if x['kind'] == 'work'], key=lambda x: when_key(x['when']), reverse=True)
edu = sorted([x for x in d['experience'] if x['kind'] != 'work'], key=lambda x: when_key(x['when']), reverse=True)
dash = lambda w: e(w.replace(' - ', ' — '))

def entry(x):
    notes = ''.join(f'<li>{e(n)}</li>' for n in x['notes'])
    return f'''<div class="entry"><div class="when">{dash(x["when"])}</div><div class="what">
      <h3>{e(x["title"])}</h3><p class="org">{e(x["org"])}</p>{f"<ul>{notes}</ul>" if notes else ""}</div></div>'''

# on one page there is room for each project's first two sentences (the site shows them all)
brief = lambda t: ' '.join(re.split(r'(?<=[.!?])\s+', t.strip())[:2])
def project(x):
    url = x.get('href', '')
    host = re.sub(r'^https?://(www\.)?', '', url).rstrip('/')
    return f'''<div class="proj"><div class="proj-head"><h3>{e(x["name"])}</h3><span class="tag">{e(x.get("type",""))} · {e(x["year"])}</span></div>
      <p>{e(brief(x.get("blurb", "")))}</p>{f'<a href="{e(url)}">{e(host)}</a>' if url else ""}</div>'''

# three levels, as on the site (src/data.ts TIERS): 8+ proficient, 6-7 comfortable, else familiar
TIERS = [('Proficient', 8, 'proficient'), ('Comfortable → Proficient', 7, 'rising'), ('Comfortable', 6, 'comfortable'), ('Familiar', 0, 'familiar')]
tier = lambda lv: next(k for n, m, k in TIERS if lv >= m)
groups = []
for s in d['skills']:
    if s['group'] not in groups: groups.append(s['group'])
legend = '<div class="legend">' + ''.join(f'<span><i class="chip-{k}"></i>{e(n)}</span>' for n, _, k in TIERS) + '</div>'
skills = legend + ''.join(
    f'<div class="sg"><p class="label">{e(g)}</p><div class="chips">' + ''.join(
        f'<span class="chip chip-{tier(s["level"])}">{e(s["name"])}</span>' for s in d['skills'] if s['group'] == g) + '</div></div>'
    for g in groups)
langs = ''.join(f'<div class="lang"><span>{e(l["name"])}</span><span class="muted">{e(l["level"])}</span></div>' for l in p['languages'])
links = {l['label']: l['href'] for l in p['links']}
short = lambda u: re.sub(r'^https?://(www\.)?', '', u).rstrip('/')
contact = [
    ('Email', f'<a href="mailto:{e(p["email"])}">{e(p["email"])}</a>'),
    ('Location', e(p['location'])),
    ('Website', '<a href="https://vladgabrielneculai.github.io">vladgabrielneculai.github.io</a>'),
] + [(k, f'<a href="{e(links[k])}">{e(short(links[k]))}</a>') for k in ('GitHub', 'LinkedIn') if k in links]
contact_html = ''.join(f'<div class="c"><p class="label">{k}</p><p>{v}</p></div>' for k, v in contact)
edu_html = ''.join(f'<div class="edu"><p class="label">{dash(x["when"])}</p><h3>{e(x["title"])}</h3><p class="muted">{e(x["org"])}</p></div>' for x in edu)
# the CV leaves the car out: drop any sentence about it
nocar = lambda t: ' '.join(x for x in re.split(r'(?<=[.!?])\s+', t) if not re.search(r'\b(car|cars|Mazda\w*)\b', x))
about = ''.join(f'<p>{e(nocar(a))}</p>' for a in p['about'] if nocar(a))
photo = p.get('photo', '')

page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{e(p["name"])} — CV</title>
<link rel="stylesheet" href="file://{fonts}/@fontsource-variable/manrope/index.css">
<link rel="stylesheet" href="file://{fonts}/@fontsource-variable/jetbrains-mono/index.css">
<style>
@page {{ size: A4; margin: 0 }}
* {{ box-sizing: border-box; margin: 0; padding: 0 }}
:root {{ --ink: #14161a; --accent: #b1121d; --line: rgb(20 22 26 / .12); --muted: rgb(20 22 26 / .6) }}
html {{ font: 400 8.2pt/1.32 'Manrope Variable', sans-serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact }}
a {{ color: inherit; text-decoration: none }}
.page {{ width: 210mm; height: 297mm; overflow: hidden; display: grid; grid-template-columns: 64mm 1fr }}
aside {{ background: #14161a; color: #e9ebee; padding: 12mm 6mm 10mm 8mm }}
main {{ padding: 10mm 10mm 4mm 8mm }}
.photo {{ width: 30mm; height: 30mm; border-radius: 50%; object-fit: cover; border: 1.2mm solid #2a2d33; margin-bottom: 5mm }}
.label {{ font: 600 7.2pt 'JetBrains Mono Variable', monospace; letter-spacing: .06em; text-transform: uppercase; color: rgb(233 235 238 / .5) }}
main .label {{ color: var(--muted) }}
aside h2 {{ font-size: 8pt; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #ff5c63; margin: 5.5mm 0 2.5mm }}
.c {{ margin-bottom: 2mm }} .c p:last-child {{ font-size: 8.3pt; word-break: break-word }}
.sg {{ margin-bottom: 2.4mm }} .sg .label {{ margin-bottom: 1.4mm }}
.skill {{ display: grid; grid-template-columns: 1fr 19mm; align-items: center; gap: 2mm; font-size: 8.3pt; margin-bottom: .5mm }}
.bar {{ height: 1.3mm; background: rgb(255 255 255 / .14); border-radius: 1mm; overflow: hidden }}
.bar i {{ display: block; height: 100%; background: var(--accent) }}
.chips {{ display: flex; flex-wrap: wrap; gap: 1.2mm }}
.chip {{ font-size: 8pt; font-weight: 600; padding: .5mm 2.2mm; border-radius: 3mm; border: .25mm solid rgb(255 255 255 / .22) }}
.chip-proficient {{ background: var(--accent); border-color: var(--accent); color: #fff }}
.chip-rising {{ background: rgb(177 18 29 / .18); border-color: var(--accent); color: #ff8a8f }}
.chip-comfortable {{ background: rgb(255 255 255 / .12) }}
.chip-familiar {{ color: rgb(233 235 238 / .75) }}
.legend {{ display: grid; grid-template-columns: auto auto; justify-content: start; gap: 1mm 3mm; font-size: 6.6pt; white-space: nowrap; color: rgb(233 235 238 / .6); margin-bottom: 2.6mm }}
.legend span {{ display: flex; align-items: center; gap: .9mm }}
.legend i {{ flex: none; width: 2.3mm; height: 2.3mm; border-radius: 50%; border: .25mm solid rgb(255 255 255 / .3) }}
.lang {{ display: flex; justify-content: space-between; font-size: 8.3pt; margin-bottom: .5mm }}
.edu {{ margin-bottom: 2.6mm }} .edu h3 {{ font-size: 8.6pt; font-weight: 700; line-height: 1.3 }} .edu p {{ font-size: 8pt }}
.muted {{ color: rgb(233 235 238 / .55) }}
header .role {{ font: 600 8.4pt 'JetBrains Mono Variable', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--accent) }}
header h1 {{ font-size: 26pt; font-weight: 800; line-height: .98; letter-spacing: -.035em; margin: 1.5mm 0 3mm }}
.about p {{ color: rgb(20 22 26 / .78); margin-bottom: 1.6mm }}
section h2 {{ display: flex; align-items: center; gap: 3mm; font-size: 8pt; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--accent); margin: 3mm 0 2mm }}
section h2::after {{ content: ''; flex: 1; height: .3mm; background: var(--line) }}
.entry {{ display: grid; grid-template-columns: 25mm 1fr; gap: 3mm; margin-bottom: 2mm; break-inside: avoid }}
.when {{ font: 500 7pt/1.8 'JetBrains Mono Variable', monospace; color: var(--muted) }}
.entry h3, .proj h3 {{ font-size: 9.8pt; font-weight: 800; line-height: 1.3 }}
.org {{ color: var(--muted); font-weight: 600 }}
.entry ul {{ margin: 1.2mm 0 0 4mm; color: rgb(20 22 26 / .8) }}
.entry li {{ margin-bottom: .1mm }} .entry li::marker {{ color: var(--accent) }}
.proj {{ border: .3mm solid var(--line); border-radius: 3mm; padding: 1.8mm 3.2mm; margin-bottom: 1.8mm; break-inside: avoid }}
.proj-head {{ display: flex; justify-content: space-between; align-items: baseline }}
.tag {{ font: 600 7.2pt 'JetBrains Mono Variable', monospace; letter-spacing: .05em; text-transform: uppercase; color: var(--accent) }}
.proj p {{ color: rgb(20 22 26 / .78); margin: 1mm 0 }}
.proj a {{ font-weight: 700; color: var(--accent) }}
</style></head><body><div class="page">
<aside>
  {f'<img class="photo" src="{photo}" alt="">' if photo else ''}
  <h2 style="margin-top:0">Contact</h2>{contact_html}
  <h2>Skills</h2>{skills}
  <h2>Languages</h2>{langs}
  <h2>Education</h2>{edu_html}
</aside>
<main>
  <header><p class="role">{e(p["role"])}</p><h1>{e(p["name"])}</h1><div class="about">{about}</div></header>
  <section><h2>Experience</h2>{''.join(entry(x) for x in work)}</section>
  <section><h2>Projects</h2>{''.join(project(x) for x in d['projects'])}</section>
</main></div></body></html>'''
open(out, 'w').write(page)
print('written', out)
