// Unified F10 menu for SEND MORE MEN: spawn menu + performance settings + map cleanup.
// The perf and cleanup modules expose their settings through window.__smmPerfAPI and
// window.__smmCleanupAPI; this module only draws the UI.

// 汉化：借用游戏自带 i18n（window.__smmMod.tr），拿不到就原样返回
function tr(s) {
  try {
    const M = window.__smmMod;
    if (M && typeof M.tr === 'function') return M.tr(s);
  } catch (_) {}
  return s;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Exact screen-to-ground unprojection matching fT (FOV 38) + jg (tx, ty, tz, az, el/pitch, dist, lift)
function screenToGround(M, clientX, clientY) {
  const dbg = window.__dbg;
  const cam = dbg && dbg.cam;
  if (!cam) return null;

  const md = typeof M.md === 'function' ? M.md : () => 0;
  const tx = Number.isFinite(cam.tx) ? cam.tx : (cam.mx || 0);
  const tz = Number.isFinite(cam.tz) ? cam.tz : (cam.mz || 0);
  const ty = Number.isFinite(cam.ty) ? cam.ty : md(tx, tz);
  const az = Number.isFinite(cam.az) ? cam.az : 0;
  const dist = Number.isFinite(cam.dist) ? cam.dist : 45;
  const el = Number.isFinite(cam.el) ? cam.el : (Number.isFinite(cam.pitch) ? cam.pitch : 0.62);
  const lift = Number.isFinite(cam.lift) ? cam.lift : 0;

  const cx = tx + Math.cos(az) * Math.cos(el) * dist;
  const cz = tz + Math.sin(az) * Math.cos(el) * dist;
  let cy = ty + Math.sin(el) * dist;
  cy = Math.max(cy, md(cx, cz) + 4) + lift;

  // Forward, right, up basis (right-handed, world up = +Y)
  let fx = tx - cx, fy = ty - cy, fz = tz - cz;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl; fy /= fl; fz /= fl;

  // right = normalize(forward x (0,1,0)) = (-fz, 0, fx)
  let rx = -fz, ry = 0, rz = fx;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl; rz /= rl;

  // up = right x forward
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  const w = window.innerWidth || 1920;
  const h = window.innerHeight || 1080;
  const ndcX = (clientX / w) * 2 - 1;
  const ndcY = -(clientY / h) * 2 + 1;
  const tanHalf = Math.tan((38 * Math.PI) / 360);
  const aspect = w / h;

  let dx = fx + rx * ndcX * tanHalf * aspect + ux * ndcY * tanHalf;
  let dy = fy + ry * ndcX * tanHalf * aspect + uy * ndcY * tanHalf;
  let dz = fz + rz * ndcX * tanHalf * aspect + uz * ndcY * tanHalf;
  const dl = Math.hypot(dx, dy, dz) || 1;
  dx /= dl; dy /= dl; dz /= dl;

  if (dy > -0.002) return { x: tx, z: tz };

  // Iterative terrain intersection (matches vanilla Fle)
  let hitY = ty;
  let s = 0;
  for (let i = 0; i < 5; i++) {
    s = (hitY - cy) / dy;
    if (s < 0) return { x: tx, z: tz };
    hitY = md(cx + dx * s, cz + dz * s);
  }
  return { x: cx + dx * s, z: cz + dz * s };
}

function unitTag(uDef) {
  if (!uDef) return '步兵';
  if (uDef.mount) return '骑兵';
  if (uDef.rank === 'standard' || (uDef.gear && uDef.gear.banner)) return '旗手';
  if ((uDef.G && uDef.G.officer) || uDef.key === 'officer') return '军官';
  if (uDef.rank === 'skirm') return '散兵';
  if (uDef.ranged) return '远程';
  return '步兵';
}

function spawnSquadAt(M, armyKey, uDef, teamIdx, cx, cz, count, form) {
  const Bb = M.Bb;
  const Sb = M.Sb;
  const ub = M.ub;
  if (!Bb || !Sb || !ub || !ub[teamIdx]) return 0;

  const team = ub[teamIdx];
  const tpl = Object.assign({}, uDef);
  if (!tpl.src) tpl.src = armyKey;

  const f = team.f != null ? team.f : (teamIdx === 0 ? 1 : -1);
  const face = f > 0 ? 0 : Math.PI;
  const Ed = (M.Ed || 112) - 4;
  const cd = (M.cd || 70) - 4;
  const czArena = (window.__dbg && window.__dbg.ter && Number.isFinite(window.__dbg.ter.cz)) ? window.__dbg.ter.cz : 0;

  const sp = uDef.mount ? 2.15 : 1.35;
  const cols =
    form === 'column' ? Math.max(1, Math.min(4, count)) :
    form === 'square' ? Math.max(1, Math.ceil(Math.sqrt(count))) :
    form === 'scatter' ? Math.max(1, Math.ceil(Math.sqrt(count))) :
    Math.max(1, Math.ceil(count / 2));

  let spawned = 0;
  for (let i = 0; i < count; i++) {
    let dx = 0, dz = 0;
    if (form === 'scatter') {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * Math.max(2.2, Math.sqrt(count) * 1.35);
      dx = Math.cos(a) * r;
      dz = Math.sin(a) * r;
    } else {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const rows = Math.ceil(count / cols);
      dx = -f * (row - (rows - 1) * 0.5) * sp;
      dz = (col - (cols - 1) * 0.5) * sp;
    }

    const wx = clamp(cx + dx, -Ed, Ed);
    const wz = clamp(cz + dz, czArena - cd, czArena + cd);

    try {
      const u = new Bb(tpl, teamIdx, wx, wz, null);
      u.face = face;
      u.fteam = teamIdx;
      u.engaged = true;
      Sb.push(u);
      team.total = (team.total || 0) + 1;
      spawned++;
    } catch (err) {
      console.error('[SMM-SpawnMenu] Spawn failed:', err);
      break;
    }
  }
  return spawned;
}

export function init(M) {
  const style = document.createElement('style');
  style.id = 'smm-spawn-menu-style';
  style.textContent = `
    body.smm-sp-placing #gl { cursor: crosshair !important; }

    #smm-sp {
      position: fixed;
      right: 12px;
      top: 52px;
      width: 316px;
      max-height: calc(100vh - 80px);
      display: none;
      flex-direction: column;
      background: #0e110c;
      border: 1px solid #6e6346;
      box-shadow:
        inset 0 0 0 1px #1d211a,
        0 0 0 2px #050705,
        0 8px 20px rgba(0,0,0,0.72);
      color: #e6deca;
      font-family: Silkscreen, "Microsoft YaHei", "Noto Sans CJK SC", ui-monospace, Consolas, monospace;
      font-size: 10px;
      letter-spacing: 0.04em;
      z-index: 9700;
      user-select: none;
    }
    #smm-sp * { box-sizing: border-box; font-family: inherit; }

    .sp-hd {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 9px;
      background: #171b14;
      border-bottom: 1px solid #3c3a2f;
      color: #d8ba68;
      font-size: 11px;
      letter-spacing: 0.08em;
    }
    .sp-tabs {
      display: flex;
      gap: 4px;
      padding: 6px 9px;
      background: #12160f;
      border-bottom: 1px solid #333228;
    }
    .sp-tabs .sp-btn { flex: 1; }
    .sp-bd {
      padding: 8px 9px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
    }
    .sp-lbl {
      color: #8f8d7a;
      font-size: 9px;
      letter-spacing: 0.08em;
      margin-bottom: -4px;
    }
    .sp-row {
      display: flex;
      gap: 4px;
    }
    .sp-in, .sp-sel {
      width: 100%;
      background: #090b08;
      color: #e6deca;
      border: 1px solid #3b392e;
      padding: 5px 6px;
      font-size: 10px;
      outline: none;
    }
    .sp-in:focus, .sp-sel:focus { border-color: #c8a855; }
    .sp-btn {
      flex: 1;
      background: #1a1e16;
      color: #d8d0ba;
      border: 1px solid #3d3b30;
      padding: 5px 4px;
      font-size: 9px;
      letter-spacing: 0.05em;
      cursor: pointer;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sp-btn:hover { background: #262b20; border-color: #8d7a4a; color: #f2ead4; }
    .sp-btn.on {
      background: #2f2a1a;
      border-color: #c8a855;
      color: #f3d680;
    }
    .sp-btn.place-on {
      background: #27321d;
      border-color: #8fb862;
      color: #d6f0b0;
    }
    .sp-btn.close {
      flex: none;
      width: 22px;
      padding: 2px 0;
    }
    .sp-list {
      max-height: 196px;
      overflow-y: auto;
      background: #090b08;
      border: 1px solid #333228;
    }
    .sp-list::-webkit-scrollbar { width: 6px; }
    .sp-list::-webkit-scrollbar-track { background: #090b08; }
    .sp-list::-webkit-scrollbar-thumb { background: #3f3d30; }
    .sp-it {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      padding: 5px 6px;
      border-bottom: 1px solid #161914;
      cursor: pointer;
      font-size: 9px;
      color: #cfc7b2;
    }
    .sp-it:hover { background: #191d16; color: #f0e8d2; }
    .sp-it.sel {
      background: #2d2718;
      color: #f3d680;
      border-left: 2px solid #c8a855;
      padding-left: 4px;
    }
    .sp-tag {
      flex: none;
      color: #8b8770;
      font-size: 8px;
      border: 1px solid #343328;
      padding: 1px 3px;
    }
    .sp-it.sel .sp-tag { color: #d8ba68; border-color: #8a743b; }
    .sp-div { height: 1px; background: #2a2c24; }
    .sp-msg {
      min-height: 12px;
      font-size: 9px;
      color: #d8ba68;
      text-align: center;
    }
    .sp-hint {
      font-size: 8px;
      color: #7c7a69;
      text-align: center;
      line-height: 1.4;
    }
    .sp-kv {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 9px;
      color: #cfc7b2;
    }
    .sp-kv > span:first-child { flex: 1; min-width: 0; }
    .sp-kv .sp-sel { width: 128px; flex: none; }
    .sp-num {
      width: 58px;
      flex: none;
      background: #090b08;
      color: #e6deca;
      border: 1px solid #3b392e;
      padding: 4px 5px;
      font-size: 10px;
      text-align: right;
      outline: none;
    }
    .sp-num:focus { border-color: #c8a855; }
    .sp-ro {
      flex: none;
      width: 42px;
      text-align: right;
      color: #8b8770;
      font-size: 9px;
    }
    .sp-flat {
      padding: 5px 6px;
      font-size: 9px;
      color: #8f8d7a;
      line-height: 1.5;
      background: #0b0e0a;
      border: 1px solid #262a21;
    }
    .sp-flat b { color: #d8ba68; font-weight: normal; }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'smm-sp';
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  panel.addEventListener('click', e => e.stopPropagation());
  panel.addEventListener('wheel', e => e.stopPropagation());
  document.body.appendChild(panel);

  let open = false;
  let tab = 'spawn';
  let placeMode = true;
  let teamIdx = 0;
  let armyKey = '';
  let unitKey = '';
  let search = '';
  let count = 10;
  let form = 'line';
  let msg = '';
  let msgTimer = null;
  let perfState = null;
  let perfMsg = '';
  let cleanMsg = '';
  let liveTimer = null;

  function setMsg(t) {
    msg = t;
    clearTimeout(msgTimer);
    if (tab === 'spawn') render();
    msgTimer = setTimeout(() => {
      msg = '';
      if (open && tab === 'spawn') render();
    }, 1800);
  }

  function updateCursorClass() {
    document.body.classList.toggle('smm-sp-placing', open && placeMode && tab === 'spawn');
  }

  function headerHtml() {
    const tabs = [['spawn', '刷兵'], ['perf', '性能'], ['clean', '清理']]
      .map(([k, l]) => `<button class="sp-btn ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`)
      .join('');
    return `
      <div class="sp-hd">
        <span>SMM 菜单</span>
        <button class="sp-btn close" data-act="close">X</button>
      </div>
      <div class="sp-tabs">${tabs}</div>`;
  }

  function bindShell() {
    const c = panel.querySelector('[data-act="close"]');
    if (c) c.onclick = () => { open = false; render(); };
    panel.querySelectorAll('[data-tab]').forEach(b => {
      b.onclick = () => {
        tab = b.dataset.tab;
        if (tab !== 'perf') perfState = null;
        perfMsg = '';
        render();
      };
    });
  }

  function stopLive() {
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
  }

  function startLive() {
    stopLive();
    liveTimer = setInterval(() => {
      if (!open) return;
      if (tab === 'perf') {
        const el = panel.querySelector('#sp-perf-live');
        const api = window.__smmPerfAPI;
        if (el && api) el.textContent = api.perfInfo();
      } else if (tab === 'clean') {
        refreshCleanupCounts();
      }
    }, 500);
  }

  // ---------------------------------------------------------------- spawn tab

  function getSideArmyKey(tIdx) {
    const ub = M.ub || [];
    const A = ub[tIdx];
    return (A && A.D && A.D.key) ? A.D.key : '';
  }

  function getArmiesList() {
    const wt = M.wt || {};
    const sideKey = getSideArmyKey(teamIdx);
    const otherSideKeys = new Set();
    for (const A of M.ub || []) {
      if (A && A.D && A.D.key && A.D.key !== sideKey) otherSideKeys.add(A.D.key);
    }
    const keys = Object.keys(wt).filter(k => {
      const a = wt[k];
      return a && Array.isArray(a.units) && a.units.some(u => u && u.rank !== 'gun' && u.rank !== 'crew');
    });
    keys.sort((a, b) => {
      const ra = a === sideKey ? 0 : otherSideKeys.has(a) ? 1 : 2;
      const rb = b === sideKey ? 0 : otherSideKeys.has(b) ? 1 : 2;
      if (ra !== rb) return ra - rb;
      return String(wt[a].name || a).localeCompare(String(wt[b].name || b));
    });
    return keys;
  }

  function ensureArmy() {
    if (armyKey && M.wt && M.wt[armyKey]) return;
    armyKey = getSideArmyKey(teamIdx) || getArmiesList()[0] || '';
  }

  function getFilteredUnits() {
    const wt = M.wt || {};
    const army = wt[armyKey];
    if (!army || !Array.isArray(army.units)) return [];
    const q = search.trim().toLowerCase();
    return army.units.filter(u => {
      if (!u || u.rank === 'gun' || u.rank === 'crew') return false;
      if (!q) return true;
      const name = String(u.name || u.key || '');
      return name.toLowerCase().includes(q) || String(u.key || '').toLowerCase().includes(q) || String(tr(name)).toLowerCase().includes(q);
    });
  }

  function spawnAtWorld(wx, wz) {
    if (!M.bX || (M.bX.phase !== 'fight' && M.bX.phase !== 'deploy')) {
      setMsg('请先开始一场战斗');
      return;
    }
    const wt = M.wt || {};
    const army = wt[armyKey];
    const uDef = army && army.units && army.units.find(u => u && u.key === unitKey);
    if (!uDef) {
      setMsg('请先选择兵种');
      return;
    }
    const n = spawnSquadAt(M, armyKey, uDef, teamIdx, wx, wz, count, form);
    setMsg(n > 0 ? `已刷出 ${n} 个 ${tr(uDef.name || uDef.key)}` : '刷兵失败');
  }

  function spawnAtCamera() {
    const cam = window.__dbg && window.__dbg.cam;
    const cx = cam && Number.isFinite(cam.tx) ? cam.tx : (cam && Number.isFinite(cam.mx) ? cam.mx : 0);
    const cz = cam && Number.isFinite(cam.tz) ? cam.tz : (cam && Number.isFinite(cam.mz) ? cam.mz : 0);
    spawnAtWorld(cx, cz);
  }

  function rallySide() {
    let n = 0;
    for (const u of M.Sb || []) {
      if (u && u.team === teamIdx && u.alive && !u.gone) {
        u.hp = u.hpMax || u.hp;
        u.mor = 100;
        if (u.morS === 'wavering' || u.morS === 'broken') u.morS = 'steady';
        n++;
      }
    }
    setMsg(`已集结 ${n} 人`);
  }

  function renderSpawn() {
    ensureArmy();
    const armies = getArmiesList();
    const units = getFilteredUnits();
    if (!units.some(u => u.key === unitKey)) {
      unitKey = units[0] ? units[0].key : '';
    }

    const ub = M.ub || [];
    const sideBtns = (ub.length ? ub : [{ team: 0 }, { team: 1 }])
      .map((A, i) => {
        if (!A) return '';
        const t = A.team != null ? A.team : i;
        const label = tr((A.D && (A.D.short || A.D.name)) || `阵营 ${t + 1}`);
        const col = (A.D && A.D.hud) || (t === 0 ? '#6a8ad8' : '#d8604a');
        return `<button class="sp-btn ${teamIdx === t ? 'on' : ''}" data-team="${t}" style="border-left:3px solid ${col};">${label}</button>`;
      })
      .join('');

    const countBtns = [1, 5, 10, 25, 50, 100]
      .map(n => `<button class="sp-btn ${count === n ? 'on' : ''}" data-cnt="${n}">${n}</button>`)
      .join('');

    const formBtns = [
      ['line', '横队'],
      ['column', '纵队'],
      ['square', '方阵'],
      ['scatter', '零散'],
    ]
      .map(([k, lbl]) => `<button class="sp-btn ${form === k ? 'on' : ''}" data-form="${k}">${lbl}</button>`)
      .join('');

    const sideKey = getSideArmyKey(teamIdx);
    const armyOpts = armies
      .map(k => {
        const prefix = k === sideKey ? '* ' : '';
        return `<option value="${k}" ${k === armyKey ? 'selected' : ''}>${prefix}${tr(M.wt[k].name || k)}</option>`;
      })
      .join('');

    const listHtml = units.length
      ? units
          .map(
            u => `
          <div class="sp-it ${u.key === unitKey ? 'sel' : ''}" data-unit="${u.key}">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${tr(u.name || u.key)}</span>
            <span class="sp-tag">${unitTag(u)}</span>
          </div>`,
          )
          .join('')
      : `<div class="sp-it" style="justify-content:center;color:#787664;">没有兵种</div>`;

    panel.innerHTML = headerHtml() + `
      <div class="sp-bd">
        <div class="sp-lbl">阵营</div>
        <div class="sp-row">${sideBtns}</div>

        <div class="sp-lbl">军队</div>
        <select class="sp-sel" id="sp-army">${armyOpts}</select>

        <input class="sp-in" id="sp-q" type="text" placeholder="筛选兵种…" value="${search.replace(/"/g, '&quot;')}" />
        <div class="sp-list">${listHtml}</div>

        <div class="sp-lbl">数量</div>
        <div class="sp-row">${countBtns}</div>

        <div class="sp-lbl">阵形</div>
        <div class="sp-row">${formBtns}</div>

        <div class="sp-div"></div>
        <div class="sp-row">
          <button class="sp-btn ${placeMode ? 'place-on' : ''}" data-act="place">${placeMode ? '放置: 开' : '放置: 关'}</button>
          <button class="sp-btn" data-act="cam">镜头处 [B]</button>
        </div>
        <button class="sp-btn" data-act="rally">集结并治疗本方</button>

        <div class="sp-msg">${msg}</div>
        <div class="sp-hint">左键点地面: 刷兵 &nbsp;|&nbsp; F10: 开关菜单</div>
      </div>
    `;
    bindShell();

    panel.querySelector('[data-act="place"]').onclick = () => {
      placeMode = !placeMode;
      setMsg(placeMode ? '点击地面刷兵' : '鼠标放置已关闭');
    };
    panel.querySelector('[data-act="cam"]').onclick = () => spawnAtCamera();
    panel.querySelector('[data-act="rally"]').onclick = () => rallySide();

    panel.querySelector('#sp-army').onchange = e => {
      armyKey = e.target.value;
      search = '';
      render();
    };

    const inp = panel.querySelector('#sp-q');
    inp.oninput = e => {
      search = e.target.value;
      const pos = inp.selectionStart;
      render();
      const next = panel.querySelector('#sp-q');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch (_) {}
      }
    };

    panel.querySelectorAll('[data-team]').forEach(b => {
      b.onclick = () => {
        teamIdx = Number(b.dataset.team) || 0;
        // Automatically switch army to the selected side's army
        const sKey = getSideArmyKey(teamIdx);
        if (sKey && M.wt && M.wt[sKey]) {
          armyKey = sKey;
          search = '';
        }
        render();
      };
    });

    panel.querySelectorAll('[data-cnt]').forEach(b => {
      b.onclick = () => {
        count = Number(b.dataset.cnt) || 1;
        render();
      };
    });

    panel.querySelectorAll('[data-form]').forEach(b => {
      b.onclick = () => {
        form = b.dataset.form;
        render();
      };
    });

    panel.querySelectorAll('[data-unit]').forEach(el => {
      el.onclick = () => {
        unitKey = el.dataset.unit;
        render();
      };
    });
  }

  // ---------------------------------------------------------------- perf tab

  function renderPerf() {
    const api = window.__smmPerfAPI;
    if (!api) {
      panel.innerHTML = headerHtml() + `<div class="sp-bd"><div class="sp-flat">性能模块未加载。</div></div>`;
      bindShell();
      return;
    }
    if (!perfState) perfState = api.currentState();
    const st = perfState;

    const rows = api.SETTINGS.map(s => {
      const opts = s.opts.map(([v, l]) => `<option value="${v}" ${String(st[s.key]) === v ? 'selected' : ''}>${l}</option>`).join('');
      return `<div class="sp-kv"><span>${s.label}</span><select class="sp-sel" data-pkey="${s.key}">${opts}</select></div>`;
    }).join('');

    const presets = Object.entries(api.PRESETS)
      .map(([k, p]) => `<button class="sp-btn" data-preset="${k}" title="${p.hint}">${p.name}</button>`)
      .join('');

    const replayOn = st[api.REPLAY_KEY] === 'on';

    panel.innerHTML = headerHtml() + `
      <div class="sp-bd">
        <div class="sp-flat">
          <div id="sp-perf-gpu" style="word-break:break-all;">${api.gpuInfo()}</div>
          <div id="sp-perf-live" style="margin-top:4px;">${api.perfInfo() || '—'}</div>
        </div>
        <div class="sp-lbl">一键预设</div>
        <div class="sp-row">${presets}</div>
        <button class="sp-btn" data-act="reset">恢复游戏默认</button>
        <div class="sp-hint">预设与细项点“应用并重载”后生效（会回到主菜单）</div>
        <div class="sp-div"></div>
        <div class="sp-lbl">细项</div>
        ${rows}
        <div class="sp-kv">
          <span>回放录制</span>
          <select class="sp-sel" id="sp-replay">
            <option value="off" ${!replayOn ? 'selected' : ''}>开</option>
            <option value="on" ${replayOn ? 'selected' : ''}>关（省一点 CPU）</option>
          </select>
        </div>
        <button class="sp-btn" data-act="apply">应用并重载</button>
        <div class="sp-msg">${perfMsg}</div>
        <div class="sp-hint">画质/渲染比例/阴影/天气/景深/血腥均为游戏自带设置；单位贴图与战斗规则不变</div>
      </div>
    `;
    bindShell();

    panel.querySelectorAll('[data-pkey]').forEach(sel => {
      sel.onchange = () => {
        perfState[sel.dataset.pkey] = sel.value;
        perfMsg = '';
      };
    });

    const rsel = panel.querySelector('#sp-replay');
    if (rsel) {
      rsel.onchange = () => {
        const v = rsel.value === 'on' ? 'on' : 'off';
        perfState[api.REPLAY_KEY] = v;
        api.setKey(api.REPLAY_KEY, v);
        window.__smmPerf = window.__smmPerf || {};
        window.__smmPerf.noreplay = v === 'on';
        perfMsg = v === 'on' ? '回放录制：已关闭（立即生效）' : '回放录制：已开启（立即生效）';
        render();
      };
    }

    panel.querySelectorAll('[data-preset]').forEach(b => {
      b.onclick = () => {
        const p = api.PRESETS[b.dataset.preset];
        if (!p) return;
        api.applyState(p.values, p.noreplay);
        location.reload();
      };
    });

    const resetBtn = panel.querySelector('[data-act="reset"]');
    if (resetBtn) {
      resetBtn.onclick = () => {
        api.resetAll();
        location.reload();
      };
    }

    const applyBtn = panel.querySelector('[data-act="apply"]');
    if (applyBtn) {
      applyBtn.onclick = () => {
        api.applyState(perfState, perfState[api.REPLAY_KEY] === 'on');
        location.reload();
      };
    }
  }

  // ---------------------------------------------------------------- cleanup tab

  function refreshCleanupCounts() {
    const api = window.__smmCleanupAPI;
    if (!api) return;
    let c;
    try { c = api.counts(); } catch (_) { return; }
    for (const it of api.ITEMS) {
      const el = panel.querySelector('#sp-cl-c-' + it.id);
      if (!el) continue;
      if (it.id === 'blood') {
        el.textContent = c.blood === 'big' ? '大图' : (c.blood === 'one' ? '单缓冲' : '标准');
      } else {
        el.textContent = String(c[it.id] != null ? c[it.id] : 0);
      }
    }
  }

  function renderClean() {
    const api = window.__smmCleanupAPI;
    if (!api) {
      panel.innerHTML = headerHtml() + `<div class="sp-bd"><div class="sp-flat">清理模块未加载。</div></div>`;
      bindShell();
      return;
    }
    let cfg = {};
    try { cfg = api.cfg(); } catch (_) {}

    const rows = api.ITEMS.map(it => {
      if (it.id === 'blood') {
        return `<div class="sp-kv" style="margin-top:2px;">
          <span>${it.label}</span>
          <span class="sp-ro" id="sp-cl-c-blood">—</span>
          <button class="sp-btn" style="flex:none;width:78px" data-clear="blood">一键清除</button>
        </div>`;
      }
      return `<div class="sp-kv">
        <span>${it.label}</span>
        <span class="sp-ro" id="sp-cl-c-${it.id}">…</span>
        <input class="sp-num" type="number" min="0" max="9999" step="1" value="${Number(cfg[it.id]) || 0}" data-cid="${it.id}" title="秒（0 = 不自动消失）" />
        <button class="sp-btn" style="flex:none;width:62px" data-clear="${it.id}">清除</button>
      </div>`;
    }).join('');

    panel.innerHTML = headerHtml() + `
      <div class="sp-bd">
        <div class="sp-flat">
          自动消失时间（秒，<b>0 = 不自动</b>，改完立即生效，无需重载）。<br>
          游戏会复活/召唤的尸体（僵尸、吸血鬼、死灵目标）始终保留，不影响玩法。
        </div>
        ${rows}
        <div class="sp-div"></div>
        <div class="sp-row">
          <button class="sp-btn" data-act="clreset">关闭所有自动清理</button>
        </div>
        <div class="sp-msg" id="sp-cl-msg">${cleanMsg}</div>
        <div class="sp-hint">“清除”立即移除地图上对应对象；“地面血迹”一键还原地表</div>
      </div>
    `;
    bindShell();
    refreshCleanupCounts();

    panel.querySelectorAll('[data-cid]').forEach(inp => {
      inp.onchange = () => {
        const id = inp.dataset.cid;
        let v = parseInt(inp.value, 10);
        if (!Number.isFinite(v) || v < 0) v = 0;
        if (v > 9999) v = 9999;
        inp.value = v;
        try { api.setCfg({ [id]: v }); } catch (_) {}
        const it = api.ITEMS.find(x => x.id === id);
        cleanMsg = `已保存：${it ? it.label : id} = ${v > 0 ? v + ' 秒' : '不自动'}`;
        const m = panel.querySelector('#sp-cl-msg');
        if (m) m.textContent = cleanMsg;
      };
    });

    panel.querySelectorAll('[data-clear]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.clear;
        let n = 0;
        try { n = api.clear(id); } catch (_) {}
        const it = api.ITEMS.find(x => x.id === id);
        const label = it ? it.label : id;
        if (id === 'blood') cleanMsg = n > 0 ? '已清除地面血迹' : '无法清除地面血迹（本图不支持还原）';
        else cleanMsg = `已清除 ${n} 个${label}`;
        renderClean();
      };
    });

    const resetBtn = panel.querySelector('[data-act="clreset"]');
    if (resetBtn) {
      resetBtn.onclick = () => {
        try { api.resetCfg(); } catch (_) {}
        cleanMsg = '已关闭所有自动清理';
        renderClean();
      };
    }
  }

  // ---------------------------------------------------------------- shell

  function render() {
    updateCursorClass();
    panel.style.display = open ? 'flex' : 'none';
    stopLive();
    if (!open) return;

    if (tab === 'spawn') renderSpawn();
    else if (tab === 'perf') renderPerf();
    else renderClean();
    startLive();
  }

  // Click-to-spawn directly on the battlefield ground under cursor (spawn tab only)
  window.addEventListener('pointerdown', e => {
    if (!open || tab !== 'spawn' || !placeMode || e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('#smm-sp, #hudb, #hudtop, #hudtr, #minimap, #nap-hud-root')) return;
    if (!M.bX || (M.bX.phase !== 'fight' && M.bX.phase !== 'deploy')) return;
    const hit = screenToGround(M, e.clientX, e.clientY);
    if (!hit) return;
    e.stopPropagation();
    e.preventDefault();
    spawnAtWorld(hit.x, hit.z);
  }, true);

  function onMenuKey(e) {
    const ae = document.activeElement;
    const tag = ae && ae.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (ae && ae.isContentEditable);
    if (e.code === 'F10' || (e.altKey && e.code === 'KeyS')) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open = !open;
      render();
    } else if (open && e.code === 'Escape') {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open = false;
      render();
    } else if (open && tab === 'spawn' && !typing && e.code === 'KeyB') {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      spawnAtCamera();
    }
  }
  // The game installs window keydown capture listeners that swallow many keys (F10, Escape,
  // Space, letters...) before a late mod listener can see them. The patched index.html puts an
  // early capture listener in <head> that forwards to this hook, so the menu gets the first look.
  if (window.__smmKeyHook) window.__smmEarlyKey = onMenuKey;
  else window.addEventListener('keydown', onMenuKey);

  // API for tests / other mods
  window.__smmMenu = {
    open() { open = true; render(); },
    close() { open = false; render(); },
    setTab(t) { tab = t; if (t !== 'perf') perfState = null; if (open) render(); },
    isOpen() { return open; },
    get tab() { return tab; },
  };

  console.log('[SMM-SpawnMenu] Ready (F10 / Alt+S unified menu).');
}
