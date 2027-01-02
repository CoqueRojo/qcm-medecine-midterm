"""ytext.py <key> : vids/<key>.yt (first line = title, then the text, then "scene.cue|name" lines) -> out/<key>.md, title and description to paste, chapter times taken from the voice"""
import sys,json
key=sys.argv[1]; T=json.load(open(f'out/{key}.tl.json')); S={s['id']:s for s in T['S']}; L=open(f'vids/{key}.yt').read().strip().split('\n'); m=max(1,round(T['dur']/60)); out=[]
for l in L[2:]:
    if '|' not in l: out.append(l.replace('{min}',str(m))); continue
    a,n=l.split('|'); q=a.split('.'); t=0 if not any('0:00' in o for o in out) else (S[q[0]]['c'][q[1]] if len(q)>1 else S[q[0]]['t']); out.append(f'{int(t)//60}:{int(t)%60:02d} {n}')
open(f'out/{key}.md','w').write('**Title**\n\n'+L[0]+'\n\n**Description**\n\n'+'\n'.join(out)+'\n\nAll the drawings, the voice and the music were made for this video. For revision only: your course comes first.\n')
