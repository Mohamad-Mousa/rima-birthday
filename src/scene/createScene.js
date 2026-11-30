import * as THREE from 'three';
import { createSong } from './song.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ROSE = 0xff6b9a, LILAC = 0xb79cff, GOLD = 0xffd58a;

/**
 * Builds the whole scroll-driven 3D world.
 *
 * React owns the text/overlays; this module owns the canvas. They talk through:
 *   dom: refs to elements whose style is updated every frame (hero, finale, bar, music, love, cards[])
 *   ui:  callbacks into React (secret/photo popups, wish state, song state ...)
 *
 * Returns a controller, or null if WebGL is not available.
 */
export function createScene({ canvas, config, dom, ui }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  /* ---------- small helpers for clean teardown ---------- */
  const offs = [];
  const on = (target, ev, fn, opts) => { target.addEventListener(ev, fn, opts); offs.push(() => target.removeEventListener(ev, fn, opts)); };
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };

  const song = createSong((v) => ui.onSong(v));

  const ms = config.milestones.map((m, i) => ({ ...m, side: i % 2 === 0 ? 1 : -1 }));
  const n = ms.length;

  const scene = new THREE.Scene();
  const BG = 0x0b0617;
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.02);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  scene.add(camera);

  scene.add(new THREE.AmbientLight(0xb9a8ff, 0.55));
  const camLight = new THREE.PointLight(0xffd9e8, 1.4, 34); camera.add(camLight);
  const rimA = new THREE.PointLight(0xff6b9a, 0.6, 60); rimA.position.set(10, 8, -20); scene.add(rimA);

  const up = new THREE.Vector3(0, 1, 0);
  let mobile = false;

  /* ---------- textures ---------- */
  function tex(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    return new THREE.CanvasTexture(c);
  }
  const dotTex = tex(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  const glowTex = tex(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.25, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  const heartTex = tex(64, (g) => {
    g.shadowColor = 'rgba(255,107,154,.9)'; g.shadowBlur = 8;
    const gr = g.createLinearGradient(0, 10, 0, 54); gr.addColorStop(0, '#ffb3cc'); gr.addColorStop(1, '#ff4f86'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 52); g.bezierCurveTo(2, 30, 12, 6, 32, 20); g.bezierCurveTo(52, 6, 62, 30, 32, 52); g.fill();
  });

  /* ---------- the path ---------- */
  const pts = [[0, 0, 6], [2.5, .8, -6], [-2.5, -.6, -18], [2.8, 1, -30], [-2.8, -.8, -42], [2.5, .6, -54], [-2.2, -.4, -66], [1.5, .4, -78], [0, 0, -92]]
    .map((a) => new THREE.Vector3(...a));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const CAM_MAX = 0.9;

  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 500, 0.022, 6, false),
    new THREE.MeshBasicMaterial({ color: ROSE, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  scene.add(tube);

  /* ---------- stars ---------- */
  function makeStars(count, size, spread) {
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const pal = [new THREE.Color(0xffffff), new THREE.Color(LILAC), new THREE.Color(ROSE), new THREE.Color(GOLD)];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - .5) * spread; pos[i * 3 + 1] = (Math.random() - .5) * spread * .6; pos[i * 3 + 2] = 10 - Math.random() * 125;
      const c = pal[Math.floor(Math.random() * pal.length)]; col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  }
  const starsA = makeStars(2200, .5, 110), starsB = makeStars(500, 1.1, 70);
  scene.add(starsA, starsB);

  /* ---------- floating hearts ---------- */
  const HC = 110, hPos = new Float32Array(HC * 3), hBase = [], hSpeed = [];
  for (let i = 0; i < HC; i++) {
    const p = curve.getPointAt(Math.random()); hBase.push(p.clone());
    hPos[i * 3] = p.x + (Math.random() - .5) * 14; hPos[i * 3 + 1] = p.y + (Math.random() - .5) * 10; hPos[i * 3 + 2] = p.z + (Math.random() - .5) * 8;
    hSpeed.push(.15 + Math.random() * .35);
  }
  const hGeo = new THREE.BufferGeometry(); hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
  const hearts = new THREE.Points(hGeo, new THREE.PointsMaterial({ size: .55, map: heartTex, transparent: true, opacity: .85, depthWrite: false, sizeAttenuation: true }));
  scene.add(hearts);

  /* ---------- the two guides ("us") ---------- */
  function glowSprite(color, scale, op) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? .8 : op, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(scale); return s;
  }
  const orbA = new THREE.Group(), orbB = new THREE.Group();
  [[orbA, ROSE], [orbB, LILAC]].forEach(([g, c]) => {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 16), new THREE.MeshBasicMaterial({ color: c })));
    g.add(glowSprite(c, .9, .9)); scene.add(g);
  });

  /* ---------- milestone objects ---------- */
  const stdMat = (c, e) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e == null ? .55 : e, roughness: .35, metalness: .25 });
  function heartGeo() {
    const s = new THREE.Shape(); s.moveTo(0, -.7);
    s.bezierCurveTo(-.2, -.5, -1, -.1, -1, .4); s.bezierCurveTo(-1, .85, -.45, 1.05, 0, .6);
    s.bezierCurveTo(.45, 1.05, 1, .85, 1, .4); s.bezierCurveTo(1, -.1, .2, -.5, 0, -.7);
    const g = new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 4, curveSegments: 24 });
    g.center(); return g;
  }
  const builders = {
    orbs(g) {
      const pivot = new THREE.Group(); g.rotation.z = .45; g.add(pivot);
      const a = new THREE.Mesh(new THREE.SphereGeometry(.28, 24, 24), stdMat(ROSE, .8)), b = new THREE.Mesh(new THREE.SphereGeometry(.28, 24, 24), stdMat(LILAC, .8));
      a.position.x = .75; b.position.x = -.75; pivot.add(a, b);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.75, .008, 8, 100), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35 }));
      ring.rotation.x = Math.PI / 2; pivot.add(ring);
      return (t) => { pivot.rotation.y = t * 1.2; const k = 1 + .12 * Math.sin(t * 2); a.scale.setScalar(k); b.scale.setScalar(2 - k); };
    },
    ring(g) {
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 20, 64), stdMat(GOLD, .7)), r2 = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 20, 64), stdMat(LILAC, .7));
      r1.position.x = -.25; r2.position.x = .25; r2.rotation.x = Math.PI / 2; g.add(r1, r2);
      return (t) => { g.rotation.y = t * .7; g.rotation.x = Math.sin(t * .6) * .4; };
    },
    plane(g) {
      const pivot = new THREE.Group(); g.add(pivot);
      const body = new THREE.Mesh(new THREE.ConeGeometry(.2, .9, 4), stdMat(0xffffff, .45)); body.scale.z = .35;
      const holder = new THREE.Group(); holder.position.x = .8; holder.add(body); pivot.add(holder);
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(.8, .006, 8, 100), new THREE.MeshBasicMaterial({ color: LILAC, transparent: true, opacity: .5 })); pivot.add(orbit);
      for (let i = 0; i < 14; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        const a = -i * .09; d.position.set(Math.cos(a) * .8, Math.sin(a) * .8, 0); pivot.add(d);
      }
      g.rotation.x = .9; g.rotation.z = .3;
      return (t) => { pivot.rotation.z = t * 1.5; holder.rotation.x = Math.sin(t * 3) * .3; };
    },
    house(g) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(.9, .65, .9), stdMat(0xf3e6ff, .15)); box.position.y = -.15;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(.78, .5, 4), stdMat(ROSE, .6)); roof.position.y = .42; roof.rotation.y = Math.PI / 4;
      const win = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, .02), new THREE.MeshBasicMaterial({ color: GOLD })); win.position.set(.2, -.05, .46);
      const door = new THREE.Mesh(new THREE.BoxGeometry(.2, .34, .02), new THREE.MeshBasicMaterial({ color: LILAC })); door.position.set(-.2, -.3, .46);
      g.add(box, roof, win, door);
      const glow = glowSprite(GOLD, 1.6, .35); glow.position.set(.2, -.05, .6); g.add(glow);
      return (t) => { g.rotation.y = Math.sin(t * .6) * .7; };
    },
    star(g) {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 0), stdMat(GOLD, .9));
      const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(.85, 1)), new THREE.LineBasicMaterial({ color: LILAC, transparent: true, opacity: .6 }));
      g.add(core, wire);
      return (t) => { core.rotation.y = t; core.rotation.x = t * .6; wire.rotation.y = -t * .4; wire.rotation.z = t * .3; };
    },
    heart(g) {
      const h = new THREE.Mesh(heartGeo(), stdMat(ROSE, .8)); h.scale.setScalar(.62); g.add(h);
      return (t) => { const b = Math.pow((Math.sin(t * 4) + 1) / 2, 6); h.scale.setScalar(.62 * (1 + .12 * b)); h.rotation.y = Math.sin(t * .8) * .8; };
    },
  };
  const colorOf = { orbs: ROSE, ring: GOLD, plane: LILAC, house: GOLD, star: LILAC, heart: ROSE };
  const hitboxes = [];
  ms.forEach((m, i) => {
    m.t = 0.1 + 0.68 * i / Math.max(1, n - 1);
    const group = new THREE.Group(), inner = new THREE.Group(); group.add(inner);
    m.anim = (builders[m.shape] || builders.heart)(inner);
    group.add(glowSprite(colorOf[m.shape] || ROSE, 3.2, .45));
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.userData.idx = i; group.add(hit); hitboxes.push(hit);
    group.userData = { pulse: 0, scale: 1 }; m.group = group; m.inner = inner; scene.add(group);
  });

  /* ---------- finale heart made of particles ---------- */
  const FH = 3200, fPos = new Float32Array(FH * 3), fCol = new Float32Array(FH * 3);
  const cRose = new THREE.Color(ROSE), cGold = new THREE.Color(GOLD), cLil = new THREE.Color(LILAC), tmp = new THREE.Color();
  for (let i = 0; i < FH; i++) {
    const t = Math.random() * Math.PI * 2, k = .15 + .85 * Math.pow(Math.random(), .45);
    const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    fPos[i * 3] = x * k + (Math.random() - .5) * .6; fPos[i * 3 + 1] = y * k + (Math.random() - .5) * .6; fPos[i * 3 + 2] = (Math.random() - .5) * 5 * k;
    tmp.copy(cRose).lerp(Math.random() < .2 ? cLil : cGold, Math.random() * .7); fCol.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  const finaleHeart = new THREE.Points(fGeo, new THREE.PointsMaterial({ size: .06, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(finaleHeart);

  /* ---------- bursts of hearts ---------- */
  const bursts = [];
  function burst(origin, count) {
    for (let i = 0; i < (count || 28); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
      s.position.copy(origin); s.scale.setScalar(.22 + Math.random() * .25);
      const v = new THREE.Vector3(Math.random() - .5, Math.random() - .2, Math.random() - .5).normalize().multiplyScalar(1.2 + Math.random() * 2.4);
      scene.add(s); bursts.push({ s, v, life: 1.4 + Math.random() * .8, age: 0 });
    }
  }

  /* ---------- birthday party ---------- */
  let partyOn = false, partyBase = 1, candlesLit = true, litK = 1, arrived = false, confettiBoost = 0;
  const party = new THREE.Group(); party.visible = false; scene.add(party);
  const cake = new THREE.Group(); party.add(cake);
  function cyl(rt, rb, h, color, y, e) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 48), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: e == null ? .25 : e, roughness: .5, metalness: .05 }));
    m.position.y = y; cake.add(m); return m;
  }
  cyl(1.55, 1.6, .08, 0xffd58a, .04, .5);
  cyl(1.2, 1.2, .7, 0xff9bb8, .43);
  cyl(.85, .85, .6, 0xfff1e0, 1.08, .18);
  cyl(.5, .5, .5, 0xb79cff, 1.63);
  [[1.2, .78], [.85, 1.38], [.5, 1.88]].forEach(([r, y]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, .05, 10, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .35, roughness: .4 }));
    t.rotation.x = Math.PI / 2; t.position.y = y; cake.add(t);
  });
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, pr = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 10), stdMat(GOLD, .7));
    pr.position.set(Math.cos(a) * 1.22, .17, Math.sin(a) * 1.22); cake.add(pr);
  }
  const flames = [], candleCols = [0xff6b9a, 0xffd58a, 0x7fd8ff];
  [0, 1, 2].forEach((i) => {
    const a = i * Math.PI * 2 / 3, cx = Math.cos(a) * .22, cz = Math.sin(a) * .22;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .36, 12), stdMat(candleCols[i], .4)); c.position.set(cx, 2.06, cz); cake.add(c);
    const glow = glowSprite(0xffb454, .5, .95); glow.position.set(cx, 2.4, cz);
    const core = glowSprite(0xffffff, .17, 1); core.position.set(cx, 2.38, cz);
    cake.add(glow, core); flames.push({ glow, core, i });
  });
  const candleLight = new THREE.PointLight(0xffc27a, .9, 9); candleLight.position.set(0, 2.7, .4); cake.add(candleLight);
  const cakeHit = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  cakeHit.position.y = 1.3; cakeHit.userData.idx = 200; party.add(cakeHit); hitboxes.push(cakeHit);

  /* the big glowing age */
  const signCanvas = document.createElement('canvas'); signCanvas.width = 512; signCanvas.height = 256;
  const signTex = new THREE.CanvasTexture(signCanvas);
  function drawSign() {
    const g = signCanvas.getContext('2d'); g.clearRect(0, 0, 512, 256);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 600 190px "Playfair Display", Georgia, serif';
    g.shadowColor = 'rgba(255,150,190,.95)'; g.shadowBlur = 32;
    const gr = g.createLinearGradient(0, 40, 0, 220); gr.addColorStop(0, '#fff1c9'); gr.addColorStop(1, '#ff8fb1');
    g.fillStyle = gr; g.fillText(String(config.age), 256, 132); signTex.needsUpdate = true;
  }
  drawSign();
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex, transparent: true, depthWrite: false }));
  sign.scale.set(3.4, 1.7, 1); sign.position.y = 3.4; party.add(sign);

  /* balloons */
  const balloons = [], bCols = [0xff6b9a, 0xffd58a, 0xb79cff, 0xff9bb8, 0x7fd8ff, 0xffe0a0];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group(), col = bCols[i % bCols.length];
    const b = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .35, roughness: .25, metalness: .1 })); b.scale.set(1, 1.22, 1);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(.07, .13, 8), stdMat(col, .4)); knot.rotation.x = Math.PI; knot.position.y = -.55;
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -.6, 0), new THREE.Vector3(.1, -1.2, 0), new THREE.Vector3(-.08, -1.8, 0)]),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 }),
    );
    g.add(b, knot, line);
    const side = i % 2 ? 1 : -1;
    g.position.set(side * (2.2 + Math.random() * 1.8 + (Math.floor(i / 2) % 3) * .3), -.1 + Math.random() * 3.6, -1.5 + Math.random() * 3);
    g.userData = { base: g.position.clone(), ph: Math.random() * 6.28, sp: .5 + Math.random() * .5 };
    party.add(g); balloons.push(g);
  }

  /* confetti */
  const CF = 650, cfPos = new Float32Array(CF * 3), cfCol = new Float32Array(CF * 3), cfSpd = [];
  const cfPal = [ROSE, GOLD, LILAC, 0xffffff, 0x7fd8ff, 0xff9bb8].map((c) => new THREE.Color(c));
  for (let i = 0; i < CF; i++) {
    cfPos[i * 3] = (Math.random() - .5) * 12; cfPos[i * 3 + 1] = Math.random() * 11 - 4; cfPos[i * 3 + 2] = (Math.random() - .5) * 6;
    const c = cfPal[i % cfPal.length]; cfCol.set([c.r, c.g, c.b], i * 3); cfSpd.push(.5 + Math.random() * .9);
  }
  const cfGeo = new THREE.BufferGeometry();
  cfGeo.setAttribute('position', new THREE.BufferAttribute(cfPos, 3)); cfGeo.setAttribute('color', new THREE.BufferAttribute(cfCol, 3));
  const confetti = new THREE.Points(cfGeo, new THREE.PointsMaterial({ size: .09, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  confetti.frustumCulled = false; scene.add(confetti);

  /* fireworks */
  const fireworks = [], fwPal = [0xff6b9a, 0xffd58a, 0xb79cff, 0x7fd8ff, 0xffffff];
  function firework(pos, color) {
    const N = 90, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), v = [];
    for (let i = 0; i < N; i++) {
      p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
      v.push(new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(1.4 + Math.random() * 1.6));
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts2 = new THREE.Points(g, new THREE.PointsMaterial({ size: .22, map: dotTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    pts2.frustumCulled = false; scene.add(pts2); fireworks.push({ pts: pts2, v, age: 0, life: 1.8 });
  }
  function celebrate(count) {
    burst(party.localToWorld(new THREE.Vector3(0, 2.4, 0)), 36); confettiBoost = 1;
    for (let k = 0; k < count; k++) {
      later(() => {
        firework(party.localToWorld(new THREE.Vector3((Math.random() - .5) * 7 * (mobile ? .6 : 1), 1.5 + Math.random() * 3.2, -1.5 + Math.random() * 1.5)), fwPal[k % fwPal.length]);
      }, 300 + k * 260);
    }
  }
  function wish() {
    if (candlesLit) { candlesLit = false; ui.onWish(false); celebrate(8); later(() => ui.onWishPopup(), 1100); }
    else { candlesLit = true; ui.onWish(true); }
  }
  function placeParty() {
    const hp = curve.getPointAt(.975);
    party.position.copy(hp).addScaledVector(up, mobile ? .55 : .15); partyBase = mobile ? .74 : 1; confetti.position.copy(hp);
  }
  function updateParty(time, dt, camT) {
    const k = clamp((camT - .62) / .26, 0, 1), ease = k * k * (3 - 2 * k);
    partyOn = k > .6; party.visible = k > .001; party.scale.setScalar(Math.max(.001, partyBase * ease));
    if (partyOn && !arrived) { arrived = true; celebrate(4); song.play(); }
    if (!partyOn) { if (song.isOn()) song.stop(); song.clearWanted(); }
    song.tick();
    cake.rotation.y = time * .25; sign.position.y = 3.4 + Math.sin(time * 1.4) * .08;
    litK += ((candlesLit ? 1 : 0) - litK) * (1 - Math.exp(-dt * 8));
    flames.forEach((f) => {
      const s = (.46 + .06 * Math.sin(time * 13 + f.i * 2) + .04 * Math.sin(time * 23 + f.i)) * litK;
      f.glow.scale.setScalar(Math.max(.0001, s)); f.core.scale.setScalar(Math.max(.0001, .16 * litK));
    });
    candleLight.intensity = .9 * litK * (1 + .12 * Math.sin(time * 17));
    balloons.forEach((b) => {
      const u = b.userData;
      b.position.y = u.base.y + Math.sin(time * u.sp + u.ph) * .28; b.position.x = u.base.x + Math.sin(time * .5 + u.ph) * .12; b.rotation.z = Math.sin(time * .7 + u.ph) * .12;
    });
    confettiBoost = Math.max(0, confettiBoost - dt * .5);
    confetti.material.opacity = ease * .9;
    if (ease > .01) {
      const a = cfGeo.attributes.position, sp = 1 + confettiBoost * 3;
      for (let i = 0; i < CF; i++) { let y = a.getY(i) - cfSpd[i] * sp * dt; if (y < -4) y = 7; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(time * 1.3 + i) * .004); }
      a.needsUpdate = true;
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i]; f.age += dt; const a = f.pts.geometry.attributes.position;
      for (let j = 0; j < f.v.length; j++) {
        const v = f.v[j]; a.setXYZ(j, a.getX(j) + v.x * dt, a.getY(j) + v.y * dt, a.getZ(j) + v.z * dt); v.multiplyScalar(1 - dt * .8); v.y -= dt * .9;
      }
      a.needsUpdate = true; const o = clamp(1 - f.age / f.life, 0, 1); f.pts.material.opacity = o * o;
      if (f.age >= f.life) { scene.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); fireworks.splice(i, 1); }
    }
  }
  // if the browser blocked audio at arrival, the next tap starts the song
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => on(window, ev, () => { if (song.isWanted() && partyOn && !song.isOn()) song.play(); }, { passive: true }));

  /* ---------- polaroid photos ---------- */
  let bloom = 0, camTNow = 0;
  function reveal(t) { const x = clamp(1 - (t - camTNow - .10) / .05, 0, 1); return bloom * x * x * (3 - 2 * x); }
  const polaroids = [], photoSlots = [.05, .168, .304, .44, .576, .712, .85];
  const CAPTION_FONT = (px) => `italic ${px}px "Playfair Display", Georgia, serif`;
  function paintPlaceholder(g, s, j) {
    const pals = [['#ff9ab8', '#7a5cff'], ['#ffd58a', '#ff6b9a'], ['#b79cff', '#2b1b5e'], ['#ff6b9a', '#ffd58a']], p = pals[j % pals.length];
    const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, p[0]); gr.addColorStop(1, p[1]); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold ' + (s * .3) + 'px serif'; g.fillText('♥', s / 2, s * .42); g.font = (s * .06) + 'px sans-serif'; g.fillText('your photo here', s / 2, s * .68);
  }
  function drawCaption(cg, text) {
    cg.fillStyle = '#f4ead8'; cg.fillRect(0, 0, 512, 128); cg.fillStyle = '#3a2432'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    let fs = 44;
    do { cg.font = CAPTION_FONT(fs); fs -= 2; } while (cg.measureText(text).width > 470 && fs > 20);
    cg.fillText(text, 256, 64);
  }
  const captionRedraws = [];
  (config.photos || []).forEach((ph, j) => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); paintPlaceholder(g, S, j);
    const photoTex = new THREE.CanvasTexture(c);
    if (ph.src) {
      const img = new Image();
      img.onload = () => {
        const r = Math.max(S / img.width, S / img.height), w = img.width * r, h = img.height * r;
        g.clearRect(0, 0, S, S); g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h); photoTex.needsUpdate = true;
      };
      img.src = ph.src;
    }
    const cc = document.createElement('canvas'); cc.width = 512; cc.height = 128;
    const cg = cc.getContext('2d'), capTex = new THREE.CanvasTexture(cc);
    drawCaption(cg, ph.caption || '');
    captionRedraws.push(() => { drawCaption(cg, ph.caption || ''); capTex.needsUpdate = true; });
    const grp = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, .04), new THREE.MeshBasicMaterial({ color: 0xf4ead8 }));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: photoTex })); pic.position.set(0, .13, .022);
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(1, .25), new THREE.MeshBasicMaterial({ map: capTex })); cap.position.set(0, -.55, .022);
    const glow = glowSprite(ROSE, 2.6, .28); glow.position.z = -.1;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(.95, 10, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.userData.idx = 100 + j;
    grp.add(glow, frame, pic, cap, hit); hitboxes.push(hit); grp.userData = { pulse: 0, scale: 1 }; scene.add(grp);
    polaroids.push({ group: grp, canvas: c, src: ph.src, caption: ph.caption || '', base: new THREE.Vector3(), tilt: (Math.random() - .5) * .28, t: 0 });
  });
  // redraw the canvas-drawn text once the web fonts have actually loaded
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('italic 600 40px "Playfair Display"'), document.fonts.load('italic 500 40px "Playfair Display"')])
      .then(() => { drawSign(); captionRedraws.forEach((f) => f()); }).catch(() => {});
  }
  function placePolaroids() {
    polaroids.forEach((p, j) => {
      const ring = Math.floor(j / photoSlots.length), tt = Math.min(.97, photoSlots[j % photoSlots.length] + .035 + ring * .03);
      const pos = curve.getPointAt(tt), tan = curve.getTangentAt(tt), r = new THREE.Vector3().crossVectors(tan, up).normalize(), side = j % 2 === 0 ? -1 : 1;
      p.group.position.copy(pos).addScaledVector(r, side * (mobile ? .65 : 2.0 + ring * .6)).addScaledVector(up, mobile ? 1.2 : .15);
      p.base.copy(p.group.position); p.t = tt;
      p.group.lookAt(p.group.position.clone().addScaledVector(tan, -6).addScaledVector(r, -side * 1.5)); p.group.rotateZ(p.tilt);
    });
  }
  let hovered = -1;
  function updatePolaroids(time, dt) {
    polaroids.forEach((p, j) => {
      const ud = p.group.userData; ud.pulse = Math.max(0, ud.pulse - dt * 1.6);
      const goal = (hovered === 100 + j ? 1.15 : 1) + ud.pulse * .25; ud.scale += (goal - ud.scale) * (1 - Math.exp(-dt * 9));
      const rv = reveal(p.t); p.group.visible = rv > .01; p.group.scale.setScalar(Math.max(.0001, 1.25 * ud.scale * rv));
      p.group.position.y = p.base.y + Math.sin(time * 1.1 + j * 1.7) * .1;
    });
  }

  /* ---------- layout ---------- */
  function layout() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; mobile = w < 720; camera.fov = mobile ? 78 : 60; camera.updateProjectionMatrix();
    ms.forEach((m) => {
      const ahead = mobile ? .045 : .035, tt = Math.min(1, m.t + ahead);
      const p = curve.getPointAt(tt), tan = curve.getTangentAt(tt), r = new THREE.Vector3().crossVectors(tan, up).normalize();
      m.group.position.copy(p).addScaledVector(r, m.side * (mobile ? .55 : 2.3)).addScaledVector(up, mobile ? 1.15 : .1);
    });
    const hp = curve.getPointAt(.975);
    finaleHeart.position.copy(hp).addScaledVector(up, mobile ? 2.4 : 1.9).addScaledVector(curve.getTangentAt(.975), 5);
    finaleHeart.userData.base = mobile ? .12 : .17;
    placeParty(); placePolaroids();
  }
  on(window, 'resize', layout); layout();

  /* ---------- interaction ---------- */
  const pointer = new THREE.Vector2(0, 0), mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const ray = new THREE.Raycaster();
  on(window, 'pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = -(e.clientY / window.innerHeight) * 2 + 1; pointer.set(mouse.x, mouse.y);
  });
  function pick() {
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(hitboxes, false).find((h) => h.object.userData.idx < 200 || partyOn);
    return hit ? hit.object.userData.idx : -1;
  }
  on(window, 'click', (e) => {
    if (e.target.closest && e.target.closest('[data-ui]')) return; // door, popups, buttons handle themselves
    if (ui.isSecretOpen()) { ui.closeSecret(); return; }
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    const i = pick();
    if (i >= 200) wish();
    else if (i >= 100) {
      const p = polaroids[i - 100]; p.group.userData.pulse = 1; burst(p.group.position, 18);
      ui.onPhoto({ src: p.src || p.canvas.toDataURL(), caption: p.caption });
    } else if (i >= 0) {
      const m = ms[i]; m.group.userData.pulse = 1; burst(m.group.position, 34); ui.onSecret(i);
    } else {
      ray.setFromCamera(pointer, camera); burst(ray.ray.origin.clone().addScaledVector(ray.ray.direction, 6), 22);
    }
  });

  /* ---------- main loop ---------- */
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let prog = 0, prevProg = 0, roll = 0, last = performance.now();
  let started = false, introStart = 0, raf = 0, disposed = false;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; const time = now / 1000;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const target = clamp(window.scrollY / max, 0, 1);
    prog = reduce ? target : prog + (target - prog) * (1 - Math.exp(-dt * 5));
    const vel = (prog - prevProg) / Math.max(dt, .001); prevProg = prog;
    const camT = prog * CAM_MAX; camTNow = camT; const bl = clamp((prog - .008) / .05, 0, 1); bloom = bl * bl * (3 - 2 * bl);

    /* camera on rails + parallax */
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4));
    const cp = curve.getPointAt(camT), tan = curve.getTangentAt(camT), r = new THREE.Vector3().crossVectors(tan, up).normalize(), u = new THREE.Vector3().crossVectors(r, tan).normalize();
    const ik = started ? ((x) => { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); })((now - introStart) / 2600) : 0;
    camera.position.copy(cp).addScaledVector(r, mouse.sx * .45).addScaledVector(u, mouse.sy * .28).addScaledVector(tan, -(1 - ik) * 9);
    const wantFov = (mobile ? 78 : 60) + (1 - ik) * 28;
    if (Math.abs(camera.fov - wantFov) > .01) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
    roll += (clamp(-vel * 1.6, -.12, .12) - roll) * (1 - Math.exp(-dt * 5));
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(curve.getPointAt(Math.min(1, camT + .04)));

    /* the guides */
    const gp = curve.getPointAt(Math.min(1, camT + .05)), a = time * 2.2;
    orbA.position.copy(gp).addScaledVector(r, Math.cos(a) * .3).addScaledVector(u, Math.sin(a) * .3 - .35);
    orbB.position.copy(gp).addScaledVector(r, -Math.cos(a) * .3).addScaledVector(u, -Math.sin(a) * .3 - .35);
    const guideOp = 1 - clamp((camT - .8) / .08, 0, 1);
    orbA.visible = orbB.visible = guideOp > .02 && bloom > .01;
    orbA.scale.setScalar(Math.max(.001, bloom)); orbB.scale.setScalar(Math.max(.001, bloom));
    tube.material.opacity = .55 * bloom; hearts.material.opacity = .3 + .55 * bloom;

    /* milestones + cards */
    hovered = (!mobile && !ui.isSecretOpen()) ? pick() : -1;
    document.body.style.cursor = hovered >= 0 ? 'pointer' : 'default';
    ms.forEach((m, i) => {
      m.anim(time);
      const ud = m.group.userData; ud.pulse = Math.max(0, ud.pulse - dt * 1.6);
      const goal = (hovered === i ? 1.22 : 1) + ud.pulse * .35; ud.scale += (goal - ud.scale) * (1 - Math.exp(-dt * 9));
      const rv = reveal(m.t + (mobile ? .045 : .035)); m.group.visible = rv > .01; m.group.scale.setScalar(Math.max(.0001, ud.scale * rv));
      m.inner.position.y = Math.sin(time * 1.3 + i) * .12;
      const d = camT - m.t, ad = Math.abs(d);
      const op = clamp(1 - (ad - .012) / .034, 0, 1), e = op * op * (3 - 2 * op);
      const card = dom.cards[i];
      if (card) { card.style.opacity = e; card.style.setProperty('--dy', (-d * 520) + 'px'); }
    });

    /* hero / finale / progress */
    const heroIn = started ? clamp((now - introStart - 1200) / 900, 0, 1) : 0;
    dom.hero.style.opacity = clamp(1 - prog / .045, 0, 1) * heroIn; dom.hero.style.transform = 'scale(' + (1 + prog * 3) + ')';
    const fo = clamp((camT - .8) / .07, 0, 1), pe = fo > .5 ? 'auto' : 'none';
    dom.finale.style.opacity = fo; dom.finale.style.pointerEvents = pe;
    dom.love.style.pointerEvents = pe; dom.music.style.opacity = fo; dom.music.style.pointerEvents = pe;
    dom.bar.style.width = (prog * 100) + '%';
    updatePolaroids(time, dt);
    updateParty(time, dt, camT);

    /* finale heart */
    const beat = Math.pow((Math.sin(time * 3.6) + 1) / 2, 6), fs = finaleHeart.userData.base * (1 + .07 * beat);
    finaleHeart.scale.setScalar(fs); finaleHeart.rotation.y = Math.sin(time * .5) * .45 + mouse.sx * .5; finaleHeart.rotation.x = mouse.sy * -.2;
    finaleHeart.material.opacity = clamp((camT - .55) / .2, 0, 1) * .5;

    /* ambient motion */
    starsA.rotation.z = time * .004; starsB.rotation.z = -time * .006;
    const hp = hGeo.attributes.position;
    for (let i = 0; i < HC; i++) { let y = hp.getY(i) + hSpeed[i] * dt; if (y > hBase[i].y + 7) y = hBase[i].y - 7; hp.setY(i, y); hp.setX(i, hp.getX(i) + Math.sin(time * .8 + i) * .003); }
    hp.needsUpdate = true;

    /* bursts */
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.age += dt; b.s.position.addScaledVector(b.v, dt); b.v.multiplyScalar(1 - dt * 1.2); b.v.y += dt * .6;
      b.s.material.opacity = clamp(1 - b.age / b.life, 0, 1);
      if (b.age >= b.life) { scene.remove(b.s); b.s.material.dispose(); bursts.splice(i, 1); }
    }
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  /* ---------- controller used by React ---------- */
  return {
    initAudio: () => song.init(),
    toggleSong: () => song.toggle(),
    wish,
    // called when the door has opened: the camera rushes forward into the universe
    startFlight() {
      started = true; introStart = performance.now();
      burst(camera.position.clone().add(new THREE.Vector3(0, 0, -7)), 44);
      ui.onFlight();
    },
    dispose() {
      if (disposed) return; disposed = true;
      cancelAnimationFrame(raf);
      offs.forEach((f) => f());
      timers.forEach(clearTimeout); timers.clear();
      song.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      renderer.dispose();
      document.body.style.cursor = '';
    },
  };
}
