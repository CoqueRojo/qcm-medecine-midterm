"""listen2.py key... : reads the voice back; prints only the sentences that differ (numbers and letters spelled out are ignored)"""
import sherpa_onnx,soundfile as sf,json,glob,sys,re,difflib
d=glob.glob('asr/*')[0]; r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'/base.en-encoder.int8.onnx',decoder=d+'/base.en-decoder.int8.onnx',tokens=d+'/base.en-tokens.txt',num_threads=2)
NW=set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand percent and'.split())
def n(s):
    s=s.lower().replace('oe','e').replace('ae','e').replace('our','or').replace('litre','liter').replace('fibre','fiber').replace("'",''); return ' '.join(w for w in re.sub(r'[^a-z ]',' ',s).split() if w not in NW)
for k in sys.argv[1:]:
    x,sr=sf.read(f'out/{k}.wav',dtype='float32')
    for S in json.load(open(f'out/{k}.json'))['S']:
        for l in S['L']:
            s=r.create_stream(); s.accept_waveform(sr,x[int(l['t']*sr):int((l['e']+.1)*sr)]); r.decode_stream(s); h=s.result.text.strip(); a,b=n(l['x']).replace(' ',''),n(h).replace(' ','')
            if difflib.SequenceMatcher(None,a,b).ratio()<.93: print(k[-5:],l['t'],'|',l['x'],'|',h,flush=True)
