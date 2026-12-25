"""Compare panel drawing costs in two clean Python processes, without encoding."""
import argparse
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np

def run(source,folder):
    sys.path.insert(0,str(source.resolve()))
    from koma import scene
    dur=[]
    for i,n in enumerate([69,63,69,114]):
        it=scene(dict(bg=str(folder/'strip.png'),frames=n,types=[1],noActor=True,panel=[i+1,4]))
        for f in range(n):
            a=time.perf_counter()
            surface=next(it)
            dur.append((time.perf_counter()-a)*1000)
            if f==0:
                path=folder/f'{i}.raw'
                data=np.frombuffer(surface.get_data(),np.uint8).astype('i2')
                if path.exists():
                    diff=np.abs(data-np.fromfile(path,dtype='i2')).reshape(-1,4)
                    print('RGB MAE',i+1,diff[:,:3].mean())
                else:data.tofile(path)
    print(source,json.dumps(dict(frames=len(dur),max_ms=max(dur),frame=int(np.argmax(dur)),
        mean_ms=np.mean(dur),p95_ms=np.percentile(dur,95),samples=[dur[i] for i in [0,1,69,132,201]])))

def compare(before):
    with tempfile.TemporaryDirectory() as d:
        im=Image.new('RGB',(1296,9216),'ivory')
        draw=ImageDraw.Draw(im)
        for j,col in enumerate(['red','purple','navy','green']):
            y=j*2304
            draw.ellipse((120,y+420,1100,y+1610),fill=col)
            for x in range(64):
                draw.line((80+18*x,y+1730,100+18*x,y+1980),fill='black',width=5)
        im.save(Path(d)/'strip.png')
        for source in [before,Path(__file__).parent]:
            subprocess.run([sys.executable,__file__,str(source),'--worker',d],check=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('before',type=Path,help='修正前のkoma.pyがあるフォルダ')
    parser.add_argument('--worker',type=Path,help=argparse.SUPPRESS)
    args=parser.parse_args()
    if args.worker:run(args.before,args.worker)
    else:compare(args.before)
