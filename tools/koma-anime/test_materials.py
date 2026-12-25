"""Local synthetic material checks. No face, real voice or music."""
import contextlib, io, unittest
from koma import *
from test_matrix import make
from test_fix import wav

def proof_fixture(root):
    original=root/'original.png'
    shape=Image.new('RGBA',(1080,1920))
    d=ImageDraw.Draw(shape)
    d.regular_polygon((540,960,280),6,fill='#185979')
    d.rectangle((362,925,718,995),fill='#ffd76b')
    shape.save(root/'shape.png')
    bg=Image.new('RGB',shape.size,'ivory')
    bg.save(root/'paper.png')
    bg.paste(shape,mask=shape)
    bg.save(original)
    eyes=[[400,960],[680,960]]
    return dict(references={'000':dict(image=str(original),eyes=eyes)},
        cuts=[dict(person='000',bg=str(root/'paper.png'),actor=str(root/'shape.png'),
                   eyes=eyes,frames=6,types=[1],zoom=.05)])

class Inputs(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root=Path(folder.name)
        self.out=self.root/'result.mp4'
        self.out.write_bytes(b'keep')

    def fail_build(self,q,error):
        with self.assertRaisesRegex(ValueError,error):
            build(prepare(dict(cuts=[q])),self.out)
        self.assertEqual(self.out.read_bytes(),b'keep')

    def test_proof(self):
        doc=proof_fixture(self.root)
        src=self.root/'original.png'
        data=src.read_bytes()
        build(prepare(doc),self.out)
        with Image.open(self.out.with_suffix('.compare.png')) as im:
            self.assertEqual(im.size,(808,678))
        self.assertEqual(src.read_bytes(),data)
        doc['references']['000']['image']=str(self.out.with_suffix('.compare.png'))
        with self.assertRaisesRegex(ValueError,'原本'):build(doc,self.out)

    def test_stills(self):
        name=self.root/('絵'*63+'.png')
        q=dict(types=[1],frames=4,bg=str(name))
        self.fail_build(q,'読めません') # M15
        Image.new('RGB',(135,240),'ivory').save(name)
        self.fail_build(q,'画素不足') # M01
        im=Image.new('RGB',(1080,1920),'ivory')
        im.save(name)
        build(prepare(dict(cuts=[q])),self.out) # M05 M06
        self.out.write_bytes(b'keep')
        self.fail_build(dict(q,types=[29],actor=str(name)),'second')
        self.fail_build(dict(q,types=[8],frames=37),'36')
        self.fail_build(dict(q,types=[3],travel=.45),'端')
        self.fail_build(dict(q,caption='字',screenProtect=[[400,400,40,40]]),'重なる')
        strip=self.root/'strip.png'
        Image.new('RGB',(1080,7200),'ivory').save(strip)
        q.update(bg=str(strip),panel=[2,4],panelEdges=[0,1900,3650,5500,7200])
        build(prepare(dict(cuts=[q])),self.out)
        self.assertTrue(self.out.with_suffix('.C1.panels.jpg').exists())
        self.assertEqual(panel(str(strip),2,4,tuple(q['panelEdges'])).get_height(),1560)

    def test_sound(self):
        path=self.root/'input.wav'
        q=dict(demo=True,frames=10,types=[1],audio=[dict(file=str(path),gain=1)])
        self.fail_build(q,'input.wav')
        wav(path,[32440]*STEP)
        self.fail_build(q,'音割れ')
        cuts=[dict(demo=True,types=[1],frames=60,mute=[[39,60]]),
              dict(demo=True,types=[1],frames=45,audio=[dict(at=-8,hz=300,length=8)])]
        build(dict(cuts=cuts),self.out)
        pcm=np.frombuffer(sp.check_output(FF+['-i',str(self.out),'-vn','-f','f32le','-']),'<f4')
        self.assertEqual(abs(pcm[39*STEP:60*STEP]).max(),0)

    def test_clip(self):
        name=self.root/'test.mp4'
        q=dict(types=[30],frames=60,video=str(name))
        make(name,1)
        self.fail_build(dict(q,frames=72),'必要72f 実際60f')
        self.fail_build(dict(q,caption='字',screenProtect=[[400,400,40,40]]),'重なる')
        for k in (-14,-15,-16,-17,-18,-19,18,19,20):
            with self.subTest(clip=k):
                make(name,k)
                if k<0:self.fail_build(q,'明滅|静止|位置飛び')
                else:build(prepare(dict(cuts=[q])),self.out)

if __name__=='__main__':unittest.main()
