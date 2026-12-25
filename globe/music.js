/* The band and its songbook, all of it in the public domain: a slow swing on "Jingle Bells"
   (J. L. Pierpont, 1857), "Deck the Halls" (Welsh, 16th century), "We Wish You a Merry
   Christmas" (English, traditional) and "Silent Night" (F. X. Gruber, 1818).
   Everything is synthesised here, sample by sample. The same file runs as a
   plain script (for the note lists that drive the animation) and as a Web
   Worker (to render each part). A song is played once through, from its first bar to its last ring. */
(root => {
  const BPM = 108, BEATS = 128, VERSE = 64, SPB = 60 / BPM, SR = 44100;
  const TAIL = 2.5; // seconds left at the end of a recording for the last notes to ring away
  // Off-beats land late: that is the swing.
  const swing = (b, sw) => { const w = Math.floor(b + 1e-6), f = b - w; return w + (Math.abs(f - .5) < .01 ? sw : f); };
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
    Cm:[58,62,63,67], F7:[57,62,63,67], Bb:[55,60,62,65], D7:[60,63,66,69], G7:[53,57,59,64], Cs:[58,60,62,65], A7:[55,61,64,67], Eb:[58,62,65,67] };
  const changes = ('F F Gm C Am Dm Cm F7 Bb Bb F D7 G7 G7 Gm C F F Gm C Am Dm Cm F7 Bb Bb F D7 Gm C F Cs ' +
    'F F Am Dm F F7 Bb Bb Gm Gm C C Gm C F Dm F F Am Dm F F7 Bb D7 Gm Gm Am Dm Gm C F Cs').split(' ');
  const comp = [[0,1.5],[1,2.5],[0,1.5,3],[1,2,3.5],[1.5,3],[1,2],[0,1.5,3],[0,2],
                [1.5,3],[0,1.5],[1,2.5],[0,2,3.5],[1.5,3],[1,2,3.5],[1.5,3],[0],
                [0,2],[1.5,2.5],[0,2],[1,2.5,3.5],[0,2],[1.5,3],[0,2],[1.5,3],
                [0,2],[1.5,2.5],[0,2],[1,2.5],[0,1.5,3],[1,2,3],[0,1.5,3],[0]];
  const piano = [];
  comp.forEach((hits, bar) => hits.forEach((h, i) => {
    const push = h % 1 ? .5 : 0, ch = V[changes[Math.floor((bar * 4 + h + push) / 2) % 64]];
    const len = h % 1 ? 1.2 : (bar === 31 ? 3 : i === hits.length - 1 ? 1.1 : .7);
    ch.forEach((m, k) => piano.push([bar * 4 + h, len, m, .52 + (k === 3 ? .16 : 0) + (h % 1 ? .08 : 0)]));
  }));
  piano.push([30.5,.5,76,.6],[31,.5,74,.6],[31.5,.6,70,.55],[61.5,.5,72,.6],[62,.5,74,.6],[62.5,.5,77,.68],[63,.9,79,.7],
    ...later([[14.5,.5,77,.55],[15,.5,74,.55],[15.5,.6,70,.5],[29.5,.5,76,.55],[30,.5,77,.55],[30.5,.5,81,.6],[31,.8,84,.62],[61.5,.5,77,.6],[62,.5,79,.6],[62.5,.5,81,.65],[63,.9,84,.7]]));
  piano.sort((a, b) => a[0] - b[0]);

  const bass = [41,40,38,36, 31,34,36,40, 45,40,38,41, 36,39,41,45, 46,45,43,41, 45,41,38,42, 43,41,40,38, 43,38,36,40,
    41,36,38,40, 43,34,36,40, 45,43,38,37, 36,43,41,45, 46,43,41,38, 36,41,38,42, 43,38,36,40, 41,45,43,36,
    41,36,41,43, 45,40,38,40, 41,36,39,45, 46,41,38,42, 43,38,43,41, 40,36,40,42, 43,38,36,40, 41,45,38,40,
    41,43,45,46, 45,40,38,40, 41,36,39,45, 46,41,38,42, 43,38,43,44, 45,40,38,42, 43,38,36,40, 41]
    .map((m, i) => [i, i === 124 ? 3 : .95, m, i % 4 === 0 ? .95 : .8]);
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

  const jingle = { id: 'jingle', title: 'Jingle Bells', bpm: BPM, meter: 4, end: 124, beats: BEATS, sw: .64, mix: {}, parts: { sax, piano, bass, vibes, bells } };

  // ---------- The other songs: a melody and its chords, and the band works out the rest ----------
  const ROOT = { F: 41, Gm: 43, C: 36, Am: 45, Dm: 38, Cm: 36, F7: 41, Bb: 46, D7: 38, G7: 43, Cs: 36, A7: 45, Eb: 39 };
  // Plain chords for the parts that carry the tune, and piano voicings that leave them room
  const TRIAD = { F: [5,9,0], Gm: [7,10,2], C: [0,4,7], Am: [9,0,4], Dm: [2,5,9], Cm: [0,3,7], F7: [5,9,0], Bb: [10,2,5], G7: [7,11,2], Cs: [0,5,7], A7: [9,1,4], Eb: [3,7,10] };
  const SOFT = { ...V, Gm: [58,62,65,67], Dm: [57,60,62,65], F7: [57,60,63,67], Eb: [58,63,65,67] };
  function arrange({ id, title, bpm, meter, end, beats, sw, up = 0, slow = false, mix = {}, tune, chords, hits, ring, vibe, peal }) {
    let t = 0; const segs = chords.trim().split(/\s+/).map(c => { const [ch, n] = c.split(':'), q = { ch, from: t, n: +n }; t += +n; return q; }), at = b => segs.findLast(q => b >= q.from - 1e-6) || segs[0];
    const piano = [], bass = [], vibes = [], bells = [], last = at(end).ch, V = SOFT, nearest = (list, to, not) => list.reduce((a, m) => m !== not && Math.abs(m - to) < Math.abs(a - to) ? m : a, 999);
    for (let bar = 0; bar * meter < end; bar++) { const b0 = bar * meter;
      if (slow) for (let i = 0; i < meter * 2; i++) { const b = b0 + i / 2; if (b < end) piano.push([b, 1.6, V[at(b).ch][[0, 1, 2, 3, 2, 1][i % 6]], i ? .5 : .62]); } // a rolling left hand
      else hits[bar % hits.length].forEach((h, i, a) => { const b = b0 + h, off = h % 1 ? .5 : 0; if (b < end) V[at(b + off).ch].forEach((m, k) => piano.push([b, off ? 1.1 : i === a.length - 1 ? 1 : .7, m, .52 + (k === 3 ? .16 : 0) + off * .16])); });
    }
    // The vibraphone and the bells take every note from the tune or from the plain chord under it
    const fits = (m, b) => TRIAD[at(b).ch].includes(m % 12), tones = (b, lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(m => fits(m, b)), sung = (a, z) => tune.filter(n => n[0] >= a - 1e-6 && n[0] < z - 1e-6 && n[0] < end);
    const play = { // each works over the beats from a to z
      double: (a, z, v = .7) => sung(a, z).forEach(([b, d, m]) => vibes.push([b, d, m + 12, v])), // the tune itself, high up
      thirds: (a, z, v = .7) => sung(a, z).forEach(([b, d, m]) => { const under = tones(b, m + 4, m + 9).at(-1); if (fits(m, b) && under) vibes.push([b, d, under, v]); }), // the nearest chord note under the tune
      pahpah: (a, z, v = .55) => { for (let b = a; b < z && b < end; b++) if (b % meter) tones(b, 72, 82).slice(0, 2).forEach(m => vibes.push([b, .5, m, v])); }, // the two light beats of a waltz
      echo: (a, z, v = .55) => sung(a, z).filter(n => n[1] > 2.5).forEach(([b, , m]) => { for (const k of [1, 2]) if (b + k < end) { const up = tones(b + k, m + 12, m + 24); vibes.push([b + k, .9, up[k] ?? up.at(-1), v]); } }) }; // under a held note, two more climb the chord
    vibe(play);
    // A bell rings the note being sung on that beat, or the root when the tune is only passing through
    const toll = (b, d, v = .9) => { if (b >= end) return; const n = tune.find(n => n[0] <= b + 1e-6 && n[0] + n[1] > b + .1), m = n && fits(n[2], b) ? n[2] : tones(b, 65, 77).find(m => m % 12 === TRIAD[at(b).ch][0]); bells.push([b, d, m < 65 ? m + 12 : m, v]); };
    peal(toll, bells);
    segs.forEach((q, i) => { const r0 = ROOT[q.ch], next = segs[i + 1] && ROOT[segs[i + 1].ch], fifth = r0 + 7 > 48 ? r0 - 5 : r0 + 7;
      for (let k = 0; k < q.n; k++) { const b = q.from + k; if (b >= end) break; const lead = next && nearest(Array.from({ length: 13 }, (_, i) => 36 + i).filter(m => m !== r0 && TRIAD[q.ch].includes(m % 12)), next, next); if (slow) { if (k === 0) bass.push([b, 2, r0, .9]); else if (k === 2) bass.push([b, .9, fifth, .6]); continue; }
        bass.push([b, .95, !k ? r0 : k === q.n - 1 && next && next !== r0 ? lead : fifth, k ? .8 : .95]); } });
    // Everyone lands together
    V[last].forEach((m, k) => piano.push([end, 3, m, .56 + (k === 3 ? .14 : 0)])); bass.push([end, 3, ROOT[last], .95]); bells.push([end, 4, tones(end, 69, 80).find(m => m % 12 === TRIAD[last][0]), .9]);
    tones(end, 72, 90).slice(0, 4).forEach((m, k) => vibes.push([end + k * .5, k === 3 ? 3 : .6, m, .5 + k * .05]));
    const lift = notes => notes.sort((a, b) => a[0] - b[0]).map(([b, d, m, v]) => [b, d, m + up, v]);
    return { id, title, bpm, meter, end, beats, sw, slow, mix, ring, parts: { sax: lift(tune.map(n => [...n, n[1] > 1.2 ? .95 : .82])), piano: lift(piano), bass: lift(bass), vibes: lift(vibes), bells: lift(bells) } }; }
  const from = (b0, notes) => notes.map(([b, d, m]) => [b + b0, d, m]);

  // Deck the Halls: a brisk swing, twice through
  const hall = [[0,1.45,72],[1.5,.45,70],[2,.9,69],[3,.9,67],[4,.9,65],[5,.9,67],[6,.9,69],[7,.9,65]], fala = [[8,.45,67],[8.5,.45,69],[9,.45,70],[9.5,.45,67],[10,1.45,69],[11.5,.45,67],[12,.9,65],[13,.9,64],[14,1.7,65]];
  const halls = [...hall, ...fala, ...from(16, [...hall, ...fala]),
    ...from(32, [[0,1.45,67],[1.5,.45,69],[2,.9,70],[3,.9,67],[4,1.45,69],[5.5,.45,70],[6,.9,72],[7,.9,67],[8,.45,69],[8.5,.45,71],[9,.9,72],[10,.45,74],[10.5,.45,76],[11,.9,77],[12,.9,76],[13,.9,74],[14,1.7,72]]),
    ...from(48, [...hall, [8,.45,74],[8.5,.45,74],[9,.45,74],[9.5,.45,74],[10,1.45,72],[11.5,.45,70],[12,.9,69],[13,.9,67],[14,1.7,65]])];
  const hallsChords = 'F:2 Am:2 Dm:2 F:2 C:2 F:2 Cs:1 C:1 F:2  F:2 Am:2 Dm:2 F:2 C:2 Dm:2 Cs:1 C:1 F:2  C:4 F:2 C:2 F:2 G7:2 C:1 G7:1 C:2  F:2 Am:2 Dm:2 F:2 Bb:2 F:2 F:1 C:1 F:2 ';
  const deck = arrange({ id: 'deck', title: 'Deck the Halls', bpm: 152, meter: 4, end: 126, beats: 130, sw: .62, up: 2, tune: [...halls, ...from(64, halls)], chords: hallsChords + hallsChords, hits: comp.slice(0, 16),
    // The vibraphone answers every "fa la la"; the second time round it sings along underneath as well
    ring: { bells: .3, vibes: .3 }, vibe: p => { for (const c of [0, 64]) for (const q of [0, 16, 32, 48]) { if (c) p.thirds(c + q, c + q + 8, .6); else p.pahpah(c + q, c + q + 8, .42); p.double(c + q + 8, c + q + 16); } },
    peal: toll => { for (let b = 0; b < 126; b += 4) { toll(b, b % 16 === 12 ? 1 : 2); if (b % 16 === 12) toll(b + 2, 2, .7); } } });

  // We Wish You a Merry Christmas: a jazz waltz. Two bars in, then wish, wish, tidings, wish
  const wishes = [[-1,.9,60],[0,.9,65],[1,.45,65],[1.5,.45,67],[2,.45,65],[2.5,.45,64],[3,.9,62],[4,.9,62],[5,.9,62],[6,.9,67],[7,.45,67],[7.5,.45,69],[8,.45,67],[8.5,.45,65],[9,.9,64],[10,.9,60],[11,.9,60],
    [12,.9,69],[13,.45,69],[13.5,.45,70],[14,.45,69],[14.5,.45,67],[15,.9,65],[16,.9,62],[17,.45,60],[17.5,.45,60],[18,.9,62],[19,.9,67],[20,.9,64],[21,1.8,65]];
  const tidings = [[-1,.9,60],[0,.9,65],[1,.9,65],[2,.9,65],[3,1.8,64],[5,.9,64],[6,.9,65],[7,.9,64],[8,.9,62],[9,1.8,60],[11,.9,67],[12,.9,69],[13,.9,67],[14,.9,65],[15,.9,72],[16,.9,60],[17,.45,60],[17.5,.45,60],[18,.9,62],[19,.9,67],[20,.9,64],[21,1.8,65]];
  const wishChords = 'F:3 Bb:3 G7:3 C:3 A7:3 Dm:3 Gm:1 C:2 F:3 ';
  const wish = arrange({ id: 'wish', title: 'We Wish You a Merry Christmas', bpm: 156, meter: 3, end: 99, beats: 103, sw: .62, tune: [...from(6, wishes), ...from(30, wishes), ...from(54, tidings), ...from(78, wishes)],
    chords: 'F:3 C:3 ' + wishChords + wishChords + 'F:3 C:3 G7:3 C:3 F:3 Dm:3 Gm:1 C:2 F:3 ' + wishChords, hits: [[0,1.5],[1,2],[0,1.5],[1,2],[0,2],[1,2],[.5,2],[1,2]],
    // Light off-beats, then harmony, then the tune itself on top for the last verse. The bells peal the introduction and mark each bar.
    ring: { bells: .28, vibes: .22 }, vibe: p => { p.pahpah(0, 29); p.thirds(29, 77); p.double(77, 99); },
    peal: (toll, bells) => { [77, 72, 69, 76, 72, 67].forEach((m, b) => bells.push([b, 1, m, .8])); for (let b = 6; b < 99; b += 3) toll(b, 3); } });

  // Silent Night: slow and hushed, once through
  const calm = [[0,1.45,65],[1.5,.45,67],[2,.95,65],[3,2.7,62]], mild = [[0,1.9,67],[2,.95,67],[3,1.45,70],[4.5,.45,69],[5,.95,67],[6,1.45,65],[7.5,.45,67],[8,.95,65],[9,2.7,62]];
  const silent = arrange({ id: 'silent', title: 'Silent Night', bpm: 92, meter: 3, end: 69, beats: 73, sw: .5, slow: true, mix: { drums: .42, sax: .9, piano: 1.05, bass: .85, vibes: .95, bells: .9 },
    tune: [...calm, ...from(6, calm), [12,1.9,72],[14,.95,72],[15,2.7,69],[18,1.9,70],[20,.95,70],[21,2.7,65], ...from(24, mild), ...from(36, mild),
      [48,1.9,72],[50,.95,72],[51,1.45,75],[52.5,.45,72],[53,.95,69],[54,2.8,70],[57,2.8,74],[60,1.45,70],[61.5,.45,65],[62,.95,62],[63,1.45,65],[64.5,.45,63],[65,.95,60],[66,2.95,58],[69,3,58]],
    chords: 'Bb:3 Bb:3 Gm:3 Gm:3 F7:3 F7:3 Bb:3 Bb:3 Eb:3 Eb:3 Bb:3 Gm:3 Eb:3 Eb:3 Bb:3 Gm:3 Cm:3 F7:3 Bb:3 Gm:3 Bb:3 F7:3 Eb:3 Bb:3',
    // The vibraphone is a music box, playing the tune high and quiet; one soft bell every other bar
    ring: { bells: .6, vibes: .6 }, vibe: p => { p.double(0, 69, .6); p.echo(0, 69, .38); }, peal: toll => { for (let b = 0; b < 69; b += 6) toll(b, 6, .7); } });

  const songs = [jingle, deck, wish, silent];
  for (const s of songs) { s.spb = 60 / s.bpm; s.length = s.beats * s.spb; s.n = Math.round((s.length + TAIL) * SR);
    s.parts.drums = Array.from({ length: s.end + 1 }, (_, b) => { const k = b % s.meter, back = s.meter === 4 ? k % 2 : k === 1 ? 1 : 0; return [b, 1, back, k ? back ? 1 : .6 : .8]; }).filter(n => !s.slow || n[0] % 3 !== 2);
    for (const p in s.parts) s.parts[p].forEach(n => { n.push(swing(n[0], s.sw) * s.spb); }); }   // n[4] = seconds

  // ---------- Synthesis ----------
  const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 2147483648 - 1);
  // State-variable filter: returns [low, band, high] through the closure.
  const svf = (f, q) => { const g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR), k = 1 / q, a = 1 / (1 + g * (g + k)); let s1 = 0, s2 = 0;
    return (x, o) => { const v3 = x - s2, v1 = a * s1 + g * a * v3, v2 = s2 + g * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; return o === 0 ? v2 : o === 1 ? v1 : x - k * v1 - v2; }; };
  let wrap = true; // the overture's tails come round to its start; a song's simply ring out
  const put = (out, t, len, fn) => { const i0 = Math.round(t * SR), L = out.length, n = Math.min(Math.round(len * SR), wrap ? Infinity : L - i0);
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
    drums(o, S) { const r = rng(7), { spb, end, meter } = S, at = b => swing(b, S.sw) * spb;
      if (S.slow) { for (let b = 0; b < end; b++) { const k = b % 3; if (!k) hit.kick(o, b * spb, b % 6 ? .5 : .75); else hit.hat(o, b * spb, k === 1 ? .26 : .18, r); if (b % 6 === 4) hit.snare(o, b * spb, .16, r); if (b % 12 === 11) hit.tom(o, at(b + .5), .2, 128); } hit.kick(o, end * spb, .7); return; } // barely there
      const run = b => [[0, 0], [1/3, 0], [2/3, 170], [1, 170], [4/3, 128], [5/3, 98]].forEach(([f, pitch], k) => pitch ? hit.tom(o, (b + f) * spb, .42 + k * .04, pitch) : hit.snare(o, (b + f) * spb, .3 + k * .1, r));
      for (let b = 0; b < end; b++) { const t = b * spb, bar = b / meter | 0, k = b % meter, busy = b >= end - 2 || bar % 4 === 3 && k >= meter - 2;
        if (meter === 3) { if (!k) hit.kick(o, t, bar % 2 ? .7 : .95); else if (k === 2) hit.kick(o, at(b + .5), bar % 2 ? .3 : 0);
          hit.hat(o, t, k ? .3 : .2, r); if (k === 1) hit.hat(o, at(b + .5), .17, r); if (k && !busy) hit.snare(o, t, k === 1 ? .42 : .2, r); }
        else { const back = b % 2; hit.kick(o, t, k === 0 ? .95 : k === 2 ? .62 : .24); if (b % 8 === 5) hit.kick(o, at(b + .5), .5);
          hit.hat(o, t, back ? .3 : .2, r); if (back) hit.hat(o, at(b + .5), .17, r); if (b % 16 === 13) hit.hat(o, at(b + .5), .2, r, 1);
          if (back && !busy) hit.snare(o, t, .5, r); if (b % 8 === 6) hit.snare(o, at(b + .5), .17, r); }
        // Every fourth bar, and once more before the last chord: a triplet run down the drums
        if (b === end - 2 || bar % 4 === 3 && k === meter - 2 && b < end - 4) run(b); }
      hit.kick(o, end * spb, .95); hit.snare(o, end * spb, .5, r); hit.hat(o, end * spb, .25, r, 1); },

    bass(o, S) { const r = rng(3);
      for (const [b, d, m, v, t] of S.parts.bass) { const f = hz(m), len = Math.min(d * S.spb + .1, d > 1 ? 1.7 : .62), n = len * SR | 0;
        // Plucked string (Karplus-Strong) with a rounded pluck, plus a sine for the wooden body.
        const P = SR / f - .5, D = Math.floor(P), fr = P - D, buf = new Float32Array(D + 2), lp = svf(620, .7), body = svf(190, 1.2);
        for (let i = 0; i < buf.length; i++) buf[i] = lp(r(), 0) * 2.2 + (i < D * .22 ? .5 : -.14);
        let p = 0, last = 0; const Z = buf.length;
        put(o, t + .006, len, (i, s) => { const a = buf[p], q = buf[(p + 1) % Z], x = a * (1 - fr) + q * fr, y = .5 * (x + last) * .9965; last = x;
          buf[(p + D + 1) % Z] = y; p = (p + 1) % Z;
          const e = Math.min(1, (n - i) / (.05 * SR)) * Math.min(1, s * 260);
          return e * v * (y * .75 + body(y, 1) * .5 + .34 * Math.sin(2 * Math.PI * f * s) * Math.exp(-s * 2.4) + .13 * Math.sin(4 * Math.PI * f * s) * Math.exp(-s * 4)); });
      } },

    piano(o, S) { const r = rng(5);
      for (const [b, d, m, v, t] of S.parts.piano) { const f = hz(m), at = t + Math.abs(r()) * .012, len = d * S.spb + .22;
        for (let h = 1; h <= 14; h++) { const fh = f * h * Math.sqrt(1 + .0004 * h * h); if (fh > 9000) break;
          const a = v * .3 * h ** -1.15 * Math.exp(-h * .2 * (1.25 - v)) * (h % 7 ? 1 : .25), dec = 1.5 * (220 / f) ** .4 / (1 + h * .32);
          ring(o, at, fh * .99975, a * .6, dec, len); ring(o, at, fh * 1.0003, a * .5, dec * 1.5, len); }
        const k = svf(1100, 1); put(o, at, .03, (i, s) => k(r(), 1) * v * .05 * Math.exp(-s * 130)); } },

    vibes(o, S) { for (const [b, d, m, v, t] of S.parts.vibes) { const f = hz(m), len = Math.min(d * S.spb + (S.ring ? S.ring.vibes : 1.1), 3), i0 = t;
        const tmp = new Float32Array(len * SR + 2 | 0);
        ring(tmp, 0, f, v * .5, 1.5, len, .003); ring(tmp, 0, f * 3.984, v * .11, .35, Math.min(len, 1.4), .001); ring(tmp, 0, f * 9.9, v * .035, .06, .3, .001);
        put(o, t, len, (i) => tmp[i] * (.78 + .22 * Math.sin(2 * Math.PI * 5.0625 * (i0 + i / SR)))); } },

    bells(o, S) { const r = rng(11);
      for (const [b, d, m, v, t] of S.parts.bells) { const f = hz(m);
        // Where the chords move quickly the bells are handbells: purer, and damped before the harmony changes under them
        const q = S.ring?.bells, set = q ? [[1,.55,2.6],[2,.26,1.7],[3,.13,1.1],[4.17,.04,.4]] : [[.5,.22,3],[1,.5,2.6],[2,.34,1.7],[2.99,.2,1.1],[4.17,.13,.7],[5.43,.08,.42],[6.8,.05,.26]], len = q ? Math.min(4.2, d * S.spb + q) : 4.2;
        set.forEach(([k, a, dec]) => { ring(o, t, f * k, v * a * .4, dec * (q ? .3 + q : 1), len, .002); ring(o, t, f * k * 1.0016, v * a * .22, dec * (q ? .3 + q : 1), len, .002); }); }
      for (let b = 0; b <= S.end; b++) { const k = b % S.meter, back = S.meter === 4 ? k % 2 : k === 1; if (S.slow && k) continue; hit.sleigh(o, b * S.spb, back ? .05 : .028, r); if (back) hit.sleigh(o, swing(b + .5, S.sw) * S.spb, .02, r); } },

    // Tenor sax, an octave under the written line. One continuous breath: pitch and air pressure are
    // drawn across the whole tune first, so notes lean into each other the way a player slurs them.
    sax(o, S) { const r = rng(9), N = o.length, B = 32, K = Math.ceil(N / B) + 2, semi = new Float32Array(K), air = new Float32Array(K), tongue = new Float32Array(K), shake = new Float32Array(K);
      const line = S.parts.sax.map(([b, d, m, v, t]) => ({ s: t + .022 + r() * .008, e: t + .022 + d * S.spb, m: m - 12, v, long: d > 1.2 }));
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
  function render(S, name) { const N = S.n, o = new Float32Array(N); wrap = false; make[name](o, S); wrap = true; let mean = 0, sq = 0;
    for (let i = 0; i < N; i++) mean += o[i]; mean /= N; for (let i = 0; i < N; i++) { o[i] -= mean; sq += o[i] * o[i]; }
    const g = loud[name] * (S.mix[name] || 1) / Math.sqrt(sq / N); const off = .4 * SR; for (let i = 0; i < N; i++) o[i] = Math.tanh(o[i] * g * .9) / .9 * Math.min(1, (N - 1 - i) / off); return o; }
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

  // A band part is named by song and player: 'deck/piano'
  const find = name => { const [id, p] = name.split('/'); return [songs.find(s => s.id === id), p]; };
  const cook = name => name === 'fill' ? fill() : name === 'overture' ? overture() : name === 'shimmer' ? shimmer() : render(...find(name));
  // The page plays recordings of all this (music/*.mp3, made by tools/record.mjs) and only falls back to cooking it live.
  // Each recording starts PAD samples early, (the overture with its own ending, a song with silence), so a decoder's delay never matters.
  const PAD = 8192, size = name => name === 'fill' ? SPB * 7 * SR | 0 : name === 'overture' ? IN : name === 'shimmer' ? 4 * SR : find(name)[0].n;
  root.Music = { SR, SPB, songs, cook, PAD, size };
  if (typeof document === 'undefined' && typeof importScripts === 'function')
    onmessage = e => { for (const name of e.data) { const d = cook(name); postMessage({ name, d }, [d.buffer]); } };
})(globalThis);
