// Performance panel for SEND MORE MEN (F9) — one-click access to the game's own
// performance-relevant settings plus two engine toggles added by the installer patch.
// It never changes unit sprites or battle rules: every option here is either a
// "look only" visual setting the game itself ships, render resolution/quality,
// the frame limiter, or the optional replay-recording skip (engine patch).
//
// Settings are stored under the same localStorage keys the game uses, then the
// page is reloaded so the game re-reads them exactly as if they were changed in
// Settings. The replay toggle applies immediately and is also remembered.

const Q = sel => document.querySelector(sel);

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

let pending = currentState();
let open = false;
let msg = '';

function ensureBridge() {
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = pending[REPLAY_KEY] === 'on' || readKey(REPLAY_KEY, 'off') === 'on';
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

export function init() {
  const style = document.createElement('style');
  style.id = 'smm-perf-style';
  style.textContent = `
    #smm-perf {
      position: fixed; right: 12px; top: 92px; width: 372px; max-height: calc(100vh - 120px);
      display: none; flex-direction: column;
      background: #0e110c; border: 1px solid #6e6346;
      box-shadow: inset 0 0 0 1px #1d211a, 0 0 0 2px #050705, 0 8px 20px rgba(0,0,0,0.72);
      color: #e6deca;
      font-family: Silkscreen, "Microsoft YaHei", "Noto Sans CJK SC", ui-monospace, Consolas, monospace;
      font-size: 10px; letter-spacing: 0.04em; z-index: 9700; user-select: none;
    }
    #smm-perf * { box-sizing: border-box; font-family: inherit; }
    .pf-hd { display: flex; justify-content: space-between; align-items: center; padding: 7px 9px;
      background: #171b14; border-bottom: 1px solid #3c3a2f; color: #d8ba68; font-size: 11px; letter-spacing: 0.08em; }
    .pf-bd { padding: 8px 9px; display: flex; flex-direction: column; gap: 7px; overflow-y: auto; }
    .pf-info { font-size: 9px; color: #8f8d7a; line-height: 1.45; word-break: break-all; }
    .pf-lbl { color: #8f8d7a; font-size: 9px; letter-spacing: 0.08em; margin-bottom: -4px; }
    .pf-row { display: flex; gap: 4px; }
    .pf-grid { display: grid; grid-template-columns: 78px 1fr; gap: 4px 6px; align-items: center; }
    .pf-grid label { color: #b9b29c; font-size: 9px; }
    .pf-sel { width: 100%; background: #090b08; color: #e6deca; border: 1px solid #3b392e; padding: 4px 6px; font-size: 10px; outline: none; }
    .pf-sel:focus { border-color: #c8a855; }
    .pf-btn { flex: 1; background: #1a1e16; color: #d8d0ba; border: 1px solid #3d3b30; padding: 6px 4px; font-size: 9px;
      letter-spacing: 0.05em; cursor: pointer; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pf-btn:hover { background: #262b20; border-color: #8d7a4a; color: #f2ead4; }
    .pf-btn.primary { background: #2f2a1a; border-color: #c8a855; color: #f3d680; }
    .pf-btn.close { flex: none; width: 22px; padding: 2px 0; }
    .pf-div { height: 1px; background: #2a2c24; }
    .pf-msg { min-height: 12px; font-size: 9px; color: #d8ba68; text-align: center; }
    .pf-hint { font-size: 8px; color: #7c7a69; text-align: center; line-height: 1.4; }
    .pf-warn { font-size: 8px; color: #b07a5a; line-height: 1.4; }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'smm-perf';
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  panel.addEventListener('click', e => e.stopPropagation());
  panel.addEventListener('wheel', e => e.stopPropagation());
  document.body.appendChild(panel);

  let tick = null;

  function render() {
    const st = pending;
    const rows = SETTINGS.map(s => {
      const opts = s.opts.map(([v, label]) => `<option value="${v}" ${st[s.key] === v ? 'selected' : ''}>${label}</option>`).join('');
      return `<label for="pf-${s.key}">${s.label}</label><select class="pf-sel" id="pf-${s.key}" data-key="${s.key}">${opts}</select>`;
    }).join('');
    const replay = st[REPLAY_KEY] === 'on';
    panel.innerHTML = `
      <div class="pf-hd"><span>性能优化</span><button class="pf-btn close" data-act="close">X</button></div>
      <div class="pf-bd">
        <div class="pf-info" id="pf-info">${gpuInfo()}<br><span id="pf-live">${perfInfo()}</span></div>
        <div class="pf-div"></div>
        <div class="pf-lbl">一键预设</div>
        <div class="pf-row">
          <button class="pf-btn primary" data-act="preset-gentle">${PRESETS.gentle.name}</button>
          <button class="pf-btn" data-act="preset-extreme">${PRESETS.extreme.name}</button>
          <button class="pf-btn" data-act="reset">恢复游戏默认</button>
        </div>
        <div class="pf-hint">${PRESETS.gentle.hint}<br>${PRESETS.extreme.hint}</div>
        <div class="pf-div"></div>
        <div class="pf-lbl">细项（点“应用并重载”生效）</div>
        <div class="pf-grid">${rows}
          <label for="pf-replay">回放录制</label>
          <select class="pf-sel" id="pf-replay" data-key="${REPLAY_KEY}">
            <option value="off" ${!replay ? 'selected' : ''}>开</option>
            <option value="on" ${replay ? 'selected' : ''}>关（省一点 CPU）</option>
          </select>
        </div>
        <div class="pf-warn">重载会回到主菜单：战斗进行中应用会结束当前战斗。单位贴图与战斗规则不会改变。</div>
        <div class="pf-row">
          <button class="pf-btn primary" data-act="apply">应用并重载</button>
        </div>
        <div class="pf-msg">${msg}</div>
        <div class="pf-hint">F9: 关闭/打开 &nbsp;|&nbsp; 画质/渲染比例/阴影/天气/景深/血腥均为游戏自带设置</div>
      </div>
    `;

    panel.querySelector('[data-act="close"]').onclick = () => { open = false; toggle(); };
    panel.querySelector('[data-act="apply"]').onclick = () => {
      applyState(pending, pending[REPLAY_KEY] === 'on');
      msg = '已保存，正在重载…';
      render();
      setTimeout(() => location.reload(), 60);
    };
    panel.querySelector('[data-act="reset"]').onclick = () => {
      for (const s of SETTINGS) clearKey(s.key);
      clearKey(REPLAY_KEY);
      msg = '已恢复默认，正在重载…';
      render();
      setTimeout(() => location.reload(), 60);
    };
    panel.querySelector('[data-act="preset-gentle"]').onclick = () => {
      pending = Object.assign({}, pending, PRESETS.gentle.values);
      pending[REPLAY_KEY] = PRESETS.gentle.noreplay ? 'on' : 'off';
      applyState(pending, PRESETS.gentle.noreplay);
      msg = '已应用“温和优化”，正在重载…';
      render();
      setTimeout(() => location.reload(), 60);
    };
    panel.querySelector('[data-act="preset-extreme"]').onclick = () => {
      pending = Object.assign({}, pending, PRESETS.extreme.values);
      pending[REPLAY_KEY] = PRESETS.extreme.noreplay ? 'on' : 'off';
      applyState(pending, PRESETS.extreme.noreplay);
      msg = '已应用“极致性能”，正在重载…';
      render();
      setTimeout(() => location.reload(), 60);
    };
    panel.querySelectorAll('.pf-sel').forEach(el => {
      el.onchange = () => {
        pending[el.dataset.key] = el.value;
        if (el.dataset.key === REPLAY_KEY) {
          window.__smmPerf = window.__smmPerf || {};
          window.__smmPerf.noreplay = el.value === 'on';
          setKey(REPLAY_KEY, el.value);
          msg = '回放录制已立即切换';
          render();
        }
      };
    });
  }

  function toggle() {
    panel.style.display = open ? 'flex' : 'none';
    if (open) {
      pending = currentState();
      render();
      tick = setInterval(() => {
        const el = panel.querySelector('#pf-live');
        if (el) el.textContent = perfInfo();
      }, 500);
    } else if (tick) {
      clearInterval(tick);
      tick = null;
    }
  }

  ensureBridge();
  window.addEventListener('keydown', e => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'F9' || (e.altKey && e.code === 'KeyP')) {
      e.preventDefault();
      open = !open;
      toggle();
    } else if (open && e.code === 'Escape') {
      e.preventDefault();
      open = false;
      toggle();
    }
  });

  window.__smmPerfPanel = {
    open() { if (!open) { open = true; toggle(); } },
    close() { if (open) { open = false; toggle(); } },
    state: currentState,
  };
  console.log('[SMM-Perf] Ready (F9 / Alt+P).');
}
