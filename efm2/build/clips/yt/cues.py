import json,sys
for k in sys.argv[1:]:
    print('##',k)
    for s in json.load(open(f'out/{k}.tl.json'))['S']: print(s['id'],round(s.get('d',s.get('dur',0)) or 0,1),' '.join(f"{q}:{v-s['t']:.1f}" for q,v in s['c'].items()))
