"""Rebuild the published G/B conditions. Synthetic test media stay temporary."""
from pathlib import Path
import subprocess as sp
import tempfile, sys, csv
import numpy as np
from koma import verify

good='等速 逆向き 加速 減速 往復 先頭36 末尾36 先頭35 色切替 小物 中間調 無音 打音 先頭15 6f色移行 逆色移行 弱い明度 薄い主役 赤青等輝度 緑紫等輝度 縦移動 斜め移動 暖色 小さな色面 短い静止2回 連続フェード 横往復 小さな脈動 面積変化 低彩度'.split()
bad='幅 高さ 25fps 59f 61f 暗い先頭 静止37 静止60 音不足 音超過 音なし 44.1k ステレオ 反転1 反転2 反転3 急変95 隅ノイズ 位置飛び 音半分 反転4 反転8 反転14 局所反転 赤反転 3段反転 暗転2 32kHz 末尾37 縦飛び'.split()

def make(path,k):
    n={-4:59,-5:61}.get(k,60)
    rate={-12:44100,-28:32000}.get(k,48000)
    w,h=(720 if k==-1 else 1080),(1280 if k==-2 else 1920)
    duration={-9:1.7,-10:2.3,-20:1}.get(k,2)
    fps=25 if k==-3 else 30
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-s','216x384','-pix_fmt','rgb24','-r',str(fps),'-i','-']
    if k!=-11:
        audio='sine=frequency=400:duration=0.12,apad' if k==13 else 'anullsrc=r=48000:cl=mono'
        cmd+=['-f','lavfi','-t',str(duration),'-i',audio,'-ar',str(rate),'-ac','2' if k==-13 else '1','-c:a','aac']
    cmd+=['-vf',f'scale={w}:{h}:flags=neighbor','-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-preset','ultrafast','-crf','10',str(path)]
    with sp.Popen(cmd,stdin=sp.PIPE) as p:
        for f in range(n):
            bg=166
            if k in [6,8,14,-7]:t=max(0,f-{6:35,8:34,14:14,-7:36}[k])
            elif k in [7,-29]:t=min(f,24 if k==7 else 23)
            elif k in [5,27]:t=abs(30-f)
            elif k==25:t=f//4*4
            elif k==-8:t=0
            else:t=f
            x,y=23+t*2,160
            if k==2:x=166-t*2
            if k==3:x=23+t*t//30
            if k==4:x=166-(59-t)**2//30
            if k in [21,22]:y=50+t*3
            if k==21:x=90
            if k==9 and f>=30:bg=(205,155,143)
            if k==11:bg=110
            if k in (15,16,26):bg=int(130+80*np.clip((f-20)/(45 if k==26 else 6),0,1)*(1 if k!=16 else -1)+(80 if k==16 else 0))
            if k in [17,28]:bg=int(160+7*np.sin(f*.19))
            if k==-6:bg=38
            if k==-17:bg=125 if f<25 else 220
            if 25<=f<25+{-14:1,-15:2,-16:3,-21:4,-22:8,-23:14,-27:2}.get(k,0):bg=45 if k==-27 else 245
            if k==-26:bg=166+25*max(0,min(3,f-22,32-f))
            im=np.empty((384,216,3),np.uint8)
            im[:]=bg
            if k==-24 and 25<=f<28:im[:160]=250
            if k==-25 and 25<=f<28:im[:160]=(255,100,100)
            side={10:8,24:12,29:10+f//3,-18:6}.get(k,32)
            if k==-18:x,y=1+f%6,1
            if k==-19 and f==28:x=166
            if k==-30 and f==28:y=70
            if k==19:im[:]=(235,134,150)
            if k==20:im[:]=(99,211,106)
            im[y:y+side,x:x+side]={18:169,19:(118,176,241),20:(202,134,235),23:(210,96,40),30:(164,168,175)}.get(k,48)
            p.stdin.write(im.tobytes())
        p.stdin.close()
        assert not p.wait()

if __name__=='__main__':
    failures=0
    with tempfile.TemporaryDirectory() as d:
        for prefix,items,sign in [('G',good,1),('B',bad,-1)]:
            for i,name in enumerate(items,1):
                key=f'{prefix}{i:02}'
                if sys.argv[1:] and key not in sys.argv[1:]:continue
                path=Path(d)/'case.mp4'
                make(path,i*sign)
                try:verify(path,60)
                except ValueError as e:ok=False;reason=str(e)
                else:ok=True;reason='—'
                failures+=ok!=(sign==1)
                print(key,name,'通過' if ok else '停止',reason,flush=True)
    sys.exit(bool(failures))
