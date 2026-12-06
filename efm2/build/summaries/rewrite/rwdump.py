"""Dump a summary chapter (sum/<key>.js) as editable markup for the rewrite.
usage: python3 -I rwdump.py <efm2 dir> <key> [--src <git rev>]   -> prints markup, saves figure blobs to figs/<key>.json
Figures (div.fig, div.im, bare svg/img) are replaced by [FIG id: words] and kept verbatim in figs/<key>.json."""
import json, os, re, sys, subprocess
from bs4 import BeautifulSoup, NavigableString, Tag

HERE = os.path.dirname(os.path.abspath(__file__))

def load(efm2, key, rev=None):
    if rev:
        s = subprocess.run(['git', '-C', efm2, 'show', f'{rev}:efm2/sum/{key}.js'], capture_output=True, text=True, check=True).stdout
    else:
        s = open(os.path.join(efm2, 'sum', key + '.js'), encoding='utf-8').read()
    return json.loads(s[s.index('(') + 1:s.rindex(')')])

INL = {'b': '**', 'strong': '**', 'r': '!!', 'y': '==', 'u': '__'}

def inline(el):
    out = []
    for c in el.children:
        if isinstance(c, NavigableString):
            out.append(str(c)); continue
        n = c.name
        cls = ' '.join(c.get('class', []))
        if n in INL: out.append(INL[n] + inline(c) + INL[n])
        elif n == 'g': out.append('[[' + inline(c) + ']]')
        elif n == 'span' and 'chip' in cls: out.append('[' + cls.replace('chip', '').strip() + ' ' + c.get_text() + '] ')
        elif n == 'span' and cls == 'no': out.append('✗NOT')
        elif n == 'span' and cls.startswith('k '): out.append('{' + cls[2:] + ' ' + c.get_text() + '} ')
        elif n == 'span' and 'blank' in cls: out.append('{{?}}')
        elif n == 'br': out.append(' / ')
        elif n in ('sub', 'sup'): out.append(c.get_text())
        else: out.append(inline(c))
    return ''.join(out)

class Dumper:
    def __init__(self, figs, prefix):
        self.figs, self.prefix, self.n = figs, prefix, 0
    def fig(self, el):
        self.n += 1; fid = f'{self.prefix}{self.n}'
        self.figs[fid] = str(el)
        words = ' · '.join(t.get_text(' ', strip=True) for t in el.find_all(['text', 'figcaption']) if t.get_text(strip=True))
        cap = el.find(class_='cap')
        cap = cap.get_text(' ', strip=True) if cap else ''
        img = el.find(['img', 'image'])
        src = (img.get('src') or img.get('href')) if img else ''
        return f'[FIG {fid}: {cap} | {src} | {words[:160]}]'
    def block(self, el, ind=''):
        lines = []
        for c in el.children:
            if isinstance(c, NavigableString):
                if c.strip(): lines.append(ind + c.strip())
                continue
            n = c.name; cls = ' '.join(c.get('class', []))
            if n in ('svg', 'img') or (n == 'div' and cls in ('fig', 'im')):
                lines.append(ind + self.fig(c))
            elif n in ('ul', 'ol'):
                for li in c.find_all('li', recursive=False):
                    sub = [x for x in li.children if isinstance(x, Tag) and x.name in ('ul', 'ol', 'table', 'div')]
                    for x in sub: x.extract()
                    lines.append(ind + '- ' + inline(li).strip())
                    for x in sub:
                        wrap = BeautifulSoup('<div></div>', 'html.parser').div; wrap.append(x)
                        lines += self.block(wrap, ind + '  ')
            elif n == 'table':
                for tr in c.find_all('tr'):
                    lines.append(ind + '| ' + ' | '.join(inline(td).strip() for td in tr.find_all(['th', 'td'])) + ' |')
            elif n == 'p':
                lines.append(ind + ('> ' if cls != 'lbl' else '### ') + inline(c).strip())
            elif n == 'div' and cls == 'cards':
                lines.append(ind + 'cards: ' + ' ; '.join(inline(k.find(class_='v')) + ' | ' + inline(k.find(class_='d')) for k in c.find_all(class_='card')))
            elif n == 'div' and cls == 'card':
                lines.append(ind + 'cards: ' + inline(c.find(class_='v')) + ' | ' + inline(c.find(class_='d')))
            elif n == 'div' and cls == 'flow':
                lines.append(ind + 'flow: ' + ' > '.join(inline(s).strip() for s in c.find_all(class_='st')))
            elif n == 'div' and cls.startswith('xb'):
                xl = c.find(class_='xl'); lab = xl.get_text(strip=True) if xl else ''
                if xl: xl.extract()
                lines.append(ind + f'box {cls[3:] or "-"} {lab}:')
                lines += self.block(c, ind + '  ')
            elif n == 'div' and cls == 'dd':
                for d in c.find_all('div', recursive=False):
                    lines.append(ind + ' '.join(d.get('class', [])) + ':')
                    lines += self.block(d, ind + '  ')
            elif n in ('div', 'section'):
                lines += self.block(c, ind)
            elif n in ('h3', 'h4', 'b', 'span', 'r', 'g', 'u', 'y'):
                lines.append(ind + inline(c).strip())
            else:
                lines.append(ind + inline(c).strip())
        return lines

def html_block(d, html):
    return d.block(BeautifulSoup('<div>' + html + '</div>', 'html.parser').div)

def main():
    efm2, key = sys.argv[1], sys.argv[2]
    rev = sys.argv[sys.argv.index('--src') + 1] if '--src' in sys.argv else None
    j = load(efm2, key, rev)
    figs = {}
    out = [f'=== {key} · {j["title"]} · {j.get("sub_t","")}', f'tags: {j.get("tags")}']
    d = Dumper(figs, 'F')
    for k, f in enumerate(j['figs']):
        figs[f'F{k}'] = f
        soup = BeautifulSoup(f, 'html.parser')
        words = ' · '.join(t.get_text(' ', strip=True) for t in soup.find_all('text') if t.get_text(strip=True))
        cap = soup.find(class_='cap'); cap = cap.get_text(' ', strip=True) if cap else ''
        out.append(f'@fig F{k}: {cap} | {words[:200]}')
    for s in j.get('slides', []): out.append(f'@slide {s["img"]} | {s["cap"]}')
    out.append('@where ' + inline(BeautifulSoup('<div>' + j['where'] + '</div>', 'html.parser').div))
    out.append('@story')
    for t, x in j['story']:
        out.append('# ' + t); out.append(inline(BeautifulSoup('<div>' + x + '</div>', 'html.parser').div))
    if j.get('chain'):
        out.append('@chain ' + j.get('chain_t', ''))
        out += ['- ' + inline(BeautifulSoup('<div>' + c + '</div>', 'html.parser').div) for c in j['chain']]
    out.append('@picture ' + inline(BeautifulSoup('<div>' + (j.get('picture') or '') + '</div>', 'html.parser').div))
    out.append('@cya'); out += ['- ' + q for q in j.get('cya', [])]
    out.append('@prof'); out += ['- ' + inline(BeautifulSoup('<div>' + q + '</div>', 'html.parser').div) for q in j.get('prof_said', [])]
    out.append('@goal ' + (j.get('goal') or ''))
    out.append('@radar (kept as is)')
    for r in j.get('radar', []): out.append(f'  {r.get("n")}× {inline(BeautifulSoup("<div>"+r["t"]+"</div>","html.parser").div)}  ({r.get("s","")})')
    for i, s in enumerate(j['secs']):
        d.prefix = f'S{s["n"]}.'; d.n = 0
        out.append(f'@sec {s["title"]}')
        out.append('key: ' + inline(BeautifulSoup('<div>' + (s.get('key') or '') + '</div>', 'html.parser').div))
        out.append('cue: ' + ' | '.join(s.get('cue', [])))
        out.append('tags: ' + json.dumps(s.get('tags', []), ensure_ascii=False))
        out += html_block(d, s['body'])
    for i, x in enumerate(j.get('extra', [])):
        d.prefix = f'X{i+1}.'; d.n = 0
        out.append('@extra'); out += html_block(d, x)
    d.prefix = 'M'; d.n = 0
    out.append('@memo'); out += html_block(d, j.get('memo') or '')
    d.prefix = 'T'; d.n = 0
    out.append('@trap'); out += html_block(d, j.get('trap') or '')
    out.append('@in3 ' + inline(BeautifulSoup('<div>' + (j.get('in3') or '') + '</div>', 'html.parser').div))
    out.append(f'@cards ({len(j.get("cards", []))} old cards, not shown)')
    os.makedirs(os.path.join(HERE, 'figs'), exist_ok=True)
    json.dump(figs, open(os.path.join(HERE, 'figs', key + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('\n'.join(re.sub(r'[ \t]+', ' ', l).rstrip() for l in out))

main()
