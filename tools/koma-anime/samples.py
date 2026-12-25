"""Render all studies and a four-second moving index."""
from koma import *
import sys

def sample(k):
    q=dict(types=[k],demo=True,tone=k,frames=60,cue=14)

    if k in [2,3,4,11,12,13]:q['frames']=90
    q["frames"]={1:120,2:106,5:45,7:30,9:76,11:120,14:30,15:55,17:48,18:42,22:48,28:45}.get(k,q["frames"])
    if k==14:q.update(cue=3)
    if k in [5,7,14,22,23,24,27,28]:
        q['audio']=[dict(at={14:5,22:14,23:20,24:5}.get(k,0),hz=185)]
    if k==6:
        q.update(frames=40,drift=0,audio=[dict(at=j,hz=260,length=7) for j in [0,10,20]])
    if k==8:q.update(frames=30,drift=0)
    if k==15:q.update(at=13,caption='ここだ！',audio=[dict(at=16,hz=380)])
    if k in (16,29):q.update(switch=30,audio=[dict(at=22,hz=580)])
    if k==16:q.update(frames=90,switch=45,reaction=True,audio=[dict(at=37,hz=580)])
    if k==20:q.update(talk=[5,50],closures=[17,29],audio=[dict(at=j,hz=350,length=9) for j in (5,17,29,41)])
    if k==21:q.update(cue=22)
    if k==19:q.update(blinks=[22])
    if k==24:q.update(cue=5)
    if k==30:
        q.update(frames=90)
        return [dict(demo=True,types=[1],tone=2,frames=30,ease=True),q,
                dict(demo=True,types=[8],tone=3,frames=30)]
    q['title']=f'{k:02}   /   {names[k-1]}'
    post={6:20,8:30}.get(k)
    return [q]+([dict(demo=True,types=[1],frames=post,tone=k+1,title=q['title'])] if post else [])

def board(q):
    cells=[sample(k) for k in range(1,31)]
    for f in range(120):
        s=ca.ImageSurface(ca.FORMAT_RGB24,W,H)
        c=ca.Context(s)
        color(c,ink)
        c.paint()
        text(c,'MOTION    /    30 STUDIES',540,62,35,890,'FBB971')
        text(c,'コマ割りアニメの動き',540,143,64,960,cream)
        for i,cuts in enumerate(cells):
            x=24+i%5*208
            y=225+i//5*264
            t=f*sum(v['frames'] for v in cuts)//120
            for a in cuts:
                if t<a['frames']:break
                t-=a['frames']
            c.save()
            box(c,x,y,198,249,15,'254358')
            c.rectangle(x,y,198,191)
            c.clip()
            c.translate(x,y-40)
            c.scale(198/W,270/H)
            draw(c,dict(a,title=''),t)
            c.restore()
            box(c,x+5,y+5,48,36,9,ink)
            text(c,f'{i+1:02}',x+29,y+23,24,43,cream)
            text(c,names[i],x+99,y+219,25,186,cream)
        text(c,'27  点滅なしの代替     /     30  仮の動き',540,1845,32,956,'BEDCD9')
        box(c,53,1890,974*(f+1)/120,6,2,'FBB971')
        yield s

if __name__=='__main__':
    folder=Path('out')
    for k in map(int,sys.argv[1:] or range(31)):
        if k:build(dict(cuts=sample(k)),folder/f'{k:02}.mp4')
        else:build(dict(cuts=[dict(frames=120)]),folder/'KOMA-30.mp4',board)
