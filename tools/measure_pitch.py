import subprocess, numpy as np, sys, os, math
d=sys.argv[1]
SEMI={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
# 使い方: python3 tools/measure_pitch.py samples/piano
# 各サンプルの基本周波数をFFTで測り、平均律(A4=440Hz)からのずれをセントで出す。
# 結果は js/audio.js の SAMPLES の cents に転記している（C2以上を補正に使う）。
def midi(name):
    l=name[0]; acc=1 if name[1] in '#s' else 0; octv=int(name[1+acc:].split('v')[0].split('.')[0])
    return 12*(octv+1)+SEMI[l]+acc
def f0(path, expect):
    raw=subprocess.run(['ffmpeg','-v','quiet','-i',path,'-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(raw,dtype=np.float32)
    seg=x[int(0.15*44100):int(0.15*44100)+16384]*np.hanning(16384)
    N=1<<20
    sp=np.abs(np.fft.rfft(seg,N))
    freqs=np.fft.rfftfreq(N,1/44100)
    # search near expected fundamental +- 1 semitone (harmonic product spectrum would be better, but expect-guided ok)
    lo,hi=expect*2**(-1/12),expect*2**(1/12)
    m=(freqs>lo)&(freqs<hi)
    # also check harmonic 2,3 for low notes
    best=None
    for h in (1,2,3,4):
        mm=(freqs>lo*h)&(freqs<hi*h)
        i=np.argmax(sp*mm); 
        if best is None or sp[i]>best[1]: best=(freqs[i]/h,sp[i],h)
    return best
worst=0
for fn in sorted(f for f in os.listdir(d) if f.endswith('.mp3')):
    m=midi(fn); exp=440*2**((m-69)/12)
    f,_,h=f0(os.path.join(d,fn),exp)
    cents=1200*math.log2(f/exp); worst=max(worst,abs(cents))
    print(f"{fn:12s} midi{m:4d} exp{exp:9.2f} got{f:9.2f} (h{h}) {cents:+6.1f}c")
print('worst cents',round(worst,1))
