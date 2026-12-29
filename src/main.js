import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/nanum-pen-script/400.css';
import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clock } from './clock.js';
import { story } from './story.js';
import { Music } from './music.js';
import { glow, makePlanet, makeStars, makeSun, makeWords } from './sky.js';

// Reel mode only exists on your own computer (npm run dev), it is not part of the live site.
const query = new URLSearchParams(location.search), mode = import.meta.env.DEV ? query.get('reel') : null;
const reel = mode !== null, capture = mode === 'capture', short = reel && query.has('short');
if (reel) document.documentElement.classList.add('reel');
if (capture) { clock.manual = true; let r = 7; Math.random = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const $ = (id) => document.getElementById(id);
const { me, you, memories } = story, N = memories.length;
const calm = !reel && matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * x * (x * (x * 6 - 15) + 10);
// The memories that get opened: all of them, or a few in the 30 second reel.
const picks = short ? [...new Set(story.reel.short)].map((n) => n - 1).filter((i) => memories[i]) : memories.map((_, i) => i);
if (!picks.length) throw new Error('reel.short in story.js needs at least one memory number');
const NUMBERS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

document.title = `${you.name} & ${me.name}`;
$('title').querySelector('h1').textContent = `${you.name} & ${me.name}`;
$('title').querySelector('p').textContent = story.since;

// ── scene ───────────────────────────────────────────────
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: capture }); } catch (e) {
  $('star').querySelector('span').textContent = 'This needs a browser with 3D graphics turned on.'; throw e;
}
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor('#04050c');
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1200);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: 7, maxDistance: 130, rotateSpeed: 0.6, enabled: false });

const stars = makeStars(), sunA = makeSun(me.color), sunB = makeSun(you.color);
const words = await makeWords(me, you);
const planets = memories.map(makePlanet);
const seed = glow('#fff3dc', 3), flash = glow('#fff0d8', 1, 0);
const world = new THREE.Group(); world.visible = false;
world.add(sunA, sunB, words, ...planets); scene.add(stars, world, seed, flash);

// ── state ───────────────────────────────────────────────
const opened = new Set();
let phase = 'intro';          // intro → build → free ⇄ memory → finale → end
let current = -1, burstAt = 0, orbit = 0, pace = 1, near = 0, union = 0, spin = 0, shift = 0;
let flight = null, saved = null, voice = null, collapseAt = 0;
const later = (fn, s) => clock.later(fn, s);
const TIMES = short ? { fly: 0.9, back: 0.75, build: [0.6, 2.5, 2.9], home: 2.8, born: [0.9, 0.1], join: 2.8, finale: 3, end: [null, null, 3.1] } : reel ? { fly: 1.1, back: 0.95, build: [1.1, 3.4, 4.1], join: 5, end: [4.2, 6.9, 7.3] } : { fly: 2.4, back: 1.8, build: [1.6, 5.6, 6.6], join: 8, end: [9, 13, 13.6] };
const hooks = {};
let split = reel ? 1 : 0;      // reel: 1 while the code editor covers the lower part, 0 when the scene is full height
const isTall = () => reel || camera.aspect < 1;
const pulse = planets.map(() => 0), away = planets.map(() => 0);   // away: 1 while a planet is hidden, reel only
const music = new Music(N, (i) => { if (planets[i]) pulse[i] = 1; }, capture);

const joined = () => phase === 'finale' || phase === 'end' || (phase === 'memory' && saved?.phase === 'end');

// The view that fits everything. On a tall phone the camera turns so the suns sit above each other.
function home() {
  const tall = isTall(), v = Math.tan((camera.fov * Math.PI) / 360), h = v * camera.aspect;
  const dist = Math.min(125, tall ? Math.max(17 / h, 30 / v) * (1 + split * 0.45) : Math.max(32 / h, 19 / v));
  return { pos: new THREE.Vector3().setFromSphericalCoords(dist, tall ? 0.62 : 0.95, tall ? Math.PI / 2 : 0), look: new THREE.Vector3(0, joined() && !tall ? -2.5 : 0, 0) };
}
function fly(goal, seconds, done) {
  flight = { from: camera.position.clone(), look: controls.target.clone(), goal, t: 0, seconds: calm ? 0.01 : seconds, done };
}
function say(text) { $('hint').textContent = text; $('hint').classList.toggle('on', !!text); }

// ── labels: real buttons, so they work with touch, mouse and keyboard ──
const pins = planets.map((p, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pin';
  const s = document.createElement('span'); s.textContent = memories[i].date; b.append(s);
  b.onclick = () => { if (!reel) openMemory(i); }; $('pins').append(b); return { el: b, label: s, at: p };
});
for (const [sun, who] of [[sunA, me], [sunB, you]]) {
  const d = document.createElement('div'), b = document.createElement('b'); d.className = 'pin sunname'; b.textContent = who.name; d.append(b);
  $('pins').append(d); pins.push({ el: d, at: sun, lift: 3.6 });
}
const showPins = (on) => { $('pins').classList.toggle('on', on); $('pins').inert = !on; };
showPins(false);

// ── the story ───────────────────────────────────────────
function begin() {
  if (phase !== 'intro') return;
  phase = 'build'; burstAt = clock.now();
  music.start(); $('sound').hidden = false; $('star').classList.add('gone'); $('star').inert = true;
  world.visible = true;
  fly(home, TIMES.home ?? (reel ? 4 : 6));
  later(() => $('title').classList.add('on'), TIMES.build[0]);
  later(() => $('title').classList.remove('on'), TIMES.build[1]);
  later(() => {
    phase = 'free'; controls.enabled = true; showPins(true);
    say(N === 1 ? 'One planet, one memory. Tap it.' : `${NUMBERS[N] || N} planets, one memory in each. Tap one.`);
    hooks.onFree?.();
  }, TIMES.build[2]);
}
$('star').onclick = begin;

function openMemory(i, then) {
  if (phase !== 'free' && phase !== 'end') return;
  saved = { pos: camera.position.clone(), look: controls.target.clone(), phase };
  phase = 'memory'; current = i; controls.enabled = false; showPins(false); say(''); $('ending').hidden = true;
  const m = memories[i], p = planets[i];
  fly(() => {
    const out = p.position.clone().setY(0); if (out.lengthSq() < 1) out.set(0, 0, 1);
    const tall = isTall();
    out.normalize().multiplyScalar(reel ? 12.6 : tall ? 10.5 : 6.6).setY(reel ? 4.1 : tall ? 3.4 : 2.2);
    return { pos: p.position.clone().add(out), look: p.position.clone() };
  }, TIMES.fly, () => {
    opened.add(i); music.add(i); pulse[i] = 1;
    const at = picks.indexOf(i); memories.forEach((_, j) => { if (!picks.includes(j) && j % picks.length === at) music.join(j); });   // 30 second reel: skipped planets still give their notes

    pins[i].label.textContent = m.title; pins[i].el.classList.add('open');
    $('card-photo').src = m.photo; $('card-photo').alt = m.title;
    $('card-title').textContent = m.title; $('card-date').textContent = m.date; $('card-note').textContent = m.note;
    $('card-voice').hidden = !m.voice; $('card-voice').textContent = 'Play voice note';
    $('card').hidden = false; $('card').focus({ preventScroll: true });
    then?.();
  });
}

function stopVoice() { if (voice) { voice.pause(); voice = null; music.duck(false); } $('card-voice').textContent = 'Play voice note'; }
$('card-voice').onclick = () => {
  if (voice) return stopVoice();
  voice = new Audio(memories[current].voice); music.duck(true); $('card-voice').textContent = 'Stop voice note';
  voice.onended = stopVoice;
  const failed = () => { stopVoice(); $('card-voice').textContent = 'Voice note could not play'; };
  voice.onerror = failed; voice.play().catch((e) => { if (e.name !== 'AbortError') failed(); });
};

function closeMemory(then) {
  if ($('card').hidden) return;
  stopVoice(); $('card').hidden = true;
  const last = current, back = saved; current = -1;
  if (opened.size === picks.length && back.phase !== 'end') return finale();
  fly(reel ? home : () => back, TIMES.back, () => {
    phase = back.phase; controls.enabled = true; showPins(true); pins[last].el.focus({ preventScroll: true });
    if (phase === 'end') $('ending').hidden = false; else say(`${opened.size} of ${N} found`);
    then?.();
  });
}
$('card-close').onclick = () => closeMemory();

function finale() {
  phase = 'finale'; music.finish(); memories.forEach((_, i) => opened.add(i));
  fly(home, TIMES.finale ?? (reel ? 6 : 5)); hooks.onFinale?.();
  if (TIMES.end[0] !== null) {
    later(() => $('title').classList.add('on'), calm ? 1 : TIMES.end[0]);
    later(() => $('title').classList.remove('on'), calm ? 4 : TIMES.end[1]);
  }
  later(() => { phase = 'end'; controls.enabled = true; showPins(true); $('ending').hidden = false; hooks.onEnd?.(); }, calm ? 4.5 : TIMES.end[2]);
}

const body = $('letter-body');
[['hand', story.letter.greeting], ...story.letter.paragraphs.map((t) => ['', t]), ['hand', story.letter.signoff]].forEach(([cls, text]) => {
  const p = document.createElement('p'); p.className = cls; p.textContent = text; body.append(p);
});
$('read').onclick = () => { $('letter').hidden = false; $('letter').focus(); };
const closeLetter = () => { if (!$('letter').hidden) { $('letter').hidden = true; $('read').focus(); } };
$('letter-close').onclick = closeLetter;
$('letter').onclick = (e) => { if (e.target === $('letter')) closeLetter(); };

$('again').onclick = () => {
  clock.clear(); opened.clear(); music.reset();
  pins.slice(0, N).forEach((p, i) => { p.label.textContent = memories[i].date; p.el.classList.remove('open'); });
  $('ending').hidden = true; showPins(false); controls.enabled = false; phase = 'build'; spin = 0;
  fly(home, 2.5, () => { phase = 'free'; controls.enabled = true; showPins(true); say(`0 of ${N} found`); });
};

$('sound').onclick = () => { const on = music.toggle(); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('letter').hidden) closeLetter(); else closeMemory(); return; }
  // keep Tab inside whichever sheet is open
  const box = !$('letter').hidden ? $('letter') : !$('card').hidden ? $('card') : null;
  if (e.key !== 'Tab' || !box) return;
  const f = [...box.querySelectorAll('button:not([hidden])')], first = f[0], last = f.at(-1);
  if (e.shiftKey ? document.activeElement === first || document.activeElement === box : document.activeElement === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
});

// ── every frame ─────────────────────────────────────────
function resize() {
  const ratio = capture ? devicePixelRatio : Math.min(2, devicePixelRatio);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); stars.material.uniforms.uPx.value = ratio;
  if (phase === 'free' || phase === 'end') { const h = home(); camera.position.copy(h.pos); controls.target.copy(h.look); }
  if (phase === 'intro') { camera.position.copy(home().pos).setLength(14); camera.lookAt(0, 0, 0); }
}
addEventListener('resize', resize); resize();

const v = new THREE.Vector3();
let last = clock.now();
function frame() {
  clock.tick(); if (capture) music.follow(clock.t);
  const now = clock.now(), dt = Math.min(0.05, now - last); last = now;
  const drift = (from, to, rate) => from + (to - from) * (1 - Math.exp(-dt * rate));
  const since = phase === 'intro' ? -1 : now - burstAt;

  // time slows down while a memory is open, so the planet holds still
  pace = drift(pace, phase === 'memory' ? 0 : 1, 3); orbit += dt * pace;
  near = drift(near, Math.min(1, opened.size / picks.length), 0.9);
  union = joined() ? Math.min(1, union + dt / TIMES.join) : drift(union, 0, 2);
  const u = smooth(union);
  spin = union < 0.001 ? 0 : spin + dt * pace * u * 0.35;

  // the suns start 30 apart, come closer with each memory, and end in orbit around each other
  const gap = THREE.MathUtils.lerp(THREE.MathUtils.lerp(15, 7, near), 3.1, u);
  sunA.position.set(-Math.cos(spin) * gap, 0, -Math.sin(spin) * gap); sunB.position.copy(sunA.position).negate();
  const born = since < 0 ? 0 : smooth(clamp((since - 0.5) / 2.5));
  for (const s of [sunA, sunB]) { s.scale.setScalar(Math.max(0.001, born)); s.userData.mat.uniforms.uTime.value = now; }

  // reel: planets between the camera and the open memory step aside
  const view = reel && current >= 0 ? flight?.goal() : null;
  if (reel) planets.forEach((p, i) => {
    if (view) { if (i !== current && p.position.distanceTo(view.pos) < view.pos.distanceTo(view.look) + 1) away[i] = drift(away[i], 1, 7); }
    else if (!flight || flight.t > flight.seconds * 0.5) away[i] = drift(away[i], 0, 6);
  });

  // planets: a figure eight around both suns that opens into one circle
  const ring = Math.max(near * 0.85, u), tall = isTall();
  planets.forEach((p, i) => {
    const a = (i / N) * Math.PI * 2 + 0.35 + orbit * 0.018, c = Math.cos(a), s = Math.sin(a), k = p.userData;
    p.position.set(c * THREE.MathUtils.lerp(26, tall ? 23 : 20, ring), s * 2.4, THREE.MathUtils.lerp(Math.sin(2 * a) * 12.5, s * (tall ? 12 : 16), ring));
    p.scale.setScalar(Math.max(0.001, since < 0 ? 0 : smooth(clamp((since - (TIMES.born ? TIMES.born[0] + i * TIMES.born[1] : reel ? 1.8 + i * 0.15 : 2.6 + i * 0.25)) / 1.4)) * (1 + pulse[i] * 0.07) * (reel ? 1.3 * (1 - away[i]) : 1)));
    pulse[i] = drift(pulse[i], 0, 3.5);
    const un = k.mat.uniforms;
    un.uTime.value = now; un.uPulse.value = pulse[i]; un.uA.value.copy(sunA.position); un.uB.value.copy(sunB.position);
    un.uReveal.value = drift(un.uReveal.value, opened.has(i) ? 1 : 0, opened.has(i) ? 1.1 : 3);
    k.halo.material.opacity = 0.32 + pulse[i] * 0.45;
  });

  const wu = words.material.uniforms;
  wu.uT.value = since < 0 ? -1 : since - 0.3; wu.uTime.value = orbit; wu.uUnion.value = u; wu.uA.value.copy(sunA.position); wu.uB.value.copy(sunB.position);
  wu.uDim.value = drift(wu.uDim.value, phase === 'memory' ? (reel ? 0.1 : 0.3) : 1, 2.5);

  stars.material.uniforms.uTime.value = now;
  stars.material.uniforms.uBurst.value = since < 0 ? 0 : calm ? 1 : 1 - (1 - clamp(since / 3)) ** 4;
  seed.visible = since < 0.3; seed.scale.setScalar(2.4 + Math.sin(now * 2.2) * 0.5);
  const fl = since < 0 || calm ? 0 : clamp(since / 0.18) * (1 - clamp((since - 0.18) / 1.6)) ** 2;
  flash.visible = fl > 0; flash.scale.setScalar(12 + since * 40); flash.material.opacity = fl;

  if (collapseAt) { // reel ending: everything falls back into one star
    const c = 1 - smooth(clamp((now - collapseAt) / 1.3)); showPins(false);
    world.scale.setScalar(Math.max(0.001, c)); wu.uDim.value = c * c; stars.material.uniforms.uBurst.value = c;
    seed.visible = true; seed.material.opacity = 1 - c; seed.scale.setScalar((2.4 + Math.sin(now * 2.2) * 0.5) * (camera.position.length() / 14)); if (c < 0.02) world.visible = false;
  }

  if (flight) {
    flight.t += dt; const k = smooth(clamp(flight.t / flight.seconds)), g = flight.goal();
    camera.position.lerpVectors(flight.from, g.pos, k); controls.target.lerpVectors(flight.look, g.look, k); camera.lookAt(controls.target);
    if (flight.t >= flight.seconds) { const { done } = flight; flight = phase === 'memory' ? flight : null; if (flight) flight.done = null; done?.(); }
  } else if (phase !== 'intro') controls.update();

  // slide the view so the planet is not hidden behind the photo
  shift = drift(shift, current >= 0 ? 1 : 0, 2.5);
  if (reel) {
    split = drift(split, document.documentElement.classList.contains('panel') ? 1 : 0, 2.5);
    camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (split * 0.22 + shift * 0.095), innerWidth, innerHeight);
  } else if (shift > 0.001) { const w = innerWidth, h = innerHeight, tall = w <= h; camera.setViewOffset(w, h, tall ? 0 : w * 0.19 * shift, tall ? h * 0.31 * shift : 0, w, h); } else if (camera.view?.enabled) camera.clearViewOffset();

  camera.updateMatrixWorld();
  if ($('pins').classList.contains('on')) for (const { el, at, label, lift = 0 } of pins) {
    v.copy(at.position); v.y += lift; v.project(camera);
    el.style.visibility = v.z < 1 ? '' : 'hidden';
    const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight;
    el.style.transform = `translate(${x}px, ${y}px)`;
    if (label) { // just under the planet, and never off the side of the screen
      const px = (at.userData.size * at.scale.x * innerHeight) / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(at.position));
      const half = label.offsetWidth / 2 + 8, nudge = Math.max(half - x, 0) + Math.min(innerWidth - half - x, 0);
      label.style.transform = `translate(calc(-50% + ${nudge}px), ${px + 6}px)`;
    }
  }
  renderer.render(scene, camera);
  hooks.onFrame?.(now);
}
if (!capture) renderer.setAnimationLoop(frame);

if (import.meta.env.DEV && reel) {
  await Promise.all([...planets.map((p) => p.userData.ready), document.fonts.load('40px "Nanum Pen Script"'), document.fonts.load('20px Newsreader'), document.fonts.load('italic 20px Newsreader')]);
  const load = import.meta.glob('./reel.js')['./reel.js'];   // a glob, so the site also runs without the reel files
  if (load) (await load()).startReel(Object.assign(hooks, {
    begin, frame, music, open: openMemory, close: closeMemory, collapse: () => { collapseAt = clock.now(); },
    where: (i) => { const r = pins[i].el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; },
  }), { story, capture, picks, short });
}
if (import.meta.env.DEV) window.__universe = { get phase() { return phase; }, memories, opened, music, renderer };
