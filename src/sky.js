// Everything you see in 3D: background stars, two suns, words in orbit, planets.
// Grew out of "I miss you, a universe of words" by @arpita_techai.
import * as THREE from 'three';

// Colours are written straight to the screen, so what you type in story.js is what you get.
THREE.ColorManagement.enabled = false;

const NOISE = `
  float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return noise(p)*.55+noise(p*2.1)*.28+noise(p*4.3)*.17; }`;

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [s, a] of [[0, 1], [0.12, 0.62], [0.3, 0.24], [0.6, 0.06], [1, 0]]) g.addColorStop(s, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const GLOW = glowTexture();
export const glow = (color, size, opacity = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
};

export function makeStars() {
  const N = 4200, pos = [], size = [], tint = [], seed = [];
  const tints = ['#ffffff', '#ffe2bd', '#c9d8ff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection();
    if (i % 3 === 0) v.applyAxisAngle(new THREE.Vector3(1, 0, 0), 0).setY(v.y * 0.18 + v.x * 0.35).normalize(); // a faint band
    v.multiplyScalar(260 + Math.random() * 220); pos.push(v.x, v.y, v.z);
    size.push(0.7 + Math.random() ** 6 * 3.2); seed.push(Math.random() * 6.28);
    const c = tints[i % 3]; tint.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uBurst: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute float aSize,aSeed; attribute vec3 aTint; uniform float uTime,uBurst,uPx; varying vec4 vC;
      void main(){ vC=vec4(aTint,(.55+.45*sin(uTime*1.3+aSeed))*smoothstep(0.,.15,uBurst));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position*uBurst,1.); gl_PointSize=(aSize+1.)*uPx; }`,
    fragmentShader: `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC.rgb,vC.a*pow(max(0.,1.-d),1.6)); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

export function makeSun(color) {
  const group = new THREE.Group(), c = new THREE.Color(color);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: c } },
    vertexShader: `varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec3 vP,vN,vV; ${NOISE}
      void main(){ float n=fbm(vP*1.5+vec3(uTime*.12,uTime*.07,0.)+fbm(vP*2.+uTime*.05)*1.4);
        float f=max(0.,dot(normalize(vN),normalize(vV)));
        vec3 col=mix(uColor*.86,mix(uColor,vec3(1.),.6),smoothstep(.25,.8,n)); col=mix(uColor*1.05,col,smoothstep(0.,.55,f));
        gl_FragColor=vec4(col+vec3(.1)*f,1.); }`,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(2.1, 48, 32), mat), glow(c, 17, 0.85), glow(c, 34, 0.22));
  group.userData.mat = mat; return group;
}

// Every sentence is one row of a single texture, and all words are drawn in one call.
export async function makeWords(me, you) {
  const lines = [...me.words.map((w) => [w, 0]), ...you.words.map((w) => [w, 1])];
  const W = 1024, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H * lines.length;
  const x = c.getContext('2d'); x.textBaseline = 'middle'; x.fillStyle = '#fff';
  try { await document.fonts.load('italic 44px Newsreader'); } catch { /* fall back to the system serif */ }
  const share = lines.map(([text], i) => {
    let size = 44; x.font = `italic ${size}px Newsreader, serif`;
    while (x.measureText(text).width > W - 20 && size > 16) x.font = `italic ${--size}px Newsreader, serif`;
    x.fillText(text, 8, i * H + H / 2 + 2); return Math.min(1, (x.measureText(text).width + 16) / W);
  });
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;

  const high = 0.52, wide = high * (W / H);
  const a = { aRing: [], aStart: [], aRow: [], aOwner: [], aSeed: [] };
  [0, 1].forEach((owner) => [4.1, 5.5, 7.1, 8.8].forEach((r, ri) => {
    for (let strand = 0; strand < 4; strand++) {
      const rows = lines.map((l, i) => i).filter((i) => lines[i][1] === owner);
      const rr = r + (Math.random() - 0.5) * 0.9, y = (strand - 1.5) * 0.5, from = Math.random() * 6.28;
      for (let ang = 0; ;) {
        const row = rows[Math.floor(Math.random() * rows.length)], w = share[row] * wide, span = (w + 0.7) / rr;
        if (ang + span > 6.28) break;
        const s = new THREE.Vector3().randomDirection().multiplyScalar(50 + Math.random() * 60);
        a.aRing.push(rr, rr + 3 + ri * 1.1 + owner * 0.9, from + ang + span / 2, y);
        a.aStart.push(s.x, s.y, s.z); a.aRow.push(row, share[row]); a.aOwner.push(owner); a.aSeed.push(Math.random());
        ang += span;
      }
    }
  }));
  const g = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1);
  g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.setAttribute('uv', plane.attributes.uv);
  for (const [k, n] of [['aRing', 4], ['aStart', 3], ['aRow', 2], ['aOwner', 1], ['aSeed', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a[k]), n));
  g.instanceCount = a.aOwner.length;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: tex }, uRows: { value: lines.length }, uSize: { value: new THREE.Vector2(wide, high) },
      uT: { value: -1 }, uTime: { value: 0 }, uUnion: { value: 0 }, uDim: { value: 1 },
      uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() },
      uCA: { value: new THREE.Color(me.color) }, uCB: { value: new THREE.Color(you.color) },
    },
    vertexShader: `attribute vec4 aRing; attribute vec3 aStart; attribute vec2 aRow; attribute float aOwner,aSeed;
      uniform vec2 uSize; uniform float uRows,uT,uTime,uUnion,uDim; uniform vec3 uA,uB,uCA,uCB; varying vec2 vUv; varying vec4 vC;
      void main(){
        float r=mix(aRing.x,aRing.y,uUnion), dir=aOwner<.5?1.:-1., an=aRing.z+dir*uTime*.4/pow(aRing.x,.8);
        vec3 o=vec3(cos(an)*r,aRing.w,sin(an)*r); o.y+=o.x*.22*dir*(1.-uUnion);
        vec3 goal=o+mix(aOwner<.5?uA:uB,vec3(0.),uUnion);
        float k=clamp((uT-aSeed*1.8)/3.,0.,1.); k=1.-pow(1.-k,3.);
        vec3 burst=aStart*smoothstep(0.,1.2,uT);
        vec4 mv=viewMatrix*vec4(mix(burst,goal,k),1.);
        float near=smoothstep(3.,9.,-mv.z);
        mv.xy+=position.xy*vec2(uSize.x*aRow.y,uSize.y);
        gl_Position=projectionMatrix*mv;
        vUv=vec2(uv.x*aRow.y,1.-(aRow.x+1.-uv.y)/uRows);
        vec3 c=aOwner<.5?uCA:uCB;
        vC=vec4(mix(c,vec3(1.),.35+.35*aSeed),near*uDim*(.5+.5*aSeed)*smoothstep(0.,.6,uT));
      }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb,vC.a*texture2D(uMap,vUv).a); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

// A planet is a cloudy marble until it is opened. Then the clouds clear and the photo shows inside.
export function makePlanet(memory, i) {
  const group = new THREE.Group(), color = new THREE.Color(memory.color), size = 1.35 + ((i * 37) % 10) * 0.045;
  const blank = new THREE.DataTexture(new Uint8Array([90, 90, 110, 255]), 1, 1); blank.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: blank }, uColor: { value: color }, uReveal: { value: 0 }, uPulse: { value: 0 }, uTime: { value: 0 }, uSeed: { value: i * 3.7 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vP,vN,vW,vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor,uA,uB; uniform float uReveal,uPulse,uTime,uSeed; varying vec3 vP,vN,vW,vV; ${NOISE}
      void main(){
        vec3 N=normalize(vN),V=normalize(vV); float f=max(0.,dot(N,V));
        vec3 q=vP*vec3(.9,2.1,.9)+uSeed; float n=fbm(q+fbm(q+uTime*.06)*1.6);
        vec3 wn=normalize(cross(dFdx(vW),dFdy(vW)));
        float la=max(0.,dot(wn,normalize(uA-vW))), lb=max(0.,dot(wn,normalize(uB-vW)));
        vec3 cloud=mix(uColor*.45,mix(uColor,vec3(1.),.45),smoothstep(.25,.75,n))*(.5+.5*la+.4*lb);
        vec3 r=refract(-V,N,.82); vec2 uv=.5+(N.xy*.40-r.xy*.10);
        vec3 photo=texture2D(uMap,uv).rgb*(.55+.55*f);
        float edge=smoothstep(uReveal*1.5-.35,uReveal*1.5,n+.12*(1.-f));
        vec3 col=mix(photo,cloud,uReveal<=0.?1.:edge);
        float spec=pow(max(0.,dot(N,normalize(vec3(-.45,.7,.55)))),40.);
        col+=mix(uColor,vec3(1.),.3)*pow(1.-f,2.6)*(.9+uPulse)+spec*.35+uColor*uPulse*.25;
        gl_FragColor=vec4(col,1.); }`,
  });
  const halo = glow(color, size * 5, 0.4);
  group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 48, 32), mat), halo);
  group.userData = { mat, halo, size };

  // big phone photos are cropped to a small square before they reach the graphics card
  const img = new Image();
  let loaded; group.userData.ready = new Promise((r) => { loaded = r; });
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512, s = Math.min(w, h);
    c.getContext('2d').drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 512, 512);
    mat.uniforms.uMap.value = new THREE.CanvasTexture(c); loaded();
  };
  img.onerror = () => { console.warn('Photo not found:', memory.photo); loaded(); };
  img.src = memory.photo;
  return group;
}
