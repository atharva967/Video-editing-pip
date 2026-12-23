# hr/build_memes.py -> props/hr-memes/<short>.json : splits each reel's clip at its silences and at the meme points.
import json,subprocess,re,glob
SPEC={ # short: (insertions [(clip time cut out, clip time resumed, part)], pieces to drop)
 'r02':[(5.0,10.9,dict(meme='gajab-bezzati',cuts=[[.6,2.4]],caps=[dict(t0=.6,t1=2.4,text='Gajab bezzati hai yaar 💀')],pos='58% 50%'))],
 'r07':[(9.6,11.6,dict(meme='shabash-beta',cuts=[[.2,3.25]],caps=[dict(t0=.3,t1=1.5,text='Shabash beta!'),dict(t0=1.5,t1=3.3,text='Bahut badhiya!')]))],
 'r09':[(19.25,19.25,dict(meme='samjhre-o',cuts=[[.15,1.1],[1.75,2.8]],caps=[dict(t0=.3,t1=1.1,text='Samjhre o? 👉'),dict(t0=1.85,t1=2.8,text='Samjhre o?!')],pos='78% 50%'))],
 'r10':[(48.0,48.75,dict(meme='ias-ghoshit',cuts=[[.12,.95],[1.45,3.45]],caps=[dict(t0=.12,t1=.95,text='Kya baat hai!'),dict(t0=1.45,t1=3.45,text='Isko abhi IAS ghoshit kar do! 🫡')],pos='22% 50%'))],
 'r12':[(18.0,20.4,dict(card='One moment later…',sub='(it was 10 minutes)',dur=2.0)),(47.0,48.5,dict(card='One moment later…',sub='(okay, 14 minutes)',dur=2.0))],
 'r15':[(37.75,37.75,dict(meme='kehna-kya-chahte-ho',cuts=[[.95,2.58]],caps=[dict(t0=.95,t1=2.6,text='Kehna kya chahte ho?! 😤')],pos='82% 50%'))],
 'r17':[(40.6,44.1,dict(meme='fraud',cuts=[[.3,4.4]],caps=[dict(t0=.35,t1=1.85,text='Arey saala! 😳'),dict(t0=2.4,t1=4.4,text='Ye alag hi fraud chal raha hai')],pos='58% 30%'))],
 'r21':[(25.95,25.95,dict(meme='jazbaat',cuts=[[.45,3.95]],caps=[dict(t0=.45,t1=2.05,text='Waqt badal diya!'),dict(t0=2.05,t1=3.05,text='Jazbaat badal diye! 😭'),dict(t0=3.05,t1=4,text='Zindagi badal di!')],pos='70% 50%'))],
 'r20':[]}
for s,ins in SPEC.items():
    f=glob.glob(f'public/hr/clips/{s}-*.mp4')[0]; p=json.load(open(f.replace('public/hr/clips','props/hr').replace('.mp4','.json')))  # clip decides which props file
    D=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout); D=min(D,p['dur'])
    drop=[(a,b) for a,b,_ in ins if b>a]
    if s!='r20':
        e=subprocess.run(['ffmpeg','-nostats','-i',f,'-af','silencedetect=-40dB:d=1.2','-f','null','-'],capture_output=True,text=True).stderr
        for a,b in zip(re.findall(r'silence_start: ([\d.-]+)',e),re.findall(r'silence_end: ([\d.]+)',e)):
            a,b=float(a),float(b); a=0 if a<.3 else a+.3; b-=.25
            if b-a>.4 and not any(x<b and a<y for x,y in drop): drop.append((a,b))
    ev=sorted([(a,b,None) for a,b in drop if (a,b) not in [(x,y) for x,y,_ in ins]]+ins,key=lambda x:x[0]); at=0; parts=[]
    for a,b,m in ev:
        if a-at>.1: parts.append(dict(clip=[round(at,2),round(a,2)]))
        if m: parts.append(m)
        at=b
    if D-at>.1: parts.append(dict(clip=[round(at,2),round(D,2)]))
    p['parts']=parts; p['captions']=[c for c in p['captions'] if 'later…' not in c['text']]; p.pop('dur')
    if s=='r20': p['musicVol']=0; p['clipVol']=1
    if s=='r21':
        for c in p['captions']:
            if 'HR mode' in c['text']: c['t1']=26.0
            if 'It was just' in c['text']: c['t0']=26.0
    json.dump(p,open(f'props/hr-memes/{s}.json','w'),indent=1,ensure_ascii=False); L=sum(q['clip'][1]-q['clip'][0] if 'clip' in q else q.get('dur') or sum(y-x for x,y in q['cuts']) for q in parts)
    print(s,round(L+1.6,1),[q.get('clip') or q.get('meme') or 'CARD' for q in parts])
