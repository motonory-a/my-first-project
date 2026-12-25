"""Production holds, not a medical flash-safety certification."""
import math
import numpy as np

def faint_motion(a,b):
    # Compression may leave only one code value. Require coherent regions
    # changing in opposite directions, not a global level shift or speckle.
    h,w=a.shape[:2]
    if min(h,w)<16:return False
    delta=(a-b)[:h//8*8,:w//8*8,1].reshape(h//8,8,w//8,8)
    blocks=delta.mean(axis=(1,3))
    return (blocks>=.95).sum()>=3 and (blocks<=-.95).sum()>=3

def jumps(x,z,y,delay):
    # Both the departure and arrival patches must reverse. Their centroids
    # must be far apart for a small object, unlike a blink or a moving edge.
    returned=(abs(x-y)<12)&(abs(y-z)>55)
    plus=returned&(x-z>55)
    minus=returned&(z-x>55)
    count=min(plus.sum(),minus.sum())
    if count<7 or returned.sum()<=.50*(abs(x-z)>55).sum():return False
    if delay==1 and count>.006*x.size:return True
    for mask in (plus,minus):
        span=np.ptp(np.argwhere(mask),axis=0)+1
        if min(span)<3 or mask.sum()<.40*np.prod(span):return False
    return np.linalg.norm(np.argwhere(plus).mean(0)-np.argwhere(minus).mean(0))>min(x.shape)*.30

def tiny_only(delta):
    # The area of a 5x5 dot at 180x320, plus interpolation fringes.
    # Compare to the held frame so even slow motion eventually accumulates.
    return (delta>32).sum()<=108 and (delta>4).sum()<=140

class Check:
    def __init__(self):
        self.first=self.ref=None
        self.longest=self.still=self.index=0
        self.recent=[]
        self.motion=[]
        self.subject=None

    def accept(self,a,cut=False,subject=None):
        f=self.index
        self.index+=1
        a=a.astype('i2',copy=False)
        if a.ndim==2:a=np.repeat(a[:,:,None],3,axis=2)
        r,g,b=a[::3,::3].transpose(2,0,1)
        y=(30*r+59*g+11*b)//100
        fields=np.stack([y,np.maximum(0,r-np.maximum(g,b))])
        if self.first is None:
            self.first=round(float(y.mean()),1)
            if self.first<95:raise ValueError('先頭が暗い')
            self.pos=np.full_like(fields,-100,dtype='i4')
            self.neg=self.pos.copy()
        if self.recent:
            if abs(y.mean()-self.recent[-1][0].mean())>=90:
                raise ValueError(f'f{f} 急な片道変化・明滅と区別して要確認')
            # Compare immediate and accumulated changes across short ramps.
            for base in (self.recent if len(self.recent)<3 else self.recent[::2]):
                delta=fields-base
                up=delta>=[[[35]],[[75]]]
                down=-delta>=[[[35]],[[75]]]
                opposite=(up&(self.neg>=f-15))|(down&(self.pos>=f-15))
                if opposite.mean(axis=(1,2)).max()>=.25:
                    raise ValueError(f'f{f} 明滅・同じ領域で反転')
                self.pos[up]=f
                self.neg[down]=f
        if cut:self.motion=[]
        for delay in range(1,min(3,len(self.motion)-1)+1):
            if jumps(self.motion[-delay-1],self.motion[-delay],y,delay):
                raise ValueError(f'f{f-delay} 位置飛び・要確認')
        self.motion=(self.motion+[y])[-4:]
        self.recent=(self.recent+[fields])[-3:]
        h,w=a.shape[:2]
        region=a[h//20:h-h//20,w//20:w-w//20]
        if subject:
            x0,y0,rw,rh=subject
            if min(x0,y0)<0 or min(rw,rh)<10 or x0+rw>1080 or y0+rh>1920:raise ValueError('主役範囲が不正')
            region=a[int(y0/5):math.ceil((y0+rh)/5),int(x0/5):math.ceil((x0+rw)/5)]
        if self.subject!=subject:
            self.ref=None
            self.subject=subject
        if self.ref is not None:
            change=abs(region-self.ref).max(axis=2)
        moved=self.ref is None
        if not moved:
            moved=(change>4).sum()>=16 or (change>=2).sum()>=120 or faint_motion(region,self.ref)
            if moved and not subject and tiny_only(change):
                # Ignore isolated specks only if a larger contrasting subject
                # stays in place. Keep a lone tiny pendulum eligible.
                channel=region[:,:,1]
                dominant=abs(channel-int(np.median(channel)))>32
                moved=dominant.sum()<600 or (dominant&(change>18)).sum()>70
        if moved:
            self.ref=region.copy()
            self.still=1
        else:self.still+=1
        self.longest=max(self.longest,self.still)
        if self.still>36:raise ValueError(f'f{f} 静止が36コマ超')
