"""respeak.py <regex> <key>... : forget the voice of the sentences that match, so make.py says them again"""
import sys,re,hashlib,os
src=open('make.py').read(); ns={}; i=src.index('SP=['); j=src.index('shown=lambda'); exec('import re\n'+src[i:j],ns)
for k in sys.argv[2:]:
    for l in open(f'vids/{k}.txt'):
        if l[0] in '!@#' or not l.strip(): continue
        s=ns['spoken'](l.split(' >> ')[0].strip())
        if re.search(sys.argv[1],s):
            p='out/voice/'+hashlib.md5((s+'v1').encode()).hexdigest()[:14]+'.npy'; print(k,s[:60],os.path.exists(p)); os.path.exists(p) and os.remove(p)
