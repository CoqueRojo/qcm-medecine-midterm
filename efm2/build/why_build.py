#!/usr/bin/env python3
"""Hint and "Why?" of the questions: build/why/<module>-<part>.txt -> data/why-<module>.js (read by why.js).

One line per question:   id | hint
                    or   id | hint | why question | why answer
Hint = how to think, before the answer: never the answer, no right option word for word.
Why  = only when there is a reason, a mechanism or a trick worth saying out loud; one or two short sentences to compare with.
Lines starting with # are comments. The options are shuffled on the site: never write a letter ("option B").

python3 build/why_build.py            writes every module that has a source file
python3 build/why_build.py --missing  counts the questions without a hint
python3 build/why_build.py --list <module>-<part> [n]  prints the questions without a hint, ready to be read
"""
import glob, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
LOAD = r"""
const fs=require('fs'),D=[];const E={add(m){m.q.forEach(q=>{q.mod=m.id;D.push(q)})},more(k,l){l.forEach(q=>{q.mod=k;D.push(q)})}};
const f=fs.readdirSync('data').filter(x=>/\.js$/.test(x)&&!/^why-/.test(x)).sort((a,b)=>/-/.test(a)-/-/.test(b));
for(const x of f)new Function('EFM2','window',fs.readFileSync('data/'+x,'utf8'))(E,{});
process.stdout.write(JSON.stringify(D.filter(q=>q.a.length<q.o.length)));"""
Q = json.loads(subprocess.run(['node', '-e', LOAD], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
BY = {q['id']: q for q in Q}
norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()

def read():
    out, bad = {}, []
    for f in sorted(glob.glob(HERE + '/why/*.txt')):
        for n, line in enumerate(open(f, encoding='utf-8'), 1):
            line = line.strip()
            if not line or line[0] == '#': continue
            p = [x.strip() for x in line.split('|')]; at = f'{os.path.basename(f)}:{n} {p[0]}'
            if len(p) not in (2, 4) or not all(p): bad.append(at + ': 2 or 4 fields, none empty'); continue
            q = BY.get(p[0])
            if not q: bad.append(at + ': no such question'); continue
            if p[0] in out: bad.append(at + ': written twice')
            h = f' {norm(p[1])} '
            stem = f" {norm(q['q'] + ' ' + q.get('case', ''))} "
            for a in q['a']:
                o = norm(q['o'][a])
                if len(o) > 3 and f' {o} ' in h and f' {o} ' not in stem: bad.append(f'{at}: the hint gives the answer "{q["o"][a]}"')
            for x in p[1:]:
                if re.search(r'\b[Oo]ption [A-D]\b|\banswer [A-D]\b', x): bad.append(at + ': a letter (options are shuffled)')
                if '\u2014' in x: bad.append(at + ': no long dash')
            if len(p[1]) > 230: bad.append(at + f': hint too long ({len(p[1])})')
            if len(p) == 4 and len(p[3]) > 330: bad.append(at + f': why answer too long ({len(p[3])})')
            if len(p) == 4 and not p[2].endswith('?'): bad.append(at + ': the why is a question')
            out[p[0]] = p[1:]
    return out, bad

def main():
    out, bad = read()
    if '--list' in sys.argv:
        a = sys.argv[sys.argv.index('--list') + 1:]; mod, sub = a[0].split('-'); n = int(a[1]) if len(a) > 1 else 9999; case = None
        for q in [q for q in Q if q['mod'] == mod and q['sub'] == sub and q['id'] not in out][:n]:
            c = q.get('case') or ''
            if c and c != case: print('CASE', c)
            case = c
            w = q.get('w') or []
            print(f"{q['id']} [{q['ch']}] {q['q']}")
            print('  ' + ' / '.join(('+' if i in q['a'] else '-') + o for i, o in enumerate(q['o'])))
            e = re.sub(r'\{\{([A-H])\}\}', lambda m: q['o'][ord(m[1]) - 65] if ord(m[1]) - 65 < len(q['o']) else m[1], q.get('e') or '')
            print('  = ' + e[:190] + (' ~ ' + ' ~ '.join(re.sub(r'\s*In full:.*', '', x) for x in w if len(x) > 14)[:130] if w else ''))
        return
    if bad: print('\n'.join(bad)); sys.exit(1)
    mods = {}
    for k, v in out.items(): mods.setdefault(BY[k]['mod'], {})[k] = v
    for m, d in mods.items():
        with open(f'{ROOT}/data/why-{m}.js', 'w', encoding='utf-8') as f:
            f.write('/* hint and "Why?" of the questions (build/why_build.py, sources in build/why/) */\nEFM2WHY.add(' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');\n')
    t = {}
    for q in Q: x = t.setdefault(q['mod'] + '-' + q['sub'], [0, 0, 0]); x[0] += 1; x[1] += q['id'] in out; x[2] += len(out.get(q['id'], [])) == 3
    for k, (n, h, w) in t.items(): print(f'{k:12} {n:4} questions, {h:4} hints, {w:4} whys')
    if '--missing' in sys.argv and any(h < n for n, h, w in t.values()): sys.exit(1)
main()
