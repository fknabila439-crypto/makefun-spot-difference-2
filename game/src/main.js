// LOWTIDE — the sea drains one step per find, uncovering drowned clues;
// a wrong tap floods it back. A spot-the-difference game where the water
// level is the clock, the map and the score: finds drain tide rows and
// reveal relic clues, wrong taps buy the sea back at +18s/+32s/+52s,
// and twelve costed tide tools trade points for information.
// 60 seeded harbors across 6 coasts, night harbors from 40, storm from 50.
import {
  VIEW_W, VIEW_H, HARBOR_TOTAL, COAST_NAMES, RELIC_NAMES, TIDE_ROWS,
  FLOOD_PRICES, POINTS_PER_FIND, POINTS_PER_CLUE, STREAK_STEP,
  STREAK_WINDOW_MS, HINT_PRICE, SURGE_EVERY, PAR_SECONDS, TOOLS,
  COAST_ART, NIGHT_ART,
} from './tuning.js';
import { buildHarbor, harborName, PANEL_W, PANEL_H } from './scene.js';
import { paintPanel, rounded, write, writeFit, pill, pillSize } from './painter.js';
import { drawForecastStrip, drawPlanChain, drawTideGauge, drawCodexShelf } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '20261216', 10);

// Twin picture placement; the forecast strip lives above them. The
// panels leave a 127px gap on each side of the tide gauge so its FIND /
// WRONG callouts sit in the gaps, never over a picture or a label.
const LEFT_X = 28, RIGHT_X = 791, PANEL_Y = 158, PANEL_SCALE = 0.80;
const PANEL_W_PX = PANEL_W * PANEL_SCALE, PANEL_H_PX = PANEL_H * PANEL_SCALE;

const game = {
  screen: 'play',
  harborIndex: 7,
  harbor: null,
  tideRow: TIDE_ROWS,
  score: 0,
  timeLeft: PAR_SECONDS,
  wrongs: 0,
  found: 0,
  streak: 0,
  lastFindAt: 0,
  surgeIn: SURGE_EVERY,
  lastFind: null, // echo ghost keeps rippling here until the next find
  lastFindInfo: null, // {pts, rowFrom, rowTo} for the big result label
  findPts: 0, cluePts: 0, toolSpend: 0, // score ledger for the result
  journal: [],
  floats: [],
  pins: [],
  activeTool: null,
  toolUntil: 0,
  frozenUntil: 0,
  hover: null,
  shake: 0,
  muted: false,
  night: false,
  storm: false,
  paused: false,
  cleared: new Set(),
  relics: new Set(),
  medals: 0,
  result: null,
};

const art = () => (game.night ? NIGHT_ART
  : COAST_ART[Math.floor(game.harborIndex / 10) % COAST_ART.length]);
const diffsLeft = () => game.harbor.diffs.filter((d) => !d.found).length;
const floodPrice = () => FLOOD_PRICES[Math.min(game.wrongs, FLOOD_PRICES.length - 1)];

function journal(s, colour = '#cfe8ef') {
  game.journal.unshift({ s, colour });
  game.journal = game.journal.slice(0, 6);
}
function floatText(s, x, y, colour, size = 16) {
  game.floats.push({ s, x, y, colour, size, born: performance.now() });
}

let audioCtx = null;
function blip(freq, seconds = 0.12, kind = 'sine', gain = 0.05) {
  if (game.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = kind;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + seconds);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch (err) { /* sound is optional garnish */ }
}

// ---------- harbor lifecycle ----------
function enterHarbor(index, staging = null) {
  game.harborIndex = ((index % HARBOR_TOTAL) + HARBOR_TOTAL) % HARBOR_TOTAL;
  game.harbor = buildHarbor(game.harborIndex, SEED);
  game.tideRow = TIDE_ROWS;
  game.wrongs = 0;
  game.found = 0;
  game.streak = 0;
  game.surgeIn = SURGE_EVERY;
  game.lastFind = null;
  game.lastFindInfo = null;
  game.findPts = 0;
  game.cluePts = 0;
  game.toolSpend = 0;
  game.timeLeft = PAR_SECONDS;
  game.pins = [];
  game.floats = [];
  game.screen = 'play';
  game.result = null;
  game.night = game.harborIndex >= 40;
  game.storm = game.harborIndex >= 50;
  journal(`Harbor ${game.harborIndex + 1}/60 ${game.harbor.name} — tide row 9/9`, '#ffd166');
  if (staging) staging();
}

// Lower the sea; any relic whose row the waterline crosses is recovered.
function drainSea(rows, why) {
  const before = game.tideRow;
  game.tideRow = Math.max(0, game.tideRow - rows);
  let revealed = 0;
  for (const clue of game.harbor.clues) {
    if (!clue.taken && before > clue.row && game.tideRow <= clue.row) {
      clue.taken = true;
      revealed++;
      game.relics.add(clue.relic);
      game.score += POINTS_PER_CLUE;
      game.cluePts += POINTS_PER_CLUE;
    }
  }
  if (revealed > 0) {
    journal(`${why}: row ${game.tideRow}/9 · ${revealed} clue${revealed > 1 ? 's' : ''} +${revealed * POINTS_PER_CLUE} pts`, '#ffd60a');
  }
  return revealed;
}

function registerFind(diff, panelX) {
  diff.found = true;
  game.found++;
  game.lastFind = diff;
  const now = performance.now();
  game.streak = now - game.lastFindAt < STREAK_WINDOW_MS ? game.streak + 1 : 1;
  game.lastFindAt = now;
  const combo = (game.streak - 1) * STREAK_STEP;
  game.score += POINTS_PER_FIND + combo;
  game.findPts += POINTS_PER_FIND + combo;
  if (combo > 0) journal(`Streak x${game.streak}: combo +${combo} pts.`, '#ffd60a');
  floatText(`+${POINTS_PER_FIND + combo}`,
    panelX + diff.x * PANEL_SCALE, PANEL_Y + diff.y * PANEL_SCALE - 66, '#06d6a0', 19);
  journal(`Found: ${diff.label.toLowerCase()} (−1 tide row)`, '#06d6a0');
  const rowFrom = game.tideRow;
  drainSea(1, 'Find');
  game.lastFindInfo = { pts: POINTS_PER_FIND + combo, rowFrom, rowTo: game.tideRow };

  // The sea answers back: every fourth find, a surge refills one row.
  game.surgeIn--;
  if (game.surgeIn <= 0 && diffsLeft() > 0) {
    game.surgeIn = SURGE_EVERY;
    game.tideRow = Math.min(TIDE_ROWS, game.tideRow + 1);
    journal(`🌊 SURGE: sea back to row ${game.tideRow}/9`, '#4cc9f0');
    floatText('🌊 SURGE +1 ROW', RIGHT_X + 230, 206, '#4cc9f0', 17);
  }
  blip(660 + game.found * 40, 0.16, 'triangle', 0.07);
  if (diffsLeft() === 0) settleHarbor(true);
}

function registerWrongTap(x, y) {
  if (performance.now() < game.frozenUntil) {
    floatText('FROZEN — no flood', x, y - 20, '#4cc9f0');
    journal('Wrong tap absorbed by Freeze Tide (0s).', '#4cc9f0');
    return;
  }
  const price = floodPrice();
  game.wrongs++;
  game.streak = 0;
  game.timeLeft -= price;
  game.shake = 8;
  game.tideRow = Math.min(TIDE_ROWS, game.tideRow + 1);
  floatText(`WRONG TAP +${price}s FLOOD`, x, y - 26, '#ff5964', 17);
  journal(`Wrong tap +${price}s flood · row ${game.tideRow}/9 · next +${floodPrice()}s`, '#ff8fa3');
  blip(160, 0.25, 'sawtooth', 0.05);
  if (game.timeLeft <= 0) settleHarbor(false);
}

function settleHarbor(won) {
  const attempts = game.found + game.wrongs;
  const accuracy = attempts ? Math.round((100 * game.found) / attempts) : 100;
  const clearBonus = won ? Math.max(0, Math.round(game.timeLeft)) * 2 : 0;
  game.score += clearBonus;
  const medal = !won ? '—'
    : accuracy >= 90 && game.timeLeft > 90 ? 'GOLD'
    : accuracy >= 75 ? 'SILVER' : 'BRONZE';
  if (won) {
    game.cleared.add(game.harborIndex);
    game.medals++;
  }
  game.result = {
    won, accuracy, clearBonus, medal,
    timeUsed: PAR_SECONDS - Math.max(0, Math.round(game.timeLeft)),
  };
  game.screen = 'result';
  blip(won ? 880 : 220, 0.4, 'triangle', 0.08);
}

// ---------- tide tools ----------
function compassHint(diff) {
  const eastWest = diff.x < PANEL_W / 2 ? 'west' : 'east';
  const band = diff.y < 226 ? 'quay' : 'water';
  return `${eastWest} ${band}`;
}

function useTool(tool) {
  if (game.score < tool.price && !SHOT) {
    journal(`Not enough points for ${tool.name} (${tool.price}).`, '#ff8fa3');
    return;
  }
  game.score -= tool.price;
  game.toolSpend += tool.price;
  game.activeTool = tool.id;
  game.toolUntil = performance.now() + 9000;
  const harbor = game.harbor;
  switch (tool.id) {
    case 'pump':
      drainSea(1, 'Drain Pump');
      journal('Drain Pump: −1 tide row now.', '#4cc9f0');
      break;
    case 'moon':
      drainSea(2, 'Moon Pull');
      game.timeLeft -= 10;
      journal('Moon Pull: −2 rows, −10s.', '#4cc9f0');
      break;
    case 'freeze':
      game.frozenUntil = performance.now() + 15000;
      journal('Freeze Tide: wrong taps free for 15s.', '#4cc9f0');
      break;
    case 'sieve':
      game.score += 2 * POINTS_PER_CLUE;
      game.cluePts += 2 * POINTS_PER_CLUE;
      journal('Silt Sieve: +2 clues sifted from the floor.', '#ffd60a');
      break;
    case 'gull':
    case 'bell':
    case 'sonar': {
      const diff = harbor.diffs.find((d) => !d.found);
      if (diff) {
        game.pins.push({ x: diff.x, y: diff.y, kind: tool.id, until: performance.now() + 3500 });
        journal(`${tool.name}: ${compassHint(diff)} differs there.`, '#4cc9f0');
      }
      break;
    }
    case 'echo':
      journal('Echo: last find ripples again.', '#4cc9f0');
      break;
    case 'anchor': {
      // Pin the spot the player is currently suspecting (hover position,
      // converted to panel coordinates) so it survives looking away.
      const hover = game.hover;
      const panelX = hover && hover.x >= RIGHT_X ? RIGHT_X : LEFT_X;
      const local = hover
        ? { x: (hover.x - panelX) / PANEL_SCALE, y: (hover.y - PANEL_Y) / PANEL_SCALE }
        : { x: PANEL_W / 2, y: PANEL_H / 2 };
      game.pins.push({ x: local.x, y: local.y, kind: 'anchor', until: performance.now() + 20000 });
      journal('Anchor Mark: suspect spot pinned.', '#ffd60a');
      break;
    }
    case 'lens':
      journal('Lens: zoom ring follows your eye for 8s.', '#4cc9f0');
      break;
    case 'chart':
      journal(`Old Chart: ${harbor.clues.filter((c) => !c.taken).length} relics below row ${game.tideRow}.`, '#ffd60a');
      break;
    default:
      journal(`${tool.name} active: ${tool.blurb}.`, '#4cc9f0');
  }
  blip(520, 0.12, 'sine', 0.05);
}

// The priced decision, shared by forecast strip, plan chain and gauge.
function forecastView() {
  const nextClues = game.harbor.clues.filter((c) => !c.taken && c.row === game.tideRow - 1);
  const streakNext = (performance.now() - game.lastFindAt < STREAK_WINDOW_MS || SHOT)
    ? game.streak + 1 : 1;
  const comboNext = (streakNext - 1) * STREAK_STEP;
  return {
    base: POINTS_PER_FIND,
    streakNext,
    comboNext,
    clues: nextClues.length,
    cluePts: nextClues.length * POINTS_PER_CLUE,
    totalNext: POINTS_PER_FIND + comboNext + nextClues.length * POINTS_PER_CLUE,
    relicNames: nextClues.map((c) => RELIC_NAMES[c.relic]).join(' + '),
    tideRow: game.tideRow,
    rowAfter: Math.max(0, game.tideRow - 1),
    surgeIn: game.surgeIn,
    storm: game.storm,
    night: game.night,
    diffsLeft: diffsLeft(),
    wrongCost: floodPrice(),
    nextWrong: FLOOD_PRICES[Math.min(game.wrongs + 1, FLOOD_PRICES.length - 1)],
    hintCost: HINT_PRICE,
  };
}

// ---------- drawing ----------
function drawHeader() {
  ctx.fillStyle = '#0b2233';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const band = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  band.addColorStop(0, '#0e3a4d');
  band.addColorStop(1, '#0b2233');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, VIEW_W, 66);

  write(ctx, 'LOWTIDE', 24, 26, 34, '#ffd60a');
  write(ctx, 'the sea drains per find — wrong taps flood it back',
    24, 52, 13.5, '#9fd8e8', 'left', 600);
  write(ctx, `Harbor ${game.harborIndex + 1}/60 · ${game.harbor.name}`,
    470, 26, 21, '#ffffff', 'center');
  const coastLine = COAST_NAMES[Math.floor(game.harborIndex / 10)]
    + (game.storm ? ' · STORM TIDE' : game.night ? ' · NIGHT HARBOR' : '');
  write(ctx, coastLine, 470, 50, 13.5, '#9fd8e8', 'center', 600);

  const mm = Math.max(0, Math.floor(game.timeLeft / 60));
  const ss = Math.max(0, Math.floor(game.timeLeft % 60));
  write(ctx, `${mm}:${String(ss).padStart(2, '0')}`, 760, 30, 34,
    game.timeLeft < 45 ? '#ff5964' : '#ffffff', 'center');
  write(ctx, 'TIME', 760, 54, 11, '#9fd8e8', 'center');
  write(ctx, String(game.score), 905, 30, 30, '#06d6a0', 'center');
  write(ctx, 'SCORE', 905, 54, 11, '#9fd8e8', 'center');

  ctx.fillStyle = '#ff5964';
  rounded(ctx, 1010, 8, 246, 50, 10);
  ctx.fill();
  write(ctx, `${diffsLeft()} DIFFERENCES LEFT`, 1133, 26, 21, '#ffffff', 'center');
  write(ctx, `${game.found} found · ${game.harbor.diffs.length} total`,
    1133, 47, 13, '#ffe3e8', 'center', 600);
}

// Found-difference rings, the echo ghost, and tool pins — drawn in panel
// coordinates on both twins so the eye compares like with like.
function drawRings(t) {
  for (const diff of game.harbor.diffs) {
    if (!diff.found) continue;
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, 30 + Math.sin(t / 300) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, 36, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (game.lastFind) {
    const diff = game.lastFind;
    const phase = (t % 1600) / 1600;
    for (let i = 0; i < 3; i++) {
      const p = (phase + i / 3) % 1;
      ctx.strokeStyle = `rgba(76,201,240,${0.85 - p * 0.7})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(diff.x, diff.y, 34 + p * 46, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const pin of game.pins) {
    if (performance.now() > pin.until && !SHOT) continue;
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Every floating label on a picture, laid out in screen space: clamped
// inside its panel and pushed clear of every other label and of the
// BEFORE/AFTER banner, so no text is ever clipped or overlapped. The
// last find carries the big result label: points and the row it drained.
function drawLabels(panelX, bannerText) {
  const items = [];
  const at = (px, py) => ({ x: panelX + px * PANEL_SCALE, y: PANEL_Y + py * PANEL_SCALE });
  if (game.lastFind && game.lastFindInfo) {
    const d = game.lastFind;
    const info = game.lastFindInfo;
    const pos = at(d.x, d.y);
    items.push({ s: `+${info.pts} · ROW ${info.rowFrom}→${info.rowTo}`,
      x: pos.x, y: pos.y - 86, size: 16.5, bg: '#ffd60a', fg: '#10222e' });
  }
  const pinLabels = { gull: 'GULL SEES IT', bell: 'BELL RINGS HERE', sonar: 'SONAR PING', anchor: '⚓ SUSPECT' };
  for (const pin of game.pins) {
    if (performance.now() > pin.until && !SHOT) continue;
    const pos = at(pin.x, pin.y);
    items.push({ s: pinLabels[pin.kind] || 'PIN', x: pos.x, y: pos.y - 58,
      size: 14, bg: '#ffd60a', fg: '#10222e' });
  }
  const found = game.harbor.diffs.filter((d) => d.found);
  const labelCounts = {};
  for (const d of found) labelCounts[d.label] = (labelCounts[d.label] || 0) + 1;
  const seen = {};
  for (const d of found) {
    seen[d.label] = (seen[d.label] || 0) + 1;
    const suffix = labelCounts[d.label] > 1 ? ` #${seen[d.label]}` : '';
    const pos = at(d.x, d.y);
    items.push({ s: `✓ ${d.label}${suffix}`, x: pos.x, y: pos.y - 50,
      size: 14, bg: '#06d6a0', fg: '#06281d' });
  }
  if (game.lastFind) {
    const pos = at(game.lastFind.x, game.lastFind.y);
    items.push({ s: 'ECHO: LAST FIND', x: pos.x, y: pos.y + 54,
      size: 12.5, bg: '#4cc9f0', fg: '#06222e' });
  }

  const banner = pillSize(ctx, bannerText, 14.5);
  const placed = [{ x: panelX + 104, y: PANEL_Y + 22, w: banner.w, h: banner.h }];
  const overlaps = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 3
    && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 3;
  for (const item of items) {
    const { w, h } = pillSize(ctx, item.s, item.size);
    item.w = w;
    item.h = h;
    item.x = Math.min(panelX + PANEL_W_PX - w / 2 - 3, Math.max(panelX + w / 2 + 3, item.x));
    item.y = Math.min(PANEL_Y + PANEL_H_PX - h / 2 - 3, Math.max(PANEL_Y + h / 2 + 3, item.y));
    for (let tries = 0; tries < 16; tries++) {
      const hit = placed.find((other) => overlaps(item, other));
      if (!hit) break;
      const below = hit.y + (hit.h + item.h) / 2 + 4;
      const above = hit.y - (hit.h + item.h) / 2 - 4;
      if (below <= PANEL_Y + PANEL_H_PX - item.h / 2 - 3) item.y = below;
      else if (above >= PANEL_Y + item.h / 2 + 3) item.y = above;
      else item.x = Math.min(panelX + PANEL_W_PX - item.w / 2 - 3,
        Math.max(panelX + item.w / 2 + 3, hit.x + (item.x >= hit.x ? 1 : -1) * ((hit.w + item.w) / 2 + 4)));
    }
    placed.push(item);
  }
  for (const item of items) pill(ctx, item.s, item.x, item.y, item.bg, item.fg, item.size);
}

function drawHotbarAndJournal() {
  write(ctx, 'TIDE TOOLS — points buy information', 24, 580, 13, '#9fd8e8');
  TOOLS.forEach((tool, i) => {
    const x = 24 + (i % 6) * 148;
    const y = 590 + Math.floor(i / 6) * 66;
    const active = game.activeTool === tool.id
      && (SHOT || performance.now() < game.toolUntil);
    ctx.fillStyle = active ? '#ffd60a' : '#14374d';
    rounded(ctx, x, y, 140, 60, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffffff' : 'rgba(159,216,232,.35)';
    ctx.lineWidth = active ? 2.5 : 1.2;
    ctx.stroke();
    writeFit(ctx, `[${tool.key}] ${tool.name}`, x + 10, y + 15, 14,
      active ? '#10222e' : '#ffffff', 'left', 800, 122);
    write(ctx, `${tool.price} pts`, x + 10, y + 34, 12.5,
      active ? '#7a4d00' : '#ffd60a', 'left', 800);
    writeFit(ctx, tool.blurb, x + 10, y + 50, 11.5,
      active ? '#37474f' : '#9fd8e8', 'left', 600, 122);
  });

  ctx.fillStyle = '#0e2c3f';
  rounded(ctx, 924, 590, 332, 126, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(159,216,232,.3)';
  ctx.stroke();
  write(ctx, 'HARBOR LOG', 940, 608, 12, '#9fd8e8');
  game.journal.slice(0, 5).forEach((entry, i) => {
    writeFit(ctx, '· ' + entry.s, 940, 630 + i * 18, 12, entry.colour, 'left', 600, 300);
  });
}

function drawFooter() {
  ctx.fillStyle = '#081a28';
  ctx.fillRect(0, 736, VIEW_W, 64);
  write(ctx, '60 harbors · 6 coasts · 12 tide tools · 36 wreck relics · 24 medals · seeded scenes, every difference real',
    640, 756, 16, '#e8f6fa', 'center', 700);
  write(ctx, 'Click a difference on either picture · keys 1-0/Q/W tools · H hint · A atlas · N next harbor · P pause · M mute',
    640, 780, 13, '#7fa8ba', 'center', 600);
}

function drawPlay(t, proof = true) {
  drawHeader();
  const view = forecastView();
  drawForecastStrip(ctx, view);

  const jitter = game.shake ? (Math.random() - 0.5) * game.shake : 0;
  if (game.shake) game.shake *= 0.85;
  ctx.save();
  ctx.translate(jitter, 0);
  for (const [panelX, side] of [[LEFT_X, 'before'], [RIGHT_X, 'after']]) {
    ctx.save();
    rounded(ctx, panelX, PANEL_Y, PANEL_W_PX, PANEL_H_PX, 10);
    ctx.clip();
    ctx.translate(panelX, PANEL_Y);
    ctx.scale(PANEL_SCALE, PANEL_SCALE);
    paintPanel(ctx, game.harbor, side, art(), game.night, game.tideRow, t, game.storm);
    drawRings(t);
    ctx.restore();
  }
  pill(ctx, 'BEFORE THE TIDE', LEFT_X + 104, PANEL_Y + 22, 'rgba(255,255,255,.92)', '#10222e', 14.5);
  pill(ctx, 'AFTER THE TIDE', RIGHT_X + 104, PANEL_Y + 22, '#ffd60a', '#10222e', 14.5);
  if (proof) {
    drawLabels(LEFT_X, 'BEFORE THE TIDE');
    drawLabels(RIGHT_X, 'AFTER THE TIDE');
  }
  ctx.restore();

  if (proof) drawTideGauge(ctx, 616, PANEL_Y, PANEL_H_PX, view);
  drawPlanChain(ctx, view);
  drawHotbarAndJournal();
  drawFooter();

  // Hover ring mirrors onto the twin: comparing is the core verb.
  if (game.hover && !SHOT) {
    const { x: hx, y: hy } = game.hover;
    for (const [panelX, twinX] of [[LEFT_X, RIGHT_X], [RIGHT_X, LEFT_X]]) {
      const inside = hx >= panelX && hx <= panelX + PANEL_W * PANEL_SCALE
        && hy >= PANEL_Y && hy <= PANEL_Y + PANEL_H * PANEL_SCALE;
      if (!inside) continue;
      const lensOn = game.activeTool === 'lens' && performance.now() < game.toolUntil;
      ctx.strokeStyle = 'rgba(255,214,10,.95)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy, lensOn ? 44 : 20, 0, Math.PI * 2);
      ctx.stroke();
      if (lensOn) pill(ctx, 'LENS x2', hx, hy - 58, '#ffd60a');
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(twinX + (hx - panelX), hy, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  for (const f of game.floats) {
    const age = (performance.now() - f.born) / 1000;
    if (age > 2.2 && !SHOT) continue;
    ctx.globalAlpha = SHOT ? 1 : Math.max(0, 1 - age / 2.2);
    const { w } = pillSize(ctx, f.s, f.size);
    const fx = Math.min(VIEW_W - w / 2 - 6, Math.max(w / 2 + 6, f.x));
    const fy = Math.min(512, Math.max(178, f.y - (SHOT ? 0 : age * 26)));
    pill(ctx, f.s, fx, fy, f.colour, '#10222e', f.size);
    ctx.globalAlpha = 1;
  }
  if (game.paused) pill(ctx, '⏸ PAUSED — P to resume', 640, 120, '#ffd60a');
}

function drawAtlas() {
  ctx.fillStyle = '#0b2233';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  write(ctx, 'LOWTIDE ATLAS', 40, 40, 36, '#ffd60a');
  const pct = Math.round((100 * game.cleared.size) / HARBOR_TOTAL);
  write(ctx, `${game.cleared.size}/60 harbors drained · ${pct}% charted · ${game.relics.size}/36 wreck relics · ${game.medals}/24 medals`,
    40, 74, 18, '#cfe8ef', 'left', 600);
  ctx.fillStyle = '#14374d';
  rounded(ctx, 40, 88, 1200, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#06d6a0';
  if (pct > 0) {
    rounded(ctx, 40, 88, Math.max(20, (1200 * pct) / 100), 20, 10);
    ctx.fill();
  }
  if (pct >= 35) write(ctx, `CHART ${pct}%`, 640, 99, 14, '#06281d', 'center');
  else write(ctx, `CHART ${pct}%`, 52 + (1200 * pct) / 100, 99, 14, '#e8f6fa', 'left');

  const diffCounts = [8, 10, 12, 12, 14, 14];
  for (let coast = 0; coast < 6; coast++) {
    const y = 124 + coast * 70;
    write(ctx, COAST_NAMES[coast].toUpperCase(), 40, y + 2, 13.5, '#9fd8e8');
    for (let i = 0; i < 10; i++) {
      const index = coast * 10 + i;
      const x = 40 + i * 122;
      const done = game.cleared.has(index);
      const current = index === game.harborIndex;
      const grad = ctx.createLinearGradient(0, y + 10, 0, y + 56);
      grad.addColorStop(0, COAST_ART[coast].skyLow);
      grad.addColorStop(1, COAST_ART[coast].seaDeep);
      ctx.fillStyle = grad;
      rounded(ctx, x, y + 10, 112, 46, 9);
      ctx.fill();
      ctx.strokeStyle = current ? '#ffd60a' : 'rgba(255,255,255,.35)';
      ctx.lineWidth = current ? 3.5 : 1.2;
      ctx.stroke();
      writeFit(ctx, harborName(index), x + 56, y + 26, 14, '#ffffff', 'center', 800, 104);
      write(ctx, done ? '★ DRAINED' : current ? '▶ NOW' : `${diffCounts[coast]} diffs`,
        x + 56, y + 44, 11.5, done ? '#ffd60a' : '#e8f6fa', 'center', 700);
    }
  }
  drawCodexShelf(ctx, {
    relicsFound: game.relics.size, relicSet: game.relics, medals: game.medals,
  });
  drawFooter();
}

function drawResult(t) {
  drawPlay(t, false); // no labels/callouts half-hidden behind the modal
  ctx.fillStyle = 'rgba(6,20,30,.80)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const r = game.result;
  ctx.fillStyle = '#fdf6e3';
  rounded(ctx, 330, 138, 620, 492, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd60a';
  ctx.lineWidth = 5;
  ctx.stroke();
  write(ctx, r.won ? 'HARBOR DRAINED!' : 'THE TIDE WINS', 640, 190, 40,
    r.won ? '#0e7c86' : '#c1443c', 'center');
  const chartPct = Math.round((100 * game.cleared.size) / HARBOR_TOTAL);
  writeFit(ctx, `${game.harbor.name} · Harbor ${game.harborIndex + 1}/60 · ${COAST_NAMES[Math.floor(game.harborIndex / 10)]} · chart ${chartPct}%`,
    640, 226, 16.5, '#5e503f', 'center', 600, 580);

  ctx.fillStyle = r.medal === 'GOLD' ? '#ffd60a'
    : r.medal === 'SILVER' ? '#ced4da' : '#e07a3f';
  ctx.beginPath();
  ctx.arc(640, 292, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,46,.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  write(ctx, '★', 640, 294, 44, '#ffffff', 'center');
  write(ctx, `${r.medal} MEDAL · ${game.medals}/24 medals`, 640, 352, 21, '#10222e', 'center');
  const medalRule = r.medal === 'GOLD' ? 'GOLD: 90%+ accuracy with 90s+ left'
    : r.medal === 'SILVER' ? 'SILVER: 75%+ accuracy · GOLD needs 90% + 90s left'
    : r.medal === 'BRONZE' ? 'BRONZE: cleared · SILVER needs 75% accuracy'
    : 'clear the harbor to earn a medal';
  writeFit(ctx, medalRule, 640, 376, 13.5, '#5e503f', 'center', 600, 580);

  const rows = [
    ['Differences found', `${game.found}/${game.harbor.diffs.length}`],
    ['Accuracy', `${r.accuracy}%  (${game.wrongs} wrong tap${game.wrongs === 1 ? '' : 's'})`],
    ['Time used', `${Math.floor(r.timeUsed / 60)}:${String(r.timeUsed % 60).padStart(2, '0')} of 4:00 par`],
    ['Tide drained to', `row ${game.tideRow}/9 · ${game.relics.size}/36 relics`],
    ['Find points', `+${game.findPts}`],
    ['Relic clues', `+${game.cluePts}`],
    ['Tools spent', `−${game.toolSpend}`],
    ['Clear bonus (+2/s left)', `+${r.clearBonus}`],
  ];
  rows.forEach(([k, v], i) => {
    write(ctx, k, 420, 400 + i * 23, 16, '#5e503f', 'left', 600);
    write(ctx, v, 860, 400 + i * 23, 16, '#10222e', 'right');
  });
  ctx.strokeStyle = 'rgba(94,80,63,.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(420, 400 + rows.length * 23 - 12);
  ctx.lineTo(860, 400 + rows.length * 23 - 12);
  ctx.stroke();
  write(ctx, 'SCORE', 420, 400 + rows.length * 23 + 4, 19, '#10222e', 'left');
  write(ctx, String(game.score), 860, 400 + rows.length * 23 + 4, 24, '#0e7c86', 'right');
  const nextIndex = (game.harborIndex + 1) % HARBOR_TOTAL;
  writeFit(ctx, `N — next: Harbor ${nextIndex + 1}/60 ${harborName(nextIndex)} · A — atlas · R — replay`,
    640, 612, 14.5, '#7fa8ba', 'center', 600, 580);
}

// ---------- input ----------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * VIEW_W) / rect.width,
    y: ((event.clientY - rect.top) * VIEW_H) / rect.height,
  };
}

canvas.addEventListener('click', (event) => {
  const { x, y } = canvasPoint(event);
  if (game.screen === 'atlas') { game.screen = 'play'; return; }
  if (game.screen === 'result') return;

  TOOLS.forEach((tool, i) => {
    const tx = 24 + (i % 6) * 148;
    const ty = 590 + Math.floor(i / 6) * 66;
    if (x >= tx && x <= tx + 140 && y >= ty && y <= ty + 60) useTool(tool);
  });

  for (const panelX of [LEFT_X, RIGHT_X]) {
    const inside = x >= panelX && x <= panelX + PANEL_W * PANEL_SCALE
      && y >= PANEL_Y && y <= PANEL_Y + PANEL_H * PANEL_SCALE;
    if (!inside) continue;
    const localX = (x - panelX) / PANEL_SCALE;
    const localY = (y - PANEL_Y) / PANEL_SCALE;
    const hit = game.harbor.diffs.find((d) => !d.found
      && Math.hypot(d.x - localX, d.y - localY) < d.radius + 8);
    if (hit) registerFind(hit, panelX); else registerWrongTap(x, y);
  }
});
canvas.addEventListener('mousemove', (event) => { game.hover = canvasPoint(event); });

window.addEventListener('keydown', (event) => {
  const key = event.key.toUpperCase();
  const tool = TOOLS.find((t) => t.key === key);
  if (tool && game.screen === 'play') {
    useTool(tool);
  } else if (key === 'H' && game.screen === 'play') {
    if (game.score >= HINT_PRICE || SHOT) {
      game.score -= HINT_PRICE;
      game.toolSpend += HINT_PRICE;
      const diff = game.harbor.diffs.find((d) => !d.found);
      if (diff) {
        game.pins.push({ x: diff.x, y: diff.y, kind: 'sonar', until: performance.now() + 3000 });
        journal(`Hint −${HINT_PRICE} pts: look ${compassHint(diff)}.`, '#ffd60a');
      }
    } else {
      journal(`Hint costs ${HINT_PRICE} pts.`, '#ff8fa3');
    }
  } else if (key === 'A') {
    game.screen = game.screen === 'atlas' ? 'play' : 'atlas';
  } else if (key === 'N') {
    enterHarbor(game.harborIndex + 1);
  } else if (key === 'R') {
    enterHarbor(game.harborIndex);
  } else if (key === 'M') {
    game.muted = !game.muted;
    journal(game.muted ? 'Sound off.' : 'Sound on.');
  } else if (key === 'P' && game.screen === 'play') {
    game.paused = !game.paused;
    journal(game.paused ? 'Paused — the tide holds its breath.' : 'Resumed.');
  }
});

// ---------- staged screenshots (?shot=play|storm|atlas|result) ----------
function stageShot(shot) {
  if (shot === 'play') {
    enterHarbor(7, () => {
      game.score = 1840;
      game.timeLeft = 167;
      game.harbor.diffs.slice(0, 5).forEach((d) => { d.found = true; });
      game.lastFind = game.harbor.diffs[4];
      game.lastFindInfo = { pts: 410, rowFrom: 5, rowTo: 4 };
      game.found = 5;
      game.wrongs = 1;
      game.tideRow = 4;
      game.streak = 3;
      game.surgeIn = 2;
      game.lastFindAt = performance.now();
      game.harbor.clues.slice(0, 3).forEach((c) => {
        c.taken = true;
        game.relics.add(c.relic);
      });
      game.harbor.clues.slice(3, 5).forEach((c) => { c.row = 3; c.taken = false; });
      game.activeTool = 'sonar';
      const next = game.harbor.diffs[5];
      game.pins.push({ x: next.x, y: next.y, kind: 'sonar', until: Infinity });
      journal('Wrong tap +18s flood · next +32s', '#ff8fa3');
      journal('Drain row 5→4 · 2 clues +240 pts', '#ffd60a');
      journal('Found: lit window (−1 tide row)', '#06d6a0');
      journal('Sonar: east water differs there', '#4cc9f0');
    });
  } else if (shot === 'storm') {
    enterHarbor(53, () => {
      game.score = 2610;
      game.timeLeft = 121;
      game.night = true;
      game.storm = true;
      game.harbor.diffs.slice(0, 6).forEach((d) => { d.found = true; });
      game.lastFind = game.harbor.diffs[5];
      game.lastFindInfo = { pts: 290, rowFrom: 4, rowTo: 3 };
      game.found = 6;
      game.wrongs = 2;
      game.tideRow = 3;
      game.streak = 2;
      game.surgeIn = 1;
      game.lastFindAt = performance.now();
      game.activeTool = 'lantern';
      game.frozenUntil = Infinity;
      journal('Lantern lit against the storm tide.', '#ffd60a');
      journal('Freeze Tide: wrong free 15s.', '#4cc9f0');
      journal('Found: missing buoy (−1 tide row)', '#06d6a0');
    });
  } else if (shot === 'atlas') {
    enterHarbor(37, () => {
      for (let i = 0; i < 37; i++) game.cleared.add(i);
      game.cleared.add(38);
      for (let i = 0; i < 23; i++) game.relics.add(i);
      game.medals = 15;
      game.score = 48210;
      game.screen = 'atlas';
    });
  } else if (shot === 'result') {
    enterHarbor(7, () => {
      game.score = 3240;
      game.findPts = 2680;
      game.cluePts = 720;
      game.toolSpend = 160;
      game.medals = 14;
      game.timeLeft = 148;
      game.found = game.harbor.diffs.length;
      game.harbor.diffs.forEach((d) => { d.found = true; });
      game.wrongs = 1;
      game.tideRow = 0;
      game.harbor.clues.forEach((c) => {
        c.taken = true;
        game.relics.add(c.relic);
      });
      for (let i = 0; i < 12; i++) game.cleared.add(i);
      settleHarbor(true);
    });
  }
}

if (SHOT) stageShot(SHOT); else enterHarbor(0);

let lastFrame = performance.now();
function frame(t) {
  const dt = Math.min(0.1, (t - lastFrame) / 1000);
  lastFrame = t;
  if (!SHOT && game.screen === 'play' && !game.paused) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      settleHarbor(false);
    }
  }
  if (game.screen === 'atlas') drawAtlas();
  else if (game.screen === 'result') drawResult(t);
  else drawPlay(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
