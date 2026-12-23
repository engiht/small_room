// 房間與家具。所有模型都由程式碼組成，座標單位約等於公尺的兩倍。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

export function add(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (w, h, d, r = 0.06) =>
  new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r) => new THREE.SphereGeometry(r, 32, 24);
export const tube = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);

const C = {
  wall: 0xffd3dc, wainscot: 0xf6a9ba, trim: 0xfff4ee, plankA: 0xf0c3a4, plankB: 0xeab795,
  wood: 0xd99a78, woodDark: 0xb97560, cream: 0xfff1e2, rose: 0xe9768f, blush: 0xffb9c6,
  berry: 0xb94b68, sage: 0x8fb592, leaf: 0x6fa27a, butter: 0xffd98a, lilac: 0xc4b0e0,
};
const BOOKS = [C.rose, C.cream, C.sage, C.butter, C.lilac, C.berry, 0x8fb8cf, C.blush];

function group(scene, name, x, y, z, ry = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = ry;
  scene.add(g);
  return g;
}

function shell(room) {
  add(room, box(8.6, 0.5, 8.6, 0.2), mat(C.wainscot), [-0.1, -0.33, -0.1]);
  for (let i = 0; i < 10; i++)
    add(room, box(0.79, 0.1, 8, 0.02), mat(i % 2 ? C.plankA : C.plankB), [-3.6 + i * 0.8, -0.05, 0]);

  const wall = mat(C.wall), low = mat(C.wainscot), trim = mat(C.trim);
  // 後牆在窗戶處留洞
  const [wx, wy, ww, wh] = [0.35, 2.95, 1.9, 1.8];
  const left = wx - ww / 2 + 4.3, right = 4 - wx - ww / 2;
  add(room, box(left, 5, 0.3, 0.05), wall, [-4.3 + left / 2, 2.4, -4.15]);
  add(room, box(right, 5, 0.3, 0.05), wall, [4 - right / 2, 2.4, -4.15]);
  add(room, box(ww + 0.1, wy - wh / 2 + 0.1, 0.3, 0.01), wall, [wx, (wy - wh / 2 - 0.1) / 2, -4.15]);
  add(room, box(ww + 0.1, 4.9 - wy - wh / 2, 0.3, 0.01), wall, [wx, (4.9 + wy + wh / 2) / 2, -4.15]);
  add(room, box(0.3, 5, 8.3, 0.05), wall, [-4.15, 2.4, -0.15]);

  for (let i = 0; i < 16; i++) {
    const p = -3.75 + i * 0.5;
    add(room, box(0.46, 1.25, 0.07, 0.03), low, [p, 0.65, -3.98]);
    add(room, box(0.07, 1.25, 0.46, 0.03), low, [-3.98, 0.65, p]);
  }
  add(room, box(8, 0.1, 0.16, 0.04), trim, [0, 1.32, -3.95]);
  add(room, box(0.16, 0.1, 8, 0.04), trim, [-3.95, 1.32, 0]);
  add(room, box(8, 0.2, 0.13, 0.04), trim, [0, 0.1, -3.93]);
  add(room, box(0.13, 0.2, 8, 0.04), trim, [-3.93, 0.1, 0]);
  // 牆面小圓點
  const dot = new THREE.CircleGeometry(0.05, 16), dots = mat(0xffe6ea);
  for (let r = 0; r < 7; r++) for (let i = 0; i < 13; i++) {
    const p = -3.6 + i * 0.6 + (r % 2) * 0.3, y = 1.75 + r * 0.45;
    if (p > 3.85) continue;
    if (Math.abs(p - wx) > ww / 2 + 0.15 || Math.abs(y - wy) > wh / 2 + 0.15)
      add(room, dot, dots, [p, y, -3.994]).castShadow = false;
    add(room, dot, dots, [-3.994, y, p], [0, Math.PI / 2, 0]).castShadow = false;
  }
  return { wx, wy, ww, wh };
}

function windowUnit(scene, { wx, wy, ww, wh }) {
  const g = group(scene, 'light', wx, wy, -4.1);
  const sky = add(g, new THREE.PlaneGeometry(ww + 0.3, wh + 0.3),
    new THREE.MeshBasicMaterial({ color: 0xbfe3f5, toneMapped: false }), [0, 0, -0.25]);
  sky.castShadow = false;
  const trim = mat(C.trim);
  for (const s of [-1, 1]) {
    add(g, box(0.13, wh + 0.2, 0.3), trim, [s * ww / 2, 0, 0.05]);
    add(g, box(ww + 0.2, 0.13, 0.3), trim, [0, s * wh / 2, 0.05]);
  }
  add(g, box(0.07, wh, 0.1), trim);
  add(g, box(ww, 0.07, 0.1), trim, [0, 0.15, 0]);
  add(g, box(ww + 0.5, 0.1, 0.45), trim, [0, -wh / 2 - 0.08, 0.2]);

  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
  const clouds = [[-0.5, 0.35, 0.8], [0.45, -0.2, 1]].map(([x, y, s]) => {
    const c = new THREE.Group();
    [[0, 0, 0.17], [0.18, -0.03, 0.13], [-0.18, -0.04, 0.12]].forEach(([a, b, r]) =>
      c.add(new THREE.Mesh(new THREE.CircleGeometry(r, 24), cloudMat).translateX(a).translateY(b)));
    c.position.set(x, y, -0.22);
    c.scale.setScalar(s);
    g.add(c);
    return c;
  });
  const nightMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2, transparent: true, toneMapped: false });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), nightMat);
  moon.position.set(0.5, 0.52, -0.235);
  g.add(moon);
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.014 + (i % 3) * 0.006, 8), nightMat);
    s.position.set(-0.85 + ((i * 0.618) % 1) * 1.7, -0.7 + ((i * 0.377) % 1) * 1.45, -0.237);
    g.add(s);
  }
  const rain = new THREE.Group();
  const drop = new THREE.PlaneGeometry(0.014, 0.17);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  for (let i = 0; i < 26; i++) {
    const d = new THREE.Mesh(drop, dropMat);
    d.position.set(-0.9 + ((i * 0.618) % 1) * 1.8, -0.9 + ((i * 0.41) % 1) * 1.8, -0.2);
    d.userData.speed = 1.6 + (i % 5) * 0.2;
    rain.add(d);
  }
  g.add(rain);
  // 窗簾
  const cloth = mat(C.rose), top = wh / 2 + 0.22;
  add(g, tube(0.035, 0.035, ww + 1), mat(C.butter), [0, top, 0.32], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) {
    add(g, ball(0.075), mat(C.butter), [s * (ww / 2 + 0.52), top, 0.32]);
    for (let i = 0; i < 4; i++)
      add(g, new THREE.CapsuleGeometry(0.075, wh + 0.05, 6, 14), cloth,
        [s * (ww / 2 + 0.38 - i * 0.12), 0.08, 0.3 + (i % 2) * 0.05]);
  }
  return { sky, clouds, cloudMat, nightMat, rain };
}

function bookshelf(scene) {
  const g = group(scene, 'shelf', -1.95, 0, -3.55);
  const wood = mat(C.cream), W = 1.9, H = 3.05;
  add(g, box(W, H, 0.08), mat(C.blush), [0, H / 2, -0.3]);
  for (const s of [-1, 1]) add(g, box(0.1, H, 0.7), wood, [s * W / 2, H / 2, 0]);
  for (let i = 0; i < 5; i++) add(g, box(W, 0.09, 0.7), wood, [0, 0.12 + i * 0.73, 0]);
  let k = 0;
  for (let row = 0; row < 4; row++) {
    let x = -W / 2 + 0.12;
    const end = W / 2 - (row === 1 ? 0.75 : row === 2 ? 0.55 : 0.2);
    while (x < end) {
      const t = 0.09 + ((k * 7) % 5) * 0.014, h = 0.42 + ((k * 3) % 5) * 0.035;
      const b = add(g, box(t, h, 0.42, 0.018), mat(BOOKS[(k * 5 + row) % BOOKS.length]),
        [x + t / 2, 0.17 + row * 0.73 + h / 2, 0.06]);
      if (k % 9 === 8) { b.rotation.z = -0.16; x += 0.06; }
      add(b, box(t + 0.004, 0.03, 0.425, 0.002), mat(C.trim), [0, h * 0.28, 0]);
      x += t + 0.012;
      k++;
    }
  }
  // 小擺飾
  add(g, tube(0.13, 0.1, 0.18), mat(C.rose), [0.6, 0.99, 0.1]);
  for (let i = 0; i < 5; i++)
    add(g, ball(0.09), mat(C.leaf), [0.6 + Math.cos(i * 1.26) * 0.09, 1.14 + (i % 2) * 0.05, 0.1 + Math.sin(i * 1.26) * 0.09]);
  add(g, ball(0.15), mat(C.butter), [0.66, 1.78, 0.1]);
  add(g, box(0.5, 0.07, 0.34, 0.02), mat(C.sage), [-0.5, 3.13, 0]);
  add(g, box(0.42, 0.07, 0.3, 0.02), mat(C.rose), [-0.48, 3.2, 0], [0, 0.2, 0]);
  return g;
}

function armchair(scene) {
  const g = group(scene, 'read', -2.95, 0, -0.95, Math.PI / 4);
  const m = mat(C.rose), soft = mat(0xf59bad);
  add(g, box(1.6, 0.42, 1.35, 0.18), m, [0, 0.38, 0]);
  add(g, box(1.6, 1.5, 0.42, 0.21), m, [0, 0.98, -0.55]);
  add(g, box(1.12, 0.24, 1.05, 0.11), soft, [0, 0.65, 0.12]);
  for (const s of [-1, 1]) {
    add(g, box(0.34, 0.75, 1.3, 0.17), m, [s * 0.74, 0.66, 0.02]);
    for (const z of [-0.45, 0.45]) add(g, tube(0.07, 0.05, 0.2), mat(C.woodDark), [s * 0.6, 0.1, z]);
  }
  add(g, box(0.62, 0.55, 0.2, 0.1), mat(C.butter), [0.3, 1.02, -0.3], [-0.2, 0, 0.15]);
  return g;
}

function floorLamp(scene) {
  const g = group(scene, 'light', -3.45, 0, -2.45);
  add(g, tube(0.32, 0.36, 0.08), mat(C.cream), [0, 0.04, 0]);
  add(g, tube(0.035, 0.035, 2.45), mat(C.butter), [0, 1.25, 0]);
  const shade = mat(0xffe9cf, { emissive: 0xffb765, emissiveIntensity: 0, side: THREE.DoubleSide });
  add(g, new THREE.CylinderGeometry(0.3, 0.5, 0.58, 40, 1, true), shade, [0, 2.6, 0]).castShadow = false;
  add(g, new THREE.TorusGeometry(0.5, 0.025, 10, 48), mat(C.rose), [0, 2.31, 0], [Math.PI / 2, 0, 0]);
  const bulb = new THREE.PointLight(0xffb974, 0, 9, 1.5);
  bulb.position.set(0.25, 2.3, 0.3);
  g.add(bulb);
  return { shade, bulb };
}

function bed(scene) {
  const g = group(scene, 'nap', 2.8, 0, -2.35);
  const wood = mat(C.cream);
  add(g, box(2.2, 0.38, 3.1, 0.12), wood, [0, 0.3, 0]);
  add(g, box(2.2, 1.55, 0.2, 0.1), wood, [0, 0.8, -1.5]);
  add(g, box(2.2, 0.75, 0.18, 0.09), wood, [0, 0.42, 1.5]);
  add(g, box(2, 0.34, 2.85, 0.14), mat(0xfffaf5), [0, 0.57, 0]);
  add(g, box(1.35, 0.26, 0.9, 0.13), mat(C.blush), [0, 0.82, -0.9], [0.12, 0, 0]);
  add(g, box(2.1, 0.3, 1.75, 0.14), mat(C.rose), [0, 0.64, 0.5]);
  add(g, box(2.13, 0.33, 0.34, 0.14), mat(C.cream), [0, 0.65, -0.35]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    add(g, ball(0.055), mat(C.cream), [-0.75 + i * 0.5, 0.79, 0.15 + j * 0.42], [0, 0, 0], [1, 0.3, 1]);
  const bump = add(g, ball(1), mat(C.rose), [0, 0.7, 0.68], [0, 0, 0], [0.76, 0.01, 0.78]);
  return bump;
}

function radio(scene) {
  const g = group(scene, 'sound', 0.35, 0, -3.6);
  add(g, box(1.35, 0.72, 0.6, 0.09), mat(C.cream), [0, 0.5, 0]);
  for (const s of [-1, 1]) {
    add(g, tube(0.05, 0.035, 0.18), mat(C.woodDark), [s * 0.52, 0.09, 0]);
    add(g, box(0.58, 0.5, 0.05, 0.05), mat(C.blush), [s * 0.31, 0.5, 0.3]);
    add(g, ball(0.045), mat(C.butter), [s * 0.09, 0.5, 0.35]);
  }
  add(g, box(0.82, 0.48, 0.34, 0.14), mat(C.sage), [-0.12, 1.1, 0]);
  add(g, tube(0.15, 0.15, 0.03), mat(C.cream), [-0.3, 1.1, 0.18], [Math.PI / 2, 0, 0]);
  add(g, box(0.28, 0.12, 0.03, 0.01), mat(C.cream), [0.06, 1.17, 0.17]);
  for (const x of [0, 0.13]) add(g, tube(0.035, 0.035, 0.05), mat(C.butter), [x, 1.0, 0.18], [Math.PI / 2, 0, 0]);
  add(g, tube(0.012, 0.012, 0.5), mat(C.butter), [0.22, 1.5, -0.05], [0, 0, -0.35]);
  // 收音機開著時飄出的音符
  const notes = [0, 1, 2].map((i) => {
    const n = new THREE.Group(), m = mat([C.berry, C.butter, C.lilac][i]);
    add(n, ball(0.06), m, [0, 0, 0], [0, 0, 0.4], [1.2, 0.85, 0.8]);
    add(n, tube(0.012, 0.012, 0.22, 8), m, [0.06, 0.11, 0]);
    add(n, box(0.09, 0.035, 0.02, 0.01), m, [0.1, 0.21, 0], [0, 0, -0.4]);
    g.add(n);
    return n;
  });
  return notes;
}

function teaCorner(scene) {
  const g = group(scene, 'tea', -2.05, 0, 2.55);
  add(g, tube(0.72, 0.72, 0.1, 48), mat(C.cream), [0, 0.52, 0]);
  add(g, tube(0.12, 0.3, 0.48), mat(C.wood), [0, 0.24, 0]);
  // 茶壺
  const pot = mat(C.blush);
  add(g, ball(0.2), pot, [0.3, 0.74, -0.2], [0, 0, 0], [1, 0.85, 1]);
  add(g, ball(0.045), mat(C.butter), [0.3, 0.94, -0.2]);
  add(g, new THREE.TorusGeometry(0.1, 0.025, 10, 24), pot, [0.3, 0.75, -0.42], [0, Math.PI / 2, 0]);
  add(g, tube(0.025, 0.05, 0.22), pot, [0.3, 0.78, 0.02], [0.8, 0, 0]);
  // 草莓蛋糕
  add(g, tube(0.24, 0.2, 0.035), mat(0xffffff), [-0.22, 0.59, 0.3]);
  add(g, tube(0.15, 0.15, 0.09), mat(C.butter), [-0.22, 0.65, 0.3]);
  add(g, tube(0.155, 0.155, 0.06), mat(0xfffaf5), [-0.22, 0.72, 0.3]);
  add(g, new THREE.ConeGeometry(0.06, 0.11, 20), mat(0xe04f64), [-0.22, 0.8, 0.3]);
  const pouf = group(scene, 'tea', -3.05, 0, 1.55);
  add(pouf, tube(0.52, 0.52, 0.4, 40), mat(C.lilac), [0, 0.22, 0]);
  add(pouf, ball(0.52), mat(C.lilac), [0, 0.4, 0], [0, 0, 0], [1, 0.22, 1]);
  add(pouf, new THREE.TorusGeometry(0.52, 0.035, 10, 48), mat(C.cream), [0, 0.38, 0], [Math.PI / 2, 0, 0]);
}

function decor(scene) {
  const rug = group(scene, 'stretch', 0.7, 0, 1);
  [[1.75, C.blush], [1.5, C.cream], [1.2, 0xf59bad], [0.5, C.cream]].forEach(([r, c], i) => {
    add(rug, tube(r, r, 0.03, 64), mat(c, { roughness: 1 }), [0, 0.015 + i * 0.008, 0]).castShadow = false;
  });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    add(rug, ball(0.09), mat(C.blush), [Math.cos(a) * 1.76, 0.03, Math.sin(a) * 1.76], [0, 0, 0], [1, 0.45, 1]);
  }
  // 盆栽
  const plant = group(scene, '', -3.3, 0, 3.3);
  add(plant, tube(0.32, 0.24, 0.5), mat(C.cream), [0, 0.25, 0]);
  add(plant, tube(0.28, 0.28, 0.02), mat(C.woodDark), [0, 0.5, 0]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, t = 0.3 + (i % 3) * 0.22, stem = new THREE.Group();
    stem.position.y = 0.5;
    stem.rotation.set(0, a, 0);
    const lean = new THREE.Group();
    lean.rotation.z = -t;
    stem.add(lean);
    const h = 0.75 + (i % 4) * 0.13;
    add(lean, tube(0.015, 0.02, h, 8), mat(C.leaf), [0, h / 2, 0]);
    add(lean, ball(0.17), mat(i % 2 ? C.leaf : C.sage), [0, h + 0.1, 0], [0, 0, 0], [0.75, 1.25, 0.22]);
    plant.add(stem);
  }
  // 地上的書堆
  const pile = group(scene, 'shelf', 3.2, 0, 2.75, 0.4);
  [[0.8, C.lilac, 0], [0.72, C.butter, 0.25], [0.66, C.rose, -0.12], [0.56, C.sage, 0.3]].forEach(([w, c, r], i) => {
    const b = new THREE.Group();
    b.position.y = 0.08 + i * 0.145;
    b.rotation.y = r;
    add(b, box(w, 0.13, w * 0.72, 0.03), mat(c));
    add(b, box(w * 0.93, 0.09, w * 0.7, 0.01), mat(C.trim), [0.05, 0, 0.02]);
    pile.add(b);
  });
  // 左牆的畫：小山與太陽、一片葉子
  const frame = (z, y, w, h, bg, draw) => {
    const f = group(scene, '', -3.95, y, z, Math.PI / 2);
    add(f, box(w, h, 0.08, 0.03), mat(C.trim));
    add(f, new THREE.PlaneGeometry(w - 0.16, h - 0.16), mat(bg), [0, 0, 0.043]);
    draw(f);
  };
  const disc = (r, a = 0, l = Math.PI * 2) => new THREE.CircleGeometry(r, 32, a, l);
  frame(1.55, 3.1, 1.3, 1, 0xffe9d6, (f) => {
    add(f, disc(0.14), mat(C.rose), [0.25, 0.16, 0.047]);
    add(f, disc(0.34, 0, Math.PI), mat(C.sage), [-0.2, -0.42, 0.049]);
    add(f, disc(0.25, 0, Math.PI), mat(C.lilac), [0.28, -0.42, 0.051]);
  });
  frame(2.85, 2.8, 0.75, 0.95, 0xdfeadb, (f) => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
      add(f, disc(0.1), mat(C.leaf), [s * 0.1, -0.12 + i * 0.16, 0.048], [0, 0, s * -0.6], [1, 0.5, 1]);
    add(f, new THREE.PlaneGeometry(0.02, 0.62), mat(C.leaf), [0, -0.02, 0.047]);
  });
  // 會走的時鐘
  const clock = group(scene, '', -3.92, 3.35, -0.95, Math.PI / 2);
  add(clock, tube(0.5, 0.5, 0.12, 48), mat(C.rose), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(clock, tube(0.41, 0.41, 0.02, 48), mat(0xfffaf5), [0, 0, 0.065], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(clock, ball(i % 3 ? 0.014 : 0.026), mat(C.berry), [Math.sin(a) * 0.34, Math.cos(a) * 0.34, 0.08]);
  }
  const hand = (l, w) => {
    const h = new THREE.Group();
    add(h, box(w, l, 0.02, 0.008), mat(0x6d3b4b), [0, l / 2 - 0.03, 0]);
    h.position.z = 0.09;
    clock.add(h);
    return h;
  };
  const hands = [hand(0.21, 0.045), hand(0.31, 0.03)];
  // 後牆的串燈
  const bulbs = mat(0xffe2a8, { emissive: 0xffb84d, emissiveIntensity: 0 });
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    pts.push(new THREE.Vector3(-3.9 + t * 7.8, 4.6 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.3, -3.92));
  }
  add(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.012, 6), mat(C.cream));
  pts.forEach((p, i) => { if (i % 3 === 1) add(scene, ball(0.055), bulbs, [p.x, p.y - 0.06, p.z]).castShadow = false; });
  return { hands, bulbs };
}

export function createRoom(scene) {
  const opening = shell(scene);
  const view = windowUnit(scene, opening);
  bookshelf(scene);
  armchair(scene);
  const lamp = floorLamp(scene);
  const bump = bed(scene);
  const notes = radio(scene);
  teaCorner(scene);
  const { hands, bulbs } = decor(scene);
  return { view, lamp, bump, notes, hands, bulbs };
}
