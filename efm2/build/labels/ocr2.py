import sys,json,os
from concurrent.futures import ProcessPoolExecutor
import cv2,pytesseract
os.environ['OMP_THREAD_LIMIT']='1'
def run(k):
    o=f'/tmp/lab/ocr/{k}.json'
    p=f'/tmp/lab/crop/{k}.png'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(p): return
    im=cv2.imread(p);H,W=im.shape[:2];W0=[]
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);mn=im.min(2)
    clahe=cv2.createCLAHE(2,(8,8)).apply(g)
    jobs=[(g,1,11),(mn,.6,11),(clahe,.8,12),(255-g,.8,11)]
    for a,s,psm in jobs:
        b=cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA) if s!=1 else a
        d=pytesseract.image_to_data(b,config=f'--psm {psm} --oem 1',output_type=pytesseract.Output.DICT)
        for i,t in enumerate(d['text']):
            t=t.strip()
            if t and float(d['conf'][i])>5:
                x,y,w,h=[d[q][i]/s for q in('left','top','width','height')]
                W0.append([t,x/W,y/H,(x+w)/W,(y+h)/H,float(d['conf'][i])])
    json.dump({'w':W,'h':H,'t':W0},open(o,'w'))
if __name__=='__main__':
    os.makedirs('/tmp/lab/ocr',exist_ok=True)
    ks=[l.split(' |')[0][3:] for f in 'abcdefg' for l in open(f'/tmp/lab/L/{f}.txt') if l.startswith('## ')]
    with ProcessPoolExecutor(os.cpu_count()) as e: list(e.map(run,ks))
    print('done',len(ks))
