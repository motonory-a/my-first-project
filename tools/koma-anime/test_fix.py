import unittest,contextlib,io
from koma import *
from samples import sample

def wav(path,values):
    with wave.open(str(path),'wb') as w:
        w.setparams((1,2,RATE,0,'NONE',''))
        w.writeframes(np.array(values,'<i2').tobytes())

class Regression(unittest.TestCase):
    def test_light(self):
        for length in [2,3,12]:
            with self.subTest(n=length), self.assertRaisesRegex(ValueError,'明滅'):
                c=Check()
                for y in [166]+[245]*length+[166]:c.accept(np.full((20,20),y))
    def test_mute(self):
        cuts=[dict(frames=60,mute=[[39,60]]),dict(frames=45,audio=[dict(at=-8,hz=300,length=8)])]
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/'track.wav'
            with contextlib.redirect_stderr(io.StringIO()) as log:mix(cuts,path)
            with wave.open(str(path)) as w:self.assertFalse(any(w.readframes(105*STEP)))
            self.assertIn('C2',log.getvalue())
    def test_recording(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/'in.wav'
            for val in [0,32767]:
                wav(path,[val]*STEP)
                with self.assertRaises(ValueError):
                    mix([dict(frames=5,audio=[dict(file=str(path),gain=.2,required=True)])],Path(d)/'out.wav')
    def test_caption(self):
        for n,at in [(32,0),(1,40)]:
            with self.subTest(length=n),self.assertRaisesRegex(ValueError,'字幕'):
                list(scene(dict(demo=True,types=[1],frames=42,caption='字'*n,at=at)))
    def test_samples(self):
        self.assertEqual(sample(1)[0]['frames'],120)
        self.assertEqual(sample(23)[0]['audio'][0]['at']-sample(23)[0]['cue'],6)
        self.assertEqual(camera(sample(5)[0],14)[2],1.25)
    def test_reference(self):
        with tempfile.TemporaryDirectory() as d:
            img=Path(d)/'test.png'
            Image.new('RGB',(80,80),'ivory').save(img)
            q=dict(types=[1],frames=3,bg=str(img),actor=str(img),person='000')
            with self.assertRaisesRegex(ValueError,'設定画'):prepare(dict(cuts=[q]))
            with self.assertRaisesRegex(ValueError,'縦横'):
                prepare(dict(cuts=[q],references={'000':dict(image=str(img))}))

if __name__=='__main__':unittest.main()
