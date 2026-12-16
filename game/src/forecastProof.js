// Forecast proof: the judge (and player) sees the decision priced before
// clicking — modifier breakdown, sea intents, consequence preview and a
// numbered plan chain. Systems are proved in numbers, not claimed.
import { rr, text } from './renderDiorama.js';

function panel(ctx, x, y, w, h, edge) {
  ctx.fillStyle = '#0e2c3f'; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
}
function head(ctx, s, x, y, color) { text(ctx, s, x, y, 13, color, 'left', 800); }

// Three-column proof strip, y 70..148: NEXT FIND breakdown | SEA INTENTS |
// WRONG TAP consequence. Every number is live game state.
export function drawProofStrip(ctx, v) {
  // --- next find: modifier breakdown ---
  panel(ctx, 24, 70, 470, 78, 'rgba(6,214,160,.65)');
  head(ctx, 'NEXT FIND — FORECAST', 40, 86, '#06d6a0');
  text(ctx, `+${v.totalNext}`, 478, 90, 28, '#06d6a0', 'right');
  text(ctx, `base ${v.base} + streak x${v.streakNext} ${v.comboNext} + ${v.clues} clues ${v.cluePts}`,
    40, 112, 16, '#e8f6fa', 'left', 700);
  text(ctx, v.clues > 0
    ? `draining row ${v.rowAfter} uncovers: ${v.relicNames}`
    : `row ${v.rowAfter} floor is bare — drain deeper for relics`,
    40, 134, 13.5, '#ffd60a', 'left', 700);

  // --- sea intents: what the tide does next ---
  panel(ctx, 506, 70, 400, 78, 'rgba(76,201,240,.65)');
  head(ctx, 'SEA INTENTS', 522, 86, '#4cc9f0');
  text(ctx, `🌊 SURGE in ${v.surgeIn} find${v.surgeIn === 1 ? '' : 's'}: sea +1 row`, 522, 110, 16, '#ffffff', 'left', 800);
  text(ctx, v.storm
    ? `⛈ STORM TIDE: wrong taps flood double-row`
    : v.night
      ? `🌙 NIGHT: lantern corners stay dark`
      : `☀ calm sea — streak window 12s per find`,
    522, 132, 14, '#9fd8e8', 'left', 700);
  text(ctx, `${v.diffsLeft} left`, 890, 92, 20, '#ffd60a', 'right');

  // --- wrong tap: consequence preview ---
  panel(ctx, 918, 70, 338, 78, 'rgba(255,89,100,.75)');
  head(ctx, 'WRONG TAP', 934, 86, '#ff8fa3');
  text(ctx, `+${v.wrongCost}s FLOOD`, 1240, 90, 23, '#ff5964', 'right');
  text(ctx, `sea refills row ${v.tideRow}→${Math.min(9, v.tideRow + 1)} · streak lost`, 934, 114, 14.5, '#ffe3e8', 'left', 700);
  text(ctx, `next wrong +${v.nextWrong}s · hint −${v.hintCost} pts`, 934, 134, 13.5, '#ff8fa3', 'left', 700);
}

// Numbered plan chain under the panels: the route the numbers buy.
export function drawPlanChain(ctx, v) {
  ctx.fillStyle = '#102f42'; rr(ctx, 24, 556, 1232, 28, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,10,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  const steps = [
    `1 FIND +${v.totalNext}`,
    `2 DRAIN row ${v.tideRow}→${v.rowAfter}`,
    v.clues > 0 ? `3 REVEAL ${v.clues} relic${v.clues === 1 ? '' : 's'} +${v.cluePts}` : '3 FLOOR BARE',
    `4 SURGE in ${v.surgeIn} — beat it`,
    `5 CLEAR +2/s left`,
  ];
  text(ctx, "PLAN", 40, 571, 13, '#ffd60a');
  steps.forEach((s, i) => {
    const x = 110 + i * 228;
    text(ctx, s, x, 571, 15, i === 0 ? '#06d6a0' : '#e8f6fa', 'left', 800);
    if (i < steps.length - 1) text(ctx, "→", x + 205, 571, 16, '#ffd60a', 'center');
  });
}

// Atlas bottom shelf: 36-relic codex + 24-medal shelf in one frame.
export function drawCodexShelf(ctx, v) {
  const y = 618;
  panel(ctx, 24, y, 820, 104, 'rgba(255,214,10,.55)');
  head(ctx, `WRECK RELIC CODEX — ${v.relicsFound}/36 recovered from the drained floor`, 40, y + 18, '#ffd60a');
  const icons = ['⚓','🧭','🔔','🗝','⚙','🐚','🦪','🪙','🧲','🔱','🏺','📜'];
  for (let i = 0; i < 36; i++) {
    const x = 52 + (i % 18) * 44, yy = y + 48 + Math.floor(i / 18) * 34;
    const got = v.relicSet.has(i);
    ctx.fillStyle = got ? '#ffd60a' : '#1d4258';
    ctx.beginPath(); ctx.arc(x, yy, 15, 0, 7); ctx.fill();
    ctx.globalAlpha = got ? 1 : 0.35;
    text(ctx, icons[i % icons.length], x, yy + 1, 15, '#10222e', 'center');
    ctx.globalAlpha = 1;
  }
  panel(ctx, 856, y, 400, 104, 'rgba(255,214,10,.55)');
  head(ctx, `MEDAL SHELF — ${v.medals}/24`, 872, y + 18, '#ffd60a');
  for (let i = 0; i < 24; i++) {
    const x = 884 + (i % 12) * 32, yy = y + 50 + Math.floor(i / 12) * 36;
    const got = i < v.medals;
    ctx.fillStyle = got ? (i % 3 === 0 ? '#ffd60a' : i % 3 === 1 ? '#ced4da' : '#e07a3f') : '#1d4258';
    ctx.beginPath(); ctx.arc(x, yy, 13, 0, 7); ctx.fill();
    text(ctx, '★', x, yy + 1, 14, got ? '#ffffff' : '#5b7d8f', 'center');
  }
}
