import sherpa_onnx,soundfile as sf,json,glob,sys,re
d=glob.glob('asr/*')[0]; r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'/base.en-encoder.int8.onnx',decoder=d+'/base.en-decoder.int8.onnx',tokens=d+'/base.en-tokens.txt',num_threads=2)
N=dict(zip('zero one two three four five six seven eight nine ten eleven twelve'.split(),range(13)))
n=lambda s: ' '.join(str(N.get(w,w)) for w in re.sub(r'[^a-z0-9 ]',' ',s.lower().replace('oe','e').replace('aem','em').replace('our ','or ').replace('fibres','fibers')).split())
for k in sys.argv[1:]:
    x,sr=sf.read(f'out/{k}.wav',dtype='float32')
    for S in json.load(open(f'out/{k}.json'))['S']:
        for l in S['L']:
            s=r.create_stream(); s.accept_waveform(sr,x[int(l['t']*sr):int((l['e']+.1)*sr)]); r.decode_stream(s); h=s.result.text.strip()
            if n(h).replace(' ','')!=n(l['x']).replace(' ',''): print(k[-3:],l['t'],'|',l['x'],'|',h)
