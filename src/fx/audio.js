// Ton: Geräusche synthetisch, Musik als MP3 aus src/assets/music (mit Suno erzeugt, Prompts in docs/suno-prompts.md).
export const AU = (() => {
  let ctx = null, master = null, musicBus = null, noiseBuf = null, muted = false;

  // loop: [Start, Ende] in Sekunden, per Spektralvergleich gesucht; an der Naht wird kurz überblendet.
  // Ohne loop läuft der Track einmal durch. hold: der nächste Track wartet, bis dieser zu Ende ist.
  const url = f => new URL(`../assets/music/${f}.mp3`, import.meta.url).href;
  const TRACKS = {
    boot:  { src: url('boot'), hold: true },
    a1:    { src: url('act1'), loop: [19.040, 53.642] },
    a2:    { src: url('act2'), loop: [23.731, 60.145] },
    a3:    { src: url('act3'), loop: [44.489, 103.697] },
    a4:    { src: url('act4'), loop: [20.108, 89.719] },
    prize: { src: url('prize'), loop: [4.133, 82.833] },
    army:  { src: url('army'), loop: [12.446, 124.186] },
    happy: { src: url('happy'), loop: [34.133, 54.544] },
    end:   { src: url('credits'), loop: [16.022, 133.626] },
    over:  { src: url('gameover') },
  };
  const MUSIC_VOL = .22, SEAM = .12, FADE = .8;
  const bytes = {}, decoded = {};
  let cur = null, want = null, holding = null; // holding: Jingle, der noch lädt

  const fetchTrack = name => bytes[name] ??= fetch(TRACKS[name].src).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  // decodeAudioData leert den Puffer, darum eine Kopie; dekodiert bleibt nur der aktuelle Track im Speicher
  const decode = name => decoded[name] ??= fetchTrack(name).then(b => ctx.decodeAudioData(b.slice(0)));

  function startTrack(name, buf) {
    const t = TRACKS[name], g = ctx.createGain(), p = { name, g, srcs: new Set(), timer: 0 };
    g.connect(musicBus);
    const seg = (from, at) => {
      const s = ctx.createBufferSource(), sg = ctx.createGain();
      s.buffer = buf; s.connect(sg); sg.connect(g); p.srcs.add(s);
      s.onended = () => { p.srcs.delete(s); if (!t.loop && cur === p) { cur = null; if (want && want !== name) setMusic(want); } };
      if (from > 0) { sg.gain.setValueAtTime(0, at); sg.gain.linearRampToValueAtTime(1, at + SEAM); }
      s.start(at, from);
      if (!t.loop) return;
      const endAt = at + t.loop[1] - from; // Naht: alter Durchgang blendet aus, neuer setzt bei loop[0] ein
      sg.gain.setValueAtTime(1, endAt); sg.gain.linearRampToValueAtTime(0, endAt + SEAM); s.stop(endAt + SEAM + .02);
      p.timer = setTimeout(() => seg(t.loop[0], endAt), Math.max(0, at - ctx.currentTime) * 1000 + 200);
    };
    const at = ctx.currentTime + .03;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + .3);
    seg(0, at);
    return p;
  }

  function stopTrack(p) {
    clearTimeout(p.timer);
    const t = ctx.currentTime;
    p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + FADE);
    for (const s of p.srcs) { s.onended = null; try { s.stop(t + FADE + .05); } catch { /* schon gestoppt */ } }
  }

  function setMusic(name) {
    want = TRACKS[name] ? name : null;
    if (!ctx || cur?.name === want) return;
    if (want && (holding || (cur && TRACKS[cur.name].hold))) return; // Jingle läuft aus, danach kommt want
    if (cur) { stopTrack(cur); cur = null; }
    holding = null;
    if (!want) return;
    const name0 = want;
    if (TRACKS[name0].hold) holding = name0;
    decode(name0).then(buf => {
      if (holding === name0) holding = null; else if (want !== name0 || cur) return;
      cur = startTrack(name0, buf);
      for (const k in decoded) if (k !== name0) delete decoded[k];
    }).catch(() => {
      delete decoded[name0]; delete bytes[name0];
      if (holding === name0) { holding = null; if (want !== name0) setMusic(want); }
    });
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : .6; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (want) setMusic(want);
    // Alle Tracks nacheinander vorladen, damit Szenenwechsel nicht auf das Netz warten
    Object.keys(TRACKS).reduce((q, k) => q.then(() => fetchTrack(k)).catch(() => {}), Promise.resolve());
  }

  function tone(f, dur, type = 'square', vol = .1, slide = 0, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .03);
  }

  function noise(dur, vol = .1, freq = 2000, q = 1, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .03);
  }

  // Atemgeräusch: Rauschen mit wanderndem Filter (f0 → f1)
  function breath(dur, vol, f0, f1, q = 3, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .55);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .03);
  }

  fetchTrack('boot').catch(() => {}); // klein, wird gleich nach dem Startklick gebraucht

  return {
    init,
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : .6; return muted; },
    // Track aus TRACKS; null = Stille. Wechsel blenden über, Laden passiert im Hintergrund.
    music: setMusic,
    voice(kind) {
      if (kind === 's') tone(620 + Math.random() * 60, .035, 'sine', .05);
      else tone(150 + Math.random() * 90, .05, 'square', .045);
    },
    good() { tone(660, .09, 'triangle', .14); tone(990, .16, 'triangle', .14, 0, .08); },
    bad() { tone(140, .28, 'sawtooth', .12, .5); },
    blip() { tone(880, .06, 'square', .08); },
    thud() { tone(110, .22, 'sine', .4, .3); noise(.12, .18, 300, .7); },
    snap() { noise(.07, .35, 3200, 1.5); tone(900, .05, 'square', .1, .3); },
    boom() { tone(90, .9, 'sine', .5, .25); noise(.7, .25, 180, .5); },
    whoosh() { noise(.45, .2, 900, .8); tone(300, .4, 'sine', .06, 3); },
    steal() { tone(520, .07, 'square', .08); tone(780, .07, 'square', .08, 0, .07); tone(1040, .1, 'square', .08, 0, .14); },
    glitch() { for (let i = 0; i < 9; i++) tone(100 + Math.random() * 1800, .04, 'square', .06, 0, i * .035); },
    scratch(ms) { const n = Math.max(1, Math.round(ms / 90)); for (let i = 0; i < n; i++) noise(.08, .07, 2600 + Math.random() * 1800, 3, i * .09); },
    creak() { tone(150, .55, 'sawtooth', .05, 1.6); tone(210, .4, 'sawtooth', .035, .7, .18); noise(.5, .06, 700, 5); },
    wipe() { noise(.12, .05, 900, .6); },
    // Herzschlag: bumm-bumm, gap = Abstand zum zweiten Schlag (0 = nur einer)
    heart(vol = .3, gap = .22) { tone(62, .17, 'sine', vol, .55); if (gap) tone(54, .15, 'sine', vol * .75, .55, gap); },
    // Ringen um Luft, k = 0…1: je höher, desto kürzer, enger, pfeifender
    gasp(k) {
      const dur = .95 - .55 * k;
      breath(dur, .5 + 1.1 * k, 420, 1300 + 1500 * k, 2.5 + 5 * k);
      if (k > .45) tone(640 + Math.random() * 260, dur * .7, 'sawtooth', .012 + .02 * k, 1.35, dur * .2);
      breath(.22 + .1 * (1 - k), .3 + .3 * k, 900, 380, 2, dur + .04);
    },
    relief() { breath(1.25, 1.1, 340, 2300, 2.2); breath(.9, .7, 1100, 300, 1.5, 1.35); },
  };
})();
