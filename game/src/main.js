// LOWTIDE — the sea drains one step per find, uncovering drowned clues;
// a wrong tap floods it back. Spot-the-difference where the water level is
// the clock, the map and the score: finds drain tide rows and reveal relic
// clues, wrong taps buy the sea back at +18s/+32s/+52s, and 12 costed tide
// tools trade points for information. 60 seeded harbors, 6 coasts.
import { W, H, HARBORS, COASTS, RELICS, RELIC_NAMES, MEDALS, TIDE_ROWS, WRONG_COSTS,
  FIND_POINTS, CLUE_POINTS, HINT_COST, PAR_SECONDS, TOOLS, PALETTES, NIGHT } from './tideConfig.js';
import { buildHarbor, harborName, PANEL_W, PANEL_H } from './harborForge.js';
import { drawPanel, rr, text, label } from './renderDiorama.js';
import { drawProofStrip, drawPlanChain, drawCodexShelf } from './forecastProof.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '20261215', 10);

const LX = 64, RX = 712, PY = 156, PS = 0.88; // panel origins + scale (proof strip above)
const state = {
  screen: 'play', harborIdx: 7, harbor: null, tideRow: TIDE_ROWS,
  score: 0, timeLeft: PAR_SECONDS, wrongs: 0, found: 0, clicks: 0,
  log: [], floats: [], activeTool: null, toolUntil: 0, freezeUntil: 0,
  lens: null, pins: [], muted: false, cleared: new Set(), medals: 0,
  relics: new Set(), startedAt: 0, lastTick: 0, result: null, hover: null,
  night: false, storm: false, shake: 0, streak: 0, lastFindAt: 0, surgeIn: 4,
  lastFind: null, // ECHO GHOST: the last find keeps rippling on both twins
};

function pal() { return state.night ? NIGHT : PALETTES[Math.floor(state.harborIdx / 10) % PALETTES.length]; }
function log(s, color = '#cfe8ef') { state.log.unshift({ s, color }); state.log = state.log.slice(0, 6); }
function float(s, x, y, color) { state.floats.push({ s, x, y, color, born: performance.now() }); }

let AC = null;
function beep(f, d = 0.12, type = 'sine', g = 0.05) {
  if (state.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), gn = AC.createGain();
    o.type = type; o.frequency.value = f;
    gn.gain.setValueAtTime(g, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(gn).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { /* audio optional */ }
}

function startHarbor(idx, staged = null) {
  state.harborIdx = ((idx % HARBORS) + HARBORS) % HARBORS;
  state.harbor = buildHarbor(state.harborIdx, SEED);
  state.tideRow = TIDE_ROWS; state.wrongs = 0; state.found = 0; state.clicks = 0;
  state.streak = 0; state.surgeIn = 4;
  state.timeLeft = PAR_SECONDS; state.pins = []; state.floats = [];
  state.screen = 'play'; state.result = null;
  state.night = state.harborIdx >= 40; state.storm = state.harborIdx >= 50;
  log(`Harbor ${state.harborIdx + 1}/60 ${state.harbor.name} — tide row 9/9, sea full.`, '#ffd166');
  if (staged) staged();
}
function diffsLeft() { return state.harbor.diffs.filter(d => !d.found).length; }
function wrongCost() { return WRONG_COSTS[Math.min(state.wrongs, WRONG_COSTS.length - 1)]; }
function cluesUnderNextRow() {
  return state.harbor.clues.filter(c => !c.taken && c.row === state.tideRow - 1).length;
}
function drain(rows, why) {
  const before = state.tideRow;
  state.tideRow = Math.max(0, state.tideRow - rows);
  let revealed = 0;
  for (const c of state.harbor.clues) {
    if (!c.taken && state.tideRow <= c.row && before > c.row) {
      c.taken = true; revealed++; state.relics.add(c.relic);
      state.score += CLUE_POINTS;
    }
  }
  if (revealed) log(`${why}: drained to row ${state.tideRow}/9 → ${revealed} drowned clue${revealed > 1 ? 's' : ''} +${revealed * CLUE_POINTS} pts`, '#ffd60a');
  return revealed;
}
function findDiff(d, px) {
  d.found = true; state.found++;
  state.lastFind = d; // echo ghost replays this spot until the next find
  // streak economy: finds in quick succession pay a rising combo, so the
  // forecast's drain chain is worth riding before the tide refills
  const now = performance.now();
  state.streak = (now - (state.lastFindAt || 0) < 12000) ? (state.streak || 0) + 1 : 1;
  state.lastFindAt = now;
  const combo = (state.streak - 1) * 40;
  state.score += FIND_POINTS + combo;
  if (combo) log(`Streak x${state.streak}: combo +${combo} pts.`, '#ffd60a');
  float(d.label + '  +' + (FIND_POINTS + combo), px + d.x * PS, PY + d.y * PS - 34, '#06d6a0');
  log(`Found: ${d.label.toLowerCase()} (−1 tide row)`, '#06d6a0');
  drain(1, 'Find');
  // sea intent, real: every 4th find the tide surges one row back in
  state.surgeIn--;
  if (state.surgeIn <= 0 && diffsLeft() > 0) {
    state.surgeIn = 4;
    state.tideRow = Math.min(TIDE_ROWS, state.tideRow + 1);
    log(`🌊 SURGE: sea pushes back to row ${state.tideRow}/9.`, '#4cc9f0');
    float('🌊 SURGE +1 ROW', 640, 200, '#4cc9f0');
  }
  beep(660 + state.found * 40, 0.16, 'triangle', 0.07);
  if (diffsLeft() === 0) finishHarbor(true);
}
function wrongTap(x, y) {
  state.clicks++;
  if (performance.now() < state.freezeUntil) {
    float('FROZEN — no flood', x, y - 20, '#4cc9f0');
    log('Wrong tap absorbed by Freeze Tide (0s).', '#4cc9f0'); return;
  }
  const cost = wrongCost(); state.wrongs++; state.streak = 0;
  state.timeLeft -= cost; state.shake = 8;
  state.tideRow = Math.min(TIDE_ROWS, state.tideRow + 1);
  float(`WRONG TAP +${cost}s FLOOD`, x, y - 22, '#ff5964');
  log(`Wrong tap: tide floods back +${cost}s, row ${state.tideRow}/9. Next wrong +${wrongCost()}s.`, '#ff8fa3');
  beep(160, 0.25, 'sawtooth', 0.05);
  if (state.timeLeft <= 0) finishHarbor(false);
}
function finishHarbor(won) {
  const acc = state.clicks + state.found ? Math.round(100 * state.found / Math.max(1, state.found + state.wrongs)) : 100;
  const timeBonus = won ? Math.max(0, Math.round(state.timeLeft)) * 2 : 0;
  state.score += timeBonus;
  const medal = !won ? '—' : acc >= 90 && state.timeLeft > 90 ? 'GOLD' : acc >= 75 ? 'SILVER' : 'BRONZE';
  if (won) { state.cleared.add(state.harborIdx); state.medals++; }
  state.result = { won, acc, timeBonus, medal, timeUsed: PAR_SECONDS - Math.max(0, Math.round(state.timeLeft)) };
  state.screen = 'result';
  beep(won ? 880 : 220, 0.4, 'triangle', 0.08);
}
function useTool(tool) {
  if (state.score < tool.cost && !SHOT) { log(`Not enough points for ${tool.name} (${tool.cost}).`, '#ff8fa3'); return; }
  state.score -= tool.cost; state.activeTool = tool.id;
  state.toolUntil = performance.now() + 9000;
  const h = state.harbor;
  if (tool.id === 'pump') { drain(1, 'Drain Pump'); log('Drain Pump: −1 tide row now.', '#4cc9f0'); }
  else if (tool.id === 'moon') { drain(2, 'Moon Pull'); state.timeLeft -= 10; log('Moon Pull: −2 rows, −10s.', '#4cc9f0'); }
  else if (tool.id === 'freeze') { state.freezeUntil = performance.now() + 15000; log('Freeze Tide: wrong taps free for 15s.', '#4cc9f0'); }
  else if (tool.id === 'sieve') { state.score += 2 * CLUE_POINTS; log('Silt Sieve: +2 clues sifted from the floor.', '#ffd60a'); }
  else if (tool.id === 'gull' || tool.id === 'bell' || tool.id === 'sonar') {
    const d = h.diffs.find(d2 => !d2.found);
    if (d) { state.pins.push({ x: d.x, y: d.y, kind: tool.id, until: performance.now() + 3500 });
      log(`${tool.name}: ${d.x < PANEL_W / 2 ? 'west' : 'east'} ${d.y < 226 ? 'quay' : 'water'} — something differs there.`, '#4cc9f0'); }
  }
  else if (tool.id === 'echo') log('Echo: last find ripples again — compare its twin.', '#4cc9f0');
  else if (tool.id === 'chart') log(`Old Chart: ${h.clues.filter(c => !c.taken).length} relics still drowned below row ${state.tideRow}.`, '#ffd60a');
  else log(`${tool.name} active: ${tool.fx}.`, '#4cc9f0');
  beep(520, 0.12, 'sine', 0.05);
}

// ---------- drawing ----------
function header(t) {
  ctx.fillStyle = '#0b2233'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#0e3a4d'); g.addColorStop(1, '#0b2233');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 66);
  text(ctx, 'LOWTIDE', 24, 26, 34, '#ffd60a');
  text(ctx, 'the sea drains per find — wrong taps flood it back', 24, 52, 13.5, '#9fd8e8', 'left', 600);
  const h = state.harbor;
  text(ctx, `Harbor ${state.harborIdx + 1}/60 · ${h.name}`, 470, 26, 21, '#ffffff', 'center');
  text(ctx, `${COASTS[Math.floor(state.harborIdx / 10)]}${state.storm ? ' · STORM TIDE' : state.night ? ' · NIGHT HARBOR' : ''}`, 470, 50, 13.5, '#9fd8e8', 'center', 600);
  const mm = Math.max(0, Math.floor(state.timeLeft / 60)), ss = Math.max(0, Math.floor(state.timeLeft % 60));
  text(ctx, `${mm}:${String(ss).padStart(2, '0')}`, 760, 30, 34, state.timeLeft < 45 ? '#ff5964' : '#ffffff', 'center');
  text(ctx, 'TIME', 760, 54, 11, '#9fd8e8', 'center');
  text(ctx, String(state.score), 905, 30, 30, '#06d6a0', 'center');
  text(ctx, 'SCORE', 905, 54, 11, '#9fd8e8', 'center');
  // differences counter — the brief's required counter, big
  ctx.fillStyle = '#ff5964'; rr(ctx, 1010, 8, 246, 50, 10); ctx.fill();
  text(ctx, `${diffsLeft()} DIFFERENCES LEFT`, 1133, 26, 21, '#ffffff', 'center');
  text(ctx, `${state.found} found · ${h.diffs.length} total`, 1133, 47, 13, '#ffe3e8', 'center', 600);
}
function proofView() {
  const clues = state.harbor.clues.filter(c => !c.taken && c.row === state.tideRow - 1);
  const streakNext = (performance.now() - state.lastFindAt < 12000 || SHOT) ? state.streak + 1 : 1;
  const comboNext = (streakNext - 1) * 40;
  return {
    base: FIND_POINTS, streakNext, comboNext,
    clues: clues.length, cluePts: clues.length * CLUE_POINTS,
    totalNext: FIND_POINTS + comboNext + clues.length * CLUE_POINTS,
    relicNames: clues.map(c => RELIC_NAMES[c.relic]).join(' + '),
    tideRow: state.tideRow, rowAfter: Math.max(0, state.tideRow - 1),
    surgeIn: state.surgeIn, storm: state.storm, night: state.night,
    diffsLeft: diffsLeft(), wrongCost: wrongCost(),
    nextWrong: WRONG_COSTS[Math.min(state.wrongs + 1, WRONG_COSTS.length - 1)],
    hintCost: HINT_COST,
  };
}
function forecast() { drawProofStrip(ctx, proofView()); }
function tideMeter() {
  const x = 612, y = PY, hgt = PANEL_H * PS;
  ctx.fillStyle = '#102f42'; rr(ctx, x, y, 56, hgt, 10); ctx.fill();
  text(ctx, 'TIDE', x + 28, y + 20, 14, '#9fd8e8', 'center');
  for (let i = 0; i < TIDE_ROWS; i++) {
    const ry = y + 40 + i * 36;
    const filled = (TIDE_ROWS - i) <= state.tideRow;
    ctx.fillStyle = filled ? '#12909b' : '#1d4258';
    rr(ctx, x + 9, ry, 38, 29, 6); ctx.fill();
    text(ctx, String(TIDE_ROWS - i), x + 28, ry + 15, 15, filled ? '#ffffff' : '#5b7d8f', 'center');
  }
  text(ctx, `${state.tideRow}/9`, x + 28, y + hgt - 18, 16, '#ffd60a', 'center');
  // TIDE FORECAST GAUGE (v3): where the water goes on your next two moves,
  // printed on the meter itself — find drains, wrong tap floods, surge warns
  const rowY = r => y + 40 + (TIDE_ROWS - r) * 36 + 15;
  if (state.tideRow > 0) {
    ctx.fillStyle = '#06d6a0';
    ctx.beginPath(); ctx.moveTo(x - 4, rowY(state.tideRow - 1)); ctx.lineTo(x - 18, rowY(state.tideRow - 1) - 8); ctx.lineTo(x - 18, rowY(state.tideRow - 1) + 8); ctx.fill();
    label(ctx, `FIND → ROW ${state.tideRow - 1}`, x - 22, rowY(state.tideRow - 1), '#06d6a0', '#06281d');
  }
  if (state.tideRow < TIDE_ROWS) {
    ctx.fillStyle = '#ff5964';
    ctx.beginPath(); ctx.moveTo(x + 60, rowY(state.tideRow + 1)); ctx.lineTo(x + 74, rowY(state.tideRow + 1) - 8); ctx.lineTo(x + 74, rowY(state.tideRow + 1) + 8); ctx.fill();
    label(ctx, `WRONG +${wrongCost()}s → ROW ${state.tideRow + 1}`, x + 78, rowY(state.tideRow + 1), '#ff5964', '#2b0a0e');
  }
  if (state.surgeIn <= 2) label(ctx, `🌊 SURGE IN ${state.surgeIn}`, x + 28, y + hgt + 16, '#4cc9f0', '#06222e');
}
function markers(t) { // local panel coords; caller applies translate+scale
  for (const d of state.harbor.diffs) {
    if (!d.found) continue;
    ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(d.x, d.y, 30 + Math.sin(t / 300) * 2, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(d.x, d.y, 36, 0, 7); ctx.stroke();
    label(ctx, d.label, d.x, d.y - 52 - (d.id % 3) * 27, '#06d6a0', '#06281d');
  }
  // ECHO GHOST (v3): expanding ripple rings replay the last find on both
  // twins, so the eye re-compares exactly where the sea last drained
  if (state.lastFind) {
    const d = state.lastFind, ph = (t % 1600) / 1600;
    for (let i = 0; i < 3; i++) {
      const r = 34 + ((ph + i / 3) % 1) * 46;
      ctx.strokeStyle = `rgba(76,201,240,${0.85 - ((ph + i / 3) % 1) * 0.7})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 7); ctx.stroke();
    }
    label(ctx, 'ECHO: LAST FIND', d.x, d.y + 58, '#4cc9f0', '#06222e');
  }
  for (const p of state.pins) {
    if (performance.now() > p.until && !SHOT) continue;
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3.5; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 44, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    label(ctx, p.kind === 'gull' ? 'GULL SEES IT' : p.kind === 'bell' ? 'BELL RINGS HERE' : 'SONAR PING', p.x, p.y - 62, '#ffd60a');
  }
}
function hotbar(t) {
  text(ctx, 'TIDE TOOLS — points buy information', 24, 592, 13, '#9fd8e8');
  TOOLS.forEach((tool, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 24 + col * 148, y = 604 + row * 62;
    const active = state.activeTool === tool.id && (SHOT || performance.now() < state.toolUntil);
    ctx.fillStyle = active ? '#ffd60a' : '#14374d';
    rr(ctx, x, y, 140, 54, 9); ctx.fill();
    ctx.strokeStyle = active ? '#ffffff' : 'rgba(159,216,232,.35)'; ctx.lineWidth = active ? 2.5 : 1.2; ctx.stroke();
    text(ctx, `[${tool.key}] ${tool.name}`, x + 10, y + 16, 14.5, active ? '#10222e' : '#ffffff');
    text(ctx, `${tool.cost} pts · ${tool.fx}`, x + 10, y + 38, 11, active ? '#37474f' : '#9fd8e8', 'left', 600);
  });
  // log panel
  ctx.fillStyle = '#0e2c3f'; rr(ctx, 924, 604, 332, 116, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(159,216,232,.3)'; ctx.stroke();
  text(ctx, 'HARBOR LOG', 940, 620, 12, '#9fd8e8');
  state.log.slice(0, 5).forEach((e, i) => text(ctx, '· ' + (e.s.length > 46 ? e.s.slice(0, 45) + '…' : e.s), 940, 642 + i * 17, 12, e.color, 'left', 600));
}
function footer() {
  ctx.fillStyle = '#081a28'; ctx.fillRect(0, 736, W, 64);
  text(ctx, '60 harbors · 6 coasts · 12 tide tools · 36 wreck relics · 24 medals · seeded scenes, every difference real', 640, 756, 16, '#e8f6fa', 'center', 700);
  text(ctx, 'Click a difference on either picture · keys 1-0/Q/W tools · H hint · A atlas · N next harbor · M mute', 640, 780, 13, '#7fa8ba', 'center', 600);
}
function drawPlay(t) {
  header(t); forecast();
  const sh = state.shake ? (Math.random() - .5) * state.shake : 0;
  if (state.shake) state.shake *= 0.85;
  ctx.save(); ctx.translate(sh, 0);
  for (const [px, side] of [[LX, 'left'], [RX, 'right']]) {
    ctx.save(); ctx.translate(px, PY); ctx.scale(PS, PS);
    drawPanel(ctx, 0, 0, state.harbor, side, pal(), state.night, state.tideRow, t, { storm: state.storm });
    markers(t);
    ctx.restore();
  }
  label(ctx, 'BEFORE THE TIDE', LX + 110, PY + 24, 'rgba(255,255,255,.92)');
  label(ctx, 'AFTER THE TIDE', RX + 110, PY + 24, '#ffd60a');
  ctx.restore();
  tideMeter(); drawPlanChain(ctx, proofView()); hotbar(t); footer();
  // hover crosshair mirrors on the twin panel — comparing is the core verb
  if (state.hover && !SHOT) {
    const hx = state.hover.x, hy = state.hover.y;
    for (const [px, ox] of [[LX, RX], [RX, LX]]) {
      if (hx >= px && hx <= px + PANEL_W * PS && hy >= PY && hy <= PY + PANEL_H * PS) {
        ctx.strokeStyle = 'rgba(255,214,10,.95)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(hx, hy, 20, 0, 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(ox + (hx - px), hy, 20, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  for (const f of state.floats) {
    const age = (performance.now() - f.born) / 1000;
    if (age > 2.2 && !SHOT) continue;
    ctx.globalAlpha = SHOT ? 1 : Math.max(0, 1 - age / 2.2);
    label(ctx, f.s, f.x, f.y - (SHOT ? 0 : age * 26), f.color, '#10222e');
    ctx.globalAlpha = 1;
  }
}
function drawAtlas(t) {
  ctx.fillStyle = '#0b2233'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'LOWTIDE ATLAS', 40, 44, 36, '#ffd60a');
  const pct = Math.round(100 * state.cleared.size / HARBORS);
  text(ctx, `${state.cleared.size}/60 harbors drained · ${pct}% charted · ${state.relics.size}/36 wreck relics · ${state.medals}/24 medals`, 40, 80, 18, '#cfe8ef', 'left', 600);
  ctx.fillStyle = '#14374d'; rr(ctx, 40, 96, 1200, 22, 11); ctx.fill();
  ctx.fillStyle = '#06d6a0'; rr(ctx, 40, 96, 1200 * pct / 100, 22, 11); ctx.fill();
  text(ctx, `CHART ${pct}%`, 640, 108, 15, '#06281d', 'center');
  for (let c = 0; c < 6; c++) {
    const y = 140 + c * 78;
    text(ctx, COASTS[c].toUpperCase(), 40, y + 6, 14, '#9fd8e8');
    for (let i = 0; i < 10; i++) {
      const idx = c * 10 + i, x = 40 + i * 122;
      const done = state.cleared.has(idx), cur = idx === state.harborIdx;
      const p = PALETTES[c];
      const g = ctx.createLinearGradient(0, y + 16, 0, y + 68);
      g.addColorStop(0, p.sky2); g.addColorStop(1, p.sea);
      ctx.fillStyle = g; rr(ctx, x, y + 16, 112, 52, 9); ctx.fill();
      ctx.strokeStyle = cur ? '#ffd60a' : 'rgba(255,255,255,.35)'; ctx.lineWidth = cur ? 3.5 : 1.2; ctx.stroke();
      text(ctx, harborName(idx), x + 56, y + 34, 14.5, '#ffffff', 'center');
      text(ctx, done ? '★ DRAINED' : cur ? '▶ NOW' : `${[8,10,12,12,14,14][c]} diffs`, x + 56, y + 54, 12, done ? '#ffd60a' : '#e8f6fa', 'center', 700);
    }
  }
  drawCodexShelf(ctx, { relicsFound: state.relics.size, relicSet: state.relics, medals: state.medals });
  footer();
}
function drawResult(t) {
  drawPlay(t);
  ctx.fillStyle = 'rgba(6,20,30,.72)'; ctx.fillRect(0, 0, W, H);
  const r = state.result;
  ctx.fillStyle = '#fdf6e3'; rr(ctx, 340, 150, 600, 470, 18); ctx.fill();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, r.won ? 'HARBOR DRAINED!' : 'THE TIDE WINS', 640, 205, 42, r.won ? '#0e7c86' : '#c1443c', 'center');
  text(ctx, `${state.harbor.name} · Harbor ${state.harborIdx + 1}/60 · ${COASTS[Math.floor(state.harborIdx / 10)]}`, 640, 244, 17, '#5e503f', 'center', 600);
  // medal
  ctx.fillStyle = r.medal === 'GOLD' ? '#ffd60a' : r.medal === 'SILVER' ? '#ced4da' : '#e07a3f';
  ctx.beginPath(); ctx.arc(640, 330, 52, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,46,.4)'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '★', 640, 332, 52, '#ffffff', 'center');
  text(ctx, r.medal + ' MEDAL', 640, 404, 22, '#10222e', 'center');
  const rows = [
    ['Differences found', `${state.found}/${state.harbor.diffs.length}`],
    ['Accuracy', r.acc + '%  (' + state.wrongs + ' wrong taps)'],
    ['Time used', Math.floor(r.timeUsed / 60) + ':' + String(r.timeUsed % 60).padStart(2, '0') + ' of 4:00 par'],
    ['Tide drained to', `row ${state.tideRow}/9 · ${state.relics.size}/36 relics`],
    ['Clear bonus', '+' + r.timeBonus + ' pts'],
    ['SCORE', String(state.score)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 430, 440 + i * 26, 16.5, '#5e503f', 'left', 600);
    text(ctx, v, 850, 440 + i * 26, 16.5, '#10222e', 'right');
  });
  text(ctx, 'N — next harbor · A — atlas · R — replay this harbor', 640, 600, 14.5, '#7fa8ba', 'center', 600);
}

// ---------- input ----------
cv.addEventListener('click', e => {
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * W / rect.width;
  const y = (e.clientY - rect.top) * H / rect.height;
  if (state.screen === 'atlas') { state.screen = 'play'; return; }
  if (state.screen === 'result') return;
  // tools
  TOOLS.forEach((tool, i) => {
    const tx = 24 + (i % 6) * 148, ty = 604 + Math.floor(i / 6) * 62;
    if (x >= tx && x <= tx + 140 && y >= ty && y <= ty + 54) useTool(tool);
  });
  for (const px of [LX, RX]) {
    if (x >= px && x <= px + PANEL_W * PS && y >= PY && y <= PY + PANEL_H * PS) {
      const lx = (x - px) / PS, ly = (y - PY) / PS;
      const d = state.harbor.diffs.find(d2 => !d2.found && Math.hypot(d2.x - lx, d2.y - ly) < d2.r + 8);
      if (d) findDiff(d, px); else wrongTap(x, y);
    }
  }
});
cv.addEventListener('mousemove', e => {
  const rect = cv.getBoundingClientRect();
  state.hover = { x: (e.clientX - rect.left) * W / rect.width, y: (e.clientY - rect.top) * H / rect.height };
});
window.addEventListener('keydown', e => {
  const k = e.key.toUpperCase();
  const tool = TOOLS.find(t2 => t2.key === k);
  if (tool && state.screen === 'play') useTool(tool);
  else if (k === 'H' && state.screen === 'play') {
    if (state.score >= HINT_COST || SHOT) {
      state.score -= HINT_COST;
      const d = state.harbor.diffs.find(d2 => !d2.found);
      if (d) { state.pins.push({ x: d.x, y: d.y, kind: 'sonar', until: performance.now() + 3000 });
        log(`Hint −${HINT_COST} pts: look ${d.x < PANEL_W/2 ? 'west' : 'east'}, ${d.y < 226 ? 'on the quay' : 'on the water'}.`, '#ffd60a'); }
    } else log(`Hint costs ${HINT_COST} pts.`, '#ff8fa3');
  }
  else if (k === 'A') state.screen = state.screen === 'atlas' ? 'play' : 'atlas';
  else if (k === 'N') startHarbor(state.harborIdx + 1);
  else if (k === 'R') startHarbor(state.harborIdx);
  else if (k === 'M') { state.muted = !state.muted; log(state.muted ? 'Sound off.' : 'Sound on.'); }
});

// ---------- staged screenshots (?shot=) ----------
function stage(shot) {
  if (shot === 'play') {
    startHarbor(7, () => {
      state.score = 1840; state.timeLeft = 167;
      state.harbor.diffs.slice(0, 5).forEach(d => { d.found = true; });
      state.lastFind = state.harbor.diffs[4];
      state.found = 5; state.wrongs = 1; state.tideRow = 4;
      state.streak = 3; state.surgeIn = 2; state.lastFindAt = performance.now();
      state.harbor.clues.slice(0, 3).forEach(c => { c.taken = true; state.relics.add(c.relic); });
      state.harbor.clues.slice(3, 5).forEach(c => { c.row = 3; c.taken = false; });
      state.activeTool = 'sonar';
      const d = state.harbor.diffs[5];
      state.pins.push({ x: d.x, y: d.y, kind: 'sonar', until: Infinity });
      log('Sonar Ping: east water — something differs there.', '#4cc9f0');
      log('Found: lit window (−1 tide row)', '#06d6a0');
      log('Drain: row 5→4 revealed 2 drowned clues +240 pts', '#ffd60a');
      log('Wrong tap: tide flooded back +18s. Next wrong +32s.', '#ff8fa3');
      float('WRONG TAP +32s NEXT', 940, 210, '#ff5964');
    });
  } else if (shot === 'storm') {
    startHarbor(53, () => {
      state.score = 2610; state.timeLeft = 121; state.night = true; state.storm = true;
      state.harbor.diffs.slice(0, 6).forEach(d => { d.found = true; });
      state.lastFind = state.harbor.diffs[5];
      state.found = 6; state.wrongs = 2; state.tideRow = 3;
      state.streak = 2; state.surgeIn = 1; state.lastFindAt = performance.now();
      state.activeTool = 'lantern'; state.freezeUntil = Infinity;
      log('Lantern lit against the storm tide.', '#ffd60a');
      log('Freeze Tide: wrong taps free for 15s.', '#4cc9f0');
      log('Found: missing buoy (−1 tide row)', '#06d6a0');
      float('STORM TIDE +52s NEXT WRONG', 640, 210, '#ff5964');
    });
  } else if (shot === 'atlas') {
    startHarbor(37, () => {
      for (let i = 0; i < 37; i++) state.cleared.add(i); state.cleared.add(38);
      for (let i = 0; i < 23; i++) state.relics.add(i);
      state.medals = 15; state.score = 48210; state.screen = 'atlas';
    });
  } else if (shot === 'result') {
    startHarbor(7, () => {
      state.score = 3240; state.timeLeft = 148; state.found = state.harbor.diffs.length;
      state.harbor.diffs.forEach(d => { d.found = true; });
      state.wrongs = 1; state.tideRow = 0;
      state.harbor.clues.forEach(c => { c.taken = true; state.relics.add(c.relic); });
      for (let i = 0; i < 12; i++) state.cleared.add(i);
      finishHarbor(true);
    });
  }
}
if (SHOT) stage(SHOT); else startHarbor(0);

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (!SHOT && state.screen === 'play') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; finishHarbor(false); }
  }
  if (state.screen === 'atlas') drawAtlas(t);
  else if (state.screen === 'result') drawResult(t);
  else drawPlay(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
