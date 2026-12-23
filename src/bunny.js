// 泡芙：原創角色。頭上長著小幼苗、有一雙豆豆眼、穿奶油黃吊帶褲的白兔。
import * as THREE from 'three';
import { mat, add, box, ball, tube } from './room.js';

const { damp } = THREE.MathUtils;

// 每個活動的位置：approach 是走到的地點，seat 是實際待著的地點。
const SPOTS = {
  read: { approach: [-1.75, -0.05], seat: [-2.8, 0.77, -0.8], yaw: Math.PI / 4 },
  tea: { approach: [-2.0, 1.25], seat: [-3.02, 0.5, 1.58], yaw: Math.PI / 4 },
  shelf: { approach: [-1.5, -2.45], seat: [-1.5, 0, -2.45], yaw: Math.PI * 0.86 },
  nap: { approach: [1.05, -1.0], seat: [2.8, 1.17, -1.4], yaw: 0 },
  stretch: { approach: [0.7, 1], seat: [0.7, 0.04, 1], yaw: Math.PI / 4 },
};
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Bunny {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.name = 'bunny';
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
    const fur = mat(0xffffff), pink = mat(0xf59aa9),
      ink = mat(0x5a3a32, { roughness: 0.5 }), bean = mat(0x54342b, { roughness: 0.45 }), denim = mat(0xffcf6e), button = mat(0xe9768f), leaf = mat(0x7fb08a);
    this.tilt = new THREE.Group();
    this.root.add(this.tilt);
    this.body = new THREE.Group();
    this.tilt.add(this.body);
    // 小小的身體
    add(this.body, ball(0.29), fur, [0, 0.29, 0], [0, 0, 0], [1, 0.92, 0.9]);
    add(this.body, ball(0.23), fur, [0, 0.46, 0], [0, 0, 0], [1, 1, 0.9]);
    // 奶油黃吊帶褲
    add(this.body, new THREE.SphereGeometry(0.303, 40, 24, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      mat(0xffcf6e, { side: THREE.DoubleSide }), [0, 0.3, 0], [0, 0, 0], [1, 0.92, 0.91]);
    add(this.body, new THREE.TorusGeometry(0.299, 0.017, 10, 56), denim, [0, 0.3, 0], [Math.PI / 2, 0, 0], [1.01, 0.92, 1]);
    add(this.body, box(0.25, 0.18, 0.05, 0.024), denim, [0, 0.39, 0.245], [-0.28, 0, 0]);
    add(this.body, box(0.12, 0.07, 0.02, 0.01), mat(0xf5b94e), [0, 0.38, 0.277], [-0.28, 0, 0]);
    for (const s of [-1, 1]) {
      add(this.body, new THREE.TorusGeometry(0.215, 0.02, 8, 32, Math.PI), denim, [s * 0.11, 0.43, 0], [0, Math.PI / 2, 0]);
      add(this.body, ball(0.025), button, [s * 0.1, 0.455, 0.235], [0, 0, 0], [1, 1, 0.6]);
    }
    // 白色毛球尾巴
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.26, -0.29);
    add(this.tail, ball(0.085), fur);
    for (let i = 0; i < 6; i++)
      add(this.tail, ball(0.04), fur, [Math.cos(i * 1.05) * 0.06, Math.sin(i * 1.05) * 0.06, -0.03]);
    this.body.add(this.tail);

    // 橫向橢圓的大頭；face() 把五官貼在橢圓表面
    this.head = new THREE.Group();
    this.head.position.y = 0.58;
    this.body.add(this.head);
    const [W, H, D] = [0.65, 0.45, 0.5], Y = 0.37;
    add(this.head, new THREE.SphereGeometry(1, 56, 40), fur, [0, Y, 0], [0, 0, 0], [W, H, D]);
    const face = (x, y, out = 0) => {
      const z = D * Math.sqrt(1 - (x / W) ** 2 - (y / H) ** 2);
      const n = new THREE.Vector3(x / W ** 2, y / H ** 2, z / D ** 2).normalize();
      const g = new THREE.Group();
      g.position.set(x, Y + y, z).addScaledVector(n, out);
      g.rotation.set(-Math.asin(n.y), Math.atan2(n.x, n.z), 0, 'YXZ');
      this.head.add(g);
      return g;
    };
    this.eyes = [];
    for (const s of [-1, 1]) {
      add(face(s * 0.4, -0.1), ball(0.08), mat(0xffcdd3), [0, 0, 0], [0, 0, 0], [1.2, 0.7, 0.16]).castShadow = false;
      // 豆豆眼：深暖棕色，帶一點小反光
      const socket = face(s * 0.19, 0.02);
      const eye = new THREE.Group();
      add(eye, ball(0.05), bean, [0, 0, 0], [0, 0, 0], [1, 1.15, 0.45]).castShadow = false;
      add(eye, ball(0.014), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.016, 0.022, 0.019]).castShadow = false;
      socket.add(eye);
      this.eyes.push(eye);
    }
    add(face(0, -0.06), ball(0.032), pink, [0, 0, 0.008], [0, 0, 0], [1.3, 0.85, 0.7]);
    const mouth = face(0, -0.115, 0.004);
    for (const s of [-1, 1])
      add(mouth, new THREE.TorusGeometry(0.042, 0.009, 8, 20, Math.PI * 0.85), ink, [s * 0.042, 0, 0], [0, 0, Math.PI * (s < 0 ? 1 : 1.15)]);
    // 頭上的小幼苗
    add(this.head, tube(0.011, 0.014, 0.11, 8), leaf, [0, Y + H + 0.03, 0]);
    for (const s of [-1, 1]) add(this.head, ball(0.065), leaf, [s * 0.06, Y + H + 0.09, 0], [0, 0, s * 0.45], [1.1, 0.5, 0.4]);

    // 全白的長耳朵：一隻直立、一隻中途折下
    this.ears = [-1, 1].map((s) => {
      const ear = new THREE.Group();
      ear.position.set(s * 0.27, 0.7, -0.03);
      this.head.add(ear);
      const seg = (parent, len) =>
        add(parent, new THREE.CapsuleGeometry(0.105, len, 8, 24), fur, [0, len / 2, 0], [0, 0, 0], [1, 1, 0.6]);
      seg(ear, s > 0 ? 0.3 : 0.5);
      if (s > 0) {
        const end = new THREE.Group();
        end.position.y = 0.3;
        end.rotation.set(0.3, 0, -2.0);
        ear.add(end);
        seg(end, 0.22);
      }
      return ear;
    });

    this.arms = [-1, 1].map((s) => {
      const arm = new THREE.Group();
      arm.position.set(s * 0.22, 0.48, 0.05);
      add(arm, new THREE.CapsuleGeometry(0.066, 0.16, 8, 18), fur, [s * 0.04, -0.11, 0.01]);
      this.body.add(arm);
      return arm;
    });
    this.feet = [-1, 1].map((s) => {
      const f = new THREE.Group();
      f.position.set(s * 0.13, 0.05, 0.08);
      add(f, ball(0.09), fur, [0, 0.02, 0.08], [0, s * 0.18, 0], [0.92, 0.75, 1.5]);
      this.tilt.add(f);
      return f;
    });

    // 攤開的書：原點是書脊，頁面朝向角色
    this.book = new THREE.Group();
    this.book.position.set(0, 0.3, 0.5);
    this.book.scale.setScalar(0.82);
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
    this.cup.position.set(0, 0.36, 0.4);
    this.cup.scale.setScalar(0.85);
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
      Object.assign(g, { lz: 1.4 + s * 0.25, rz: 1.4 + s * 0.25, lean: Math.sin(t * 0.75) * 0.22, hx: -0.15, lid: s > 0.4 ? 0.12 : 1 });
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
      f.position.z = 0.08 + s * 0.08;
    });
    this.head.rotation.set(p.hx, p.hy, p.hz);
    this.arms[0].rotation.set(p.lx, 0, -p.lz);
    this.arms[1].rotation.set(p.rx, 0, p.rz);
    this.tail.scale.setScalar(1 + Math.max(0, Math.sin(t * 5)) * 0.06);
    // 耳朵跟著動作晃，開心時會拍動
    const flop = this.joy && act !== 'nap' ? Math.sin(t * 20) * 0.3 : Math.sin(t * 1.3) * 0.05 + Math.abs(swing) * 0.12 * bob;
    this.ears[0].rotation.set(-0.08 - Math.abs(swing) * 0.12, 0, 0.14 + flop);
    this.ears[1].rotation.set(-0.05, 0, -0.2 - flop);
    this.eyes.forEach((e) => {
      e.scale.y = Math.max(0.1, p.lid);
      const open = p.lid > 0.3;
      e.children.forEach((c, i) => { if (i) c.visible = open; });
    });

    this.book.visible = act === 'read';
    this.cup.visible = act === 'tea';
    if (act === 'read') {
      if (t > this.flipAt) { this.flip = 0; this.flipAt = t + 9 + Math.random() * 8; }
      this.flip = Math.min(1, this.flip + dt / 0.9);
      this.page.visible = this.flip < 1;
      this.page.rotation.y = 0.2 + this.flip * (Math.PI - 0.4);
    }
    if (act === 'tea') {
      this.cup.position.y = 0.36 + p.up * 0.28;
      this.cup.position.z = 0.4 + p.up * 0.22;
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
