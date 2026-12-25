"""CHECK-02 CSV scenarios, synthetic reconstruction. Never distribute flash tests."""
from koma import *
import sys

def pattern(k,f):
    im=Image.new('RGB',(180,320),(166,)*3)
    d=ImageDraw.Draw(im)
    t=f/71
    def circle(x,y,r=22,col='#303030',outline=None):
        d.ellipse((x-r,y-r,x+r,y+r),fill=col,outline=outline)
    if k==1:circle(90+50*math.sin(t*6.28),160+65*math.sin(t*12.56))
    elif k==2:
        for r in (16,24,32):circle(90,160,r+24*t,None,'navy')
    elif k==3:d.line((f,90+f,f+50,105+f),'navy',3)
    elif k==4:circle(30+120*t*(2-t),170+40*math.sin(math.pi*t))
    elif k==5:
        for x in (90-f,91+f):d.rectangle((x-10,120,x+10,210),'navy')
    elif k==6:d.line((90,160,90+60*math.cos(6*t),160+60*math.sin(6*t)),'black',4)
    elif k==7:circle(90+18*math.sin(t*9),160-5*math.cos(t*18),4)
    elif k==8:d.rectangle((20+f,100,31+f,180),'gray')
    elif k==9:circle(40+f,160,25,None,'#b0b0b0')
    elif k in (10,11):
        a,b=[('#66becf','#8bba76'),('#eb8696','#76b0f1')][k-10]
        d.rectangle((0,0,180,320),a);circle(40+f,160,22,b)
    elif k==12:d.rectangle((0,0,180,320),(220-f,148,130+f))
    elif k==13:circle(90+max(0,f-35),160)
    elif k==14:circle(50+min(f,16)+max(0,f-50),160)
    elif k==15:circle(90,160,65-f//2 if f<35 else 40-(f-35)//2)
    elif k in (16,17):
        d.rectangle((0,0,180,320),((120+min(90,max(0,f-20)*3) if k==16 else 204-f),)*3)
    elif k==18:circle(90,160+3*math.sin(t*9))
    elif k==19:
        for y in (120,150):d.line([(x,y+10*math.sin((x+f)*.1)) for x in range(180)],'navy',2)
    elif k==20:circle(15+6*math.sin(t*3),90+f,5)
    elif k in (-9,-10):circle(*( (138,65) if f==38 else (30+f,220)),6 if k==-10 else 23)
    elif k==-11:
        y=49 if f in (24,25) else 193
        d.rectangle((45+f,y-29,62+f,y+29),'navy')
    elif k in (-13,-14):
        circle(90,160,35)
        x,y=(2,f%7) if k==-13 else (25+f,102)
        d.rectangle((x,y,x+4,y+4),'black')
    else:
        if -8<=k<=-1:
            length=[5,7,11,6,9,15,9,6][-k-1]
            if 25<=f<25+length:
                box={-3:(90,0,179,319),-4:(0,0,107,159),-8:(0,202,179,319)}.get(k,(0,0,179,319))
                col={-2:'#606060',-4:'#606060',-5:'#ff7777',-7:(166+24*min(3,f-24,34-f),)*3}.get(k,'#eeeeee')
                d.rectangle(box,col)
        if k==-12 and f>=35:d.rectangle((0,0,180,320),'#222222')
        x=min(f,15)+max(0,f-54) if k==-15 else min(f,34) if k==-16 else f
        circle(50+x,160)
    return im

def generate(path,k):
    cmd=FF+['-y','-f','rawvideo','-s','180x320','-pix_fmt','rgb24','-r','30','-i','-',
            '-f','lavfi','-t','2.26' if k==-19 else '2.4','-i','anullsrc=r=48000:cl=mono',
            '-ar','24000' if k==-18 else '48000','-ac','2' if k==-17 else '1','-c:a','aac',
            '-vf','scale=1080:1920:flags=neighbor','-c:v','libx264','-threads','2','-preset','ultrafast',
            '-pix_fmt','yuv420p','-crf','10',str(path)]
    with sp.Popen(cmd,stdin=sp.PIPE) as p:
        for f in range(74 if k==-20 else 72):p.stdin.write(pattern(k,f).tobytes())
        p.stdin.close()
        assert p.wait()==0

if __name__=='__main__':
    errors=0
    with tempfile.TemporaryDirectory() as folder:
        path=Path(folder)/'case.mp4'
        for k in ([-10,-11,-14]+list(range(1,21))+[-i for i in range(1,21) if i not in (10,11,14)]):
            key=f'{"G" if k>0 else "B"}{abs(k):02}'
            if sys.argv[1:] and key not in sys.argv[1:]:continue
            generate(path,k)
            for method in (['verify','clip'] if k in (-10,-11,-14,7,10,11) else ['verify']):
                try:
                    if method=='verify':verify(path,72)
                    else:build(prepare(dict(cuts=[dict(video=str(path),types=[30],frames=72)])),Path(folder)/'out.mp4')
                except ValueError as exc:ok=False;msg=str(exc)
                else:ok=True;msg='通過'
                errors+=ok!=(k>0)
                print(key,method,msg,flush=True)
    sys.exit(bool(errors))
