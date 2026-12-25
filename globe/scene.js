/* The snow globe: village, weather and the way each house moves to its part. */
// Built in small steps: each `yield` lets the page breathe, so a tap is answered even while the village is going up.
window.GlobeScene = function* (canvas, on, songs) {
  const T = THREE, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = 6, CY = 2.2, rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261224);
  const rr = (a, b) => a + (b - a) * rand(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .3, 120);
  const globe = new T.Group(), town = new T.Group(); scene.add(globe); globe.add(town);

  // ---------- Paint box ----------
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const dabs = (g, w, h, n, cols, s, a = .12) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * rand(); g.fillStyle = cols[rand() * cols.length | 0]; g.beginPath(); g.ellipse(rand() * w, rand() * h, s * rr(.4, 1.6), s * rr(.15, .5), rr(-.5, .5), 0, 7); g.fill(); } g.globalAlpha = 1; };
  const lam = (color, o = {}) => new T.MeshLambertMaterial({ color, ...o });
  const snowM = lam('#f4f8ff'), wood = lam('#8a5230'), dark = lam('#1d2536'), pine = lam('#2a7253'), brick = lam('#a8432f'), gold = lam('#e9b23c', { emissive: '#6b4300' }), red = lam('#c9252d'), skin = lam('#f3c9a5');
  const glowT = tex(cv(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.18, 'rgba(255,255,255,.6)'); r.addColorStop(.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  const glow = (color, size, op) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowT, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); s.scale.setScalar(size); return s; };
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent && parent.add(m); return m; };
  const ball = new T.SphereGeometry(1, 14, 10), box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 10);
  const blob = (p, x, y, z, a, b, c, m = snowM) => { const s = mesh(ball, m, x, y, z, p); s.scale.set(a, b, c); return s; };
  const block = (p, m, x, y, z, a, b, c) => { const s = mesh(box, m, x, y, z, p); s.scale.set(a, b, c); return s; };
  const stripes = (a, b) => lam('#fff', { side: T.DoubleSide, map: tex(cv(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, h); } dabs(g, w, h, 60, ['#fff', '#642'], 14); })) });
  const redStripe = stripes('#cf2f33', '#fdf3e2'), greenStripe = stripes('#256b4c', '#fdf3e2');

  yield;
  // ---------- Lights ----------
  const hemi = new T.HemisphereLight('#bcd3ff', '#7280ad', 2); scene.add(hemi);
  const moon = new T.DirectionalLight('#dbe6ff', 1.75); moon.position.set(-7, 13, 11); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; moon.shadow.radius = 5;
  Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 2, far: 32 }); scene.add(moon);
  const treeL = new T.PointLight('#ffb14a', 5, 7, 1.6); treeL.position.set(0, 1.6, 2.6); town.add(treeL);

  yield;
  // ---------- Ground, sky, glass and base ----------
  const groundT = tex(cv(1024, 1024, (g, w, h) => { g.fillStyle = '#e9f0fb'; g.fillRect(0, 0, w, h); dabs(g, w, h, 1500, ['#b9cdec', '#ffffff', '#cbdaf3', '#fff'], 34, .35);
    // Footprints wander between the stalls and the tree.
    g.fillStyle = '#9fb6dd'; [[180, 700, 420, 640], [840, 720, 610, 640], [430, 900, 520, 690], [330, 420, 470, 560], [700, 400, 560, 560], [600, 930, 760, 760]].forEach(([a, b, c, d]) => { const n = 13, an = Math.atan2(d - b, c - a); for (let i = 0; i < n; i++) { const t = i / n, k = i % 2 ? 6 : -6; g.globalAlpha = .55; g.beginPath(); g.ellipse(a + (c - a) * t - Math.sin(an) * k, b + (d - b) * t + Math.cos(an) * k + Math.sin(t * 6) * 9, 5.5, 3.2, an, 0, 7); g.fill(); } }); g.globalAlpha = 1; }));
  // One continuous sheet of snow: drifts swell out of it and ease back to nothing, so there are no seams.
  const drifts = Array.from({ length: 26 }, () => { const a = rr(0, 6.28), r = rr(4.5, 5.25), w = rr(.3, .65), h = rr(.08, .2); rand(); return [Math.cos(a) * r * .9, Math.sin(a) * r * .9, .8 + w * 1.2, h * 1.5]; }); drifts.push([4.35, 1.3, 1.0, .1]);
  const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lie = (x, z) => { let y = 0; for (const [a, b, w, h] of drifts) { const d = ((x - a) ** 2 + (z - b) ** 2) / (w * w); if (d < 1) y += h * (1 - d) ** 3; } const r = Math.hypot(x, z); return .3 * (1 - Math.exp(-y / .3)) * (1 - ease((r - 4.75) / .65)) - .1 * ease((r - 4.9) / .53) ** 2; };
  { const RN = 72, AN = 160, P = [], U = [], I = []; for (let i = 0; i <= RN; i++) { if (i % 9 === 0) yield; for (let j = 0; j < AN; j++) { const r = 5.43 * i / RN, a = j / AN * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, lie(x, z), z); U.push(.5 + x / 11.24, .5 - z / 11.24); if (i < RN) { const p = i * AN + j, q = i * AN + (j + 1) % AN; I.push(p, q, p + AN, q, q + AN, p + AN); } } }
    yield;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); for (let j = 0; j < AN; j++) g.attributes.normal.setXYZ(j, 0, 1, 0); mesh(g, lam('#fff', { map: groundT }), 0, 0, 0, town).castShadow = false; }
  const prof = []; for (let i = 14; i >= 0; i--) { const y = -.1 - 1.2 * i / 14; prof.push(new T.Vector2(Math.sqrt(R * R * .966 - (y - CY) ** 2), y)); }
  mesh(new T.LatheGeometry(prof, 72), lam('#dfe9f8', { side: T.DoubleSide }), 0, 0, 0, town).castShadow = false;


  const skyT = tex(cv(2048, 1024, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#0c2f6b'); d.addColorStop(.38, '#174f93'); d.addColorStop(.62, '#4a8fc2'); d.addColorStop(1, '#8fc0dd'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8058; i++) rand(); /* keeps the scenery drawn after this where it has always stood */ }));
  // Only a breath of blue in the glass, so the night (and the sleigh) shows through from behind
  const air = mesh(new T.SphereGeometry(R * .985, 64, 40), new T.MeshBasicMaterial({ map: skyT, side: T.BackSide, transparent: true, opacity: .22, depthWrite: false }), 0, CY, 0, globe, false); air.renderOrder = -2;

  const glass = mesh(new T.SphereGeometry(R, 72, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } },
    vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    // Fresnel rim, then a sheen that hugs the curve at upper left: a long tapering streak with a finer one inside it, and a faint answer lower right.
    fragmentShader: `varying vec3 n,v; uniform float k;
      float streak(vec2 p, float mid, float half_, float rad, float thick) { float a = atan(p.y, p.x) - mid; float e = clamp(1. - (a * a) / (half_ * half_), 0., 1.), t = thick * sqrt(e); float d = length(p) - (rad - t); return smoothstep(-t - .004, -t * .1, d) * (1. - smoothstep(t * .72, t + .004, d)) * smoothstep(0., .3, e); }
      void main() { vec3 N = normalize(n); float f = pow(1. - max(dot(N, v), 0.), 3.2);
        float w = streak(N.xy, 2.42, .5, .9, .038) * .62 + streak(N.xy, 2.36, .3, .775, .011) * .3;
        float c = streak(N.xy, -.72, .42, .92, .014) * .3;
        gl_FragColor = vec4(mix(vec3(.62, .82, 1.), vec3(1.), clamp(w * 2., 0., 1.)), (f * .75 + w + c) * k); }` }), 0, CY, 0, globe, false); glass.renderOrder = 20;

  for (let i = 0; i < 1260; i++) rand(); // keeps the scenery drawn after this where it has always stood
  const V2 = a => a.map(p => new T.Vector2(...p));
  // A brick-red lacquered stand. The gold is real metal to the renderer: it mirrors a small painted room of candlelight and night sky.
  const pm = new T.PMREMGenerator(gl), envC = tex(cv(512, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#2b3c66'); d.addColorStop(.42, '#8c7a6a'); d.addColorStop(.52, '#f3dcb0'); d.addColorStop(.6, '#6e4a2c'); d.addColorStop(1, '#2a1a14'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (const [x, y, a, b, c] of [[60, 50, 60, 34, '#fffaf0'], [190, 84, 26, 60, '#fff0cc'], [330, 60, 70, 20, '#ffe9bd'], [440, 90, 24, 50, '#fff7e4']]) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(.6, c); q.addColorStop(1, 'rgba(255,240,205,0)'); g.save(); g.translate(x, y); g.scale(a, b); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } }));
  yield; envC.mapping = T.EquirectangularReflectionMapping; const env = pm.fromEquirectangular(envC).texture; pm.dispose();
  const lacquer = new T.MeshPhongMaterial({ color: '#b04631', emissive: '#2c0d07', specular: '#6a3a2e', shininess: 34 }), gilt = new T.MeshStandardMaterial({ color: '#e2a640', metalness: 1, roughness: .27, envMap: env, envMapIntensity: 1.25 });
  mesh(new T.LatheGeometry(V2([[0, -2.75], [5.88, -2.75], [5.97, -2.67], [5.95, -2.55], [5.84, -2.44], [5.7, -2.4]]), 96), lacquer, 0, 0, 0, globe);
  // The middle of the stand is a drum of its own: it turns on its axis between the gold trims, and carries the songs engraved round it.
  const drum = new T.Group(), RIM = [[5.6, -2.36], [5.5, -2.26], [5.41, -2.08], [5.34, -1.86], [5.29, -1.6], [5.27, -1.4], [5.28, -1.2]], swell = y => { let i = 0; while (i < RIM.length - 2 && y > RIM[i + 1][1]) i++; const [a, b] = [RIM[i], RIM[i + 1]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); }; globe.add(drum);
  mesh(new T.LatheGeometry(V2(RIM), 96), lacquer, 0, 0, 0, drum);
  mesh(new T.LatheGeometry(V2([[5.24, -1.27], [5.36, -1.26], [5.44, -1.2], [5.45, -1.16], [5.49, -1.14], [5.5, -.98], [5.46, -.96], [5.45, -.9], [5.34, -.82], [5.1, -.76], [4.9, -.8]]), 120), gilt, 0, 0, 0, globe);
  for (const [q, y, t] of [[5.66, -2.38, .055], [5.31, -1.33, .024]]) mesh(new T.TorusGeometry(q, t, 12, 120), gilt, 0, y, 0, globe).rotation.x = Math.PI / 2;
  const plates = [], seats = [];
  { const n = 104, im = new T.InstancedMesh(new T.SphereGeometry(.05, 12, 10), new T.MeshStandardMaterial({ color: '#ffd98c', metalness: 1, roughness: .2, envMap: env, envMapIntensity: 1.5 }), n), d = new T.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.28319; d.position.set(Math.sin(a) * 5.5, -1.06, Math.cos(a) * 5.5); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } globe.add(im);
    // Sparkles pressed into the lacquer and filled with gold leaf: a bruised lip around each, a shadow just inside its upper edge.
    const N = 256, C = N / 2, sparkle = (g, tips) => { g.beginPath(); const m = tips.length; for (let i = 0; i < m; i++) { const a = i / m * 6.28319, b = (i + .5) / m * 6.28319, e = (i + 1) / m * 6.28319, P = (t, q) => [C + Math.sin(t) * q * 104, C - Math.cos(t) * q * 104], k = m > 4 ? .33 : .24; i || g.moveTo(...P(a, tips[0])); g.quadraticCurveTo(...P(a + (b - a) * .3, k), ...P(b, k)); g.quadraticCurveTo(...P(e - (e - b) * .3, k), ...P(e, tips[(i + 1) % m])); } g.closePath(); };
    // Gold leaf pressed into whatever shape fill(g) draws; k sets the size of the tool marks
    const leaf = (g, w, h, k, fill) => { g.clearRect(0, 0, w, h); fill(g); g.globalCompositeOperation = 'source-atop'; const d = g.createLinearGradient(0, h * .12, 0, h * .88); d.addColorStop(0, '#d99a35'); d.addColorStop(.45, '#fff0bf'); d.addColorStop(.62, '#e8b048'); d.addColorStop(1, '#ffdf94'); g.fillStyle = d; g.fillRect(0, 0, w, h);
      for (let i = 0, n = 420 * w / h; i < n; i++) { const q = (i * 7919 % 9973) / 9973, z = (i * 104729 % 991) / 991; g.fillStyle = i % 2 ? 'rgba(255,250,220,.2)' : 'rgba(120,66,10,.16)'; g.fillRect(q * w, z * h, (2 + i % 4) * k, (1 + i % 2) * k); } // the crinkle of leaf
      // the upper edge of the cut throws a shadow down into it
      const inv = cv(w, h, c => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; fill(c); }); g.shadowColor = 'rgba(66,18,2,.95)'; g.shadowBlur = 7 * k; g.shadowOffsetX = 3 * k; g.shadowOffsetY = 6 * k; g.drawImage(inv, 0, 0); g.shadowColor = 'transparent'; g.globalCompositeOperation = 'source-over'; };
    const bruise = (g, w, h, k, fill) => { g.clearRect(0, 0, w, h); for (const [c, y, b] of [['rgba(60,12,4,.75)', -4, 5], ['rgba(255,176,146,.85)', 5, 4]]) { g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; fill(g); } g.shadowColor = 'transparent'; g.globalCompositeOperation = 'destination-out'; fill(g); g.globalCompositeOperation = 'source-over'; };
    const star8 = tips => g => { g.fillStyle = '#000'; sparkle(g, tips); g.fill(); }, foil = tips => tex(cv(N, N, g => leaf(g, N, N, 1, star8(tips)))), lip = tips => tex(cv(N, N, g => bruise(g, N, N, 1, star8(tips))));
    const goldLeaf = (map, o) => new T.MeshStandardMaterial({ map, metalness: .7, roughness: .34, envMap: env, envMapIntensity: 1.7, emissive: '#7a4a10', emissiveIntensity: .55, transparent: true, depthWrite: false, ...o });
    // ---- The songs. Each title sits in its own share of the drum, with a note before it and a chevron either side.
    const PX = 220, HT = .84, MID = -1.8, FACE = '"IM Fell English", Georgia, serif';
    const pen = document.createElement('canvas').getContext('2d'); pen.font = `100px ${FACE}`;
    const sizes = songs.map(title => { const em = pen.measureText(title).width / 100, size = Math.min(.69, 6 / em), wide = em * size, note = size * .74, half = (wide + note) / 2 / 5.32; return { size, wide, note, half, reach: half + .135 }; });
    // Longer titles take a longer share, so the starry gap between one song and the next is always the same
    const GAP = (6.28319 - sizes.reduce((q, p) => q + p.reach * 2, 0)) / songs.length; { let a = -sizes[0].reach; for (const p of sizes) { seats.push(a + p.reach); a += p.reach * 2 + GAP; } }
    for (const [i, title] of songs.entries()) { yield; const { size, wide, note, half, reach } = sizes[i], all = wide + note, w = Math.ceil((all + .5) * PX), h = Math.ceil(HT * PX), k = PX / 256 * size * 1.05;
      const letters = g => { g.fillStyle = '#000'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `${size * PX}px ${FACE}`; g.fillText(title, (.25 + note) * PX, h * .5 + size * PX * .25, wide * PX + 2);
        const u = size * PX, x = .25 * PX, y = h * .5 + u * .2; g.beginPath(); g.ellipse(x + u * .13, y, u * .135, u * .098, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + u * .2, y - u * .02); g.lineTo(x + u * .2, y - u * .56); g.lineTo(x + u * .245, y - u * .56); g.quadraticCurveTo(x + u * .27, y - u * .4, x + u * .4, y - u * .31); g.quadraticCurveTo(x + u * .46, y - u * .22, x + u * .38, y - u * .08); g.quadraticCurveTo(x + u * .41, y - u * .24, x + u * .245, y - u * .33); g.lineTo(x + u * .245, y); g.closePath(); g.fill(); };
      const arrow = way => g => { g.strokeStyle = '#000'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(64 - way * 15, 30); g.lineTo(64 + way * 15, 64); g.lineTo(64 - way * 15, 98); g.stroke(); };
      // A strip that hugs the drum: across it runs the angle, up it runs the profile
      const strip = (at, wd, ht, off) => { const g = new T.PlaneGeometry(1, 1, Math.max(4, Math.ceil(wd * 7)), 6), p = g.attributes.position, q = g.attributes.normal; for (let j = 0; j < p.count; j++) { const y = MID + p.getY(j) * ht, a = at + p.getX(j) * wd / 5.32, R0 = swell(y) + off; p.setXYZ(j, Math.sin(a) * R0, y, Math.cos(a) * R0); q.setXYZ(j, Math.sin(a) * .98, .2, Math.cos(a) * .98); } return g; };
      const cast = (cw, ch, kk, draw, at, wd, ht) => { const a = cv(cw, ch, () => {}), b = cv(cw, ch, () => {}), ta = tex(a), tb = tex(b); ta.anisotropy = tb.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); const gm = goldLeaf(ta), lm = new T.MeshBasicMaterial({ map: tb, transparent: true, depthWrite: false });
        const paint = () => { leaf(a.getContext('2d'), cw, ch, kk, draw); bruise(b.getContext('2d'), cw, ch, kk, draw); ta.needsUpdate = tb.needsUpdate = true; }; paint(); for (const [mat, o, order] of [[lm, .012, 2], [gm, .016, 3]]) { const x = mesh(strip(at, wd, ht, o), mat, 0, 0, 0, drum, false); x.receiveShadow = false; x.renderOrder = order; } return { gm, lm, paint }; };
      const A = seats[i], words = cast(w, h, k, letters, A, w / PX, HT), prev = cast(128, 128, .5, arrow(-1), A - reach, .5, .5), next = cast(128, 128, .5, arrow(1), A + reach, .5, .5);
      plates.push({ half, reach, words, arrows: [prev, next] }); }
    const quad = new T.PlaneGeometry(1, 1), kinds = [[[1, .52, 1, .52, 1, .52, 1, .52], []], [[1, .62, 1, .62], []]], add = (k, a, y, z) => kinds[k][1].push([a, y, z]);
    // Stars fill the lacquer between one song and the next: a bright one in the middle, smaller ones scattered to either side
    plates.forEach((p, i) => { const lo = seats[i] + p.reach + .05, hi = lo + GAP - .1, c = (lo + hi) / 2, r = (hi - lo) / 2, put = (k, u, y, z) => add(k, c + u * r, -1.8 + y, z);
      put(0, 0, 0, Math.min(.86, r * 5.3 * .98)); put(1, -.62, .27, .3); put(1, .62, -.26, .32); put(1, -.7, -.24, .17); put(1, .72, .25, .16); put(1, -.12, -.4, .12); put(1, .14, .39, .13); });
    for (const [tips, L] of kinds) { const gm = goldLeaf(foil(tips)), lm = new T.MeshBasicMaterial({ map: lip(tips), transparent: true, depthWrite: false });
      for (const [m, o] of [[lm, .012], [gm, .016]]) { const q = new T.InstancedMesh(quad, m, L.length); d.rotation.order = 'YXZ'; L.forEach(([a, y, z], i) => { const R0 = 5.285 + (-1.4 - y) * .2 + o + z * z * .012; d.position.set(Math.sin(a) * R0, y, Math.cos(a) * R0); d.rotation.set(-.21, a, 0); d.scale.setScalar(z); d.updateMatrix(); q.setMatrixAt(i, d.matrix); }); q.renderOrder = o > .013 ? 3 : 2; drum.add(q); } } }
  yield;
  // ---------- Houses ----------
  const PANE = '#293f5a', DRAPE = '#304866'; // unlit glass: under the moon this reads as #192D50, the drapes a shade lighter
  const S = 200, parts = {}, puffs = [];
  const outline = { // Gable silhouettes, from left eave to right eave
    tri: (w, h, g) => [[-w / 2, h], [0, h + g], [w / 2, h]],
    bell: (w, h, g) => { const s = new T.Path(); s.moveTo(-w / 2, h); s.bezierCurveTo(-w / 2, h + g * .42, -w * .3, h + g * .16, -w * .29, h + g * .56); s.bezierCurveTo(-w * .28, h + g * .82, -w * .14, h + g, 0, h + g); const p = s.getPoints(12).map(v => [v.x, v.y]); return [...p, ...p.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; },
    step: (w, h, g) => { const p = [], n = 4; for (let i = 0; i < n; i++) { const x = -w / 2 + i * w * .125; p.push([x, h + g * i / n], [x, h + g * (i + 1) / n]); } return [...p, ...p.slice().reverse().map(([x, y]) => [-x, y])]; }
  };
  function facade(o, W, H) {
    const map = document.createElement('canvas'), em = document.createElement('canvas'); for (const c of [map, em]) { c.width = W * S; c.height = H * S; }
    const g = map.getContext('2d'), e = em.getContext('2d'), X = x => (x + W / 2) * S, Y = y => (H - y) * S;
    g.fillStyle = o.color; g.fillRect(0, 0, W * S, H * S); dabs(g, W * S, H * S, 420, ['#fff', o.shade, o.shade, '#fff'], 30, .13); e.fillStyle = '#000'; e.fillRect(0, 0, W * S, H * S);
    const both = f => { f(g, 0); f(e, 1); };
    const garland = (x0, x1, y, sag = 0) => { const n = Math.ceil((x1 - x0) * 34); for (let i = 0; i <= n; i++) { const t = i / n, x = X(x0 + (x1 - x0) * t), yy = Y(y - sag * 4 * t * (1 - t)); g.fillStyle = ['#1e5b3f', '#2f7a54', '#17452f'][i % 3]; g.beginPath(); g.ellipse(x, yy + rr(-4, 4), 10, 6, rr(-1, 1), 0, 7); g.fill(); if (i % 5 === 2) { g.fillStyle = '#d3262c'; g.beginPath(); g.arc(x, yy + rr(-3, 5), 4.6, 0, 7); g.fill(); } if (i % 5 === 0) both((c, k) => { c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(x, yy + rr(-5, 3), 3.2, 0, 7); c.fill(); }); } };
    const pane = (x, y, w, h, arch) => { // x centre, y sill
      const path = (c, m) => { c.beginPath(); if (arch) { c.moveTo(X(x - w / 2) - m, Y(y) + m); c.lineTo(X(x - w / 2) - m, Y(y + h - w / 2)); c.arc(X(x), Y(y + h - w / 2), w / 2 * S + m, Math.PI, 0); c.lineTo(X(x + w / 2) + m, Y(y) + m); c.closePath(); } else c.rect(X(x - w / 2) - m, Y(y + h) - m, w * S + 2 * m, h * S + 2 * m); };
      g.fillStyle = '#fff6e6'; path(g, 9); g.fill(); g.fillStyle = PANE; path(g, 0); g.fill();
      const d = e.createLinearGradient(0, Y(y + h), 0, Y(y)); d.addColorStop(0, '#ffb63f'); d.addColorStop(.55, '#ffd774'); d.addColorStop(1, '#ff9a2c'); e.fillStyle = d; path(e, 0); e.fill(); };
    const win = (x, y, w, h, shut) => {
      if (shut) for (const s of [-1, 1]) { const sx = x + s * (w / 2 + .13); g.fillStyle = shut; g.fillRect(X(sx - .075), Y(y + h), .15 * S, h * S); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(X(sx - .06), Y(y + h * i / 8)); g.lineTo(X(sx + .06), Y(y + h * i / 8)); g.stroke(); } }
      pane(x, y, w, h);
      both(c => { c.fillStyle = c === g ? DRAPE : '#8a4a10'; c.beginPath(); c.moveTo(X(x), Y(y + h * .52)); c.lineTo(X(x - w * .2), Y(y)); c.lineTo(X(x + w * .2), Y(y)); c.fill(); });
      both((c, k) => { c.strokeStyle = k ? '#2a1400' : '#fff6e6'; c.lineWidth = 6; c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x), Y(y + h)); c.moveTo(X(x - w / 2), Y(y + h * .6)); c.lineTo(X(x + w / 2), Y(y + h * .6)); c.stroke(); });
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X(x), Y(y + h) - 9, w * .58 * S, 9, 0, Math.PI, 0); g.fill(); garland(x - w / 2 - .04, x + w / 2 + .04, y - .04); };
    (o.wins || []).forEach(w => win(...w));
    if (o.round) { const [x, y, r] = o.round; both((c, k) => { c.fillStyle = k ? '#ffc75a' : PANE; c.beginPath(); c.arc(X(x), Y(y), r * S, 0, 7); c.fill(); c.strokeStyle = k ? '#2a1400' : '#fff6e6'; c.lineWidth = 6; c.beginPath(); c.moveTo(X(x - r), Y(y)); c.lineTo(X(x + r), Y(y)); c.moveTo(X(x), Y(y - r)); c.lineTo(X(x), Y(y + r)); c.stroke(); }); g.lineWidth = 9; g.beginPath(); g.arc(X(x), Y(y), r * S, 0, 7); g.stroke(); }
    if (o.door) { const [x, c] = o.door, w = .42, h = .86; pane(x, 0, w, h, 1); g.fillStyle = c; g.beginPath(); g.moveTo(X(x - w / 2), Y(0)); g.lineTo(X(x - w / 2), Y(h - w / 2)); g.arc(X(x), Y(h - w / 2), w / 2 * S, Math.PI, 0); g.lineTo(X(x + w / 2), Y(0)); g.fill();
      e.fillStyle = '#000'; e.fillRect(X(x - w / 2) - 2, Y(h - w / 2), w * S + 4, h * S); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(h - w / 2)); g.stroke();
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; g.fillStyle = i % 4 ? '#3c8a5e' : '#e03a3a'; g.beginPath(); g.arc(X(x) + Math.cos(a) * 17, Y(.5) + Math.sin(a) * 17, i % 4 ? 7 : 5, 0, 7); g.fill(); } g.fillStyle = '#d3262c'; g.fillRect(X(x) - 6, Y(.5) + 13, 12, 13); }
    if (o.shop) { const [x, w] = o.shop, h = .62; pane(x, .2, w, h); const cols = ['#c9252d', '#256b4c', '#e9b23c']; for (let i = 0; i < 6; i++) { const px = x - w / 2 + w * (i + .5) / 6; both((c, k) => { c.fillStyle = k ? ['#b32310', '#2f5a1c', '#ffe08a'][i % 3] : cols[i % 3]; if (i % 2) c.fillRect(X(px) - 10, Y(.2) - 24 - i * 2, 20, 24 + i * 2); else { c.beginPath(); c.moveTo(X(px), Y(.2) - 52); c.lineTo(X(px) - 14, Y(.2)); c.lineTo(X(px) + 14, Y(.2)); c.fill(); } }); }
      both((c, k) => { c.strokeStyle = k ? '#2a1400' : '#fff6e6'; c.lineWidth = 6; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(X(x - w / 2 + w * i / 3), Y(.2)); c.lineTo(X(x - w / 2 + w * i / 3), Y(.2 + h)); c.stroke(); } }); garland(x - w / 2 - .05, x + w / 2 + .05, .15); }
    if (o.swag) garland(-W / 2 + .1, 0, o.swag, .12), garland(0, W / 2 - .1, o.swag, .12);
    return [tex(map), tex(em)];
  }
  function slab(L, D) { const g = new T.BoxGeometry(L, .14, D, 10, 1, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + .05 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 3) + .03 * Math.sin(p.getZ(i) * 9)); else p.setX(i, p.getX(i) * (1 + .03 * Math.sin(p.getZ(i) * 13))); g.computeVertexNormals(); return g; }

  function house(name, o) {
    const G = new T.Group(), body = new T.Group(), cap = new T.Group(); G.add(body); body.add(cap); G.position.set(...o.at); G.rotation.y = o.rot; G.scale.setScalar(1.17); town.add(G);
    const { w, h, g, D = 1.1 } = o, H = h + g, pts = outline[o.kind](w, h, g), sh = new T.Shape([[-w / 2, 0], ...pts, [w / 2, 0]].map(p => new T.Vector2(...p)));
    const [map, em] = facade(o, w, H), side = lam(o.shade), mat = lam('#fff', { map, emissive: '#ffd49a', emissiveMap: em, emissiveIntensity: .1 });
    const uv = geo => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / H); return geo; };
    const f = mesh(uv(new T.ShapeGeometry(sh, 10)), mat, 0, 0, .001, body); f.castShadow = false;
    const thin = mesh(new T.ExtrudeGeometry(sh, { depth: .15, bevelEnabled: false, curveSegments: 10 }), side, 0, 0, -.15, body);
    const rg = o.kind === 'tri' ? g : g * .72, pent = new T.Shape([[-w / 2, 0], [-w / 2, h], [0, h + rg], [w / 2, h], [w / 2, 0]].map(p => new T.Vector2(...p)));
    mesh(new T.ExtrudeGeometry(pent, { depth: D - .1, bevelEnabled: false }), side, 0, 0, -D, body);
    const bk = mesh(uv(new T.ShapeGeometry(pent)), mat, 0, 0, -D - .002, body); bk.rotation.y = Math.PI; bk.castShadow = false;
    // Thick snow: a slab on each slope, then an iced edge along the gable.
    const L = Math.hypot(w / 2, rg) + .2, an = Math.atan2(rg, w / 2), front = o.kind === 'tri' ? .13 : -.1, zl = D + front + .12;
    for (const s of [-1, 1]) { const m = mesh(slab(L, zl), snowM, s * (w / 4 + .06), h + rg / 2 + .03, front - zl / 2, cap); m.rotation.z = -s * an; }
    if (o.kind === 'step') for (let i = 0; i < 4; i++) for (const s of [-1, 1]) blob(cap, s * (-w / 2 + (i + .5) * w * .125), h + g * (i + 1) / 4 + .02, -.07, w * .085, .075, .15);
    else { const c = new T.CatmullRomCurve3((o.kind === 'tri' ? [[-w / 2 - .12, h - .12 * g / (w / 2)], [-w / 4, h + g / 2], [0, h + g + .05], [w / 4, h + g / 2], [w / 2 + .12, h - .12 * g / (w / 2)]] : pts).map(p => new T.Vector3(p[0], p[1] + .02, o.kind === 'tri' ? .06 : -.06)), false, o.kind === 'tri' ? 'catmullrom' : 'centripetal', .05);
      mesh(new T.TubeGeometry(c, 40, .085, 8), snowM, 0, 0, 0, cap); for (let i = 0; i <= 14; i++) { const p = c.getPoint(i / 14); blob(cap, p.x, p.y - .035, p.z + .02, rr(.07, .12), rr(.08, .14), .09); } }
    const chx = (o.chim || 1) * w * .27, chy = h + rg * .55; block(body, brick, chx, chy + .32, -D * .55, .26, .85, .26); blob(cap, chx, chy + .77, -D * .55, .19, .1, .19);
    if (o.stripe) { const a = block(body, o.stripe, o.shop[0], .95, .17, o.shop[1] + .2, .035, .42); a.rotation.x = .55; const sn = blob(cap, o.shop[0], 1.07, .06, (o.shop[1] + .2) / 2, .07, .13); }
    if (o.door) block(body, snowM, o.door[0], .04, .13, .56, .08, .26);
    const halo = glow('#ffb347', H * 1.5, 0); halo.position.set(0, h * .55, .55); G.add(halo);
    const spill = mesh(new T.PlaneGeometry(w * 1.7, 2.3), new T.MeshBasicMaterial({ map: glowT, color: '#ffae42', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), 0, .015, .8, G, false); spill.rotation.x = -Math.PI / 2;
    const hit = new T.Mesh(new T.BoxGeometry(w, H, D), new T.MeshBasicMaterial()); hit.position.set(0, H / 2, -D / 2); hit.visible = false; hit.userData.part = name; G.add(hit);
    return parts[name] = { G, body, cap, mat, halo, spill, hit, H, w, h, pts, back: -D, lvl: 0, on: false, pulse: 0, sq: 0, vq: 0, hop: 0, vh: 0, hov: 0, side: 1, tilt: 0, vt: 0, top: new T.Vector3(chx, chy + .85, -D * .55) };
  }
  house('drums', { at: [-3.747, 0, -1.354], rot: .75, w: 1.65, h: 2.15, g: 1.15, kind: 'tri', color: '#93c4a6', shade: '#6d9c82', chim: -1, D: .9, wins: [[-.4, 1.4, .36, .5, '#3f6f5a'], [.4, 1.4, .36, .5, '#3f6f5a'], [0, 2.32, .3, .34]], door: [-.48, '#6b3a22'], shop: [.35, .8] });
  house('sax', { at: [-2.091, 0, -2.306], rot: .3, w: 1.7, h: 2.3, g: 1.2, kind: 'bell', color: '#dc5a50', shade: '#b8413b', stripe: redStripe, wins: [[-.42, 1.98, .34, .44], [.42, 1.98, .34, .44], [-.42, 1.18, .34, .46], [.42, 1.18, .34, .46]], round: [0, 2.92, .15], door: [-.45, '#5b2d1c'], shop: [.34, .78] });
  house('piano', { at: [0, 0, -2.6], rot: 0, w: 1.95, h: 2.6, g: 1.35, kind: 'tri', color: '#f4ddae', shade: '#d9bb83', wins: [[-.45, 2.18, .34, .46, '#5f8a74'], [.45, 2.18, .34, .46, '#5f8a74'], [-.5, 1.3, .42, .54], [.5, 1.3, .42, .54], [.55, .3, .4, .5]], round: [0, 3.12, .16], door: [-.15, '#7fa58c'], swag: 1.12 });
  house('bass', { at: [1.895, 0, -2.281], rot: -.4, w: 1.4, h: 2.05, g: 1.1, kind: 'tri', color: '#5b9ba6', shade: '#417c89', chim: -1, D: .95, wins: [[-.36, 1.2, .36, .52], [.36, 1.2, .36, .52], [0, 2.12, .28, .34], [.38, .3, .34, .5]], door: [-.28, '#163c3a'] });
  house('vibes', { at: [3.929, 0, -0.928], rot: -.75, w: 1.5, h: 2.05, g: 1.3, kind: 'step', color: '#f3bb4c', shade: '#d2952d', D: .85, wins: [[-.42, 1.3, .36, .5], [.42, 1.3, .36, .5], [0, 2.2, .34, .42]], shop: [.08, 1.2] });

  // Piano: each window is a key.
  const keyT = tex(cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.6, '#ffd98a'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  const keys = [[.55, .55], [-.5, 1.57], [.5, 1.57], [-.45, 2.41], [.45, 2.41], [0, 3.12]].map(([x, y]) => { const m = mesh(new T.PlaneGeometry(.66, .78), new T.MeshBasicMaterial({ map: keyT, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), x, y, .03, parts.piano.body, false); return m; });
  // A thread of gold round the Piano house, for the very first invitation
  let gloom = 0; const dayC = new T.Color('#bcd3ff'), duskC = new T.Color('#8fb0ff');
  let call = 0; const thread = (() => { const P = parts.piano, k = .1, path = new T.CurvePath(), p = [[-P.w / 2 - k, .02], [-P.w / 2 - k, P.h - .1], [0, P.H + .2], [P.w / 2 + k, P.h - .1], [P.w / 2 + k, .02]].map(([x, y]) => new T.Vector3(x, y, .2)); for (let i = 1; i < p.length; i++) path.add(new T.LineCurve3(p[i - 1], p[i]));
    const G = new T.Group(); for (const [r, o] of [[.04, 1], [.12, .24]]) { const m = mesh(new T.TubeGeometry(path, 120, r, 8), new T.MeshBasicMaterial({ color: '#ffc53d', transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, G, false); m.full = o; } G.visible = false; P.body.add(G); return G; })();
  // Vibraphone: a string of coloured bulbs along the stepped gable.
  const bulbs = []; { const P = parts.vibes, c = ['#ff5a4d', '#ffd45e', '#58d68d', '#63b8ff']; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = s * (-P.w / 2 + (i + .3 + k * .5) * P.w * .125), y = P.h + 1.3 * (i + 1) / 4 - .1, m = mesh(ball, new T.MeshBasicMaterial({ color: c[bulbs.length % 4] }), x, y, .06, P.body, false), gw = glow(c[bulbs.length % 4], .5, 0); m.scale.setScalar(.038); gw.position.set(x, y, .1); P.body.add(gw); bulbs.push({ m, gw, x, v: 0 }); } bulbs.sort((a, b) => a.x - b.x); }

  // Church
  { const G = new T.Group(), body = new T.Group(), cap = new T.Group(); G.add(body); body.add(cap); G.scale.setScalar(0.92); G.position.set(3.119, 0, -1.964); G.rotation.y = -.6; town.add(G);
    const w = .84, h = 3.6, stone = '#dcc7a0', o = { color: stone, shade: '#bda47a', wins: [[0, 1.6, .3, .6], [0, 2.7, .3, .6]], door: [0, '#5b2d1c'] }, [map, em] = facade(o, w, h), mat = lam('#fff', { map, emissive: '#ffd49a', emissiveMap: em, emissiveIntensity: .1 }), side = lam(o.shade);
    const t = mesh(new T.BoxGeometry(w, h, w), [mat, mat, snowM, side, mat, mat], 0, h / 2, 0, body); block(body, side, 0, h + .04, 0, w + .14, .1, w + .14);
    for (const a of [-1, 1]) for (const b of [-1, 1]) block(body, lam(stone), a * .33, h + .5, b * .33, .13, .85, .13); block(body, side, 0, h + .95, 0, w + .1, .12, w + .1);
    const sp = mesh(new T.ConeGeometry(.6, 1.5, 4), dark, 0, h + 1.72, 0, body); sp.rotation.y = Math.PI / 4; for (const [r, y, hh] of [[.66, 1.13, .28], [.37, 1.78, .16]]) { const s = mesh(new T.ConeGeometry(r, hh, 4), snowM, 0, h + y, 0, cap); s.rotation.y = Math.PI / 4; }
    mesh(ball, gold, 0, h + 2.5, 0, body).scale.setScalar(.065); block(body, gold, 0, h + 2.68, 0, .035, .32, .035); block(body, gold, 0, h + 2.72, 0, .17, .035, .035);
    const bell = new T.Group(); bell.position.set(0, h + .88, 0); bell.scale.setScalar(.88); body.add(bell); mesh(new T.LatheGeometry(V2([[0, 0], [.1, -.02], [.15, -.14], [.18, -.36], [.27, -.5], [.25, -.52], [0, -.46]]), 20), lam('#f0b63e', { emissive: '#7a4a00' }), 0, 0, 0, bell); mesh(ball, dark, 0, -.54, 0, bell).scale.setScalar(.06);
    const halo = glow('#ffb347', 3.2, 0); halo.position.set(0, h + .5, .3); G.add(halo); const spill = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, -.1, 0, G, false);
    const hit = new T.Mesh(new T.BoxGeometry(1.05, h + 2.3, 1.05), new T.MeshBasicMaterial()); hit.position.y = (h + 2.3) / 2; hit.visible = false; hit.userData.part = 'bells'; G.add(hit);
    parts.bells = { G, body, cap, mat, halo, spill, hit, H: h + 2.3, bell, ba: 0, bv: 0, lvl: 0, on: false, pulse: 0, sq: 0, vq: 0, hop: 0, vh: 0, hov: 0, side: 1, tilt: 0, vt: 0 }; }

  // Party walls just behind each shared corner, so the row stays closed from every side even while the houses bounce
  for (const [x, z, a, h] of [[-3.041, -2.012, 0.52, 2.45], [-1.141, -2.600, 0.15, 2.65], [1.141, -2.600, -0.2, 2.35], [2.649, -1.962, -0.5, 2.3], [3.287, -1.526, -0.68, 2.3]]) { const G = new T.Group(); G.position.set(x, 0, z); G.rotation.y = a; town.add(G); block(G, lam('#a58f78'), 0, h / 2, -.2, .3, h, .3); blob(G, 0, h, -.2, .2, .07, .2); }

  yield;
  // ---------- Trees ----------
  const tierGeo = (r, h, n, k) => { const g = new T.ConeGeometry(r, h, n * 8, 1, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = Math.cos(a * n + k) * .13 + 1; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); p.setY(i, p.getY(i) - (q - 1) * h * .7); } g.computeVertexNormals(); return g; };
  const tg = tierGeo(1, 1, 8, 0), ts = tierGeo(1, 1, 8, 0);
  const fir = (x, z, H, W, tiers, parent = town) => { const G = new T.Group(); G.position.set(x, 0, z); parent.add(G); const tr = mesh(cyl, wood, 0, H * .07, 0, G); tr.scale.set(W * .13, H * .16, W * .13);
    for (let i = 0; i < tiers; i++) { const t = i / tiers, r = W * (1 - t * .8), hh = H * (.5 - t * .16), y = H * (.12 + t * .74) + hh * .42, a = rr(0, 6); const m = mesh(tg, pine, 0, y, 0, G); m.scale.set(r, hh, r); m.rotation.y = a; const s = mesh(ts, snowM, 0, y + hh * .1, 0, G); s.scale.set(r * .885, hh * .86, r * .885); s.rotation.y = a; s.castShadow = false; } return G; };
  [[-4.55, 1.35, 1.7], [-2.9, -4.1, 1.45], [-.8, -4.75, 1.5], [.3, -4.8, 1.2], [2.3, -4.35, 1.3], [3.8, -3.2, 1.25], [-.95, -1.75, .7], [.98, -1.75, .7], [2.95, .55, .7], [-2.75, .45, .7]].forEach(([x, z, h], i) => { if (i === 1) for (let k = 0; k < 4; k++) rand(); /* a fir stood here: the rest keep their places */ fir(x, z, h, h * .3, h < 1 ? 3 : 4); });

  yield;
  // ---------- The Christmas tree: soft overlapping boughs, like shingles, on a bare trunk ----------
  const TZ = .95, big = new T.Group(); big.position.set(0, 0, TZ); town.add(big);
  const reach = t => .1 + 1.0 * (1 - t) ** .92, tipY = t => .5 + t * 2.12; // how wide the boughs spread, and how high their tips hang
  { const bark = mesh(new T.CylinderGeometry(.12, .19, .8, 16), wood, 0, .36, 0, big); const core = mesh(new T.ConeGeometry(.74, 2.3, 28), lam('#1c4f3a'), 0, 1.72, 0, big); core.castShadow = false;
    // One bough: a rounded paddle that droops, then lifts a little at the tip
    const g = new T.SphereGeometry(1, 16, 12), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = (z + 1) / 2; P.setXYZ(i, x * (.62 + .38 * Math.sin(Math.PI * Math.min(1, u * .82))), y * .2 + .34 * u * u - .3 * x * x, z); } g.computeVertexNormals();
    const L = []; const TIERS = 10; for (let k = 0; k < TIERS; k++) { const t = k / (TIERS - .4), R = reach(t), n = Math.max(5, Math.round(R * 13)), len = .3 - t * .13, wid = Math.min(.2, R * 3.6 / n) * 1.02; for (let j = 0; j < n; j++) L.push([t, R, (j + (k % 2) / 2 + rr(-.1, .1)) / n * 6.2832, len * rr(.93, 1.08), wid, rr(-.05, .05)]); }
    // Frost: settles on the upper side of each tip with an uneven edge, thinning to a light dusting further in
    const leaf = lam('#fff'); leaf.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vP; varying float vUp; varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position; vUp = normal.y; vH = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.72))) * 4375.5);');
      sh.fragmentShader = 'varying vec3 vP; varying float vUp; varying float vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float edge = .3 + vH * .4 + .1 * sin(vP.x * 6. + vH * 40.) + .06 * sin(vP.x * 15. + vH * 90.);
        vec2 cell = vP.xz * vec2(6., 9.) + vH * 20., id = floor(cell); float g1 = fract(sin(dot(id, vec2(12.99, 78.23))) * 4375.5), g2 = fract(g1 * 57.3), g3 = fract(g1 * 113.7);
        float speck = step(.62, g1) * (1. - smoothstep(.1 + .12 * g3, .2 + .14 * g3, length(fract(cell) - vec2(.35 + .3 * g2, .35 + .3 * g3)))); // round specks, scattered
        float frost = max(smoothstep(edge - .1, edge + .14, vP.z) * .92, speck * smoothstep(-.5, .4, vP.z) * .65) * smoothstep(-.05, .35, vUp);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .95, 1.), frost);`); };
    const im = new T.InstancedMesh(g, leaf, L.length), d = new T.Object3D(), c = new T.Color(); d.rotation.order = 'YXZ';
    L.forEach(([t, R, a, len, wid, j], i) => { const pitch = .62 + t * .42 + j, q = R - len * Math.cos(pitch) * .95; d.position.set(Math.sin(a) * q, tipY(t) + len * Math.sin(pitch), Math.cos(a) * q); d.rotation.set(pitch, a, j * 2); d.scale.set(wid, len * .55, len); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(['#2a7253', '#266a4c', '#2e7858', '#286e50'][i % 4])); });
    im.castShadow = im.receiveShadow = true; big.add(im); const top = mesh(new T.ConeGeometry(.12, .5, 16), pine, 0, 2.74, 0, big); }
  const spot = (i, n, pad) => { const t = (i + .5) / n * .93, a = i * 2.39996, q = reach(t) * pad; return [Math.sin(a) * q, tipY(t) + .1, Math.cos(a) * q]; };
  yield;
  { // Dressed like a storybook tree: thin gold tinsel draped in deep swags, then baubles, stars, bells and bows hung in the gaps
    const own = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77), skin = (y, a, out) => { const q = reach(clamp((y - .6) / 2.12, 0, 1)) + out; return [Math.sin(a) * q, y, Math.cos(a) * q]; };
    const put = (geo, mat, list) => { const im = new T.InstancedMesh(geo, mat, list.length), d = new T.Object3D(), c = new T.Color(); d.rotation.order = 'YXZ'; list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.tilt || 0, o.a || 0, o.roll || 0); d.scale.set(...(o.s.length ? o.s : [o.s, o.s, o.s])); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(o.c)); }); im.castShadow = true; big.add(im); };
    const join = list => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, new T.Float32BufferAttribute(list.flatMap(b => [...(b.index ? b.toNonIndexed() : b).attributes[k].array]), k === 'uv' ? 2 : 3)); return g; };
    const gloss = o => new T.MeshPhongMaterial({ color: '#fff', shininess: 70, specular: '#8a7050', ...o }), beads = [], hairs = [], foil = new T.MeshPhongMaterial({ color: '#f7bf45', emissive: '#6e4400', specular: '#ffe9b0', shininess: 60, side: T.DoubleSide });
    for (const [y, drop, turn] of [[1.26, .4, .5], [1.74, .32, 1.75], [2.16, .24, .2], [2.5, .15, 1.3]]) { const n = 3, line = u => { const v = u * n % 1; return skin(y - drop * 4 * v * (1 - v), turn + u * 6.2832, .035); };
      // A fine shining thread, and hundreds of short foil hairs standing out from it on every side
      const path = new T.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => new T.Vector3(...line(i / 96))), true), long = path.getLength(), m = Math.round(long / .0036);
      mesh(new T.TubeGeometry(path, 300, .014, 6, true), foil, 0, 0, 0, big, false); for (let i = 0; i < long / .05; i++) beads.push({ p: path.getPointAt(i * .05 / long).toArray() });
      for (let i = 0; i < m; i++) { const u = i / m, along = path.getTangentAt(u), out = new T.Vector3(own() - .5, own() - .5, own() - .5).cross(along).normalize().addScaledVector(along, (own() - .5) * .9).normalize(); hairs.push([path.getPointAt(u), out, .04 + own() * .03]); } }
    { const im = new T.InstancedMesh(new T.ConeGeometry(.0074, 1, 3, 1, true).translate(0, .5, 0), foil, hairs.length), d = new T.Object3D(), c = new T.Color(), up = new T.Vector3(0, 1, 0); hairs.forEach(([p, v, l], i) => { d.position.copy(p); d.quaternion.setFromUnitVectors(up, v); d.scale.set(1, l, 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(['#f2b02e', '#ffd76a', '#c98a1c', '#fff0b8', '#e8a427'][i * 7 % 5])); }); big.add(im); }
    // Each ornament takes a free place: clear of the garlands and of its neighbours
    const hung = [], hang = (count, size, room) => { const out = []; for (let t = 0; t < 4000 && out.length < count; t++) { const h = 1 - Math.sqrt(own()), y = .72 + h * 1.86, a = own() * 6.2832, z = size * (1.08 - h * .3), p = skin(y, a, z * .45); const far = (q, r) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > r; if (hung.every(o => far(o.p, o.z + z + room)) && beads.every(b => far(b.p, z + .055))) { const o = { p, z, s: z, a }; hung.push(o); out.push(o); } } return out; };
    const tint = (list, cols) => list.map((o, i) => ({ ...o, c: cols[i % cols.length] }));
    // Six baubles are taken off again after hanging, so the tree can breathe and every other ornament keeps its place
    const large = tint(hang(13, .104, .07), ['#eba02f', '#f3ece2', '#d3222b', '#d98a3a']).map((o, i) => ({ ...o, ring: i % 4 !== 1 })).filter((o, i) => ![0, 2, 3, 8, 12].includes(i)), mid = tint(hang(24, .078, .05), ['#d3222b', '#f0ac36', '#e58a98', '#f3ece2', '#5fb4dc', '#d3222b', '#f0ac36']).filter((o, i) => i !== 15);
    const stars = hang(9, .085, .04), bells = hang(8, .085, .04), bows = hang(8, .085, .04), small = tint(hang(26, .045, .035), ['#5fb4dc', '#f0ac36', '#d3222b', '#f3ece2', '#e58a98']);
    // Last touches by eye: no white ones, one copper ball turned pink, one red moved up between a star and a blue ball, two taken away
    large[4].c = '#e58a98'; Object.assign(mid[20], { a: .66, p: skin(1.79, .66, mid[20].z * .45) }); mid[0].off = small[9].off = true;
    const keep = o => !o.off && o.c !== '#f3ece2', round = [...large, ...mid, ...small].filter(keep);
    put(new T.SphereGeometry(1, 22, 16), gloss(), round);
    put(new T.CylinderGeometry(.24, .28, .3, 10), gloss({ emissive: '#4a2c00' }), round.map(o => ({ p: [o.p[0], o.p[1] + o.z * 1.06, o.p[2]], s: o.z, c: '#e3a53a' })));
    put(new T.TorusGeometry(1.005, .05, 6, 30).rotateX(Math.PI / 2), gloss(), large.filter(o => o.ring && keep(o)).map(o => ({ ...o, tilt: .12, roll: .16, c: '#ffe7b4' })));
    const S5 = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .46 : 1, a = i * Math.PI / 5; S5[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } S5.closePath();
    put(new T.ExtrudeGeometry(S5, { depth: .14, bevelEnabled: true, bevelSize: .06, bevelThickness: .1, bevelSegments: 1 }), gloss({ emissive: '#6b4300' }), stars.map((o, i) => ({ ...o, tilt: -.3, roll: (i % 3 - 1) * .2, c: '#f7bd3f' })));
    put(join([new T.LatheGeometry(V2([[0, .8], [.28, .74], [.42, .4], [.5, -.1], [.82, -.55], [.78, -.62], [0, -.5]]), 16), new T.SphereGeometry(.17, 8, 6).translate(0, -.66, 0), new T.TorusGeometry(.14, .05, 5, 10).translate(0, .92, 0)]), gloss({ side: T.DoubleSide }), bells.map((o, i) => ({ ...o, roll: (i % 3 - 1) * .14, c: '#f6efe3' })));
    const loop = k => new T.SphereGeometry(1, 12, 9).scale(.52, .34, .2).rotateZ(k * .42).translate(k * .5, .2, 0), tail = k => new T.BoxGeometry(.24, .85, .1).rotateZ(k * .42).translate(k * .28, -.42, 0);
    put(join([loop(1), loop(-1), tail(1), tail(-1), new T.SphereGeometry(.2, 10, 8).translate(0, .08, .1)]), lam('#fff'), bows.map(o => ({ ...o, s: o.z * 1.15, tilt: -.25, c: '#d3222b' }))); }
  const pts = (list, size, color) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flat(), 3)); return new T.Points(g, new T.PointsMaterial({ map: glowT, size, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); };
  const lights = [0, 1, 2].map(k => { const p = pts(Array.from({ length: 34 }, (_, i) => spot(i * 3 + k, 102, 1.09)), .62, ['#ffe3a0', '#ffc765', '#fff1c9'][k]); big.add(p); return p; });
  const star = (() => { const P = [], ring = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .125 : .29, a = i * Math.PI / 5; return [Math.sin(a) * r, Math.cos(a) * r, 0]; }); for (let i = 0; i < 10; i++) { const a = ring[i], b = ring[(i + 1) % 10]; P.push(0, 0, .09, ...b, ...a, 0, 0, -.09, ...a, ...b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return mesh(g, new T.MeshLambertMaterial({ color: '#f6b93c', emissive: '#ff9d14', emissiveIntensity: .3 }), 0, 3.1, 0, big); })();
  const starG = glow('#ffd977', 2.2, .15); starG.position.set(0, 3.1, .1); big.add(starG);


  yield;
  // ---------- The snowman, on the right of the square ----------
  const man = new T.Group(); man.position.set(4.35, .03, 1.3); man.rotation.y = -.35; man.scale.setScalar(.41); town.add(man); const tip = { t: 9 };
  { const packed = lam('#d3deef'), coal = lam('#161b28'), carrot = lam('#f57c14', { emissive: '#5a2400' }), wool = lam('#d3202a', { emissive: '#2a0004' }), fluff = lam('#f4f8ff'), sph = new T.SphereGeometry(1, 40, 28), HY = 2.38, HR = .52;
    const snowball = (y, r) => mesh(sph, packed, 0, y, 0, man).scale.setScalar(r); snowball(.72, .82); snowball(1.5, .6); snowball(HY, HR);
    const face = (x, y) => new T.Vector3(x, HY + y, Math.sqrt(HR * HR - x * x - y * y));
    for (const s of [-1, 1]) { const p = face(s * .18, .13); blob(man, p.x, p.y, p.z, .058, .066, .045, coal); }
    const nose = mesh(new T.ConeGeometry(.085, .52, 14), carrot, .085, HY, .7, man); nose.rotation.set(Math.PI / 2, 0, -.34);
    const smile = new T.CatmullRomCurve3([-.2, -.1, 0, .1, .2].map(x => face(x, -.215 + 1.9 * x * x))); mesh(new T.TubeGeometry(smile, 20, .025, 8), coal, 0, 0, 0, man);
    for (const [y, z] of [[1.62, .59], [1.38, .59], [1.0, .77]]) blob(man, -.03, y, z, .055, .055, .04, coal);
    // Scarf: one wrap and two loose ends
    const wrap = mesh(new T.TorusGeometry(.38, .1, 12, 36), wool, 0, 1.95, 0, man); wrap.rotation.x = Math.PI / 2; blob(man, .2, 1.91, .4, .12, .11, .1, wool);
    for (const [x, y, z, l, a] of [[.17, 1.65, .57, .52, -.05], [.32, 1.7, .5, .42, .22]]) { const e = block(man, wool, x, y, z, .16, l, .06); e.rotation.set(-.14, x * .9, a); }
    // Santa hat: a cone bent over to one side, with a fluffy brim and bobble
    const hat = new T.Group(); hat.position.set(0, HY + .3, -.03); hat.rotation.set(-.12, 0, -.06); man.add(hat); tip.hat = hat; tip.arm = new T.Group(); tip.arm.position.set(.45, 1.55, .05); man.add(tip.arm);
    const hg = new T.ConeGeometry(.43, .95, 28, 12), p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) / .95 + .5; p.setX(i, p.getX(i) + u * u * .44); p.setY(i, p.getY(i) - u * u * .25); } hg.computeVertexNormals();
    mesh(hg, wool, 0, .475, 0, hat); const brim = mesh(new T.TorusGeometry(.42, .085, 12, 36), fluff, 0, 0, 0, hat); brim.rotation.x = Math.PI / 2; mesh(sph, fluff, .45, .69, 0, hat).scale.setScalar(.12);
    const twig = (a, b, r, G = man) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = mesh(cyl, wood, 0, 0, 0, G); if (G !== man) { A.sub(G.position); B.sub(G.position); } m.position.copy(A).lerp(B, .5); m.scale.set(r, A.distanceTo(B), r); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); };
    for (const s of [-1, 1]) { const G = s > 0 ? tip.arm : man; twig([s * .45, 1.55, .05], [s * 1.12, 1.98, .16], .035, G); twig([s * .92, 1.85, .13], [s * 1.0, 2.1, .17], .022, G); twig([s * .95, 1.87, .13], [s * 1.2, 1.87, .22], .022, G); }
    tip.hit = new T.Mesh(new T.BoxGeometry(1.7, 3.5, 1.5), new T.MeshBasicMaterial()); tip.hit.position.y = 1.75; tip.hit.visible = false; tip.hit.userData.part = 'snowman'; man.add(tip.hit); }
  // He reaches up, tips his hat with a little bow, and puts it back
  const doff = dt => { if (tip.t > 3 && tip.still) return; tip.t += dt; const e = (a, b) => { const u = clamp((tip.t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, k = e(0, .5) * (1 - e(2, 2.6)), q = e(.45, .85) * (1 - e(1.6, 2.05)); tip.still = tip.t > 3;
    tip.arm.position.set(.45 + .05 * k, 1.55 + .3 * k, .05 + .36 * k); tip.arm.rotation.z = .92 * k - .2 * q; tip.arm.scale.setScalar(1 + .2 * k + .16 * q); tip.hat.position.set(.24 * q, 2.68 + .2 * q, -.03 + .06 * q); tip.hat.rotation.set(-.12, 0, -.06 - .5 * q); man.rotation.x = .13 * q; };
  const manG = glow('#ffd977', 1.5, .05); manG.position.set(4.35, .8, 1.2); town.add(manG);

  { // Bare trees strung with lights, behind the roofs
    const segs = [], tips = [], up = new T.Vector3(0, 1, 0);
    town.updateWorldMatrix(true, true); const boxes = Object.entries(parts).map(([k, P]) => ({ k, P, inv: P.G.matrixWorld.clone().invert(), D: k === 'bells' ? 0 : -P.back })), v = new T.Vector3();
    const inside = q => q.y < .05 || Math.hypot(q.x, q.y - CY, q.z) > 5.7 || boxes.some(({ k, P, inv, D }) => { v.copy(q).applyMatrix4(inv); if (k === 'bells') return Math.abs(v.x) < .68 && Math.abs(v.z) < .68; if (v.z > .35 || v.z < -D - .3 || Math.abs(v.x) > P.w / 2 + .32) return false; return v.y < P.h + (P.H - P.h) * Math.max(0, 1 - Math.abs(v.x) / (P.w / 2 + .2)) + .38; });
    const clear = (a, b) => ![.25, .5, .75, 1].some(f => inside(a.clone().lerp(b, f)));
    const grow = (p, d0, l, r, n, keep) => { let d = d0, q, ok = keep; for (let k = 0; k < 14 && !(q && ok); k++) { if (k) d = d0.clone().add(new T.Vector3(rr(-.8, .8), rr(-.1, .6), rr(-.8, .8))).normalize(); q = p.clone().addScaledVector(d, l); ok = keep || clear(p, q); } if (!ok) { if (n < 4) tips.push([p.x, p.y, p.z]); return; } segs.push([p, q, r]); if (n < 3) tips.push([q.x, q.y, q.z]); if (!n) return; for (let i = 0; i < (n > 3 ? 3 : 2); i++) grow(q, d.clone().add(new T.Vector3(rr(-.75, .75), rr(-.05, .4), rr(-.6, .6))).normalize(), l * rr(.68, .84), r * .66, n - 1); };
    // Tall trunks first, so the crowns open above the rooflines
    [[-3.8, -3.25, 1.08, 2.7], [-1.5, -4.25, 1.2, 3.1], [1.35, -4.3, 1.2, 3.0]].forEach(([x, z, l, trunk], i) => { const a = new T.Vector3(x, 0, z), b = new T.Vector3(x * .985, trunk, z * .985); segs.push([a, b, .085]); for (const [u, v] of [[-.62, .1], [.62, .05], [.05, -.3], [0, .45]]) grow(b, new T.Vector3(u + rr(-.12, .12), 1, v).normalize(), l * rr(.68, .82), .056, 3); });
    const im = new T.InstancedMesh(new T.CylinderGeometry(.7, 1, 1, 6), lam('#4a3a3c'), segs.length), d = new T.Object3D(); segs.forEach(([a, b, r], i) => { d.position.copy(a).lerp(b, .5); d.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); d.scale.set(r, a.distanceTo(b) * 1.04, r); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.castShadow = true; town.add(im);
    { const L = segs.slice().filter(([a, b]) => Math.abs(b.y - a.y) < .93 * a.distanceTo(b)), w = new T.InstancedMesh(new T.CylinderGeometry(.6, .85, 1, 6), snowM, L.length); L.forEach(([a, b, r], i) => { d.position.copy(a).lerp(b, .5); d.position.y += r * .62; d.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); d.scale.set(r, a.distanceTo(b) * .96, r); d.updateMatrix(); w.setMatrixAt(i, d.matrix); }); town.add(w); }
    town.add(pts(tips.filter(t => Math.hypot(t[0], t[1] - CY, t[2]) < R * .965), .9, '#ffdf9a')); }

  yield;
  // ---------- Lamps, stalls and townspeople ----------
  const lampM = new T.MeshBasicMaterial({ color: '#ffdc86' });
  const wreath = (p, x, y, z, s) => { const m = mesh(new T.TorusGeometry(s, s * .32, 8, 18), pine, x, y, z, p); for (let i = 0; i < 7; i++) blob(p, x + Math.cos(i * .9) * s, y + Math.sin(i * .9) * s, z + s * .3, s * .14, s * .14, s * .14, red); blob(p, x - s * .3, y - s * .95, z + s * .25, s * .34, s * .22, s * .14, red); blob(p, x + s * .3, y - s * .95, z + s * .25, s * .34, s * .22, s * .14, red); return m; };
  [[-3.4, 2.4, 1], [3.4, 2.4, 1], [-1.15, -1.25, .85], [1.15, -1.25, .85], [-2.75, -1.0, .8], [2.3, -1.0, .8]].forEach(([x, z, s], i) => { const G = new T.Group(); G.position.set(x, 0, z); G.scale.setScalar(s); town.add(G); mesh(cyl, dark, 0, .08, 0, G).scale.set(.11, .16, .11); mesh(cyl, dark, 0, .85, 0, G).scale.set(.034, 1.6, .034); const l = mesh(new T.CylinderGeometry(.15, .1, .34, 6), lampM, 0, 1.82, 0, G, false); mesh(new T.ConeGeometry(.21, .17, 6), dark, 0, 2.07, 0, G); blob(G, 0, 2.13, 0, .16, .07, .16); const q = glow('#ffbf5e', 1.5, .62); q.position.set(0, 1.82, .05); G.add(q); if (i < 2) wreath(G, 0, 1.38, .06, .17); });

  const people = [];
  const headG = new T.SphereGeometry(1, 28, 20), capG = new T.SphereGeometry(1, 28, 14, 0, 6.28319, 0, 1.62), paint = {}, hue = c => paint[c] ||= lam(c);
  // Storybook townsfolk: proper faces, hair, coats with buttons. Each is merged to one painted mesh plus two arms.
  const person = (x, z, face, o) => { const { s = 1, coat, girl, hair = '#2a1b18', bob = girl, hat, hatC = '#cf4a36', scarf, tone = '#f3c4a0', legs = '#27324a', bag, ring = true } = o; const G = new T.Group(); G.position.set(x, 0, z); G.rotation.y = face; G.scale.setScalar(s); town.add(G);
    const c = hue(coat), trim = hue('#' + new T.Color(coat).multiplyScalar(.55).getHexString()), sk = hue(tone), hr = hue(hair), boot = hue('#4a2c20');
    for (const a of [-1, 1]) { mesh(cyl, hue(legs), a * (girl ? .055 : .066), .2, 0, G).scale.set(girl ? .034 : .052, .34, girl ? .034 : .052); if (girl) mesh(cyl, boot, a * .055, .1, 0, G).scale.set(.045, .14, .045); blob(G, a * (girl ? .055 : .068), .035, .025, .052, .037, .085, boot); }
    const cut = girl ? [[0, .2], [.2, .2], [.206, .23], [.165, .42], [.13, .55], [.13, .63], [.1, .7], [.055, .745], [0, .75]] : [[0, .3], [.138, .3], [.15, .34], [.142, .46], [.15, .6], [.128, .68], [.06, .745], [0, .75]];
    const wide = y => { for (let i = 2; i < cut.length; i++) if (y <= cut[i][1]) { const [a, b] = cut[i - 1], [e, f] = cut[i]; return a + (e - a) * (y - b) / (f - b || 1); } return .05; };
    mesh(new T.LatheGeometry(V2(cut), 24), c, 0, 0, 0, G).scale.z = .86;
    const hem = mesh(new T.TorusGeometry(girl ? .2 : .144, .012, 6, 24), trim, 0, girl ? .225 : .325, 0, G); hem.rotation.x = Math.PI / 2; hem.scale.y = .86;
    for (const y of [.36, .46, .56]) blob(G, 0, y, wide(y) * .86 + .004, .013, .013, .008, hue('#f0c878')); for (const a of [-1, 1]) if (!girl) { const k = block(G, trim, a * .08, .42, wide(.42) * .72, .06, .012, .012); k.rotation.y = a * .55; }
    if (scarf) { const m = hue(scarf), t = mesh(new T.TorusGeometry(.082, .036, 8, 20), m, 0, .745, 0, G); t.rotation.x = Math.PI / 2; const e = block(G, m, .055, .62, .125, .06, .2, .022); e.rotation.set(-.12, .2, .06); }
    else { const t = mesh(new T.TorusGeometry(.078, .03, 8, 20), trim, 0, .735, -.008, G); t.rotation.x = Math.PI / 2 - .2; if (!girl) blob(G, 0, .7, -.105, .1, .06, .05, c); }
    if (bag) { const m = hue(bag), t = mesh(new T.TorusGeometry(1, .06, 6, 28), m, .035, .56, 0, G); t.scale.set(.2, .148, .2); t.rotation.set(Math.PI / 2, .84, 0); block(G, m, .175, .39, .07, .05, .12, .15); block(G, hue('#6d4022'), .178, .425, .07, .054, .055, .156); }
    const arms = [-1, 1].map(a => { const q = new T.Group(); q.position.set(a * .125, .665, 0); G.add(q); blob(q, 0, 0, 0, .052, .05, .052, c); const m = mesh(new T.CylinderGeometry(.05, .043, .26, 12), c, 0, -.13, .004, q); mesh(cyl, trim, 0, -.25, .004, q).scale.set(.046, .025, .046); blob(q, 0, -.285, .006, .036, .042, .036, scarf && girl ? hue(scarf) : sk); return q; });
    // Head
    const Y = .895, A = .128, B = .138, C = .124, on = (x, y, k = 1) => C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2)) * k, put = (g, m, x, y, z, a, b, d) => { const q = mesh(g, m, x, Y + y, z, G); q.scale.set(a, b, d); return q; };
    mesh(cyl, sk, 0, .75, 0, G).scale.set(.045, .08, .045); put(headG, sk, 0, 0, 0, A, B, C);
    const ink = hue('#2b1d1c'), rosy = hue('#ee9b84'), lip = hue('#a8443a'), nose = hue('#' + new T.Color(tone).multiply(new T.Color('#ffd9cc')).getHexString());
    for (const a of [-1, 1]) { put(ball, ink, a * .047, .008, on(.047, .008), .0135, .019, .008); put(ball, hue('#fff'), a * .047 + .005, .015, on(.047, .015) + .007, .0042, .0046, .003); const w = put(box, hr, a * .05, .05, on(.05, .05) + .001, .038, .008, .008); w.rotation.set(-.3, a * .4, -a * .16); put(ball, rosy, a * .073, -.034, on(.073, -.034) - .001, .023, .017, .006).rotation.y = a * .6; if (!bob) put(ball, sk, a * A, -.005, -.01, .02, .032, .022); }
    put(ball, nose, 0, -.018, on(0, -.018) + .006, .016, .017, .02);
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3([-.036, -.018, 0, .018, .036].map(x => { const y = -.069 + 11 * x * x; return new T.Vector3(x, Y + y, on(x, y) + .001); })), 12, .0058, 6), lip, 0, 0, 0, G);
    const top = put(capG, hr, 0, .008, -.006, A * 1.09, B * 1.08, C * 1.12); top.rotation.x = bob ? -.42 : -.5;
    if (bob) { put(ball, hr, 0, -.04, -.045, .15, .145, .1); for (const a of [-1, 1]) put(ball, hr, a * .125, -.045, .012, .034, .1, .062); put(ball, hr, -.03, .098, .078, .085, .034, .045).rotation.z = .3; }
    else if (!hat) { put(ball, hr, .02, .112, .062, .095, .04, .062).rotation.z = -.16; put(ball, hr, 0, -.01, -.075, .11, .09, .06); }
    if (hat === 'beanie') { const m = hue(hatC), k = put(capG, m, 0, .036, -.012, A * 1.17, B * 1.2, C * 1.2); k.rotation.x = -.26; const b = mesh(new T.TorusGeometry(.143, .024, 8, 28), m, 0, Y + .05, -.012, G); b.rotation.x = Math.PI / 2 - .26; put(ball, hue('#f6e8d2'), 0, .215, -.06, .043, .043, .043); }
    if (hat === 'cap') { const m = hue(hatC); put(ball, m, 0, .1, -.012, .16, .06, .16).rotation.x = .1; put(ball, m, 0, .078, .115, .1, .014, .07).rotation.x = .22; }
    if (hat === 'top') { mesh(cyl, dark, 0, Y + .092, -.012, G).scale.set(.19, .018, .19); mesh(cyl, hue('#a8322c'), 0, Y + .118, -.012, G).scale.set(.122, .04, .122); mesh(cyl, dark, 0, Y + .19, -.012, G).scale.set(.12, .19, .12); }
    const p = { G, arms, x, z, face, i: people.length, ring }; people.push(p); return p; };
  person(-2.65, 3.05, .75, { coat: '#a8452f', s: 1.1 }); person(-2.08, 3.2, -.35, { coat: '#1f6f6b', s: .8, girl: 1, hair: '#3a1f1a', legs: '#2c2a35' });
  person(1.42, 3.25, .45, { coat: '#38558a', s: .84, girl: 1, hat: 'beanie', scarf: '#cf4a36', bag: '#9a5d2e', hair: '#4a2a1e', legs: '#e9c3a4' }); person(1.92, 3.05, -.3, { coat: '#8c6a3c', s: 1.14, hair: '#1d1614', tone: '#eab58d' }); person(2.42, 3.12, -.7, { coat: '#b5432f', s: .82, hair: '#5a3422' });
  person(-1.12, -.45, .25, { coat: '#2c3a5c', s: 1.05, hat: 'top', scarf: '#e0a93a' }); person(-.72, -.55, -.1, { coat: '#1f7a74', s: .97, girl: 1, hair: '#7a4326', scarf: '#f3e3c8' }); person(.78, -.55, .1, { coat: '#8a4a2a', s: 1.04, hat: 'cap', hatC: '#5c6b52', tone: '#c98d63' }); person(1.18, -.45, -.25, { coat: '#c23a30', s: .92, girl: 1, hat: 'beanie', hatC: '#2f6d55', hair: '#2a1b18', tone: '#d9a077' });
  const RINGN = people.length;
  yield;
  // ---------- The dog: a tan and cream pup who sits by the stall, and dances with everyone else ----------
  const dyed = lam('#fff'), dye = (geo, fn) => { const q = geo.attributes.position, C = [], c = new T.Color(); for (let i = 0; i < q.count; i++) { c.set(fn(q.getX(i), q.getY(i), q.getZ(i))); C.push(c.r, c.g, c.b); } geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return geo; };
  const dog = (() => { const G = new T.Group(), body = new T.Group(), head = new T.Group(), tail = new T.Group(), ears = [-1, 1].map(() => new T.Group()); G.position.set(-3.22, .02, 3.22); G.scale.setScalar(.52); town.add(G); G.add(body); body.add(head, tail); head.add(...ears); head.position.set(0, .8, .04);
    const TAN = '#d99a4e', CREAM = '#fbf4e6', tan = hue(TAN), cream = hue(CREAM), ink = hue('#1d1614'), S1 = new T.SphereGeometry(1, 72, 54), put = (p, g, m, x, y, z, a, b, c) => { const q = mesh(g, m, x, y, z, p); q.scale.set(a, b, c); return q; };
    // Chest: cream down the front with a wavy border
    put(body, dye(S1.clone(), (x, y, z) => z > .1 && Math.abs(x) < .56 + .13 * Math.sin(y * 5 + .6) ? CREAM : TAN), dyed, 0, .43, 0, .29, .44, .27);
    for (const a of [-1, 1]) { put(body, ball, tan, a * .235, .2, -.04, .15, .2, .2); put(body, ball, cream, a * .28, .065, .16, .095, .07, .14); put(body, cyl, cream, a * .125, .2, .2, .088, .32, .088); put(body, ball, cream, a * .125, .36, .185, .09, .08, .085); put(body, ball, cream, a * .128, .065, .255, .108, .072, .13); }
    // Head: tan, with a cream blaze that widens into the muzzle
    put(head, dye(S1.clone(), (x, y, z) => { const w = y > .1 ? .15 + .1 * (y - .1) ** 2 : .15 + (.1 - y) * 1.55; return z > .05 && Math.abs(x) < Math.min(w, .8) ? CREAM : TAN; }), dyed, 0, .24, 0, .39, .345, .33);
    put(head, S1, cream, 0, .135, .235, .19, .125, .13); put(head, ball, ink, 0, .2, .362, .05, .036, .03);
    for (const a of [-1, 1]) { put(head, ball, ink, a * .15, .265, .285, .04, .047, .024); put(head, ball, hue('#fff'), a * .15 + .012, .283, .306, .012, .013, .008); put(head, ball, hue('#f7a8b0'), a * .235, .165, .25, .048, .034, .014).rotation.y = a * .75;
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, .125, .368], [a * .035, .102, .364], [a * .075, .108, .35], [a * .098, .13, .333]].map(p => new T.Vector3(...p))), 10, .0085, 6), ink, 0, 0, 0, head); }
    mesh(cyl, ink, 0, .15, .368, head).scale.set(.0075, .05, .0075); put(head, ball, hue('#f4848f'), 0, .078, .352, .04, .05, .018);
    ears.forEach((e, i) => { const a = i ? 1 : -1; e.position.set(a * .33, .43, -.01); const m = put(e, S1, hue('#cf8d40'), a * .075, -.19, .01, .1, .235, .14); m.rotation.z = a * .26; });
    tail.position.set(-.16, .14, -.2); const t = put(tail, ball, tan, -.13, .05, 0, .16, .072, .072); t.rotation.z = -.42; put(tail, ball, cream, -.26, .115, 0, .08, .07, .07);
    return { G, body, head, tail, ears, face: .42 }; })();
  for (const [x, rot, st] of [[-2.65, .5, redStripe], [2.65, -.5, greenStripe]]) { const G = new T.Group(); G.position.set(x, 0, 1.35); G.rotation.y = rot; town.add(G);
    block(G, wood, 0, .26, .25, 1.35, .52, .12); block(G, lam('#a86a3f'), 0, .54, .22, 1.45, .06, .3); block(G, lam('#6f3d22'), 0, .62, -.38, 1.35, 1.24, .06); for (const a of [-1, 1]) { block(G, wood, a * .66, .62, .28, .06, 1.24, .06); block(G, wood, a * .66, .4, -.05, .05, .8, .62); }
    for (const s of [-1, 1]) { const a = block(G, st, 0, 1.38, s * .25, 1.6, .04, .62); a.rotation.x = s * .55; const sn = block(G, snowM, 0, 1.46, s * .2 - .02, 1.5, .06, .36); sn.rotation.x = s * .55; } blob(G, 0, 1.53, 0, .78, .07, .13);
    const q = glow('#ffb64d', 2.1, .6); q.position.set(0, .95, .15); G.add(q); mesh(new T.PlaneGeometry(1.28, .62), new T.MeshBasicMaterial({ color: '#ffc768' }), 0, .92, -.345, G, false);
    for (let i = 0; i < 6; i++) { const gx = -.5 + i * .2; if (i % 2) mesh(tg, pine, gx, .68, .24, G).scale.set(.07, .22, .07); else blob(G, gx, .62, .24, .055, .06, .055, i % 4 ? gold : red); } for (let i = 0; i < 9; i++) blob(G, -.6 + i * .15, .47 - .05 * Math.sin(i * 1.2) ** 2, .33, .06, .045, .04, i % 3 ? pine : red);
    wreath(G, -.45, 1.0, -.31, .09); const v = person(0, 0, 0, x < 0 ? { coat: '#2c3a5c', s: .98, hat: 'top', scarf: '#d8262d', ring: false } : { coat: '#7a2f2a', s: .98, girl: 1, hair: '#6b3a22', hat: 'beanie', hatC: '#e0a93a', scarf: '#f3e3c8', ring: false }); town.remove(v.G); v.G.position.set(.05, .06, -.08); v.face = 0; v.x = .05; v.z = -.08; G.add(v.G); }
  for (const [x, z, r] of [[-4.05, 1.9, 1.1]]) { const G = new T.Group(); G.position.set(x, 0, z); G.rotation.y = r; town.add(G); block(G, wood, 0, .2, 0, .7, .05, .24); block(G, wood, 0, .4, -.12, .7, .16, .04); block(G, snowM, 0, .245, 0, .68, .05, .22); for (const a of [-1, 1]) block(G, dark, a * .28, .1, 0, .04, .2, .2); }

  yield;
  // ---------- Merge still pieces that share a paint, so the whole square is a few dozen draws ----------
  function bake(root, skip = []) { root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), old = [];
    const walk = o => { if (skip.includes(o)) return; if (o.isMesh && !o.isInstancedMesh && o.visible && !Array.isArray(o.material) && o.material.isMeshLambertMaterial) { const k = o.material.uuid + o.castShadow + o.receiveShadow; sets.has(k) || sets.set(k, []); sets.get(k).push(o); } o.children.forEach(walk); };
    walk(root); for (const list of sets.values()) { if (list.length < 2) continue; const P = [], N = [], U = [];
      for (const o of list) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); for (const v of g.attributes.uv.array) U.push(v); old.push(o); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const m = new T.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; root.add(m); }
    old.forEach(o => o.parent.remove(o)); }
  for (const P of Object.values(parts)) { bake(P.cap); yield; bake(P.body, [P.cap, P.bell]); P.bell && bake(P.bell); yield; }
  // People: every colour folded into one mesh, so a face costs nothing extra to draw
  const tinted = lam('#fff', { vertexColors: true }); tinted.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vec3(.36, .31, .28);'); }; // lamplight on faces and coats
  const fold = (root, skip = []) => { root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), L = [], P = [], N = [], C = []; const walk = o => { if (skip.includes(o)) return; if (o.isMesh) L.push(o); o.children.forEach(walk); }; walk(root);
    for (const o of L) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), { r, g: gr, b } = o.material.color, own = o.material === dyed && g.attributes.color.array; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); if (own) for (const v of own) C.push(v); else for (let i = 0; i < g.attributes.position.count; i++) C.push(r, gr, b); o.parent.remove(o); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); mesh(g, tinted, 0, 0, 0, root); };
  for (const p of people) { p.arms.forEach(a => fold(a)); fold(p.G, p.arms); yield; }
  dog.ears.forEach(e => fold(e)); fold(dog.tail); fold(dog.head, dog.ears); fold(dog.body, [dog.head, dog.tail]);
  yield; bake(man, [tip.hat, tip.arm, tip.hit]);
  yield; bake(town, [...Object.values(parts).map(P => P.G), ...people.map(p => p.G), dog.G, star, man]);

  yield;
  // ---------- Weather ----------
  const NF = innerWidth < 700 ? 1100 : 1900, fp = new Float32Array(NF * 3), fv = new Float32Array(NF * 3), fs = new Float32Array(NF);
  const drop = (i, any) => { const a = rand() * 6.283, r = Math.sqrt(rand()) * 5.5, top = CY + Math.sqrt(Math.max(0, 33 - r * r)); fp[i * 3] = Math.cos(a) * r; fp[i * 3 + 1] = any ? rand() * top : top; fp[i * 3 + 2] = Math.sin(a) * r; fs[i] = rr(.7, 1.4); };
  for (let i = 0; i < NF; i++) drop(i, 1);
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
  const flakeT = tex(cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, '#fff'); r.addColorStop(.55, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  const flakes = new T.Points(fg, new T.PointsMaterial({ map: flakeT, size: .16, transparent: true, opacity: .85, depthWrite: false })); flakes.frustumCulled = false; globe.add(flakes);
  { const look = new Float32Array(NF * 4); for (let i = 0; i < NF; i++) look.set([.68 + rand() ** 2 * .85, rand() * 6.283, rr(.72, 1), rand()], i * 4); fg.setAttribute('look', new T.BufferAttribute(look, 4)); // size, turn, roundness, kind
    flakes.material.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec4 look; varying vec4 vLook;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'vLook = look; gl_PointSize = size * look.x * (look.w > .86 ? 1.5 : 1.);');
      sh.fragmentShader = 'varying vec4 vLook;\n' + sh.fragmentShader.replace('#include <map_particle_fragment>', `vec2 q = gl_PointCoord - .5; float c = cos(vLook.y), s = sin(vLook.y); q = mat2(c, s, -s, c) * q; q.y /= vLook.z; float d = length(q) * 2.;
        float soft = 1. - smoothstep(vLook.w < .4 ? .25 : .62, .98, d); // some fluffy, some crisp
        if (vLook.w > .86) { float a = abs(mod(atan(q.y, q.x) + .5236, 1.0472) - .5236); soft = max(1. - smoothstep(.1, .3, d), (1. - smoothstep(.07, .16, d * sin(a))) * (1. - smoothstep(.8, 1., d))); } // and a few with six arms
        diffuseColor.a *= soft * mix(.8, 1., vLook.w);`); }; }
  let storm = 0;
  function weather(dt, t) { const s = storm; storm = Math.max(0, storm - dt / 7);
    for (let i = 0; i < NF; i++) { const k = i * 3; let x = fp[k], y = fp[k + 1], z = fp[k + 2], tx = .13 * Math.sin(t * .7 + i), ty = -.42 * fs[i], tz = .13 * Math.cos(t * .6 + i * 1.7);
      if (s > 0) { const w = s * s * (3 - 2 * s); tx += w * (-z * 1.3 - x * .3 + 2.4 * Math.sin(t * 2.3 + i * .37 + y)); tz += w * (x * 1.3 - z * .3 + 2.4 * Math.cos(t * 2.1 + i * .53 + y)); ty += w * (.5 - (y - CY) * .35 + 3 * Math.sin(t * 1.7 + i * 1.31 + x)); }
      if (full > .02) { tx += full * .34 * Math.sin(t * .9 + y * 1.3 + i); tz += full * .34 * Math.cos(t * .8 + y * 1.1 + i); ty *= 1 - full * .3; } // the finale: flakes waltz down
      const e = Math.min(1, dt * 3.5); fv[k] += (tx - fv[k]) * e; fv[k + 1] += (ty - fv[k + 1]) * e; fv[k + 2] += (tz - fv[k + 2]) * e; x += fv[k] * dt; y += fv[k + 1] * dt; z += fv[k + 2] * dt;
      const d = Math.hypot(x, y - CY, z); if (d > 5.78) { const q = 5.78 / d; x *= q; z *= q; y = CY + (y - CY) * q; }
      fp[k] = x; fp[k + 1] = y; fp[k + 2] = z; if (y < .03) { if (s > .25) { fp[k + 1] = .05; fv[k + 1] = rr(1, 4) * s; } else drop(i); } }
    flakes.material.size = .16 + .17 * Math.min(1, storm * 2) + .045 * full; flakes.material.color.setRGB(1, 1 - .05 * full, 1 - .2 * full); fg.attributes.position.needsUpdate = true; }

  yield;
  // ---------- Floating notes and snow puffs ----------
  const noteT = ['♪', '♫'].map(ch => tex(cv(128, 128, g => { g.font = '700 104px Georgia, "Apple Symbols", "Segoe UI Symbol", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#9a5a08'; g.strokeText(ch, 64, 66); g.fillStyle = '#ffd762'; g.fillText(ch, 64, 66); })));
  const sparkT = tex(cv(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 30); d.addColorStop(0, 'rgba(255,240,196,.9)'); d.addColorStop(.25, 'rgba(255,214,120,.3)'); d.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffe9b0'; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 4 : 30; g.lineTo(32 + Math.sin(i * .7854) * q, 32 - Math.cos(i * .7854) * q); } g.fill(); }));
  const pool = Array.from({ length: 110 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: noteT[0], transparent: true, depthWrite: false })); s.visible = false; s.life = 0; town.add(s); return s; }); let pi = 0;
  const spawn = (kind, pos, o) => { const s = pool[pi++ % pool.length]; s.material.map = kind === 'puff' ? flakeT : kind === 'spark' ? sparkT : noteT[rand() * 2 | 0]; s.material.color.set(o.color || '#fff'); s.position.copy(pos); Object.assign(s, { kind, life: o.life, max: o.life, sz: o.size, vx: o.vx, vy: o.vy, vz: o.vz, ph: rand() * 6 }); s.visible = true; };

  yield;
  // ---------- What each part does when it plays a note ----------
  const v3 = new T.Vector3();
  // A house waking up: a breath of gold dust and a few notes. The finale: gold all around the glass.
  let shower = 0, owed = 0; const greet = P => { if (calm) return; for (let i = 0; i < 9; i++) { v3.set(rr(-.85, .85), rr(.7, P.H), .45); P.G.localToWorld(v3); town.worldToLocal(v3); spawn(i < 4 ? 'note' : 'spark', v3, { life: rr(1.3, 2.7), size: i < 4 ? rr(.4, .55) : rr(.24, .62), vx: rr(-.35, .35), vy: rr(.35, .95), vz: rr(.1, .5) }); } };
  const rain = dt => { if (shower <= 0) return; shower -= dt; owed += dt * 17; while (owed > 1) { owed--; const a = rr(-.25, 3.39), q = rr(6.12, 7.1); v3.set(Math.cos(a) * q, CY + Math.sin(a) * q, rr(-.5, 2)); town.worldToLocal(v3); spawn('spark', v3, { life: rr(1.2, 2.4), size: rr(.2, .62), vx: 0, vy: rr(-.28, .12), vz: 0 }); } };
  const act = {
    drums(P, n) { P.vh = n[2] ? 2.3 : 1.35; P.vq = n[2] ? -1.7 : -.9; if (n[2]) for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; v3.set(s * rr(.2, .8), P.h + .5, rr(-.6, .2)); P.G.localToWorld(v3); town.worldToLocal(v3); spawn('puff', v3, { life: .8, size: .2, vx: s * rr(.2, .5), vy: rr(1, 1.7), vz: rr(0, .4) }); } },
    sax(P, n) { v3.copy(P.top); P.G.localToWorld(v3); town.worldToLocal(v3); spawn('note', v3, { life: 2.6, size: .4 + n[1] * .07, vx: rr(-.2, .2), vy: .62, vz: .25 }); P.vq = 1.1 + n[1] * .25; P.vt = (P.side *= -1) * .5; },
    piano(P, n) { const k = keys[clamp(Math.floor((n[2] - 53) / 4.4), 0, 5)]; k.v = 1; P.vq = -.25; },
    bass(P, n) { P.vt = (P.side *= -1) * 1.5; P.vq = -1.5; },
    vibes(P, n) { const c = clamp(Math.round((n[2] - 74) / 15 * (bulbs.length - 1)), 0, bulbs.length - 1); bulbs.forEach((b, i) => { const d = Math.abs(i - c); if (d < 4) b.v = Math.max(b.v, 1 - d * .22); }); P.vq = .5; },
    bells(P, n) { P.bv += (P.ba >= 0 ? -1 : 1) * 4.2 * n[3]; }
  };

  yield;
  // ---------- Camera and touch ----------
  let ratio = Math.min(devicePixelRatio, 2), pace = .016, yaw = 0, vy = 0, pitch = .2, zoom = 0, zoomT = 0, wob = 0, full = 0, dance = 0, frame = 0, inset = { top: 70, bottom: 150 }, W = 1, H = 1;
  const ray = new T.Raycaster(), m2 = new T.Vector2(), hits = [...Object.values(parts).map(p => p.hit), tip.hit], ptr = new Map(); let moved = 0, pinch = 0, hover = null, flips = [], lastDir = 0;
  const pick = e => { const b = canvas.getBoundingClientRect(); m2.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(m2, cam); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.part : null; };
  // A fingertip is wider than a bell tower: if it lands just beside a house, that house still answers
  // ---- The turning stand. `spin` counts songs: 0 is the first, 1 the next one round, and it may run on for ever either way.
  const grip = new T.Mesh(new T.CylinderGeometry(5.5, 5.8, 1.7, 48, 1, true), new T.MeshBasicMaterial({ visible: false })); grip.position.y = -1.86; globe.add(grip);
  const n = songs.length, seat = i => seats[(i % n + n) % n] + Math.floor(i / n) * 6.28319, angle = s => { const f = Math.floor(s); return seat(f) + (s - f) * (seat(f + 1) - seat(f)); }, STOPS = 6; let spin = 0, spinV = 0, goal = 0, held = null, landed = 0, clickAt = 0, warm = 0, warmT = 0, lit = null, eye = 0;
  const wrapped = i => (Math.round(i) % n + n) % n;
  // Where on the stand a finger is: the angle round from the front, or null when it is somewhere else
  const hold = e => { if (zoomT > .4) return null; const b = canvas.getBoundingClientRect(); m2.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(m2, cam); const h = ray.intersectObject(grip, false)[0]; return h && h.point.z > 0 ? Math.atan2(h.point.x, h.point.z) : null; };
  // Beyond the ends of the lettering is chevron country, with room for a thumb
  const side = a => { const p = plates[wrapped(goal)]; return a === null || Math.abs(a) < p.half - .02 ? 0 : Math.sign(a); };
  const send = to => { goal = to; landed = 0; };
  const gripPx = () => { const f = Math.tan(cam.fov * Math.PI / 360); return H / 2 / f / cam.position.z * 5.35 * 1.12; }; // the drum's radius on the page, so the lacquer keeps up with the finger
  function turnStand(dt) {
    if (held) { // a soft notch at every song: the drum is a little reluctant to leave one and glad to reach the next
      const want = held.raw - Math.sin(held.raw * 6.28319) * .035, was = spin; spin += (want - spin) * (1 - Math.exp(-dt * 38)); spinV = (spin - was) / dt; }
    else if (!landed) { const w = calm ? 26 : 11.5, z = calm ? 1 : .84; for (let left = Math.min(dt, .1); left > 0; left -= .004) { const d = Math.min(left, .004); spinV += (-(spin - goal) * w * w - spinV * 2 * z * w) * d; spin += spinV * d; }
      if (Math.abs(spin - goal) < .006 && Math.abs(spinV) < .12) { spin = goal; spinV = 0; landed = 1; on.song?.(wrapped(goal)); } }
    const k = Math.floor(spin * STOPS + .5); if (k !== clickAt) { clickAt = k; if (Math.abs(spin - eye) > .1) { eye = spin; on.ratchet?.(((k % STOPS) + STOPS) % STOPS === 0); } }
    drum.rotation.y = -angle(spin); warm += (warmT - warm) * Math.min(1, dt * 9);
    plates.forEach((p, i) => { let a = seats[i] + drum.rotation.y; a -= Math.round(a / 6.28319) * 6.28319; const c = Math.max(0, Math.cos(a)), front = clamp(1 - (Math.abs(a) - .12) / .55, 0, 1); // chevrons belong to the song in front
      p.words.gm.emissiveIntensity = .7 + .5 * warm * front; p.words.gm.opacity = p.words.lm.opacity = clamp((c - .08) / .5, 0, 1); // leaf only catches the light as it comes round to the front
      p.arrows.forEach((q, j) => { q.gm.opacity = front * (.72 + .28 * warm); q.lm.opacity = front; q.gm.emissiveIntensity = .45 + (.45 + (lit === (j ? 1 : -1) ? .7 : 0)) * warm; }); }); }
  const near = e => { for (let i = 0; i < 8; i++) { const h = pick({ clientX: e.clientX + Math.cos(i * .7854) * 15, clientY: e.clientY + Math.sin(i * .7854) * 15 }); if (h) return h; } return null; };
  const setHover = h => { if (h === 'snowman') h = null; if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : 'grab'; } };
  // The stand answers before the globe does
  canvas.addEventListener('pointerdown', e => { if (held || ptr.size || e.button) return; const a = on.ready?.() === false ? null : hold(e); if (a === null) return; e.stopImmediatePropagation(); try { canvas.setPointerCapture(e.pointerId); } catch {}
    held = { id: e.pointerId, x: e.clientX, a, from: spin, home: Math.round(goal), raw: spin, far: 0, trail: [[e.timeStamp, spin]], R: gripPx() }; landed = 0; warmT = 1; canvas.style.cursor = 'grabbing'; on.grip?.(); });
  canvas.addEventListener('pointermove', e => { if (!held) return; e.stopImmediatePropagation(); if (e.pointerId !== held.id) return; const dx = e.clientX - held.x; held.far = Math.max(held.far, Math.abs(dx)); held.raw = held.from - (held.far < 5 ? 0 : dx) / held.R / (dx < 0 ? seat(held.home + 1) - seat(held.home) : seat(held.home) - seat(held.home - 1)); held.trail.push([e.timeStamp, held.raw]); while (held.trail.length > 2 && e.timeStamp - held.trail[0][0] > 90) held.trail.shift(); });
  const letGo = e => { if (!held || e.pointerId !== held.id) return; e.stopImmediatePropagation(); const h = held, [t0, r0] = h.trail[0], v = clamp((h.raw - r0) / Math.max(16, e.timeStamp - t0) * 1000, -7, 7); held = null; if (e.pointerType !== 'mouse') warmT = 0; canvas.style.cursor = 'grab';
    if (e.type === 'pointercancel') return send(h.home); if (h.far < 7) { const s = side(h.a); if (s) send(h.home + s); else { send(h.home); if (!calm) spinV = .9; } return; } // a tap on the title only makes it stir
    // Let go: it carries on a little, then the nearest notch takes it. A clear push always counts, however short.
    const gone = h.raw - h.home, on_ = gone + v * .16; spinV = v * .7; send(h.home + (Math.abs(on_) < .5 ? Math.abs(on_) > .16 && Math.sign(on_) === Math.sign(gone) ? Math.sign(on_) : 0 : Math.round(on_))); };
  canvas.addEventListener('pointerup', letGo); canvas.addEventListener('pointercancel', letGo);
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || ptr.size) return; const a = on.ready?.() === false ? null : hold(e); if (a === null) { if (lit !== null || warmT) { warmT = 0; lit = null; canvas.style.cursor = 'grab'; hover = null; } return; } e.stopImmediatePropagation(); hover = null; warmT = 1; lit = side(a); canvas.style.cursor = lit ? 'pointer' : 'grab'; });
  canvas.addEventListener('pointerleave', () => { if (!held) { warmT = 0; lit = null; } });
  canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); try { canvas.setPointerCapture(e.pointerId); } catch {} if (ptr.size === 1) moved = 0; else moved = 99; vy = 0; });
  canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') setHover(pick(e)); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1], dt = Math.max(1, e.timeStamp - p[2]); ptr.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomT = clamp(zoomT + (d - pinch) / 260, 0, 1); pinch = d; return; }
    moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; canvas.style.cursor = 'grabbing'; const k = 5.2 / Math.min(W, 900); yaw += dx * k; vy = dx * k / dt * 1000; pitch = clamp(pitch + dy * .003, .05, .6);
    // Quick back-and-forth drags count as shaking.
    const dir = Math.abs(dx) / dt > .7 ? Math.sign(dx) : 0; if (dir && dir !== lastDir) { lastDir = dir; flips = flips.filter(t => e.timeStamp - t < 800); flips.push(e.timeStamp); if (flips.length >= 4) { flips = []; on.shake(); } } });
  const up = e => { if (!ptr.delete(e.pointerId)) return; pinch = 0; if (e.type === 'pointerup' && moved < 7 && !ptr.size) { const h = pick(e) || e.pointerType !== 'mouse' && near(e); if (h === 'snowman') { if (tip.t > 2.4) { tip.t = 0; tip.still = false; } } else if (h) on.house(h); else on.sky?.(e.clientX, e.clientY); } canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomT = clamp(zoomT - e.deltaY * .0016, 0, 1); }, { passive: false });
  function resize() { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; }

  function step(real, t, beat) {
    const dt = Math.min(real, .05); if (real < .2) pace += (real - pace) * .03; if (frame > 90 && pace > .024 && ratio > 1) { ratio = Math.max(1, ratio - .25); pace = .016; frame = 1; resize(); }
    if (!ptr.size) { yaw += vy * dt; vy *= Math.exp(-dt * 2.6); }
    zoom += (zoomT - zoom) * Math.min(1, dt * 6); const z = zoom * zoom * (3 - 2 * zoom);
    const ht = Math.max(160, H - inset.top - inset.bottom), tan = Math.tan(cam.fov * Math.PI / 360), far = Math.max(13 / 2 / tan * H / ht, 12.7 / 2 / tan / cam.aspect), near = Math.max(8.2, Math.min(9.5 / tan / cam.aspect / 2.1, 13)), dist = far + (near - far) * z, ty = 2.3 * z + 2.2 * (1 - z) - 0;
    const pp = pitch * (1 - z * .45); cam.position.set(0, ty * z + (1 - z) * 2.3 + Math.sin(pp) * dist, Math.cos(pp) * dist); cam.lookAt(0, (1 - z) * 2.3 + z * 1.75, 0); cam.setViewOffset(W, H, 0, (inset.bottom - inset.top) / 2 * (1 - z * .3), W, H);
    town.rotation.y = yaw + (calm ? 0 : Math.sin(t * .22) * .05); glass.material.uniforms.k.value = 1 - z * .8;
    wob = Math.max(0, wob - dt / 1.1); const q = calm ? 0 : wob * wob; globe.rotation.z = Math.sin(t * 27) * .055 * q; globe.position.x = Math.sin(t * 31) * .28 * q; globe.position.y = Math.abs(Math.sin(t * 23)) * .22 * q;
    turnStand(Math.max(.001, real)); weather(dt, t); rain(dt); doff(dt); if (thread.visible = call > .01) thread.children.forEach(m => { m.material.opacity = m.full * call; });
    const count = Object.values(parts).filter(p => p.on).length; full += ((count === 6 ? 1 : 0) - full) * Math.min(1, dt * 1.8); dance += ((count === 6 ? 1 : 0) - dance) * Math.min(1, dt * .9);
    for (const name in parts) { const P = parts[name]; P.lvl += ((P.on ? 1 : 0) - P.lvl) * Math.min(1, dt * (P.on ? 7 : 2.4)); P.hov += ((hover === name || P.focus ? 1 : 0) - P.hov) * Math.min(1, dt * 12);
      const L = P.lvl; P.mat.emissiveIntensity = L * (name === 'piano' ? .68 : .91); P.halo.material.opacity = L * .15 + P.hov * .13 + (name === 'piano' ? call * .2 : 0); P.spill.material.opacity = L * .34;
      if (!calm) { // Springs run in small fixed steps, so slow frames never fling a roof.
        for (let left = Math.min(real, .6); left > 0; left -= .012) { const d = Math.min(left, .012); P.vq += (-P.sq * 260 - P.vq * 13) * d; P.sq += P.vq * d; P.vt += (-P.tilt * 60 - P.vt * 5) * d; P.tilt += P.vt * d; P.vh -= 15 * d; P.hop += P.vh * d; if (P.hop < 0) { P.hop = 0; P.vh = 0; } } P.cap.position.y = P.hop;
        const s = clamp(P.sq, -.12, .12) + P.hov * .025; P.body.scale.set(1 - s * .5, 1 + s, 1 - s * .5); P.body.rotation.z = clamp(P.tilt, -.12, .12); } }
    const B = parts.bells; B.bv += (-B.ba * 30 - B.bv * .9) * dt; B.ba = clamp(B.ba + B.bv * dt, -1, 1); B.bell.rotation.x = calm ? B.ba * .15 : B.ba;
    for (const k of keys) { k.v = (k.v || 0) * Math.exp(-dt * 4.5); k.material.opacity = k.v * .7; }
    for (const b of bulbs) { b.v *= Math.exp(-dt * 3); b.gw.material.opacity = parts.vibes.lvl * .22 + b.v * .95; b.gw.scale.setScalar(.38 + b.v * .5); b.m.scale.setScalar(.038 + b.v * .03); }
    const part = count / 6; lights.forEach((l, i) => { l.material.opacity = clamp(.14 + part * .4 + full * .35 + (calm ? 0 : .12 * Math.sin(t * 2.2 + i * 2.1)), 0, 1); }); star.material.emissiveIntensity = .25 + full * .9; starG.material.opacity = .1 + full * .4; starG.scale.setScalar(1.7 + full * 1.5); star.rotation.y = calm ? 0 : Math.sin(t * .8) * .4; manG.material.opacity = .05 + full * .15; man.rotation.z = calm ? 0 : Math.sin(beat * Math.PI) * ((count ? .02 : 0) + dance * .05); treeL.intensity = 3.5 + part * 1.5 + full * 3 + gloom * 1.5; hemi.intensity = (2.05 + part * .3) * (1 - gloom * .64); moon.intensity = 1.75 * (1 - gloom * .6);
    for (const p of people) { const d = p.ring ? dance * dance * (3 - 2 * dance) : 0, liv = count ? .45 + .55 * part : 0, hop = calm ? 0 : Math.abs(Math.sin(beat * Math.PI + p.i * .4)) * (liv * .035 + dance * .13), a = p.i / RINGN * 6.283 + (calm ? 0 : beat * .16);
      if (p.ring) { const rx = Math.cos(a) * 1.72, rz = TZ + Math.sin(a) * 1.72; p.G.position.set(p.x + (rx - p.x) * d, hop, p.z + (rz - p.z) * d); p.G.rotation.y = p.face + d * (((-a - Math.PI / 2 - p.face) % 6.283 + 9.425) % 6.283 - 3.1416); } else p.G.position.y = .06 + hop * .6;
      p.G.rotation.z = calm ? 0 : Math.sin(beat * Math.PI + p.i) * (.03 * liv + .1 * dance) + Math.sin(t * .9 + p.i * 1.9) * .016 * (1 - liv); p.G.scale.y = p.G.scale.x * (calm ? 1 : 1 + Math.sin(t * 1.5 + p.i * 2.3) * .008); p.arms.forEach((r, k) => { const s = k ? 1 : -1; r.rotation.z = s * (.17 + dance * (p.ring ? 1.25 : 1.9 + .4 * Math.sin(beat * 6.28))); }); }
    if (!calm) { const D = dance * dance * (3 - 2 * dance), lv = count ? 1 : 0, w = Math.sin(beat * Math.PI), hop = Math.abs(w); // the dog nods along, then hops, twirls its ears and wags once the band is full
      dog.G.position.y = .02 + hop * .3 * D; dog.G.rotation.y = dog.face + Math.sin(beat * Math.PI / 2) * .35 * D; dog.body.rotation.z = w * (.015 * lv + .13 * D); dog.body.scale.y = 1 + (hop - .5) * .1 * D; dog.head.rotation.z = Math.sin(beat * Math.PI + .5) * (.07 * lv + .2 * D); dog.head.rotation.x = -.1 * D * hop;
      dog.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (.05 * lv * hop + .75 * D * hop); }); dog.tail.rotation.y = Math.sin(lv ? beat * 6.28319 : t * 3) * (.2 + .25 * lv + .3 * D); }
    else dog.G.rotation.y = dog.face;
    for (const s of pool) if (s.visible) { s.life -= dt; if (s.life <= 0) { s.visible = false; continue; } const u = 1 - s.life / s.max; if (s.kind === 'puff') s.vy -= 4 * dt; else if (s.kind === 'note') s.vx += Math.cos(u * 9 + s.ph) * 1.2 * dt; s.position.x += s.vx * dt; s.position.y += s.vy * dt; s.position.z += s.vz * dt; s.material.opacity = Math.min(1, u * 8) * Math.min(1, (1 - u) * 2.5) * (s.kind === 'spark' ? .6 + .4 * Math.sin(u * 26 + s.ph) : 1); s.scale.setScalar(s.sz * (.6 + .4 * Math.min(1, u * 5))); s.material.rotation = s.kind === 'note' ? Math.sin(u * 8 + s.ph) * .3 : 0; }
    if (frame++ % 3 === 0) gl.shadowMap.needsUpdate = true; gl.render(scene, cam);
  }
  // Portraits of the very same fir, under the same moon, for the hills outside the glass
  const firs = []; for (const i of [0, 1, 2]) { yield; const w = 370, h = 550, sc = new T.Scene(), G = fir(0, 0, 1, .3, 4, sc), l = moon.clone(), up = .2; G.rotation.y = i * 1.9; sc.add(hemi.clone(), l, l.target);
    const c = new T.OrthographicCamera(-.37, .37, 1.04, -.06, .1, 20); c.position.set(0, Math.sin(up) * 8, Math.cos(up) * 8); c.lookAt(0, 0, 0); gl.setPixelRatio(1); gl.setSize(w, h, false); gl.shadowMap.needsUpdate = true; gl.render(sc, c); const out = cv(w, h, g => g.drawImage(canvas, 0, 0)); l.shadow.map?.dispose(); firs.push(out); }
  resize();
  // Hand the paint and the shaders to the graphics chip a little at a time, so the first picture does not hold everything up
  const paints = new Set(); scene.traverse(o => { for (const m of [o.material || []].flat()) for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k]) paints.add(m[k]); });
  for (const t of paints) { gl.initTexture(t); yield; }
  yield gl.compileAsync(scene, cam);
  return { firs, get near() { return zoom; },
    foot() { let a = 0, y = 0, lo = -1e9; for (let i = 0; i < 48; i++) { const q = i / 48 * 6.28319; v3.set(Math.sin(q) * 5.97, -2.7, Math.cos(q) * 5.97).project(cam); const px = (v3.x + 1) / 2 * W - W / 2, py = (1 - v3.y) / 2 * H; if (px > a) { a = px; y = py; } lo = Math.max(lo, py); } return { x: W / 2, y, a, b: lo - y }; }, // the stand's outline on the page
    view() { const ht = Math.max(160, H - inset.top - inset.bottom), tan = Math.tan(cam.fov * Math.PI / 360), far = Math.max(6.5 / tan * H / ht, 6.35 / tan / cam.aspect), u = H / 2 / tan / far; return { x: W / 2, y: H / 2 - (inset.bottom - inset.top) / 2 + u * .1, R: R * u * 1.02 }; }, parts, gl, resize, step, inset, get hover() { return hover; },
    set(name, v) { if (v && !parts[name].on) greet(parts[name]); parts[name].on = v; }, invite(k) { call = k; }, dim(k) { if (k !== gloom) { gloom = k; hemi.color.copy(dayC).lerp(duskC, k); } }, celebrate() { if (!calm) shower = 5; }, note(name, n) { act[name](parts[name], n); }, focus(name) { for (const k in parts) parts[k].focus = k === name; },
    // The lowest edge of the stand when the globe is at rest, whatever the view is doing now
    base() { const c = cam.clone(), tan = Math.tan(cam.fov * Math.PI / 360), ht = Math.max(160, H - inset.top - inset.bottom), d = Math.max(6.5 / tan * H / ht, 6.35 / tan / cam.aspect); c.position.set(0, 2.3 + Math.sin(.2) * d, Math.cos(.2) * d); c.lookAt(0, 2.3, 0); c.setViewOffset(W, H, 0, (inset.bottom - inset.top) / 2, W, H); c.updateMatrixWorld(); let y = 0; for (let i = -4; i <= 4; i++) { v3.set(Math.sin(i * .1) * 5.97, -2.7, Math.cos(i * .1) * 5.97).project(c); y = Math.max(y, (1 - v3.y) / 2 * H); } return y; },
    // ---- For the page: turn to a song (the short way round), one step either way, a hint, new lettering once its typeface is in
    playSong(i) { let d = (i - wrapped(goal)) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; if (d) send(Math.round(goal) + d); }, stepSong(d) { if (!held) send(Math.round(goal) + d); }, get turningStand() { return !!held; }, get song() { return wrapped(goal); },
    hint() { if (held || !landed || calm) return; landed = 0; spinV = 2.6; }, warm(v) { warmT = v ? 1 : 0; lit = v; }, engrave() { plates.forEach(p => p.words.paint()); },
    chevron(d) { const p = plates[wrapped(goal)], a = d * p.reach, q = swell(-1.8); v3.set(Math.sin(a) * q, -1.8, Math.cos(a) * q); globe.localToWorld(v3).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; },
    spot(name) { const P = parts[name]; v3.set(0, P.H * .6, .4); P.G.localToWorld(v3); v3.project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; },
    shake() { storm = 1; wob = 1; }, turn(d) { vy = clamp(vy + d, -3, 3); }, get zoomed() { return zoomT > .5; }, zoom(v) { zoomT = v; }, nudge(v) { zoomT = clamp(zoomT + v, 0, 1); },
    anchor(name) { const P = parts[name]; v3.set(0, P.H + .3, 0); P.G.localToWorld(v3); v3.project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; } };
};
