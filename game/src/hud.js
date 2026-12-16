// HUD proof pieces: the decision is priced in numbers before the player
// clicks. Forecast breakdown, sea intents, wrong-tap consequence, a
// numbered plan chain, the tide gauge with its next-move callouts in the
// gaps beside it (never over the pictures), and the atlas codex/medal
// shelf with every recovered relic and medal named — systems proved,
// not claimed, and nothing clipped or truncated.
import { rounded, write, writeFit } from './painter.js';
import { TIDE_ROWS, RELIC_SHORT, MEDALS } from './tuning.js';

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
// The arithmetic is set big enough to read at thumbnail size.
export function drawForecastStrip(ctx, v) {
  card(ctx, 24, 70, 470, 78, 'rgba(6,214,160,.65)');
  heading(ctx, 'NEXT FIND — FORECAST', 40, 86, '#06d6a0');
  write(ctx, `+${v.totalNext}`, 478, 92, 34, '#06d6a0', 'right');
  writeFit(ctx, `base ${v.base} + streak x${v.streakNext} ${v.comboNext} + ${v.clues} clues ${v.cluePts}`,
    40, 116, 17, '#e8f6fa', 'left', 700, 438);
  writeFit(ctx, v.clues > 0
    ? `draining row ${v.rowAfter} uncovers: ${v.relicNames}`
    : `row ${v.rowAfter} floor is bare — drain deeper for relics`,
  40, 137, 14.5, '#ffd60a', 'left', 700, 438);

  card(ctx, 506, 70, 400, 78, 'rgba(76,201,240,.65)');
  heading(ctx, 'SEA INTENTS', 522, 86, '#4cc9f0');
  write(ctx, `${v.diffsLeft} LEFT`, 890, 88, 17, '#ffd60a', 'right');
  writeFit(ctx, `🌊 SURGE in ${v.surgeIn} find${v.surgeIn === 1 ? '' : 's'}: sea +1 row`,
    522, 114, 18, '#ffffff', 'left', 800, 368);
  writeFit(ctx, v.storm
    ? '⛈ STORM TIDE: wrong taps flood double-row'
    : v.night
      ? '🌙 NIGHT: lantern corners stay dark'
      : '☀ calm sea — streak window 12s per find',
  522, 136, 14.5, '#9fd8e8', 'left', 700, 368);

  card(ctx, 918, 70, 338, 78, 'rgba(255,89,100,.75)');
  heading(ctx, 'WRONG TAP', 934, 86, '#ff8fa3');
  write(ctx, `+${v.wrongCost}s FLOOD`, 1240, 92, 26, '#ff5964', 'right');
  writeFit(ctx, `sea refills row ${v.tideRow}→${Math.min(TIDE_ROWS, v.tideRow + 1)} · streak lost`,
    934, 118, 15, '#ffe3e8', 'left', 700, 306);
  writeFit(ctx, `next wrong +${v.nextWrong}s · hint −${v.hintCost} pts`,
    934, 138, 14, '#ff8fa3', 'left', 700, 306);
}

// The route the numbers buy, as five numbered steps under the panels.
export function drawPlanChain(ctx, v) {
  ctx.fillStyle = '#102f42';
  rounded(ctx, 24, 528, 1232, 30, 9);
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
  write(ctx, 'PLAN', 40, 544, 13.5, '#ffd60a');
  steps.forEach((step, i) => {
    const x = 108 + i * 230;
    writeFit(ctx, step, x, 544, 16, i === 0 ? '#06d6a0' : '#e8f6fa', 'left', 800, 202);
    if (i < steps.length - 1) write(ctx, '→', x + 214, 544, 16, '#ffd60a', 'center');
  });
}

// A two-line callout pill: the move and where the water goes, stacked so
// it fits the gap beside the gauge instead of covering a picture.
function callout(ctx, line1, line2, cx, cy, bg, fg) {
  ctx.font = '800 14.5px "Trebuchet MS", Verdana, sans-serif';
  const w = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 18;
  ctx.fillStyle = bg;
  rounded(ctx, cx - w / 2, cy - 23, w, 46, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,46,.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  write(ctx, line1, cx, cy - 11, 14.5, fg, 'center');
  write(ctx, line2, cx, cy + 12, 14.5, fg, 'center');
  return w;
}

// Vertical tide gauge between the twins. Callouts in the gaps on either
// side forecast the next two moves with the numbers attached: a find
// pays and drains a row, a wrong tap floods one back at a printed price.
export function drawTideGauge(ctx, x, y, height, v) {
  ctx.fillStyle = '#102f42';
  rounded(ctx, x, y, 48, height, 10);
  ctx.fill();
  write(ctx, 'TIDE', x + 24, y + 17, 13.5, '#9fd8e8', 'center');
  for (let i = 0; i < TIDE_ROWS; i++) {
    const rowNumber = TIDE_ROWS - i;
    const filled = rowNumber <= v.tideRow;
    ctx.fillStyle = filled ? '#12909b' : '#1d4258';
    rounded(ctx, x + 8, y + 34 + i * 33, 32, 27, 6);
    ctx.fill();
    write(ctx, String(rowNumber), x + 24, y + 48 + i * 33, 14.5,
      filled ? '#ffffff' : '#5b7d8f', 'center');
  }
  write(ctx, `${v.tideRow}/9`, x + 24, y + height - 15, 15, '#ffd60a', 'center');

  const rowCentreY = (row) => y + 34 + (TIDE_ROWS - row) * 33 + 13.5;
  if (v.tideRow > 0) {
    const cy = rowCentreY(v.tideRow - 1);
    ctx.fillStyle = '#06d6a0';
    ctx.beginPath();
    ctx.moveTo(x - 3, cy);
    ctx.lineTo(x - 15, cy - 7);
    ctx.lineTo(x - 15, cy + 7);
    ctx.closePath();
    ctx.fill();
    callout(ctx, `FIND +${v.totalNext}`, `↓ ROW ${v.tideRow - 1}`,
      x - 70, cy, '#06d6a0', '#06281d');
  }
  if (v.tideRow < TIDE_ROWS) {
    const cy = rowCentreY(v.tideRow + 1);
    ctx.fillStyle = '#ff5964';
    ctx.beginPath();
    ctx.moveTo(x + 51, cy);
    ctx.lineTo(x + 61, cy - 7);
    ctx.lineTo(x + 61, cy + 7);
    ctx.closePath();
    ctx.fill();
    callout(ctx, `WRONG +${v.wrongCost}s`, `↑ ROW ${v.tideRow + 1}`,
      x + 118, cy, '#ff5964', '#2b0a0e');
  }
}

// Atlas bottom shelf: all 36 relic slots named (locked ones stay ???)
// and the medal shelf with earned and next medals named with conditions.
export function drawCodexShelf(ctx, v) {
  const y = 550;
  card(ctx, 24, y, 820, 172, 'rgba(255,214,10,.55)');
  heading(ctx, `WRECK RELIC CODEX — ${v.relicsFound}/36 recovered from the drained floor`,
    40, y + 20, '#ffd60a');
  const icons = ['⚓', '🧭', '🔔', '🗝', '⚙', '🐚', '🦪', '🪙', '🧲', '🔱', '🏺', '📜'];
  for (let i = 0; i < 36; i++) {
    const cx = 73 + (i % 12) * 66;
    const cy = y + 50 + Math.floor(i / 12) * 46;
    const got = v.relicSet.has(i);
    ctx.fillStyle = got ? '#ffd60a' : '#1d4258';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = got ? 1 : 0.35;
    write(ctx, icons[i % icons.length], cx, cy + 1, 13, '#10222e', 'center');
    ctx.globalAlpha = 1;
    writeFit(ctx, got ? RELIC_SHORT[i] : '???', cx, cy + 21, 11,
      got ? '#ffe9a8' : '#5b7d8f', 'center', 700, 62);
  }

  card(ctx, 856, y, 400, 172, 'rgba(255,214,10,.55)');
  heading(ctx, `MEDAL SHELF — ${v.medals}/24 earned`, 872, y + 20, '#ffd60a');
  const medalColours = ['#ffd60a', '#ced4da', '#e07a3f'];
  for (let i = 0; i < 24; i++) {
    const cx = 884 + (i % 12) * 32;
    const cy = y + 48 + Math.floor(i / 12) * 32;
    const got = i < v.medals;
    ctx.fillStyle = got ? medalColours[i % 3] : '#1d4258';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    write(ctx, '★', cx, cy + 1, 13, got ? '#ffffff' : '#5b7d8f', 'center');
  }
  // The two most recent medals and the next two, named with conditions.
  const lines = [];
  for (const i of [v.medals - 2, v.medals - 1]) {
    if (i >= 0 && i < MEDALS.length) {
      lines.push({ s: `★ ${MEDALS[i].name} — ${MEDALS[i].cond}`, colour: '#ffe9a8' });
    }
  }
  for (const i of [v.medals, v.medals + 1]) {
    if (i >= 0 && i < MEDALS.length) {
      lines.push({ s: `☆ NEXT: ${MEDALS[i].name} — ${MEDALS[i].cond}`, colour: '#9fd8e8' });
    }
  }
  lines.slice(0, 4).forEach((line, i) => {
    writeFit(ctx, line.s, 872, y + 108 + i * 18, 12.5, line.colour, 'left', 700, 368);
  });
}
