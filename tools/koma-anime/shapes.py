"""Original geometric fixture, no external media."""
from art import *
import sys

def parts(root):
    folder=root/'art'
    folder.mkdir(parents=True,exist_ok=True)
    for n in range(1,7):
        s=ca.ImageSurface(ca.FORMAT_RGB24,1620,2880)
        c=ca.Context(s)
        c.scale(1.5,1.5)
        color(c,'FFF1D5')
        c.paint()
        dot(c,540,1100,448,'F9DFAA')
        dot(c,540,1100,390,'FCEAC5')
        for j in range(11):
            x=(j*317+44)%W
            y=(j*181+665)%1030+610
            if (x-540)**2+(y-1100)**2>460**2:dot(c,x,y,6,'DD9659')
        box(c,210,1450,660,18,9,'245760')
        top=[0,1300,1390,1170,1030,962,901][n]
        if n>=3:
            box(c,527,top,26,1460-top,12,'267F75')
            for sign in (-1,1):
                c.save()
                c.translate(540,1320+sign*55)
                c.rotate(sign*.38)
                c.scale(1,.5)
                dot(c,sign*94,0,86,'368E78')
                c.restore()
        if n==3:
            for j in range(9):
                x=245+70*j
                box(c,x,795+55*(j%3),11,60,5,'5BA7C3')
        if n>3:
            for j in range(8):
                a=j*math.pi/4
                r={4:38,5:70,6:150}[n]
                dot(c,540+r*math.cos(a),top+r*math.sin(a),r*.48,'DC6551')
        dot(c,540,top,74,'245760')
        poly(c,'FFCE55',*[(540+r*math.sin(j*math.pi/5),top-r*math.cos(j*math.pi/5))
                            for j in range(10) for r in [27 if j%2 else 59]])
        path=folder/f'{n}.png'
        if path.exists():raise FileExistsError(path)
        s.write_to_png(str(path))

if __name__=='__main__':parts(Path(sys.argv[1]))
