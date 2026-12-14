// Performance settings API for SEND MORE MEN.
// The UI lives in the unified F10 menu (spawn-menu mod); this module only stores
// and applies settings. It never changes unit sprites or battle rules: every
// option is either a "look only" visual setting the game itself ships, render
// resolution/quality, the frame limiter, or the optional replay-recording skip
// (engine patch). Settings are stored under the same localStorage keys the game
// uses; presets/apply reload the page so the game re-reads them exactly as if
// they were changed in Settings. The replay toggle applies immediately.

function readKey(key, def) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? def : v;
  } catch (_) {
    return def;
  }
}

function setKey(key, val) {
  try { localStorage.setItem(key, val); } catch (_) {}
}

function clearKey(key) {
  try { localStorage.removeItem(key); } catch (_) {}
}

const SETTINGS = [
  { key: 'lv-quality', label: '画质', def: 'auto', opts: [['auto', '自动'], ['0', 'HIGH'], ['1', 'MEDIUM'], ['2', 'LOW'], ['3', 'LOWEST']] },
  { key: 'lv-rscale', label: '渲染比例', def: 'auto', opts: [['auto', '自动'], ['100', '100%'], ['75', '75%'], ['60', '60%'], ['50', '50%']] },
  { key: 'smm-shadows', label: '阴影', def: 'on', opts: [['on', '开'], ['off', '关']] },
  { key: 'smm-weather', label: '天气', def: 'on', opts: [['on', '开'], ['off', '关']] },
  { key: 'smm-tilt', label: '深度模糊', def: 'medium', opts: [['off', '关'], ['low', '低'], ['medium', '中'], ['high', '高']] },
  { key: 'smm-gore', label: '血腥', def: 'full', opts: [['full', '完整'], ['low', '少'], ['off', '关']] },
  { key: 'smm-blood', label: '血迹颜色', def: 'normal', opts: [['normal', '默认'], ['off', '关']] },
  { key: 'smm-vision', label: '视野标记', def: 'auto', opts: [['auto', '自动'], ['on', '开'], ['off', '关']] },
  { key: 'smm-fpscap', label: '帧率上限', def: 'auto', opts: [['auto', '自动'], ['max', '无上限'], ['60', '60'], ['120', '120']] },
];

const REPLAY_KEY = 'smm-perf-noreplay';

// Presets. "温和优化" only turns off things the game labels "a look only";
// "极致性能" additionally locks a lower quality/render scale and stops replay recording.
const PRESETS = {
  gentle: {
    name: '温和优化',
    hint: '只关掉光影/天气/景深/流血等纯外观项；单位、战斗规则不变',
    values: {
      'lv-quality': 'auto', 'lv-rscale': 'auto', 'smm-shadows': 'off', 'smm-weather': 'off',
      'smm-tilt': 'off', 'smm-gore': 'low', 'smm-blood': 'normal', 'smm-vision': 'auto',
      'smm-fpscap': 'auto',
    },
    noreplay: false,
  },
  extreme: {
    name: '极致性能',
    hint: '再锁定 LOWEST 画质 + 75% 渲染比例 + 不限帧，并停止回放录制',
    values: {
      'lv-quality': '3', 'lv-rscale': '75', 'smm-shadows': 'off', 'smm-weather': 'off',
      'smm-tilt': 'off', 'smm-gore': 'off', 'smm-blood': 'off', 'smm-vision': 'off',
      'smm-fpscap': 'max',
    },
    noreplay: true,
  },
};

function currentState() {
  const st = {};
  for (const s of SETTINGS) st[s.key] = readKey(s.key, s.def);
  st[REPLAY_KEY] = readKey(REPLAY_KEY, 'off');
  return st;
}

function ensureBridge() {
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = readKey(REPLAY_KEY, 'off') === 'on';
}

function gpuInfo() {
  try {
    const c = document.getElementById('gl');
    if (!c) return '未知';
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '未知';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch (_) {
    return '未知';
  }
}

function perfInfo() {
  try {
    const p = window.__perf && window.__perf();
    if (!p) return '';
    return `FPS ${Math.round(p.fps)} · 模拟 ${Math.round(p.sim)}ms · 绘制 ${(p.rig || 0).toFixed(1)}ms · 单位 ${p.units} · 可见 ${p.vis}`;
  } catch (_) {
    return '';
  }
}

function applyState(st, noreplay) {
  for (const s of SETTINGS) setKey(s.key, st[s.key]);
  setKey(REPLAY_KEY, noreplay ? 'on' : 'off');
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = !!noreplay;
}

function resetAll() {
  for (const s of SETTINGS) clearKey(s.key);
  clearKey(REPLAY_KEY);
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = false;
}

export function init() {
  ensureBridge();
  window.__smmPerfAPI = {
    SETTINGS,
    REPLAY_KEY,
    PRESETS,
    readKey,
    setKey,
    clearKey,
    currentState,
    applyState,
    resetAll,
    gpuInfo,
    perfInfo,
  };
  console.log('[SMM-Perf] Settings API ready.');
}
