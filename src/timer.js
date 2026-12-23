// 專注計時。以時鐘時間計算，分頁在背景或重新整理都不會走慢。
const KEY = 'small-room';
export const BREAK_MINUTES = 5;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 無痕模式等情況 */ }

export const state = {
  phase: 'idle', // idle | focus | break
  minutes: 25,
  endAt: 0, // 計時中的結束時間
  left: 0, // 暫停時剩下的毫秒，0 表示沒有暫停
  book: '',
  day: today(),
  read: 0, // 今天已讀秒數
  light: '',
  ...saved,
};

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 存不了就只留在這次 */ }
}

export const remaining = () =>
  state.phase === 'idle' ? state.minutes * 60000 : state.left || Math.max(0, state.endAt - Date.now());

const focusElapsed = () => (state.phase === 'focus' ? state.minutes * 60000 - remaining() : 0);

export function readSeconds() {
  if (state.day !== today()) { state.day = today(); state.read = 0; save(); }
  return state.read + focusElapsed() / 1000;
}

function begin(phase, minutes) {
  Object.assign(state, { phase, left: 0, endAt: Date.now() + minutes * 60000 });
  save();
}
export const startFocus = () => begin('focus', state.minutes);

export function togglePause() {
  if (state.left) Object.assign(state, { endAt: Date.now() + state.left, left: 0 });
  else state.left = remaining();
  save();
}

export function stop() {
  const total = readSeconds();
  Object.assign(state, { read: total, phase: 'idle', left: 0 });
  save();
}

// 時間到時切換階段，並回傳剛結束的階段
export function tick() {
  if (state.phase === 'idle' || state.left || Date.now() < state.endAt) return '';
  const done = state.phase, late = Date.now() - state.endAt;
  stop();
  if (done === 'focus' && late < BREAK_MINUTES * 60000) {
    begin('break', BREAK_MINUTES);
    state.endAt -= late;
    save();
  }
  return done;
}
