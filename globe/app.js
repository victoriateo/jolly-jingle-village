/* Ties the band to the village: audio mixing, buttons, keys and the painted backdrop. */
{
  const M = Music, $ = id => document.getElementById(id), sky = $('sky'), say = t => { clearTimeout(chorusT); chorus = false; drift?.cancel(); drift = null; if ($('say').textContent !== t) $('say').textContent = t; };
  // Everyone is playing: the news lingers, lifts away, and the greeting rises into its place.
  let chorus = false, chorusT = 0, drift = null;
  const glide = (from, to, ms, easing) => { const y = v => still.matches ? 'none' : `translateY(${v}px)`; return $('say').animate([{ opacity: from ? 0 : 1, transform: y(from) }, { opacity: to ? 0 : 1, transform: y(to) }], { duration: ms, easing, fill: 'both' }); };
  const allIn = () => { if (chorus) return; say('All instruments have joined!'); chorus = true; chorusT = setTimeout(() => { drift = glide(0, -10, 600, 'ease-in'); chorusT = setTimeout(() => { $('say').textContent = 'Merry Christmas to you!'; drift.cancel(); drift = glide(12, 0, 1000, 'cubic-bezier(.2, .8, .3, 1)'); chorusT = setTimeout(() => { drift?.cancel(); drift = null; }, 1050); }, 640); }, 2800); };
  const TRI = 'M10 74V30L40 6L70 30V74Z', BELL = 'M10 74V32C10 20 22 26 22 16C24 8 32 5 40 5C48 5 56 8 58 16C58 26 70 20 70 32V74Z', STEP = 'M10 74V32H18V24H26V16H33V8H47V16H54V24H62V32H70V74Z', TOWER = 'M24 74V30L40 2L56 30V74Z';
  const band = [ // order on the page; level and left-right place in the mix
    { p: 'drums', name: 'Drums', c: '#8fbba0', d: TRI, g: .95, pan: -.35 }, { p: 'sax', name: 'Sax', c: '#dc5a50', d: BELL, g: .95, pan: -.12 },
    { p: 'piano', name: 'Piano', c: '#f4ddae', d: TRI, g: .85, pan: .1 }, { p: 'bass', name: 'Bass', c: '#5b9ba6', d: TRI, g: .95, pan: 0 },
    { p: 'bells', name: 'Bells', c: '#dcc7a0', d: TOWER, g: .85, pan: .25 }, { p: 'vibes', name: 'Vibes', c: '#f3bb4c', d: STEP, g: .9, pan: .4 } ];
  const by = Object.fromEntries(band.map(b => [b.p, b])); band.forEach(b => { b.on = false; b.i = 0; });
  $('band').innerHTML = band.map((b, i) => `<button type="button" id="b-${b.p}" data-p="${b.p}" aria-pressed="false" aria-keyshortcuts="${i + 1}" style="--c:${b.c};--i:${i}"><svg viewBox="0 0 80 76" aria-hidden="true">${b.p === 'piano' ? `<path class="ring" d="${b.d}"/>` : ''}<path class="wall" d="${b.d}"/><path class="cap" d="${b.d.replace(/^M(\d+) 74V/, 'M$1 ').replace(/V74Z$/, '')}"/>${b.p === 'bells' ? '<rect class="win" x="34" y="36" width="12" height="24" rx="6"/>' : '<rect class="win" x="23" y="38" width="13" height="19" rx="2"/><rect class="win" x="44" y="38" width="13" height="19" rx="2"/>'}</svg><span>${b.name}</span></button>`).join('');
  $('b-piano').insertAdjacentHTML('beforeend', '<svg id="hand" viewBox="0 0 64 82" aria-hidden="true"><circle class="ripple" cx="23" cy="9" r="8"/><g class="mitt"><path d="M17 46V10a6 6 0 0 1 12 0V34c0-7 11-7 11 0c0-6 10-5 10 1c0-5 9-4 9 2v13c0 10-6 16-15 16H32c-6 0-9-3-12-8L8 45c-4-6 3-11 7-6l2 3Z"/><path class="crease" d="M29 34v9M40 35v8M50 37v7"/><rect x="26" y="64" width="33" height="13" rx="6"/></g></svg>');

  // ---------- Backdrop: a painted night, rolling snow and frosted pines, all set out around the globe ----------
  const glints = [], still = matchMedia('(prefers-reduced-motion: reduce)'); let lane = 140;
  // The firs on the hills are the globe's own, veiled in blue with distance
  let woods = null; const veil = (src, tint) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); return c; };
  // Snow is drawn as soft swells: a shaded hollow behind each crest, light gathered along the top of it.
  const flow = (g, P) => { g.moveTo(P[0][0], P[0][1]); for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, m = (c[0] - b[0]) / 3, t0 = (c[1] - a[1]) / (c[0] - a[0] || 1), t1 = (d[1] - b[1]) / (d[0] - b[0] || 1); g.bezierCurveTo(b[0] + m, b[1] + m * t0, c[0] - m, c[1] - m * t1, c[0], c[1]); } };
  const onFlow = (P, x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const b = P[i], c = P[i + 1], u = Math.max(0, Math.min(1, (x - b[0]) / (c[0] - b[0]))); return b[1] + (c[1] - b[1]) * u * u * (3 - 2 * u); };
  function paint() { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, 2), g = sky.getContext('2d'); sky.width = w * k; sky.height = h * k; g.scale(k, k); $('stars').width = w * k; $('stars').height = h * k; $('stars').getContext('2d').scale(k, k); glints.length = 0;
    let s = 77; const r = (a = 0, b = 1) => a + (b - a) * ((s = s * 16807 % 2147483647) / 2147483647);
    const { x: X, y: Y, R } = S ? S.view() : { x: w / 2, y: h * .45, R: Math.min(w, h) * .38 }, hz = Y + R * .42;
    const d = g.createLinearGradient(0, 0, 0, hz); d.addColorStop(0, '#05235a'); d.addColorStop(.45, '#0e3a82'); d.addColorStop(.8, '#24588f'); d.addColorStop(1, '#4a7ea8'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    // The quiet halo behind the glass is its own layer, so it can travel with the globe
    $('halo').style.background = `radial-gradient(circle at ${X + 600}px ${Y + 600}px, rgba(110,170,245,.08) ${R * .55}px, rgba(140,195,255,.3) ${R}px, rgba(110,170,245,.12) ${R * 1.28}px, rgba(90,150,235,0) ${R * 1.95}px)`;
    // Stars keep their distance: each takes the emptiest of several random spots. They are drawn live, in night().
    const scatter = (n, tries, y0, y1) => { const out = []; for (let i = 0; i < n; i++) { let best, far = -1; for (let k = 0; k < tries; k++) { const x = r(12, w - 12), y = r(y0, y1), d = out.reduce((m, p) => Math.min(m, (p[0] - x) ** 2 + (p[1] - y) ** 2), 1e9); if (d > far) { far = d; best = [x, y]; } } out.push(best); } return out; };
    scatter(Math.min(320, w * h / 4800 | 0), 5, 8, hz - R * .2).forEach(([x, y]) => glints.push({ x, y, z: r(.7, 1.8), s: r(.7, 1.9), p: r(0, 6.28) }));
    scatter(w > 760 ? 12 : 8, 24, Math.min(h * .12, hz * .3), hz - R * .3).forEach(([x, y]) => glints.push({ x, y, z: r(4.5, 8), s: r(.6, 1.2), p: r(0, 6.28), big: 1 }));
    // The last of the light, low in the valley
    const dusk = g.createRadialGradient(X, Y + R * .62, 0, X, Y + R * .62, R * 1.05); dusk.addColorStop(0, 'rgba(178,208,190,.6)'); dusk.addColorStop(.5, 'rgba(140,185,190,.24)'); dusk.addColorStop(1, 'rgba(120,170,190,0)'); g.fillStyle = dusk; g.fillRect(0, 0, w, h);
    // Every ridge is given as [across, down]: across runs -1 to 1 over the page, down is measured in globe radii from its centre
    const half = Math.max(w / 2 + 4, R * 1.25), at = P => P.map(([a, b]) => [X + a * half, Y + b * R]);
    const run = p => { const [a, b] = p.slice(-2), [c, d] = p, q = [...p]; if (b[0] < 1) q.push([1.02, b[1] + (b[1] - a[1]) / (b[0] - a[0]) * (1.02 - b[0]) * 1.3]); if (c[0] > -1) q.unshift([-1.02, c[1] - (d[1] - c[1]) / (d[0] - c[0]) * (c[0] + 1.02) * 1.3]); return q; }; // a drift that stops part way slides on down under the next one
    const ridge = (pts, top, low, deep, o = {}) => { const P = at(run(pts)), y0 = Math.min(...P.map(p => p[1])), trace = () => { g.beginPath(); flow(g, P); }, body = () => { trace(); g.lineTo(P.at(-1)[0], h + 9); g.lineTo(P[0][0], h + 9); g.closePath(); }; g.lineCap = g.lineJoin = 'round';
      if (o.shade) { g.strokeStyle = '#6f8fbd'; g.globalAlpha = o.shade; for (let i = 1; i <= 9; i++) { g.lineWidth = R * .034 * i; trace(); g.stroke(); } g.globalAlpha = 1; }
      const q = g.createLinearGradient(0, y0, 0, y0 + R * deep); q.addColorStop(0, top); q.addColorStop(1, low); g.fillStyle = q; body(); g.fill();
      if (o.light) { g.save(); body(); g.clip(); g.strokeStyle = '#fff'; g.globalAlpha = o.light; for (let i = 1; i <= 10; i++) { g.lineWidth = R * .03 * i; trace(); g.stroke(); } g.restore(); } return P; };
    const wide = w > R * 3.2;
    if (S && !woods) woods = ['rgba(136,163,203,.6)', 'rgba(160,186,220,.3)', 'rgba(160,186,220,.06)'].map(t => S.firs.map(f => veil(f, t)));
    const plant = (P, kind, list, near) => { if (!woods) return; g.imageSmoothingQuality = 'high'; list.forEach(([a, t], i) => { const x = X + a * half, H = t * R * 1.1, W = H * .673; if (near && wide && Math.abs(x - X) < R * 1.55) return; // clear of the snow banked round the stand
      g.drawImage(woods[kind][i % 3], x - W / 2, onFlow(P, x) - H * .94, W, H); }); };
    // Far hills, blue with distance
    ridge([[-1, .33], [-.84, .37], [-.7, .385], [-.47, .49], [-.3, .485], [0, .59], [.3, .485], [.44, .49], [.67, .39], [.83, .4], [1, .33]], '#7893bd', '#aabfd9', .45, { light: .012 });
    const far = at([[-1, .52], [-.72, .56], [-.45, .62], [-.2, .69], [.2, .69], [.45, .6], [.72, .54], [1, .48]]);
    plant(far, 0, [[-.98, .1], [-.94, .08], [-.88, .09], [-.83, .07], [-.78, .075], [-.65, .1], [-.62, .11], [-.55, .07], [-.42, .06], [-.38, .08], [-.355, .075], [-.32, .06], [.31, .06], [.345, .08], [.37, .075], [.41, .07], [.49, .08], [.595, .1], [.645, .08], [.73, .11], [.76, .07], [.88, .08], [.92, .1], [.955, .09]]);
    // Two broad slopes that meet in the valley
    ridge([[-1, .49], [-.72, .535], [-.42, .62], [-.08, .71], [.3, .8], [.5, .84]], '#dbe7f3', '#b3cbe2', .42, { shade: .02, light: .03 });
    ridge([[-.3, .86], [0, .72], [.3, .655], [.62, .6], [1, .48]], '#dce8f4', '#b5cce3', .42, { shade: .02, light: .03 });
    // A few pines on either side, the nearest ones heavy with snow
    const edge = at([[-1, .8], [-.86, .8], [-.58, .9], [-.24, .93], [0, .91], [.4, .8], [.71, .795], [1, .8]]);
    plant(edge, 0, [[-.99, .2], [-.8, .13], [-.76, .11], [-.51, .085], [-.455, .07], [.43, .085], [.465, .1], [.755, .16], [.81, .15], [.99, .19], ...(wide ? [[-.9, .15], [-.68, .1], [.6, .11], [.89, .15]] : [])], true);
    plant(edge, 1, [[-.858, .2], [-.54, .13], [.55, .15], [.855, .21], ...(wide ? [[-.72, .17], [-.955, .22], [.72, .16], [.96, .22]] : [])], true);
    plant(edge, 2, [[-.93, .3], [-.65, .2], [.655, .2], [.93, .31], ...(wide ? [[-.8, .25], [.8, .24]] : [])], true);
    // Near snow, white and rounded
    ridge([[.02, .98], [.2, .87], [.42, .8], [.71, .79], [1, .8]], '#f1f6fb', '#d3e1ef', .5, { shade: .016, light: .04 });
    ridge([[-1, .79], [-.84, .8], [-.58, .895], [-.24, .93], [.05, .94], [.3, 1.02]], '#f1f6fb', '#d5e2f0', .5, { shade: .016, light: .04 });
    ridge([[-.05, 1.14], [.2, 1.04], [.42, .95], [.72, .87], [1, .83]], '#f4f8fc', '#d6e3f0', .55, { shade: .02, light: .04 });
    ridge([[-1, .96], [-.75, .925], [-.47, .92], [-.2, .98], [.1, 1.05], [.4, 1.16]], '#f4f8fc', '#d6e3f0', .55, { shade: .02, light: .04 });
    ridge([[.1, 1.36], [.35, 1.24], [.6, 1.14], [.8, 1.12], [1, 1.17]], '#f0f5fb', '#d2dfee', .55, { shade: .016, light: .035 });
    ridge([[-1, 1.17], [-.72, 1.1], [-.5, 1.13], [-.2, 1.22], [.1, 1.3], [.45, 1.45]], '#eff5fb', '#d2dfee', .55, { shade: .016, light: .035 });
    ridge([[-1, 1.4], [-.7, 1.41], [-.32, 1.52], [-.05, 1.63], [.3, 1.54], [.7, 1.41], [1, 1.4]], '#f2f7fc', '#cddcec', .75, { shade: .022, light: .04 });
    if (h > Y + R * 1.85) ridge([[-1, 1.86], [-.6, 1.9], [-.1, 1.8], [.35, 1.78], [.7, 1.9], [1, 2]], '#eef4fb', '#cbdaeb', .7, { shade: .016, light: .035 });
    for (let i = 0; i < w * h / 700; i++) { const x = r(0, w), y = r(Y + R * .85, h); if (y > h) continue; g.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(120,152,196,.13)'; g.fillRect(x, y, 1, 1); } } // the grain of powder snow

  // ---------- Where the globe meets the snow ----------
  // Soft shadow under it, drawn below the globe; then snow banked against the stand, drawn over it. Both follow the stand as the view tilts.
  let banked = '';
  function shade(c) { if (!S) return; const f = S.foot(), k = Math.max(0, 1 - S.near * 3); if (!k || !(f.a > 0)) return; const b = $('globe').getBoundingClientRect(), z = b.width / innerWidth || 1; c.save(); c.translate(b.left, b.top); c.scale(z, z); c.globalAlpha = k; c.translate(f.x + f.a * .06, f.y + f.b * .3); c.scale(f.a * 1.42, f.b * 1.6); const q = c.createRadialGradient(0, 0, .5, 0, 0, 1); q.addColorStop(0, 'rgba(62,88,142,.62)'); q.addColorStop(.35, 'rgba(76,104,158,.36)'); q.addColorStop(.7, 'rgba(96,126,178,.12)'); q.addColorStop(1, 'rgba(110,140,190,0)'); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); }
  function bank() { if (!S) return; const el = $('drift'), k = Math.max(0, 1 - S.near * 3); el.style.opacity = k; if (!k) return; const f = S.foot(), w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2), key = [f.x, f.y, f.a, f.b, w, h].map(v => v.toFixed(1)).join(); if (key === banked) return; banked = key;
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); } const g = el.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const P = [[-2.3, .5], [-1.75, .27], [-1.4, .03], [-1.17, -.1], [-1, -.03], [-.88, .26], [-.74, .53], [-.58, .7], [-.4, .86], [-.2, .925], [0, .95], [.18, .955], [.38, .885], [.56, .75], [.72, .57], [.87, .29], [1, .01], [1.15, -.06], [1.36, .06], [1.72, .3], [2.3, .54]].map(([a, b]) => [f.x + a * f.a, f.y + b * f.b]);
    const body = d => { g.beginPath(); flow(g, P); const Q = P.map(([x, y]) => [x, y + d]).reverse(); g.lineTo(...Q[0]); for (const p of Q) g.lineTo(...p); g.closePath(); };
    const tone = g.createLinearGradient(f.x - f.a * 1.6, 0, f.x + f.a * 1.6, 0); tone.addColorStop(0, '#f3f7fc'); tone.addColorStop(.5, '#eaf1f9'); tone.addColorStop(1, '#e3ecf7'); g.fillStyle = tone;
    g.globalAlpha = 1; body(f.b * .2); g.fill(); g.globalAlpha = .16; for (let i = 1; i <= 20; i++) { body(f.b * (.2 + i * .036)); g.fill(); }
    // The stand's shadow falls across the bank, then the crest catches the light
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; g.save(); g.translate(f.x + f.a * .05, f.y + f.b * .3); g.scale(f.a * 1.3, f.b * 1.35); const q = g.createRadialGradient(0, 0, .35, 0, 0, 1); q.addColorStop(0, 'rgba(84,110,164,.5)'); q.addColorStop(.45, 'rgba(98,126,178,.3)'); q.addColorStop(1, 'rgba(120,148,196,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.globalAlpha = .1; for (let i = 1; i <= 7; i++) { g.lineWidth = f.b * .035 * i; g.beginPath(); flow(g, P); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; const m = g.createLinearGradient(f.x - f.a * 2.2, 0, f.x + f.a * 2.2, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.24, '#000'); m.addColorStop(.76, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }

  // ---------- Scene ----------
  let S = null; const cue = {};
  const fit = () => { lane = Math.max(document.querySelector('header').getBoundingClientRect().bottom, document.querySelector('nav').getBoundingClientRect().bottom) + 14; if (S) { const f = document.querySelector('footer').getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect(); S.inset.top = innerWidth <= 860 ? n.bottom + 6 : 22; S.inset.bottom = innerHeight - f.top + 2; S.resize(); const v = S.view(); lane = Math.max(lane, v.y - v.R * .93); } paint(); };
  // Building the globe holds up the page for a moment, so let the opening words appear first.
  const root = document.documentElement; let scene = +root.dataset.scene, up = false, drawn = 0;
  const raise = () => { try { S = GlobeScene($('globe'), { house: p => press(p), shake }); } catch (e) { console.warn(e); $('globe').remove(); } up = true; fit(); addEventListener('resize', () => { fit(); plinth(); }); document.fonts?.ready.then(fit); };
  const curtain = () => !scene ? setTimeout(raise, 60) : root.dataset.from ? setTimeout(raise, Math.max(60, +root.dataset.from + 1050 - performance.now())) : setTimeout(curtain, 40); curtain();
  const plinth = () => { if (S) { const f = S.foot(); if (f.y > 0) root.style.setProperty('--foot', f.y + f.b * .5 + 'px'); } }; // the stand stays put while the view draws nearer

  // ---------- Audio ----------
  let ac = null, lim, master, bus, room, t0 = 0, running = false, muted = false, tuned = 0, lastPos = -1, stopT = 0; const buf = {};
  const got = (name, d) => { if (buf[name]) return; try { const a = new AudioBuffer({ length: d.length, sampleRate: M.SR, numberOfChannels: 1 }); a.copyToChannel(d, 0); d = a; } catch {} buf[name] = d; if (name !== 'fill') tuned++; if (ac) load(name); if (by[name]?.on) { play(name); tell(); } };
  const order = ['piano', 'drums', 'bass', 'sax', 'vibes', 'bells', 'fill'];
  // If a worker is not allowed here, tune up on the page itself, one part at a time.
  const here = () => { const n = order.find(n => !buf[n]); if (n) { got(n, n === 'fill' ? M.fill() : M.render(n)); setTimeout(here, 30); } };
  try { const worker = new Worker('music.js'); worker.onmessage = e => got(e.data.name, e.data.d); worker.onerror = here; worker.postMessage(order); } catch { here(); }
  const load = n => { const b = buf[n]; if (b instanceof Float32Array) { const a = ac.createBuffer(1, b.length, M.SR); a.copyToChannel(b, 0); buf[n] = a; } };
  function wake() { if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || webkitAudioContext)(); master = ac.createGain(); lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .2;
    bus = ac.createGain(); room = ac.createConvolver(); const wet = ac.createGain(); wet.gain.value = .3; bus.gain.value = 1; master.gain.value = muted ? 0 : 1.05;
    // A small wooden hall: decaying noise that darkens as it fades.
    const L = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { const t = i / L, a = .55 * (1 - t) + .06; y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-t * 5.5) * Math.min(1, i / 500); } } room.buffer = ir;
    bus.connect(master); bus.connect(room); room.connect(wet); wet.connect(master); master.connect(lim); const out = ac.createGain(); out.gain.value = .78; lim.connect(out); out.connect(ac.destination); lim.tap = out;
    for (const b of band) { b.gain = ac.createGain(); b.gain.gain.value = 0; const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = b.pan; b.gain.connect(p); p.connect(bus); }
    Object.keys(buf).forEach(load); ac.resume(); }
  const nextBeat = () => t0 + Math.ceil((ac.currentTime + .03 - t0) / M.SPB) * M.SPB;
  function source(b) { b.src = ac.createBufferSource(); b.src.buffer = buf[b.p]; b.src.loop = true; b.src.connect(b.gain); const now = ac.currentTime + .02; if (t0 >= now) b.src.start(t0); else b.src.start(now, (now - t0) % (M.N / M.SR)); }
  function play(p) { const b = by[p]; if (!buf[p] || !ac) return; clearTimeout(stopT); let at;
    if (!running) { running = true; t0 = ac.currentTime + .07; lastPos = -1; at = t0 - .01; band.forEach(x => { x.gain.gain.cancelScheduledValues(0); x.gain.gain.setValueAtTime(0, ac.currentTime); }); } else at = nextBeat() - .012;
    if (!b.src) source(b); const g = b.gain.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(b.g, at, .006); b.from = at; }
  function hush(p) { const b = by[p]; if (!ac) return; const g = b.gain.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(0, running ? nextBeat() - .02 : ac.currentTime, .05); b.from = Infinity;
    if (!band.some(x => x.on)) stopT = setTimeout(() => { band.forEach(x => { try { x.src?.stop(); } catch {} x.src = null; }); running = false; }, M.SPB * 1000 + 350); }

  // Good night: the players drop out one by one while the whole tune slows and fades, like a music box running down.
  const WIND = 7, SLOW = .84; let wind = null;
  function windDown() { if (!ac || !running) return band.forEach(b => toggle(b.p, false)); clearTimeout(stopT); const now = ac.currentTime + .02, order = ['bells', 'sax', 'vibes', 'piano', 'drums', 'bass'].map(p => by[p]).filter(b => b.on); wind = { at: now, timers: [] };
    band.forEach(b => { if (b.src) { b.src.playbackRate.setValueAtTime(1, now); b.src.playbackRate.linearRampToValueAtTime(SLOW, now + WIND); } });
    order.forEach((b, i) => { const g = b.gain.gain, from = i * .5; g.cancelScheduledValues(now); g.setTargetAtTime(0, now + from, 1.05); wind.timers.push(setTimeout(() => { b.on = false; $('b-' + b.p).setAttribute('aria-pressed', false); S?.set(b.p, false); }, (from + 1.5) * 1000)); });
    wind.timers.push(setTimeout(() => { endWind(); tell(); }, WIND * 1000)); $('all').textContent = 'Wake everyone'; say('Good night, everyone…'); }
  // Clears the stage, also when someone wakes a house mid-goodnight: what is still sounding slips away underneath.
  function endWind() { if (!wind) return; wind.timers.forEach(clearTimeout); wind = null; running = false; const now = ac.currentTime;
    band.forEach(b => { b.on = false; b.from = Infinity; $('b-' + b.p).setAttribute('aria-pressed', false); S?.set(b.p, false); if (b.src) { const tail = ac.createGain(); tail.gain.value = b.gain.gain.value; tail.gain.setTargetAtTime(0, now, .06); tail.connect(bus); b.src.disconnect(); b.src.connect(tail); b.src.stop(now + .5); b.src = null; } b.gain.gain.cancelScheduledValues(0); b.gain.gain.setValueAtTime(0, now); }); }

  // ---------- Playing the village ----------
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const mouse = matchMedia('(hover: hover) and (pointer: fine)'), who = { drums: 'drums join', sax: 'saxophone joins', piano: 'piano joins', bass: 'double bass joins', bells: 'church bells join', vibes: 'vibraphone joins' }; let newest = null;
  function tell() { const o = band.filter(b => b.on), left = 6 - o.length; $('all').textContent = o.length === 6 ? 'Good night' : 'Wake everyone';
    if (o.some(b => !buf[b.p])) say('Tuning up…'); else if (!o.length) say(`${mouse.matches ? 'Click' : 'Tap'} a house to begin.`); else if (!left) allIn(); else if (newest && by[newest].on) say(`The ${who[newest]} the concert!`); else say(`${list(o.map(b => b.name))} playing, ${left} still asleep`); }
  function toggle(p, v = !by[p].on) { const b = by[p]; if (b.on === v) return; wake(); b.on = v; $('b-' + p).setAttribute('aria-pressed', v); S?.set(p, v); v ? play(p) : hush(p); newest = v ? p : null; tell(); if (v && band.every(x => x.on)) finale(); }
  const press = p => { if (!up) return; if (scene < 4) begin(); stopParade(); endWind(); toggle(p); };
  let parade = []; const stopParade = () => { parade.forEach(clearTimeout); parade = []; };
  function everyone() { endWind(); const go = parade.length || band.every(b => b.on); stopParade(); if (go) return windDown(); wake();
    ['drums', 'bass', 'piano', 'vibes', 'sax', 'bells'].filter(p => !by[p].on).forEach((p, i, a) => { const f = () => { toggle(p, true); if (i === a.length - 1) parade = []; }; if (i) parade.push(setTimeout(f, i * M.SPB * 2000)); else f(); }); }
  let lastShake = -9; function shake() { const n = performance.now() / 1000; if (n - lastShake < 1.2) return; lastShake = n; wake(); S?.shake(); if (!(buf.fill instanceof AudioBuffer)) return;
    const s = ac.createBufferSource(), g = ac.createGain(), at = running ? nextBeat() : ac.currentTime + .02; s.buffer = buf.fill; g.gain.value = running ? .7 : .55; s.connect(g); g.connect(master); g.connect(room); s.start(at);
    if (running) { const b = bus.gain; b.cancelScheduledValues(ac.currentTime); b.setTargetAtTime(.4, at, .06); b.setTargetAtTime(1, at + M.SPB * 4 - .02, .03); } }
  function mute() { muted = !muted; $('mute').setAttribute('aria-pressed', muted); $('mute').textContent = muted ? 'Unmute' : 'Mute'; if (ac) master.gain.setTargetAtTime(muted ? 0 : 1.05, ac.currentTime, .02); }
  function zoom() { S?.zoom(S.zoomed ? 0 : 1); }
  $('band').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.p); });
  $('band').addEventListener('focusin', e => S?.focus(e.target.matches(':focus-visible') ? e.target.dataset.p : null)); $('band').addEventListener('focusout', () => S?.focus(null));
  $('all').onclick = everyone; $('shake').onclick = shake; $('mute').onclick = mute; $('zoom').onclick = zoom;
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && !e.key.startsWith('Arrow')) return; const k = e.key.toLowerCase(), i = '123456'.indexOf(k);
    if (scene < 3) { if (k === 'escape' || k === 'enter' || k === ' ') skip(); else if (i >= 0 && k && ready()) press(band[i].p); return; }
    if (scene < 4 && i < 0 && !k.startsWith('arrow')) return; // the other keys arrive with their buttons
    if (i >= 0 && k) press(band[i].p); else if (k === 's') shake(); else if (k === 'm') mute(); else if (k === 'z') zoom(); else if (k === 'e') everyone(); else if (k === 'arrowleft') S?.turn(-.8); else if (k === 'arrowright') S?.turn(.8); });

  // ---------- Night sky: twinkling stars, and Santa passing every 20 seconds ----------
  const deer = (x, y, lead) => `<g transform="translate(${x} ${y})" fill="#bd7d4d" stroke-linecap="round" stroke-linejoin="round"><g fill="none" stroke="#a5673b" stroke-width="2.6"><path class="leg fore" d="M25 26L33 30L31 36M24 27L29 34L26 38"/><path class="leg hind" d="M11 26L4 30L1 35M13 27L8 34L4 37"/></g><ellipse cx="18" cy="23.5" rx="11.5" ry="5.6"/><path d="M22 21L31 9L36 13L29 27Z"/><ellipse cx="36" cy="11.5" rx="5.6" ry="3.1" transform="rotate(16 36 11.5)"/><path d="M31 9L26 9L30 12Z"/><circle cx="6.5" cy="20" r="2.2" fill="#fff3dc"/><path d="M32 9C30 5 31 2 28 -1M31 5L35 0M30.5 4L25.500 3" fill="none" stroke="#f4e0b8" stroke-width="1.5"/><path d="M25 17L31 22" stroke="#d3262c" stroke-width="2.6"/><circle cx="36" cy="10.500" r=".8" fill="#1d2536"/><circle cx="41.300" cy="13" r="${lead ? 2.3 : 1.3}" fill="${lead ? '#ff4038' : '#1d2536'}"/></g>`;
  $('santa').innerHTML = [[-6, 50, 1.6], [-15, 57, 1.1], [-22, 47, 1.4], [-33, 55, .9], [-41, 60, 1.2], [-54, 53, .8], [-65, 61, .9]].map(([x, y, r], i) => `<circle class="dust" cx="${x}" cy="${y}" r="${r}" fill="#ffe6a1" style="animation-delay:${-i * .37}s"/>`).join('')
    + '<path d="M54 31Q75 41 108 34L252 27" fill="none" stroke="#e9b23c" stroke-width="1.2"/>'
    + '<path d="M11 44C5 28 14 22 19 18L26 18C32 24 35 34 32 44Z" fill="#a8743f"/><path d="M18 20H27" stroke="#f3cf78" stroke-width="2"/>'
    + '<ellipse cx="42" cy="34" rx="9" ry="11" fill="#dc3038"/><circle cx="43.500" cy="20" r="5.200" fill="#f3c9a5"/><path d="M38 20Q43 24 49 21Q50 30 43 31Q37 29 38 20Z" fill="#fff"/><circle cx="46" cy="18.800" r=".7" fill="#1d2536"/><path d="M38 17L49 17Q46 7 37 8Q32 9 31 14Q35 12 38 17Z" fill="#dc3038"/><rect x="37" y="15" width="13" height="3" rx="1.500" fill="#fff"/><circle cx="31" cy="14" r="2.200" fill="#fff"/>'
    + '<path d="M42 32L53 31" stroke="#c9252d" stroke-width="4.500" stroke-linecap="round"/><circle cx="54" cy="31" r="2.500" fill="#fff"/>'
    + '<path d="M18 53V60M50 53V60M4 60H58Q69 60 68 51" fill="none" stroke="#e9b23c" stroke-width="2.200" stroke-linecap="round"/><path d="M5 32Q4 52 16 54H51Q63 54 65 38Q58 43 51 41H24Q16 40 14 30Q8 27 5 32Z" fill="#a8182a" stroke="#f3cf78" stroke-width="1.500" stroke-linejoin="round"/>'
    + [80, 128, 176, 224].map((x, i) => deer(x, 16 - i * 2, i === 3)).join('');
  const FLY = 9, EVERY = 20; let born = Infinity;
  function night(t) { const c = $('stars').getContext('2d'), el = $('santa'), w = innerWidth, h = innerHeight; c.clearRect(0, 0, w, h); shade(c);
    // Small stars pulse and now and then flare into a cross; the golden sparkles swell and shrink.
    glints.forEach((g, i) => { const wave = still.matches ? .6 : .5 + .5 * Math.sin(t * g.s * 1.7 + g.p), { x, y, z } = g;
      if (g.big) { const q = z * (.55 + .6 * wave); c.globalAlpha = .3 + .7 * wave; c.fillStyle = '#ffe6a1'; c.beginPath(); for (let j = 0; j < 8; j++) { const l = j % 2 ? q * .16 : q; c.lineTo(x + Math.sin(j * .785) * l, y - Math.cos(j * .785) * l); } c.fill(); return; }
      c.fillStyle = c.strokeStyle = '#f3f8ff'; c.globalAlpha = .12 + .88 * wave * wave; c.beginPath(); c.arc(x, y, z * (.75 + .35 * wave), 0, 7); c.fill();
      if (i % 4 === 0 && !still.matches) { const a = wave ** 10, l = z * 4.2 * a; if (a > .05) { c.lineWidth = .9; c.globalAlpha = a * .8; c.beginPath(); c.moveTo(x - l, y); c.lineTo(x + l, y); c.moveTo(x, y - l); c.lineTo(x, y + l); c.stroke(); } } }); c.globalAlpha = 1;
    if (still.matches) { el.style.visibility = 'hidden'; return; }
    const s = t - born, u = !(s >= 0) ? 2 : s % EVERY / FLY; el.style.visibility = u < 1 ? 'visible' : 'hidden'; if (u >= 1) return;
    // A shallow arc, nose up on the way in and down on the way out
    const W = Math.max(185, Math.min(290, w * .21)), span = w + W * 1.3, A = Math.min(64, h * .08), slope = Math.atan(-A * Math.PI * Math.cos(Math.PI * u) / span);
    el.style.transform = `translate(${u * span - W}px,${lane + A * (1 - Math.sin(Math.PI * u)) + Math.sin(t * 2.6) * 2.5}px) rotate(${slope}rad)`; }

  // ---------- The opening: a story in five scenes ----------
  // 0 returning visitor · 1 somewhere inside a snow globe · 2 a concert awaits · 3 the invitation · 4 the concert
  let since = 0, quiet = 0, eager = false; const ready = () => up && drawn > 3 && tuned >= 6;
  function show(n) { scene = n; since = performance.now(); root.dataset.scene = n; if (n >= 3) { try { sessionStorage.setItem('jolly-jingle-story', 'told'); } catch {} quiet = since; tell(); } if (n === 4) born = since / 1000 + (told ? 3 : 18); } // on a first visit Santa saves his entrance for the finale, unless it is long in coming
  const told = !scene;
  function skip() { eager = true; if (scene < 3 && ready()) show(3); }
  $('intro').addEventListener('click', skip);
  const stir = () => { if (!root.classList.contains('beckon')) quiet = performance.now(); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, stir, { passive: true });
  // The first house: every hint goes at once, the title slips to its corner and the view draws in.
  function begin() { root.classList.remove('beckon'); S?.invite(0); $('b-piano').style.removeProperty('--g'); show(4); if (innerWidth <= 860 || still.matches) return root.classList.remove('centre'); root.classList.add('turning'); setTimeout(() => root.classList.remove('centre', 'turning'), 260); }
  function direct(now) { if (up) drawn++; if (drawn < 4) return; if (drawn === 4) plinth();
    if (scene === 0) { if (tuned < 6 && now < 1200) return; root.classList.remove('centre'); show(4); }
    else if (scene === 1) { if (now - root.dataset.from > 2600) show(2); }
    else if (scene === 2) { if (now - since > 2700 && (tuned >= 6 || now - since > 12000)) show(3); }
    else if (scene === 3) { const g = still.matches ? .8 : Math.min(1, Math.max(0, (now - since - 1300) / 700)) * (.5 - .5 * Math.cos((now - since - 1300) / 1000 * 2.7)); S?.invite(g); $('b-piano').style.setProperty('--g', g.toFixed(3)); if (now - quiet > 4000) root.classList.add('beckon'); }
    if (scene < 3 && ready()) { root.classList.add('ready'); if (eager) show(3); } }
  // The finale: Santa, and gold dust all around the glass
  function finale() { const t = performance.now() / 1000; S?.celebrate();
    const u = t < born ? 9 : (t - born) % EVERY / FLY; if (u > 1) born = t + .3; else if (u > .3) setTimeout(() => { born = performance.now() / 1000; }, (1 - u) * FLY * 1000 + 250); } // already late in a pass: finish it, then come round again

  // ---------- Every frame: read the song position, move whoever just played ----------
  const LEN = M.BEATS * M.SPB; let prev = performance.now(), shown = null;
  function tick(now) { const dt = Math.max(.001, (now - prev) / 1000); prev = now; let beat = 0; direct(now); night(now / 1000);
    if (running && ac) { const lat = ac.outputLatency || ac.baseLatency || 0, t = ac.currentTime - lat, e = wind ? Math.max(0, t - wind.at) : 0, el = t - t0 - (1 - SLOW) * e * e / (2 * WIND), pos = (el % LEN + LEN) % LEN; beat = Math.max(0, el / M.SPB);
      if (t >= t0) { for (const b of band) if (b.on && t >= b.from) for (const n of M.parts[b.p]) if (lastPos <= pos ? n[4] > lastPos && n[4] <= pos : n[4] > lastPos || n[4] <= pos) { S?.note(b.p, n); cue[b.p] = (cue[b.p] || 0) + 1; } lastPos = pos; } }
    if (S) { S.step(dt, now / 1000, beat); bank(); const h = S.hover; if (h !== shown) { shown = h; $('tag').style.opacity = h ? 1 : 0; if (h) $('tag').textContent = { sax: 'Saxophone', bass: 'Double bass', vibes: 'Vibraphone', bells: 'Bells' }[h] || by[h].name; } if (h) { const b = $('globe').getBoundingClientRect(), q = b.width / innerWidth, [ax, ay] = S.anchor(h), x = b.left + ax * q, y = b.top + ay * q; $('tag').style.transform = `translate(${x}px,${Math.max(30, y)}px) translate(-50%,-50%)`; }
      const z = String(S.zoomed); if ($('zoom').getAttribute('aria-pressed') !== z) { $('zoom').setAttribute('aria-pressed', z); document.body.classList.toggle('in', S.zoomed); $('zoom').textContent = S.zoomed ? 'Step back' : 'Step inside'; } }
    requestAnimationFrame(tick); }
  tell(); requestAnimationFrame(tick);
  window.__band = { get S() { return S; }, get scene() { return scene; }, get out() { return [ac, lim?.tap]; }, band, cue, state: () => ({ running, tuned, ac: ac?.state, t: ac?.currentTime, bufs: Object.keys(buf) }) };
}
