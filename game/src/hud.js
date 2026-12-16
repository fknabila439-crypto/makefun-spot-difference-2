// HUD proof pieces: the decision is priced in numbers before the player
// clicks. Forecast breakdown, sea intents, wrong-tap consequence, a
// numbered plan chain, the tide gauge with its next-move arrows, and
// the atlas codex/medal shelf — systems proved, not claimed.
import { rounded, write, pill } from './painter.js';
import { TIDE_ROWS } from './tuning.js';

function card(ctx, x, y, w, h, edge) {
  ctx.fillStyle = '#0e2c3f';
  rounded(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
}
const heading = (ctx, s, x, y, colour) => write(ctx, s, x, y, 13, colour);

// Three cards across the top (y 70..148): what the next find pays and
// why, what the sea intends to do next, and what a wrong tap costs.
export function drawForecastStrip(ctx, v) {
  card(ctx, 24, 70, 470, 78, 'rgba(6,214,160,.65)');
  heading(ctx, 'NEXT FIND — FORECAST', 40, 86, '#06d6a0');
  write(ctx, `+${v.totalNext}`, 478, 90, 28, '#06d6a0', 'right');
  write(ctx, `base ${v.base} + streak x${v.streakNext} ${v.comboNext} + ${v.clues} clues ${v.cluePts}`,
    40, 112, 16, '#e8f6fa', 'left', 700);
  write(ctx, v.clues > 0
    ? `draining row ${v.rowAfter} uncovers: ${v.relicNames}`
    : `row ${v.rowAfter} floor is bare — drain deeper for relics`,
  40, 134, 13.5, '#ffd60a', 'left', 700);

  card(ctx, 506, 70, 400, 78, 'rgba(76,201,240,.65)');
  heading(ctx, 'SEA INTENTS', 522, 86, '#4cc9f0');
  write(ctx, `🌊 SURGE in ${v.surgeIn} find${v.surgeIn === 1 ? '' : 's'}: sea +1 row`,
    522, 110, 16, '#ffffff');
  write(ctx, v.storm
    ? '⛈ STORM TIDE: wrong taps flood double-row'
    : v.night
      ? '🌙 NIGHT: lantern corners stay dark'
      : '☀ calm sea — streak window 12s per find',
  522, 132, 14, '#9fd8e8', 'left', 700);
  write(ctx, `${v.diffsLeft} left`, 890, 92, 20, '#ffd60a', 'right');

  card(ctx, 918, 70, 338, 78, 'rgba(255,89,100,.75)');
  heading(ctx, 'WRONG TAP', 934, 86, '#ff8fa3');
  write(ctx, `+${v.wrongCost}s FLOOD`, 1240, 90, 23, '#ff5964', 'right');
  write(ctx, `sea refills row ${v.tideRow}→${Math.min(TIDE_ROWS, v.tideRow + 1)} · streak lost`,
    934, 114, 14.5, '#ffe3e8', 'left', 700);
  write(ctx, `next wrong +${v.nextWrong}s · hint −${v.hintCost} pts`,
    934, 134, 13.5, '#ff8fa3', 'left', 700);
}

// The route the numbers buy, as five numbered steps under the panels.
export function drawPlanChain(ctx, v) {
  ctx.fillStyle = '#102f42';
  rounded(ctx, 24, 556, 1232, 28, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,10,.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const steps = [
    `1 FIND +${v.totalNext}`,
    `2 DRAIN row ${v.tideRow}→${v.rowAfter}`,
    v.clues > 0 ? `3 REVEAL ${v.clues} relic${v.clues === 1 ? '' : 's'} +${v.cluePts}` : '3 FLOOR BARE',
    `4 SURGE in ${v.surgeIn} — beat it`,
    '5 CLEAR +2/s left',
  ];
  write(ctx, 'PLAN', 40, 571, 13, '#ffd60a');
  steps.forEach((step, i) => {
    const x = 110 + i * 228;
    write(ctx, step, x, 571, 15, i === 0 ? '#06d6a0' : '#e8f6fa');
    if (i < steps.length - 1) write(ctx, '→', x + 205, 571, 16, '#ffd60a', 'center');
  });
}

// Vertical tide gauge between the twins. Arrows on the gauge itself
// forecast the next two moves: find drains a row, wrong tap floods one.
export function drawTideGauge(ctx, x, y, height, v) {
  ctx.fillStyle = '#102f42';
  rounded(ctx, x, y, 56, height, 10);
  ctx.fill();
  write(ctx, 'TIDE', x + 28, y + 20, 14, '#9fd8e8', 'center');
  for (let i = 0; i < TIDE_ROWS; i++) {
    const rowNumber = TIDE_ROWS - i;
    const filled = rowNumber <= v.tideRow;
    ctx.fillStyle = filled ? '#12909b' : '#1d4258';
    rounded(ctx, x + 9, y + 40 + i * 36, 38, 29, 6);
    ctx.fill();
    write(ctx, String(rowNumber), x + 28, y + 55 + i * 36, 15,
      filled ? '#ffffff' : '#5b7d8f', 'center');
  }
  write(ctx, `${v.tideRow}/9`, x + 28, y + height - 18, 16, '#ffd60a', 'center');

  const rowCentreY = (row) => y + 40 + (TIDE_ROWS - row) * 36 + 15;
  if (v.tideRow > 0) {
    const cy = rowCentreY(v.tideRow - 1);
    ctx.fillStyle = '#06d6a0';
    ctx.beginPath();
    ctx.moveTo(x - 4, cy);
    ctx.lineTo(x - 18, cy - 8);
    ctx.lineTo(x - 18, cy + 8);
    ctx.closePath();
    ctx.fill();
    pill(ctx, `FIND → ROW ${v.tideRow - 1}`, x - 22, cy, '#06d6a0', '#06281d');
  }
  if (v.tideRow < TIDE_ROWS) {
    const cy = rowCentreY(v.tideRow + 1);
    ctx.fillStyle = '#ff5964';
    ctx.beginPath();
    ctx.moveTo(x + 60, cy);
    ctx.lineTo(x + 74, cy - 8);
    ctx.lineTo(x + 74, cy + 8);
    ctx.closePath();
    ctx.fill();
    pill(ctx, `WRONG +${v.wrongCost}s → ROW ${v.tideRow + 1}`, x + 78, cy, '#ff5964', '#2b0a0e');
  }
  if (v.surgeIn <= 2) {
    pill(ctx, `🌊 SURGE IN ${v.surgeIn}`, x + 28, y + height + 16, '#4cc9f0', '#06222e');
  }
}

// Atlas bottom shelf: all 36 relic slots and 24 medal slots in one frame.
export function drawCodexShelf(ctx, v) {
  const y = 618;
  card(ctx, 24, y, 820, 104, 'rgba(255,214,10,.55)');
  heading(ctx, `WRECK RELIC CODEX — ${v.relicsFound}/36 recovered from the drained floor`,
    40, y + 18, '#ffd60a');
  const icons = ['⚓', '🧭', '🔔', '🗝', '⚙', '🐚', '🦪', '🪙', '🧲', '🔱', '🏺', '📜'];
  for (let i = 0; i < 36; i++) {
    const cx = 52 + (i % 18) * 44;
    const cy = y + 48 + Math.floor(i / 18) * 34;
    const got = v.relicSet.has(i);
    ctx.fillStyle = got ? '#ffd60a' : '#1d4258';
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = got ? 1 : 0.35;
    write(ctx, icons[i % icons.length], cx, cy + 1, 15, '#10222e', 'center');
    ctx.globalAlpha = 1;
  }

  card(ctx, 856, y, 400, 104, 'rgba(255,214,10,.55)');
  heading(ctx, `MEDAL SHELF — ${v.medals}/24`, 872, y + 18, '#ffd60a');
  const medalColours = ['#ffd60a', '#ced4da', '#e07a3f'];
  for (let i = 0; i < 24; i++) {
    const cx = 884 + (i % 12) * 32;
    const cy = y + 50 + Math.floor(i / 12) * 36;
    const got = i < v.medals;
    ctx.fillStyle = got ? medalColours[i % 3] : '#1d4258';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    write(ctx, '★', cx, cy + 1, 14, got ? '#ffffff' : '#5b7d8f', 'center');
  }
}
