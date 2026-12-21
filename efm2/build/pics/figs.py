"""Real photos and redrawn figures inside the Semiology summaries: writes build/summaries/rewrite/newfigs/sem1-*.json.
Usage: python3 build/pics/figs.py   (after build.py), then rwbuild.py for each chapter printed.
T(...) = photo tiles (credits from pics/pics.js); the others are drawings written here."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); NF = os.path.join(ROOT, 'build/summaries/rewrite/newfigs')
s = open(os.path.join(ROOT, 'pics/pics.js'), encoding='utf-8').read(); PIC = {p['id']: p for p in json.loads(s[s.index('['):s.rindex(']') + 1])}
c = json.load(open(os.path.join(HERE, 'credits.json'), encoding='utf-8'))['6250701']
PIC['jvp45'] = {'i': 'pics/jvp45.webp', 's': {'by': f"{c['by']}, {c['j']}, {c['y']}", 'lic': c['lic'], 'u': 'https://doi.org/' + c['doi']}}
B = lambda t: re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)

def T(*tiles, note='', wide=False):
    """tiles: (picture id or path, caption); wide = under the text, not beside it (next to a wide table, or an ECG to read)"""
    h, cr = '', []
    for pid, cap in tiles:
        p = PIC.get(pid); img = p['i'] if p else pid
        alt = re.sub(r'<[^>]+>', '', B(cap)).replace('"', '')
        h += f'<div class="dpf-i"><img src="{img}" alt="{alt}" loading="lazy"><p>{B(cap)}</p></div>'
        if p and 's' in p: cr.append(f'<a href="{p["s"]["u"]}" target="_blank" rel="noopener">{p["s"]["by"]}</a> ({p["s"]["lic"]}{", cropped" if p["s"].get("c") else ""})')
    if note: h += f'<p class="dpf-n">{B(note)}</p>'
    if cr: h += f'<p class="dpf-s">Photo{"s" if len(cr) > 1 else ""}: {"; ".join(dict.fromkeys(cr))}</p>'
    return f'<div class="fig"><div class="dpf{" wide" if wide else ""}">{h}</div></div>'

def parts(fig, cuts, cap=''):
    """One wide drawing shown as several windows (x, y, w, h) side by side, that go one under the other on a phone."""
    m = re.search(r'<svg viewBox="[^"]+" width="\d+"(.*)</svg>', fig, re.S).group(1); o = ''
    for n, (x, y, w, h) in enumerate(cuts):
        o += f'<svg viewBox="{x} {y} {w} {h}" width="{w}" style="flex:{w} 1 {round(w*.86)}px;max-width:{round(w*1.25)}px"' + (m if not n else re.sub(r'role="img" aria-label="[^"]*"', 'aria-hidden="true"', m)) + '</svg>'
    return f'<div class="fig"><div class="dps">{o}' + (f'<p class="dpf-n">{B(cap)}</p>' if cap else '') + '</div></div>'

INK, MUT, RED, BLU, SKIN, SKL, LUNG, AIR = '#1d2b38', '#5b6c7c', '#c0282d', '#1b63b5', '#f0cba8', '#a8785a', '#f3b9b4', '#eef6fc'
def svg(w, h, body, label): return f'<div class="fig"><svg viewBox="0 0 {w} {h}" width="{w}" role="img" aria-label="{label}" font-family="Figtree,Fira Sans,sans-serif" font-size="14" fill="{INK}"><defs><marker id="dfr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{RED}"/></marker><marker id="dfb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{BLU}"/></marker><marker id="dfk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{INK}"/></marker></defs>{body}</svg></div>'
def tx(x, y, t, c=INK, a='middle', b=600, s=14): return f'<text x="{x}" y="{y}" text-anchor="{a}" fill="{c}" font-weight="{b}" font-size="{s}">{t}</text>'
def ln(d, c, w=2, end='', dash='', fill='none'): return f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"{f""" marker-end="url(#{end})" """ if end else ""}{f""" stroke-dasharray="{dash}" """ if dash else ""}/>'
def cell(x, y, r=0): return f'<ellipse cx="{x}" cy="{y}" rx="8" ry="5" fill="#c73a3a" transform="rotate({r} {x} {y})"/>'

# ---- alveolus: normal, then flooded (left heart failure)
def alveolus(x, wet):
    o = f'<circle cx="{x}" cy="112" r="68" fill="{AIR}" stroke="#d99" stroke-width="5"/>'
    if wet:
        o += f'<path d="M{x-66.5} 124A67.5 67.5 0 0 0 {x+66.5} 124Q{x+32} 114 {x} 124T{x-66.5} 124Z" fill="#8fc1e6"/>'
        o += ''.join(f'<circle cx="{x+a}" cy="{b}" r="{r}" fill="#fff" stroke="#5b9ccc" stroke-width="1.5"/>' for a, b, r in ((-34, 121, 6), (-18, 117, 5), (4, 122, 7), (22, 117, 5), (40, 121, 5), (-6, 112, 4)))
    w = 34 if wet else 20; y = 206 + (4 if wet else 0)
    o += ln(f'M{x-96} {y}C{x-50} {y+2} {x+50} {y+2} {x+96} {y}', '#e58c8c', w + 6) + ln(f'M{x-96} {y}C{x-50} {y+2} {x+50} {y+2} {x+96} {y}', '#fbdcdc', w)
    o += ''.join(cell(x + a, y + 1 + b, r) for a, b, r in (((-78, -6, 8), (-55, 7, 0), (-30, -5, 0), (-4, 6, 0), (22, -6, 0), (48, 6, -5), (76, -4, -8)) if wet else ((-70, 0, 5), (-28, 1, 0), (14, 1, 0), (58, 0, -5))))
    if wet: o += ''.join(ln(f'M{x+a} {y-19}V{y-44}', BLU, 3, 'dfb') for a in (-30, 0, 30))
    else: o += ln(f'M{x} 130V{y-14}', RED, 3, 'dfr') + tx(x, 122, 'O₂', RED, s=16)
    return o
ALV = svg(620, 262, tx(120, 24, 'Normal', '#17805a', s=16) + alveolus(120, 0) + tx(120, 252, 'dry alveolus: O₂ goes into the blood', MUT, b=500)
  + ln('M246 112H352', RED, 3, 'dfr') + tx(298, 80, 'weak left', RED) + tx(298, 98, 'ventricle', RED) + tx(298, 134, 'blood backs up,', MUT, b=500) + tx(298, 152, 'pressure rises', MUT, b=500)
  + tx(480, 24, 'Pulmonary oedema', RED, s=16) + alveolus(480, 1) + tx(480, 252, 'water and bubbles: O₂ is blocked', MUT, b=500), 'A normal dry alveolus, and an alveolus flooded by fluid from a capillary under high pressure')

# ---- orthopnoea: lying and sitting. A person made of simple round limbs, lungs with their water level
def limb(d, w): return ln(d, SKL, w + 3) + ln(d, SKIN, w)
def lying():
    o = f'<rect x="16" y="118" width="268" height="12" rx="6" fill="#c9d6e0"/><path d="M30 130v16M270 130v16" stroke="#9fb1bf" stroke-width="6" stroke-linecap="round"/><rect x="22" y="103" width="44" height="15" rx="7" fill="#fff" stroke="#b9c7d2" stroke-width="1.5"/>'
    o += limb('M158 105H268', 17) + limb('M84 98H160', 32) + f'<circle cx="50" cy="86" r="18" fill="{SKIN}" stroke="{SKL}" stroke-width="1.5"/>'
    o += f'<rect x="84" y="85" width="50" height="26" rx="12" fill="{LUNG}" stroke="{RED}" stroke-width="1.5"/><path d="M85 97H133V99A12 12 0 0 1 122 111H96A12 12 0 0 1 85 99Z" fill="#6fb0df"/>'
    return o + ln('M250 78C222 58 176 56 146 74', BLU, 3, 'dfb')
def sitting():
    o = f'<rect x="60" y="306" width="150" height="12" rx="6" fill="#c9d6e0"/><path d="M72 318v24M198 318v24" stroke="#9fb1bf" stroke-width="6" stroke-linecap="round"/>'
    o += limb('M128 292H188', 21) + limb('M190 292V354H206', 16) + limb('M124 228V288', 34) + f'<circle cx="126" cy="188" r="18" fill="{SKIN}" stroke="{SKL}" stroke-width="1.5"/>' + limb('M126 226C146 246 156 262 174 278', 11)
    o += f'<rect x="110" y="214" width="26" height="52" rx="12" fill="{LUNG}" stroke="{RED}" stroke-width="1.5"/><path d="M111 252H135V254A12 12 0 0 1 124 266H122A12 12 0 0 1 111 254Z" fill="#6fb0df"/>'
    return o + ln('M226 262V338', BLU, 3, 'dfb')
ORT = svg(300, 412, tx(150, 22, 'Lying flat: drowning', RED, s=16) + lying() + tx(150, 42, 'blood from the legs returns to the chest', MUT, b=500, s=13.5) + sitting()
  + tx(48, 196, 'Sitting:', '#17805a', s=16) + tx(48, 215, 'better', '#17805a', s=16) + tx(262, 290, 'blood', MUT, b=500, s=13.5) + tx(262, 306, 'stays low', MUT, b=500, s=13.5)
  + tx(150, 384, 'orthopnoea = sleeps on 2 to 3 pillows', s=14) + tx(150, 403, 'PND = wakes 1 to 2 h after falling asleep', s=14), 'Lying flat, water spreads over the lung; sitting, it stays at the base')

# ---- local hypoxic vasoconstriction
def unit(x, bad):
    c = '#cfdbe6' if bad else AIR
    o = f'<circle cx="{x}" cy="86" r="46" fill="{c}" stroke="#d99" stroke-width="4"/>' + tx(x, 82, 'low O₂' if bad else 'O₂', BLU if bad else '#17805a', s=17) + tx(x, 101, 'little air' if bad else 'full of air', MUT, b=500, s=13)
    w = 7 if bad else 26
    o += ln(f'M{x} 202V180C{x} 156 {x-30} 152 {x-34} 142', '#d46a6a', w + 6) + ln(f'M{x} 202V180C{x} 156 {x-30} 152 {x-34} 142', '#fbdcdc', w)
    if bad: o += ln(f'M{x+34} 186H{x+12}', BLU, 3, 'dfb') + ln(f'M{x-34} 186H{x-12}', BLU, 3, 'dfb')
    else: o += cell(x, 203, 90) + cell(x + 5, 186, 80) + cell(x - 12, 163, 40)
    return o
HPV = svg(300, 300, tx(78, 24, 'Good alveolus', '#17805a', s=15.5) + tx(222, 24, 'Bad alveolus', BLU, s=15.5) + unit(78, 0) + unit(222, 1)
  + tx(78, 240, 'arteriole open:', s=13.5) + tx(78, 257, 'more blood', s=13.5) + tx(222, 240, 'arteriole narrow:', s=13.5) + tx(222, 257, 'less blood', s=13.5)
  + tx(150, 285, 'everywhere at once (COPD) = cor pulmonale', RED, s=13.5), 'The arteriole of a badly ventilated alveolus narrows, the one of a good alveolus stays open')

# ---- rib cage used by two figures
def cage(cx, y):
    o = ''
    for i in range(7):
        a = y + 22 + i * 15; w = 50 + i * 4.6 - (i > 5) * 3
        for k in (-1, 1):
            o += ln(f'M{cx+k*9} {a+(i>4)*(i-4)*5}C{cx+k*(w*.45)} {a-13} {cx+k*(w*.95)} {a-7} {cx+k*w} {a+24}', '#d7cdbd', 7)
    o += f'<path d="M{cx-14} {y}h28l-4 22h-20z" fill="#efe7d8" stroke="#b9ab93" stroke-width="1.5"/><path d="M{cx-10} {y+23}h20v66l-10 8l-10 -8z" fill="#efe7d8" stroke="#b9ab93" stroke-width="1.5"/><path d="M{cx-4} {y+97}h8l-4 17z" fill="#efe7d8" stroke="#b9ab93" stroke-width="1.5"/>'
    for k in (-1, 1): o += ln(f'M{cx+k*15} {y+5}C{cx+k*40} {y-4} {cx+k*52} {y+6} {cx+k*84} {y-10}', '#b9ab93', 10) + ln(f'M{cx+k*15} {y+5}C{cx+k*40} {y-4} {cx+k*52} {y+6} {cx+k*84} {y-10}', '#efe7d8', 7)
    return o
def torso(cx, y, h):   # neck, shoulders, flanks
    k = lambda s: f'{cx+s*26} {y-62}C{cx+s*26} {y-34} {cx+s*34} {y-30} {cx+s*66} {y-24}S{cx+s*108} {y-6} {cx+s*112} {y+28}'
    side = lambda s: ln(f'M{cx+s*112} {y+28}L{cx+s*115} {y+104}', SKL, 2) + ln(f'M{cx+s*96} {y+104}L{cx+s*93} {y+46}C{cx+s*88} {y+84} {cx+s*83} {y+110} {cx+s*88} {y+h}', SKL, 2)
    body = f'<path d="M{k(-1)}L{cx-115} {y+104}H{cx-96}L{cx-93} {y+46}C{cx-88} {y+84} {cx-83} {y+110} {cx-88} {y+h}H{cx+88}C{cx+83} {y+110} {cx+88} {y+84} {cx+93} {y+46}L{cx+96} {y+104}H{cx+115}L{cx+112} {y+28}C{cx+108} {y-6} {cx+98} {y-17} {cx+66} {y-24}S{cx+26} {y-34} {cx+26} {y-62}Z" fill="{SKIN}" fill-opacity=".55"/>'
    return body + ln('M' + k(-1), SKL, 2) + ln('M' + k(1), SKL, 2) + side(-1) + side(1)
def dent(x, y, w=12): return f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="6" fill="{BLU}" fill-opacity=".3" stroke="{BLU}" stroke-width="2"/>'
def num(x, y, n, c=BLU): return f'<circle cx="{x}" cy="{y}" r="10" fill="{c}"/>' + tx(x, y + 4.8, str(n), '#fff', s=13, b=800)
cx, y0 = 150, 78
scm = ''.join(ln(f'M{cx+k*23} {y0-60}C{cx+k*22} {y0-38} {cx+k*16} {y0-18} {cx+k*10} {y0-2}', '#c0503f', 9) + ln(f'M{cx+k*28} {y0-50}C{cx+k*34} {y0-36} {cx+k*38} {y0-20} {cx+k*42} {y0-8}', '#d98a78', 6) for k in (-1, 1))
RET = svg(300, 344, torso(cx, y0, 166) + cage(cx, y0) + scm + dent(cx, y0 - 7, 8) + num(cx, y0 - 26, 1) + dent(cx + 60, y0 - 14, 13) + num(cx + 84, y0 - 28, 2) + dent(cx - 60, y0 - 14, 13)
  + ''.join(dent(cx + k * 50, y0 + 33 + j * 15, 11) for k in (-1, 1) for j in (0, 1, 2)) + num(cx + 74, y0 + 48, 3) + dent(cx, y0 + 122, 13) + num(cx + 25, y0 + 124, 4)
  + tx(8, 268, 'The skin is sucked in at each breath in:', a='start', s=13.5)
  + num(18, 288, 1) + tx(34, 293, 'suprasternal', a='start', b=500, s=13.5) + num(158, 288, 2) + tx(174, 293, 'supraclavicular', a='start', b=500, s=13.5)
  + num(18, 314, 3) + tx(34, 319, 'intercostal', a='start', b=500, s=13.5) + num(158, 314, 4) + tx(174, 319, 'subxiphoid', a='start', b=500, s=13.5)
  + tx(8, 340, 'Red bands: sternocleidomastoid, scalene', '#a83a2c', 'start', s=13.5), 'Front of the chest: the four sites of retraction and the neck muscles')

# ---- clubbing: angle and Schamroth window
def finger(y, club):
    if club: body, nail, a, b = f'M12 {y}H112C126 {y-2} 134 {y-14} 156 {y-14}C184 {y-14} 198 {y+4} 198 {y+20}C198 {y+42} 178 {y+52} 152 {y+50}C134 {y+48} 124 {y+42} 108 {y+42}H12', f'M118 {y-3}C132 {y-15} 144 {y-18} 160 {y-17}C182 {y-15} 196 {y} 199 {y+16}', f'M50 {y}H116', f'M116 {y}L176 {y-22}'
    else: body, nail, a, b = f'M12 {y}H116C146 {y+4} 172 {y+6} 184 {y+14}C194 {y+22} 190 {y+42} 166 {y+42}H12', f'M118 {y+1}C146 {y+4} 172 {y+7} 187 {y+15}', f'M50 {y}H116', f'M116 {y}L184 {y+22}'
    c = RED if club else BLU
    return f'<path d="{body}" fill="{SKIN}" stroke="{SKL}" stroke-width="2"/>' + ln(nail, '#f7e6e0', 7) + ln(nail, '#b98a80', 1.5) + ln(a, c, 2.5, dash='6 5') + ln(b, c, 2.5, dash='6 5') + f'<circle cx="116" cy="{y}" r="4" fill="{c}"/>'
def pair(x, y, club):
    d = 7 if club else 0
    top = f'M{x} {y-24}H{x+58}Q{x+80} {y-24} {x+80} {y-8}Q{x+80} {y-3} {x+72} {y-3}' + (f'Q{x+58} {y-3} {x+44} {y-1}H{x}' if club else f'L{x+52} {y-3}L{x+38} {y-9}L{x+24} {y-2}H{x}')
    o = f'<path d="{top}Z" fill="{SKIN}" stroke="{SKL}" stroke-width="1.8"/>' + f'<g transform="translate(0 {2*y}) scale(1 -1)"><path d="{top}Z" fill="{SKIN}" stroke="{SKL}" stroke-width="1.8"/></g>'
    return o + ('' if club else f'<path d="M{x+25} {y}L{x+38} {y-7}L{x+51} {y}L{x+38} {y+7}Z" fill="#ffd43b" stroke="{INK}" stroke-width="1.3"/>')
CLB = svg(300, 322, tx(12, 20, 'Normal: angle about 160°', BLU, 'start', s=15) + finger(44, 0) + tx(12, 122, 'Clubbing: 180° or more', RED, 'start', s=15) + finger(154, 1)
  + tx(12, 232, 'Schamroth test: nail against nail', a='start', s=15) + pair(20, 268, 0) + tx(60, 312, 'window: normal', BLU, s=13.5) + pair(180, 268, 1) + tx(220, 312, 'no window: clubbing', RED, s=13.5), 'Side view of a normal finger and of a clubbed finger, with the angle at the root of the nail, and the Schamroth test')

# ---- where the chest hurts
y1 = 84
PAIN = svg(340, 330, f'<g transform="translate(20 0)">' + torso(cx, y1, 160) + cage(cx, y1)
  + f'<ellipse cx="{cx}" cy="{y1+52}" rx="21" ry="42" fill="{RED}" fill-opacity=".55"/>' + ln(f'M{cx} {y1+6}V{y1-52}', RED, 4, 'dfr') + ln(f'M{cx+20} {y1+26}C{cx+48} {y1+4} {cx+70} {y1-6} {cx+98} {y1-2}', RED, 4, 'dfr') + ln(f'M{cx-20} {y1+26}C{cx-40} {y1+8} {cx-56} {y1+2} {cx-72} {y1}', RED, 4, 'dfr')
  + f'<circle cx="{cx+56}" cy="{y1+72}" r="15" fill="#f0a020" fill-opacity=".75" stroke="#b86e00" stroke-width="2"/>' + f'<circle cx="{cx-88}" cy="{y1-8}" r="13" fill="#5fa343" fill-opacity=".75" stroke="#3c7a24" stroke-width="2"/>' + num(cx, y1 + 52, 1, RED) + num(cx + 56, y1 + 72, 2, '#b86e00') + num(cx - 88, y1 - 8, 3, '#3c7a24') + '</g>'
  + num(14, 262, 1, RED) + tx(30, 267, 'Coronary: behind the sternum, to jaw, arms', RED, 'start', s=14) + num(14, 288, 2, '#b86e00') + tx(30, 293, 'Pneumothorax: sudden stab on one side', '#8f5500', 'start', s=14) + num(14, 314, 3, '#3c7a24') + tx(30, 319, 'Gallstones: pain in the right shoulder', '#346b1e', 'start', s=14), 'Front of the chest: where each pain is felt')

# ---- angina: where it hurts (front view: the patient's left is on the right), the artery, the ECG
def art(x, y, kind):
    o = f'<circle cx="{x}" cy="{y}" r="30" fill="#c73a3a" stroke="#8e2024" stroke-width="2"/>'
    if kind == 'spasm': return o + f'<circle cx="{x}" cy="{y}" r="6" fill="#fff"/>' + ln(f'M{x-58} {y}H{x-36}', INK, 2.5, 'dfk') + ln(f'M{x+58} {y}H{x+36}', INK, 2.5, 'dfk')
    o += f'<circle cx="{x}" cy="{y}" r="21" fill="{"#fff" if kind == "normal" else "#f2cf63"}"/>'
    if kind != 'normal': o += f'<circle cx="{x+9}" cy="{y-8}" r="9" fill="#fff"/>'
    if kind == 'clot': o += f'<circle cx="{x+9}" cy="{y-8}" r="7.5" fill="#5a1015"/>'
    return o
def beat(x, y, st, c):   # one P-QRS-T; the ST segment is moved by st (+ = down)
    st_t = f'V{y+st}h20q9 -14 18 {-st}' if st > 0 else f'V{y+st}c10 -12 26 -10 36 {-st}' if st < 0 else f'h18q10 -16 20 0'
    return ln(f'M{x} {y}H{x+120}', '#d5dde4', 1.2, dash='4 4') + ln(f'M{x} {y}h14q7 -11 14 0h8l4 6l8 -46l8 {40-min(st, 0)*0}' + st_t + f'H{x+120}', c, 2.8)
ANG = svg(780, 272, '<g transform="translate(20 6)">' + torso(cx, 84, 150) + f'<ellipse cx="{cx}" cy="138" rx="22" ry="38" fill="{RED}" fill-opacity=".6"/>' + ln(f'M{cx} 94V30', RED, 4, 'dfr')
  + ln(f'M{cx+22} 118C{cx+50} 92 {cx+92} 92 {cx+104} 172', RED, 4, 'dfr') + ln(f'M{cx-22} 118C{cx-44} 98 {cx-66} 88 {cx-86} 88', RED, 2.5, 'dfr') + '</g>'
  + tx(204, 34, 'neck, jaw', RED, 'start') + tx(258, 66, 'left arm', RED, 'start') + tx(6, 34, 'right arm, shoulder,', RED, 'start') + tx(6, 52, 'back', RED, 'start') + tx(170, 264, 'Squeezing pain in mid-chest', s=15)
  + art(390, 66, 'normal') + tx(390, 116, 'normal', s=13.5) + art(514, 66, 'plaque') + tx(514, 116, 'stable: > 70 %', '#8a6400', s=13.5) + art(390, 172, 'clot') + tx(390, 222, 'unstable: + clot', RED, s=13.5) + art(514, 172, 'spasm') + tx(514, 222, 'Prinzmetal: spasm', RED, s=13.5) + tx(452, 264, 'Inside the coronary artery', s=15)
  + beat(630, 48, 0, MUT) + tx(690, 74, 'normal', MUT, s=13.5) + beat(630, 126, 11, BLU) + tx(690, 156, 'ST ↓ stable, unstable', BLU, s=13.5) + beat(630, 210, -20, RED) + tx(690, 234, 'ST ↑ Prinzmetal', RED, s=13.5) + tx(690, 264, 'ECG during the attack', s=15), 'Angina: pain in mid-chest going to the neck, jaw, left arm, right arm, shoulder and back; the coronary artery in each type; the ECG during the attack')

# ---- too much PTH
KID = '#c5665a'
def face(x, y, r, tear=False): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{SKIN}" stroke="{SKL}" stroke-width="2"/><circle cx="{x-r*.35}" cy="{y-r*.15}" r="{r*.09+1}" fill="{INK}"/><circle cx="{x+r*.35}" cy="{y-r*.15}" r="{r*.09+1}" fill="{INK}"/>' + ln(f'M{x-r*.38} {y+r*.5}Q{x} {y+r*.2} {x+r*.38} {y+r*.5}', INK, 2.5) + (f'<path d="M{x+r*.4} {y+r*.02}c-9 13 9 13 0 0z" fill="#6fb0df" stroke="#3f86bd" stroke-width="1"/>' if tear else '')
def kidney(x, y, k=1): return f'<path transform="translate({x} {y}) scale({k})" d="M4 -46C-34 -50 -44 -14 -38 14C-33 40 -8 54 10 42C24 32 20 18 10 8C4 2 6 -6 14 -12C28 -24 22 -44 4 -46Z" fill="{KID}" stroke="#7a3327" stroke-width="2"/>'
def card(x, t, a, b): return f'<rect x="{x}" y="4" width="164" height="196" rx="12" fill="#fff" stroke="#d9c4c4" stroke-width="1.5"/>' + tx(x + 82, 140, t, RED, s=18, b=800) + tx(x + 82, 163, a, b=500, s=13.5) + tx(x + 82, 182, b, b=500, s=13.5)
PTH = svg(720, 238, card(4, 'STONES', 'kidney stones, colic,', 'polyuria') + kidney(66, 64, .95) + ln('M82 62C100 62 108 70 108 84V116', '#c9a04a', 6) + f'<circle cx="108" cy="92" r="9" fill="#f6cf4c" stroke="#8a6400" stroke-width="2"/>' + ln('M150 92H123', RED, 3, 'dfr')
  + card(186, 'BONES', 'bone pain, fractures,', 'brown tumour') + '<g transform="rotate(-62 268 64)">' + '<path d="M254 14c-12 -10 -24 6 -12 14c4 4 14 6 15 14l2 56c0 8 -10 8 -14 14c-8 12 8 20 16 8c8 12 24 4 16 -8c-4 -6 -12 -6 -12 -14l-2 -56c0 -8 10 -10 12 -14c8 -12 -10 -22 -16 -10z" transform="translate(6 -4)" fill="#efe7d8" stroke="#a3936f" stroke-width="2"/>' + ln('M262 58l9 7l-6 6l12 8', RED, 3.5) + '</g>'
  + card(368, 'GROANS', 'abdominal pain,', 'constipation') + f'<path d="M438 20v18c0 14 -26 16 -28 42c-1 22 26 32 50 28c24 -4 34 -20 32 -38c-2 -18 -22 -22 -32 -12c-6 5 -8 0 -8 -8v-30z" fill="#f0b3a5" stroke="#a85a48" stroke-width="2.5"/>' + ln('M502 40l14 -8M506 62h16M502 84l14 8', RED, 3.5)
  + card(550, 'MOANS', 'depression,', 'confusion') + face(632, 66, 42, True) + tx(360, 226, 'Too much PTH, so too much calcium in the blood', s=15), 'Hyperparathyroidism: stones, bones, groans, moans')

# ---- thyroid in the neck
ring = ''.join(f'<rect x="136" y="{y}" width="28" height="9" rx="4.5" fill="#efe7d8" stroke="#b9ab93" stroke-width="1.5"/>' for y in range(118, 208, 13))
THY = svg(300, 300, f'<path d="M84 34C90 92 88 130 82 164C78 190 56 206 26 218V246H274V218C244 206 222 190 218 164C212 130 210 92 216 34Z" fill="{SKIN}" fill-opacity=".6" stroke="{SKL}" stroke-width="2"/>' + ring
  + '<path d="M124 62L150 70L176 62L172 100L150 112L128 100Z" fill="#efe7d8" stroke="#a3936f" stroke-width="2"/>'
  + '<path d="M142 142C132 118 118 118 110 140C102 164 108 192 122 192C134 192 138 176 142 162H158C162 176 166 192 178 192C192 192 198 164 190 140C182 118 168 118 158 142Z" fill="#c4596b" fill-opacity=".9" stroke="#83293b" stroke-width="2"/>'
  + ln('M176 74H224', MUT, 1.5) + tx(228, 72, 'thyroid', a='start', s=13.5) + tx(228, 88, 'cartilage', a='start', s=13.5) + ln('M112 160H72', MUT, 1.5) + tx(68, 164, 'lobe', '#83293b', 'end') + ln('M152 152H224', MUT, 1.5) + tx(228, 148, 'isthmus', '#83293b', 'start') + tx(228, 164, 'rings 2–4', MUT, 'start', b=500, s=13) + ln('M154 204L206 226', MUT, 1.5) + tx(210, 233, 'trachea', a='start', s=13.5)
  + tx(150, 24, 'It goes up when the patient swallows', '#17805a', s=14.5) + ln('M96 124V86', '#17805a', 3) + ln('M89 94L96 84L103 94', '#17805a', 3) + tx(150, 270, 'A normal thyroid cannot be seen', RED, s=14.5) + tx(150, 290, 'visible = goitre', MUT, b=500, s=13.5), 'The thyroid on the front of the trachea, under the thyroid cartilage')

# ---- phaeochromocytoma
PHE = svg(300, 300, kidney(66, 176, 1.15) + '<path d="M26 122C30 96 60 84 82 96C96 104 98 118 92 126C72 116 48 116 26 122Z" fill="#f0b94a" stroke="#a87414" stroke-width="2"/>' + f'<circle cx="66" cy="104" r="13" fill="#b46bc0" stroke="#5e2470" stroke-width="2"/>'
  + ln('M84 98L150 58', RED, 3, 'dfr') + ln('M86 106L150 128', RED, 3, 'dfr') + ln('M84 114L152 192', RED, 3, 'dfr')
  + face(180, 46, 22) + ln('M158 18l-7 -8M180 14V4M202 18l7 -8', RED, 3) + tx(212, 51, 'headache', RED, 'start', s=15) + '<path d="M180 102c-26 36 26 36 0 0z" fill="#7db8e6" stroke="#3f86bd" stroke-width="2"/>' + tx(212, 128, 'sweating', RED, 'start', s=15)
  + '<path d="M180 222C152 202 156 180 170 180C176 180 180 186 180 190C180 186 184 180 190 180C204 180 208 202 180 222Z" fill="#dd4a5c" stroke="#8e2236" stroke-width="2"/>' + tx(212, 206, 'palpitations', RED, 'start', s=14.5)
  + tx(150, 262, 'Tumour of the adrenal medulla (purple)', '#5e2470', s=14) + tx(150, 284, 'adrenaline in bursts: high BP, pale skin', MUT, b=500, s=13.5), 'A tumour of the adrenal medulla above the kidney gives headache, sweating and palpitations')

# ---- ascites: shifting dullness. Cut across the belly, seen from the feet
WAT = '#a9d0ec'
def gut(ps): return ''.join(f'<circle cx="{x}" cy="{y}" r="15" fill="#f6cfc6" stroke="#c07f6d" stroke-width="2"/>' for x, y in ps)
ASC = svg(660, 292, '<defs><clipPath id="as1"><ellipse cx="160" cy="142" rx="120" ry="78"/></clipPath><clipPath id="as2"><ellipse cx="480" cy="142" rx="78" ry="112"/></clipPath></defs>'
  + f'<ellipse cx="160" cy="142" rx="120" ry="78" fill="#fdf3ee"/><rect x="30" y="142" width="260" height="90" fill="{WAT}" clip-path="url(#as1)"/><ellipse cx="160" cy="142" rx="120" ry="78" fill="none" stroke="{SKL}" stroke-width="4"/><circle cx="160" cy="200" r="11" fill="#efe7d8" stroke="#a3936f" stroke-width="2"/>' + gut(((112, 118), (143, 98), (176, 98), (208, 118), (160, 126)))
  + tx(160, 22, 'Lying on the back', s=16) + tx(160, 48, 'tympany in the centre: gut floats', BLU, s=13.5) + tx(98, 176, 'dull', s=14) + tx(222, 176, 'dull', s=14) + tx(160, 256, 'dull in both flanks', MUT, b=500, s=14)
  + ln('M302 142H374', INK, 3, 'dfk') + tx(338, 128, 'turn', s=14)
  + f'<ellipse cx="480" cy="142" rx="78" ry="112" fill="#fdf3ee"/><rect x="396" y="160" width="170" height="100" fill="{WAT}" clip-path="url(#as2)"/><ellipse cx="480" cy="142" rx="78" ry="112" fill="none" stroke="{SKL}" stroke-width="4"/><circle cx="420" cy="142" r="11" fill="#efe7d8" stroke="#a3936f" stroke-width="2"/>' + gut(((468, 60), (500, 70), (478, 94), (512, 104), (492, 130)))
  + tx(480, 22, 'Lying on one side', s=16) + tx(572, 88, 'upper flank:', BLU, 'start', s=13.5) + tx(572, 106, 'tympanic', BLU, 'start', s=13.5) + tx(572, 194, 'lower flank:', a='start', s=13.5) + tx(572, 212, 'dull', a='start', s=13.5)
  + tx(330, 284, 'The dullness moves with the water: shifting dullness, from 500 mL', RED, s=15), 'Belly cut across: lying on the back, water in both flanks and gut floating in the centre; on one side, all the water falls to the lower flank')

HYP = '<div class="fig"><div class="dpv"><p class="hd"></p><p class="hd r">HYPER: all is fast</p><p class="hd b">HYPO: all is slow</p>' + ''.join(f'<p class="l">{a}</p><p>{B(b)}</p><p>{B(c)}</p>' for a, b, c in (
  ('Heart', '**fast**', '**slow**'), ('Weight', '**down**, thin', '**up**'), ('Heat', '**hot**, sweaty', '**cold**, wears a scarf'), ('Bowel', 'diarrhoea', 'constipation'), ('Nerves', 'nervous, tremor', 'sleepy, slow reflexes'),
  ('Face', 'staring eyes, lid retraction', 'puffy, outer eyebrow lost'), ('Neck, skin', 'goitre, with or without a bruit', 'dry skin'))) + '</div></div>'

# the abdomen of G11 (first version): only the ASIS label moves, it crossed the outline
ABD = json.load(open(os.path.join(HERE, '../summaries/rewrite/figs/sem1-dig-G11.json'), encoding='utf-8'))['F0'].replace('<text x="170" y="166" font-size="12" fill="#3b3532" text-anchor="start" font-weight="400"><tspan x="170"', '<text x="167" y="164" font-size="12" fill="#3b3532" text-anchor="end" font-weight="400"><tspan x="167"')

F = {
 'car-C1': {
  'F0': T(('jvp45', '**Neck veins**: head up at 15 to 45°, head turned left, press the liver. Positive above 4 cm over the sternal angle.'), ('osler', '**Osler**: raised, painful'), ('janeway', '**Janeway**: flat, painless'), ('splinter', '**Splinter**: dark line under the nail')),
  'S2.1': T(('sum/img/res/res-r3b-sl1.png', '**Barrel**: round, front-to-back diameter up'), ('pectus', '**Funnel**: the sternum is sunk in'), note='**Pigeon** is the opposite of funnel: the sternum sticks out.'),
  'S3.1': T(('xanthelasma', '**Xanthelasma**: yellow flat plaques'), ('roth', '**Roth spot**: red ring, white centre'), wide=True),
  'S4.1': T(('cyanosis', '**Central cyanosis** (worse): blue lips and tongue'), ('clubbing', '**Clubbing**: round nails, big fingertips'), note='**Peripheral** cyanosis: blue fingers, but the tongue stays pink.'),
  'P7': T(('oedema', 'The thumb leaves a dent: **pitting oedema**'))},
 'car-C2': {
  'F0': parts(ALV, [(0, 0, 240, 262), (240, 0, 116, 262), (358, 0, 248, 262)]),
  'S1.1': T(('cxr-oedema', '**Pulmonary oedema**: white haze around both hila, large heart')),
  'S7.1': ORT,
  'P6': T(('frothy', '**Pink froth**: water mixed with air and a little blood'))},
 'car-C3': {'S4.1': HPV, 'S6.1': T(('jvd', '**Distended jugular vein**'), ('ct-liver', '**Big liver and ascites**'), ('oedema', '**Pitting oedema** of the feet'), note='Also: big spleen, loss of appetite, digestive discomfort, **weight gain**.')},
 'car-C4': {'F0': parts(ANG, [(0, 0, 330, 272), (326, 0, 254, 272), (605, 0, 175, 272)]), 'P6': T(('ecg-st', '**ST depression** in V4 to V6 (B), compared with before (A)'), wide=True)},
 'car-C5': {'P5': T(('ecg-af', '**AF**: no P wave, gaps never equal'), wide=True), 'P8': T(('ecg-flutter', '**Flutter**: regular saw-teeth between the QRS'), wide=True)},
 'res-R1b': {'S3.1': PAIN, 'P2': T(('tb-lung', '**Old tuberculosis**, a classic cause: cavities, shrunken left lung'))},
 'res-R2a': {'S5.1': RET, 'S6.1': CLB, 'P6': T(('clubbing', 'Real case: rounded nails, big fingertips')), 'P2': T(('pectus', '**Funnel chest** (pectus excavatum)')), 'P7': T(('horner', '**Horner**, patient’s right eye: low lid, small pupil'))},
 'res-R3a': {'P2': T(('effusion', '**Right effusion**: even white, curved upper edge'), ('effusion-massive', '**Massive**: the heart is pushed away')), 'S6.1': T(('pneumothorax-line', '**Pneumothorax**: no vessels outside the blue line'), ('pneumothorax', '**Massive left**: the heart is pushed to the right')), 'S7.1': T(('hydropneumo', '**Air and fluid**: a straight horizontal line'))},
 'res-R3b': {'S2.1': T(('pneumonia', '**Consolidation** of the right lung'), ('ct-consolidation', '**Air bronchogram** on CT: black branches in the white lung')), 'P2': T(('collapse', '**Collapse** of the left lower lobe: white base, not pushed')), 'P3': T(('bullae', '**Giant bullae**: very black, thin walls, no pleural line')), 'S6.1': T(('cavity', '**Cavity**: a black hole in the white upper lobe'))},
 'res-R3c': {'S3.1': T(('svc-veins', '**Collateral veins** on the chest and arms'), ('svc-face', '**Swollen** face and eyelids')), 'S5.1': T(('horner', '**Horner**, patient’s right eye: ptosis, miosis'), note='On the same side: sunken eye and no sweat.'), 'P7': T(('mediastinum', '**Widened mediastinum**, high right diaphragm'))},
 'end-E1a': {'S5.1': T(('acro-face', '**Face**: prominent forehead, big nose, thick lips, strong jaw'), ('acro-hands', '**Hands**: broad, thick fingers'), note='Also: big tongue, thick oily skin, deep voice.')},
 'end-E1b': {'P1': T(('hemianopia', '**Bitemporal hemianopia**: both outer halves are lost'), ('adenoma', '**Macroadenoma** on MRI (arrow)'))},
 'end-E2': {'S1.1': THY, 'S4.1': HYP, 'S5.1': T(('exophthalmos', '**White above the iris** = lid retraction. **Bulging eye** = exophthalmos.'), note='Red, swollen conjunctiva = chemosis.'), 'P1': T(('goitre', '**Multinodular goitre**, front and side'))},
 'end-E3': {'F0': parts(PTH, [(0, 0, 354, 204), (364, 0, 354, 204)], '**Too much PTH**, so too much calcium in the blood'), 'S8.1': T(('carpopedal', '**Carpal spasm**: wrist bent, fingers straight, thumb pulled in'), note='**Trousseau**: a blood pressure cuff brings this spasm. **Chvostek**: tap the facial nerve, the lip twitches. Both = calcium too **low**.')},
 'end-E4a': {'P4': T(('striae', '**Purple striae**, wider than 1 cm'), ('cushing', '**A** round red face, **B, C** striae, **D, E** fat pads'))},
 'end-E4b': {'S8.1': PHE, 'P1': T(('addison-palm', '**Dark palm creases**'), ('addison-mouth', '**Dark patches** in the mouth')), 'P6': T(('phaeo', '**Right adrenal mass** above the kidney (arrow)'))},
 'end-E6b': {'P2': T(('fundus-dr', '**Retinopathy**: red dots and yellow exudates')), 'S7.1': T(('charcot', '**Charcot foot**: swollen, no wound, broken bones on X-ray'), note='**Warm** foot = neuropathy: dry skin, claw toes, painless ulcer, the 10 g monofilament is not felt. **Cold**, pale foot without pulse = arterial disease.')},
 'end-E7': {'S4.2': T(('arcus', '**Corneal arcus**: grey ring (double here)'), ('eruptive', '**Eruptive xanthomas**: very high triglycerides'), ('achilles', '**Achilles xanthoma**: familial hypercholesterolaemia'), ('xanthelasma', '**Xanthelasma**: yellow flat plaques'), wide=True), 'P8': T(('tophi', '**Tophus** on the big toe joint'))},
 'dig-G2': {'P2': T(('hernia', '**Hiatal hernia** on a barium swallow'))},
 'dig-G3': {'P6': T(('achalasia', '**Achalasia**: wide oesophagus, “bird’s beak” end'))},
 'dig-G5': {'P5': T(('ulcer', '**Gastric ulcer**, clean base'))},
 'dig-G11': {'F0': ABD, 'F1': parts(ASC, [(26, 0, 268, 266), (296, 0, 364, 266)], '**The dullness moves with the water**: shifting dullness, from 500 mL'), 'P2': T(('caput', '**Collateral veins** of portal hypertension')), 'P3': T(('ct-ascites', '**Ascites on CT**: dark grey fluid around the liver'))},
}
if __name__ == '__main__':
    for k, d in F.items():
        f = os.path.join(NF, f'sem1-{k}.json'); old = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
        old.update(d); json.dump(old, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(' '.join('sem1-' + k for k in F))
