import sys
k=sys.argv[1];cues={}
for l in open(f'out/{k}.cues'):
    p=l.split()
    if len(p)>2 and ':' in p[2]: cues[p[0]]={x.split(':')[0] for x in p[2:]}
for l in open(f'vids/{k}.fx'):
    s,c=l.split()[0].split('.')
    if c not in cues.get(s,()): print('missing',l)
for l in open(f'vids/{k}.yt'):
    if '|' in l and not l.startswith('The ') and l.split('|')[0] not in cues and 'Neuroanatomy' not in l: print('chapter?',l)
