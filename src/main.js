import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRoom } from './room.js';
import { Bunny } from './bunny.js';
import { setSound, getSound, unlock, chime } from './sound.js';
import { state, save, remaining, readSeconds, startFocus, togglePause, stop, tick } from './timer.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const { damp } = THREE.MathUtils;

/* ---------- 場景 ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 1, 100);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, {
  enableDamping: true, enablePan: false, minPolarAngle: 0.55, maxPolarAngle: 1.42,
  minAzimuthAngle: 0.08, maxAzimuthAngle: Math.PI / 2 - 0.08, rotateSpeed: 0.7,
});
controls.target.set(-0.1, 1.35, -0.1);

const ambient = new THREE.HemisphereLight(0xffffff, 0xffdede, 2);
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(5, 9, 6.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 25 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 5;
scene.add(ambient, sun);

const room = createRoom(scene);
const bunny = new Bunny(scene);

/* ---------- 光線 ---------- */
const LIGHTS = {
  day: { name: '日光', sky: 0xb9e2f6, amb: 0xffffff, ambI: 2.7, sun: 0xfff6ea, sunI: 2.0, lamp: 0, glow: 0.1, cloud: 1, night: 0 },
  dusk: { name: '黃昏', sky: 0xffb48f, amb: 0xffd2c4, ambI: 1.55, sun: 0xff9d62, sunI: 2.1, lamp: 7, glow: 0.7, cloud: 0.7, night: 0 },
  night: { name: '夜燈', sky: 0x343a72, amb: 0xa99be0, ambI: 1.5, sun: 0x9aa3ff, sunI: 0.45, lamp: 24, glow: 1.5, cloud: 0.1, night: 1 },
};
if (!LIGHTS[state.light]) {
  const h = new Date().getHours();
  state.light = h >= 6 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night';
}
const mix = { ...LIGHTS[state.light] };
for (const k of ['sky', 'amb', 'sun']) mix[k] = new THREE.Color(mix[k]);
const goal = new THREE.Color();
function updateLight(dt) {
  const to = LIGHTS[state.light], k = 1 - Math.exp(-3 * dt);
  for (const c of ['sky', 'amb', 'sun']) mix[c].lerp(goal.set(to[c]), k);
  for (const n of ['ambI', 'sunI', 'lamp', 'glow', 'cloud', 'night']) mix[n] = damp(mix[n], to[n], 3, dt);
  ambient.color.copy(mix.amb);
  ambient.intensity = mix.ambI;
  sun.color.copy(mix.sun);
  sun.intensity = mix.sunI;
  room.lamp.bulb.intensity = mix.lamp;
  room.lamp.shade.emissiveIntensity = room.bulbs.emissiveIntensity = mix.glow;
  room.view.sky.material.color.copy(mix.sky);
  room.view.cloudMat.opacity = mix.cloud;
  room.view.nightMat.opacity = mix.night;
}

/* ---------- 對話 ---------- */
const LINES = {
  read: ['這一頁很好看，你那邊呢？', '我陪你，慢慢讀就好。', '再翻一頁。'],
  tea: ['喝口茶，眼睛也休息一下。', '草莓要留到最後吃。'],
  shelf: ['下一本要讀哪本呢？', '找到想看的了嗎？'],
  nap: ['呼……再五分鐘……', '（睡得很熟）'],
  stretch: ['一起伸個懶腰！', '肩膀放鬆，深呼吸。'],
  walk: ['蹦、蹦、蹦，我過去囉。'],
};
let bubbleUntil = 0;
function say(text, seconds = 3.6) {
  $('bubble').textContent = text;
  $('bubble').classList.add('show');
  bubbleUntil = performance.now() + seconds * 1000;
}
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/* ---------- 活動 ---------- */
let auto = true, nextMove = 30;
function go(name, byUser) {
  bunny.go(name);
  if (byUser) {
    auto = false;
    // 專注時離開座位只是短暫休息，之後會自己回來讀書
    nextMove = 40;
  }
  render();
}
function resumeAuto() {
  auto = true;
  nextMove = 0;
}
function updateRoutine(dt) {
  if (bunny.moving) return;
  nextMove -= dt;
  if (nextMove > 0) return;
  if (state.phase === 'focus') {
    if (!state.left && bunny.target !== 'read') go('read');
    nextMove = 10;
  } else if (auto) {
    const rest = ['tea', 'stretch', 'shelf', 'nap'].filter((n) => n !== bunny.target);
    go(bunny.target === 'read' || (state.phase === 'break' && bunny.target !== 'stretch') ? pick(rest) : 'read');
    nextMove = bunny.target === 'read' ? 40 : 22;
  }
}

/* ---------- 介面 ---------- */
const SOUNDS = { off: '安靜', rain: '雨聲', music: '音樂盒' };
const pad = (n) => String(n).padStart(2, '0');
const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
function render() {
  const s = Math.ceil(remaining() / 1000), clock = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  const { phase, left } = state, idle = phase === 'idle';
  set('time', clock);
  set('status', idle ? '準備好就開始' : left ? '暫停中' : phase === 'focus' ? '一起看書中' : '休息一下');
  set('main', idle ? '開始看書' : left ? '繼續' : '暫停');
  $('stop').hidden = idle;
  set('stop', phase === 'break' ? '結束休息' : '結束');
  $('lengths').hidden = !idle;
  set('today', `今天讀了 ${Math.floor(readSeconds() / 60)} 分鐘`);
  document.title = idle ? '泡芙的陪讀小屋' : `${clock} ${phase === 'focus' ? '看書' : '休息'}｜泡芙的陪讀小屋`;
  document.documentElement.dataset.light = state.light;
  set('light', `燈光：${LIGHTS[state.light].name}`);
  set('sound', `聲音：${SOUNDS[getSound()]}`);
  document.querySelectorAll('[data-act]').forEach((b) =>
    b.setAttribute('aria-pressed', b.dataset.act === 'auto' ? auto : !auto && b.dataset.act === bunny.target));
}

const cycle = (keys, now) => keys[(keys.indexOf(now) + 1) % keys.length];
function nextLight() { state.light = cycle(Object.keys(LIGHTS), state.light); save(); render(); }
function nextSound() { setSound(cycle(Object.keys(SOUNDS), getSound())); render(); }

$('main').onclick = () => {
  unlock();
  if (state.phase === 'idle') {
    startFocus();
    auto = true;
    go('read');
    say(state.book ? `一起讀《${state.book}》吧。` : '那我們開始看書吧。');
  } else togglePause();
  render();
};
$('stop').onclick = () => {
  const wasFocus = state.phase === 'focus';
  stop();
  if (wasFocus) { bunny.cheer(); say('辛苦了，今天也有讀到書。'); }
  resumeAuto();
  nextMove = 12;
  render();
};
$('light').onclick = nextLight;
$('sound').onclick = nextSound;
$('book').value = state.book;
$('book').oninput = (e) => { state.book = e.target.value.trim(); save(); };
document.querySelectorAll('[name=len]').forEach((r) => {
  r.checked = +r.value === state.minutes;
  r.onchange = () => { state.minutes = +r.value; save(); render(); };
});
document.querySelectorAll('[data-act]').forEach((b) => {
  b.onclick = () => { if (b.dataset.act === 'auto') { resumeAuto(); render(); } else go(b.dataset.act, true); };
});

/* ---------- 點選家具與角色 ---------- */
const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
const ACTIONS = new Set(['bunny', 'read', 'tea', 'shelf', 'nap', 'stretch', 'light', 'sound']);
let bounce = null;
function hit(e) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(pointer, camera);
  const found = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh);
  for (let o = found?.object; o; o = o.parent) if (ACTIONS.has(o.name)) return o;
  return null;
}
let down = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary ? [e.clientX, e.clientY] : null; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return;
  down = null;
  const o = hit(e);
  if (!o) return;
  if (o.name === 'bunny') {
    bunny.cheer();
    say(pick(LINES[bunny.moving ? 'walk' : bunny.spot]));
    return;
  }
  bounce = { o, t: 0 };
  if (o.name === 'light') nextLight();
  else if (o.name === 'sound') nextSound();
  else go(o.name, true);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = hit(e) ? 'pointer' : 'grab';
});

/* ---------- 版面 ---------- */
function layout() {
  const w = innerWidth, h = innerHeight, panel = $('panel').getBoundingClientRect();
  const side = w > 860;
  // 房間置中在面板以外的空間
  const freeW = side ? panel.left : w, top = side ? 0 : 56, freeH = side ? h : panel.top - top;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, (w - freeW) / 2, h / 2 - (top + freeH / 2), w, h);
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fit = Math.max(5.6 / (tan * (freeH / h)), 6.25 / (tan * (freeW / h)));
  const dir = camera.position.clone().sub(controls.target);
  if (!layout.ready) { dir.set(1, 0.82, 1); layout.ready = true; }
  camera.position.copy(controls.target).addScaledVector(dir.normalize(), fit);
  camera.far = fit * 3;
  controls.minDistance = fit * 0.35;
  controls.maxDistance = fit * 1.25;
  camera.updateProjectionMatrix();
  controls.update();
}
addEventListener('resize', layout);

/* ---------- 主迴圈 ---------- */
const spot = new THREE.Vector3();
let last = performance.now(), second = 0;
function update(dt, now) {
  const done = tick();
  if (done) {
    chime();
    bunny.cheer();
    if (done === 'focus') { auto = true; nextMove = 1.5; say('時間到！起來動一動吧。', 8); } else say('休息好了，要再讀一會兒嗎？', 8);
    render();
  }
  if ((second += dt) > 0.25) { second = 0; render(); }
  updateRoutine(dt);
  bunny.update(dt, calm.matches);
  updateLight(dt);

  room.bump.scale.y = damp(room.bump.scale.y, 0.01 + bunny.lie * 0.82, 6, dt);
  const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60;
  room.hands[0].rotation.z = -((d.getHours() % 12) + m / 60) * Math.PI / 6;
  room.hands[1].rotation.z = -m * Math.PI / 30;
  const t = now / 1000;
  if (!calm.matches) room.view.clouds.forEach((c, i) => { c.position.x = ((t * 0.03 + i * 1.1) % 2.6) - 1.3; });
  room.view.rain.visible = getSound() === 'rain';
  if (room.view.rain.visible && !calm.matches) for (const p of room.view.rain.children)
    if ((p.position.y -= dt * p.userData.speed) < -0.95) p.position.y += 1.9;
  room.notes.forEach((n, i) => {
    n.visible = getSound() === 'music';
    const k = (t * 0.28 + i / 3) % 1;
    n.position.set(0.05 + i * 0.16 + Math.sin(t + i * 2) * 0.08, 1.45 + k * 0.9, 0.35);
    n.scale.setScalar(Math.sin(k * Math.PI));
  });
  if (bounce) {
    bounce.t += dt * 3;
    const s = calm.matches ? 0 : Math.sin(Math.min(1, bounce.t) * Math.PI) * 0.045;
    bounce.o.scale.set(1 + s, 1 - s, 1 + s);
    if (bounce.t >= 1) { bounce.o.scale.setScalar(1); bounce = null; }
  }
  controls.update();

  bunny.head.getWorldPosition(spot).y += 1.45;
  spot.project(camera);
  // project 已包含 view offset，可直接換算成畫面座標
  const x = Math.max(110, Math.min(innerWidth - 110, (spot.x + 1) / 2 * innerWidth));
  $('bubble').style.transform = `translate(${x}px, ${Math.max(100, (1 - spot.y) / 2 * innerHeight)}px) translate(-50%, -100%)`;
  if (now > bubbleUntil) $('bubble').classList.remove('show');
}
function frame(now) {
  requestAnimationFrame(frame);
  // 小屋會開很久，限制在約 30fps 以節省電力
  if (now - last < 30) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  update(dt, now);
  renderer.render(scene, camera);
}
// 分頁在背景時畫面會停，仍要能準時敲鐘
setInterval(() => { if (document.hidden) update(0.001, performance.now()); }, 1000);

if (state.phase === 'focus') nextMove = 0;
render();
layout();
document.fonts?.ready.then(layout);
new ResizeObserver(layout).observe($('panel'));
document.body.classList.add('ready');
requestAnimationFrame(frame);
window.smallRoom = { bunny, go, update, renderer, scene, camera, state };
