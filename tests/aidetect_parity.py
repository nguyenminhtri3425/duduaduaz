"""So khớp bản JS với bản tham chiếu numpy/scipy (đúng các bước của lofcz/ai-music-detector)."""
import numpy as np, json, subprocess, sys
from scipy.ndimage import minimum_filter1d
SR, NFFT = 16000, 8192
import base64, pathlib, tempfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
TMP = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()
w = np.frombuffer(base64.b64decode((ROOT / 'third_party/ai-music-detector/weights.b64').read_text()), dtype='<f4').astype(np.float64)
b = float((ROOT / 'third_party/ai-music-detector/bias.txt').read_text())
def ref(x):
    pad = NFFT // 2; xp = np.pad(x, pad, mode='reflect'); hop = NFFT // 2
    win = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(NFFT) / NFFT)
    n = 1 + (len(xp) - NFFT) // hop
    fr = np.stack([xp[i*hop:i*hop+NFFT] * win for i in range(n)])
    p = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    db = 10 * np.log10(np.clip(p, 1e-10, 1e6)).mean(0)
    f = np.linspace(0, SR/2, NFFT//2+1); m = (f >= 1000) & (f <= 8000); s = db[m]
    h = np.clip(minimum_filter1d(s, size=10, mode='nearest'), -45, None)
    r = np.clip(s - h, 0, 5); fp = r / (r.max() + 1e-6)
    return fp, 1 / (1 + np.exp(-(fp @ w + b)))
rng = np.random.default_rng(1); t = np.arange(SR * 20) / SR
sig = {}
notes = sum(np.sin(2*np.pi*f0*k*t) * np.exp(-((t % 1.0) * 3)) / k**1.5 for f0 in (261.6, 329.6, 392) for k in range(1, 12))
pink = np.cumsum(rng.standard_normal(len(t))); pink = (pink - np.convolve(pink, np.ones(400)/400, 'same')) * 0.002
sig['human_like'] = (notes / np.abs(notes).max() * 0.5 + pink).astype(np.float32)
base = notes[::8] / np.abs(notes).max() * 0.5 + rng.standard_normal(len(t)//8) * 0.01
y = base.copy()
for _ in range(3):
    z = np.zeros(len(y) * 2); z[::2] = y; y = np.convolve(z, [0.25, 0.5, 0.9, 0.5, 0.25], 'same') + 0.002
sig['vocoder_like'] = y[:len(t)].astype(np.float32)
out = {}
for k, x in sig.items():
    fp, pr = ref(x.astype(np.float64)); out[k] = {'p': float(pr)}
    x.tofile(f'{TMP}/{k}.f32'); np.save(f'{TMP}/{k}_fp.npy', fp)
js = subprocess.run(['node', '-e', '''
const D=require("./src/aidetect.js"),fs=require("fs");D.load(fs.readFileSync("third_party/ai-music-detector/weights.b64","utf8"),+fs.readFileSync("third_party/ai-music-detector/bias.txt","utf8"));
const r={};for(const k of %s){const b=fs.readFileSync("%s/"+k+".f32");const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);const fp=D.fakeprint(x);r[k]={p:D.predict(fp),fp:Array.from(fp)};}
console.log(JSON.stringify(r));''' % (json.dumps(list(sig)), TMP)], capture_output=True, text=True, check=True)
jr = json.loads(js.stdout); ok = True
for k in sig:
    fp = np.load(f'{TMP}/{k}_fp.npy'); d_ = np.abs(fp - np.array(jr[k]['fp'])).max()
    print(f"{k:14s} numpy p={out[k]['p']:.4f}  js p={jr[k]['p']:.4f}  max|Δfakeprint|={d_:.2e}")
    ok &= abs(out[k]['p'] - jr[k]['p']) < 1e-3 and d_ < 1e-3
print('KHỚP' if ok else 'LỆCH'); sys.exit(0 if ok else 1)
