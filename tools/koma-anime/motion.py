"""30 fps. Camera and transparent artwork share one coordinate system."""
from art import *

names='ゆっくり寄り ゆっくり引き 横すべり 縦すべり 急な寄り ３段寄り 衝撃の揺れ 止めの間 小さな揺れ コマ出し 層の寄り 層の移動 手前なめ 飛び出し 吹き出し 切り返し 画面分割 色替え まばたき 口の動き 目線から顔 表情替え うなずき 遅れ揺れ 光の粒 差す光 衝撃・代替 速さの線 音の先出し 動画挿入'.split()

def unit(x):
    return min(1,max(0,x))

def ease(t):
    t=unit(t)
    return t*t*(3-2*t)

def keys(t,*pairs):
    for (u,x),(v,y) in zip(pairs,pairs[1:]):
        if t<=v:return x+(y-x)*ease((t-u)/(v-u))
    return pairs[-1][1]

def glide(t,n,start,end):
    t=min(n,max(t,0))
    start,end=min(start,n/2),min(end,n/2)
    length=n-(start+end)/2
    if t<start:return t*t/(2*start*length)
    if n-t<end:return 1-(n-t)**2/(2*end*length)
    return (t-start/2)/length

def transform(c,x=0,y=0,z=1,deg=0,pivot=(540,960)):
    a,b=pivot
    c.translate(a+x,b+y)
    c.rotate(math.radians(deg))
    c.scale(z,z)
    c.translate(-a,-b)

def camera(q,f):
    m=q['types']
    n=q['frames']-1
    t=f/n
    x=y=0
    z=1+q.get('drift',0)*t
    if 1 in m:z+=q.get('zoom',.08*n/119)*(ease(t) if q.get('ease') else t)
    if 2 in m:z+=q.get('pull',.25)*(1-glide(f,max(1,n-q.get('hold',15)),8 if q.get("ease") else 0,10))
    if 3 in m:x=W*q.get('travel',.35)*(glide(f,n,6,10)-.5)
    if 4 in m:y=H*.4*(glide(f,max(1,n-12),0,8)-.5)
    if 5 in m:z*=keys(f,(0,1),(3,.97),(9,1.25),(11,1.28),(14,1.25))
    if 6 in m:z*=[1,1.35,1.8][min(2,f//10)]
    if 7 in m:
        j=f-q.get('shakeAt',0)
        if 0<=j<12:
            a=.015*W*(1-j/12)
            x+=a*math.cos(j*2.4)
            y+=a*math.sin(j*2.4)
    if 8 in m:z+=q.get('inhale',0)*(1-unit(f/6))
    if 9 in m:x+=.003*W*math.sin(f*math.tau/75)
    if 10 in m:z+=.05*(1-unit(f/41))**2
    return x,y,z

def bounds(c,rect):
    x,y,w,h=rect
    if w<=0 or h<=0:raise ValueError('矩形の寸法')
    pts=[c.user_to_device(u,v) for u in (x,x+w) for v in (y,y+h)]
    xx,yy=zip(*pts)
    return min(xx),min(yy),max(xx),max(yy)

def overlaps(a,b):
    return a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3]

def background(c,q,i):
    if 'bg' not in q:
        scenery(c,i)
        return

    if 'panel' in q:
        # A deliberately framed comic panel, without cropping its lettering.
        j,n=q['panel']
        if not 1<=j<=n:raise ValueError('コマ番号')
        im=panel(q["bg"],j,n,tuple(q.get("panelEdges",[])))
        ph=im.get_height()
        s=min(940/im.get_width(),1200/ph)
        w,h=s*im.get_width(),s*ph
        color(c,q.get('paper','FAECD2'))
        c.paint()
        c.save()
        c.rectangle((W-w)/2,(H-h)/2,w,h)
        c.clip()
        paint(c,im,(W-w)/2,(H-h)/2,w,h)
        c.restore()
        return
    im=image(q['bg'])
    if im.get_format()==ca.FORMAT_ARGB32:
        raise ValueError('背景の透明部分をなくしてください')
    scale=max(W/im.get_width(),H/im.get_height())*q.get('bleed',1.06)
    w,h=im.get_width()*scale,im.get_height()*scale
    x,y=(W-w)/2,(H-h)/2
    for a in (0,W):
        for b in (0,H):
            u,v=c.device_to_user(a,b)
            if not (x-.01<=u<=x+w+.01 and y-.01<=v<=y+h+.01):
                raise ValueError('背景の端が露出。bleedを増やす')
    paint(c,im,x,y,w,h)

def piece(c,q,key,rect=(0,0,W,H)):
    if key not in q:return False
    paint(c,layer(q[key],*q['_sizes'][key]) if key in q.get('_sizes',{}) else image(q[key]),*rect)
    return True

def stones(c,q,f):
    action=q['stones']
    for j in range(6):
        x=135+162*j
        y=1140+30*(j%2)
        t={'jump':f-3*j,'after':90,'row':-1}[action]
        offset=[-32,25,-20,52,-23,30][j]
        h=H*(.08+.014*j)
        lift=h*(1-(1-unit(t/6))**2-unit((t-6)/8)**2)
        lift+=h*.21*math.sin(math.pi*unit((t-14)/8))
        if t<0:lift=0
        dx=offset*unit(t/17)
        dy=[100,-20,70,110,32,50][j]*unit((t-10)/8)
        sx=x+(dx if j in (1,3) else 0)
        if not piece(c,q,'base',(sx-64,y+55,128,62)):
            box(c,sx-64,y+55,128,62,12,cream)
        if j in (1,3) and not piece(c,q,'tag',(sx-39,y+105,78,36)):
            box(c,sx-39,y+105,78,36,6,ink)
        c.save()
        transform(c,dx,dy-lift,1,offset*unit(t/20)+(70*unit((f-30)/6) if action=='after' and j==5 else 0),(x,y))
        if not piece(c,q,'stone'+str(j+1),(x-68,y-68,136,136)):gem(c,x,y,67,j)
        c.restore()

def actor(c,q,f,i,protected):
    m=q['types']
    t=f/(q['frames']-1)
    j=f-q.get('cue',0)
    c.save()
    if 11 in m:transform(c,z=1+.06*glide(f,q["frames"]-1,6,10))
    if 14 in m:transform(c,y=keys(j,(0,810),(2,848),(8,-96),(12,0)))
    if 22 in m:
        transform(c,y=keys(j,(0,0),(3,38),(5,0)),z=keys(j,(4,1),(5,1.03),(9,1)))
    if 23 in m:
        theta=5*math.sin(math.pi*unit(j/12))**2 if j<12 else 5*math.sin(math.pi*unit((j-12)/12))**2
        transform(c,deg=theta,pivot=q.get('pivot',[540,1270]))
    if 24 in m and 14 not in m:transform(c,x=-240*(1-unit(j/10))**2)
    key='actor'
    if 16 in m and f>=q.get('switch',30):key='second'
    if 21 in m and j>=6 and ('second' in q or (q.get('demo') and 'set' not in q)):key='second'
    if 22 in m and j>=3:key='middle' if j<5 else 'second'
    if 29 in m and f>=q.get('switch',30):key='second'
    rect=q.get('rect',[0,0,W,H])
    for r in q.get('protect',[]):protected.append(bounds(c,r))
    x,y,w,h=rect
    mid=x+w/2
    if 16 in m and q.get("reaction"):transform(c,y=18*math.sin(math.pi*unit((f%45-15)/14))**2)
    if 'eyes' in q:
        iw,ih=q['_original'][key]
        def mapped(points):
            return [c.user_to_device(x+u*w/iw,y+v*h/ih) for u,v in points]
        marks=q.get('marks',{}).get(str(f),{})
        q['_eyes']=mapped(marks.get('eyes',q['eyes']))
        points=marks.get('points',q.get('points'))
        q['_points']=mapped(points) if points else None
    if 16 in m:mid+=160 if key=='second' else -160
    cy=y+h*.55
    radius=min(255,w*.32)
    if not piece(c,q,key,rect):
        if not q.get('demo'):raise ValueError('差し替え不足 '+key)
        gem(c,mid,cy,radius,i+{'actor':0,'middle':1,'second':2}[key])
    if 19 in m:
        for start in q.get('blinks',[16]):
            b=f-start
            if 0<=b<10:
                closed=b==3 and not q.get('halfOnly')
                if not piece(c,q,'closed' if closed else 'half',rect):
                    box(c,mid-radius,cy-130,2*radius,260 if closed else 125,15,cream)
    if 20 in m:
        a,b=q.get('talk',[0,0])
        k=(f-a)%12
        state=([0,0,1,1,2,2,1,1,0,0,1,1][k] if a<=f<b else 0)
        if any(p<=f<p+2 for p in q.get('closures',[])):state=0
        if not piece(c,q,'mouth'+str(state),rect):
            box(c,mid-86,cy-30-7*state,172,18+49*state,8,cream)
    if 21 in m and (j<6 or ('second' not in q and not q.get('demo')) or 'set' in q):
        side=unit(j/4)
        if 'side' in q:
            paint(c,image(q['side']),*rect,1-side)
            paint(c,image(q['straight']),*rect,side)
        else:dot(c,mid-135+side*230,cy,36,cream)
    if 24 in m:
        c.save()
        transform(c,deg=keys(j,(12,0),(16,5),(21,-2.5),(26,0)),pivot=q.get('pin',[mid,cy]))
        if not piece(c,q,'charm',rect):
            box(c,mid-6,cy+105,12,295,6,cream)
            gem(c,mid,cy+424,51,i+1)
        c.restore()
    c.restore()

def effects(c,q,f,protected):
    m=q['types']
    if 25 in m:
        for j in range(1 if q.get('drop') else 32):
            x,y=(816,930+105*unit((f-21)/6)) if q.get('drop') else ((j*317)%W,(j*421-f*(1.3+j%7*.21))%H)
            r=24 if q.get('drop') else 4+j%7
            if q.get('drop') and f<21:continue
            if not any(overlaps(bounds(c,(x-r,y-r,2*r,2*r)),b) for b in protected):
                dot(c,x,y,r,cream,.52+j%4*.1)
    if 26 in m:
        c.save()
        transform(c,deg=2*f/(q['frames']-1))
        poly(c,'FFFADB',(680,-60),(842,-60),(430,1940),(-220,1940),a=.4*unit(f/20))
        c.restore()
        for j in range(3):
            t=(f-12-j*q.get('delay',4))/12
            if 0<t<1:
                c.save()
                c.translate(185+j*306,912+90*(j%2))
                c.rotate(t*math.pi/6)
                r=86*(.8+.4*t)
                poly(c,'FFFFFF',(0,-r),(r*.2,-r*.2),(r,0),(r*.2,r*.2),(0,r),(-r*.2,r*.2),(-r,0),(-r*.2,-r*.2),a=math.sin(math.pi*t))
                c.restore()
    if 27 in m and f<24:
        for j in range(3):
            t=(f-4*j)/16
            if 0<t<1:
                c.arc(540,970,280*(1+.6*t),0,math.tau)
                color(c,cream,.85*(1-t))
                c.set_line_width(22)
                c.stroke()
    if q.get('gloom'):
        for k in range(10):box(c,88+99*k,-600+590*unit(f/8),7,560-(k*109)%190,3,ink,.33)

def draw(c,q,f,clip=None):
    m=q['types']
    t=f/(q['frames']-1)
    if any(k in m for k in (11,12,13)):t=glide(f,q['frames']-1,6,10)
    i=q.get('tone',0)
    protected=[bounds(c,r) for r in q.get('screenProtect',[])]
    c.save()
    transform(c,*camera(q,f),pivot=q.get('focus',[540,960]))
    c.save()
    if 11 in m:transform(c,z=1+.03*t)
    if 12 in m:transform(c,x=W*.05*(t-.5))
    background(c,q,i)
    c.restore()
    if 18 in m:
        color(c,q.get('tint','98B4CF'),unit(f/6))
        c.paint()
    c.save()
    if 12 in m:transform(c,x=W*.10*(t-.5))
    if not piece(c,q,'floor') and 12 in m and q.get('demo'):
        for a in range(-1,7):box(c,a*236,1250,80,230,28,'B0D8BE')
    c.restore()
    if 28 in m and f<30:
        for a in range(26):
            x=(183*a+36*f)%1520-300
            box(c,x,180+61*a,100+a%6*33,6,3,cream,.62)
    if q.get('noActor'):
        protected.extend(bounds(c,r) for r in q.get('protect',[]))
    if 'stones' in q:stones(c,q,f)
    if 17 in m:
        split3='third' in q or q.get('demo')
        for j,key in enumerate(['second','third']):
            if key not in q and 'bg' in q:continue
            c.save()
            y=1350-520*j if split3 else 1070
            transform(c,x=W*(1-unit((f-6*j)/8))**2)
            c.move_to(0,y)
            c.line_to(W,y-250)
            c.line_to(W,y+380 if j else H)
            c.line_to(0,y+630 if j else H+250)
            c.clip()
            color(c,['467B83','FDE4B8'][j])
            c.paint()
            if not piece(c,q,key):
                gem(c,540,y+150,182,i+j+1)
            c.restore()
    if 30 in m:
        if clip is not None:paint(c,clip,0,0,W,H)
        else:gem(c,540,1050-450*math.sin(math.pi*t)**2,222,i)
    elif 17 in m:
        if 'actor' in q:raise ValueError('分割の最初の絵はbgに指定')
        if 'bg' not in q:gem(c,540,508,166,i)
    elif not q.get('noActor'):actor(c,q,f,i,protected)
    if any(k in m for k in (11,12,13)) or 'front' in q:
        c.save()
        if 11 in m:transform(c,z=1+.12*t)
        if 12 in m:transform(c,x=W*.2*(t-.5))
        if 13 in m:transform(c,x=W*.08*(t-.5))
        if 13 in m and 'front' in q:
            paint(c,image(q['front'],12),0,0,W,H)
        elif not piece(c,q,'front') and q.get('demo'):front(c)
        c.restore()
    effects(c,q,f,protected)
    c.restore()
    if 10 in m:
        color(c,cream,.82*(1-unit(f/8)))
        c.paint()
    def safe(rect):
        if any(overlaps(bounds(c,rect),b) for b in protected):
            raise ValueError('文字が顔または手に重なる')
    if q.get('title'):
        safe([0,0,W,164])
        box(c,0,0,W,164,0,ink)
        text(c,q['title'],540,82,53,965,cream)
    if q.get('caption') and f>=q.get('at',0):
        j=f-q.get('at',0)
        x,y=q.get('position',[540,414])
        z=keys(j,(0,.001),(4,q.get('pop',1.1)),(7,1)) if 15 in m and not q.get('soft') else 1
        w,h=906*z,206*z
        rect=[x-w/2,y-h/2,w,h]
        if abs(x-540)+w/2>540 or abs(y-960)+h/2>960:raise ValueError('字幕が画面外')
        safe(rect)
        c.save()
        transform(c,z=z,pivot=(x,y))
        c.push_group()
        box(c,x-453,y-103,906,206,76,cream)
        text(c,q['caption'],x,y,86 if 27 in m else 71,825)
        c.pop_group_to_source()
        c.paint_with_alpha(unit(j/8) if q.get('soft') else 1)
        c.restore()
    if q.get('end') and f>=q['frames']-30:
        safe([0,1640,W,176])
        box(c,0,1640,W,176,0,ink)
        text(c,q['end'],540,1728,62,950,cream)
