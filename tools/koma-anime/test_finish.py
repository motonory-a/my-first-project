from episode import compose
from test_materials import proof_fixture
from koma import *
import unittest
import csv

class Finish(unittest.TestCase):
    def test_similarity(self):
        # Positive tilt, pupil distance 100, known chin 126 below eyes.
        def tilted(x,y):return [200+.8*x-.6*y,110+.6*x+.8*y]
        eyes=[tilted(-50,0),tilted(50,0)]
        marks=[tilted(0,y) for y in [30,54,126]]
        self.assertTrue(np.allclose(review.distances(eyes,marks),[24,72,126]))
        im=Image.new('RGB',(400,400))
        d=ImageDraw.Draw(im)
        for x,y in eyes+marks:d.ellipse((x-4,y-4,x+4,y+4),fill='white')
        tile=review.Proof(1,{}).tile(im,eyes)
        for p in [(49,80),(149,80),(99,206)]:self.assertGreater(tile.getpixel(p)[0],200)
        self.assertGreater(tile.height-206,30)

    def test_shape_stretch(self):
        with tempfile.TemporaryDirectory() as f:
            path=Path(f)
            doc=proof_fixture(path)
            doc['references']['000']['points']=[[540,1044],[540,1100],[540,1310]]
            doc['cuts'][0]['points']=[[540,1044],[540,1100],[540,1338]]
            build(prepare(doc),path/'trial.mp4')
            with (path/'trial.measure.csv').open(encoding='utf-8-sig') as csvfile:
                rows=list(csv.reader(csvfile))
            self.assertEqual(len(rows),7)
            for row in rows[1:]:self.assertEqual(row[-4:],['+0.00','+10.00','+10.00','要再確認'])

    def test_boundary(self):
        c=Check()
        for f in range(6):
            im=np.full((384,216,3),160)
            x=150 if f==2 else 40
            im[150:175,x:x+20]=20
            c.accept(im,cut=f in (2,3))

    def test_subject(self):
        c=Check()
        with self.assertRaisesRegex(ValueError,'静止'):
            for f in range(37):
                im=np.full((384,216,3),160)
                im[10:40,20+f:50+f]=20
                c.accept(im,subject=[350,650,250,250])

    def test_table(self):
        with tempfile.TemporaryDirectory() as f:
            root=Path(f)
            for folder in ['art','se','bgm','voice']:
                (root/folder).mkdir()
                (root/folder/'example').touch()
            t=root/'table.csv'
            t.write_text('枠,コマ,絵,字幕,声,効果音,BGM,無音\n冒頭,51,example,先,example,example,example,4-7\n途中,300,example,,,,,\n最後,99,example,結,,,,\n')
            q=compose(root,t)['cuts'][0]
            self.assertEqual([v['length'] for v in q['audio']],[51,51,450])
            self.assertEqual(q['mute'],[[4,7]])
            t.write_text(t.read_text().replace('99','98'))
            with self.assertRaisesRegex(ValueError,'450'):compose(root,t)
