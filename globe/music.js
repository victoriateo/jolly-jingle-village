/* The band: a slow swing on "Jingle Bells" (J. L. Pierpont, 1857),
   sixteen bars of chorus and then sixteen of verse ("Dashing through the snow").
   Everything is synthesised here, sample by sample. The same file runs as a
   plain script (for the note lists that drive the animation) and as a Web
   Worker (to render each part into one seamless loop). */
(root => {
  const BPM = 108, BEATS = 128, VERSE = 64, SPB = 60 / BPM, SR = 44100;
  const N = Math.round(BEATS * SPB * SR);
  // Off-beats land late: that is the swing.
  const swing = b => { const w = Math.floor(b + 1e-6), f = b - w; return w + (Math.abs(f - .5) < .01 ? .64 : f); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  // ---------- The arrangement. Notes are [beat, length, midi, velocity]. ----------
  const later = notes => notes.map(([b, ...n]) => [b + VERSE, ...n]); // the verse is written from its own beat 0
  const sax = [
    [0,.85,69],[1,.85,69],[2,1.7,69], [4,.85,69],[5,.85,69],[6,1.7,69],
    [8,.9,69],[9,.95,72],[10,1.45,65],[11.5,.5,67], [12,3,69],
    [16,.85,70],[17,.85,70],[18,1.4,70],[19.5,.5,70], [20,.9,70],[21,.9,69],[22,.85,69],[23,.45,69],[23.5,.45,69],
    [24,.95,69],[25,.9,67],[26,.95,67],[27,.95,69], [28,1.9,67],[30,1.8,72],
    [32,.6,69],[33,.6,69],[34,1.35,69], [35.5,1.1,69],[37,.7,69],[38,1.7,69],
    [40,.9,69],[41,.95,72],[42,1.45,65],[43.5,.5,67], [44,2.7,69],
    [48,.8,70],[49,.8,70],[50,1.4,70],[51.5,.5,70], [52,.9,70],[53,.9,69],[54,.85,69],[55,.45,69],[55.5,.5,69],
    [56,.95,72],[57,.9,72],[58,.95,70],[59,.95,67], [60,3.1,65],
    ...later([
      [0,.9,60],[1,.9,69],[2,.9,67],[3,.95,65], [4,2.6,60],[7,.45,60],[7.5,.45,60],
      [8,.9,60],[9,.9,69],[10,.9,67],[11,.95,65], [12,3,62],
      [16,.9,62],[17,.9,70],[18,.9,69],[19,.95,67], [20,3,64],
      [24,.9,72],[25,.9,72],[26,.9,70],[27,.95,67], [28,3,69],
      [32,.9,60],[33,.9,69],[34,.9,67],[35,.95,65], [36,2.6,60],[39,.45,60],[39.5,.45,60],
      [40,.9,60],[41,.9,69],[42,.9,67],[43,.95,65], [44,2.6,62],[47,.8,62],
      [48,.9,62],[49,.9,70],[50,.9,69],[51,.95,67], [52,.85,72],[53,.85,72],[54,.85,72],[55,.85,72],
      [56,.95,74],[57,.95,72],[58,.95,70],[59,.95,67], [60,2.8,65]])
  ].map(n => [...n, n[1] > 1.2 ? .95 : .8]);

  const V = { F:[57,60,62,67], Gm:[58,62,65,69], C:[58,62,64,67], Am:[55,60,64,67], Dm:[57,60,64,65],
    Cm:[58,62,63,67], F7:[57,62,63,67], Bb:[55,60,62,65], D7:[60,63,66,69], G7:[53,57,59,64], Cs:[58,60,62,65] };
  const changes = ('F F Gm C Am Dm Cm F7 Bb Bb F D7 G7 G7 Gm C F F Gm C Am Dm Cm F7 Bb Bb F D7 Gm C F Cs ' +
    'F F Am Dm F F7 Bb Bb Gm Gm C C Gm C F Dm F F Am Dm F F7 Bb D7 Gm Gm Am Dm Gm C F Cs').split(' ');
  const comp = [[0,1.5],[1,2.5],[0,1.5,3],[1,2,3.5],[1.5,3],[1,2],[0,1.5,3],[0,2],
                [1.5,3],[0,1.5],[1,2.5],[0,2,3.5],[1.5,3],[1,2,3.5],[1.5,3],[0],
                [0,2],[1.5,2.5],[0,2],[1,2.5,3.5],[0,2],[1.5,3],[0,2],[1.5,3],
                [0,2],[1.5,2.5],[0,2],[1,2.5],[0,1.5,3],[1,2,3],[0,1.5,3],[0]];
  const piano = [];
  comp.forEach((hits, bar) => hits.forEach((h, i) => {
    const push = h % 1 ? .5 : 0, ch = V[changes[Math.floor((bar * 4 + h + push) / 2) % 64]];
    const len = h % 1 ? 1.2 : (i === hits.length - 1 ? 1.1 : .7);
    ch.forEach((m, k) => piano.push([bar * 4 + h, len, m, .52 + (k === 3 ? .16 : 0) + (h % 1 ? .08 : 0)]));
  }));
  piano.push([30.5,.5,76,.6],[31,.5,74,.6],[31.5,.6,70,.55],[61.5,.5,72,.6],[62,.5,74,.6],[62.5,.5,77,.68],[63,.9,79,.7],
    ...later([[14.5,.5,77,.55],[15,.5,74,.55],[15.5,.6,70,.5],[29.5,.5,76,.55],[30,.5,77,.55],[30.5,.5,81,.6],[31,.8,84,.62],[61.5,.5,77,.6],[62,.5,79,.6],[62.5,.5,81,.65],[63,.9,84,.7]]));
  piano.sort((a, b) => a[0] - b[0]);

  const bass = [41,40,38,36, 31,34,36,40, 45,40,38,41, 36,39,41,45, 46,45,43,41, 45,41,38,42, 43,41,40,38, 43,38,36,40,
    41,36,38,40, 43,34,36,40, 45,43,38,37, 36,43,41,45, 46,43,41,38, 36,41,38,42, 43,38,36,40, 41,45,43,36,
    41,36,41,43, 45,40,38,40, 41,36,39,45, 46,41,38,42, 43,38,43,41, 40,36,40,42, 43,38,36,40, 41,45,38,40,
    41,43,45,46, 45,40,38,40, 41,36,39,45, 46,41,38,42, 43,38,43,44, 45,40,38,42, 43,38,36,40, 41,45,43,36]
    .map((m, i) => [i, .95, m, i % 4 === 0 ? .95 : .8]);
  [7,15,23,31,47,55,71,79,87,95,111,119].forEach(b => bass.push([b + .5, .3, bass[b][2], .45]));
  bass.sort((a, b) => a[0] - b[0]);

  const vibes = [[0,2,84],[2.5,1.5,81],[4,2,82],[6,2,79],[8,2,79],[10,2,77],[13.5,.5,75],[14,.5,77],[14.5,.5,79],[15,.5,81],[15.5,.5,84],
    [16,2.5,86],[18.5,2,84],[21,1.5,84],[22.5,.5,78],[23,1,75],[24,1.5,83],[25.5,1,81],[26.5,1.5,79],[28,1.5,82],[29.5,.5,77],[30,2,76],
    [33.5,.5,81],[34,.5,84],[34.5,1,86],[35.5,.5,88],[36,2,86],[38,1.5,82],[39.5,.5,81],[40,1.5,79],[41.5,.5,84],[42,2.5,81],
    [45.5,.5,82],[46,.5,81],[46.5,.5,79],[47,.5,77],[47.5,.5,75],[48,1.5,74],[49.5,1,77],[50.5,2,82],[52.5,1,81],[53.5,.5,84],[54,1,81],[55,1,78],
    [56,1.5,82],[57.5,.5,86],[58,1,88],[59,1,84],[60,.5,81],[60.5,.5,84],[61,3,89],
    ...later([[2.5,1.5,81],[5,.5,79],[5.5,.5,81],[6,2,84],[10.5,1.5,75],[13,.5,77],[13.5,.5,79],[14,.5,81],[14.5,1.5,82],[18,2,82],[21,.5,79],[21.5,.5,82],[22,.5,84],[22.5,1.5,88],
      [26,1.5,82],[29,.5,81],[29.5,.5,84],[30,.5,86],[30.5,1.5,89],[34.5,1.5,81],[37,.5,79],[37.5,.5,81],[38,1.5,77],[42,2,87],[45,.5,86],[45.5,.5,82],[46,1,81],[47,1,78],
      [48,2,79],[50,2,82],[52,1,84],[53,1,88],[54,1,86],[55,1,81],[56,1.5,82],[58,1.5,88],[60,.5,84],[60.5,.5,81],[61,3,77]])].map(n => [...n, .7]);

  const bells = [77,74,72,69,70,72,74,72,77,74,72,69,70,72,74,77,
    72,76,72,74,74,76,74,72, 72,76,72,74,70,72,74,72].map((m, i) => [i * 4, 4, m, .9]);
  bells.push([30,2,72,.55],[31,2,76,.55],[62,2,72,.6], ...later([[30,2,77,.55],[62,2,72,.55]]));
  bells.sort((a, b) => a[0] - b[0]);

  const drums = Array.from({ length: BEATS }, (_, b) => [b, 1, b % 2 ? 1 : 0, b % 2 ? 1 : .6]);
  const parts = { drums, sax, piano, bass, vibes, bells };
  for (const p in parts) parts[p].forEach(n => { n.push(swing(n[0]) * SPB); });   // n[4] = seconds

  // ---------- Synthesis ----------
  const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 2147483648 - 1);
  // State-variable filter: returns [low, band, high] through the closure.
  const svf = (f, q) => { const g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR), k = 1 / q, a = 1 / (1 + g * (g + k)); let s1 = 0, s2 = 0;
    return (x, o) => { const v3 = x - s2, v1 = a * s1 + g * a * v3, v2 = s2 + g * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; return o === 0 ? v2 : o === 1 ? v1 : x - k * v1 - v2; }; };
  const put = (out, t, len, fn) => { const i0 = Math.round(t * SR), n = Math.round(len * SR), L = out.length;
    for (let i = 0; i < n; i++) out[(i0 + i + L) % L] += fn(i, i / SR); };
  // A decaying partial as a rotating phasor: two multiplies per sample.
  const ring = (out, t, f, amp, decay, len, attack = .002) => { if (f > SR * .45) return;
    const w = 2 * Math.PI * f / SR, r = Math.exp(-1 / (decay * SR)), c = 2 * r * Math.cos(w), rr = r * r, at = attack * SR;
    let y1 = 0, y2 = -Math.sin(w) / r; const n = len * SR | 0, rel = .03 * SR;
    put(out, t, len, i => { const y = c * y1 - rr * y2; y2 = y1; y1 = y; return y * amp * Math.min(1, i / at) * Math.min(1, (n - i) / rel); }); };

  // A small jazz kit: every piece is struck, with short, pitched, woody or metallic hits.
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const hit = {
    kick: (o, t, v) => { let ph = 0; put(o, t, .32, (i, s) => { ph += 2 * Math.PI * (52 + 90 * Math.exp(-s * 45)) / SR; return (Math.sin(ph) * Math.exp(-s * 12) + .25 * Math.sin(ph * 2.1) * Math.exp(-s * 40)) * v * Math.min(1, s * 900); }); },
    snare: (o, t, v, r) => { const f = svf(2700, .8), h = svf(700, .7); let ph = 0; put(o, t, .22, (i, s) => { ph += 2 * Math.PI * (188 + 40 * Math.exp(-s * 60)) / SR;
      return v * Math.min(1, s * 2500) * ((Math.sin(ph) * .75 + .4 * Math.sin(ph * 1.62)) * Math.exp(-s * 27) + h(f(r(), 1), 2) * .62 * (Math.exp(-s * 34) + .25 * Math.exp(-s * 15))); }); },
    tom: (o, t, v, f) => { let ph = 0; put(o, t, .5, (i, s) => { ph += 2 * Math.PI * f * (1 + .5 * Math.exp(-s * 32)) / SR; return (Math.sin(ph) * Math.exp(-s * 8.5) + .3 * Math.sin(ph * 1.59) * Math.exp(-s * 22)) * v * Math.min(1, s * 900) * Math.min(1, (.5 - s) * 20); }); },
    // Hi-hat: filtered noise only. No tuned partials, so nothing rings like a bell, and short enough not to swish.
    hat: (o, t, v, r, open = 0) => { const f = svf(6800, .7), g = svf(6800, .7), d = open ? 30 : 75; put(o, t, open ? .16 : .07, (i, s) => g(f(r(), 2), 2) * v * Math.exp(-s * d) * Math.min(1, s * 3000)); },
    sleigh: (o, t, v, r) => { for (let k = 0; k < 9; k++) ring(o, t + Math.abs(r()) * .035, 3300 + Math.abs(r()) * 5600, v * (.4 + .6 * Math.abs(r())), .035 + .05 * Math.abs(r()), .3, .001); },
    crash: (o, t, v, r) => { const f = svf(4200, .6); put(o, t, .9, (i, s) => f(r(), 2) * v * .5 * Math.exp(-s * 6.5) * Math.min(1, s * 900) * Math.min(1, (.9 - s) * 10)); }
  };

  const make = {
    drums(o) { const r = rng(7), at = b => swing(b) * SPB;
      for (let b = 0; b < BEATS; b++) { const t = b * SPB, back = b % 2, bar = b >> 2, fillBar = bar % 4 === 3 && b % 4 >= 2;
        hit.kick(o, t, b % 4 === 0 ? .95 : b % 4 === 2 ? .62 : .24);
        if (b % 8 === 5) hit.kick(o, at(b + .5), .5);
        hit.hat(o, t, back ? .3 : .2, r); if (back) hit.hat(o, at(b + .5), .17, r); if (b % 16 === 13) hit.hat(o, at(b + .5), .2, r, 1);
        if (back && !fillBar) hit.snare(o, t, .5, r);
        if (b % 8 === 6) hit.snare(o, at(b + .5), .17, r); }
      // Every fourth bar: a triplet run down the drums into the next phrase
      for (let b = 14; b < BEATS; b += 16) [[0, 0], [1/3, 0], [2/3, 170], [1, 170], [4/3, 128], [5/3, 98]].forEach(([f, pitch], k) => pitch ? hit.tom(o, (b + f) * SPB, .42 + k * .04, pitch) : hit.snare(o, (b + f) * SPB, .3 + k * .1, r)); },

    bass(o) { const r = rng(3);
      for (const [b, d, m, v, t] of bass) { const f = hz(m), len = Math.min(d * SPB + .1, .62), n = len * SR | 0;
        // Plucked string (Karplus-Strong) with a rounded pluck, plus a sine for the wooden body.
        const P = SR / f - .5, D = Math.floor(P), fr = P - D, buf = new Float32Array(D + 2), lp = svf(620, .7), body = svf(190, 1.2);
        for (let i = 0; i < buf.length; i++) buf[i] = lp(r(), 0) * 2.2 + (i < D * .22 ? .5 : -.14);
        let p = 0, last = 0; const Z = buf.length;
        put(o, t + .006, len, (i, s) => { const a = buf[p], q = buf[(p + 1) % Z], x = a * (1 - fr) + q * fr, y = .5 * (x + last) * .9965; last = x;
          buf[(p + D + 1) % Z] = y; p = (p + 1) % Z;
          const e = Math.min(1, (n - i) / (.05 * SR)) * Math.min(1, s * 260);
          return e * v * (y * .75 + body(y, 1) * .5 + .34 * Math.sin(2 * Math.PI * f * s) * Math.exp(-s * 2.4) + .13 * Math.sin(4 * Math.PI * f * s) * Math.exp(-s * 4)); });
      } },

    piano(o) { const r = rng(5);
      for (const [b, d, m, v, t] of piano) { const f = hz(m), at = t + Math.abs(r()) * .012, len = d * SPB + .22;
        for (let h = 1; h <= 14; h++) { const fh = f * h * Math.sqrt(1 + .0004 * h * h); if (fh > 9000) break;
          const a = v * .3 * h ** -1.15 * Math.exp(-h * .2 * (1.25 - v)) * (h % 7 ? 1 : .25), dec = 1.5 * (220 / f) ** .4 / (1 + h * .32);
          ring(o, at, fh * .99975, a * .6, dec, len); ring(o, at, fh * 1.0003, a * .5, dec * 1.5, len); }
        const k = svf(1100, 1); put(o, at, .03, (i, s) => k(r(), 1) * v * .05 * Math.exp(-s * 130)); } },

    vibes(o) { for (const [b, d, m, v, t] of vibes) { const f = hz(m), len = Math.min(d * SPB + 1.1, 3), i0 = t;
        const tmp = new Float32Array(len * SR + 2 | 0);
        ring(tmp, 0, f, v * .5, 1.5, len, .003); ring(tmp, 0, f * 3.984, v * .11, .35, Math.min(len, 1.4), .001); ring(tmp, 0, f * 9.9, v * .035, .06, .3, .001);
        put(o, t, len, (i) => tmp[i] * (.78 + .22 * Math.sin(2 * Math.PI * 5.0625 * (i0 + i / SR)))); } },

    bells(o) { const r = rng(11);
      for (const [b, d, m, v, t] of bells) { const f = hz(m);
        [[.5,.22,3],[1,.5,2.6],[2,.34,1.7],[2.99,.2,1.1],[4.17,.13,.7],[5.43,.08,.42],[6.8,.05,.26]].forEach(([k, a, dec]) => { ring(o, t, f * k, v * a * .4, dec, 4.2, .002); ring(o, t, f * k * 1.0016, v * a * .22, dec, 4.2, .002); }); }
      for (let b = 0; b < BEATS; b++) { hit.sleigh(o, b * SPB, b % 2 ? .05 : .028, r); if (b % 2) hit.sleigh(o, swing(b + .5) * SPB, .02, r); } },

    // Tenor sax, an octave under the written line. One continuous breath: pitch and air pressure are
    // drawn across the whole tune first, so notes lean into each other the way a player slurs them.
    sax(o) { const r = rng(9), B = 32, K = Math.ceil(N / B) + 2, semi = new Float32Array(K), air = new Float32Array(K), tongue = new Float32Array(K), shake = new Float32Array(K);
      const line = sax.map(([b, d, m, v, t]) => ({ s: t + .022 + r() * .008, e: t + .022 + d * SPB, m: m - 12, v, long: d > 1.2 }));
      line.forEach((n, i) => { const q = line[i + 1]; n.tied = q && q.s - n.e < .09; if (n.tied) n.e = q.s; });
      let i = 0, drift = 0, lvl = 0, base = line[0].m;
      for (let k = 0; k < K; k++) { const t = k * B / SR; while (i < line.length - 1 && t >= line[i + 1].s) i++;
        const n = line[i], p = line[i - 1], x = t - n.s, L = n.e - n.s, slur = p && p.tied && p.m !== n.m; drift += r() * .008 - drift * .02; let a = 0;
        if (x >= 0 && x < L) { base = n.m + (slur ? (p.m - n.m) * Math.exp(-x * 62) : (n.long ? -1.5 : -.5) * Math.exp(-x * (n.long ? 13 : 30)));
          const vib = n.long ? clamp01((x - .28) * 1.9) : 0, w = Math.sin(2 * Math.PI * 4.9 * x); base += vib * .27 * w; shake[k] = vib * w;
          a = n.v * (slur ? .82 + .18 * clamp01(x * 9) : .35 + .65 * clamp01(x / .035)) * (n.long ? .84 + .2 * Math.sin(Math.PI * clamp01(x / L * 1.15)) : 1 - .22 * x / L);
          if (!n.tied) { const u = clamp01((L - x) / .11); a *= u; if (n.long) base -= .9 * (1 - u) ** 2; } else if (line[i + 1].m === n.m) a *= .22 + .78 * clamp01((L - x) / .03);
          tongue[k] = slur ? 0 : Math.exp(-x * 42) * n.v; }
        lvl += (a - lvl) * .16; semi[k] = base + drift; air[k] = lvl; }
      const H = 34, amp = new Float32Array(H + 1), step = new Float32Array(H + 1), wob = Array.from({ length: H + 1 }, () => Math.abs(r()) * 6), COS = new Float32Array(4097); for (let j = 0; j < 4097; j++) COS[j] = Math.cos(2 * Math.PI * j / 4096);
      // The horn's body: broad peaks near 550, 1200 and 2600 Hz
      const peak = (f, c, w) => Math.exp(-(((f - c) / w) ** 2)), body = f => .3 + peak(f, 560, 300) + .85 * peak(f, 1200, 420) + .42 * peak(f, 2650, 650) + .16 * peak(f, 3900, 600);
      const b1 = svf(1500, .8), b2 = svf(4300, .7), dc = svf(95, .7); let ph = 0;
      for (let k = 0; k < K - 1; k++) { const f = hz(semi[k]), p = air[k], t = k * B / SR, sl = (5.4 - 3.7 * Math.min(1, p) - .5 * shake[k] - 1.1 * tongue[k]) * (f / 200) ** .8;
        for (let h = 1; h <= H; h++) { const fh = f * h, a = p < .003 || fh > 10000 ? 0 : body(fh) * 10 ** (-(h - 1) * sl / 20) * p * (1 + .07 * shake[k]) * (1 + .09 * Math.sin(t * (2.1 + h * .37) + wob[h])); step[h] = (a - amp[h]) / B; }
        for (let j = 0; j < B; j++) { const n = k * B + j; if (n >= N) break; ph += f / SR; if (ph >= 1) ph -= 1; let y = 0; for (let h = 1; h <= H; h++) { amp[h] += step[h]; if (amp[h] > 1e-5) y += amp[h] * COS[(ph * h % 1) * 4096 | 0]; }
          // The reed bites a little harder one way than the other; breath rides on each cycle of it.
          const z = r(), breath = (b1(z, 1) * .8 + b2(z, 1) * .5) * (p * .05 + tongue[k] * .16) * (.55 + .45 * COS[ph * 4096 | 0]); y *= .55; o[n] += dc(Math.tanh(y * 1.3 + .16 * y * y) + breath, 2); } } }
  };

  const loud = { drums: .072, sax: .1, piano: .07, bass: .1, vibes: .05, bells: .048 };
  function render(name) { const o = new Float32Array(N); make[name](o); let mean = 0, sq = 0;
    for (let i = 0; i < N; i++) mean += o[i]; mean /= N; for (let i = 0; i < N; i++) { o[i] -= mean; sq += o[i] * o[i]; }
    const g = loud[name] / Math.sqrt(sq / N); for (let i = 0; i < N; i++) o[i] = Math.tanh(o[i] * g * .9) / .9; return o; }
  // One bar of toms, cymbal and sleigh bells for when the globe is shaken.
  function fill() { const o = new Float32Array(SPB * 7 * SR | 0), r = rng(21);
    for (let k = 0; k < 12; k++) k < 5 ? hit.snare(o, k / 3 * SPB, .16 + .04 * k, r) : hit.tom(o, k / 3 * SPB, .34 + .015 * k, [175, 150, 128, 98][Math.min(3, (k - 5) >> 1)]);
    for (let k = 0; k < 16; k++) hit.sleigh(o, k / 4 * SPB, .035 + .003 * k, r);
    hit.crash(o, SPB * 4, .45, r); hit.kick(o, SPB * 4, .7); return o; }

  // ---------- The overture: an original music-box waltz for the opening story ----------
  // Sixteen slow bars in F, the same key as the band, so the two can overlap for a moment. Written for this page.
  const WALTZ = 60 / 74, BARS = 16, IN = Math.round(BARS * 3 * WALTZ * SR);
  const tune = [[0,81],[1,84],[2,88], [3,86],[4.5,84],[5,81], [6,79],[7,81],[8,86], [9,85],[10.5,82],[11,79],
    [12,84],[13,81],[14,77], [15,80],[16.5,84], [18,82],[19,81],[20,79], [21,79],[22,82],[23,86],
    [24,88],[25,84],[26,91], [27,88],[28.5,84],[29,79], [30,86],[31,89],[32,93], [33,91],[34,89],[35,85],
    [36,84],[37.5,88],[38,86], [39,84],[40,80],[41,77], [42,79],[43,81],[44,82], [45,86],[46.5,84]];
  // Bass note, then the chord above it
  const hush = [[41,57,60,64,67],[38,57,60,64,65],[46,57,60,62,65],[46,55,58,61,65],[45,57,60,64,65],[37,56,60,61,65],[43,57,58,62,65],[36,55,58,62,65],
    [41,57,60,64,67],[45,55,60,64,67],[46,57,60,62,65],[46,55,58,61,65],[48,57,60,64,65],[37,56,60,63,65],[43,57,58,62,65],[36,55,58,62,65]];
  const strike = (L, R, t, f, v, pan, set, len) => { for (const [k, a, d] of set) { const w = Math.min(len, d * 5 + .1); ring(L, t, f * k * .9996, v * a * Math.sqrt(1 - pan), d, w, .003); ring(R, t, f * k * 1.0004, v * a * Math.sqrt(pan), d, w, .003); } };
  const TINE = [[1,.6,1.15],[2.002,.07,.6],[3.01,.1,.34],[5.42,.045,.13],[8.9,.015,.05]], CELESTA = [[1,.6,.8],[2,.1,.45],[4.01,.07,.2]], GLASS = [[1,.5,1.5],[2.76,.12,.6],[5.4,.04,.2]];
  const pair = (d, n) => [d.subarray(0, n), d.subarray(n)];
  function level(d, rms) { let q = 0; for (const x of d) q += x * x; const g = rms / Math.sqrt(q / d.length); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * g); return d; }
  // Left channel, then right, end to end. Every tail wraps round to the start, so the loop has no seam.
  function overture() { const d = new Float32Array(IN * 2), [L, R] = pair(d, IN), r = rng(33), at = b => b * WALTZ, wave = new Float32Array(4097);
    for (let i = 0; i < 4097; i++) for (let h = 1; h < 7; h++) wave[i] += Math.sin(2 * Math.PI * h * i / 4096) * h ** -2.1;
    hush.forEach(([low, ...ch], bar) => { const t = at(bar * 3), len = at(3) + 1.5;
      // Strings, far away: two players a side, swelling into each bar and out under the next
      [low, ...ch].forEach((m, k) => [L, R].forEach((o, c) => { for (let u = 0; u < 2; u++) { const w = hz(m) * (1 + (u ? 1 : -1) * (.0011 + .0007 * c)) / SR; let ph = Math.abs(r()); const a = k ? .034 : .05;
        put(o, t, len, (i, s) => { ph += w; if (ph >= 1) ph--; const e = Math.min(1, s / 1.3, (len - s) / 1.5); return a * e * e * (3 - 2 * e) * wave[ph * 4096 | 0]; }); } }));
      // Celesta: a slow broken chord underneath
      [0, 2, 3, 1, 3, 2].forEach((k, i) => strike(L, R, at(bar * 3 + i / 2) + .012 + Math.abs(r()) * .014, hz(ch[k] + 12), .15 + (i ? 0 : .05), .62, CELESTA, 3));
      if (bar % 2 === 0) strike(L, R, t + .01, hz(ch[1] + 24), .13, .3, GLASS, 5);
      // Frost: a few pinpricks of light, high up
      for (let k = 0; k < 3; k++) strike(L, R, t + Math.abs(r()) * at(3), hz(ch[Math.abs(r()) * 4 | 0] + 36), .022 + .02 * Math.abs(r()), .5 + r() * .4, GLASS, 3); });
    tune.forEach(([b, m]) => strike(L, R, at(b) + .006 + Math.abs(r()) * .012, hz(m), .4 + (b % 3 ? 0 : .08), .44, TINE, 5));
    return level(d, .042); }
  // The globe appears: a breath of tiny bells, rising
  function shimmer() { const n = 4 * SR, d = new Float32Array(n * 2), [L, R] = pair(d, n), r = rng(51), scale = [77,81,84,86,88,91,93,96,98,100,103,105,108];
    for (let k = 0; k < 20; k++) { const u = k / 19; strike(L, R, .02 + 1.5 * u ** .85 + Math.abs(r()) * .03, hz(scale[Math.min(12, u * 12 + Math.abs(r()) * 1.4 | 0)]), .16 * Math.sin(Math.PI * (.12 + .8 * u)), .2 + .6 * u, GLASS, 2.3); }
    return level(d, .02); }

  const cook = name => name === 'fill' ? fill() : name === 'overture' ? overture() : name === 'shimmer' ? shimmer() : render(name);
  // The page plays recordings of all this (music/*.mp3, made by tools/record.mjs) and only falls back to cooking it live.
  // Each recording starts PAD samples early, with the loop's own ending, so a decoder's delay can never open a gap.
  const PAD = 8192, size = name => name === 'fill' ? SPB * 7 * SR | 0 : name === 'overture' ? IN : name === 'shimmer' ? 4 * SR : N;
  root.Music = { BPM, BEATS, SPB, SR, N, parts, cook, PAD, size };
  if (typeof document === 'undefined' && typeof importScripts === 'function')
    onmessage = e => { for (const name of e.data) { const d = cook(name); postMessage({ name, d }, [d.buffer]); } };
})(globalThis);
