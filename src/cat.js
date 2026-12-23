// 奶霜：原創角色。異色瞳、折一隻耳朵、藕紫色耳尖與尾巴，戴金框眼鏡的白貓。
import * as THREE from 'three';
import { mat, add, box, ball, tube } from './room.js';

const { damp } = THREE.MathUtils;

// 每個活動的位置：approach 是走到的地點，seat 是實際待著的地點。
const SPOTS = {
  read: { approach: [-1.75, -0.05], seat: [-2.8, 0.77, -0.8], yaw: Math.PI / 4 },
  tea: { approach: [-2.0, 1.25], seat: [-3.02, 0.5, 1.58], yaw: Math.PI / 4 },
  shelf: { approach: [-1.5, -2.45], seat: [-1.5, 0, -2.45], yaw: Math.PI * 0.86 },
  nap: { approach: [1.05, -1.0], seat: [2.8, 1.0, -2.0], yaw: 0 },
  stretch: { approach: [0.7, 1], seat: [0.7, 0.04, 1], yaw: Math.PI / 4 },
};
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Cat {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.name = 'cat';
    this.root.scale.setScalar(1.15);
    scene.add(this.root);
    this.build();
    this.steps = [];
    this.spot = 'read';
    this.target = 'read';
    this.walk = 0;
    this.t = 0;
    this.blinkAt = 2;
    this.flipAt = 5;
    this.flip = 1;
    this.joy = 0;
    this.lie = 0;
    this.pose = { lean: 0, hx: 0, hy: 0, hz: 0, lx: 0, lz: 0, rx: 0, rz: 0, lid: 1, up: 0 };
    this.place('read');
  }

  build() {
    const fur = mat(0xffffff), cream = mat(0xfff3ea), tip = mat(0xb9a6cf), pink = mat(0xf7a8b8),
      ink = mat(0x4a3346, { roughness: 0.35 }), rim = mat(0xd9a441, { roughness: 0.35, metalness: 0.2 }),
      scarf = mat(0x7fae9a);
    this.tilt = new THREE.Group();
    this.root.add(this.tilt);
    this.body = new THREE.Group();
    this.tilt.add(this.body);
    add(this.body, ball(0.4), fur, [0, 0.44, 0], [0, 0, 0], [1, 1.08, 0.88]);
    add(this.body, ball(0.3), cream, [0, 0.4, 0.13], [0, 0, 0], [0.9, 1, 0.8]);
    // 圍巾與小鈴鐺
    add(this.body, new THREE.TorusGeometry(0.29, 0.08, 14, 40), scarf, [0, 0.77, 0.02], [Math.PI / 2, 0, 0]);
    add(this.body, box(0.14, 0.3, 0.06, 0.03), scarf, [0.23, 0.62, 0.3], [-0.12, 0.45, 0.15]);
    add(this.body, ball(0.06), rim, [0, 0.7, 0.37]);
    // 蓬鬆的尾巴，末端是藕紫色
    this.tail = new THREE.Group();
    this.tail.position.set(0.14, 0.24, -0.28);
    [[0, 0, 0.1], [0.1, 0.03, 0.12], [0.2, 0.1, 0.135], [0.28, 0.21, 0.145], [0.31, 0.34, 0.14], [0.29, 0.46, 0.115], [0.25, 0.55, 0.075]]
      .forEach(([x, y, r], i) => add(this.tail, ball(r), i > 4 ? tip : fur, [x, y, -0.04]));
    this.body.add(this.tail);

    this.head = new THREE.Group();
    this.head.position.y = 0.8;
    this.body.add(this.head);
    add(this.head, ball(0.48), fur, [0, 0.31, 0], [0, 0, 0], [1.1, 0.88, 0.92]);
    add(this.head, ball(0.17), cream, [0, 0.16, 0.34], [0, 0, 0], [1.25, 0.72, 0.8]);
    this.glasses = new THREE.Group();
    this.head.add(this.glasses);
    this.eyes = [];
    for (const s of [-1, 1]) {
      // 臉頰的蓬毛
      for (const [y, r] of [[0.2, -0.25], [0.1, -0.6]])
        add(this.head, new THREE.ConeGeometry(0.075, 0.2, 16), fur, [s * 0.5, y, 0.05], [0, 0, s * (r - Math.PI / 2)]);
      // 異色瞳：一藍一琥珀
      const eye = new THREE.Group();
      eye.position.set(s * 0.2, 0.33, 0.395);
      eye.rotation.y = s * 0.3;
      add(eye, ball(0.092), ink, [0, 0, 0], [0, 0, 0], [1, 1.12, 0.45]);
      add(eye, ball(0.078), mat(s < 0 ? 0x6fb4dc : 0xeaa94a, { roughness: 0.4 }), [0, -0.004, 0.012], [0, 0, 0], [1, 1.1, 0.45]);
      add(eye, ball(0.043), ink, [0, 0, 0.034], [0, 0, 0], [0.85, 1.3, 0.4]);
      add(eye, ball(0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.03, 0.04, 0.047]);
      this.head.add(eye);
      this.eyes.push(eye);
      add(this.glasses, new THREE.TorusGeometry(0.155, 0.013, 10, 40), rim, [s * 0.2, 0.32, 0.47], [0, s * 0.2, 0]);
      for (const y of [0, 0.06])
        add(this.head, tube(0.005, 0.005, 0.2, 6), tip, [s * 0.44, 0.13 + y, 0.32], [0, s * 0.5, Math.PI / 2 + s * (y * 4 - 0.12)]);
    }
    add(this.glasses, tube(0.011, 0.011, 0.1, 10), rim, [0, 0.35, 0.49], [0, 0, Math.PI / 2]);
    add(this.head, ball(0.036), pink, [0, 0.21, 0.475], [0, 0, 0], [1.25, 0.8, 0.6]);
    for (const s of [-1, 1])
      add(this.head, new THREE.TorusGeometry(0.035, 0.008, 8, 20, Math.PI), ink, [s * 0.035, 0.165, 0.475], [0.15, 0, Math.PI]);
    // 左耳豎起、右耳折下，耳尖藕紫色
    const ear = (s, folded) => {
      const e = new THREE.Group();
      e.position.set(s * 0.32, 0.6, 0);
      e.rotation.z = -s * 0.38;
      add(e, new THREE.CylinderGeometry(0.075, 0.19, 0.2, 28), fur, [0, 0.07, 0], [0, 0, 0], [1, 1, 0.6]);
      if (folded) add(e, new THREE.ConeGeometry(0.14, 0.22, 28), tip, [0, 0.1, 0.13], [2.5, 0, 0], [1, 1, 0.45]);
      else {
        add(e, new THREE.ConeGeometry(0.077, 0.15, 28), tip, [0, 0.245, 0], [0, 0, 0], [1, 1, 0.6]);
        add(e, new THREE.ConeGeometry(0.095, 0.2, 24), pink, [0, 0.08, 0.075], [-0.25, 0, 0], [1, 1, 0.4]);
      }
      this.head.add(e);
    };
    ear(-1, false);
    ear(1, true);

    this.arms = [-1, 1].map((s) => {
      const arm = new THREE.Group();
      arm.position.set(s * 0.33, 0.64, 0.06);
      add(arm, new THREE.CapsuleGeometry(0.088, 0.24, 8, 18), fur, [s * 0.02, -0.17, 0]);
      add(arm, ball(0.095), tip, [s * 0.02, -0.33, 0]);
      this.body.add(arm);
      return arm;
    });
    this.feet = [-1, 1].map((s) => {
      const f = new THREE.Group();
      f.position.set(s * 0.18, 0.05, 0.12);
      add(f, ball(0.125), fur, [0, 0.04, 0.1], [0, 0, 0], [0.95, 0.75, 1.3]);
      this.tilt.add(f);
      return f;
    });

    // 攤開的書：原點是書脊，頁面朝向角色
    this.book = new THREE.Group();
    this.book.position.set(0, 0.42, 0.62);
    this.book.rotation.x = -0.95;
    const paper = mat(0xfffbf3, { side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const half = new THREE.Group();
      half.rotation.y = s * 0.2;
      add(half, box(0.36, 0.5, 0.03, 0.012), mat(0xc4b0e0), [s * 0.18, 0, 0]);
      add(half, box(0.33, 0.45, 0.05, 0.012), paper, [s * 0.172, 0, -0.03]);
      this.book.add(half);
    }
    add(this.book, ball(0.07), mat(0xffd98a), [0.19, 0, 0.055], [0, 0.2, 0], [1, 1, 0.15]);
    this.page = new THREE.Group();
    add(this.page, new THREE.PlaneGeometry(0.32, 0.44), paper, [0.16, 0, 0]);
    this.page.position.z = -0.065;
    this.book.add(this.page);
    this.body.add(this.book);

    this.cup = new THREE.Group();
    this.cup.position.set(0, 0.52, 0.56);
    add(this.cup, tube(0.12, 0.09, 0.17), mat(0xffffff), [0, 0, 0]);
    add(this.cup, tube(0.1, 0.1, 0.01), mat(0xb5714b), [0, 0.085, 0]);
    this.steam = [0, 1, 2].map(() => {
      const p = new THREE.Mesh(ball(0.035), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      this.cup.add(p);
      return p;
    });
    this.body.add(this.cup);
  }

  place(name) {
    const s = SPOTS[name];
    this.root.position.set(...s.seat);
    this.root.rotation.y = s.yaw;
    this.spot = this.target = name;
    this.lie = name === 'nap' ? 1 : 0;
  }

  get moving() { return this.steps.length > 0; }

  go(name) {
    if (name === this.target) return;
    this.target = name;
    // 若正在跳上或跳下家具，先完成這一跳再改道
    const current = this.steps[0]?.hop ? [this.steps[0]] : [];
    const landing = current[0]?.lands;
    const at = current.length ? landing : this.spot;
    this.steps = current;
    if (at === name) return;
    if (at) this.steps.push(this.hop(SPOTS[at].approach, null));
    this.steps.push({ to: SPOTS[name].approach }, this.hop(null, name));
  }

  hop(approach, lands) {
    const s = lands && SPOTS[lands];
    return { hop: true, lands, end: s ? s.seat : [approach[0], 0, approach[1]], yaw: s?.yaw, p: 0 };
  }

  cheer() { this.joy = 1; }

  turnTo(yaw, dt, speed = 9) {
    this.root.rotation.y += angle(yaw - this.root.rotation.y) * (1 - Math.exp(-speed * dt));
  }

  update(dt, calm) {
    this.t += dt;
    const t = this.t, pos = this.root.position, step = this.steps[0];
    let walking = false, lie = 0;
    if (step?.hop) {
      if (!step.from) { step.from = pos.toArray(); this.spot = null; }
      const [a, b] = [step.from, step.end];
      const far = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      step.p = Math.min(1, step.p + dt / (far < 0.1 ? 0.12 : 0.6));
      const e = step.p * step.p * (3 - 2 * step.p);
      pos.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(step.p * Math.PI) * Math.min(0.55, far * 0.5),
        a[2] + (b[2] - a[2]) * e);
      if (step.yaw !== undefined) this.turnTo(step.yaw, dt);
      if (step.p === 1) { this.spot = step.lands; this.steps.shift(); }
    } else if (step) {
      const dx = step.to[0] - pos.x, dz = step.to[1] - pos.z, d = Math.hypot(dx, dz), move = dt * 1.5;
      walking = true;
      this.turnTo(Math.atan2(dx, dz), dt);
      if (d <= move) { pos.x = step.to[0]; pos.z = step.to[1]; this.steps.shift(); } else {
        pos.x += (dx / d) * move;
        pos.z += (dz / d) * move;
      }
    } else if (this.spot) {
      this.turnTo(SPOTS[this.spot].yaw, dt, 5);
      lie = this.spot === 'nap' ? 1 : 0;
    }
    this.lie = damp(this.lie, lie, 5, dt);
    this.tilt.rotation.x = -this.lie * Math.PI / 2;

    // 各活動的姿勢
    const act = this.moving ? '' : this.spot, breathe = Math.sin(t * 1.8);
    const g = { lean: 0, hx: 0, hy: 0, hz: breathe * 0.015, lx: 0, lz: 0.1, rx: 0, rz: 0.1, lid: 1, up: 0 };
    if (act === 'read') {
      Object.assign(g, { hx: 0.3, hy: Math.sin(t * 0.7) * 0.1, lx: -0.95, rx: -0.95, lz: -0.2, rz: -0.2 });
      if (t % 23 > 20.5) Object.assign(g, { hx: -0.05, hy: 0.15, hz: 0.12 }); // 偶爾抬頭看看你
    } else if (act === 'tea') {
      const sip = t % 7 > 4.6;
      Object.assign(g, { lx: sip ? -1.7 : -1.2, rx: sip ? -1.7 : -1.2, lz: -0.35, rz: -0.35, hx: sip ? -0.08 : 0.08, lid: sip ? 0.12 : 1, up: sip ? 1 : 0 });
    } else if (act === 'shelf') {
      Object.assign(g, { hx: -0.2, hy: Math.sin(t * 0.9) * 0.45, rx: -2.1 + Math.sin(t * 1.7) * 0.25 });
    } else if (act === 'nap') {
      Object.assign(g, { lid: 0.1, hz: 0.12 + breathe * 0.02 });
    } else if (act === 'stretch') {
      const s = Math.sin(t * 1.5);
      Object.assign(g, { lz: 1.9 + s * 0.35, rz: 1.9 + s * 0.35, lean: Math.sin(t * 0.75) * 0.22, hx: -0.15, lid: s > 0.4 ? 0.12 : 1 });
    } else if (walking) {
      Object.assign(g, { lz: 0.35, rz: 0.35 });
    }
    this.joy = Math.max(0, this.joy - dt / 1.1);
    if (this.joy && act !== 'nap') {
      const wave = Math.sin(t * 22) * 0.35;
      if (act !== 'read' && act !== 'tea') Object.assign(g, { lz: 1.4 + wave, rz: 1.4 + wave });
      Object.assign(g, { hx: -0.12, hz: Math.sin(t * 9) * 0.12, lid: 0.12 });
    }
    if (t > this.blinkAt) { g.lid = 0.05; if (t > this.blinkAt + 0.13) this.blinkAt = t + 2 + Math.random() * 4; }

    const p = this.pose;
    for (const k in g) p[k] = damp(p[k], g[k], k === 'lid' ? 28 : 7, dt);
    if (walking) this.walk += dt * 11;
    const swing = walking ? Math.sin(this.walk) : 0, bob = calm ? 0 : 1;
    this.body.position.y = (Math.abs(swing) * 0.05 + (this.joy && act !== 'nap' ? Math.abs(Math.sin(t * 9)) * 0.07 : 0)) * bob;
    this.body.scale.set(1 - breathe * 0.006, 1 + breathe * 0.01, 1 - breathe * 0.006);
    this.body.rotation.z = p.lean + swing * 0.07 * bob;
    this.feet.forEach((f, i) => {
      const s = i ? -swing : swing;
      f.position.y = 0.05 + Math.max(0, s) * 0.1;
      f.position.z = 0.12 + s * 0.08;
    });
    this.head.rotation.set(p.hx, p.hy, p.hz);
    this.arms[0].rotation.set(p.lx, 0, -p.lz);
    this.arms[1].rotation.set(p.rx, 0, p.rz);
    this.tail.rotation.set(0, Math.sin(t * 1.1) * 0.16, Math.sin(t * 1.6) * 0.1);
    this.eyes.forEach((e) => {
      e.scale.y = Math.max(0.1, p.lid);
      e.children.forEach((c, i) => { if (i) c.visible = p.lid > 0.3; }); // 閉眼時只留一條深色弧線
    });

    this.glasses.visible = act !== 'nap'; // 睡覺時拿下眼鏡
    this.book.visible = act === 'read';
    this.cup.visible = act === 'tea';
    if (act === 'read') {
      if (t > this.flipAt) { this.flip = 0; this.flipAt = t + 9 + Math.random() * 8; }
      this.flip = Math.min(1, this.flip + dt / 0.9);
      this.page.visible = this.flip < 1;
      this.page.rotation.y = 0.2 + this.flip * (Math.PI - 0.4);
    }
    if (act === 'tea') {
      this.cup.position.y = 0.52 + p.up * 0.26;
      this.cup.rotation.x = -p.up * 0.35;
      this.steam.forEach((s, i) => {
        const k = (t * 0.4 + i / 3) % 1;
        s.position.set(Math.sin(t * 2 + i * 2) * 0.03, 0.12 + k * 0.38, 0);
        s.scale.setScalar(0.5 + k);
        s.material.opacity = (1 - k) * 0.5;
      });
    }
  }
}
