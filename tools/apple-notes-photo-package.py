#!/usr/bin/env python3
"""Create a private C-VAL package from an Apple Notes export and curated gear JSON.
No network access. No modification of the source export or original image bytes.

Usage:
  python3 apple-notes-photo-package.py NOTES.zip GEAR.json OUTPUT.cvalgear
  python3 apple-notes-photo-package.py NOTES.zip GEAR.json OUTPUT.cvalphotos --update
Optional --classifications JSON: {"entries":[{"gearId":"apple-note-...","representative":"note2",
"photos":[{"slot":"note1","category":"repair"},{"slot":"note2","category":"equipment"}]}]}
No category or cover is inferred when missing. Keep all notes and outputs private.
"""
import argparse, base64, hashlib, json, struct, zipfile
from html.parser import HTMLParser
from pathlib import Path

MIME={'image/jpeg','image/png','image/heic','image/heif','image/gif','image/webp','image/avif','image/bmp','image/tiff'}
CATEGORIES={'equipment','purchase','repair','reference','unknown'}
def sha(data): return hashlib.sha256(data).hexdigest()
class Images(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.images=[]
    def handle_starttag(self,tag,attrs):
        if tag!='img': return
        src=dict(attrs).get('src') or ''
        if src.startswith('data:image/'):
            head,body=src.split(',',1); mime=head.split(';')[0][5:]
            if mime not in MIME or not head.endswith(';base64'): raise ValueError('Unsupported embedded image')
            self.images.append((mime,base64.b64decode(body,validate=True)))
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('notes_zip',type=Path);ap.add_argument('gear_json',type=Path);ap.add_argument('output',type=Path)
    ap.add_argument('--update',action='store_true');ap.add_argument('--classifications',type=Path)
    args=ap.parse_args()
    if args.output.exists():raise SystemExit('Output exists; refusing to overwrite')
    if args.output.suffix!=('.cvalphotos' if args.update else '.cvalgear'):raise SystemExit('Wrong output extension')
    data=json.loads(args.gear_json.read_text())
    if data.get('format')!='CVAL-GEAR' or data.get('version')!=1 or data.get('importKind')!='apple-notes' or data.get('wanted'):raise ValueError('Expected curated Apple Notes gear JSON')
    oldimages={i['id']:i for i in data.pop('images')}
    classes={}
    if args.classifications:
        classes={e['gearId']:e for e in json.loads(args.classifications.read_text())['entries']}
    descriptors=[]; parts=[]; entries=[]; offset=0; ids=set()
    def append_image(iid,mime,raw):
        nonlocal offset
        if iid in ids or mime not in MIME or not raw: raise ValueError('Invalid photo '+iid)
        ids.add(iid);descriptors.append(dict(id=iid,type=mime,offset=offset,size=len(raw),sha256=sha(raw)))
        offset+=len(raw);parts.append(raw)
    with zipfile.ZipFile(args.notes_zip) as z:
        index={}
        for name in z.namelist():
            if name.endswith('/id.txt') and '__MACOSX/' not in name:
                gid='apple-note-'+sha(z.read(name).decode('utf-8').encode())[:32]
                if gid in index:raise ValueError('Duplicate source note identity')
                index[gid]=name.rsplit('/',1)[0]
        for records in data['owned'].values():
            for item in records:
                gid=item['gearId'];folder=index[gid]
                title=z.read(folder+'/title.txt').decode('utf-8')
                if title!=item['noteImport']['sourceTitle']:raise ValueError('Source titles differ: '+gid)
                parser=Images();parser.feed(z.read(folder+'/body.html').decode('utf-8'));parser.close()
                refs=item['photos']
                if set(refs)!={f'note{i+1}' for i in range(len(parser.images))}:raise ValueError('Image counts or slots differ: '+gid)
                if not refs:continue
                classification=classes.get(gid,{})
                classified={p['slot']:p for p in classification.get('photos',[])}
                representative=classification.get('representative')
                if representative is not None and representative not in refs:raise ValueError('Invalid cover slot')
                photos=[];cats={};crops={}
                for i,(mime,raw) in enumerate(parser.images,1):
                    slot=f'note{i}';prior=oldimages[refs[slot]];preview=base64.b64decode(prior['base64'],validate=True)
                    original_id=f'{gid}-original-{i}'
                    append_image(original_id,mime,raw)
                    v=classified.get(slot,{});category=v.get('category','unknown')
                    if category not in CATEGORIES:raise ValueError('Invalid category')
                    p=dict(slot=slot,originalId=original_id,previewSha256=sha(preview),category=category)
                    if 'crop' in v:
                        c=v['crop']
                        if len(c)!=4 or not all(isinstance(x,(float,int)) and 0<=x<=1 for x in c) or c[2]<.02 or c[3]<.02 or c[0]+c[2]>1.000001 or c[1]+c[3]>1.000001:raise ValueError('Invalid crop')
                        p['crop']=c;crops[slot]=c
                    photos.append(p);cats[slot]=category
                    if not args.update:
                        append_image(refs[slot],prior['type'],preview);refs[f'original{i}']=original_id
                entries.append(dict(gearId=gid,sourceTitle=title,photos=photos,representative=representative))
                if not args.update:item['photoPresentation']=dict(categories=cats,crops=crops,representative=representative)
    if args.update:
        meta=dict(kind='note-photo-update',version=1,entries=entries,images=descriptors)
    else:
        meta=dict(kind='note-registration',version=1,data=data,images=descriptors)
    manifest=json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode()
    if len(manifest)>8*1024*1024 or offset+len(manifest)+14>1024**3:raise ValueError('Package too large; split by folder')
    with args.output.open('xb') as f:
        f.write(b'CVALARCH1\n'+struct.pack('<I',len(manifest))+manifest)
        for part in parts:f.write(part)
    print('Created',args.output,'with',len(descriptors),'images and',len(entries),'photo-bearing notes')

if __name__=='__main__':main()
