// ONEMANCREW: het logo als 3D-object. Van voren een 1, van opzij een playknop.
// Bron voor assets/js/logo3d.min.js. Na een wijziging: npm install en daarna npm run bundel-3d.
// Omgezet van de demo (Three.js r128) naar r160:
// - ColorManagement staat uit en kleuren worden met de hand omgerekend, zoals in r128
// - outputEncoding heet nu outputColorSpace
// - lampen hebben fysieke eenheden: de intensiteit van het richtlicht is maal pi
// Alle instelbare waarden staan in INTRO en OUTRO (deel van de scrollafstand, 0 tot 1).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, Group, PlaneGeometry, BoxGeometry, BufferGeometry,
  Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, DirectionalLight,
  PMREMGenerator, ShapeUtils, Vector2, ColorManagement, SRGBColorSpace, DoubleSide, BackSide, NoBlending,
} from 'three';

ColorManagement.enabled = false;

const INTRO = { draai: [.05, .36], midden: [.38, .50], zoom: [.47, .86], open: [.49, .68], t1: [.13, .20], t2: [.22, .28, .37, .43], kop: [.76, .86] };
const OUTRO = { zoom: [.04, .46], dicht: [.20, .42], opzij: [.48, .66], draai: [.50, .80], t4: [.72, .84], pakken: .84 };

const $ = (s) => document.querySelector(s);
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const deel = (p, [a, b]) => klem((p - a) / (b - a));
const zacht = (x) => x * x * x * (x * (6 * x - 15) + 10);
const mix = (a, b, k) => a + (b - a) * k;
const root = document.documentElement;

// ---------- vorm: hoogte 1, zelfde verhoudingen als het logo
const D = Math.sqrt(3) / 2, R = .275, L = .025;
const EEN = [[L, 0], [R, 0], [R, 1], [.075, 1], [-R, .75], [-R, .53], [L, .71]];
const diep = (z) => D * (1 - Math.abs(2 * z - 1));
const punt = (x, y, z) => [x, z - .5, D / 2 - y];
function vlakken() {
  const uit = [];
  EEN.forEach((p, i) => {                                   // zijwanden langs de omtrek van de 1
    const q = EEN[(i + 1) % EEN.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz);
    if (Math.abs(dz) < 1e-6) return;                        // boven- en onderkant lopen uit op een scherpe rand
    const ring = [punt(p[0], 0, p[1]), punt(q[0], 0, q[1]), punt(q[0], diep(q[1]), q[1])];
    if ((p[1] - .5) * (q[1] - .5) < 0) { const k = (.5 - p[1]) / dz; ring.push(punt(p[0] + dx * k, D, .5)); }
    ring.push(punt(p[0], diep(p[1]), p[1]));
    uit.push({ ring, n: [dz / l, -dx / l, 0], play: i === 1, tri: ring.slice(2).map((_, j) => [0, j + 1, j + 2]) });
  });
  const plat = (vorm, maak, n) => { const v = vorm.map((p) => new Vector2(p[0], p[1])); uit.push({ ring: vorm.map(maak), n, tri: ShapeUtils.triangulateShape(v, []) }); };
  plat(EEN, (p) => punt(p[0], 0, p[1]), [0, 0, 1]);
  plat([[L, .5], [R, .5], [R, 1], [.075, 1], [-R, .75], [-R, .53], [L, .71]], (p) => punt(p[0], diep(p[1]), p[1]), [0, .866, -.5]);
  plat([[L, 0], [R, 0], [R, .5], [L, .5]], (p) => punt(p[0], diep(p[1]), p[1]), [0, -.866, -.5]);
  return uit;
}
function geometrie(lijst) {
  const pos = [], nor = [];
  for (const v of lijst) for (const t of v.tri) {
    let [a, b, c] = t.map((i) => v.ring[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const k = (u[1] * w[2] - u[2] * w[1]) * v.n[0] + (u[2] * w[0] - u[0] * w[2]) * v.n[1] + (u[0] * w[1] - u[1] * w[0]) * v.n[2];
    if (k < 0) [b, c] = [c, b];
    pos.push(...a, ...b, ...c); nor.push(...v.n, ...v.n, ...v.n);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  return g;
}

function start() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 1);
  const doek = renderer.domElement, scene = new Scene(), HOEK = 18, camera = new PerspectiveCamera(HOEK, 1, .01, 40);
  doek.setAttribute('aria-hidden', 'true');

  // studio: een paar softboxen die over de vlakken glijden als de vorm draait
  const studio = new Scene();
  const lamp = (x, y, z, b, h, kr) => { const m = new Mesh(new PlaneGeometry(b, h), new MeshBasicMaterial({ side: DoubleSide })); m.material.color.setRGB(kr, kr * .74, kr * .52); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  studio.add(new Mesh(new BoxGeometry(24, 24, 24), new MeshBasicMaterial({ color: 0x3a1c0c, side: BackSide })));
  lamp(0, 1, 10, 16, 12, 1.05); lamp(-9, 3, 4, 4, 9, 2.6); lamp(9, 1, 2, 2.5, 9, 1.5); lamp(0, 10, -2, 9, 4, 1.5); lamp(-5, 0, -9, 4, 8, 2);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, .03).texture; pm.dispose();
  const licht = new DirectionalLight(0xfff0e2, .38 * Math.PI); licht.position.set(-2, 2.4, 5); scene.add(licht);

  const verf = () => { const m = new MeshStandardMaterial({ metalness: .6, roughness: .44, envMapIntensity: 1.05 }); m.color.set('#D07335').convertSRGBToLinear(); return m; };
  const delen = vlakken(), vorm = new Group();
  vorm.add(new Mesh(geometrie(delen.filter((v) => !v.play)), verf()));
  // de playkant is een venster: hij schrijft doorzichtigheid in het canvas, zodat de pagina eronder zichtbaar wordt
  const raam = { open: { value: 0 }, rand: { value: .02 }, zacht: { value: .002 } }, playverf = verf();
  playverf.transparent = true; playverf.blending = NoBlending;
  playverf.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uOpen: raam.open, uRand: raam.rand, uZacht: raam.zacht });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uOpen,uRand,uZacht;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\nfloat a=${(D / 2).toFixed(6)}-vP.z;float d=min(a,.4330127-.5*a-.8660254*abs(vP.y));
        float dek=1.-uOpen*smoothstep(uRand,uRand+uZacht,d);gl_FragColor=vec4(gl_FragColor.rgb*dek,dek);`);
  };
  const play = new Mesh(geometrie(delen.filter((v) => v.play)), playverf); play.renderOrder = 5; vorm.add(play); scene.add(vorm);

  // zachte oranje gloed achter het logo
  const gloed = new Mesh(new PlaneGeometry(4, 4), new ShaderMaterial({
    uniforms: { k: { value: 1 } }, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;uniform float k;float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){float g=pow(max(0.,1.-length(u)),2.6)*k;gl_FragColor=vec4(vec3(.816,.451,.208)*g*.34+(r(gl_FragCoord.xy)-.5)/255.,1.);}',
  }));
  gloed.renderOrder = -1; gloed.position.z = -1.4; scene.add(gloed);

  let B = 1, H = 1, staand = false;
  function maat() {
    const s = $('#intro .scherm'); if (B === s.clientWidth && H === s.clientHeight) return; B = s.clientWidth; H = s.clientHeight;   // adresbalk op mobiel: niets doen als de maat gelijk blijft
    staand = B < 760 || B < H;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, B < 760 ? 2 : 1.75)); renderer.setSize(B, H, false); camera.aspect = B / H;
  }
  // S = hoogte van het logo in schermhoogtes; ox en oy schuiven het beeld, in delen van het scherm
  function teken(hoek, S, open, ox, oy, kantel, glans) {
    vorm.rotation.set(kantel, -hoek, 0);
    const halfDiep = mix(D / 2, R, zacht(klem(Math.sin(klem(hoek, 0, Math.PI / 2)))));
    camera.position.z = halfDiep + 1 / (2 * S * Math.tan(HOEK * Math.PI / 360));
    camera.setViewOffset(B, H, -ox * B, -oy * H, B, H); camera.updateProjectionMatrix();
    raam.open.value = open; raam.rand.value = mix(3, 14, klem((S - .5) / 3)) / (S * H); raam.zacht.value = 1.2 / (S * H);
    gloed.material.uniforms.k.value = glans; renderer.render(scene, camera);
  }
  const vol = () => Math.max((.5 * camera.aspect * .5 + .433) / .2165, camera.aspect * .5 / .433) * 1.16;   // zo groot dat de playknop het hele scherm bedekt
  const toon = (el, k) => { el.style.opacity = k; el.style.visibility = k > .002 ? 'visible' : 'hidden'; };

  const E = { intro: $('#intro'), slot: $('#afsluiting'), d1: $('#doek1'), d2: $('#doek2'), f1: $('#foto1'), f2: $('#foto2'), reel: $('#foto1 video'), t1: $('.t1'), t2: $('.t2'), t4: $('.t4'), hint: $('.hint'), kop: $('#kop1') };
  const muis = { x: 0, y: 0, sx: 0, sy: 0 };
  let greep = null, extra = 0, vaart = 0, pI = null, pC = null, plek = null, vorig = 0;
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { muis.x = e.clientX / innerWidth * 2 - 1; muis.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener('pointermove', (e) => { if (greep !== null) { vaart = (e.clientX - greep) * .0085; extra += vaart; greep = e.clientX; } }, { passive: true });
  E.d2.addEventListener('pointerdown', (e) => { if (e.button) return; greep = e.clientX; });
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { greep = null; });

  // De showreel achter de playknop laadt pas als het venster opengaat
  const reel = (aan) => {
    const v = E.reel; if (!v) return;
    if (aan) { if (!v.src) v.src = (innerWidth < 768 && v.dataset.srcMobiel) || v.dataset.src; if (v.paused) v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  };

  const voortgang = (el) => { const r = el.getBoundingClientRect(); return klem(-r.top / (r.height - H)); };
  const zet = (d) => { if (plek !== d) { d.replaceChildren(doek); plek = d; } };

  // De renderlus draait alleen als een van de twee 3D-delen in beeld is en de tab zichtbaar is
  const zicht = new Set(); let loopt = false;
  const wek = () => { if (!loopt && zicht.size && !document.hidden) { loopt = true; vorig = performance.now(); requestAnimationFrame(beeld); } };
  new IntersectionObserver((items) => {
    for (const i of items) { if (i.isIntersecting) zicht.add(i.target); else zicht.delete(i.target); }
    if (!zicht.has(E.intro)) reel(false);
    wek();
  }, { rootMargin: '64px 0px' }).observe(E.intro);
  new IntersectionObserver((items) => {
    for (const i of items) { if (i.isIntersecting) zicht.add(i.target); else zicht.delete(i.target); }
    wek();
  }, { rootMargin: '64px 0px' }).observe(E.slot);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reel(false); wek(); });

  function beeld(nu) {
    if (!zicht.size || document.hidden) { loopt = false; return; }
    requestAnimationFrame(beeld);
    const ri = E.intro.getBoundingClientRect(), rc = E.slot.getBoundingClientRect();
    const adem = Math.sin(nu / 1700), volg = 1 - Math.exp(-Math.min(60, nu - vorig) * .0075); vorig = nu;
    muis.sx += (muis.x - muis.sx) * .06; muis.sy += (muis.y - muis.sy) * .06;

    if (ri.bottom > 0) {
      const doel = voortgang(E.intro); pI = pI === null ? doel : Math.abs(doel - pI) < .0002 ? doel : pI + (doel - pI) * volg; const p = pI;
      const dr = zacht(deel(p, INTRO.draai)), mi = zacht(deel(p, INTRO.midden)), zo = zacht(deel(p, INTRO.zoom)), op = deel(p, INTRO.open);
      const vrij = (1 - dr) * (1 - zo), S0 = staand ? .38 : .62, S = Math.exp(mix(Math.log(mix(S0, S0 * .86, mi)), Math.log(vol()), zo));
      toon(E.t1, 1 - deel(p, INTRO.t1)); toon(E.hint, 1 - deel(p, [.01, .06])); toon(E.t2, deel(p, INTRO.t2.slice(0, 2)) * (1 - deel(p, INTRO.t2.slice(2))));
      toon(E.kop, deel(p, INTRO.kop)); E.f1.style.transform = `scale(${mix(1.22, 1, zacht(deel(p, [.47, 1])))})`;
      reel(op > 0 && ri.bottom > 0);
      if (zo < 1) {
        zet(E.d1); doek.style.visibility = 'visible';
        teken(dr * Math.PI / 2 + vrij * (.17 + adem * .05 + muis.sx * .3), S, op * op * (3 - 2 * op), staand ? 0 : mix(.235, 0, mi), staand ? mix(-.17, 0, mi) : 0, vrij * (.05 + muis.sy * .12), 1 - zo);
      } else if (plek === E.d1) doek.style.visibility = 'hidden';
    } else pI = 1;

    if (rc.top < H && rc.bottom > 0) {
      const doel = voortgang(E.slot); pC = pC === null ? doel : Math.abs(doel - pC) < .0002 ? doel : pC + (doel - pC) * volg; const q = pC;
      const zo = 1 - zacht(deel(q, OUTRO.zoom)), di = 1 - deel(q, OUTRO.dicht), opz = zacht(deel(q, OUTRO.opzij)), dr = 1 - zacht(deel(q, OUTRO.draai));
      const S0 = staand ? .27 : .62, S = Math.exp(mix(Math.log(mix(staand ? .33 : .53, S0, opz)), Math.log(vol()), zo)), los = q > OUTRO.pakken;
      E.d2.classList.toggle('pak', los); toon(E.t4, deel(q, OUTRO.t4)); E.f2.style.transform = `scale(${mix(1.2, 1, zo)})`;
      if (greep === null) { extra += vaart; vaart *= .955; if (!los) { vaart = 0; extra -= Math.round(extra / (2 * Math.PI)) * 2 * Math.PI; extra *= .86; } }
      if (zo < 1) {
        zet(E.d2); doek.style.visibility = 'visible'; const vrij = 1 - dr;
        teken(dr * Math.PI / 2 + extra + vrij * (.17 + adem * .05 + muis.sx * .16), S, di * di * (3 - 2 * di), staand ? 0 : mix(0, .235, opz), staand ? mix(0, -.225, opz) : 0, vrij * (.05 + muis.sy * .1), 1 - zo);
      } else if (plek === E.d2) doek.style.visibility = 'hidden';
    } else if (rc.top >= H) pC = 0;
  }

  maat(); addEventListener('resize', maat);
  doek.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
  root.classList.add('draait');
  wek();
}

// Zonder WebGL of met 'minder beweging' blijft de pagina gewoon leesbaar: het logo staat dan stil.
function stop() { root.classList.remove('live', 'draait'); }
if (root.classList.contains('live')) {
  try { start(); } catch (e) { stop(); console.warn('3D uit:', e.message); }
}
