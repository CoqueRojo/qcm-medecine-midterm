# full compact text of a summary for the long videos: figures, slides, every section, traps, what the prof said
import json,re,sys,html
import os;R=os.environ.get('REPO','../../..')+'/efm2/sum/'
def cl(s):
    s=re.sub(r'<svg.*?</svg>','',s or '',flags=re.S); s=re.sub(r'\s+',' ',s); s=re.sub(r'</(tr|p|li|div|h\d|ul|table)>|<br/?>','\n',s); s=re.sub(r'</t[dh]>','|',s); s=re.sub(r'<[^>]+>','',s); s=html.unescape(s); return re.sub(r'\s*\n\s*','\n',re.sub(r'[ \t]+',' ',s)).replace('|\n','\n').strip()
def one(k,o=1):
    t=open(R+k+'.js',encoding='utf8').read(); d=json.loads(t[t.index('(')+1:t.rindex(')')]); L=[f"##### {k} {d['title']}"]
    for i,f in enumerate(d['figs']): L.append(f' fig{i}: '+' · '.join(html.unescape(re.sub('<[^>]+>','',x)) for x in re.findall(r'<text.*?</text>',f,re.S)))
    for x in d.get('slides',[]): L.append(' slide: '+x['img']+' '+cl(x['cap']))
    if d.get('picture'): L.append('IMAGE: '+cl(d['picture']))
    for s in d['secs']: L.append('§ '+cl(s['title'])+(' — '+cl(s['key']) if s.get('key') else '')+'\n'+cl(s['body']))
    for x in d.get('prof_said',[]): L.append('PROF '+cl(x if isinstance(x,str) else x.get('t','')))
    if d.get('trap'): L.append(cl(d['trap']))
    if d.get('radar'): L.append('RADAR '+' / '.join(cl(r['t'])+f" ({r.get('tag')})" for r in d['radar']))
    return '\n'.join(L)
if __name__=='__main__':
    for k in sys.argv[1:]: print(one(k))
