"""Offline proofs. Originals are read-only. Never infer identity from pixels."""
import sys
from motion import *

layers='actor second middle third half closed side straight mouth0 mouth1 mouth2'.split()

def dimensions(path):
    try:
        with Image.open(path) as im:return im.size
    except OSError as e:raise ValueError(f'{path} を読めません。画像と保存先を確認') from e

def references(doc):
    refs=doc.get('references',{})
    for i,q in enumerate(doc['cuts'],1):
        if 'person' not in q:continue
        ref=refs.get(str(q['person']),{})
        if not ref.get('image'):raise ValueError(f'C{i} 人物番号に対応する設定画が必要')
        dimensions(ref['image'])
        for k in layers:
            if k not in q:continue
            w,h=dimensions(q[k])
            x,y=(W,H) if 17 in q['types'] else q.get('rect',[0,0,W,H])[2:]
            if abs(w*y-h*x)>max(w,h)*.51:
                raise ValueError(f'C{i} {q[k]} 顔の縦横比が変化。余白で揃えてください')
    return refs

def validate(q):
    n=q['frames']
    if 29 in q['types'] and not q.get('demo') and not q.get('second'):
        raise ValueError('型29 切替用のsecond画像を指定してください')
    for k in ['bg','front','floor','charm','base','tag',*layers,*['stone'+str(i) for i in range(1,7)]]:
        if k not in q:continue
        w,h=dimensions(q[k])
        if k=='bg' and 'panel' in q:
            j,total=q['panel']
            e=edges(h,total,q.get('panelEdges'))
            h=e[j]-e[j-1]
            scale=min(940/w,1200/h)
        elif k=='bg':scale=max(W/w,H/h)*q.get('bleed',1.06)
        elif k in layers and 17 not in q['types']:
            x,y=q.get('rect',[0,0,W,H])[2:]
            scale=max(x/w,y/h)
        elif k.startswith('stone') or k in ('tag','base'):continue
        else:scale=max(W/w,H/h)
        zoom=max(camera(q,f)[2] for f in range(n))
        scale*=zoom*(1.12 if 11 in q['types'] else 1)
        if k in layers+['floor','front','charm'] and not (k=='front' and 13 in q['types']):
            size=(math.ceil(w*scale*1.3),math.ceil(h*scale*1.3))
            q.setdefault('_sizes',{})[k]=size
            q.setdefault('_original',{})[k]=(w,h)
            layer(q[k],*size)
        if scale>1/1.3:
            msg=f"{q[k]} {w}×{h} 画素不足。余裕1.3倍で約{math.ceil(w*scale*1.3)}×{math.ceil(h*scale*1.3)}を推奨"
            if scale>3:raise ValueError(msg)
            print('注意',msg,file=sys.stderr)
    if 'video' in q and not Path(q['video']).is_file():raise ValueError(q['video']+' 動画を配置してください')

def reading(q):
    s=q.get('caption')
    if not s:return
    complete=q.get('at',0)+(8 if q.get('soft') else 7 if 15 in q['types'] else 0)
    need=max(24,math.ceil(len(s.strip())*30/4))
    left=q['frames']-complete
    size=86 if 27 in q['types'] else 71
    pixels=size*min(1,825/label(s,size,ink).get_width())
    if pixels<48 or left<need or complete<0:
        raise ValueError(f'字幕 {pixels:.0f}px 完全表示{left}f。分割または{need}f以上に延長')

def previews(doc,out):
    # Return all reserved output names before opening any for writing.
    refs=references(doc)
    inputs=[r['image'] for r in refs.values()]
    targets=[out]
    panels=[]
    total=0
    for i,q in enumerate(doc['cuts'],1):
        inputs.extend(v for v in q.values() if isinstance(v,str) and v.endswith(('.jpg','.webp','.png','.jpeg','.mp4')))
        inputs.extend(v['file'] for v in q.get('audio',[]) if 'file' in v)
        if 'person' in q:total+=q['frames']
        if 'panel' in q:
            targets.append(out.with_suffix(f'.C{i}.panels.jpg'))
            panels.append((targets[-1],q))
    if total:targets.extend([out.with_suffix('.compare.png'),out.with_suffix('.measure.csv')])
    if any(p.resolve()==Path(v).resolve() or (p.exists() and Path(v).exists() and p.samefile(v)) for p in targets for v in inputs):
        raise ValueError('原本への上書き禁止')
    for path,q in panels:
        src=strip_image(q['bg'])
        preview=src.copy()
        preview.thumbnail((640,3200))
        draw=ImageDraw.Draw(preview)
        for y in edges(src.height,q['panel'][1],q.get('panelEdges'))[1:-1]:
            yy=y*preview.height/src.height
            draw.line((0,yy,preview.width,yy),fill='red',width=3)
        preview.save(path)
        if 'panelEdges' not in q:print(f'注意 等分の仮境界を確認 {path}。異なる場合panelEdgesを指定',file=sys.stderr)
    if total:return Proof(total,refs)

def axes(eyes):
    (x,y),(u,v)=eyes
    if not u>x:raise ValueError('瞳は画面左から指定')
    return (x+u)/2,(y+v)/2,(u-x)/100,(v-y)/100

def distances(eyes,points):
    """Manual marks, projected perpendicular to the pupil line."""
    x,y,a,b=axes(eyes)
    nose,mouth,chin=[((j-y)*a-(i-x)*b)/(a*a+b*b) for i,j in points]
    if not 0<nose<mouth<chin:raise ValueError('鼻・口・あごの順で再指定')
    return (mouth-nose,chin-mouth,chin)

class Proof:
    def __init__(self,total,refs):
        self.refs=refs
        self.rows=[]
        self.index=0
        self.cols=math.ceil(math.sqrt(total*.55))
        if total>1200:raise ValueError('比較表は1200枚以内に分割してください')
        self.sheet=Image.new('RGB',(self.cols*404,math.ceil(total/self.cols)*306),'#192c40')

    def tile(self,im,eyes):
        if not eyes:
            im.thumbnail((198,198))
            return im
        x,y,a,b=axes(eyes)
        # Inverse similarity: left/right pupil at (49,80)/(149,80).
        return im.transform((198,256),Image.Transform.AFFINE,
            (a,-b,x-99*a+80*b,b,a,y-99*b-80*a),Image.Resampling.BICUBIC)

    def save(self,out):
        import csv
        self.sheet.save(out.with_suffix('.compare.png'))
        with out.with_suffix('.measure.csv').open('w',encoding='utf-8-sig',newline='') as file:
            csv.writer(file).writerows([['人物','カット','f','鼻口差','口顎差','目顎差','確認'],*self.rows])

    def add(self,q,i,f,s):
        number=str(q['person'])
        ref=self.refs[number]
        x=self.index%self.cols*404
        y=self.index//self.cols*306
        self.index+=1
        frame=Image.frombytes('RGB',(W,H),bytes(s.get_data()),'raw','BGRX')
        eyes=q.get('_eyes',q.get('screenEyes'))
        aligned=bool(eyes and ref.get('eyes'))
        with Image.open(ref['image']) as original:
            for j,im in enumerate((original.convert('RGB'),frame)):
                tile=self.tile(im,(eyes if j else ref['eyes']) if aligned else None)
                self.sheet.paste(tile,(x+100+201*j-tile.width//2,y+128-tile.height//2))
        note='瞳間100px' if aligned else '未校正'
        ImageDraw.Draw(self.sheet).text((x+6,y+256),f'原本 {number}    {note}       C{i}   f{f:04}',font=font(15),fill='white')

        points=q.get('_points',q.get('screenPoints'))
        values=['']*3
        status='3点未入力' if aligned else '未校正'
        if aligned and points and ref.get('points'):
            actual=distances(eyes,points)
            original=distances(ref['eyes'],ref['points'])
            diff=[u-v for u,v in zip(actual,original)]
            values=[f'{0 if abs(v)<.005 else v:+.2f}' for v in diff]
            status='要再確認' if max(map(abs,diff))>2+1e-8 else '目視確認'
            if max(actual[2],original[2])>166:status='あご余白を確認'
        self.rows.append([number,i,f,*values,status])
        msg='  '.join([status,*[n+v for n,v in zip(('鼻口','口顎','目顎'),values) if v]])
        ImageDraw.Draw(self.sheet).text((x+6,y+279),msg,font=font(14),fill='#ffe48d')
