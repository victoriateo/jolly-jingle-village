// Records every part in globe/music.js as globe/music/<part>.mp3. Run it again after changing the music: node tools/record.mjs (needs ffmpeg)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const here = new URL('../globe/', import.meta.url);
(0, eval)(readFileSync(new URL('music.js', here), 'utf8'));
const { cook, PAD, size, SR } = globalThis.Music;
for (const name of ['overture', 'shimmer', 'piano', 'drums', 'bass', 'sax', 'vibes', 'bells', 'fill']) {
  const d = cook(name), n = size(name), k = d.length / n, once = name === 'fill' || name === 'shimmer', out = new Float32Array((n + PAD * 2) * k);
  for (let i = 0; i < n + PAD * 2; i++) for (let c = 0; c < k; c++) { const j = i - PAD; out[i * k + c] = once && (j < 0 || j >= n) ? 0 : d[c * n + (j % n + n) % n]; }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', SR, '-ac', k, '-i', '-', '-c:a', 'libmp3lame', '-b:a', k > 1 ? '128k' : '80k', new URL(`music/${name}.mp3`, here).pathname], { input: Buffer.from(out.buffer), maxBuffer: 1 << 28 });
  console.log(name, k > 1 ? 'stereo' : 'mono', (n / SR).toFixed(2) + ' s');
}
