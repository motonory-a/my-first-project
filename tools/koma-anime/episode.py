"""One local episode from a parts directory and a UTF-8 dialogue table."""
import csv
import time
from koma import *

def compose(root,table):
    root=Path(root).resolve()
    def asset(folder,name):
        path=(root/folder/name).resolve()
        if not path.is_relative_to(root/folder) or not path.is_file():
            raise ValueError(f'{folder}/{name} を配置してください')
        return str(path)
    with open(table,encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f))
    if len(rows)<2 or rows[0]['枠']!='冒頭' or int(rows[0]['コマ'])!=51 or rows[-1]['枠']!='最後':
        raise ValueError('先頭は冒頭51コマ、末尾は最後')
    if sum(int(row['コマ']) for row in rows)!=450:raise ValueError('合計450コマに調整')
    doc=dict(cuts=[],references={})
    for i,row in enumerate(rows,1):
        n=int(row['コマ'])
        if n<2:raise ValueError(f'C{i} コマ数不足')
        q=dict(frames=n,bg=asset('art',row['絵']),types=[1],zoom=.045,ease=True,audio=[])
        if row["枠"]=="間":q.update(types=[8],zoom=0)
        if row['字幕']:q.update(caption=row['字幕'],at=int(row.get('字幕開始') or 0))
        elif i in (1,len(rows)):raise ValueError('冒頭と最後の一言を入力')
        if row.get('無音'):
            a,b=map(int,row['無音'].split('-'))
            q['mute']=[[a,b]]
        for col,folder,gain in [('声','voice',.65),('効果音','se',.22),('BGM','bgm',.10)]:
            if not row.get(col):continue
            at=int(row.get(col+'開始') or 0)
            if not 0<=at<n:raise ValueError(f'C{i} {col}開始が枠外')
            if col=='BGM' and i!=1:raise ValueError('BGMは冒頭行のみ')
            q['audio'].append(dict(file=asset(folder,row[col]),at=at,
                            gain=gain,required=True,length=(450 if col=='BGM' else n)-at))
        if row.get('保護枠'):q['screenProtect']=json.loads(row['保護枠'])
        if row.get('人物') or row.get('主役'):
            key=row['人物']
            if not key:raise ValueError('人物番号を指定')
            q.update(person=key,actor=asset('art',row['主役']),eyes=json.loads(row['瞳']),
                     points=json.loads(row['三点']))
            ref=dict(image=asset('ref',row['原本']),eyes=json.loads(row['原本瞳']),
                     points=json.loads(row['原本三点']))
            if doc['references'].setdefault(key,ref)!=ref:raise ValueError('同じ番号の原本指定が不一致')
            if not q.get('screenProtect'):raise ValueError('顔と手の保護枠を指定')
        doc['cuts'].append(q)
    return prepare(doc)

def episode(root,table,out):
    start=time.perf_counter()
    out=Path(out).resolve()
    if out.is_relative_to(Path(root).resolve()):raise ValueError('出力先は部品の外に指定')
    out.mkdir(parents=True,exist_ok=True)
    doc=compose(root,table)
    masks=[]
    offset=0
    for q in doc['cuts']:
        masks.extend((offset+a,offset+b) for a,b in q.get('mute',[]))
        offset+=q['frames']
    with tempfile.TemporaryDirectory(dir=out) as d:
        short=Path(d)/'shorts.mp4'
        feed=Path(d)/'instagram.mp4'
        build(doc,short)
        print('Shortsまで',round(time.perf_counter()-start,2),'秒',flush=True)
        sp.run(FF+['-i',str(short),'-vf','scale=756:1344:flags=lanczos,pad=1080:1350:162:2:color=0xFAECD2',
               '-c:v','libx264','-threads','3','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',
               '-c:a','copy','-movflags','+faststart',str(feed)],check=True)
        print('Instagram',verify(feed,450,masks,shape=(1080,1350)))
        for p in Path(d).iterdir():
            target=out/p.name
            if target.resolve()==Path(table).resolve():raise ValueError('台詞表の上書き禁止')
        for p in Path(d).iterdir():p.replace(out/p.name)
    print('合計',round(time.perf_counter()-start,2),'秒')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('parts','table','out'):parser.add_argument(name,type=Path)
    args=parser.parse_args()
    episode(args.parts,args.table,args.out)
