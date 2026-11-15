// Ton: alles synthetisch, keine Dateien.
export const AU = (() => {
  let ctx = null, master = null, noiseBuf = null, muted = false;
  let seqTimer = null, seqStep = 0, seqNext = 0, track = null;

  const TRACKS = {
    a1: { bpm: 112, lead: 'square', lv: .05,
      l: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 79, 77, 76, 74],
      b: [48, 0, 0, 55, 48, 0, 0, 55, 53, 0, 0, 57, 55, 0, 55, 0] },
    a2: { bpm: 144, lead: 'sawtooth', lv: .04,
      l: [72, 0, 75, 72, 79, 0, 75, 0, 74, 0, 77, 74, 80, 77, 75, 74],
      b: [36, 36, 0, 43, 36, 36, 0, 43, 41, 41, 0, 44, 43, 0, 43, 46] },
    a3: { bpm: 74, lead: 'triangle', lv: .09,
      l: [0, 0, 63, 0, 0, 0, 62, 0, 0, 0, 60, 0, 0, 0, 0, 58],
      b: [36, 0, 0, 0, 36, 0, 39, 0, 34, 0, 0, 0, 34, 0, 31, 0] },
    a4: { bpm: 100, lead: 'sine', lv: .09,
      l: [57, 64, 69, 72, 76, 72, 69, 64, 53, 60, 65, 69, 72, 69, 65, 60],
      b: [33, 0, 0, 0, 0, 0, 33, 0, 29, 0, 0, 0, 0, 0, 29, 0] },
    end: { bpm: 84, lead: 'triangle', lv: .08,
      l: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 79, 77, 76, 74],
      b: [48, 0, 0, 55, 48, 0, 0, 55, 53, 0, 0, 57, 55, 0, 55, 0] },
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : .6; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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

  function schedule() {
    if (!ctx || !track) return;
    const stepDur = 60 / track.bpm / 4;
    while (seqNext < ctx.currentTime + .12) {
      const i = seqStep % 16, w = Math.max(0, seqNext - ctx.currentTime);
      if (track.l[i]) tone(mtof(track.l[i]), stepDur * 1.8, track.lead, track.lv, 0, w);
      if (track.b[i]) tone(mtof(track.b[i]), stepDur * 2.6, 'triangle', .12, 0, w);
      if (i % 4 === 2) noise(.03, .025, 7000, 2, w);
      seqStep++; seqNext += stepDur;
    }
  }

  return {
    init,
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : .6; return muted; },
    music(name) {
      clearInterval(seqTimer); seqTimer = null; track = TRACKS[name] || null;
      if (!ctx || !track) return;
      seqStep = 0; seqNext = ctx.currentTime + .05; seqTimer = setInterval(schedule, 30);
    },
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
