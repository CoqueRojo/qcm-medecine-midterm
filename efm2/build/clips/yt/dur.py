# dur.py <key…> : the word times must come from the real voice (same length), not from fake.py
import json,sys,wave
bad=0
for k in sys.argv[1:]:
    T=json.load(open(f'out/{k}.tl.json'));w=wave.open(f'out/{k}.wav');d=w.getnframes()/w.getframerate()
    if abs(T['dur']-d)>.1: print(k,'WRONG TIMES',T['dur'],round(d,2)); bad=1
sys.exit(bad)
