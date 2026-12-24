# hr/build_memes_v2.py -> props/hr-memes/<short>v2.json : second round, short cuts that end on the meme (user's notes, 24 Dec)
import json
P='props/hr-memes/'; load=lambda s:json.load(open(f'{P}{s}.json')); meme=lambda p,i=0:[q for q in p['parts'] if 'meme' in q][i]
def save(s,p,parts,**k):
    p.update(parts=parts,**k); json.dump(p,open(f'{P}{s}v2.json','w'),indent=1,ensure_ascii=False)
    print(s,round(1.6+sum(q['clip'][1]-q['clip'][0] if 'clip' in q else sum(b-a for a,b in q['cuts']) for q in parts),1))
C=lambda a,b,**k:dict(clip=[a,b],**k)
p=load('r01'); save('r01',p,p['parts'][:3])
p=load('r02'); save('r02',p,[C(1.56,6.8),C(10.9,19.66),meme(p)])   # meme lands at 14 s
p=load('r07'); save('r07',p,[C(0,9.6),meme(p)],id='r07-room-to-washroom-clean')
p=load('r10'); m=meme(p)
for c in p['captions']:
    if 'So many people' in c['text']: c['t1']=33.9
save('r10',p,[C(1.65,33.9),m],id='r10-5km-gta6-clean')                 # meme lands at 32 s
L=lambda a,b:dict(meme='later-cards',cuts=[[a,b]],caps=[],plain=True)
p=load('r12'); p['captions']=[c for c in p['captions']]
save('r12',p,[C(0,4.12),C(6.14,18.0),L(0,1.97),C(20.4,31.2),L(8.86,10.27),C(31.5,38.85),L(10.33,11.87),C(38.85,47.0),L(14.13,16.5),C(48.5,54.0)])
p=load('r15'); m=meme(p)
for c in p['captions']:
    if 'French' in c['text'] and c['t0']<14: c['t1']=13.45
save('r15',p,[C(0,13.45),m,C(13.86,16.92,still=14.26)])
p=load('r17'); save('r17',p,[C(33.0,40.55),meme(p)])
p=load('r20'); save('r20',p,p['parts'],music='Monkeys_Spinning_Monkeys',musicVol=.32,clipVol=1)
# reel 17, second request: the ORIGINAL reel minus 18-28 s, meme in the pause at 32.5 s (original time), rest kept
p=load('r17'); m=meme(p); save('r17orig',p,[C(0,17.95),C(27.85,32.5),m,C(32.9,50.5)])
