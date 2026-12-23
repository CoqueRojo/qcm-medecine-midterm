#!/usr/bin/env python3
"""TD (tutorials) clinical cases -> ../data/td-<module>.js

Source: build/ai/<module>-td.txt, written by hand from the TD slides (and their correction):

    # TD 3 | Steroid hormones | C5a | 1G7y2TsKLLfj     TD number | title | site chapter | lecture deck folder
    PROF Pr F.Z. Lahlou                               who gave the TD (shown on the tag)
    CASE 2 | A young man consults for ...             a clinical case of the TD: the next questions belong to it
    APP                                               the "Application" QCMs of the TD (no case)
    CH C5b                                            chapter for the next questions (until the next CASE/APP/# TD)
    MORE: Free bilirubin = 8 mg/L                     new data given by the TD at this step: shown from the next question on
    Q: The stem                                       a question (exactly 4 options, 1 to 3 right)
    FIG: slides/td/3-4.webp                           picture shown with the question (before answering)
    + right option | why
    - wrong option | why
    E: key idea                                       one line above the option reasons
    P: a key point                                    optional, repeatable
    PC: the TD correction                             optional, repeatable: what the TD correction slide says
    KEY td | sl | warn                                td = from the TD correction, sl = no correction, checked on the
                                                      lecture slides, warn = no or disputed correction (read the note)
    TS: 3, 4                                          TD slides shown after answering (slides/td/<td>-<n>.webp)
    LS: 27, 28                                        slides of the chapter lecture shown after answering
    LD: 1jWFL7o0CU-p                                  optional: take the LS: slides from another lecture deck

Questions get cat 'td'. Ids are td<td>-<case>-<n> (case 'q' for the Application QCMs), numbered in
file order inside a case: only ever add new questions at the END of a case.
"""
import json, sys, pathlib

from check_options import problem

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent


def decks():
    s = (ROOT / 'slides' / 'decks.js').read_text()
    i = s.index('= {') + 2
    return {v['d']: v for v in json.loads(s[i:s.index('};', i) + 1]).values()}


def load_chapters(mod):
    s = (ROOT / 'data' / f'{mod}.js').read_text()
    i = s.index('"chapters":') + len('"chapters":')
    j = s.index(']', i) + 1
    return {c['id'] for c in json.loads(s[i:j])}


def parse(path, mod, sub):
    chapters, dk = load_chapters(mod), decks()
    qs, cur = [], None
    td = case = None
    st = {}

    def close():
        nonlocal cur
        if not cur:
            return
        q = cur
        assert len(q['o']) == 4, (q['_tag'], q['q'], len(q['o']))
        assert 1 <= len(q['a']) <= 3, (q['_tag'], q['q'], 'right options', len(q['a']))
        assert q.get('e'), (q['_tag'], q['q'], 'no E: line')
        assert not problem(mod, q), (q['_tag'], q['q'], problem(mod, q))
        assert q['ks'] in ('td', 'sl', 'warn'), (q['_tag'], q['ks'])
        k = (td['n'], case['n'] if case else 'q')
        st[k] = st.get(k, 0) + 1
        q['id'] = f"td{k[0]}-{k[1]}-{st[k]:02d}"
        sls = []
        for x in q.pop('_ts', []):
            p = ROOT / 'slides' / 'td' / f"{td['n']}-{x}.webp"
            assert p.exists(), (q['id'], p)
            sls.append({'p': f"efm2/slides/td/{td['n']}-{x}.webp", 'cap': f"TD {td['n']} {td['t']}, slide {x}"})
        d = dk[q.pop('_ld', None) or td['deck']]
        for x in q.pop('_ls', []):
            assert 1 <= x <= d['n'], (q['id'], 'lecture slide', x)
            sls.append({'p': f"efm2/slides/{d['d']}/{x}.webp", 'cap': f"{d['f'].rsplit('.', 1)[0]}, slide {x}"})
        if sls:
            q['img'] = {'sls': sls}
        if q.get('fig'):
            assert (ROOT / q['fig']).exists(), (q['id'], q['fig'])
        q.pop('_tag')
        qs.append(q)
        cur = None

    for raw in path.read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith('//'):
            continue
        if line.startswith('# TD '):
            close()
            n, t, ch, deck = [x.strip() for x in line[5:].split('|')]
            assert ch in chapters, (line, ch)
            assert deck in dk, (line, deck)
            td = {'n': n, 't': t, 'ch': ch, 'deck': deck, 'prof': ''}
            case = None
            td['cur'] = ch
        elif line.startswith('PROF '):
            td['prof'] = line[5:].strip()
        elif line.startswith('CASE '):
            close()
            n, rest = line[5:].split('|', 1)
            case = {'n': n.strip(), 'text': rest.strip(), 'more': []}
            td['cur'] = td['ch']
        elif line == 'APP':
            close(); case = None; td['cur'] = td['ch']
        elif line.startswith('CH '):
            close(); td['cur'] = line[3:].strip()
            assert td['cur'] in chapters, (line,)
        elif line.startswith('MORE:'):
            close()
            assert case, ('MORE outside a case', line)
            case['more'].append({'t': line[5:].strip(), 'new': True})
        elif line.startswith('Q:'):
            close()
            tag = f"TD {td['n']} · " + (f"Case {case['n']}" if case else 'Application QCM')
            cur = {'sub': sub, 'ch': td['cur'], 'cat': 'td', 'q': line[2:].strip(), 'o': [], 'a': [], 'w': [], 'ks': 'td',
                   'src': [f"TD {td['n']} · {td['t']}" + (f" · {td['prof']}" if td['prof'] else '')], 'td': tag, '_tag': tag}
            if case:
                cur['case'] = case['text']
                cur['tdc'] = f"TD{td['n']}-{case['n']}"
                if case['more']:
                    cur['more'] = [dict(x) for x in case['more']]
                    for x in case['more']:
                        x['new'] = False
        elif line[:2] in ('+ ', '- ') and cur is not None:
            txt, _, why = line[2:].partition('|')
            if line[0] == '+':
                cur['a'].append(len(cur['o']))
            cur['o'].append(txt.strip()); cur['w'].append(why.strip())
        elif line.startswith('FIG:'):
            cur['fig'] = line[4:].strip()
        elif line.startswith('E:'):
            cur['e'] = line[2:].strip()
        elif line.startswith('P:'):
            cur.setdefault('pts', []).append(line[2:].strip())
        elif line.startswith('PC:'):
            cur.setdefault('pc', []).append(line[3:].strip())
        elif line.startswith('KEY '):
            cur['ks'] = line[4:].strip()
        elif line.startswith('TS:'):
            cur['_ts'] = [int(x) for x in line[3:].replace(' ', '').split(',') if x]
        elif line.startswith('LD:'):
            cur['_ld'] = line[3:].strip(); assert cur['_ld'] in dk, line
        elif line.startswith('LS:'):
            cur['_ls'] = [int(x) for x in line[3:].replace(' ', '').split(',') if x]
        else:
            raise SystemExit(f'cannot read: {raw!r}')
    close()
    for q in qs:
        for x in q.get('more', []):
            if not x['new']:
                del x['new']
            else:
                x['new'] = 1
    return qs


def main(mod='bioc', sub='bc'):
    src = HERE / 'ai' / f'{mod}-td.txt'
    qs = parse(src, mod, sub)
    out = ROOT / 'data' / f'td-{mod}.js'
    out.write_text('/* TD clinical cases (tutorials), written from the TD slides and their correction (build/td_build.py, source build/ai/'
                   + src.name + ') */\nEFM2.more(' + json.dumps(mod) + ',' + json.dumps(qs, ensure_ascii=False, separators=(',', ':')) + ')\n')
    cases = {q.get('tdc') for q in qs if q.get('tdc')}
    by = {}
    for q in qs:
        by[q['ks']] = by.get(q['ks'], 0) + 1
    print(f'{out.name}: {len(qs)} questions, {len(cases)} cases, keys {by}')


if __name__ == '__main__':
    main(*sys.argv[1:])
