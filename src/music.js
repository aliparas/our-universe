// The song is played live by the browser, there is no audio file.
// Every planet owns some of the notes. A planet's notes join the loop once it is opened,
// so the melody has gaps at first and is complete after the last one.

const BEAT = 60 / 76 / 2;           // one step = an eighth note
const STEPS = 64;                   // 4 chords, 16 steps each
const CHORDS = [                    // D major: D, Bm, G, A (midi notes)
  { bass: 38, pad: [57, 62, 66, 69] },
  { bass: 35, pad: [54, 59, 62, 69] },
  { bass: 43, pad: [55, 59, 62, 66] },
  { bass: 45, pad: [57, 61, 64, 71] },
];
// [step, midi note]
const MELODY = [
  [0, 74], [3, 78], [6, 81], [8, 78], [11, 76], [14, 74],
  [16, 73], [19, 74], [22, 78], [24, 74], [27, 71], [30, 69],
  [32, 71], [35, 74], [38, 79], [40, 78], [43, 74], [46, 71],
  [48, 73], [51, 76], [54, 81], [56, 83], [58, 81], [60, 78], [62, 76],
];
const CHIMES = [74, 76, 78, 81, 83, 86, 88, 90];
const VOLUME = 1.8;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Music {
  constructor(count, onNote, silent = false) {
    this.count = count; this.onNote = onNote; this.silent = silent; this.events = [];
    this.open = new Set(); this.finale = false; this.on = true;
  }

  start() {
    if (this.silent) { this.log('start'); return; }
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC(); this.wire(ctx);
    this.level(this.on ? VOLUME : 0, 2);
    this.timer = setInterval(() => this.schedule(), 80);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
  }

  wire(ctx) {
    this.ctx = ctx;
    this.out = ctx.createGain(); this.out.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    this.out.connect(comp).connect(ctx.destination);
    this.dry = ctx.createGain(); this.dry.connect(this.out);
    // a soft room, made from fading noise
    const len = ctx.sampleRate * 3.5, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    const room = ctx.createConvolver(); room.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.55;
    this.dry.connect(room).connect(wet).connect(this.out);
    this.step = 0; this.next = ctx.currentTime + 0.3;
  }

  level(v, time = 0.4) { if (this.ctx) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, time / 3); }
  toggle() { this.on = !this.on; this.level(this.on ? VOLUME : 0); return this.on; }
  duck(yes) { this.level(!this.on ? 0 : yes ? 0.25 : VOLUME, 0.8); }
  reset() { this.open.clear(); this.finale = false; }

  add(i) { this.open.add(i); this.log('open', i); this.chime(i); }
  join(i) { this.open.add(i); this.log('join', i); }   // adds the notes without a chime
  finish() { this.finale = true; this.log('finale'); }

  // ── reel export: no sound while the frames are made, only a list of what happened when ──
  log(type, i) { if (this.silent) this.events.push({ type, i, t: this.time }); }
  follow(t) {
    this.time = t; const go = this.events[0]; if (!go) return;
    this.step ??= 0;
    while (go.t + 0.3 + this.step * BEAT <= t) {
      MELODY.forEach(([s], i) => { if (s === this.step % STEPS && this.open.has(i % this.count)) this.onNote(i % this.count); });
      this.step++;
    }
  }
  static async render(count, events, seconds) {
    const m = new Music(count, () => {}), ctx = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000), go = events[0].t;
    m.wire(ctx); m.offline = true; m.out.gain.setValueAtTime(0, go); m.out.gain.linearRampToValueAtTime(VOLUME, go + 1.5);
    const todo = events.slice(1);
    for (let k = 0, at; (at = go + 0.3 + k * BEAT) < seconds; k++) {
      while (todo.length && todo[0].t <= at) { const e = todo.shift(); if (e.type === 'open') { m.open.add(e.i); m.chime(e.i, e.t); } else if (e.type === 'join') m.open.add(e.i); else m.finale = true; }
      m.play(k % STEPS, at);
    }
    return ctx.startRendering();
  }

  schedule() {
    const { ctx } = this;
    if (ctx.state !== 'running') return;
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.25) {
      this.play(this.step, this.next);
      this.step = (this.step + 1) % STEPS; this.next += BEAT;
    }
  }

  play(step, at) {
    const chord = CHORDS[Math.floor(step / 16)], share = this.open.size / this.count;
    if (step % 16 === 0) for (const n of chord.pad) this.pad(n, at, BEAT * 17);
    if (share >= 0.4 && step % 8 === 0) this.key(chord.bass + (step % 16 ? 7 : 0), at, 0.2, 2.6);
    if (share >= 0.7 && step % 2 === 1) this.key(chord.pad[((step - 1) / 2) % 4] + 12, at, 0.035, 1);
    MELODY.forEach(([s, n], i) => {
      const owner = i % this.count;
      if (s !== step || !this.open.has(owner)) return;
      this.key(n, at, 0.16, 2.4);
      if (this.finale) this.key(n + 12, at + 0.012, 0.05, 1.8);
      if (!this.offline) setTimeout(() => this.onNote(owner), Math.max(0, (at - this.ctx.currentTime) * 1000));
    });
  }

  // a planet's own three-note chime, played when it is opened
  chime(i, t = this.ctx?.currentTime) {
    if (!this.ctx) return;
    const n = CHIMES[i % CHIMES.length];
    this.key(n, t, 0.2, 3); this.key(n - 12, t + 0.09, 0.14, 3); this.key(n + 12, t + 0.2, 0.06, 3);
  }

  // soft felt-piano note
  key(midi, at, vol, dur) {
    const { ctx } = this, f = hz(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 6), at); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.5), at + dur * 0.6);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    lp.connect(g).connect(this.dry);
    for (const [type, mult, amt] of [['triangle', 1, 1], ['sine', 2.001, 0.25]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * mult; a.gain.value = amt;
      o.connect(a).connect(lp); o.start(at); o.stop(at + dur + 0.05);
    }
  }

  pad(midi, at, dur) {
    const { ctx } = this, g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 700;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.035, at + dur * 0.35); g.gain.linearRampToValueAtTime(0, at + dur * 1.2);
    lp.connect(g).connect(this.dry);
    for (const cents of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(midi); o.detune.value = cents; o.connect(lp); o.start(at); o.stop(at + dur * 1.2 + 0.05); }
  }
}
