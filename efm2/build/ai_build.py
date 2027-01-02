#!/usr/bin/env python3
"""AI questions and clinical cases -> ../data/ai-<module>.js

Source: build/ai/<module>-<sub>.txt, one file per sub-module, written by hand:

    # CH R1a                      chapter of the site (must exist in data/<module>.js)
    STYLE Pr N. Zaghba            whose exam style the questions copy (shown as a tag); "STYLE from the booklet" = no prof paper known
                                  (History and Art: S: then gives booklet pages)
    CASE: A 58-year-old man ...   starts a clinical case: the next questions belong to it
    ENDCASE                       back to plain AI questions (a new CH also ends a case)
    Q: The causes of ... are:     the stem
    + right option | why it is right
    - wrong option | why it is wrong
    E: key idea, with "slide N"   one line shown above the option reasons
    P: a key point                optional, repeatable: bullet points under the reasons
    S: 14, 17                     slides of the chapter's lecture shown as pictures
    F: img/faces/b1.webp          optional: picture shown with the question, before the answer
    D: <deck folder>              optional: take the S: slides from another deck
    C: mus M7                     optional: the question now belongs to this part and chapter (a lecture that came later); its id never moves

Questions inside a CASE get cat 'cas', the others cat 'gen'. Ids are <prefix><ch>-<n>,
numbered in file order within a chapter: only ever add new questions at the END of a chapter.

The right option must not be the longest by habit, and Pr Covasa has one right option: check_options.py stops the build.

build/ai/final/<module>-<sub>.txt (same format) = the questions written for the final exam trainer (#/final/<module>).
Their ids start with "fin" instead of "ai", so adding to one file never renumbers the other.
build/ai/pass/<module>-<sub>.txt (same format) = the questions written so that every pass of a chapter is different (#/pass, 26 Dec 2026).
Their ids start with "pas". There, each question also has its hint: "H: ..." (written to build/why/pass-<module>-<sub>.txt, then why_build.py).
build/ai/var/<module>-<sub>.txt (same format, H: too) = close variants of the real questions of the prof, for the final exams (28 Dec 2026).
Their ids start with "var". Each one names the real question it copies: "V: <id>" (same type, length and wording), kept in q.v:
the model and its variant never come in the same paper (finals.js).
"""
import json, re, sys, pathlib

from check_options import problem

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent


def load_js(path, fn):
    s = path.read_text()
    i = s.index(fn + '(') + len(fn) + 1
    return json.loads(s[i:s.rindex(')')])


def questions(path, mod):
    """The questions that a data file adds to a module (EFM2.add or EFM2.more)."""
    s, dec, out = path.read_text(), json.JSONDecoder(), []
    for m in re.finditer(r"""^EFM2\.(?:add\(|more\(["'](\w+)["'],)""", s, re.M):
        x = dec.raw_decode(s, m.end())[0]
        if m[1] == mod or (not m[1] and x['id'] == mod):
            out += x if m[1] else x['q']
    return out


HINTS = []


def decks():
    s = (ROOT / 'slides' / 'decks.js').read_text()
    return json.loads(s[s.index('= {') + 2:s.rindex('}') + 1])


def parse(path, mod, sub, chapters, dk, pre='ai'):
    qs, ch, style, case, cur, n = [], None, '', None, None, {}
    deck_of = {}
    for v in dk.values():
        for c in v['c']:
            deck_of.setdefault(c, v)

    def close():
        nonlocal cur
        if not cur:
            return
        q = cur
        assert len(q['o']) == 4, (path.name, q['q'], len(q['o']))
        assert q['a'], (path.name, q['q'], 'no right option')
        assert q.get('e'), (path.name, q['q'], 'no E: line')
        assert not problem(mod, q), (path.name, q['q'], problem(mod, q))
        n[q['ch']] = n.get(q['ch'], 0) + 1
        q['id'] = f"{pre}{mod}{q['ch']}-{n[q['ch']]:02d}"
        hint = q.pop('_h', '')
        if q.pop('_drop', False):   # a question taken off the site keeps its number, so the ids of the next ones do not move
            cur = None
            return
        if pre == 'var':
            assert q.get('v'), (path.name, q['q'], 'no V: line')
        if pre in ('pas', 'var'):
            assert hint, (path.name, q['q'], 'no H: line')
            HINTS.append((pre, path.stem, q['id'], hint))
        sl, deck = q.pop('_s', []), q.pop('_d', None)
        key = f'{mod}-{sub}-{q["ch"]}'
        if q.get('_to'):   # C: line = the question belongs to another chapter now; its id and its slides stay those of the place where it is written
            q['sub'], q['ch'] = q.pop('_to')
        d = deck or deck_of.get(key) or next((v for c, v in deck_of.items() if c.startswith(key) and c[len(key):].isdigit()), None)
        if sl and d:
            for x in sl:
                assert 1 <= x <= d['n'], (path.name, q['q'], 'slide', x)
            q['img'] = {'sls': [{'p': f"efm2/slides/{d['d']}/{x}.webp", 'cap': f"{d['f'].rsplit('.', 1)[0]}, {d.get('u', 'slide').lower()} {x}"} for x in sl]}
        qs.append(q)
        cur = None

    for raw in path.read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith('//'):
            continue
        if line.startswith('# CH '):
            close(); ch = line[5:].strip(); case = None
            assert ch in chapters, (path.name, ch)
        elif line.startswith('STYLE '):
            style = line[6:].strip()
        elif line.startswith('CASE:'):
            close(); case = line[5:].strip()
        elif line == 'ENDCASE':
            close(); case = None
        elif line.startswith('Q:'):
            close()
            cur = {'sub': sub, 'ch': ch, 'cat': 'cas' if case else 'gen', 'q': line[2:].strip(), 'o': [], 'a': [], 'w': [], 'ks': 'gen',
                   'src': ['Clinical case' if case else 'AI · ' + (style if style.startswith('from ') else style + "'s style" if style else 'from the slides')]}
            if case:
                cur['case'] = case
        elif line[0] in '+-' and cur is not None:
            txt, _, why = line[1:].partition('|')
            if line[0] == '+':
                cur['a'].append(len(cur['o']))
            cur['o'].append(txt.strip()); cur['w'].append(why.strip())
        elif line == 'DROP':
            cur['_drop'] = True
        elif line.startswith('E:'):
            cur['e'] = line[2:].strip()
        elif line.startswith('H:'):
            cur['_h'] = line[2:].strip()
        elif line.startswith('V:'):
            cur['v'] = line[2:].strip()
        elif line.startswith('P:'):
            cur.setdefault('pts', []).append(line[2:].strip())
        elif line.startswith('C:'):
            cur['_to'] = line[2:].split(); assert cur['_to'][1] in chapters, (path.name, line)
        elif line.startswith('F:'):
            cur['fig'] = line[2:].strip(); assert (ROOT / cur['fig']).exists(), (path.name, line)
        elif line.startswith('S:'):
            cur['_s'] = [int(x) for x in re.findall(r'\d+', line[2:])]
        elif line.startswith('D:'):
            fold = line[2:].strip(); cur['_d'] = next(v for v in dk.values() if v['d'] == fold)
        else:
            raise SystemExit(f'{path.name}: cannot read line: {raw}')
    close()
    for q in qs:
        if not any(q['w']):
            del q['w']
    return qs


def main(mod):
    data = load_js(ROOT / 'data' / f'{mod}.js', 'EFM2.add')
    chapters = {c['id'] for c in data['chapters']}
    subs = {s['id'] for s in data['subs']}
    dk = decks()
    out = []
    for f in sorted((HERE / 'ai').glob(f'{mod}-*.txt')):
        sub = f.stem.split('-', 1)[1]
        if sub == 'td':
            continue  # TD cases are built by td_build.py
        assert sub in subs, f
        out += parse(f, mod, sub, chapters, dk)
    for f in sorted((HERE / 'ai' / 'final').glob(f'{mod}-*.txt')):
        sub = f.stem.split('-', 1)[1]
        assert sub in subs, f
        out += parse(f, mod, sub, chapters, dk, 'fin')
    for fold, pre in (('pass', 'pas'), ('var', 'var')):
        for f in sorted((HERE / 'ai' / fold).glob(f'{mod}-*.txt')):
            sub = f.stem.split('-', 1)[1]
            assert sub in subs, f
            out += parse(f, mod, sub, chapters, dk, pre)
            (HERE / 'why' / f'{fold}-{f.stem}.txt').write_text(f'# written by ai_build.py from build/ai/{fold}/{f.name} (H: lines): change them there\n' + ''.join(f'{i} | {h}\n' for p, st, i, h in HINTS if (p, st) == (pre, f.stem)))
    ids = [q['id'] for q in out]
    assert len(ids) == len(set(ids))
    real = {q['id']: q for f in (ROOT / 'data').glob('*.js') if not re.match(r'ai-|why-', f.name) for q in questions(f, mod)}
    for q in out:
        assert 'v' not in q or q['v'] in real, (q['id'], 'V: is not a real question of the module', q['v'])
    js = '/* AI questions in the prof\'s style and clinical cases, written from the slides (build/ai_build.py, sources in build/ai/) */\n'
    js += f'EFM2.more({json.dumps(mod)},{json.dumps(out, ensure_ascii=False, separators=(",", ":"))});\n'
    (ROOT / 'data' / f'ai-{mod}.js').write_text(js)
    g = sum(q['cat'] == 'gen' for q in out); c = len(out) - g
    print(f'{mod}: {g} AI questions, {c} clinical-case questions ({len({q.get("case") for q in out if q.get("case")})} cases)')


if __name__ == '__main__':
    for m in sys.argv[1:]:
        main(m)
