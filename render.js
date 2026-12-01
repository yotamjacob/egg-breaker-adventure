// ============================================================
//  Egg Smash Adventures – UI Rendering
//  render.js  (requires config.js, data.js loaded first)
//
//  All DOM updates, visual builders, and tab renderers.
//  Gameplay logic lives in game.js.
// ============================================================

function formatNum(n) {
  if (n >= 1000000) return (Math.floor(n / 100000) / 10).toFixed(1) + 'M';
  if (n >= 10000)   return (Math.floor(n / 100)    / 10).toFixed(1) + 'K';
  return String(Math.floor(n));
}

// ==================== GOLD COUNTER ANIMATION ====================
let _goldDisplayed = -1;   // -1 = not yet initialized; skip first animation
let _goldTarget    = 0;
let _goldAnimId    = null;
let _goldAnimFrom  = 0;
let _goldAnimStart = null;
let _goldAnimDur   = 0;

function animateGoldTo(target) {
  // First call after page load — set instantly, no animation
  if (_goldDisplayed < 0) {
    _goldDisplayed = target;
    _goldTarget    = target;
    $id('res-g').textContent = formatNum(target);
    return;
  }

  if (target === _goldTarget && _goldAnimId !== null) return;

  if (target <= _goldDisplayed) {
    // Decrease or no change — instant update, cancel any running animation
    if (_goldAnimId !== null) { cancelAnimationFrame(_goldAnimId); _goldAnimId = null; }
    _goldDisplayed = target;
    _goldTarget    = target;
    $id('res-g').textContent = formatNum(target);
    $id('res-g-wrap').classList.remove('gold-counting');
    return;
  }

  const delta = target - _goldDisplayed;
  // 350ms for small prizes, scales up — 1500ms cap so big jackpots feel dramatic
  const dur = Math.min(1500, Math.max(350, Math.sqrt(delta) * 18));

  if (_goldAnimId !== null) { cancelAnimationFrame(_goldAnimId); _goldAnimId = null; }

  _goldTarget    = target;
  _goldAnimFrom  = _goldDisplayed;
  _goldAnimDur   = dur;
  _goldAnimStart = null;

  $id('res-g-wrap').classList.add('gold-counting');

  function tick(now) {
    if (_goldAnimStart === null) _goldAnimStart = now;
    const t      = Math.min(1, (now - _goldAnimStart) / _goldAnimDur);
    const eased  = 1 - Math.pow(1 - t, 3);   // ease-out cubic
    const current = Math.round(_goldAnimFrom + (_goldTarget - _goldAnimFrom) * eased);
    _goldDisplayed = current;
    $id('res-g').textContent = formatNum(current);
    if (t < 1) {
      _goldAnimId = requestAnimationFrame(tick);
    } else {
      _goldDisplayed = _goldTarget;
      $id('res-g').textContent = formatNum(_goldTarget);
      _goldAnimId = null;
      $id('res-g-wrap').classList.remove('gold-counting');
    }
  }

  _goldAnimId = requestAnimationFrame(tick);
}

// ==================== FLYING COIN ANIMATION ====================
function spawnCoinFly(cx, cy, amount) {
  const wrap   = $id('egg-tray-wrap');
  const chipEl = $id('res-g-wrap');
  if (!wrap || !chipEl) return;

  const wrapRect = wrap.getBoundingClientRect();
  const fromX    = wrapRect.left + cx;
  const fromY    = wrapRect.top  + cy;

  const chipRect = chipEl.getBoundingClientRect();
  const toX = chipRect.left + chipRect.width  / 2;
  const toY = chipRect.top  + chipRect.height / 2;

  const count = amount <=  15 ? 1
              : amount <=  50 ? 2
              : amount <= 150 ? 4
              : amount <= 500 ? 7
              : amount <= 2000 ? 10 : 12;

  // Shared bezier control point — arcs above both endpoints
  const baseCtrlX = fromX + (toX - fromX) * 0.35;
  const baseCtrlY = Math.min(fromY, toY) - 80;

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const coin = document.createElement('div');
      coin.textContent = '🪙';
      coin.style.cssText = 'position:fixed;left:0;top:0;font-size:15px;pointer-events:none;z-index:9999;will-change:transform,opacity;user-select:none';
      document.body.appendChild(coin);

      // Randomise arc slightly so coins don't stack
      const cX  = baseCtrlX + (Math.random() - 0.5) * 50;
      const cY  = baseCtrlY + (Math.random() - 0.5) * 30;
      const dur = 520 + Math.random() * 100;
      const t0  = performance.now();

      function step(now) {
        const t  = Math.min(1, (now - t0) / dur);
        const it = 1 - t;
        const x  = it * it * fromX + 2 * it * t * cX + t * t * toX;
        const y  = it * it * fromY + 2 * it * t * cY + t * t * toY;
        const sc = 1 - t * 0.55;
        const op = t > 0.8 ? (1 - t) / 0.2 : 1;
        coin.style.transform = `translate(${x - 8}px,${y - 8}px) scale(${sc})`;
        coin.style.opacity   = op;
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          coin.remove();
          chipEl.classList.remove('gold-coin-land');
          void chipEl.offsetWidth;  // force reflow so re-adding restarts animation
          chipEl.classList.add('gold-coin-land');
        }
      }
      requestAnimationFrame(step);
    }, i * 75);
  }
}

// ==================== EGG RENDERING (16-bit pixel style) ====================
// damage: 0 = pristine, 1 = light cracks, 2 = heavy cracks, 3+ = broken
function makeEggSVG(type, damage) {
  const def = EGG_REGISTRY[type] || EGG_REGISTRY.normal;
  const c = def.colors;
  const crk = '#5a3010';
  let cracks = '';
  if (damage >= 1) {
    cracks += `
    <rect x="36" y="20" width="3" height="3" fill="${crk}"/>
    <rect x="33" y="23" width="3" height="3" fill="${crk}"/>
    <rect x="36" y="26" width="3" height="3" fill="${crk}"/>
    <rect x="39" y="29" width="3" height="3" fill="${crk}"/>
    <rect x="36" y="32" width="3" height="3" fill="${crk}"/>`;
  }
  if (damage >= 2) {
    cracks += `
    <rect x="48" y="28" width="3" height="3" fill="${crk}"/>
    <rect x="45" y="31" width="3" height="3" fill="${crk}"/>
    <rect x="48" y="34" width="3" height="3" fill="${crk}"/>
    <rect x="45" y="37" width="3" height="3" fill="${crk}"/>
    <rect x="24" y="40" width="3" height="3" fill="${crk}"/>
    <rect x="27" y="43" width="3" height="3" fill="${crk}"/>
    <rect x="24" y="46" width="3" height="3" fill="${crk}"/>
    <rect x="33" y="35" width="3" height="3" fill="${crk}"/>`;
  }
  const highlight = `
    <rect x="26" y="22" width="3" height="18" fill="${c.h}" opacity=".5"/>
    <rect x="29" y="19" width="3" height="12" fill="${c.h}" opacity=".35"/>`;

  // Century egg: bigger, glowing, ornate
  if (type === 'century') {
    const glow = damage < 500 ? `
    <ellipse cx="40" cy="50" rx="30" ry="38" fill="${c.f}" opacity=".15"/>
    <ellipse cx="40" cy="50" rx="35" ry="42" fill="${c.f}" opacity=".08"/>` : '';
    const runes = `
    <rect x="30" y="30" width="2" height="8" fill="${c.h}" opacity=".6"/>
    <rect x="48" y="30" width="2" height="8" fill="${c.h}" opacity=".6"/>
    <rect x="35" y="65" width="10" height="2" fill="${c.h}" opacity=".5"/>
    <rect x="38" y="60" width="4" height="2" fill="${c.h}" opacity=".5"/>
    <rect x="26" y="45" width="2" height="6" fill="${c.h}" opacity=".4"/>
    <rect x="52" y="45" width="2" height="6" fill="${c.h}" opacity=".4"/>`;
    return `<svg width="100" height="120" viewBox="0 0 80 96" shape-rendering="crispEdges">
      ${glow}
      <ellipse cx="40" cy="90" rx="22" ry="5" fill="rgba(0,0,0,.3)"/>
      <ellipse cx="40" cy="50" rx="28" ry="37" fill="${c.s}" />
      <ellipse cx="40" cy="50" rx="25" ry="34" fill="${c.f}" />
      <ellipse cx="40" cy="34" rx="18" ry="12" fill="${c.h}" opacity=".3"/>
      ${highlight}
      ${runes}
      <ellipse cx="40" cy="68" rx="20" ry="9" fill="${c.sh}" opacity=".2"/>
      ${cracks}
    </svg>`;
  }

  // Black egg: glowing white edges + white highlights for visibility against dark bg
  if (type === 'black') {
    return `<svg width="72" height="88" viewBox="0 0 80 96" shape-rendering="crispEdges">
      <ellipse cx="40" cy="50" rx="32" ry="41" fill="rgba(255,255,255,.05)"/>
      <ellipse cx="40" cy="50" rx="29" ry="38" fill="rgba(255,255,255,.10)"/>
      <ellipse cx="40" cy="50" rx="27" ry="36" fill="rgba(255,255,255,.22)"/>
      <ellipse cx="40" cy="90" rx="18" ry="4" fill="rgba(0,0,0,.25)"/>
      <ellipse cx="40" cy="50" rx="26" ry="35" fill="${c.s}" />
      <ellipse cx="40" cy="50" rx="23" ry="32" fill="${c.f}" />
      <ellipse cx="40" cy="34" rx="16" ry="10" fill="rgba(255,255,255,.12)"/>
      <rect x="26" y="22" width="3" height="18" fill="rgba(255,255,255,.45)"/>
      <rect x="29" y="19" width="3" height="12" fill="rgba(255,255,255,.28)"/>
      <ellipse cx="40" cy="68" rx="18" ry="8" fill="${c.sh}" opacity=".2"/>
      ${cracks}
    </svg>`;
  }

  return `<svg width="72" height="88" viewBox="0 0 80 96" shape-rendering="crispEdges">
    <ellipse cx="40" cy="90" rx="18" ry="4" fill="rgba(0,0,0,.25)"/>
    <ellipse cx="40" cy="50" rx="26" ry="35" fill="${c.s}" />
    <ellipse cx="40" cy="50" rx="23" ry="32" fill="${c.f}" />
    <ellipse cx="40" cy="34" rx="16" ry="10" fill="${c.h}" opacity=".25"/>
    ${highlight}
    <ellipse cx="40" cy="68" rx="18" ry="8" fill="${c.sh}" opacity=".2"/>
    ${cracks}
  </svg>`;
}

function eggLabel(type, hp, maxHp, broken) {
  if (!G['owned_spyglass'] || G.spyglass_on === false) return '';
  if (broken) return '<span class="egg-label">' + type + '</span>';
  return '<span class="egg-label">' + type + '<br>' + hp + '/' + maxHp + '</span>';
}

let _trayNeedsRender = false;

// ── Idle egg wiggle ─────────────────────────────────────────
const _wiggleTimers = {};
function _scheduleWiggle(slot, idx) {
  if (_wiggleTimers[idx]) clearTimeout(_wiggleTimers[idx]);
  _wiggleTimers[idx] = setTimeout(() => {
    delete _wiggleTimers[idx];
    if (!slot.isConnected) return;
    const skip = slot.classList.contains('broken') || slot.classList.contains('smashing') ||
                 slot.classList.contains('runny')   || slot.classList.contains('timed')    ||
                 slot.classList.contains('balloon') || slot.classList.contains('idle-wiggle');
    if (!skip) {
      slot.classList.add('idle-wiggle');
      slot.addEventListener('animationend', function onEnd() {
        slot.removeEventListener('animationend', onEnd);
        slot.classList.remove('idle-wiggle');
        if (slot.isConnected) _scheduleWiggle(slot, idx);
      }, { once: true });
    } else if (slot.isConnected && !slot.classList.contains('broken')) {
      _scheduleWiggle(slot, idx);
    }
  }, 2000 + Math.random() * 5000);
}
function initEggWiggles() {
  Object.values(_wiggleTimers).forEach(clearTimeout);
  Object.keys(_wiggleTimers).forEach(k => delete _wiggleTimers[k]);
  document.querySelectorAll('#egg-tray .egg-slot:not(.broken)').forEach((slot, i) => {
    _scheduleWiggle(slot, i);
  });
}

// Set by newRound() right before it calls renderEggTray(): eggs get the
// summon pop + a per-tier burst on that render only (never on tab-switch or
// resize re-renders). `var` — read during boot before this file's top level
// has necessarily run for callers hoisted from game.js.
var _spawnFxPending = false;
// Egg tier → burst class. Higher tiers get bigger, brighter, longer summons.
const SPAWN_TIER = { normal: 0, silver: 1, gold: 2, crystal: 3, ruby: 4, black: 5, century: 6 };

function renderEggTray() {
  const tray = $id('egg-tray');
  if (!G.roundEggs || G.roundEggs.length === 0) {
    newRound();
    return;
  }
  // Measure first — if the tray has no layout size the panel is hidden or
  // the browser hasn't done a layout pass yet. Clear the tray and defer;
  // the nav handler will retry via requestAnimationFrame.
  const tW = tray.offsetWidth;
  const tH = tray.offsetHeight;
  if (tW === 0 || tH === 0) {
    tray.innerHTML = '';        // ensure empty so nav handler retries
    _trayNeedsRender = true;
    return;
  }
  _trayNeedsRender = false;
  tray.innerHTML = '';
  // A rebuild means no smash animation is in flight — release any stale
  // per-egg lock so a hiccup can never leave an egg unclickable.
  G.roundEggs.forEach(e => { e._smashing = false; });
  // Grid-based placement with random jitter — guarantees no overlap
  const eW = 76, eH = 110; // SVG 88px + label ~20px
  const padX = 12, padTop = 10, padBot = 80; // extra bottom clearance for reward log
  const usableW = tW - padX * 2;
  const usableH = tH - padTop - padBot;
  const count = G.roundEggs.length;

  // Calculate grid: find best cols/rows to fit all eggs
  let cols = Math.ceil(Math.sqrt(count * (usableW / usableH)));
  if (cols < 1) cols = 1;
  let rows = Math.ceil(count / cols);
  if (rows < 1) rows = 1;

  // Clamp cols/rows so each cell is at least as wide/tall as one egg,
  // preventing overlap at spawn (runny eggs drift freely after placement).
  const maxCols = Math.max(1, Math.floor(usableW / eW));
  const maxRows = Math.max(1, Math.floor(usableH / eH));
  if (cols > maxCols) {
    cols = maxCols;
    rows = Math.max(Math.ceil(count / cols), 1);
  }
  if (rows > maxRows) {
    rows = maxRows;
    cols = Math.max(Math.ceil(count / rows), 1);
  }

  const cellW = usableW / cols;
  const cellH = usableH / rows;
  // Jitter is half the slack space so eggs never cross into adjacent cells
  const jitterX = Math.max(0, (cellW - eW) / 2);
  const jitterY = Math.max(0, (cellH - eH) / 2);

  const positions = [];
  // Reuse stored positions if available — prevents wiggle when returning to play tab.
  // Clamp to current tray bounds in case the screen size changed since positions were set.
  if (G.roundEggs[0] && G.roundEggs[0]._pos !== undefined) {
    G.roundEggs.forEach((egg) => {
      const p = egg._pos || { x: padX, y: padTop };
      const cx = Math.min(Math.max(p.x, padX), tW - padX - eW);
      const cy = Math.min(Math.max(p.y, padTop), tH - padBot - eH);
      if (cx !== p.x || cy !== p.y) egg._pos = { x: cx, y: cy }; // update if clamped
      positions.push({ x: cx, y: cy });
    });
  } else {
    const rawPos = [];
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const baseX = padX + col * cellW + (cellW - eW) / 2;
      const baseY = padTop + row * cellH + (cellH - eH) / 2;
      rawPos.push({
        x: baseX + (Math.random() * 2 - 1) * jitterX,
        y: baseY + (Math.random() * 2 - 1) * jitterY,
      });
    }
    // Shuffle positions so egg types aren't always in grid order
    for (let i = rawPos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = rawPos[i]; rawPos[i] = rawPos[j]; rawPos[j] = t;
    }
    rawPos.forEach((pos, i) => {
      positions.push(pos);
      G.roundEggs[i]._pos = pos;  // store for stable re-renders
    });
  }

  const runnySlots = [];
  const timerSlots = [];
  const spawnFx = _spawnFxPending;
  _spawnFxPending = false;
  G.roundEggs.forEach((egg, i) => {
    const pos = positions[i];
    const slot = document.createElement('div');
    const fx = egg.effects || [];
    const alive = !egg.broken && !egg.expired;
    const eDef = EGG_REGISTRY[egg.type] || {};
    let cls = 'egg-slot';
    if (eDef.big) cls += ' egg-big';
    if (egg.type === 'century' && alive) cls += ' egg-century';
    if (egg.broken || egg.expired) cls += ' broken';
    if (alive && fx.includes('runny')) cls += ' runny';
    if (alive && fx.includes('timer')) cls += ' timed';
    if (alive && fx.includes('teleport')) cls += ' teleporter';
    if (alive && fx.includes('balloon')) cls += ' balloon';
    slot.className = cls;
    slot.style.left = pos.x + 'px';
    slot.style.top = pos.y + 'px';
    slot.style.translate = '';   // fresh slot: drift (if any) re-applies its own translate
    if (spawnFx && alive) {
      // Summon effect: pop on the SVG child (NOT the slot — the slot's own
      // `animation` belongs to the smash feedback cascade, see CLAUDE.md) and
      // a burst ring/sparkles behind it. Staggered left→right.
      // Cleanup is TIMER-based, not animationend: a hit during the burst
      // rebuilds slot.innerHTML (cracks), which used to remove the burst
      // before its animationend fired and leave `spawning` on the slot — so
      // every later rebuild replayed the pop (v3.7.1 fix).
      const tier = SPAWN_TIER[egg.type] || 0;
      const delay = i * 70;
      slot.classList.add('spawning', 'spawn-t' + tier);
      slot.style.setProperty('--spawn-delay', delay + 'ms');
      setTimeout(() => {
        slot.classList.remove('spawning');
        const b = slot.querySelector('.spawn-burst'); if (b) b.remove();
        const bm = slot.querySelector('.spawn-beam'); if (bm) bm.remove();
      }, delay + 1400);
      // Higher tiers get canvas sparkles at the egg's position, timed to the pop
      if (tier >= 2 && typeof Particles !== 'undefined') {
        const cx = pos.x + 38, cy = pos.y + 44;
        const col = tier === 2 ? '#FFD700' : tier === 3 ? '#c4b5fd' : tier === 4 ? '#ff7b6b' : tier === 5 ? '#9b6cff' : '#fff1a8';
        setTimeout(() => {
          Particles.sparkle(cx, cy, tier === 6 ? 46 : 10 + tier * 4, col);
          if (tier === 6) {
            Particles.starRain(tW, tH, 900, 40, null, { x0: pos.x - 30, x1: pos.x + 106 });
            setTimeout(() => Particles.sparkle(cx, cy, 30, '#FFFFFF'), 350);
          }
        }, delay + 120);
      }
    }
    const damage = egg.maxHp - egg.hp;
    const balloonExtra = alive && fx.includes('balloon')
      ? '<div class="balloon-rope"><div class="balloon-knot"></div><svg class="balloon-string" width="14" height="44" viewBox="0 0 14 44"><path d="M7,0 Q13,11 7,22 Q1,33 7,44" stroke="#aaa" stroke-width="1.5" fill="none"/></svg></div>' : '';
    slot.innerHTML = (spawnFx && alive ? '<span class="spawn-burst" aria-hidden="true"></span>' + (egg.type === 'century' ? '<span class="spawn-beam" aria-hidden="true"></span>' : '') : '') +
      makeEggSVG(egg.type, (egg.broken || egg.expired) ? egg.maxHp : damage) +
      balloonExtra +
      eggLabel(egg.type, egg.hp, egg.maxHp, egg.broken || egg.expired) +
      (alive && fx.includes('timer') ? '<span class="egg-timer">' + formatTimer(egg.timer) + '</span>' : '');
    slot.setAttribute('data-idx', String(i));
    if (alive && fx.includes('balloon')) {
      slot.setAttribute('data-balloon', '1');
    } else if (alive) {
      slot.onclick = function() { smashEgg(i); };
    }
    tray.appendChild(slot);
    if (alive && fx.includes('runny')) {
      const angle = Math.random() * Math.PI * 2;
      runnySlots.push({ slot, x: pos.x, y: pos.y, vx: Math.cos(angle), vy: Math.sin(angle), idx: i });
    }
    if (alive && fx.includes('timer')) {
      timerSlots.push({ slot, idx: i });
    }
  });

  // Start runny egg drift
  startRunnyDrift(runnySlots, tW, tH);
  // Start timer countdowns
  startTimerCountdown(timerSlots);
  // Kick off idle wiggles
  initEggWiggles();
  showFirstTapHint(tray, positions);
}

// ==================== FIRST-TAP HINT (v3.12.14) ====================
// New players only: a bobbing "tap" pointer under one egg until the very first
// smash (Umami, Nov 2026: ~40% of game-started never recorded first-smash).
// A sibling in the tray, never a class on .egg-slot (smash-animation cascade
// rules), pointer-events:none so it can never eat a tap. smashEgg() removes it.
function showFirstTapHint(tray, positions) {
  if (G.firstSmashAt || G.totalEggs || G.totalEmpties) return;
  let idx = -1;
  G.roundEggs.forEach((e, i) => {
    const fx = e.effects || [];
    if (idx < 0 && !e.broken && !e.expired && !fx.includes('runny') && !fx.includes('balloon') && !fx.includes('teleport')) idx = i;
  });
  if (idx < 0) return;
  const pos = positions[idx];
  const big = (EGG_REGISTRY[G.roundEggs[idx].type] || {}).big;
  const hint = document.createElement('div');
  hint.className = 'first-tap-hint';
  hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<span class="first-tap-finger">👆</span><span class="first-tap-label">TAP!</span>';
  // Over the egg's lower-right, so it can only belong to this egg.
  hint.style.left = (pos.x + (big ? 80 : 58)) + 'px';
  hint.style.top = (pos.y + (big ? 72 : 52)) + 'px';
  tray.appendChild(hint);
}

// ==================== RUNNY EGG DRIFT ====================
// Module-level refs so the Page Visibility handler can restart loops after backgrounding.
let _runnyRAF = null;
let _activeRunnySlots = null, _activeTrayDims = null;

function startRunnyDrift(runnySlots, trayW, trayH) {
  if (_runnyRAF) cancelAnimationFrame(_runnyRAF);
  _runnyRAF = null;
  _activeRunnySlots = runnySlots;
  _activeTrayDims = { w: trayW, h: trayH };
  if (runnySlots.length === 0) return;

  const eW = 76, eH = 110;
  const pad = 6;
  // Speed scales with progress: base 1.4, +0.05 per completed stage
  const speed = 1.4 + (G.stagesCompleted || 0) * 0.05;

  // Use CSS standalone `translate` property (separate from `transform`) so the
  // runny-wobble animation's `rotate` property never conflicts with movement.
  for (const r of runnySlots) {
    r.slot.style.left = '0';
    r.slot.style.top = '0';
    r.slot.style.translate = r.x + 'px ' + r.y + 'px';
  }

  function tick() {
    if (document.hidden) { _runnyRAF = null; return; }
    let anyAlive = false;
    for (const r of runnySlots) {
      const egg = G.roundEggs && G.roundEggs[r.idx];
      if (!egg || egg.broken || egg.expired) { r.slot.classList.remove('runny'); continue; }
      anyAlive = true;

      r.x += r.vx * speed;
      r.y += r.vy * speed;

      // Bounce off tray walls
      if (r.x < pad) { r.x = pad; r.vx = Math.abs(r.vx); }
      if (r.x > trayW - eW - pad) { r.x = trayW - eW - pad; r.vx = -Math.abs(r.vx); }
      if (r.y < pad) { r.y = pad; r.vy = Math.abs(r.vy); }
      if (r.y > trayH - eH - pad) { r.y = trayH - eH - pad; r.vy = -Math.abs(r.vy); }

      // Small random wobble to direction
      r.vx += (Math.random() - 0.5) * 0.02;
      r.vy += (Math.random() - 0.5) * 0.02;
      // Normalize to keep constant speed
      const len = Math.sqrt(r.vx * r.vx + r.vy * r.vy);
      if (len > 0) { r.vx /= len; r.vy /= len; }

      r.slot.style.translate = r.x + 'px ' + r.y + 'px';
      // Keep the egg's stored position in step with where it actually is, so
      // any re-render (tab switch, tier change) — and teleport's "from" point —
      // uses the drifted spot instead of snapping back to the spawn point.
      egg._pos = { x: r.x, y: r.y };
    }
    if (anyAlive) _runnyRAF = requestAnimationFrame(tick);
    else _runnyRAF = null;
  }
  _runnyRAF = requestAnimationFrame(tick);
}

// ==================== TIMER EGG COUNTDOWN ====================
function formatTimer(t) {
  if (t <= 0) return '0:00';
  const sec = Math.floor(t);
  const ms = Math.floor((t - sec) * 100);
  return sec + ':' + (ms < 10 ? '0' : '') + ms;
}

let _timerInterval = null;
let _activeTimerSlots = null;

function startTimerCountdown(timerSlots) {
  if (_timerInterval) clearInterval(_timerInterval);
  _timerInterval = null;
  _activeTimerSlots = timerSlots;
  if (timerSlots.length === 0) return;

  const dt = 0.1; // 100ms tick — halves CPU vs 50ms, display still smooth
  _timerInterval = setInterval(() => {
    let anyAlive = false;
    for (const t of timerSlots) {
      const egg = G.roundEggs && G.roundEggs[t.idx];
      if (!egg || egg.broken || egg.expired) continue;
      if (!egg.effects || !egg.effects.includes('timer') || egg._timerStopped) continue;

      egg.timer -= dt;
      const timerEl = t.slot.querySelector('.egg-timer');
      if (timerEl) timerEl.textContent = formatTimer(egg.timer);

      if (egg.timer <= 0) {
        // Egg expired!
        egg.expired = true;
        G.timerMissed = (G.timerMissed || 0) + 1;
        t.slot.classList.add('broken');
        t.slot.classList.remove('timed', 'runny');
        t.slot.style.pointerEvents = 'none';
        const def = EGG_REGISTRY[egg.type] || EGG_REGISTRY.normal;
        msg('💨 ' + def.name + ' egg expired!', 'prizes');
        SFX.play('empty');
        checkAchievements();

        // Check if all eggs done
        if (G.roundEggs.every(e => e.broken || e.expired) && !_roundPending) {
          _roundPending = true;
          G.roundClears++;
          checkAchievements();
          setTimeout(() => newRound(), 600);
        }
        continue;
      }
      anyAlive = true;
    }
    if (!anyAlive) { clearInterval(_timerInterval); _timerInterval = null; }
  }, dt * 1000);
}

// ==================== MULTIPLIER QUEUE ====================
// All possible multiplier values (fixed order for badges)
const MULT_BADGE_VALUES = [2, 3, 5, 10, 50, 123];

// _selectedCounts: { 2: 1, 5: 2 } = one x2 and two x5 selected
function recalcActiveMult() {
  if (!G._selectedCounts) G._selectedCounts = {};
  let total = 0;
  for (const [val, count] of Object.entries(G._selectedCounts)) {
    total += parseInt(val) * count;
  }
  G.activeMult = total || 1;
  $id('active-mult').textContent = 'x' + G.activeMult;
}

function getMultCount(val) {
  return G.multQueue.filter(v => v === val).length;
}

function renderMultQueue() {
  const q = $id('mult-queue');
  q.innerHTML = '';
  if (!G._selectedCounts) G._selectedCounts = {};

  MULT_BADGE_VALUES.forEach(val => {
    // x123 is locked behind Top Hat purchase
    const locked123 = val === 123 && !hasBonus('unlock123');
    const owned = getMultCount(val);
    const selected = G._selectedCounts[val] || 0;
    const badge = document.createElement('span');
    badge.className = 'mult-chip' + (selected > 0 ? ' active' : '') + ((owned === 0 || locked123) ? ' muted' : '');
    let topLabel, bottomLabel;
    if (locked123) {
      topLabel = '?'; bottomLabel = '';
    } else if (owned === 0) {
      topLabel = 'x' + val; bottomLabel = '';
    } else if (selected > 0) {
      topLabel = 'x' + val; bottomLabel = selected + '/' + owned;
    } else {
      topLabel = 'x' + val; bottomLabel = String(owned);
    }
    badge.innerHTML = '<span class="mc-val">' + topLabel + '</span>' +
      (bottomLabel ? '<span class="mc-count">' + bottomLabel + '</span>' : '');
    if (owned > 0) {
      badge.addEventListener('click', () => {
        if (typeof _rageActive !== 'undefined' && _rageActive) { if (typeof stopMonkeyRage === 'function') stopMonkeyRage(); return; }
        if (!G._selectedCounts[val]) G._selectedCounts[val] = 0;
        if (G._selectedCounts[val] < owned) {
          G._selectedCounts[val]++;
        } else {
          G._selectedCounts[val] = 0;
        }
        SFX.play('mult');
        recalcActiveMult();
        renderMultQueue();
      });
    }
    q.appendChild(badge);
  });
  recalcActiveMult();
}

function updateStarBtn() {
  const btn = $id('star-btn');
  const need = starfallCost();
  if (!isStarfallUnlocked()) {
    btn.disabled = true;
    btn.classList.remove('star-ready', 'star-muted');
    $id('star-count').textContent = '🔒';
    $id('star-hint').textContent = 'Finish\nStage 1';
    $id('star-count').parentElement.querySelector('.starfall-icon').textContent = '';
    return;
  }
  $id('star-count').parentElement.querySelector('.starfall-icon').textContent = '⭐';
  const hasEnough = G.starPieces >= need;
  const ready = hasEnough && G.roundEggs && !G.roundEggs.every(e => e.broken || e.expired) && !_spawningRound;
  btn.disabled = !ready;
  btn.classList.toggle('star-ready', hasEnough);
  btn.classList.toggle('star-muted', !hasEnough);
  $id('star-count').textContent = G.starPieces + ' / ' + need;
  $id('star-hint').textContent = ready ? 'Tap!' : '';
}

// ==================== UI RENDERING ====================
function updateResources() {
  animateGoldTo(G.gold);
  $id('res-b').textContent = G.crystalBananas;
  $id('res-f').textContent = G.feathers;
  if (G.crystalBananas > 0) G._bananasEverShown = true;
  $id('res-b-wrap').style.display = G._bananasEverShown ? '' : 'none';
  $id('res-f-wrap').style.display = G.monkeys?.[0]?.completed ? '' : 'none';

  // Hammer row with color + timer
  const hRow = $id('hammer-row');
  const hexed = typeof _regenPauseTimer !== 'undefined' && _regenPauseTimer !== null;
  let hText = '🔨 Hammers: ' + G.hammers + '/' + G.maxH;
  if (hexed) {
    hText += ' paused';
  } else if (G.hammers < G.maxH) {
    hText += ' (' + G.regenCD + 's)';
  }
  // Beginner boost marker (v3.12.11): the log line scrolls away, this stays.
  const boost = typeof beginnerBoostActive === 'function' && beginnerBoostActive();
  if (boost) hText += ' 🐣';
  hRow.textContent = hText;
  hRow.title = boost ? 'Beginner boost: faster hammer refill until you finish ' + CONFIG.beginnerBoost.stages + ' stages' : '';
  hRow.className = 'hammer-row' + (hexed ? ' hexed' : G.hammers === 0 ? ' zero' : G.hammers < G.maxH ? ' regen' : ' full');

  updateStarBtn();
  updateOverallProgress();
  if (typeof checkSpyglassHint === 'function') checkSpyglassHint();
  if (typeof updateSkillBtns === 'function') updateSkillBtns();
}

const _OVERALL_QUOTES = [
  '🥚 Every smash brings you closer!',
  '🐵 The monkeys approve of your technique!',
  '⭐ You\'re on fire — keep smashing!',
  '🔨 Swing that hammer like you mean it!',
  '💪 No egg can withstand your power!',
  '🌟 Legendary egg-breaker in the making.',
  '🐒 The monkeys are cheering for you!',
  '🦍 Power. Grace. Devastation.',
  '🥚 Have you tried talking to the eggs first?',
  '🍌 Banana is earned, not given.',
  '⚖️ The eggs have been found guilty.',
  '👑 Future hall-of-famer detected!',
  '🎯 Precision. Power. Protein.',
  '🔮 The crystal ball shows... more smashing.',
  '💎 Diamond hands. Ruby eggs.',
  '🌀 100 hits on a century egg? That\'s dedication.',
  '🥚 Somewhere, an egg just shivered.',
  '🐣 That was someone\'s future pet!',
  '🎉 You\'re basically a professional now.',
  '🌟 These eggs never stood a chance.',
  '🍳 Not all eggs are destined for breakfast.',
  '🐵 Mr. Monkey rates your form: 10/10.',
  '⚡ The hammer yearns to be swung.',
  '🥚 Eggcelent work. Absolutely eggcelent.',
  '🏆 Collecting glory, one smash at a time.',
];
let _lastQuoteIdx = -1;
let _overallQuoteText = null;  // set once per modal open; null = not yet opened

function _nextQuote() {
  let idx;
  do { idx = Math.floor(Math.random() * _OVERALL_QUOTES.length); } while (idx === _lastQuoteIdx);
  _lastQuoteIdx = idx;
  return _OVERALL_QUOTES[idx];
}

function updateOverallProgress() {
  let totalItems = 0, foundItems = 0;
  let totalStages = 0, doneStages = 0;
  let unlockedMonkeys = 0;

  MONKEY_DATA.forEach((m, mi) => {
    const mp = G.monkeys[mi];
    if (mp.unlocked) unlockedMonkeys++;
    m.stages.forEach((s, si) => {
      totalStages++;
      const items = s.collection.items;
      totalItems += items.length;
      if (mp.unlocked && mp.collections[si]) {
        foundItems += mp.collections[si].filter(Boolean).length;
      }
      if (mp.unlocked && mp.tiers && mp.tiers[si] >= 3) {
        doneStages++;
      }
    });
  });

  // One-time shop unlockables
  const totalShop = SHOP_HAMMERS.filter(h => h.cost > 0).length
    + SHOP_HATS.filter(h => h.cost > 0).length
    + SHOP_SUPPLIES.filter(s => s.unique).length;
  const ownedShop = (G.ownedHammers || []).filter(id => id !== 'default').length
    + (G.ownedHats || []).filter(id => id !== 'none').length
    + SHOP_SUPPLIES.filter(s => s.unique).reduce((n, s) => n + ((s.id === 'fastregen' ? G.fastRegen : G['owned_' + s.id]) ? 1 : 0), 0);

  const achIds = new Set(ACHIEVEMENT_DATA.map(a => a.id));
  const totalGoals = ACHIEVEMENT_DATA.length;
  const doneGoals = (G.achieved || []).filter(id => achIds.has(id)).length;

  const totalSkills = 3;
  const masteredSkills = [0, 1, 2].filter(i =>
    (G.skillsUnlocked || [])[i] && ((G.skillUpgrades || [0,0,0])[i] || 0) >= 2
  ).length;

  // Hammer mastery: every special hammer at max level (mastery.js)
  const hm = (typeof hammerMasteryStats === 'function') ? hammerMasteryStats() : { maxed: 0, total: 0 };
  const totalHammerMastery = hm.total, masteredHammers = hm.maxed;

  // The Egg: every Blessing earned (layer 50) — counted whether or not it is unlocked yet
  const totalBlessings = CONFIG.theEgg.blessings.length;
  const eggBlessed = (G.theEgg && Array.isArray(G.theEgg.blessed))
    ? CONFIG.theEgg.blessings.filter(b => G.theEgg.blessed.indexOf(b.layer) !== -1).length : 0;

  const grand = totalItems + totalShop + totalGoals + totalSkills + totalHammerMastery + totalBlessings;
  const grandFound = foundItems + ownedShop + doneGoals + masteredSkills + masteredHammers + eggBlessed;
  const pct = grand > 0 ? Math.floor((grandFound / grand) * 100) : 0;
  $id('overall-pct').textContent = pct + '%';
  $id('overall-fill').style.width = pct + '%';
  // Label left / value right rows: the long "Hammers mastered" label used to
  // overflow the modal on a phone as a single nowrap line (v3.10.13).
  const row = (label, a, b) => '<span><em>' + label + '</em><strong>' + a + '/' + b + '</strong></span>';
  $id('overall-detail').innerHTML =
    row('Items', foundItems, totalItems) +
    row('Stages', doneStages, totalStages) +
    row('Monkeys', unlockedMonkeys, MONKEY_DATA.length) +
    row('Shop', ownedShop, totalShop) +
    row('Goals', doneGoals, totalGoals) +
    row('Skills mastered', masteredSkills, totalSkills) +
    row('Hammers mastered', masteredHammers, totalHammerMastery) +
    row('Egg blessings', eggBlessed, totalBlessings);

  const quoteEl = $id('overall-quote');
  if (quoteEl) {
    if (pct >= 100) {
      quoteEl.classList.add('thank-you');
      quoteEl.textContent = '🏆 You did it. Every egg smashed, every stage mastered, every monkey unlocked. This is no small thing — thank you for playing, and for making this little tribute mean something.';
    } else if (_overallQuoteText !== null) {
      quoteEl.classList.remove('thank-you');
      quoteEl.textContent = _overallQuoteText;
    }
  }
}

let _allStagesBannerTimer = null;
let _completedBannerDismissedForMonkey = -1;

function updateStageBar() {
  const prog = curProgress();
  const si = curActiveStage();
  const stage = curStage();
  const items = stage.collection.items;
  const collected = prog.collections[si];
  const found = collected.filter(Boolean).length;
  const total = items.length;
  const tier = (prog.tiers && prog.tiers[si]) || 0;

  $id('stage-name').textContent = stage.legend ? '👑 Legend: ' + stage.name : 'Stage ' + (si + 1) + ': ' + stage.name;
  const tierEl = $id('stage-tier');
  if (tier >= 3) {
    tierEl.textContent = '✅ Done';
    tierEl.className = 'stage-tier complete';
    tierEl.classList.remove('hidden');
  } else {
    tierEl.textContent = '';
    tierEl.className = 'stage-tier hidden';
  }

  const pct = Math.min(100, (found / total) * 100);
  const fill = $id('stage-fill');
  fill.style.width = pct + '%';
  fill.className = 'prog-fill' + (found >= total ? ' complete' : '');

  // Progress bar "next stage" hint — only when viewing a completed stage with a next one
  const nextIdx = si + 1;
  const hasNext = tier >= 3 && nextIdx <= prog.stage && nextIdx < curMonkey().stages.length;
  if (tier >= 3) {
    $id('stage-detail').textContent = hasNext ? 'next stage ▶' : found + '/' + total + ' items';
  } else {
    $id('stage-detail').textContent = found + '/' + total + ' items';
  }
  $id('stage-bar').classList.toggle('stage-complete-hint', hasNext);

  const banner = $id('stage-complete-banner');
  if (banner) {
    // `completed` = every core stage done; the legend stage (v3.12.0) may still
    // be open, and then "all stages complete" would be untrue.
    const allDone = prog.completed && nextUncompletedStageIdx() < 0;
    const alreadyDismissed = allDone && _completedBannerDismissedForMonkey === G.activeMonkey;
    if (alreadyDismissed) {
      clearTimeout(_allStagesBannerTimer);
      _allStagesBannerTimer = null;
      banner.classList.add('hidden');
    } else {
      const showBanner = allDone || tier >= 3;
      if (allDone) {
        // Show once and start a single timer — never reset it on subsequent taps
        banner.classList.remove('hidden');
        banner.textContent = 'all stages complete — unlock a new monkey';
        if (!_allStagesBannerTimer) {
          _allStagesBannerTimer = setTimeout(() => {
            banner.classList.add('hidden');
            _completedBannerDismissedForMonkey = G.activeMonkey;
            _allStagesBannerTimer = null;
          }, 15000);
        }
      } else {
        clearTimeout(_allStagesBannerTimer);
        _allStagesBannerTimer = null;
        banner.classList.toggle('hidden', !showBanner);
        if (showBanner) banner.textContent = 'stage complete — tap to continue';
      }
    }
  }
}

function flashTierUp(newTier) {
  if (newTier < 3) return;
  const fill  = $id('stage-fill');
  const track = fill ? fill.parentElement : null;
  const badge = $id('stage-tier');
  if (!track || !badge) return;

  track.classList.remove('tier-glow-complete');
  badge.classList.remove('tier-badge-pop');
  void track.offsetWidth;
  void badge.offsetWidth;

  track.classList.add('tier-glow-complete');
  badge.classList.add('tier-badge-pop');
  track.addEventListener('animationend', () => track.classList.remove('tier-glow-complete'), { once: true });
  badge.addEventListener('animationend', () => badge.classList.remove('tier-badge-pop'), { once: true });
}

function renderAll() {
  const monkey = curMonkey();
  const avatarEl = $id('monkey-avatar');
  const hatId = G.hat && G.hat !== 'none' ? G.hat : null;
  const avatarSrc = (hatId && monkey.hatImgs && monkey.hatImgs[hatId]) || monkey.img;
  if (avatarSrc) {
    avatarEl.innerHTML = '<img src="' + avatarSrc + '" alt="Monkey avatar" style="width:100%;height:100%;object-fit:cover">';
  } else {
    avatarEl.textContent = monkey.emoji;
  }
  $id('monkey-subtitle').textContent = monkey.name;
  _syncSoundUI(SFX.isOn());
  _syncMusicUI(MUSIC.isOn());

  // Apply per-monkey tray background
  const wrap = $id('egg-tray-wrap');
  if (wrap) wrap.style.setProperty('--monkey-bg', 'url(img/background/' + monkey.id + '.svg)');

  updateResources();
  updateStageBar();
  updateHammerSVG();
  renderEggTray();
  renderMultQueue();
  renderAlbum();
  renderMonkeys();
  renderShop();
  updateAutoBuyBtn();
  renderStats();
  renderAchievements();
  checkDaily();
}

function renderAlbum() {
  const monkey = curMonkey();
  const prog = curProgress();
  const stagesDiv = $id('album-stages');
  stagesDiv.innerHTML = '';

  // Banner only once every stage is complete, the legend stage included
  const allDone = monkey.stages.length > 0 && monkeyFullyComplete(monkey, prog);
  if (allDone) {
    const banner = document.createElement('div');
    banner.className = 'album-complete-banner';
    banner.innerHTML =
      '<span>' + monkey.name + ' adventure completed! 🎉</span>' +
      '<button class="album-try-monkey-btn">Try a new monkey ▶</button>';
    banner.querySelector('button').addEventListener('click', () => {
      document.querySelector('[data-tab="monkeys"]').click();
    });
    stagesDiv.appendChild(banner);
  }

  monkey.stages.forEach((stage, i) => {
    const btn = document.createElement('button');
    btn.className = 'album-stage-btn';
    const tier = (prog.tiers && prog.tiers[i]) || 0;
    const unlocked = i <= prog.stage;
    // Color by tier
    if (!unlocked)     btn.classList.add('locked');
    else if (tier >= 3) btn.classList.add('complete');   // green
    else if (tier >= 2) btn.classList.add('tier-gold');   // gold
    else if (tier >= 1) btn.classList.add('tier-silver'); // silver
    else                btn.classList.add('tier-bronze'); // bronze/gray
    if (i === curActiveStage()) btn.classList.add('active');
    btn.textContent = stage.legend ? '👑 ' + stage.name : (i + 1) + '. ' + stage.name;
    btn.disabled = !unlocked;
    if (unlocked) {
      btn.addEventListener('click', () => {
        if (i === curActiveStage() && btn.classList.contains('active')) {
          // Tapping the already-selected stage navigates back to Play
          document.querySelector('.nav-play').click();
          return;
        }
        switchStage(i);
        renderAlbumStage(i);
      });
    }
    stagesDiv.appendChild(btn);
  });

  renderAlbumStage(curActiveStage());
}

function featherCost(rarity, stageIdx) {
  const C = CONFIG;
  const rarityKey = rarity === 1 ? 'common' : rarity === 2 ? 'uncommon' : 'rare';
  const base = C.featherItemCost[rarityKey];
  const overallProgress = (G.stagesCompleted || 0) + stageIdx;
  const legend = isLegendStage(curMonkey(), stageIdx) ? C.legendStage.featherCostMult : 1;
  return Math.round(base * Math.pow(C.featherStageMultiplier, overallProgress) * legend);
}

function renderAlbumStage(stageIdx) {
  const monkey = curMonkey();
  const prog = curProgress();
  const stage = monkey.stages[stageIdx];
  const collected = prog.collections[stageIdx] || [];
  const div = $id('album-items');

  const foundCount = collected.filter(Boolean).length;
  const totalItems = stage.collection.items.length;

  let html = '';
  if (foundCount >= totalItems) {
    html += '<div class="pity-bar complete"><span class="pity-label">Collection complete!</span></div>';
  }
  html += '<div class="album-grid">';
  stage.collection.items.forEach((item, i) => {
    const found = collected[i];
    const rarityClass = 'rarity-' + item[2];
    const rarityLabel = ['', 'Common', 'Uncommon', 'Rare'][item[2]];
    const cost = featherCost(item[2], stageIdx);

    const quote = (item[3] || '').replace(/^"+|"+$/g, '');
    const tipText = found
      ? item[1] + (quote ? ' — ' + quote : '')
      : (quote ? '??? — ' + quote : '???');
    const tipEsc = tipText.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;');
    html += '<div class="album-item ' + (found ? 'found' : 'locked') + '" data-tip="' + tipEsc + '">';
    html += '<div class="album-item-row1">';
    html += '<span class="item-emoji">' + (found ? item[0] : '❓') + '</span>';
    html += '<div class="album-item-name-wrap">';
    html += '<span class="item-name">' + (found ? item[1] : '???') + '</span>';
    html += '<span class="album-rarity ' + rarityClass + '">' + rarityLabel + '</span>';
    html += '</div>';
    html += '</div>';
    if (!found && G.monkeys[0]?.completed) {
      html += '<button class="feather-buy-btn" data-stage="' + stageIdx + '" data-idx2="' + i + '" data-cost="' + cost + '">' +
        '🪶 ' + cost + '</button>';
    }
    html += '</div>';
  });
  html += '</div>';
  div.innerHTML = html;

  // Event delegation for buy buttons (desktop)
  div.onclick = (e) => {
    const btn = e.target.closest('.feather-buy-btn');
    if (btn) buyAlbumItem(parseInt(btn.dataset.stage), parseInt(btn.dataset.idx2), parseInt(btn.dataset.cost));
  };

  // Update active button
  document.querySelectorAll('.album-stage-btn').forEach((b, i) => {
    b.classList.toggle('active', i === stageIdx);
  });
}

function renderMonkeys() {
  const grid = $id('monkey-grid');
  grid.innerHTML = '';
  MONKEY_DATA.forEach((m, i) => {
    const mp = G.monkeys[i];
    const isActive = i === G.activeMonkey;
    const card = document.createElement('div');

    // Check if unlock requirements are met (split: monkey-list req vs egg-count req)
    const req = m.unlockRequires;
    const monkeyReqMet = !req ||
      (!req.hammer || G.ownedHammers.includes(req.hammer)) &&
      (!req.monkey || (() => { const ri = MONKEY_DATA.findIndex(x => x.id === req.monkey); return ri !== -1 && G.monkeys[ri]?.unlocked; })()) &&
      (!req.monkeys || req.monkeys.every(id => { const ri = MONKEY_DATA.findIndex(x => x.id === id); return ri !== -1 && G.monkeys[ri]?.unlocked; }));
    const eggsReqMet = !req?.totalEggs || (G.totalEggs || 0) >= req.totalEggs;
    const reqMet = monkeyReqMet && eggsReqMet;

    // Mystery card — monkey requirements not met and not yet unlocked
    if (!mp.unlocked && !monkeyReqMet) {
      card.className = 'monkey-card mystery';
      card.innerHTML =
        '<span class="m-emoji">❓</span>' +
        '<span class="m-name">???</span>' +
        '<span class="m-perk mystery-hint">' + (req.hint || 'Hidden monkey') + '</span>';
      grid.appendChild(card);
      return;
    }

    // Egg-milestone card — monkeys unlocked but egg count not reached yet
    if (!mp.unlocked && monkeyReqMet && !eggsReqMet) {
      const eggPct = Math.min(100, Math.floor((G.totalEggs || 0) / req.totalEggs * 100));
      card.className = 'monkey-card egg-milestone';
      let eggInner = m.img
        ? '<div class="m-emoji m-avatar-wrap"><img src="' + m.img + '" alt="' + m.name + '"></div>'
        : '<span class="m-emoji">' + m.emoji + '</span>';
      eggInner += '<span class="m-name">' + m.name + '</span>';
      eggInner += '<span class="m-perk">' + m.perkDesc + '</span>';
      eggInner += '<span class="m-progress">🥚 ' + (G.totalEggs || 0).toLocaleString() + ' / ' + req.totalEggs.toLocaleString() + ' eggs smashed</span>';
      eggInner += '<div class="m-prog-track"><div class="m-prog-fill" style="width:' + eggPct + '%"></div></div>';
      eggInner += '<span class="m-cost">' + m.cost + ' 🍌 Crystal Bananas</span>';
      card.innerHTML = eggInner;
      grid.appendChild(card);
      return;
    }

    card.className = 'monkey-card' + (isActive ? ' active' : '');

    let inner = m.img
      ? '<div class="m-emoji m-avatar-wrap"><img src="' + m.img + '" alt="' + m.name + '"></div>'
      : '<span class="m-emoji">' + m.emoji + '</span>';
    inner += '<span class="m-name">' + m.name + '</span>';
    inner += '<span class="m-perk">' + m.perkDesc + '</span>';

    if (mp.unlocked) {
      const stageNum = mp.completed ? m.stages.length : mp.stage + 1;
      let totalItems = 0, foundItems = 0;
      m.stages.forEach((s, si) => {
        totalItems += s.collection.items.length;
        if (mp.collections[si]) foundItems += mp.collections[si].filter(Boolean).length;
      });
      const pct = totalItems > 0 ? Math.floor(foundItems / totalItems * 100) : 0;
      const isDone = mp.completed;
      // Completed monkeys whose legend stage (v3.12.0) is still open say so
      const legendIdx = m.stages.findIndex(st => st.legend);
      const legendOpen = isDone && legendIdx >= 0 && ((mp.tiers || [])[legendIdx] || 0) < 3;
      // One line in both states so the progress bars line up across cards
      // ("✅ Stage 9/9 — 100%" used to wrap and push the bar down).
      inner += '<span class="m-progress' + (isDone ? ' done' : '') + '">' +
        (isDone ? (legendOpen ? '👑 Legend open' : '✅ Complete') : 'Stage ' + stageNum + '/' + m.stages.length + ' — ' + pct + '%') + '</span>';
      inner += '<div class="m-prog-track"><div class="m-prog-fill' + (isDone ? ' done' : '') + '" style="width:' + pct + '%"></div></div>';
      if (i === 0 && !mp.completed) inner += '<span class="m-monkey-note">Complete stages to unlock features</span>';
      inner += '<button class="monkey-enter-btn' + (isActive ? ' monkey-btn-active' : '') + '" data-enter="' + i + '">' +
        (isActive ? '▶ Playing' : '▶ Play') + '</button>';
    } else {
      inner += '<span class="m-cost">' + m.cost + ' 🍌 Crystal Bananas</span>';
      inner += '<button class="monkey-unlock-btn" data-unlock="' + i + '">Unlock</button>';
    }

    card.innerHTML = inner;

    // Attach handlers AFTER innerHTML — only button clicks trigger selection (no card onclick)
    if (mp.unlocked) {
      const enterBtn = card.querySelector('.monkey-enter-btn');
      if (enterBtn) enterBtn.onclick = function(e) {
        e.stopPropagation();
        if (!isActive) switchMonkey(i);
        document.querySelector('[data-tab="play"]').click();
      };
    }
    if (!mp.unlocked) {
      const btn = card.querySelector('.monkey-unlock-btn');
      if (btn) btn.onclick = function(e) { e.stopPropagation(); unlockMonkey(i); };
    }

    grid.appendChild(card);
  });
}

// ==================== SHOP UI ====================
// Bonus descriptions for tooltips
const BONUS_INFO = {
  lessEmpty:    { stat: 'Empty egg chance',   effect: 'x0.4 (60% reduction)', unit: '' },
  moreStars:    { stat: 'Star piece weight',  effect: 'x1.15 (+15%)',         unit: '' },
  moreFeathers: { stat: 'Feather weight',     effect: 'x1.2 (+20%)',          unit: '' },
  moreItems:    { stat: 'Item drop weight',   effect: 'x1.1 (+10%)',          unit: '' },
  moreGold:     { stat: 'Gold value',         effect: 'x1.2 (+20%)',          unit: '' },
  freeEgg:      { stat: 'Free hit chance',    effect: '10%',                  unit: '' },
  allfather:    { stat: 'All prizes',         effect: '+10% gold, stars & feathers', unit: '' },
  goldBoost:    { stat: 'Gold value',         effect: 'x1.1 (+10%)',          unit: '' },
  starBoost:    { stat: 'Star piece weight',  effect: 'x1.1 (+10%)',          unit: '' },
  unlock123:    { stat: 'x123 multiplier',      effect: 'Unlocked',            unit: '' },
  doubleHit:    { stat: 'Double hit chance',    effect: '5%',                  unit: '' },
  itemBoost:    { stat: 'Item drop weight',   effect: 'x1.15 (+15%)',         unit: '' },
};


function renderShop() {
  // Hammers
  const hGrid = $id('shop-hammers');
  hGrid.innerHTML = '';
  SHOP_HAMMERS.forEach(h => {
    if (h.cost === 0) return;
    const owned = G.ownedHammers.includes(h.id);
    const isCursor = G.hammer === h.id;
    const card = document.createElement('div');
    card.className = 'shop-card' + (owned ? ' owned' : '') + (isCursor ? ' equipped' : '') + (!owned && G.gold >= h.cost ? ' can-afford' : '');
    card.dataset.id = h.id;
    card.innerHTML =
      '<span class="s-hammer">' + makeHammerSVG(h.id) + '</span>' +
      '<span class="s-name">' + h.name + '</span>' +
      '<span class="s-desc">' + h.desc + '</span>' +
      (owned
        ? (typeof hammerCardMastery === 'function' ? hammerCardMastery(h.id) : '') + '<span class="s-status">' + (isCursor ? 'TRAINING' : 'OWNED') + '</span>'
        : '<span class="s-cost">' + formatNum(h.cost) + ' 🪙</span>');
    card.addEventListener('click', () => buyShopItem('hammer', h.id));
    hGrid.appendChild(card);
  });

  // Hats
  const hatGrid = $id('shop-hats');
  hatGrid.innerHTML = '';
  SHOP_HATS.forEach(h => {
    if (h.cost === 0) return;
    const owned      = G.ownedHats.includes(h.id);
    const isEquipped = G.hat === h.id;
    const card = document.createElement('div');
    card.className = 'shop-card' + (owned ? ' owned' : '') + (isEquipped ? ' equipped' : '') + (!owned && G.gold >= h.cost ? ' can-afford' : '');
    card.dataset.id = h.id;
    card.innerHTML =
      '<span class="s-emoji">' + h.emoji + '</span>' +
      '<span class="s-name">' + h.name + '</span>' +
      '<span class="s-desc">' + h.desc + '</span>' +
      (isEquipped
        ? '<span class="s-status">EQUIPPED</span>'
        : owned
          ? '<span class="s-status">OWNED</span>'
          : '<span class="s-cost">' + formatNum(h.cost) + ' 🪙</span>');
    card.addEventListener('click', () => buyShopItem('hat', h.id));
    hatGrid.appendChild(card);
  });

  // Consumables vs Upgrades
  const cGrid = $id('shop-consumables');
  const uGrid = $id('shop-upgrades');
  cGrid.innerHTML = '';
  uGrid.innerHTML = '';
  SHOP_SUPPLIES.forEach(s => {
    const isOwned = s.unique && (s.id === 'fastregen' ? G.fastRegen : G['owned_' + s.id]);
    const isFree = s.id === 'hammers20' && !G.shopHammers20;
    const hasToggle = isOwned && s.id === 'spyglass';
    const isOn = G.spyglass_on !== false;
    const card = document.createElement('div');
    card.className = 'shop-card' + (isOwned ? ' owned' : '') + (!isOwned && (isFree || G.gold >= s.cost) ? ' can-afford' : '');
    card.dataset.id = s.id;
    card.innerHTML =
      '<span class="s-emoji">' + s.emoji + '</span>' +
      '<span class="s-name">' + s.name + '</span>' +
      (s.desc ? '<span class="s-desc">' + s.desc + '</span>' : '') +
      (hasToggle
        ? '<button class="shop-toggle ' + (isOn ? 'on' : 'off') + '" onclick="event.stopPropagation();toggleSpyglass()">' + (isOn ? '🔍 ON' : '🔍 OFF') + '</button>'
        : isOwned
          ? '<span class="s-status">OWNED</span>'
          : isFree
            ? '<span class="s-cost" style="color:var(--green)">Free!</span>'
            : (function() {
                // Quantity toggle: consumable cards price the whole batch.
                // typeof-guard: game.js's boot renderShop() runs before
                // shop.js's top level assigns _shopQty (bundle order).
                const q = (typeof _shopQty === 'undefined' || s.unique) ? 1 : _shopQty;
                const n = q === 'max' || !q ? 1 : q;
                return '<span class="s-cost">' + formatNum(s.cost * n) + ' 🪙' +
                       (n > 1 ? ' <span class="s-qty-tag">×' + n + '</span>' : '') + '</span>';
              })());
    if (!isOwned) card.addEventListener('click', () => buyShopItem('supply', s.id));
    (s.unique ? uGrid : cGrid).appendChild(card);
  });

  // Auto-Smasher (idle.js) — its own section, leveled upgrades, gold only
  const aGrid = $id('shop-autotap');
  if (aGrid) aGrid.innerHTML = '';
  if (typeof SHOP_AUTOTAP !== 'undefined' && aGrid) {
    const st = autoTapState();
    const available = autoTapUnlockAvailable();
    SHOP_AUTOTAP.forEach(s => {
      const price = autoTapPrice(s.id);
      const isUnlockCard = s.id === 'autotap';
      const locked = isUnlockCard ? !available : !st.unlocked;
      const maxed = price == null;
      const lvl = s.track ? (st[s.lvlKey] | 0) : 0;
      const maxLvl = s.track ? autoTapMaxLevel(s.track) : 0;
      let desc;
      if (isUnlockCard) {
        desc = locked ? 'Unlocks at Mr. Monkey stage ' + (CONFIG.autoTap.unlockStage + 1) : s.desc;
      } else {
        const now = s.fmt(_atLevelVal(s.track, lvl));
        desc = 'Lv ' + lvl + '/' + maxLvl + ' · ' + now + (maxed ? '' : ' → ' + s.fmt(_atLevelVal(s.track, lvl + 1)));
      }
      const card = document.createElement('div');
      card.className = 'shop-card' + (maxed ? ' owned' : '') + (locked ? ' locked' : '') + (!maxed && !locked && G.gold >= price ? ' can-afford' : '');
      card.dataset.id = s.id;
      card.innerHTML =
        '<span class="s-emoji">' + s.emoji + '</span>' +
        '<span class="s-name">' + s.name + '</span>' +
        '<span class="s-desc">' + desc + '</span>' +
        (maxed
          ? '<span class="s-status">' + (isUnlockCard ? 'OWNED' : 'MAXED') + '</span>'
          : locked
            ? '<span class="s-status">🔒</span>'
            : '<span class="s-cost">' + formatNum(price) + ' 🪙</span>');
      if (!maxed && !locked) card.addEventListener('click', () => buyShopItem('autotap', s.id));
      aGrid.appendChild(card);
    });
  }
}

// ==================== STATS / ACHIEVEMENTS ====================

function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function renderStats() {
  const total = Math.max(G.totalEggs, 1);
  const per100 = (n) => ((n || 0) / total * 100).toFixed(1);
  $id('life-stats').innerHTML = [
    ['Game started', formatDate(G.firstPlayDate || 0)],
    ['Eggs smashed', G.totalEggs],
    ['Empties', G.totalEmpties || 0],
    ['Gold earned', formatNum(G.totalGold)],
    ['Star pieces', G.totalStarPieces],
    ['Feathers', G.totalFeathers],
    ['Items found', G.totalItems],
    ['Biggest win', formatNum(G.biggestWin)],
    ['Highest mult', 'x' + G.highestMult],
    ['Starfalls', G.starfallsUsed],
    ['Collections', G.collectionsCompleted],
    ['Stages done', G.stagesCompleted],
    ['Round clears', G.roundClears],
    ['Runny eggs', G.runnySmashed || 0],
    ['Timer eggs', G.timerSmashed || 0],
    ['Timer missed', G.timerMissed || 0],
    ['Centuries', G.centurySmashed || 0],
    ['Hexes hit', G.hexesHit || 0],
    ['Balloons', G.balloonPopped || 0],
    ['Longest streak', G.longestStreak || 0],
    ['— hammers —', ''],
    ['Hit wall (0 left)', G.hammersDepleted || 0],
    ['Bought +5 hammers', G.shopHammers5 || 0],
    ['Bought +20 hammers', G.shopHammers20 || 0],
    ['Milestone hammers', G.tierHammerRefills || 0],
    ['Daily hammers', G.dailyHammerTotal || 0],
    ['— multipliers —', ''],
    ['Mults dropped', G.multDropped || 0],
    ['Mults used', G.multUsed || 0],
    ['x5 mults bought', G.shopMult5 || 0],
    ['— per 100 eggs —', ''],
    ['Items / 100', per100(G.totalItems)],
    ['Silver / 100', per100(G.silverSmashed)],
    ['Gold / 100', per100(G.goldSmashed)],
    ['Crystal / 100', per100(G.crystalSmashed)],
    ['Ruby / 100', per100(G.rubySmashed)],
    ['Black / 100', per100(G.blackSmashed)],
    ['Century / 100', per100(G.centurySmashed)],
  ].map(([k, v]) => '<span>' + k + '</span><strong>' + v + '</strong>').join('');
}

// Check if a trophy should be hidden (belongs to an undiscovered egg type)
function isTrophyHidden(a) {
  const secretEggs = CONFIG.eggTypes.filter(d => !isEggDiscovered(d.id));
  return secretEggs.some(d => a.id.startsWith(d.id + '_'));
}

function renderPremiumShop() {
  loadPremium(); // always read authoritative PREMIUM_KEY before rendering
  const panel = $id('panel-premium');
  if (!panel) return;
  panel.innerHTML =
    '<div class="premium-header">' +
      '<div class="premium-title">💎 Premium</div>' +
      '<div class="premium-sub">Support the game &amp; speed up your adventure</div>' +
    '</div>' +
    '<div class="premium-grid">' +
    PREMIUM_PRODUCTS.map(function(p) {
      const bought = p.oneTime && (p.boughtKey ? G[p.boughtKey] : G['premium_' + p.id]);
      return (
        '<div class="premium-card' + (p.featured ? ' featured' : '') + (bought ? ' bought' : '') + '">' +
          '<div class="premium-emoji">' + p.emoji + '</div>' +
          '<div class="premium-name">' + p.name + (p.oneTime ? ' <span class="one-time-badge">ONCE</span>' : '') + '</div>' +
          '<div class="premium-desc">' + p.desc + '</div>' +
          '<div class="premium-price">' + p.price + '</div>' +
          '<div class="premium-divider"></div>' +
          (bought
            ? '<div class="premium-owned">✓ Purchased</div><div class="premium-active-desc">' + p.desc + '</div>'
            : '<div id="buy-slot-' + p.id + '" class="buy-slot-wrap"></div>'
          ) +
        '</div>'
      );
    }).join('') +
    '</div>' +
    '<div class="premium-info">' +
      '<span class="premium-info-icon">ⓘ</span>' +
      '<span>Purchases sync across devices when linked to Google. ' +
      'Resetting your progress or unlinking your account will <strong>not</strong> remove your premium items.</span>' +
    '</div>' +
    '<div class="premium-restore">' +
      '<button class="restore-btn" onclick="restorePurchases()">Restore Purchases</button>' +
      '<button class="restore-btn pay-debug-btn" onclick="showPayLog()">Debug Log</button>' +
    '</div>';
  setTimeout(initPremiumShop, 50);
}

function renderAchievements() {
  const grid = $id('achieve-grid');
  grid.innerHTML = '';
  ACHIEVEMENT_DATA.forEach(a => {
    const hidden = isTrophyHidden(a);
    const unlocked = G.achieved.includes(a.id);
    const card = document.createElement('div');
    card.className = 'achieve-card ' + (unlocked ? 'unlocked' : 'locked');
    if (hidden) {
      card.innerHTML =
        '<span class="a-icon">❓</span>' +
        '<div class="a-info"><span class="a-name">???</span>' +
        '<span class="a-desc">Discover a new egg type to reveal</span></div>';
    } else {
      const rewardLabel = a.reward ? a.reward.label : '';
      card.innerHTML =
        '<span class="a-icon">' + a.icon + '</span>' +
        '<div class="a-info"><span class="a-name">' + a.name + '</span> ' +
        '<span class="a-desc">' + a.desc + '</span>' +
        (rewardLabel ? ' <span class="a-reward">' + rewardLabel + '</span>' : '') +
        '</div>';
    }
    grid.appendChild(card);
  });

  // Secrets section
  const sGrid = $id('secrets-grid');
  sGrid.innerHTML = '';
  SECRET_ACHIEVEMENTS.forEach(a => {
    const unlocked = G.achieved.includes(a.id);
    const card = document.createElement('div');
    card.className = 'achieve-card ' + (unlocked ? 'unlocked' : 'locked');
    if (unlocked) {
      const rewardLabel = a.reward ? a.reward.label : '';
      card.innerHTML =
        '<span class="a-icon">' + a.icon + '</span>' +
        '<div class="a-info"><span class="a-name">' + a.name + '</span> ' +
        '<span class="a-desc">' + a.desc + '</span>' +
        (rewardLabel ? ' <span class="a-reward">' + rewardLabel + '</span>' : '') +
        '</div>';
    } else {
      card.innerHTML =
        '<span class="a-icon">🔮</span>' +
        '<div class="a-info"><span class="a-name">???</span>' +
        '<span class="a-desc">Hidden secret</span></div>';
    }
    sGrid.appendChild(card);
  });
}

// ==================== DAILY CALENDAR ====================
function _dailyLabel(r) {
  if (!G.owned_doubledaily || r.type === 'goldmagnet') return r.label;
  const v = r.val * 2;
  switch (r.type) {
    case 'gold':     return '+' + v.toLocaleString() + ' gold';
    case 'hammers':  return '+' + v + ' hammers';
    case 'feathers': return '+' + v + ' feathers';
    case 'maxH':     return '+' + v + ' max 🔨';
    case 'banana':   return '+' + v + (v === 1 ? ' banana' : ' bananas');
    default:         return r.label;
  }
}

// ==================== SKILLS ====================
const _SKILL_DEFS = [
  {
    icon: '<img src="img/rage_monkey.png" class="skill-rage-img" alt="Monkey Rage">',
    name: 'Monkey Rage',
    desc: 'Unleash Monkey Rage to use up all current hammers and smash every egg until depleted.',
  },
  {
    icon: '<img src="img/golden_goose.png" class="skill-rage-img" alt="Golden Goose">',
    name: 'Golden Goose',
    desc: 'For the next 50 eggs, all rewards are tripled (except Century eggs).',
  },
  {
    icon: '<img src="img/banana_shake.png" class="skill-rage-img" alt="Banana Shake">',
    name: 'Banana Shake',
    desc: 'Instantly refills all hammers to maximum.',
  },
];

function renderSkills() {
  const el = $id('skills-grid');
  if (!el) return;
  const skills = G.skillsUnlocked || [false, false, false];
  const owned = skills.filter(Boolean).length;
  const nextCost = owned < 3 ? _SKILL_COSTS[owned] : null;

  el.innerHTML = skills.map((unlocked, i) => {
    const def = _SKILL_DEFS[i];
    if (unlocked) {
      const level = (G.skillUpgrades || [0,0,0])[i] || 0;
      const cds = _SKILL_COOLDOWNS[i] || _SKILL_COOLDOWNS[0];
      const cd = cds[Math.min(2, level)];
      const maxed = level >= 2;


      // Upgrade section
      let upgradeHtml = '';
      if (!maxed) {
        const nextCd = cds[level + 1];
        const goldCost = _SKILL_UPGRADE_COSTS.gold[level];
        const featherCost = _SKILL_UPGRADE_COSTS.feathers[level];
        const canAff = G.gold >= goldCost && G.feathers >= featherCost;
        const fOk2 = G.feathers >= featherCost;
        const gOk2 = G.gold >= goldCost;
        upgradeHtml = `<div class="skill-upgrade-row">
          <div class="skill-upgrade-label">Upgrade: ${nextCd} egg cooldown</div>
          <button class="skill-upgrade-btn${canAff ? '' : ' skill-btn-dim'}" onclick="buySkillUpgrade(${i})"${canAff ? '' : ' disabled'}><span class="${fOk2 ? 'skill-cost-ok' : 'skill-cost-no'}">${featherCost} 🪶</span> + <span class="${gOk2 ? 'skill-cost-ok' : 'skill-cost-no'}">${formatNum(goldCost)} 🪙</span></button>
        </div>`;
      } else {
        upgradeHtml = `<div class="skill-maxed-badge">★ MAX LEVEL ★</div>`;
      }

      return `<div class="skill-block skill-unlocked" id="skill-block-${i}">
        <div class="skill-block-inner">
          <div class="skill-icon-wrap skill-rage-icon">${def.icon}</div>
          <div class="skill-name">${def.name}</div>
          <div class="skill-desc">${def.desc}</div>
          <div class="skill-cd-label">Cooldown: ${cd} eggs${level > 0 ? ' (upgraded)' : ''}</div>
          ${upgradeHtml}
        </div>
      </div>`;
    }
    const c = nextCost;
    const canAfford = c && G.feathers >= c.feathers && G.gold >= c.gold;
    const fOk = c && G.feathers >= c.feathers;
    const gOk = c && G.gold >= c.gold;
    return `<div class="skill-block skill-locked" id="skill-block-${i}">
      <div class="skill-block-inner">
        <div class="skill-icon-wrap">${def.icon}</div>
        <div class="skill-name">${def.name}</div>
        <div class="skill-desc">${def.desc}</div>
        <div class="skill-cost-row">
          <span class="${fOk ? 'skill-cost-ok' : 'skill-cost-no'}">${c ? c.feathers : '—'} 🪶</span>
          <span class="skill-cost-sep">+</span>
          <span class="${gOk ? 'skill-cost-ok' : 'skill-cost-no'}">${c ? formatNum(c.gold) : '—'} 🪙</span>
        </div>
        <button class="skill-unlock-btn${canAfford ? '' : ' skill-btn-dim'}" onclick="buySkill(${i})"${canAfford ? '' : ' disabled'}>Unlock</button>
      </div>
    </div>`;
  }).join('');
}

function renderDailyCalendar() {
  $id('daily-day').textContent = G.consecutiveDays;
  const cal = $id('daily-calendar');
  if (!cal) return;

  // Show 2× badge in header when Double Daily is active
  const hdr = $id('daily-header-badge');
  if (hdr) hdr.style.display = G.owned_doubledaily ? '' : 'none';

  const currentDay = G.consecutiveDays;

  let html = '';
  for (let i = 0; i < DAILY_REWARDS.length; i++) {
    const r = (DAILY_REWARDS[i].type === 'goldmagnet' && G.owned_goldmagnet) ? DAY7_FALLBACK : DAILY_REWARDS[i];
    const day = r.day;
    let cls = 'daily-cell';
    if (r.type === 'banana') cls += ' banana';
    if (G.owned_doubledaily) cls += ' doubled';

    if (day < currentDay) {
      cls += ' claimed';
    } else if (day === currentDay) {
      cls += G.dailyClaimed ? ' claimed' : ' current';
    } else {
      cls += ' locked';
    }

    const clickable = day === currentDay && !G.dailyClaimed;
    const isClaimed = (day < currentDay) || (day === currentDay && G.dailyClaimed);
    html += '<div class="' + cls + '"' +
      (clickable ? ' onclick="claimDaily()" style="cursor:pointer"' : '') + '>' +
      '<span class="dc-day">Day ' + day + '</span>' +
      '<span class="dc-icon">' + (isClaimed ? '✅' : r.icon) + '</span>' +
      '<span class="dc-label">' + _dailyLabel(r) + '</span>' +
      '</div>';
  }
  cal.innerHTML = html;

  // Scroll to current day
  const currentEl = cal.querySelector('.current, .claimed:last-of-type');
  if (currentEl) currentEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
}


function updateAutoBuyBtn() {
  const btn = $id('auto-buy-btn');
  if (btn) {
    btn.textContent = G.autoBuy ? 'ON' : 'OFF';
    btn.classList.toggle('on', G.autoBuy);
  }
}

// ==================== PAGE VISIBILITY — BATTERY SAVER ====================
// Pause RAF and timer loops when the tab/app is backgrounded; resume on return.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (_runnyRAF) { cancelAnimationFrame(_runnyRAF); _runnyRAF = null; }
    if (_timerInterval) { clearInterval(_timerInterval); _timerInterval = null; }
  } else {
    // Resume only if there are still active eggs to animate
    if (_activeRunnySlots && _activeRunnySlots.some(r => {
      const e = G.roundEggs && G.roundEggs[r.idx];
      return e && !e.broken;
    })) {
      startRunnyDrift(_activeRunnySlots, _activeTrayDims.w, _activeTrayDims.h);
    }
    if (_activeTimerSlots && _activeTimerSlots.some(t => {
      const e = G.roundEggs && G.roundEggs[t.idx];
      return e && !e.broken && !e.expired;
    })) {
      startTimerCountdown(_activeTimerSlots);
    }
  }
});
