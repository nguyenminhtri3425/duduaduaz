/* Phát hiện nhạc do AI tạo (Suno ≤ v5, Udio ≤ v1.5) bằng "fakeprint" phổ tần.
   Chuyển sang JavaScript từ lofcz/ai-music-detector (MIT), dựa trên bài báo
   "A Fourier Explanation of AI-Music Artifacts" (Afchar và cộng sự, ISMIR 2025).
   Đầu vào: mẫu âm thanh mono 16 kHz (Float32Array). Không gửi dữ liệu đi đâu cả. */
(function (root) {
  const SR = 16000, NFFT = 8192, HOP = NFFT / 2, FMIN = 1000, FMAX = 8000, HULL = 10, MAX_DB = 5, MIN_DB = -45, MAX_SEC = 300;
  const K0 = Math.ceil(FMIN * NFFT / SR), K1 = Math.floor(FMAX * NFFT / SR); // 512..4096 → 3585 bin
  let W = null, B = 0;
  function load(b64, bias) {
    const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    W = new Float32Array(u8.buffer); B = bias;
  }
  // FFT thực bằng FFT phức radix-2 tại chỗ
  const N = NFFT, LOG = Math.log2(N), rev = new Uint32Array(N), cosT = new Float64Array(N / 2), sinT = new Float64Array(N / 2);
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < LOG; b++) r |= ((i >> b) & 1) << (LOG - 1 - b); rev[i] = r; }
  for (let i = 0; i < N / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / N); sinT[i] = -Math.sin(2 * Math.PI * i / N); }
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); // Hann tuần hoàn như torch
  function fft(re, im) {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= N; size <<= 1) { const half = size >> 1, step = N / size;
      for (let s = 0; s < N; s += size) for (let k = 0; k < half; k++) { const c = cosT[k * step], sn = sinT[k * step], a = s + k, b = a + half;
        const tr = re[b] * c - im[b] * sn, ti = re[b] * sn + im[b] * c; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
  }
  function fakeprint(x) {
    if (x.length > MAX_SEC * SR) x = x.subarray(0, MAX_SEC * SR);
    const pad = NFFT / 2, L = x.length; // center=True, đệm phản xạ
    const at = i => { if (i < 0) i = -i; if (i >= L) i = 2 * (L - 1) - i; return x[Math.min(Math.max(i, 0), L - 1)]; };
    const frames = 1 + Math.floor(L / HOP), nb = K1 - K0 + 1, acc = new Float64Array(nb), re = new Float64Array(N), im = new Float64Array(N);
    for (let f = 0; f < frames; f++) { const st = f * HOP - pad;
      for (let i = 0; i < N; i++) { const j = st + i; re[i] = (j >= 0 && j < L ? x[j] : at(j)) * win[i]; im[i] = 0; }
      fft(re, im);
      for (let k = K0; k <= K1; k++) { let p = re[k] * re[k] + im[k] * im[k]; p = Math.min(Math.max(p, 1e-10), 1e6); acc[k - K0] += 10 * Math.log10(p); } }
    const spec = acc.map(v => v / frames), out = new Float32Array(nb); let mx = 0;
    for (let i = 0; i < nb; i++) { let h = Infinity; for (let j = i - HULL / 2; j < i + HULL / 2; j++) h = Math.min(h, spec[Math.min(Math.max(j, 0), nb - 1)]);
      h = Math.max(h, MIN_DB); const r = Math.min(Math.max(spec[i] - h, 0), MAX_DB); out[i] = r; if (r > mx) mx = r; }
    for (let i = 0; i < nb; i++) out[i] /= (mx + 1e-6);
    return out;
  }
  function predict(fp) { let z = B; for (let i = 0; i < fp.length; i++) z += fp[i] * W[i]; return 1 / (1 + Math.exp(-z)); }
  const api = { SR, load, fakeprint, predict, analyze: x => predict(fakeprint(x)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AiDetect = api;
})(this);
