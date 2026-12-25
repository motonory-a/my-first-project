"""Offline composer. python koma.py story.json out.mp4"""
import argparse, json, subprocess as sp, tempfile, wave
import numpy as np
from motion import *

FPS=30
RATE=48000
STEP=RATE//FPS
FF=['ffmpeg','-nostdin','-loglevel','error','-threads','2']

def mix(cuts,path):
    track=np.zeros(sum(q['frames'] for q in cuts)*STEP)
    offset=0
    for q in cuts:
        for sound in q.get('audio',[]):
            start=offset+sound.get('at',0)*STEP
            if start<0 or start>=len(track):raise ValueError('音の開始位置')
            n=min(len(track)-start,sound.get('length',q['frames'])*STEP)
            if 'file' in sound:
                data=sp.check_output(FF+['-i',sound['file'],'-t',str(n/RATE),'-ar',str(RATE),'-ac','1','-f','f32le','-'])
                samples=np.frombuffer(data,dtype='<f4')
            else:
                # Short synthetic impacts, no recorded samples.
                t=np.arange(n)/RATE
                freq=sound.get('hz',400)
                samples=np.sin(math.tau*freq*(t+.013*(1-np.exp(-55*t))))*np.exp(-18*t)*np.minimum(1,t*650)
            track[start:start+len(samples)]+=samples*sound.get('gain',.24)
        for a,b in q.get('mute',[]):
            if not 0<=a<b<=q['frames']:raise ValueError('無音区間')
            track[offset+a*STEP:offset+b*STEP]=0
        offset+=q['frames']*STEP
    if not np.isfinite(track).all() or abs(track).max()>.94:raise ValueError('音割れの恐れ。gainを下げる')
    with wave.open(str(path),'wb') as out:
        out.setparams((1,2,RATE,0,'NONE',''))
        out.writeframes((track*32767).astype('<i2').tobytes())

class Check:
    def __init__(self):
        self.ref=None
        self.still=self.longest=0
        self.first=None
        self.last=[]
    def accept(self,a):
        if self.first is None:
            self.first=round(float(a.mean()),1)
            if self.first<95:raise ValueError('先頭が暗い')
        self.last=(self.last+[float(a.mean())])[-3:]
        if len(self.last)==3:
            x,y,z=self.last
            if (y-x)*(y-z)>0 and min(abs(y-x),abs(y-z))>65:raise ValueError('明滅')
        if self.ref is None or np.count_nonzero(abs(a-self.ref)>4)>=8:
            self.ref=a.copy()
            self.still=1
        else:self.still+=1
        self.longest=max(self.longest,self.still)
        if self.still>36:raise ValueError('静止が36コマ超')

def verify(path,count):
    info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))
    v,a=info['streams']
    if (v['width'],v['height'],v['r_frame_rate'],v['codec_name'],v['pix_fmt'],a['codec_name'])!=(1080,1920,'30/1','h264','yuv420p','aac'):
        raise ValueError('形式')
    if abs(float(a['duration'])-count/FPS)>.04:raise ValueError('音の長さ')
    audio=np.frombuffer(sp.check_output(FF+['-i',str(path),'-vn','-f','f32le','-']),dtype='<f4')
    peak=float(np.max(abs(audio)))
    if not peak<1:raise ValueError('AAC音割れ')
    check=Check()
    size=216*384
    with sp.Popen(FF+['-i',str(path),'-an','-vf','scale=216:384:flags=area,format=gray','-f','rawvideo','-'],stdout=sp.PIPE) as p:
        try:
            for i in range(count):
                buf=p.stdout.read(size)
                if len(buf)!=size:raise ValueError('映像不足')
                check.accept(np.frombuffer(buf,np.uint8).astype('i2'))
            if p.stdout.read(1) or p.wait():raise ValueError('映像尺')
        finally:
            if p.poll() is None:p.kill()
    return dict(frames=count,first=check.first,still=check.longest,peak=round(peak,4))

def scene(q):
    n=q['frames']
    if not isinstance(n,int) or n<2 or not q['types'] or not set(q['types'])<=set(range(1,31)):
        raise ValueError('frames / types')
    if not q.get('demo') and 'bg' not in q and 30 not in q['types']:
        raise ValueError('背景画像が必要')
    if not q.get('demo'):
        required={11:['actor','front'],12:['floor','actor','front'],13:['front'],
                  14:['actor'],15:['caption'],16:['actor','second'],17:['second'],
                  18:['actor'],19:['actor','half'],20:['actor','mouth0','mouth1','mouth2'],
                  21:['actor','side','straight'],22:['actor','middle','second'],
                  23:['actor'],24:['actor','charm'],30:['video']}
        for k in q['types']:
            for field in required.get(k,[]):
                if not q.get(field):raise ValueError(f'型{k} の {field} が必要')
        if 19 in q['types'] and not q.get('halfOnly') and not q.get('closed'):
            raise ValueError('型19のclosedが必要')
    if q['types']==[8] and n>36:raise ValueError('止めは36コマ以内')
    p=None
    if 30 in q['types'] and not q.get('demo'):
        p=sp.Popen(FF+['-i',q['video'],'-an','-vf','fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920','-pix_fmt','bgra','-f','rawvideo','-'],stdout=sp.PIPE)
    try:
        for f in range(n):
            s=ca.ImageSurface(ca.FORMAT_RGB24,W,H)
            clip=None
            if p:
                data=bytearray(p.stdout.read(W*H*4))
                if len(data)!=W*H*4:raise ValueError('差し込み動画の長さ不足')
                clip=ca.ImageSurface.create_for_data(data,ca.FORMAT_RGB24,W,H)
            draw(ca.Context(s),q,f,clip)
            yield s
    finally:
        if p:
            p.kill()
            p.wait()
            p.stdout.close()

def build(doc,out,renderer=scene):
    cuts=doc['cuts']
    if not cuts:raise ValueError('カットなし')
    count=sum(q['frames'] for q in cuts)
    out=Path(out).resolve()
    if out.suffix.lower()!='.mp4':raise ValueError('出力は.mp4')
    out.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as d:
        wav=Path(d)/'track.wav'
        tmp=Path(d)/'tmp.mp4'
        mix(cuts,wav)
        cmd=FF+['-f','rawvideo','-s','1080x1920','-pix_fmt','bgra','-r','30','-i','-','-i',str(wav),
                '-c:v','libx264','-threads','3','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',
                '-movflags','+faststart','-c:a','aac','-b:a','128k',str(tmp)]
        check=Check()
        with sp.Popen(cmd,stdin=sp.PIPE) as p:
            try:
                for i,q in enumerate(cuts,1):
                    f=-1
                    for f,s in enumerate(renderer(q)):
                        buf=s.get_data()
                        data=np.frombuffer(buf,np.uint8).reshape(H,W,4)[::5,::5,:3].astype('i2')
                        check.accept((data[:,:,0]+6*data[:,:,1]+3*data[:,:,2])//10)
                        p.stdin.write(buf)
            except Exception as e:
                p.kill()
                raise ValueError(f'C{i} / {f+1}f付近 {e}') from e
            finally:p.stdin.close()
            if p.wait():raise ValueError('ffmpeg')
        result=verify(tmp,count)
        result['sourceStill']=check.longest
        tmp.replace(out)
        print(out.name,result,flush=True)

def prepare(doc,art=None,voices=None):
    for idx,cut in enumerate(doc['cuts']):
        q={**doc.get('sets',{}).get(cut.get('set'),{}),**cut}
        if 'title' in doc:q.setdefault('title',doc['title'])
        fake=doc.get('placeholder') and not art
        for k,v in list(q.items()):
            if isinstance(v,str) and v.lower().endswith(('.png','.jpg','.jpeg','.webp','.mp4')) and k not in ('caption','end','title'):
                if fake:del q[k]
                elif art:q[k]=str(art/v)
        if fake:q['demo']=True
        elif 'actor' not in q:q.setdefault('noActor',True)
        if q.get('voice') and not fake and not voices:q['talk']=[0,0]
        if voices and 'voice' in q:
            v=q['voice']
            q.setdefault('audio',[]).append(dict(v,file=str(voices/v['file']),gain=v.get('gain',.65)))

        doc['cuts'][idx]=q
    return doc

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('json',type=Path)
    ap.add_argument('mp4',type=Path)
    ap.add_argument('--art',type=lambda x:Path(x).resolve())
    ap.add_argument('--voices',type=lambda x:Path(x).resolve())
    args=ap.parse_args()
    doc=json.loads(args.json.read_text(encoding='utf-8'))
    out=args.mp4.resolve()
    os.chdir(args.json.resolve().parent)
    build(prepare(doc,args.art,args.voices),out)
