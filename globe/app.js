/* Ties the band to the village: audio mixing, buttons, keys and the painted backdrop. */
{
  const root = document.documentElement, M = Music, $ = id => document.getElementById(id), sky = $('sky'), say = t => { clearTimeout(chorusT); chorus = false; drift?.cancel(); drift = null; if ($('say').textContent !== t) $('say').textContent = t; };
  // Everyone is playing: the news lingers, lifts away, and the greeting rises into its place.
  let chorus = false, chorusT = 0, drift = null;
  const glide = (from, to, ms, easing) => { const y = v => still.matches ? 'none' : `translateY(${v}px)`; return $('say').animate([{ opacity: from ? 0 : 1, transform: y(from) }, { opacity: to ? 0 : 1, transform: y(to) }], { duration: ms, easing, fill: 'both' }); };
  const allIn = () => { if (chorus) return; say('All instruments have joined!'); chorus = true; chorusT = setTimeout(() => { drift = glide(0, -10, 600, 'ease-in'); chorusT = setTimeout(() => { $('say').textContent = 'Merry Christmas to you!'; drift.cancel(); drift = glide(12, 0, 1000, 'cubic-bezier(.2, .8, .3, 1)'); chorusT = setTimeout(() => { drift?.cancel(); drift = null; }, 1050); }, 640); }, 2800); };
  const band = [ // order on the page; level and left-right place in the mix
    { p: 'drums', name: 'Drums', g: .95, pan: -.35 }, { p: 'sax', name: 'Sax', g: .95, pan: -.12 },
    { p: 'piano', name: 'Piano', g: .85, pan: .1 }, { p: 'bass', name: 'Bass', g: .95, pan: 0 },
    { p: 'bells', name: 'Bells', g: .85, pan: .25 }, { p: 'vibes', name: 'Vibes', g: .9, pan: .4 } ];
  const by = Object.fromEntries(band.map(b => [b.p, b])); band.forEach(b => { b.on = false; b.i = 0; });
  // The village is the instrument. These buttons are its stand-ins for the keyboard and for screen readers.
  $('band').innerHTML = band.map((b, i) => `<button type="button" id="b-${b.p}" data-p="${b.p}" aria-pressed="false" aria-keyshortcuts="${i + 1}">${b.name}</button>`).join('');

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
  let banked = '', tinted = -1; const heap = document.createElement('canvas');
  // Dark mode lays midnight over the painted hills; the bank in front of the stand takes exactly the same tint
  let dim = root.classList.contains('dark') ? 1 : 0; const settle = el => { const g = el.getContext('2d'); tinted = dim; g.globalCompositeOperation = 'copy'; g.drawImage(heap, 0, 0); if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,14,64,${.83 * dim})`; g.fillRect(0, 0, el.width, el.height); } g.globalCompositeOperation = 'source-over'; };
  function dusk(dt) { const to = root.classList.contains('dark') ? 1 : 0; if (dim !== to) { dim = still.matches || Math.abs(to - dim) < .004 ? to : dim + (to - dim) * Math.min(1, dt * 3.2); } if ($('dusk').style.opacity !== String(dim)) $('dusk').style.opacity = dim; S?.dim(dim); }
  function shade(c) { if (!S) return; const f = S.foot(), k = Math.max(0, 1 - S.near * 3); if (!k || !(f.a > 0)) return; const b = $('globe').getBoundingClientRect(), z = b.width / innerWidth || 1; c.save(); c.translate(b.left, b.top); c.scale(z, z); c.globalAlpha = k; c.translate(f.x + f.a * .06, f.y + f.b * .3); c.scale(f.a * 1.42, f.b * 1.6); const q = c.createRadialGradient(0, 0, .5, 0, 0, 1); q.addColorStop(0, 'rgba(62,88,142,.62)'); q.addColorStop(.35, 'rgba(76,104,158,.36)'); q.addColorStop(.7, 'rgba(96,126,178,.12)'); q.addColorStop(1, 'rgba(110,140,190,0)'); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); }
  function bank() { if (!S) return; const el = $('drift'), k = Math.max(0, 1 - S.near * 3); el.style.opacity = k; if (!k) return; const f = S.foot(), w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2), key = [f.x, f.y, f.a, f.b, w, h].map(v => v.toFixed(1)).join(); if (key === banked) { if (dim !== tinted) settle(el); return; } banked = key;
    if (heap.width !== Math.round(w * dpr) || heap.height !== Math.round(h * dpr)) { heap.width = el.width = Math.round(w * dpr); heap.height = el.height = Math.round(h * dpr); } const g = heap.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const P = [[-2.3, .5], [-1.75, .27], [-1.4, .03], [-1.17, -.1], [-1, -.03], [-.88, .26], [-.74, .53], [-.58, .7], [-.4, .86], [-.2, .925], [0, .95], [.18, .955], [.38, .885], [.56, .75], [.72, .57], [.87, .29], [1, .01], [1.15, -.06], [1.36, .06], [1.72, .3], [2.3, .54]].map(([a, b]) => [f.x + a * f.a, f.y + b * f.b]);
    const body = d => { g.beginPath(); flow(g, P); const Q = P.map(([x, y]) => [x, y + d]).reverse(); g.lineTo(...Q[0]); for (const p of Q) g.lineTo(...p); g.closePath(); };
    const tone = g.createLinearGradient(f.x - f.a * 1.6, 0, f.x + f.a * 1.6, 0); tone.addColorStop(0, '#f3f7fc'); tone.addColorStop(.5, '#eaf1f9'); tone.addColorStop(1, '#e3ecf7'); g.fillStyle = tone;
    g.globalAlpha = 1; body(f.b * .2); g.fill(); g.globalAlpha = .16; for (let i = 1; i <= 20; i++) { body(f.b * (.2 + i * .036)); g.fill(); }
    // The stand's shadow falls across the bank, then the crest catches the light
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; g.save(); g.translate(f.x + f.a * .05, f.y + f.b * .3); g.scale(f.a * 1.3, f.b * 1.35); const q = g.createRadialGradient(0, 0, .35, 0, 0, 1); q.addColorStop(0, 'rgba(84,110,164,.5)'); q.addColorStop(.45, 'rgba(98,126,178,.3)'); q.addColorStop(1, 'rgba(120,148,196,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.globalAlpha = .1; for (let i = 1; i <= 7; i++) { g.lineWidth = f.b * .035 * i; g.beginPath(); flow(g, P); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; const m = g.createLinearGradient(f.x - f.a * 2.2, 0, f.x + f.a * 2.2, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.24, '#000'); m.addColorStop(.76, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h);
    const n = g.createLinearGradient(0, h - Math.min(70, h * .09), 0, h); n.addColorStop(0, '#000'); n.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = n; g.fillRect(0, 0, w, h); // no hard edge when the stage stands further back
    g.globalCompositeOperation = 'source-over'; settle(el); }

  // ---------- Scene ----------
  let S = null; const cue = {};
  // The globe takes all the room there is; its buttons sit on the snow just under the stand (beside it on a phone held sideways).
  let crown = 0; const fit = () => { const w = innerWidth, h = innerHeight, shape = root.dataset.shape = Shape(), nav = document.querySelector('nav');
    if (!document.body.classList.contains('in')) crown = document.querySelector('h1').getBoundingClientRect().bottom + 30; lane = crown + 14;
    if (S) { const side = shape === 'side', tall = shape === 'tall', safe = parseFloat(getComputedStyle(nav).paddingBottom) || 0, gap = side ? 0 : Math.max(10, Math.min(22, h * .024)), rim = Math.max(10, Math.min(26, h * .028)) + safe, low = h - rim - (side ? 0 : 44 + gap), high = tall ? crown + 10 : side ? 10 : 20, q = S.inset;
      q.top = high; q.bottom = h - low; for (let i = 0; i < 10; i++) { S.resize(); const v = S.view(), over = v.y - v.R - high; q.top -= over * .7; q.bottom += S.base() - low; if (h - q.top - q.bottom > h * 1.6) break; }
      S.resize(); let v = S.view(), up = S.base() - low + Math.max(0, v.y - v.R - (S.base() - low) - high) * .5; q.top -= up; q.bottom += up; S.resize(); v = S.view(); // spare height is shared above and below
      root.style.setProperty('--base', S.base() + gap + 'px'); lane = Math.max(lane, v.y - v.R * .93); } paint(); };
  // Let the opening words appear first, then start building.
  let scene = +root.dataset.scene, up = false, drawn = 0;
  // The builder works in slices of a few milliseconds and hands the page back in between, so taps are never kept waiting.
  const nap = ms => new Promise(r => setTimeout(r, ms));
  const raise = async () => { try { const job = GlobeScene($('globe'), { house: p => press(p), shake, sky: (x, y) => hoho(x, y), ready: () => scene > 2, song: i => settled(i), ratchet: home => ratchet(home), grip: () => { found = true; gather((song + 1) % SONGS.length); } }, SONGS.map(s => s.title)); let step;
      do { const from = performance.now(); do step = job.next(); while (!step.done && !step.value && performance.now() - from < 8); await (step.value && !step.done ? Promise.race([step.value, nap(4000)]) : nap(0)); } while (!step.done); S = step.value;
    } catch (e) { console.warn(e); $('globe').remove(); } up = true; if (S) document.fonts?.load('60px "IM Fell English"').then(() => S.engrave()); fit(); addEventListener('resize', () => { fit(); plinth(); }); document.fonts?.ready.then(fit); };
  const curtain = () => root.dataset.from ? setTimeout(raise, Math.max(60, +root.dataset.from + 250 - performance.now())) : setTimeout(curtain, 40); curtain();
  const plinth = () => { if (S) { const f = S.foot(); if (f.y > 0) root.style.setProperty('--foot', f.y + f.b * .5 + 'px'); } }; // the stand stays put while the view draws nearer

  // ---------- Audio ----------
  let ac = null, lim, master, bus, room, t0 = 0, running = false, muted = root.classList.contains('muted'), tuned = 0, lastPos = -1, stopT = 0; const buf = {}, SONGS = M.songs; let song = 0, found = false; const now_ = () => SONGS[song], key = p => `${now_().id}/${p}`;
  const pair = name => name === 'overture' || name === 'shimmer' ? 2 : 1, pour = (a, d) => { const n = a.length; for (let c = 0; c < a.numberOfChannels; c++) a.copyToChannel(d.subarray(c * n, c * n + n), c); return a; };
  const got = (name, d) => { if (buf[name]) return; const k = pair(name); try { d = pour(new AudioBuffer({ length: d.length / k, sampleRate: M.SR, numberOfChannels: k }), d); } catch {} buf[name] = d; if (ac) load(name); if (name === 'overture') prelude(); const [id, p] = name.split('/'); if (!p) return; tuned++; if (id === now_().id && by[p].on) { due ? strikeUp() : play(p); tell(); } };
  const players = ['piano', 'drums', 'bass', 'sax', 'vibes', 'bells'], partsOf = i => players.map(p => `${SONGS[i].id}/${p}`), order = [...partsOf(0), 'fill'], opening = ['overture', 'shimmer'];
  // If a worker is not allowed here, tune up on the page itself, one part at a time.
  const here = () => { const n = [...wanted].find(n => !buf[n]); if (n) { got(n, M.cook(n)); setTimeout(here, 30); } }, wanted = new Set();
  // Two workers side by side: one tunes the band, the other winds the music box.
  const cook = names => { names.forEach(n => wanted.add(n)); try { for (const jobs of [names.filter(n => opening.includes(n)), names.filter(n => !opening.includes(n))]) if (jobs.length) { const worker = new Worker('music.js'); worker.onmessage = e => got(e.data.name, e.data.d); worker.onerror = here; worker.postMessage(jobs); } } catch { here(); } };
  // Normally every part arrives as a finished recording; whatever cannot be fetched is played in live by the workers instead.
  const fetchPart = async name => { const r = await fetch(`music/${name}.mp3`); if (!r.ok) throw r.status; const raw = await r.arrayBuffer(), b = await new (window.OfflineAudioContext || webkitOfflineAudioContext)(1, 1, M.SR).decodeAudioData(raw), n = M.size(name), k = pair(name), d = new Float32Array(n * k);
    if (b.length < M.PAD + n) throw 'short'; for (let c = 0; c < k; c++) d.set(b.getChannelData(c).subarray(M.PAD, M.PAD + n), c * n); got(name, d); };
  (async () => { const lost = [], get = names => Promise.all(names.map(n => fetchPart(n).catch(() => lost.push(n)))); await get(['overture', order[0]]); if (lost.length < 2) await get(['shimmer', ...order.slice(1)]); else lost.push('shimmer', ...order.slice(1)); if (lost.length) cook([...opening, ...order].filter(n => lost.includes(n))); })();
  // The other songs are fetched only when they are about to be needed; those that are neither playing nor next are let go again
  const asked = new Set([0]); async function gather(i) { if (asked.has(i)) return; asked.add(i); const lost = []; await Promise.all(partsOf(i).map(n => fetchPart(n).catch(() => lost.push(n)))); if (lost.length) cook(lost); }
  function tidy() { const keep = [song, (song + 1) % SONGS.length]; for (const i of asked) if (!keep.includes(i) && partsOf(i).every(n => buf[n])) { asked.delete(i); partsOf(i).forEach(n => { delete buf[n]; wanted.delete(n); }); } }
  const load = n => { const b = buf[n], k = pair(n); if (b instanceof Float32Array) buf[n] = pour(ac.createBuffer(k, b.length / k, M.SR), b); };
  function wake() { if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = window.airwaves || new (window.AudioContext || webkitAudioContext)(); master = ac.createGain(); lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .2;
    bus = ac.createGain(); room = ac.createConvolver(); const wet = ac.createGain(); wet.gain.value = .3; bus.gain.value = 1; master.gain.value = muted ? 0 : 1.05;
    // A small wooden hall: decaying noise that darkens as it fades.
    const L = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { const t = i / L, a = .55 * (1 - t) + .06; y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-t * 5.5) * Math.min(1, i / 500); } } room.buffer = ir;
    bus.connect(master); bus.connect(room); room.connect(wet); wet.connect(master); master.connect(lim); const out = ac.createGain(); out.gain.value = .78; lim.connect(out); out.connect(ac.destination); lim.tap = out;
    for (const b of band) { b.gain = ac.createGain(); b.gain.gain.value = 0; const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = b.pan; b.gain.connect(p); p.connect(bus); b.out = p; }
    Object.keys(buf).forEach(load); ac.resume(); }
  // The overture: a music box in a wide, dark hall. It plays once per visit, from the first tap until the first house wakes.
  let act = 0, lull = null; // 0 not asked for yet, 1 wanted, 2 over for good
  function prelude() { if (act !== 1 || lull || !ac || !(buf.overture instanceof AudioBuffer)) return; const now = ac.currentTime, out = ac.createGain(), mix = ac.createGain(), hall = ac.createConvolver(), wet = ac.createGain(), src = ac.createBufferSource();
    const L = ac.sampleRate * 3.4 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { const t = i / L; y += (.5 * (1 - t) ** 2 + .05) * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-t * 5) * Math.min(1, i / 1400); } } hall.buffer = ir;
    wet.gain.value = .55; mix.connect(out); mix.connect(hall); hall.connect(wet); wet.connect(out); out.connect(master); src.buffer = buf.overture; src.loop = true; src.connect(mix);
    out.gain.setValueAtTime(0, now); out.gain.linearRampToValueAtTime(.95, now + 3); src.start(now + .03); lull = { out, mix, src }; }
  function shimmer() { if (!lull || !(buf.shimmer instanceof AudioBuffer)) return; const s = ac.createBufferSource(); s.buffer = buf.shimmer; s.connect(lull.mix); s.start(); }
  function hushPrelude() { act = 2; if (!lull) return; const g = lull.out.gain, now = ac.currentTime, v = g.value; g.cancelScheduledValues(now); g.setValueAtTime(v, now); g.linearRampToValueAtTime(0, now + 1); lull.src.stop(now + 1.1); const { out } = lull; setTimeout(() => out.disconnect(), 1300); lull = null; }
  // A phone stops the music when the page is put away; a computer lets the concert play on in another tab.
  document.addEventListener('visibilitychange', () => { if (ac && (act === 1 || !mouse.matches)) document.hidden ? ac.suspend() : ac.resume(); });
  addEventListener('pointerdown', () => { if (ac && ac.state !== 'running') ac.resume(); }, { passive: true });
  const spb = () => now_().spb, nextBeat = () => t0 + Math.ceil((ac.currentTime + .03 - t0) / spb()) * spb();
  function source(b) { const d = buf[key(b.p)], now = ac.currentTime + .02, at = now - t0; if (at >= d.duration) return; b.src = ac.createBufferSource(); b.src.buffer = d; b.src.connect(b.gain); if (at <= 0) b.src.start(t0); else b.src.start(now, at); }
  // The first bar: at once when the first house wakes, a moment from now when one song follows another
  function downbeat(at) { running = true; t0 = at; due = 0; lastPos = -1; measure = 2 * Math.ceil(step / 2 - 1e-6); band.forEach(x => { x.gain.gain.cancelScheduledValues(0); x.gain.gain.setValueAtTime(0, ac.currentTime); }); setTimeout(() => { gather((song + 1) % SONGS.length); tidy(); }, 2500); }
  function play(p) { const b = by[p]; if (!buf[key(p)] || !ac) return; clearTimeout(stopT); if (due) return strikeUp(); let at;
    if (!running) { downbeat(ac.currentTime + .07); at = t0 - .01; } else at = Math.max(t0 - .01, nextBeat() - .012);
    if (!b.src) source(b); const g = b.gain.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(b.g, at, .006); b.from = at; }
  function hush(p) { const b = by[p]; if (!ac) return; const g = b.gain.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(0, running ? nextBeat() - .02 : ac.currentTime, .05); b.from = Infinity;
    if (!band.some(x => x.on)) { due = 0; stopT = setTimeout(() => { band.forEach(x => { try { x.src?.stop(); } catch {} x.src = null; }); running = false; }, spb() * 1000 + 350); } }

  // ---------- The programme: one song after another, for as long as anyone is awake ----------
  const PAUSE = 1; let due = 0, step = 0, measure = 0; // due: when the next song means to begin, while it is waiting to
  // Whatever is still sounding is set aside to fade by itself, and the players' own channels are free for the next song.
  function setAside(after, fall) { const now = ac.currentTime; band.forEach(b => { b.from = Infinity; if (b.src) { const tail = ac.createGain(); tail.gain.value = b.gain.gain.value; tail.gain.setTargetAtTime(0, now + after, fall); tail.connect(b.out); b.src.disconnect(); b.src.connect(tail); b.src.stop(now + after + fall * 7); b.src = null; } b.gain.gain.cancelScheduledValues(0); b.gain.gain.setValueAtTime(0, now); }); }
  // Turn to song i. Everyone who was playing plays on in the new one; a sleeping village stays asleep.
  function change(i, wait, after, fall) { const dozing = !!wind; endWind(); clearTimeout(stopT); const awake = band.some(b => b.on), sounding = running || due; if (ac && sounding) setAside(after, fall); running = false; due = 0; song = i; gather(i); $('playing').textContent = `Song: ${now_().title}`;
    if (awake && ac) { due = ac.currentTime + wait; strikeUp(); tell(); } else if (dozing) tell(); }
  // Begin as soon as the pause is over and every waking player has the music in hand
  function strikeUp() { if (!due || !band.every(b => !b.on || buf[key(b.p)] instanceof AudioBuffer)) return; downbeat(Math.max(due, ac.currentTime + .07)); band.forEach(b => { if (b.on) play(b.p); }); }
  // The stand has come to rest after a turn by hand
  function settled(i) { if (i !== song) change(i, .45, 0, .16); }
  // The last chord has rung: turn the stand to the next song, and breathe before it
  function onward() { if (!running || wind || S?.turningStand || S && S.song !== song || !band.some(b => b.on) || ac.currentTime < t0 + now_().length) return; const i = (song + 1) % SONGS.length; change(i, PAUSE, .5, .22); S?.playSong(i); }
  setInterval(onward, 60);
  const turnTo = d => { found = true; if (S) S.stepSong(d); else settled((song + d + SONGS.length) % SONGS.length); };
  $('prev').onclick = () => turnTo(-1); $('next').onclick = () => turnTo(1);
  for (const [id, d] of [['prev', -1], ['next', 1]]) { $(id).addEventListener('focus', () => S?.warm($(id).matches(':focus-visible') ? d : 0)); $(id).addEventListener('blur', () => S?.warm(0)); }
  // The works inside: a dry wooden tick for each tooth, a rounder one as a song drops into place. Very quiet.
  function ratchet(home) { if (home && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(6); if (!ac || ac.state !== 'running' || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(home ? 420 : 900, t); o.frequency.exponentialRampToValueAtTime(home ? 170 : 380, t + .02); g.gain.setValueAtTime(home ? .07 : .028, t); g.gain.exponentialRampToValueAtTime(.0004, t + (home ? .06 : .028)); o.connect(g); g.connect(master); o.start(t); o.stop(t + .08); }

  // Good night: the players drop out one by one while the whole tune slows and fades, like a music box running down.
  const WIND = 7, SLOW = .84; let wind = null;
  function windDown() { if (!ac || !running || ac.currentTime < t0) return band.forEach(b => toggle(b.p, false)); clearTimeout(stopT); const now = ac.currentTime + .02, order = ['bells', 'sax', 'vibes', 'piano', 'drums', 'bass'].map(p => by[p]).filter(b => b.on); wind = { at: now, timers: [] };
    band.forEach(b => { if (b.src) { b.src.playbackRate.setValueAtTime(1, now); b.src.playbackRate.linearRampToValueAtTime(SLOW, now + WIND); } });
    order.forEach((b, i) => { const g = b.gain.gain, from = i * .5; g.cancelScheduledValues(now); g.setTargetAtTime(0, now + from, 1.05); wind.timers.push(setTimeout(() => { b.on = false; $('b-' + b.p).setAttribute('aria-pressed', false); S?.set(b.p, false); }, (from + 1.5) * 1000)); });
    wind.timers.push(setTimeout(() => { endWind(); tell(); }, WIND * 1000)); $('all').classList.remove('night'); say('Good night, everyone…'); }
  // Clears the stage, also when someone wakes a house mid-goodnight: what is still sounding slips away underneath.
  function endWind() { if (!wind) return; wind.timers.forEach(clearTimeout); wind = null; running = false; band.forEach(b => { b.on = false; $('b-' + b.p).setAttribute('aria-pressed', false); S?.set(b.p, false); }); setAside(0, .06); }

  // ---------- Playing the village ----------
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const mouse = matchMedia('(hover: hover) and (pointer: fine)'), who = { drums: 'drums join', sax: 'saxophone joins', piano: 'piano joins', bass: 'double bass joins', bells: 'church bells join', vibes: 'vibraphone joins' }; let newest = null;
  // Nobody has touched a house for eight seconds: the news makes way for an invitation. The next change of words cancels it.
  const nudge = () => { chorusT = setTimeout(() => { drift = glide(0, -8, 400, 'ease-in'); chorusT = setTimeout(() => { $('say').textContent = `${mouse.matches ? 'Click' : 'Tap'} on another house!`; drift.cancel(); drift = glide(8, 0, 600, 'cubic-bezier(.2, .8, .3, 1)'); }, 420); }, 8000); };
  function tell() { const o = band.filter(b => b.on), left = 6 - o.length; $('all').classList.toggle('night', !left);
    if (o.some(b => !buf[key(b.p)])) say('Tuning up…'); else if (!o.length) say(`${mouse.matches ? 'Click' : 'Tap'} a house to begin.`); else if (!left) allIn(); else if (newest && by[newest].on) { say(`The ${who[newest]} the concert!`); nudge(); } else say(`${list(o.map(b => b.name))} playing, ${left} still asleep`); }
  function toggle(p, v = !by[p].on) { const b = by[p]; if (b.on === v) return; wake(); b.on = v; $('b-' + p).setAttribute('aria-pressed', v); S?.set(p, v); v ? play(p) : hush(p); newest = v ? p : null; tell(); if (v && band.every(x => x.on)) finale(); }
  const press = p => { if (!up) return; if (scene < 4) begin(); stopParade(); endWind(); toggle(p); };
  let parade = []; const stopParade = () => { parade.forEach(clearTimeout); parade = []; };
  function everyone() { endWind(); const go = parade.length || band.every(b => b.on); stopParade(); if (go) return windDown(); wake();
    ['drums', 'bass', 'piano', 'vibes', 'sax', 'bells'].filter(p => !by[p].on).forEach((p, i, a) => { const f = () => { toggle(p, true); if (i === a.length - 1) parade = []; }; if (i) parade.push(setTimeout(f, i * 1111)); else f(); }); }
  let lastShake = -9; function shake() { const n = performance.now() / 1000; if (n - lastShake < 1.2) return; lastShake = n; wake(); S?.shake(); if (!(buf.fill instanceof AudioBuffer)) return;
    const s = ac.createBufferSource(), g = ac.createGain(), at = running ? nextBeat() : ac.currentTime + .02; s.buffer = buf.fill; const pace = running ? Math.max(.8, Math.min(1.3, M.SPB / spb())) : 1; s.playbackRate.value = pace; g.gain.value = running ? now_().slow ? .4 : .7 : .55; s.connect(g); g.connect(master); g.connect(room); s.start(at);
    if (running) { const b = bus.gain; b.cancelScheduledValues(ac.currentTime); b.setTargetAtTime(.4, at, .06); b.setTargetAtTime(1, at + M.SPB / pace * 4 - .02, .03); } }
  addEventListener('soundflip', () => { muted = root.classList.contains('muted'); if (ac) master.gain.setTargetAtTime(muted ? 0 : 1.05, ac.currentTime, .02); });
  function zoom() { S?.zoom(S.zoomed ? 0 : 1); }
  $('band').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.p); });
  let aimed = null; const aim = p => { aimed = p; S?.focus(p); };
  $('band').addEventListener('focusin', e => aim(e.target.matches(':focus-visible') ? e.target.dataset.p : null)); $('band').addEventListener('focusout', () => aim(null));
  $('all').onclick = everyone; $('shake').onclick = shake; $('zoom').onclick = zoom;
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && !e.key.startsWith('Arrow')) return; const k = e.key.toLowerCase(), i = '123456'.indexOf(k);
    if ((k === 'enter' || k === ' ') && e.target.closest?.('button')) return; if (k === 'm') return $('mute').click(); if (k === 'd' && scene > 1) return $('dark').click();
    if (scene < 3) { if (k === 'escape' || k === 'enter' || k === ' ') skip(); else if (i >= 0 && k && ready()) press(band[i].p); return; }
    if (scene < 4 && i < 0 && !k.startsWith('arrow')) return; // the other keys arrive with their buttons
    if (i >= 0 && k) press(band[i].p); else if (k === 's') shake(); else if (k === 'z') zoom(); else if (k === 'e') everyone(); else if (k === 'n') turnTo(1); else if (k === 'p') turnTo(-1); else if (k.startsWith('arrow') && e.target.closest?.('#songs')) turnTo(k === 'arrowleft' || k === 'arrowdown' ? -1 : 1); else if (k === 'arrowleft') S?.turn(-.8); else if (k === 'arrowright') S?.turn(.8); });

  // ---------- Night sky: twinkling stars, and Santa passing every 20 seconds ----------
  const deer = (x, y, lead) => `<g transform="translate(${x} ${y})" fill="#bd7d4d" stroke-linecap="round" stroke-linejoin="round"><g fill="none" stroke="#a5673b" stroke-width="2.6"><path class="leg fore" d="M25 26L33 30L31 36M24 27L29 34L26 38"/><path class="leg hind" d="M11 26L4 30L1 35M13 27L8 34L4 37"/></g><ellipse cx="18" cy="23.5" rx="11.5" ry="5.6"/><path d="M22 21L31 9L36 13L29 27Z"/><ellipse cx="36" cy="11.5" rx="5.6" ry="3.1" transform="rotate(16 36 11.5)"/><path d="M31 9L26 9L30 12Z"/><circle cx="6.5" cy="20" r="2.2" fill="#fff3dc"/><path d="M32 9C30 5 31 2 28 -1M31 5L35 0M30.5 4L25.500 3" fill="none" stroke="#f4e0b8" stroke-width="1.5"/><path d="M25 17L31 22" stroke="#d3262c" stroke-width="2.6"/><circle cx="36" cy="10.500" r=".8" fill="#1d2536"/><circle cx="41.300" cy="13" r="${lead ? 2.3 : 1.3}" fill="${lead ? '#ff4038' : '#1d2536'}"/></g>`;
  $('santa').innerHTML = [[-6, 50, 1.6], [-15, 57, 1.1], [-22, 47, 1.4], [-33, 55, .9], [-41, 60, 1.2], [-54, 53, .8], [-65, 61, .9]].map(([x, y, r], i) => `<circle class="dust" cx="${x}" cy="${y}" r="${r}" fill="#ffe6a1" style="animation-delay:${-i * .37}s"/>`).join('')
    + '<path d="M54 31C74 39 90 31 108 30.500S138 36 156 35.500S186 27 204 26.500S236 32 252 31.500" fill="none" stroke="#e9b23c" stroke-width="1.2"/>'
    + '<path d="M11 44C5 28 14 22 19 18L26 18C32 24 35 34 32 44Z" fill="#a8743f"/><path d="M18 20H27" stroke="#f3cf78" stroke-width="2"/>'
    + '<ellipse cx="42" cy="34" rx="9" ry="11" fill="#dc3038"/><circle cx="43.500" cy="20" r="5.200" fill="#f3c9a5"/><path d="M38 20Q43 24 49 21Q50 30 43 31Q37 29 38 20Z" fill="#fff"/><circle cx="46" cy="18.800" r=".7" fill="#1d2536"/><path d="M38 17L49 17Q46 7 37 8Q32 9 31 14Q35 12 38 17Z" fill="#dc3038"/><rect x="37" y="15" width="13" height="3" rx="1.500" fill="#fff"/><circle cx="31" cy="14" r="2.200" fill="#fff"/>'
    + '<g class="arm"><path d="M42 32L53 31" stroke="#c9252d" stroke-width="4.500" stroke-linecap="round"/><circle cx="54" cy="31" r="2.500" fill="#fff"/></g>'
    + '<path d="M18 53V60M50 53V60M4 60H58Q69 60 68 51" fill="none" stroke="#e9b23c" stroke-width="2.200" stroke-linecap="round"/><path d="M5 32Q4 52 16 54H51Q63 54 65 38Q58 43 51 41H24Q16 40 14 30Q8 27 5 32Z" fill="#a8182a" stroke="#f3cf78" stroke-width="1.500" stroke-linejoin="round"/>'
    + [80, 128, 176, 224].map((x, i) => `<g class="bob" style="animation-delay:${-i * .45}s">${deer(x, 16 - i * 2 + (i % 2 ? 3.6 : -3.6), i === 3)}</g>`).join('');
  const FLY = 10.6, EVERY = 21.6; let born = Infinity;
  // Tap Santa: he waves, and a present floats down under a little parachute and settles in the snow
  let lastGift = -9999; let gifts = 0;
  // Kraft-paper wrappings: cream, dusty blue, spotted red, starry mustard and forest green. Each: paper, ribbon, pattern, ribbon both ways
  const spots = [[11, 53], [14.5, 60], [24.5, 53], [28, 60], [11, 61.5], [29.5, 53.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#f6dcae"/>`).join(''), stars = [[12.5, 55], [27, 54], [13, 61], [28, 61]].map(([x, y]) => `<path d="M${x - 1.7} ${y}h3.400M${x} ${y - 1.7}v3.400M${x - 1.1} ${y - 1.1}l2.200 2.200M${x + 1.1} ${y - 1.1}l-2.200 2.200" stroke="#fbecc4" stroke-width=".55"/>`).join('');
  const PAPER = [['#f1e8d2', '#c5413a', ''], ['#4a738d', '#c5413a', ''], ['#cb4a41', '#e2cb98', spots, 1], ['#d29f3a', '#1f5c3e', stars], ['#2d6e4a', '#c5413a', '', 1]];
  function hoho(x, y) { const el = $('santa'); if (el.style.visibility !== 'visible' || S?.zoomed) return; const b = el.getBoundingClientRect(), k = b.width / 275, now = performance.now(); if (x < b.left - 14 || x > b.right + 14 || y < b.top - 16 || y > b.bottom + 16 || now - lastGift < 900) return;
    el.classList.remove('wave'); void el.getBoundingClientRect(); el.classList.add('wave'); clearTimeout(hoho.t); hoho.t = setTimeout(() => el.classList.remove('wave'), 2400); lastGift = now;
    const w = innerWidth, h = innerHeight, v = S.view(), x0 = b.left + 22 * k, y0 = b.top + 40 * k, nav = document.querySelector('nav').getBoundingClientRect(), tall = Shape() === 'tall';
    // It comes down beside the globe, or on a phone in the snow below the buttons
    const wide = v.R * 1.2, side = x0 < v.x ? -1 : 1, x1 = tall ? Math.max(30, Math.min(w - 30, x0 + 26)) : Math.max(24, Math.min(w - 24, Math.abs(x0 + 30 - v.x) < wide ? v.x + side * wide : x0 + 30)), y1 = tall ? Math.min(h - 14, nav.bottom + 44) : Math.min(h - 20, v.y + v.R * 1.13), [box, bow, print, cross] = PAPER[gifts++ % 5];
    const gift = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); gift.setAttribute('class', 'gift'); gift.setAttribute('viewBox', '0 0 40 66'); gift.setAttribute('aria-hidden', 'true');
    gift.innerHTML = `<g class="chute"><path d="M4 19 15 42M36 19 25 42M20 19V40" fill="none" stroke="#f3e6c8" stroke-width=".9"/><path d="M3 20C3 7 11 2 20 2S37 7 37 20Q31 16 26 20Q20 16 14 20Q9 16 3 20Z" fill="#fff6e6"/><path d="M14 20C13 11 16 4 20 2C24 4 27 11 26 20Q20 16 14 20Z" fill="#d3303a"/></g><g stroke-linejoin="round" stroke-linecap="round"><rect x="8.500" y="46" width="23" height="18.500" rx="1.300" fill="${box}"/>${print}${cross ? `<path d="M8.500 56.500h23" stroke="${bow}" stroke-width="3" stroke-linecap="butt"/>` : ''}<path d="M25.500 46h4.700q1.300 0 1.300 1.300v15.900q0 1.300-1.300 1.300h-4.700Z" fill="rgba(14,20,50,.17)"/><rect x="7.300" y="43" width="25.400" height="6" rx="1.200" fill="${box}"/><path d="M25.500 43h6q1.200 0 1.200 1.200v3.600q0 1.200-1.200 1.200h-6Z" fill="rgba(14,20,50,.13)"/><path d="M8 49.400h24" stroke="rgba(14,20,50,.24)" stroke-width=".8"/><path d="M18 43V64.500" stroke="${bow}" stroke-width="3.800" stroke-linecap="butt"/><path d="M17 42 12.500 47.500 14.800 47.300 15.800 49.300 18.500 43ZM19 42 23.500 47.500 21.300 47.300 20.200 49.300 17.500 43Z" fill="${bow}"/><path d="M18 42.500C11 43.500 8.500 36.500 12 35.500S17 38.500 18 42.500C19 38.500 20.500 34.500 24 35.500S25 43.500 18 42.500Z" fill="${bow}"/><path d="M17 41.500C13.500 41 12 38.500 13 37.800S16 39.500 17 41.500M19 41.500C22.500 41 24 38.500 23 37.800S20 39.500 19 41.500" fill="rgba(14,20,50,.2)"/><rect x="16.200" y="40.300" width="3.600" height="3.400" rx="1.100" fill="${bow}" stroke="rgba(14,20,50,.22)" stroke-width=".5"/></g>`;
    document.querySelector('header').before(gift); const T = 2400 + (y1 - y0) * 2.6, at = u => { const q = u * u * (3 - 2 * u), sway = Math.sin(u * 11) * (1 - u); return `translate(${x0 + (x1 - x0) * q + sway * 13}px,${y0 + (y1 - y0) * (u * .82 + u * u * .18)}px) translate(-50%,-100%) rotate(${sway * 9}deg) scale(${.55 + .45 * Math.min(1, u * 6)})`; };
    gift.animate(Array.from({ length: 31 }, (_, i) => ({ transform: at(i / 30) })), { duration: T, fill: 'forwards' }); const chute = gift.querySelector('.chute');
    chute.animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 120, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'both' }); chute.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.1, .15)', opacity: 0 }], { duration: 600, delay: T, easing: 'ease-in', fill: 'forwards' });
    gift.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1200, delay: T + 6000, fill: 'forwards' }).onfinish = () => gift.remove(); }
  function night(t) { const c = $('stars').getContext('2d'), el = $('santa'), w = innerWidth, h = innerHeight; c.clearRect(0, 0, w, h); shade(c);
    // Small stars pulse and now and then flare into a cross; the golden sparkles swell and shrink.
    glints.forEach((g, i) => { const wave = still.matches ? .6 : .5 + .5 * Math.sin(t * g.s * 1.7 + g.p), { x, y, z } = g;
      if (g.big) { const q = z * (.55 + .6 * wave); c.globalAlpha = .3 + .7 * wave; c.fillStyle = '#ffe6a1'; c.beginPath(); for (let j = 0; j < 8; j++) { const l = j % 2 ? q * .16 : q; c.lineTo(x + Math.sin(j * .785) * l, y - Math.cos(j * .785) * l); } c.fill(); return; }
      c.fillStyle = c.strokeStyle = '#f3f8ff'; c.globalAlpha = .12 + .88 * wave * wave; c.beginPath(); c.arc(x, y, z * (.75 + .35 * wave), 0, 7); c.fill();
      if (i % 4 === 0 && !still.matches) { const a = wave ** 10, l = z * 4.2 * a; if (a > .05) { c.lineWidth = .9; c.globalAlpha = a * .8; c.beginPath(); c.moveTo(x - l, y); c.lineTo(x + l, y); c.moveTo(x, y - l); c.lineTo(x, y + l); c.stroke(); } } }); c.globalAlpha = 1;
    if (still.matches) { el.style.visibility = 'hidden'; return; }
    const s = t - born, u = !(s >= 0) ? 2 : s % EVERY / FLY; el.style.visibility = u < 1 ? 'visible' : 'hidden'; if (u >= 1) return;
    // One even bow across the sky, like a rainbow: it keeps bending all the way, climbing in, level over the globe, and diving out
    const W = Math.max(185, Math.min(290, w * .21)), span = w + W * 1.3, A = Math.min(h * .3, span * .15), v = 2 * u - 1, slope = Math.atan(4 * A * v / span);
    el.style.transform = `translate(${u * span - W}px,${lane + A * v * v + Math.sin(t * 2.6) * 2.5}px) rotate(${slope}rad)`; }

  // ---------- The opening: a story in four scenes ----------
  // 1 somewhere inside a snow globe · 2 a concert awaits · 3 the invitation · 4 the concert
  let since = 0, quiet = 0, eager = !!root.dataset.hurry; const ready = () => up && drawn > 3;
  function show(n) { if (n === 3 && scene === 1) { const o = +getComputedStyle($('once')).opacity; if (o > .02) $('once').animate([{ opacity: o }, { opacity: 0 }], 400); } scene = n; since = performance.now(); root.dataset.scene = n; if (n >= 3) { try { localStorage.setItem('jolly-jingle-story', 'told'); } catch {} quiet = since; tell(); } if (n === 4) born = since / 1000 + (told ? 3 : 18); } // on a first visit Santa saves his entrance for the finale, unless it is long in coming
  const told = root.classList.contains('told');
  const opened = () => +root.dataset.open || 0;
  function unwrap() { if (!opened() || act) return; act = 1; wake(); prelude(); } addEventListener('unwrap', unwrap); unwrap();
  // Skip on the opening screen (for anyone who has seen the story) goes straight to the village; elsewhere a tap skips once the words have had a moment
  function skip(e) { if (!opened() || !root.dataset.hurry && performance.now() - opened() < 900) return; eager = true; if (scene === 1) root.dataset.hurry = 1; }
  $('intro').addEventListener('click', skip);
  const stir = () => { if (!root.classList.contains('beckon')) quiet = performance.now(); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, stir, { passive: true });
  // The first house: every hint goes at once, the title slips to its corner and the view draws in.
  function begin() { hushPrelude(); setTimeout(() => { if (!found && !S?.zoomed) S?.hint(); }, 3600); root.classList.remove('beckon'); S?.invite(0); show(4); if (Shape() === 'tall' || still.matches) return root.classList.remove('centre'); root.classList.add('turning'); setTimeout(() => root.classList.remove('centre', 'turning'), 260); }
  function direct(now) { if (up) drawn++; if (drawn < 4) return; if (drawn === 4) plinth();
    if (scene === 1) { if (opened() && !root.dataset.hurry && now - opened() > 3500) { show(2); shimmer(); } }
    else if (scene === 2) { if (now - since > 2700 && (buf.piano || now - since > 6000)) show(3); }
    else if (scene === 3) { const g = still.matches ? .8 : Math.min(1, Math.max(0, (now - since - 1300) / 700)) * (.5 - .5 * Math.cos((now - since - 1300) / 1000 * 2.7)); S?.invite(g); if (S) { const b = $('globe').getBoundingClientRect(), q = b.width / innerWidth, [x, y] = S.spot('piano'); $('hand').style.transform = `translate(${b.left + x * q}px,${b.top + y * q}px)`; } if (now - quiet > 4000) root.classList.add('beckon'); }
    if (scene < 3 && ready()) { root.classList.add('ready'); if (eager && now - opened() > 650) show(3); } }
  // The finale: Santa, and gold dust all around the glass
  function finale() { const t = performance.now() / 1000; S?.celebrate();
    const u = t < born ? 9 : (t - born) % EVERY / FLY; if (u > 1) born = t + .3; else if (u > .3) setTimeout(() => { born = performance.now() / 1000; }, (1 - u) * FLY * 1000 + 250); } // already late in a pass: finish it, then come round again

  // ---------- Every frame: read the song position, move whoever just played ----------
  let prev = performance.now(), shown = null;
  // `step` is the dancers' own count. It never jumps: between songs it eases on to the next even beat, and waits there.
  function tick(now) { const dt = Math.max(.001, (now - prev) / 1000); prev = now; direct(now); dusk(dt); night(now / 1000);
    if (running && ac) { const lat = ac.outputLatency || ac.baseLatency || 0, t = ac.currentTime - lat, e = wind ? Math.max(0, t - wind.at) : 0, pos = t - t0 - (1 - SLOW) * e * e / (2 * WIND);
      if (pos < 0) step += (measure - step) * Math.min(1, dt / Math.max(dt, -pos)); else { step = measure + Math.min(pos / spb(), now_().beats); for (const b of band) if (b.on && t >= b.from) for (const n of now_().parts[b.p]) if (n[4] > lastPos && n[4] <= pos && pos - n[4] < .4) { S?.note(b.p, n); cue[b.p] = (cue[b.p] || 0) + 1; } lastPos = pos; } }
    if (S) { S.step(dt, now / 1000, step); bank(); for (const [id, d] of [['prev', -1], ['next', 1]]) if (document.activeElement === $(id)) { const b = $('globe').getBoundingClientRect(), q = b.width / innerWidth, [x, y] = S.chevron(d); $(id).style.transform = `translate(${b.left + x * q}px,${b.top + y * q}px)`; } const h = S.hover || aimed; if (h !== shown) { shown = h; $('tag').style.opacity = h ? 1 : 0; if (h) $('tag').textContent = { sax: 'Saxophone', bass: 'Double bass', vibes: 'Vibraphone', bells: 'Bells' }[h] || by[h].name; } if (h) { const b = $('globe').getBoundingClientRect(), q = b.width / innerWidth, [ax, ay] = S.anchor(h), x = b.left + ax * q, y = b.top + ay * q; $('tag').style.transform = `translate(${x}px,${Math.max(30, y)}px) translate(-50%,-50%)`; }
      const z = String(S.zoomed); if ($('zoom').getAttribute('aria-pressed') !== z) { $('zoom').setAttribute('aria-pressed', z); document.body.classList.toggle('in', S.zoomed); } }
    requestAnimationFrame(tick); }
  tell(); requestAnimationFrame(tick);
  window.__band = { get S() { return S; }, get scene() { return scene; }, get out() { return [ac, lim?.tap]; }, get prelude() { return [act, lull?.out.gain.value]; }, get inset() { return S.inset; }, band, cue, get song() { return song; }, clock: () => ({ t0, due, step, pos: ac ? ac.currentTime - t0 : 0, length: now_().length }), state: () => ({ running, tuned, ac: ac?.state, t: ac?.currentTime, bufs: Object.keys(buf) }) };
}
