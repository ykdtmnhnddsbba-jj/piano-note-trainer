"""ピアノ音源（samples/piano/*.mp3）から、音の高さ推定のテスト用の短い録音を切り出す。
24kHz モノラル、16bit。各音について「鳴りはじめ 0.1秒後」と「0.35秒後」から 2048 サンプルずつ。
使い方: python3 tools/make_pitch_fixture.py  → test/fixtures/piano-pitch.bin と .json"""
import json, subprocess, struct, sys, os
SR, N = 24000, 2048
OFFS = [0.10, 0.35]
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
names = sorted(f[:-4] for f in os.listdir(os.path.join(root, 'samples/piano')) if f.endswith('.mp3'))
idx, blob = [], bytearray()
for name in names:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(root, 'samples/piano', name + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    pcm = struct.unpack('<%dh' % (len(raw) // 2), raw)
    # 鳴りはじめ（最初に大きくなるところ）
    peak = max(abs(x) for x in pcm[:SR])
    start = next(i for i, x in enumerate(pcm) if abs(x) > peak * 0.2)
    for o in OFFS:
        s = start + int(o * SR)
        seg = pcm[s:s + N]
        if len(seg) < N: continue
        idx.append({'note': name.replace('s', '#'), 'offset': o, 'start': len(blob) // 2})
        blob += struct.pack('<%dh' % N, *seg)
open(os.path.join(root, 'test/fixtures/piano-pitch.bin'), 'wb').write(blob)
json.dump({'sampleRate': SR, 'length': N, 'items': idx}, open(os.path.join(root, 'test/fixtures/piano-pitch.json'), 'w'), indent=0)
print(len(idx), 'clips', len(blob), 'bytes')
