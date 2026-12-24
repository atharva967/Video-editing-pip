# hr/qc_meme.py short... : length, loudness, black/frozen stretches, and a contact sheet of the finished meme reels
import subprocess,sys,json,re
for s in sys.argv[2:]:
    v=f'out/hr/{s[1:3]}-NEW.mp4' if s.endswith('v2') else f'out/hr/{s[1:]}-MEME.mp4'; p=json.load(open(f'props/hr-memes/{s}.json')); n=sum(round((q['clip'][1]-q['clip'][0])*30) if 'clip' in q else round(q['dur']*30) if 'card' in q else sum(round((y-x)*30) for x,y in q['cuts']) for q in p['parts'])+48
    e=subprocess.run(['ffmpeg','-nostats','-i',v,'-vf','scale=180:-1,blackdetect=d=0.2:pix_th=0.06,freezedetect=n=-60dB:d=1.2','-af','ebur128=peak=true,silencedetect=-50dB:d=1.5','-f','null','-'],capture_output=True,text=True).stderr
    fr=int(subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=nb_frames','-of','csv=p=0',v],capture_output=True,text=True).stdout.strip().strip(','))
    print(s,'frames',fr,'expected',n,round(fr/30,1),'s |',re.findall(r'I:\s+(-[\d.]+) LUFS',e)[-1],'LUFS peak',re.findall(r'Peak:\s+(-?[\d.]+)',e)[-1],'| black',re.findall(r'black_start:([\d.]+) black_end:([\d.]+)',e),'freeze',re.findall(r'freeze_start: ([\d.]+)',e),'silence',re.findall(r'silence_start: ([\d.]+)',e))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',v,'-vf',f'fps=16/{fr/30:.2f},scale=150:-1,tile=16x1','-frames:v','1',f'{sys.argv[1]}/qc_{s}.png'])
