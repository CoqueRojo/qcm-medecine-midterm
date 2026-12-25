import re,sys
ic=set(re.findall(r'IC\.(\w+)=',open('src/icons.js').read()))|set(re.findall(r'^\s*(\w+)\(t,p\)|^(\w+):\(t',open('src/icons.js').read(),re.M) and [])
for k in sys.argv[1:]:
    t=open(f'vids/{k}.txt').read(); u=set()
    u|=set(re.findall(r'&& I \w+:(\w+)|>> I \w+:(\w+)',t) and [a or b for a,b in re.findall(r'&& I \w+:(\w+)|>> I \w+:(\w+)',t)])
    u|=set(re.findall(r'\+(?:@"[^"]*")? (\w+)(?:;[\w=#.;]*)?: ',t)); u|=set(re.findall(r'\| (\w+)(?:;[\w=#.;]*)?: \w',"\n".join(l for l in t.split('\n') if l.startswith(('@vs','@table')))))
    m=[x for x in u if x not in ic and x[0].islower()]
    if m: print(k,'NO ICON',m)
