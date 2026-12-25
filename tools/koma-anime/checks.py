"""Production holds, not a medical flash-safety certification."""
import numpy as np

def faint_motion(a,b):
    # Compression may leave only one code value. Require coherent regions
    # changing in opposite directions, not a global level shift or speckle.
    h,w=a.shape[:2]
    if min(h,w)<16:return False
    delta=(a-b)[:h//8*8,:w//8*8,1].reshape(h//8,8,w//8,8)
    blocks=delta.mean(axis=(1,3))
    return (blocks>=.95).sum()>=3 and (blocks<=-.95).sum()>=3

class Check:
    def __init__(self):
        self.first=self.ref=None
        self.longest=self.still=self.index=0
        self.recent=[]

    def accept(self,a,cut=False):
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
        if cut:self.recent=self.recent[-1:]
        if len(self.recent)>=2:
            x,z=self.recent[-2][0],self.recent[-1][0]
            returned=(abs(x-y)<12)&(abs(y-z)>55)
            if min((returned&(x-z>55)).mean(),(returned&(z-x>55)).mean())>.006 and returned.sum()>.5*(abs(x-z)>55).sum():
                raise ValueError(f'f{f-1} 位置飛び・要確認')
        self.recent=(self.recent+[fields])[-3:]
        h,w=a.shape[:2]
        region=a[h//20:h-h//20,w//20:w-w//20]
        if self.ref is not None:
            change=abs(region-self.ref).max(axis=2)
        if self.ref is None or (change>4).sum()>=16 or (change>=2).sum()>=120 or faint_motion(region,self.ref):
            self.ref=region.copy()
            self.still=1
        else:self.still+=1
        self.longest=max(self.longest,self.still)
        if self.still>36:raise ValueError(f'f{f} 静止が36コマ超')
