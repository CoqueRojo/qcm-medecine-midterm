import re, warnings; warnings.filterwarnings('ignore')
from misaki import en, espeak
from pron import P
def make(log=None):
    fb = espeak.EspeakFallback(british=False)
    def F(tok):
        w = tok.text.lower(); ph, r = fb(tok)
        if w in P: return P[w], 4
        if w.endswith("'s") and w[:-2] in P: return P[w[:-2]] + 'z', 4
        if w.endswith('ase') and ph and ph.endswith('Az'): ph = ph[:-1] + 's'
        if w.endswith('ases') and ph and ph.endswith('Azᵻz'): ph = ph[:-3] + 'sᵻz'
        if log is not None: log.setdefault(tok.text, [ph, 0])[1] += 1
        return ph, r
    g = en.G2P(trf=False, british=False, fallback=F)
    for k, v in P.items():   # the voice's own dictionary must not win over ours
        for form in (k, k.capitalize()):
            for lex in (g.lexicon.golds, g.lexicon.silvers): lex.pop(form, None)
    return lambda t: g(re.sub(r'(?<=[a-z] )A\b(?!\.)|\bA(?= (?:band|fibres?|fibers?|wave|chain|delta)\b)', '[A](/ˈA/)', t))   # the letter, not the article
