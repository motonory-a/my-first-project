import unittest, copy
from koma import *

class Koma(unittest.TestCase):
    def test_guards(self):
        with self.assertRaisesRegex(ValueError,'暗い'):
            Check().accept(np.zeros((100,100)))
        for vals,err in [([117]*37,'静止'),([125,241,125],'明滅')]:
            with self.assertRaisesRegex(ValueError,err):
                v=Check()
                for value in vals:v.accept(np.full((20,20),value))
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaisesRegex(ValueError,'音割れ'):
                mix([dict(frames=20,audio=[dict(hz=160,gain=2)])],Path(d)/'loud.wav')
            path=str(Path(d)/'test.png')
            Image.new('RGB',(108,192),'white').save(path)
            with self.assertRaisesRegex(ValueError,'端'):
                list(scene(dict(bg=path,frames=2,types=[3],noActor=True)))
            for key in ['protect','screenProtect']:
                with self.assertRaisesRegex(ValueError,'重なる'):
                    list(scene(dict(demo=True,frames=2,types=[1],caption='字',**{key:[[400,400,40,40]]})))
            q=dict(demo=True,frames=12,types=[5],caption='字',protect=[[440,570,80,60]])
            with self.assertRaisesRegex(ValueError,'重なる'):
                for s in scene(q):pass

    def test_story(self):
        doc=json.loads(Path('kogoe.json').read_text())
        self.assertEqual(sum(c['frames'] for c in doc['cuts']),735)
        self.assertEqual(len(doc['cuts']),10)
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            real=prepare(doc,root)
            for q in real['cuts']:
                for value in q.values():
                    if isinstance(value,str) and value.endswith('.png'):
                        if 'B1.png' in value or 'B3.png' in value:
                            Image.new('RGB',(220 if 'B3' in value else 108,192),'ivory').save(value)
                        else:Image.new('RGBA',(108,192),(20,160,210,35)).save(value)
            for q in real['cuts']:
                self.assertNotIn('demo',q)
                for f in [0,3,7,12,19,39,q['frames']-1]:
                    surface=ca.ImageSurface(ca.FORMAT_RGB24,W,H)
                    draw(ca.Context(surface),q,f)
            self.assertEqual(real['cuts'][0]['talk'],[0,0])

    def test_timing(self):
        q=dict(types=[5],frames=60)
        self.assertEqual([camera(q,j)[2] for j in (0,3,9,11,14)],[1,.97,1.25,1.28,1.25])
        self.assertEqual(camera(dict(types=[7],frames=45),12),(0,0,1))
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/'track.wav'
            mix([dict(frames=30),dict(frames=30,audio=[dict(at=-8,hz=440)])],path)
            with wave.open(str(path)) as w:
                a=np.frombuffer(w.readframes(60*STEP),dtype='<i2')
            self.assertFalse(a[:22*STEP].any())
            self.assertTrue(a[22*STEP:23*STEP].any())

if __name__=='__main__':unittest.main()
