// Visualizador 3D Obsidian — camisa gerada em código (three.js) com as artes do catálogo aplicadas.
import * as THREE from './assets/vendor/three/three.module.min.js';
import { OrbitControls } from './assets/vendor/three/OrbitControls.js';
import { RoomEnvironment } from './assets/vendor/three/RoomEnvironment.js';

/* ---------------- geometria da camisa ---------------- */
const SHIRT = {
  hemY: 0, armpitY: 0.56, shoulderY: 0.78, neckY: 0.9,
  hemA: 0.335, chestA: 0.35, shoulderA: 0.33, neckA: 0.1,
  hemB: 0.15, chestB: 0.16, shoulderB: 0.145, neckB: 0.088,
  texH: 0.93,
};
SHIRT.texW = SHIRT.texH * 0.754;

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const spow = (v, p) => Math.sign(v) * Math.abs(v) ** p;

// t: 0 (barra) → 1 (gola); θ: 0 = centro da frente
function torsoPoint(theta, t, out = new THREE.Vector3()) {
  const S = SHIRT;
  const tBody = 0.8;
  let a, b, y;
  if (t <= tBody) {
    const k = t / tBody;
    const yk = lerp(S.hemY, S.shoulderY, k);
    const chestK = smooth(Math.min(1, yk / S.armpitY));
    a = lerp(S.hemA, S.chestA, chestK);
    b = lerp(S.hemB, S.chestB, chestK);
    if (yk > S.armpitY) {
      const u = (yk - S.armpitY) / (S.shoulderY - S.armpitY);
      a = lerp(S.chestA, S.shoulderA, smooth(u));
      b = lerp(S.chestB, S.shoulderB, smooth(u));
    }
    y = yk;
  } else {
    const s = (t - tBody) / (1 - tBody);
    const e = 1 - (1 - s) ** 1.6;
    a = lerp(S.shoulderA, S.neckA, e);
    b = lerp(S.shoulderB, S.neckB, e);
    y = lerp(S.shoulderY, S.neckY, smooth(s) * 0.85 + s * 0.15);
  }
  const p = 0.72; // superelipse: tronco mais "quadrado"
  const sx = spow(Math.sin(theta), p);
  const cz = spow(Math.cos(theta), p);
  // leve caimento do tecido
  const wave = 0.0035 * Math.sin(theta * 7 + t * 4) * (1 - t) * (1 - t);
  return out.set(sx * (a + wave), y, cz * (b + wave));
}

function buildTorsoHalf(front, segU = 64, segV = 90) {
  const pos = [], nor = [], uv = [], idx = [];
  const p = new THREE.Vector3(), pu = new THREE.Vector3(), pv = new THREE.Vector3(), n = new THREE.Vector3();
  const t0 = front ? -Math.PI / 2 : Math.PI / 2;
  const eps = 1e-4;
  for (let j = 0; j <= segV; j++) {
    const t = j / segV;
    for (let i = 0; i <= segU; i++) {
      const theta = t0 + (i / segU) * Math.PI;
      torsoPoint(theta, t, p);
      torsoPoint(theta + eps, t, pu).sub(p);
      torsoPoint(theta, Math.min(1, t + eps), pv);
      if (t + eps > 1) { torsoPoint(theta, t - eps, pv); pv.sub(p).negate(); } else pv.sub(p);
      n.crossVectors(pu, pv).normalize();
      if (n.dot(new THREE.Vector3(p.x, 0, p.z)) < 0) n.negate();
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      const u = front ? 0.5 + p.x / SHIRT.texW : 0.5 - p.x / SHIRT.texW;
      uv.push(u, p.y / SHIRT.texH);
    }
  }
  const row = segU + 1;
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildSleeve(side, segU = 48, segV = 24) {
  // side: -1 = direita de quem veste (x negativo), +1 = esquerda
  const angle = THREE.MathUtils.degToRad(42);
  const dir = new THREE.Vector3(side * Math.cos(angle), -Math.sin(angle), 0).normalize();
  const shoulder = new THREE.Vector3(side * 0.3, 0.705, 0);
  const start = shoulder.clone().addScaledVector(dir, -0.04);
  const length = 0.33;
  const up = new THREE.Vector3(0, 0, 1);
  const side1 = new THREE.Vector3().crossVectors(dir, up).normalize(); // aponta "para cima" do braço
  if (side1.y < 0) side1.negate();
  const side2 = up.clone();
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= segV; j++) {
    const s = j / segV;
    const ra = lerp(0.135, 0.105, s);
    const rb = lerp(0.12, 0.095, s);
    const c = start.clone().addScaledVector(dir, s * length);
    for (let i = 0; i <= segU; i++) {
      // φ = 0 embaixo do braço; centro da arte (u = .5) em cima
      const phi = (i / segU) * Math.PI * 2;
      const ca = -Math.cos(phi), sb = Math.sin(phi) * side;
      const pt = c.clone().addScaledVector(side1, ca * ra).addScaledVector(side2, sb * rb);
      // barra levemente inclinada (mais curta embaixo)
      if (j === segV) pt.addScaledVector(dir, -0.025 * (1 - ca) / 2);
      pos.push(pt.x, pt.y, pt.z);
      uv.push(i / segU, 1 - s);
    }
  }
  const row = segU + 1;
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildCollar(segU = 72) {
  const S = SHIRT;
  const pos = [], uv = [], idx = [];
  const rows = [[S.neckY - 0.012, 1.0], [S.neckY + 0.012, 1.03], [S.neckY + 0.03, 1.08]];
  rows.forEach(([y, k], j) => {
    for (let i = 0; i <= segU; i++) {
      const th = (i / segU) * Math.PI * 2;
      pos.push(spow(Math.sin(th), 0.9) * S.neckA * k, y, spow(Math.cos(th), 0.9) * S.neckB * k);
      uv.push(i / segU, j / (rows.length - 1));
    }
  });
  const row = segU + 1;
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < segU; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------------- tecido (normal map gerado) ---------------- */
function fabricNormalMap() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = (y * size + x) * 4;
    const nx = Math.sin((x / size) * Math.PI * 32) * 0.22 + (Math.random() - 0.5) * 0.12;
    const ny = Math.sin((y / size) * Math.PI * 32) * 0.22 + (Math.random() - 0.5) * 0.12;
    img.data[k] = 128 + nx * 127;
    img.data[k + 1] = 128 + ny * 127;
    img.data[k + 2] = 255;
    img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------------- cena ---------------- */
export function createViewer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
  const target = new THREE.Vector3(0, 0.47, 0);
  camera.position.set(0, 0.55, 2.35);

  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(1.5, 2, 2.2);
  const rim = new THREE.DirectionalLight(0xdfe6ff, 1.1);
  rim.position.set(-2, 1.4, -2);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x222226, 0.35));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 1.1;
  controls.maxDistance = 3.6;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 2.1;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.6;
  controls.update();

  const normalMap = fabricNormalMap();
  const mat = () => new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.72, metalness: 0, side: THREE.DoubleSide,
    sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x777777),
    normalMap, normalScale: new THREE.Vector2(0.18, 0.18),
  });
  const materials = { frente: mat(), costas: mat(), mangaD: mat(), mangaE: mat(), gola: mat() };

  const shirt = new THREE.Group();
  shirt.add(
    new THREE.Mesh(buildTorsoHalf(true), materials.frente),
    new THREE.Mesh(buildTorsoHalf(false), materials.costas),
    new THREE.Mesh(buildSleeve(-1), materials.mangaD),
    new THREE.Mesh(buildSleeve(1), materials.mangaE),
    new THREE.Mesh(buildCollar(), materials.gola),
  );
  scene.add(shirt);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.04;
  scene.add(shadow);

  const loader = new THREE.TextureLoader();
  let token = 0;
  let idleTimer = 0;
  let disposed = false;

  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let running = false;
  function loop() {
    if (!running || disposed) return;
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idleTimer); });
  controls.addEventListener('end', () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (api.autoRotate) controls.autoRotate = true; }, 4000);
  });

  function tweenTo(azimuth, polar = 1.4, dist = 2.35) {
    controls.autoRotate = false;
    const start = { az: controls.getAzimuthalAngle(), po: controls.getPolarAngle(), d: camera.position.distanceTo(target) };
    let dAz = azimuth - start.az;
    dAz = Math.atan2(Math.sin(dAz), Math.cos(dAz));
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 650);
      const e = 1 - (1 - k) ** 3;
      const az = start.az + dAz * e, po = lerp(start.po, polar, e), d = lerp(start.d, dist, e);
      camera.position.set(
        target.x + d * Math.sin(po) * Math.sin(az),
        target.y + d * Math.cos(po),
        target.z + d * Math.sin(po) * Math.cos(az));
      camera.lookAt(target);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const api = {
    autoRotate: true,
    async load(basePath) {
      const my = ++token;
      const entries = await Promise.all(Object.keys(materials).map((part) => new Promise((ok, fail) => {
        loader.load(`${basePath}${part}.webp`, (tex) => ok([part, tex]), undefined, () => fail(new Error(part)));
      })));
      if (my !== token) { entries.forEach(([, t]) => t.dispose()); return; }
      entries.forEach(([part, tex]) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (part === 'gola') { tex.wrapS = THREE.RepeatWrapping; }
        materials[part].map?.dispose();
        materials[part].map = tex;
        materials[part].needsUpdate = true;
      });
      api.view('frente', true);
    },
    start() { if (!running) { running = true; resize(); loop(); } },
    stop() { running = false; },
    setAutoRotate(on) { api.autoRotate = on; controls.autoRotate = on; },
    view(name, instant) {
      const map = { frente: 0, costas: Math.PI, lado: Math.PI / 2, tres: Math.PI / 4 };
      if (instant) {
        controls.reset?.();
        camera.position.set(Math.sin(0.35) * 2.35, 0.62, Math.cos(0.35) * 2.35);
        controls.target.copy(target);
        controls.update();
        controls.autoRotate = api.autoRotate;
        return;
      }
      tweenTo(map[name] ?? 0);
    },
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    dispose() { disposed = true; ro.disconnect(); renderer.dispose(); },
  };
  return api;
}
