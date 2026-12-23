// 聲音全部即時合成，沒有使用任何音檔。
let ctx, master, rainGain, noteTimer, mode = 'off';
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

function init() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);

  const seconds = 4, buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter();
  noise.buffer = buffer;
  noise.loop = true;
  low.type = 'lowpass';
  low.frequency.value = 1500;
  high.type = 'highpass';
  high.frequency.value = 250;
  rainGain = ctx.createGain();
  rainGain.gain.value = 0;
  noise.connect(low).connect(high).connect(rainGain).connect(master);
  noise.start();
}

function pluck(freq, at, volume) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.6);
  gain.connect(master);
  [[1, 1], [3, 0.12]].forEach(([mult, level]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq * mult;
    g.gain.value = level;
    o.connect(g).connect(gain);
    o.start(at);
    o.stop(at + 2.7);
  });
}

// 隨機漫步的五聲音階音樂盒，每次都不一樣
let index = 3;
function musicBox() {
  index = Math.max(0, Math.min(SCALE.length - 1, index + Math.round(Math.random() * 4 - 2)));
  const now = ctx.currentTime + 0.05;
  pluck(SCALE[index], now, 0.13);
  if (Math.random() < 0.3) pluck(SCALE[index % 3] / 2, now, 0.1);
  noteTimer = setTimeout(musicBox, [450, 900, 900, 1350][Math.floor(Math.random() * 4)]);
}

export const getSound = () => mode;

// 必須由使用者的點擊觸發，瀏覽器才會允許播放
export function unlock() {
  try { init(); ctx.resume(); } catch { /* 裝置不支援聲音時，小屋仍可使用 */ }
}

export function setSound(next) {
  mode = next;
  clearTimeout(noteTimer);
  if (next !== 'off') unlock();
  if (!ctx) return;
  rainGain.gain.setTargetAtTime(next === 'rain' ? 0.32 : 0, ctx.currentTime, 0.5);
  if (next === 'music') musicBox();
}

export function chime() {
  if (!ctx) return;
  [523.25, 659.25, 783.99].forEach((f, i) => pluck(f, ctx.currentTime + 0.05 + i * 0.22, 0.25));
}
