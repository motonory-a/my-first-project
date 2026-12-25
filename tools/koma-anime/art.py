"""Original geometric stand-ins. Coordinates are logical screen pixels."""
import io, os, math
from functools import lru_cache
from pathlib import Path
import cairocffi as ca
from PIL import Image, ImageFont, ImageDraw, ImageFilter

W,H=1080,1920
ink='172C43'
cream='FFF8E5'
colors=['ED694D','268F85','4765A5','DB9233','875DA2','3797B8']

def color(c,h,a=1):
    c.set_source_rgba(*(v/255 for v in bytes.fromhex(h)),a)

def poly(c,h,*pts,a=1):
    c.new_path()
    for p in pts:c.line_to(*p)
    c.close_path()
    color(c,h,a)
    c.fill()

def dot(c,x,y,r,h,a=1):
    c.new_path()
    c.arc(x,y,r,0,math.tau)
    color(c,h,a)
    c.fill()

def box(c,x,y,w,h,r,col,a=1):
    c.new_path()
    for i,(u,v) in enumerate([(x+w-r,y+r),(x+w-r,y+h-r),(x+r,y+h-r),(x+r,y+r)]):
        c.arc(u,v,r,(i-1)*math.pi/2,i*math.pi/2)
    c.close_path()
    color(c,col,a)
    c.fill()

@lru_cache(40)
def image(path,blur=0):
    with Image.open(path) as im:
        if max(im.size)>10000:raise ValueError(path)
        data=io.BytesIO()
        rgba=im.convert('RGBA')
        if blur:rgba=rgba.filter(ImageFilter.GaussianBlur(blur))
        (rgba.convert('RGB') if rgba.getchannel('A').getextrema()==(255,255) else rgba).save(data,'PNG',compress_level=1)
        return ca.ImageSurface.create_from_png(io.BytesIO(data.getvalue()))

@lru_cache(30)
def font(size):
    f=os.getenv('KOMA_FONT','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    return ImageFont.truetype(f,size)

@lru_cache(150)
def label(s,size,col):
    f=font(size)
    x,y,r,b=f.getbbox(s)
    im=Image.new('RGBA',(r-x+4,b-y+4))
    ImageDraw.Draw(im).text((2-x,2-y),s,font=f,fill='#'+col)
    buf=io.BytesIO()
    im.save(buf,'PNG')
    return ca.ImageSurface.create_from_png(io.BytesIO(buf.getvalue()))

def paint(c,im,x,y,w,h,alpha=1):
    c.save()
    c.translate(x,y)
    c.scale(w/im.get_width(),h/im.get_height())
    c.rectangle(0,0,im.get_width(),im.get_height())
    c.clip()
    c.set_source_surface(im)
    c.get_source().set_extend(ca.EXTEND_PAD)
    c.paint_with_alpha(alpha)
    c.restore()

def text(c,s,x,y,size,maxw,col=ink):
    im=label(s,size,col)
    w=min(im.get_width(),maxw)
    h=w*im.get_height()/im.get_width()
    paint(c,im,x-w/2,y-h/2,w,h)

def gem(c,x,y,r,i):
    c.save()
    c.translate(x,y)
    c.scale(r,r)
    pts=[(-1,-.32),(-.52,-.91),(.45,-.91),(1,-.32),(0,.93)]
    poly(c,colors[i%6],*pts)
    poly(c,'FFFFFF',pts[0],pts[1],pts[2],(-.34,-.32),a=.52)
    poly(c,'FFFFFF',pts[2],pts[3],(.37,-.32),a=.32)
    poly(c,ink,pts[0],(-.34,-.32),pts[4],a=.18)
    poly(c,ink,pts[3],(.37,-.32),pts[4],a=.34)
    poly(c,'FFFFFF',(-.34,-.32),(.37,-.32),pts[4],a=.16)
    c.restore()

def scenery(c,i):
    color(c,['FBE5BB','CBE9EC','F9D4C8','DADAF3'][i%4])
    c.paint()
    dot(c,835,602,170,cream)
    for x,y,w in [(90,560,275),(735,670,450),(365,770,140),(-220,850,410)]:
        box(c,x,y,w,28,14,'FFFFFF',.68)
    for j in range(-3,5):
        x=j*425
        poly(c,'96C6BE',(x-400,1480),(x,800+120*(j%2)),(x+530,1480))
    poly(c,'488E92',(-1000,1120),(-200,875),(320,1320),(910,940),(1550,1240),(2400,960),(2400,2200),(-1000,2200))
    box(c,-1000,1340,3800,1800,0,'284F65')
    for j in range(25):
        box(c,(j*293)%2150-540,1390+(j*153)%505,98+j*4,6,3,'82BFBC',.46)

def front(c):
    for x,y,r in [(-60,1690,280),(200,1920,254),(1100,1860,368),(770,2020,212)]:
        dot(c,x,y,r,ink)
    for x,y in [(34,1460),(140,1730),(927,1635)]:
        poly(c,'68AC9C',(x,y),(x+103,y+45),(x+126,y+150),(x+27,y+100))

@lru_cache(2)
def strip_image(path):
    with Image.open(path) as im:
        return im.convert('RGB')

def edges(height,n,values):
    result=values or tuple(round(height*i/n) for i in range(n+1))
    if len(result)!=n+1 or result[0]!=0 or result[-1]!=height or any(a>=b for a,b in zip(result,result[1:])):
        raise ValueError('panelEdges は上端0から下端まで昇順で指定')
    return result

@lru_cache(12)
def panel(path,j,n,values):
    im=strip_image(path)
    e=edges(im.height,n,values)
    crop=im.crop((0,e[j-1],im.width,e[j]))
    crop.thumbnail((1222,1560),Image.Resampling.LANCZOS)
    return ca.ImageSurface.create_for_data(bytearray(crop.tobytes('raw','BGRX')),ca.FORMAT_RGB24,*crop.size)

@lru_cache(24)
def layer(path,w,h):
    """Pre-size large transparent layers once, retaining zoom headroom."""
    with Image.open(path) as src:
        if max(src.size)>10000:raise ValueError(path)
        if src.width<=w and src.height<=h:return image(path)
        rgba=src.convert('RGBA')
    rgba.thumbnail((w,h),Image.Resampling.LANCZOS)
    buf=bytearray(rgba.convert('RGBa').tobytes('raw','BGRa'))
    return ca.ImageSurface.create_for_data(buf,ca.FORMAT_ARGB32,*rgba.size)
