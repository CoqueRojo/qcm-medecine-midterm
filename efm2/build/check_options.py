#!/usr/bin/env python3
"""The form of the options must not give the answer away (SAM, 23 Dec 2026).

    python3 build/check_options.py          check every AI, case and TD question of data/ and print the balance

- LENGTH: the longest right option may be only a little longer than the longest wrong one. A detail that
  explains the answer goes in its reason (after the "|"), not in the option.
- ONE RIGHT: Pr Covasa (Physiology 2, neurophysiology and muscle) always has exactly one right option.
ai_build.py and td_build.py call problem() on each question and stop when it finds something.
The balance printed at the end should stay near chance: with 1 right option out of 4, it is the longest about 1 time in 4.
"""
import json, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
ONE_RIGHT = {('phy2', 'neu'), ('phy2', 'mus')}   # Pr Covasa


def problem(mod, q):
    right = [len(o) for i, o in enumerate(q['o']) if i in q['a']]
    wrong = [len(o) for i, o in enumerate(q['o']) if i not in q['a']]
    if (mod, q['sub']) in ONE_RIGHT and len(right) != 1:
        return f'{len(right)} right options, Pr Covasa has only one'
    if not wrong:
        return None
    if all(' ' not in o for o in q['o']):
        return None   # names of one word (a face, a profile): their length cannot be chosen
    r, w = max(right), max(wrong)
    if (len(right) == 1 and r > 1.12 * w and r - w >= 4) or (r >= 1.25 * w and r - w >= 8):
        return f'the right option is too long ({r} characters, longest wrong one {w}): move the detail to its reason'
    return None


def main():
    bad, n = 0, {}
    files = [(f, 'EFM2.more(') for f in sorted((ROOT / 'data').glob('ai-*.js')) + sorted((ROOT / 'data').glob('td-*.js'))]
    for f, fn in files + [(ROOT / 'data' / 'phy2.js', 'EFM2.add(')]:
        s = f.read_text()
        d = json.loads('[' + s[s.index(fn) + len(fn):s.rindex(')')] + ']')
        prof = fn == 'EFM2.add('
        mod, qs = ('phy2', d[0]['q']) if prof else d
        for q in qs:
            if prof and (mod, q['sub']) not in ONE_RIGHT:
                continue
            p = problem(mod, q)
            if p and not (prof and 'too long' in p):   # the prof's own wording stays as it is
                bad += 1
                print(f.name, q['id'], p)
            if not prof and len(q['a']) < len(q['o']):
                right = max(len(q['o'][i]) for i in q['a'])
                wrong = max(len(o) for i, o in enumerate(q['o']) if i not in q['a'])
                c = n.setdefault(len(q['a']), [0, 0]); c[0] += 1; c[1] += right > wrong
    for k, (t, l) in sorted(n.items()):
        print(f'{k} right: {t} questions, a right option is the longest in {100 * l / t:.0f} % (chance {25 * k} %)')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
