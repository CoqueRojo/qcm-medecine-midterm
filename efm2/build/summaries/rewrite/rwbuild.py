"""Compile a rewritten chapter (rw/<key>.txt) into efm2/sum/<key>.js.
usage: python3 -I rwbuild.py <efm2 dir> <key> [<key> ...]
Kept from the original chapter (git rev in ORIG, figures in figs/<key>.json): mod, sub, code, ch, title, prof, sub_t,
src, tags, slides, radar. A new chapter with no original gives these in one line "@meta {json}". Everything else comes from the markup (see README.md in this folder)."""
import html, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ORIG = '53d3a6a'          # last commit before the rewrite
KEEP = ['mod', 'sub', 'code', 'ch', 'title', 'prof', 'sub_t', 'src', 'tags', 'slides', 'radar']

def orig(efm2, key):
    s = subprocess.run(['git', '-C', efm2, 'show', f'{ORIG}:efm2/sum/{key}.js'], capture_output=True, text=True, check=True).stdout
    return json.loads(s[s.index('(') + 1:s.rindex(')')])

def inl(t):
    t = t.replace('✗NOT', '<span class="no">✗ NOT</span>')
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'!!(.+?)!!', r'<r>\1</r>', t)
    t = re.sub(r'\[\[(.+?)\]\]', r'<g>\1</g>', t)
    t = re.sub(r'==(.+?)==', r'<y>\1</y>', t)
    t = re.sub(r'(?<![\w_])__(.+?)__(?![\w_])', r'<u>\1</u>', t)
    t = re.sub(r'\[(sg|ts|cs|tr|fc) ([^\]]+)\]\s*', r'<span class="chip \1">\2</span> ', t)
    t = re.sub(r'\{(tp|cl|mn|cw|bs) ([^}]+)\}\s*', r'<span class="k \1">\2</span> ', t)
    return t.strip()

class Body:
    """Block markup -> HTML. Lines are (indent, text)."""
    def __init__(self, figs, key):
        self.figs, self.key = figs, key
    def fig(self, fid):
        if fid not in self.figs: raise SystemExit(f'{self.key}: unknown figure {fid}')
        f = self.figs[fid]
        return f if f.startswith('<div class="fig"') or f.startswith('<div class="im"') else f'<div class="fig">{f}</div>'
    def render(self, lines):
        out, aside, i = [], [], 0
        while i < len(lines):
            ind, t = lines[i]
            if t.startswith('fig:'):
                # Section figures sit in the narrow side column: drop a fixed inline max-width so the svg scales to the column.
                aside += [re.sub(r';max-width:[\d.]+px', '', self.fig(x.strip())) for x in t[4:].split(',') if x.strip()]; i += 1
            elif t.startswith('figrow:'):
                out.append('<div class="two">' + ''.join(f'<div>{self.fig(x.strip())}</div>' for x in t[7:].split(',') if x.strip()) + '</div>'); i += 1
            elif t.startswith('- '):
                j = i; items = []
                while j < len(lines) and lines[j][1].startswith('- ') and lines[j][0] == ind:
                    sub = []; k = j + 1
                    while k < len(lines) and lines[k][0] > ind: sub.append(lines[k]); k += 1
                    items.append(inl(lines[j][1][2:]) + (self.render(sub) if sub else '')); j = k
                cls = ' class="bl"' if ind == 0 else ''
                out.append(f'<ul{cls}>' + ''.join(f'<li>{x}</li>' for x in items) + '</ul>'); i = j
            elif t.startswith('1. ') or re.match(r'^\d+\. ', t):
                j = i; items = []
                while j < len(lines) and re.match(r'^\d+\. ', lines[j][1]): items.append(inl(re.sub(r'^\d+\. ', '', lines[j][1]))); j += 1
                out.append('<ol>' + ''.join(f'<li>{x}</li>' for x in items) + '</ol>'); i = j
            elif t.startswith('|'):
                j = i; rows = []
                while j < len(lines) and lines[j][1].startswith('|'):
                    rows.append([c.strip() for c in lines[j][1].strip().strip('|').split('|')]); j += 1
                h = '<table class="t"><tr>' + ''.join(f'<th>{inl(c)}</th>' for c in rows[0]) + '</tr>'
                h += ''.join('<tr>' + ''.join(f'<td>{inl(c)}</td>' for c in r) + '</tr>' for r in rows[1:]) + '</table>'
                out.append(h); i = j
            elif t.startswith('> '):
                out.append(f'<p>{inl(t[2:])}</p>'); i += 1
            elif t.startswith('note: '):
                out.append(f'<p class="note">{inl(t[6:])}</p>'); i += 1
            elif t.strip() == '---':          # ends a table so the next one starts fresh
                i += 1
            elif t.startswith('### '):
                out.append(f'<p class="lbl">{inl(t[4:])}</p>'); i += 1
            elif t.startswith('cards:'):
                cs = [c.split('|', 1) for c in t[6:].split(' ; ')]
                out.append('<div class="cards">' + ''.join(f'<div class="card"><div class="v">{inl(v)}</div><div class="d">{inl(d)}</div></div>' for v, d in cs) + '</div>'); i += 1
            elif t.startswith('flow:'):
                st = [s.strip() for s in t[5:].split(' > ')]
                out.append('<div class="flow">' + '<div class="ar">›</div>'.join(
                    f'<div class="st{" dk" if s.startswith("!") else ""}">{inl(s.lstrip("!"))}</div>' for s in st) + '</div>'); i += 1
            elif re.match(r'^(box|method) ', t):
                m = re.match(r'^(box|method) (\S+) (.*):$', t)
                kind, cls, lab = m.group(1), m.group(2), m.group(3)
                cls = '' if cls == '-' else cls
                j = i + 1; sub = []
                while j < len(lines) and lines[j][0] > ind: sub.append(lines[j]); j += 1
                if kind == 'box':
                    if all(not re.match(r'^(- |\| |\d+\. |fig|flow|cards)', x[1]) for x in sub):
                        inner = '<br>'.join(inl(x[1][2:] if x[1].startswith('> ') else x[1]) for x in sub)
                    else: inner = self.render(sub)
                    out.append(f'<div class="xb {cls}"><b class="xl">{inl(lab)}</b> {inner}</div>')
                else:
                    out.append(f'<div class="method"><p class="lbl">{inl(lab)}</p>{self.render(sub)}</div>')
                i = j
            elif t in ('do:', 'dont:'):
                pair = []
                j = i
                while j < len(lines) and lines[j][1] in ('do:', 'dont:') and len(pair) < 2:
                    k = j + 1; sub = []
                    while k < len(lines) and lines[k][0] > lines[j][0]: sub.append(lines[k]); k += 1
                    lab = 'DO' if lines[j][1] == 'do:' else "DON'T"
                    pair.append(f'<div class="{lines[j][1][:-1]}"><b class="xl">{lab}</b>{self.render(sub)}</div>'); j = k
                out.append('<div class="dd">' + ''.join(pair) + '</div>'); i = j
            else:
                out.append(f'<p>{inl(t)}</p>'); i += 1
        h = ''.join(out)
        if aside:
            h = f'<div class="side"><div class="main">{h}</div><div class="aside">{"".join(aside)}</div></div>'
        return h

def parse(txt):
    """-> list of (field, arg, [(indent, line)])"""
    blocks = []
    for raw in txt.split('\n'):
        if raw.strip().startswith('//') or raw.startswith('==='): continue
        if raw.startswith('@'):
            m = re.match(r'@(\w+)\s?(.*)', raw); blocks.append([m.group(1), m.group(2).strip(), []]); continue
        if not raw.strip() or not blocks: continue
        ind = len(raw) - len(raw.lstrip(' '))
        blocks[-1][2].append((ind, raw.strip()))
    return blocks

def cloze(t):
    m = re.search(r'\{\{(.+?)\}\}', t)
    if not m: raise SystemExit('card without {{answer}}: ' + t)
    a = m.group(1)
    f = inl(t[:m.start()] + '\x00' + t[m.end():]).replace('\x00', '<span class="blank">?</span>')
    x = inl(t[:m.start()] + '**' + a + '**' + t[m.end():])
    return f, inl(a), x

def build(efm2, key):
    txt = open(os.path.join(HERE, 'rw', key + '.txt'), encoding='utf-8').read()
    # a chapter written from scratch (History and Art, Dec 2026) has no original: its fixed fields come from one
    # line "@meta {json}" (mod, sub, code, ch, title, prof, sub_t, src, tags, slides, radar) and it has no figures
    meta = next((json.loads(a) for f, a, l in parse(txt) if f == 'meta'), None)
    o = dict(meta, figs=[]) if meta is not None else orig(efm2, key)
    ff = os.path.join(HERE, 'figs', key + '.json')
    figs = json.load(open(ff, encoding='utf-8')) if os.path.exists(ff) else {}
    extra_f = os.path.join(HERE, 'newfigs', key + '.json')
    if os.path.exists(extra_f): figs.update(json.load(open(extra_f, encoding='utf-8')))
    B = Body(figs, key)
    d = {k: o[k] for k in KEEP if k in o}
    d.update(dict(where='', figs=[B.fig(f'F{k}') for k in range(len(o['figs']))], story=[], chain_t='', chain=[], picture='', cya=[], prof_said=o.get('prof_said', []),
                  goal='', secs=[], extra=[], memo='', trap='', in3='', cards=[]))
    for f, arg, lines in parse(txt):
        body = lambda: B.render([(i, t) for i, t in lines])
        if f == 'meta': continue
        elif f == 'radar':   # "- old text => new text": corrects a line of the radar kept from the original
            for i, t in lines:
                old, new = [x.strip() for x in t[2:].split(' => ')]
                hit = [r for r in d['radar'] if r['t'] == old]
                if len(hit) != 1: raise SystemExit(f'{key}: radar line not found: {old}')
                hit[0]['t'] = new
        elif f == 'where': d['where'] = inl(arg)
        elif f == 'figs': d['figs'] = [B.fig(x.strip()) for x in arg.split(',') if x.strip()] if arg != 'none' else []
        elif f == 'story':
            cur = None
            for i, t in lines:
                if t.startswith('# '): cur = [inl(t[2:]), '']; d['story'].append(cur)
                else: cur[1] = (cur[1] + ' ' + inl(t)).strip()
        elif f == 'chain': d['chain_t'] = inl(arg); d['chain'] = [inl(t[2:]) for i, t in lines]
        elif f == 'picture': d['picture'] = inl(' '.join([arg] + [t for i, t in lines]))
        elif f == 'cya': d['cya'] = [inl(t[2:]) for i, t in lines]
        elif f == 'prof': d['prof_said'] = [inl(t[2:]) for i, t in lines]
        elif f == 'goal': d['goal'] = inl(arg)
        elif f == 'sec':
            s = dict(n=len(d['secs']) + 1, title=inl(arg), key='', cue=[], tags=[], body='')
            rest = []
            for i, t in lines:
                if i == 0 and t.startswith('key: '): s['key'] = inl(t[5:])
                elif i == 0 and t.startswith('cue: '): s['cue'] = [inl(x.strip()) for x in t[5:].split(' | ')]
                elif i == 0 and t.startswith('tags: '): s['tags'] = json.loads(t[6:])
                else: rest.append((i, t))
            s['body'] = B.render(rest); d['secs'].append(s)
        elif f == 'extra':
            if arg.strip() == 'keep': d['extra'] += o.get('extra', [])   # the original strip of course photos, unchanged
            else: d['extra'].append(body())
        elif f in ('memo', 'trap'):
            d[f] = ''.join(f'<p>{inl(t[2:])}</p>' if t.startswith(('- ', '> ')) else B.render([(0, t)]) for i, t in lines)
        elif f == 'in3': d['in3'] = inl(' '.join([arg] + [t for i, t in lines]))
        elif f == 'cards':
            grp = ''
            for i, t in lines:
                if t.startswith('# '): grp = t[2:]; continue
                t = t[2:] if t.startswith('- ') else t
                if '::' in t:
                    q, a, *x = [p.strip() for p in t.split('::')]
                    d['cards'].append(dict(c=grp, f=inl(q), a=inl(a), x=inl(x[0]) if x else inl(a)))
                else:
                    fq, a, x = cloze(t); d['cards'].append(dict(c=grp, f=fq, a=a, x=x))
        else: raise SystemExit(f'{key}: unknown field @{f}')
    for k in ('where', 'in3'):
        if not d[k]: raise SystemExit(f'{key}: @{k} missing')
    out = os.path.join(efm2, 'sum', key + '.js')
    open(out, 'w', encoding='utf-8').write('EFM2.sum(' + json.dumps(d, ensure_ascii=False) + ');\n')
    return d

if __name__ == '__main__':
    efm2 = sys.argv[1]
    for key in sys.argv[2:]:
        d = build(efm2, key)
        print(key, 'secs', len(d['secs']), 'cards', len(d['cards']), 'story', len(d['story']))
