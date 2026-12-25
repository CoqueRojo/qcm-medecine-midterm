/* EFM2 · the traces (SAM, 25 Dec 2026: a premium design, "very much in the detail"). The dark panel at the top of the home page, of each
   module and of each part carries the recording that belongs to it: an ECG, an action potential, heart sounds, a row of teeth...
   The trace is the progress bar: the bright part is what is done, the dot is where the person stands.
   html(id, share) gives the drawing; ids are those of the modules and of their parts. Decoration only: hidden from screen readers. */
window.EFM2TRACE = (() => {
  const { exp, sin, abs, PI, pow, floor, min, max } = Math, g = (x, c, w) => exp(-pow((x - c) / w, 2)), fr = x => x - floor(x), mixs = (x, a, b) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ecg = t => .3 + .09 * g(t, .2, .035) - .08 * g(t, .355, .012) + .66 * g(t, .4, .014) - .2 * g(t, .445, .014) + .17 * g(t, .68, .06);
  // resting potential, threshold, spike, after-hyperpolarisation
  const spike = t => t < .3 ? .24 + .1 * mixs(t, .12, .3) : t < .36 ? .34 + .62 * mixs(t, .3, .36) : t < .5 ? .96 - .82 * mixs(t, .36, .5) : .14 + .1 * mixs(t, .5, .95);
  // S1, a systolic murmur, S2
  const phono = (x, n) => { const t = fr(x * n); return .5 + (.46 * g(t, .16, .035) + .34 * g(t, .56, .026) + .1 * mixs(t, .2, .36) * (1 - mixs(t, .38, .53))) * sin(x * n * 150); };
  // the crowns of the upper arch from one third molar to the other: width, cusps
  const ARCH = [[10, 2], [10, 2], [10.5, 2], [7, 2], [7, 2], [7.5, 1], [6.5, 0], [8.5, 0]], TEETH = ARCH.concat(ARCH.slice().reverse()), WT = TEETH.reduce((s, t) => s + t[0], 0);
  const teeth = x => { let a = x * WT; for (const [w, c] of TEETH) { if (a <= w) { const u = a / w, b = 1 - pow(abs(2 * u - 1), 7); return .12 + b * (c === 2 ? .56 + .15 * abs(sin(2 * PI * u)) : c === 1 ? .6 + .26 * (1 - abs(2 * u - 1)) : .74); } a -= w; } return .12; };
  // an EEG: alpha waves that swell and fade, a little fast activity on top
  const eeg = x => .5 + (.13 + .3 * pow(abs(sin(PI * (2.6 * x + .15))), 1.5)) * sin(2 * PI * (23 * x + .5 * sin(11 * x))) + .06 * sin(2 * PI * 59 * x + 2 * sin(17 * x)) + .05 * sin(2 * PI * 4.3 * x);
  const pulses = x => [.03, .17, .29, .46, .58, .74, .88].reduce((s, c, i) => s + (x > c ? [.6, .42, .7, .5, .78, .45, .66][i] * (1 - exp(-(x - c) * 160)) * exp(-(x - c) * 17) : 0), .14);
  const F = {
    ecg: x => ecg(fr(x * 9)),
    ap: x => spike(fr(x * 6)),
    phono: x => phono(x, 7),
    eeg, teeth, pulses,
    // the travelling wave along the basilar membrane: it grows, peaks at its place, and dies at once
    cochlea: x => .5 + .47 * (x < .7 ? pow(x / .7, 1.7) : exp(-pow((x - .7) / .07, 2))) * sin(2 * PI * (13 * x + 13 * pow(x, 4))),
    // chest compressions, then the rhythm comes back
    cpr: x => x < .56 ? .3 + .5 * pow(abs(sin(PI * x / .56 * 17)), 1.4) : x < .64 ? .3 : ecg(fr((x - .64) * 11.1)),
    // osmolality along the nephron: proximal tubule, down and up the loop, collecting duct
    nephron: x => .3 + .6 * mixs(x, .24, .46) - .76 * mixs(x, .47, .68) + .74 * mixs(x, .76, .98),
    cristae: x => { const t = fr(x * 13), h = .72 + .16 * sin(x * 31); return .14 + h * mixs(t, .06, .2) * (1 - mixs(t, .62, .76)); },
    // single twitches, summation, tetanus
    tetanus: x => { let s = 0; for (const c of [.03, .14, .25, .36, .41, .46, .51, .55, .58, .605, .63, .65, .67, .69, .71, .73, .75, .77, .79, .81, .83, .85]) if (x > c) s += .36 * (x - c) * 58 * exp(1 - (x - c) * 58); return .12 + .8 * (1 - exp(-s * 1.15)); },
    // quiet breathing, a full breath in, a forced breath out, quiet breathing
    spiro: x => { const q = .46 + .09 * sin(2 * PI * x * 15); return q + (.92 - q) * mixs(x, .46, .54) * (1 - mixs(x, .56, .6)) - (q - .08) * mixs(x, .57, .66) * (1 - mixs(x, .69, .75)); },
    gut: x => { const t = fr(x * 7), b = .26 + .34 * mixs(t, .1, .22) * (1 - mixs(t, .5, .72)); return b + .24 * mixs(t, .2, .28) * (1 - mixs(t, .42, .5)) * abs(sin(x * 7 * 95)); },
    peaks: x => .1 + .82 * g(x, .14, .024) + .22 * g(x, .28, .02) + .4 * g(x, .39, .022) + .3 * g(x, .55, .028) + .62 * g(x, .7, .022) + .26 * g(x, .8, .02) + .44 * g(x, .91, .024),
    serpent: x => .5 + .44 * (1 - .72 * x) * sin(2 * PI * 5.5 * x)
  };
  const OF = { anat3: 'eeg', neuro: 'eeg', ent: 'cochlea', mx: 'teeth', vf: 'ecg', fa: 'cpr', phy2: 'ap', neu: 'ap', ren: 'nephron', bio: 'cristae', mus: 'tetanus', sem1: 'phono', car: 'phono', res: 'spiro', end: 'pulses', dig: 'gut', bioc: 'peaks', bc: 'peaks', hist: 'serpent', his: 'serpent', art: 'serpent' };
  const D = {}, N = 900, H = 100;
  const path = k => D[k] || (D[k] = Array.from({ length: N + 1 }, (_, i) => (i ? 'L' : 'M') + (i / N * 1000).toFixed(1) + ' ' + (H - H * F[k](i / N)).toFixed(1)).join(''));
  let last = '';   // the trace runs once when a page opens, not each time it is drawn again
  function html(id, p) {
    const k = OF[id] || 'ecg', w = min(100, max(0, 100 * p)), run = last !== id + location.hash; last = id + location.hash;
    const s = c => `<svg class="${c}" viewBox="0 0 1000 ${H}" preserveAspectRatio="none" focusable="false"><path d="${path(k)}"/></svg>`;
    return `<span class="trc${run ? ' run' : ''}" aria-hidden="true" style="--p:${w.toFixed(1)}%;--y:${(100 - 100 * F[k](w / 100)).toFixed(1)}%">${s('trc-a')}${s('trc-b')}<i></i></span>`;
  }
  return { html, ids: OF };
})();
