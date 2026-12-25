"""Offline composer. python koma.py story.json out.mp4"""
import sys, argparse, json, subprocess as sp, tempfile, wave
import numpy as np
from motion import *
import review

FPS=30
RATE=48000
STEP=RATE//FPS
FF=['ffmpeg','-nostdin','-loglevel','error','-threads','2']

def mix(cuts,path):
    track=np.zeros(sum(q['frames'] for q in cuts)*STEP)
    offset=0
    masks=[]
    sources=[]
    for i,q in enumerate(cuts,1):
        for sound in q.get('audio',[]):
            start=offset+sound.get('at',0)*STEP
            if start<0 or start>=len(track):raise ValueError('音の開始位置')
            n=min(len(track)-start,sound.get('length',q['frames'])*STEP)
            if 'file' in sound:
                if not Path(sound['file']).is_file():raise ValueError(f"C{i} 録音 {sound['file']} を配置してください")
                data=sp.check_output(FF+['-i',sound['file'],'-t',str(n/RATE),'-ar',str(RATE),'-ac','1','-f','f32le','-'])
                samples=np.frombuffer(data,dtype='<f4')
                hot=abs(samples)>=.999
                if (hot[2:]&hot[1:-1]&hot[:-2]).any():raise ValueError(f"C{i} 原音飽和 {sound['file']} を再録してください")
                if sound.get('required') and not (abs(samples)>.0001).any():raise ValueError(f"C{i} 必須音声が無音 {sound['file']}")
            else:
                # Short synthetic impacts, no recorded samples.
                t=np.arange(n)/RATE
                freq=sound.get('hz',400)
                samples=np.sin(math.tau*freq*(t+.013*(1-np.exp(-55*t))))*np.exp(-18*t)*np.minimum(1,t*650)
            sources.append((i,start,start+len(samples)))
            track[start:start+len(samples)]+=samples*sound.get('gain',.24)
        for a,b in q.get('mute',[]):
            if not 0<=a<b<=q['frames']:raise ValueError('無音区間')
            masks.append((i,offset+a*STEP,offset+b*STEP))
        offset+=q['frames']*STEP
    for i,a,b in masks:
        for j,x,y in sources:
            if max(x,a)<min(y,b):print(f'C{j}の音とC{i}の無音が重複 f{max(x,a)//STEP}〜{(min(y,b)-1)//STEP} 無音優先',file=sys.stderr)
        track[a:b]=0
    if not np.isfinite(track).all() or abs(track).max()>.94:raise ValueError('音割れの恐れ。gainを下げる')
    with wave.open(str(path),'wb') as out:
        out.setparams((1,2,RATE,0,'NONE',''))
        out.writeframes((track*32767).astype('<i2').tobytes())

    return [(a//STEP,b//STEP) for _,a,b in masks]

from checks import Check

def verify(path,count,mutes=(),cuts=(),subjects=None,shape=(1080,1920)):
    info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))
    def stream(kind,name):
        matches=[t for t in info['streams'] if t['codec_type']==kind]
        if len(matches)!=1:raise ValueError(name+'トラックは1本必要')
        return matches[0]
    v,a=stream('video','映像'),stream('audio','音声')
    if (v['width'],v['height'],v['r_frame_rate'],v['codec_name'],v['pix_fmt'])!=(*shape,'30/1','h264','yuv420p'):
        raise ValueError('映像形式')
    if (a['codec_name'],a['sample_rate'],a['channels'])!=('aac','48000',1):
        raise ValueError('音声はAAC 48kHz モノラル')
    if abs(float(v['duration'])-count/FPS)>.002:raise ValueError('映像尺')
    times=sp.check_output(['ffprobe','-v','error','-threads','2','-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time','-of','json',str(path)])
    pts=[float(r['best_effort_timestamp_time']) for r in json.loads(times)['frames']]
    if len(pts)!=count or max(abs(np.array(pts)-np.arange(count)/FPS))>.001:raise ValueError('映像時刻')
    if abs(float(a.get('start_time',0)))>.002:raise ValueError('音声開始位置')
    if abs(float(a['duration'])-count/FPS)>.04:raise ValueError('音の長さ')
    audio=np.frombuffer(sp.check_output(FF+['-i',str(path),'-vn','-f','f32le','-']),dtype='<f4')
    peak=float(np.max(abs(audio)))
    if not peak<1:raise ValueError('AAC音割れ')
    check=Check()
    for lo,hi in mutes:
        margin=min(STEP,(hi-lo)*STEP//4)
        if abs(audio[lo*STEP+margin:hi*STEP-margin]).max()>.01:raise ValueError(f'無音違反 f{lo}〜{hi}')
    height=shape[1]//5
    size=216*height*3
    with sp.Popen(FF+['-i',str(path),'-an','-vf',f'scale=216:{height}:flags=area,format=rgb24','-f','rawvideo','-'],stdout=sp.PIPE) as p:
        try:
            for i in range(count):
                buf=p.stdout.read(size)
                if len(buf)!=size:raise ValueError('映像不足')
                check.accept(np.frombuffer(buf,np.uint8).reshape(height,216,3),i in cuts,(subjects or {}).get(i))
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
                if len(data)!=W*H*4:raise ValueError(f"{q['video']} 動画の長さ不足 必要{n}f 実際{f}f")
                clip=ca.ImageSurface.create_for_data(data,ca.FORMAT_RGB24,W,H)
            draw(ca.Context(s),q,f,clip)
            yield s
        review.reading(q)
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
    proof=review.previews(doc,out)
    with tempfile.TemporaryDirectory(dir=out.parent) as d:
        wav=Path(d)/'track.wav'
        tmp=Path(d)/'tmp.mp4'
        masks=mix(cuts,wav)
        cmd=FF+['-f','rawvideo','-s','1080x1920','-pix_fmt','bgra','-r','30','-i','-','-i',str(wav),
                '-c:v','libx264','-threads','3','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',
                '-movflags','+faststart','-c:a','aac','-b:a','128k',str(tmp)]
        boundaries=set()
        subjects={}
        check=Check()
        with sp.Popen(cmd,stdin=sp.PIPE) as p:
            try:
                for i,q in enumerate(cuts,1):
                    f=-1
                    if renderer is scene:review.validate(q)
                    duration=q.get("transition",0)
                    if duration and (i==1 or not 2<=duration<q["frames"] or "person" in cuts[i-2] or "person" in q):
                        raise ValueError("transitionは人物のない隣接カットで2f以上、カット尺未満")
                    for f,s in enumerate(renderer(q)):
                        if f<duration:
                            c=ca.Context(s)
                            c.set_source_surface(previous)
                            c.paint_with_alpha(1-ease((f+1)/duration))
                        if f==q['frames']-1:previous=s
                        if 'person' in q:proof.add(q,i,f,s)
                        buf=s.get_data()
                        data=np.frombuffer(buf,np.uint8).reshape(H,W,4)[::5,::5,:3].astype('i2')
                        if not f or (6 in q.get("types",[]) and f in (10,20)):boundaries.add(check.index)
                        if q.get('subject'):subjects[check.index]=q['subject']
                        check.accept(data[:,:,::-1],check.index in boundaries,q.get('subject'))
                        p.stdin.write(buf)
            except Exception as e:
                p.kill()
                raise ValueError(f'C{i} / {f+1}f付近 {e}') from e
            finally:p.stdin.close()
            if p.wait():raise ValueError('ffmpeg')
        result=verify(tmp,count,masks,boundaries,subjects)
        result['sourceStill']=check.longest
        if proof:proof.save(out)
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
            q.setdefault('audio',[]).append(dict(v,required=True,file=str(voices/v['file']),gain=v.get('gain',.65)))

        doc['cuts'][idx]=q
    review.references(doc)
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
