// Diorama renderer: saturated harbor panels, tide waterline, floating labels.
// The sea level is drawn from the tide ledger, so the mechanic is visible in
// every frame: drained rows expose the harbor floor and its drowned clues.
import { PANEL_W, PANEL_H } from './harborForge.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function text(ctx, s, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
export function label(ctx, s, x, y, bg, fg = '#10222e') {
  ctx.font = '800 15.5px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(s).width + 20;
  ctx.fillStyle = bg; rr(ctx, x - w / 2, y - 13, w, 26, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,46,.45)'; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, s, x, y + 1, 15.5, fg, 'center');
}

function isoBox(ctx, x, y, w, h, d, cTop, cLeft, cRight) {
  ctx.fillStyle = cLeft; ctx.beginPath();
  ctx.moveTo(x - w/2, y - h); ctx.lineTo(x, y - h + d/2); ctx.lineTo(x, y + d/2); ctx.lineTo(x - w/2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = cRight; ctx.beginPath();
  ctx.moveTo(x + w/2, y - h); ctx.lineTo(x, y - h + d/2); ctx.lineTo(x, y + d/2); ctx.lineTo(x + w/2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = cTop; ctx.beginPath();
  ctx.moveTo(x - w/2, y - h); ctx.lineTo(x, y - h - d/2); ctx.lineTo(x + w/2, y - h); ctx.lineTo(x, y - h + d/2); ctx.closePath(); ctx.fill();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}

function drawObj(ctx, o, pal, night, t) {
  if (o.gone) return;
  const bob = (o.type === 'boat' || o.type === 'buoy') ? Math.sin(t / 600 + o.x) * 2.5 : 0;
  const x = o.x, y = o.y + bob;
  ctx.save(); ctx.translate(x, y);
  switch (o.type) {
    case 'sun': {
      ctx.fillStyle = night ? '#f4f1de' : '#ffd60a';
      ctx.beginPath(); ctx.arc(0, 0, night ? 17 : 24, 0, 7); ctx.fill();
      if (!night) { ctx.strokeStyle = 'rgba(255,183,3,.8)'; ctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t / 4000;
          ctx.beginPath(); ctx.moveTo(Math.cos(a)*30, Math.sin(a)*30); ctx.lineTo(Math.cos(a)*40, Math.sin(a)*40); ctx.stroke(); } }
      break; }
    case 'cloud': {
      ctx.fillStyle = night ? 'rgba(70,76,120,.9)' : 'rgba(255,255,255,.95)';
      ctx.scale(o.s, o.s);
      [[0,0,26],[24,4,20],[-24,5,19],[8,-10,20]].forEach(([cx,cy,cr]) => { ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill(); });
      break; }
    case 'gull': {
      ctx.strokeStyle = night ? '#cdd6f4' : '#264653'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const f = Math.sin(t / 220 + o.x) * 5 * o.s;
      ctx.beginPath(); ctx.moveTo(-13*o.s, f); ctx.quadraticCurveTo(-5*o.s, -6*o.s, 0, 0);
      ctx.quadraticCurveTo(5*o.s, -6*o.s, 13*o.s, f); ctx.stroke();
      break; }
    case 'house': {
      isoBox(ctx, 0, 0, o.w, o.h, 26, shade(pal.wall, .92), pal.wall, shade(pal.wall, .8));
      // roof prism
      ctx.fillStyle = pal.roof; ctx.beginPath();
      ctx.moveTo(-o.w/2 - 5, -o.h); ctx.lineTo(0, -o.h - 30); ctx.lineTo(o.w/2 + 5, -o.h); ctx.lineTo(0, -o.h + 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(pal.roof, .78); ctx.beginPath();
      ctx.moveTo(0, -o.h - 30); ctx.lineTo(o.w/2 + 5, -o.h); ctx.lineTo(0, -o.h + 13); ctx.closePath(); ctx.fill();
      if (o.chimney) { ctx.fillStyle = '#9d6b53'; ctx.fillRect(o.w/4, -o.h - 34, 10, 20);
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        [0,1,2].forEach(i => { ctx.beginPath(); ctx.arc(o.w/4 + 5 + Math.sin(t/700 + i)*3, -o.h - 42 - i*11, 5 + i*2.4, 0, 7); ctx.fill(); }); }
      // windows (lit state is a difference!)
      for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 2; c++) {
        const wx = -o.w/4 + c * o.w/2.6, wy = -o.h + 22 + r2 * 26;
        ctx.fillStyle = o.lit ? '#ffd60a' : (night ? '#2b2d5c' : '#7fd1d9');
        ctx.fillRect(wx - 6, wy - 8, 12, 16);
        ctx.strokeStyle = 'rgba(16,34,46,.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(wx - 6, wy - 8, 12, 16);
        if (o.lit) { ctx.fillStyle = 'rgba(255,214,10,.28)'; ctx.beginPath(); ctx.arc(wx, wy, 17, 0, 7); ctx.fill(); }
      }
      ctx.fillStyle = o.door; ctx.fillRect(-7, -24, 14, 24);
      if (o.awning) { ctx.fillStyle = pal.accent; ctx.beginPath();
        ctx.moveTo(-o.w/2 + 2, -30); ctx.lineTo(o.w/2 - 2, -30); ctx.lineTo(o.w/2 - 8, -18); ctx.lineTo(-o.w/2 + 8, -18); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        for (let i = 0; i < 4; i++) ctx.fillRect(-o.w/2 + 6 + i * (o.w-12)/4, -30, (o.w-12)/8, 12); }
      break; }
    case 'lighthouse': {
      for (let i = 0; i < o.stripes; i++) { ctx.fillStyle = i % 2 ? '#f1fa8c' : '#e63946';
        const wTop = 15 - i * 1.6, wBot = 17 - i * 1.6, yy = -i * 30;
        ctx.beginPath(); ctx.moveTo(-wBot, yy); ctx.lineTo(-wTop, yy - 30); ctx.lineTo(wTop, yy - 30); ctx.lineTo(wBot, yy); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#10222e'; ctx.fillRect(-11, -o.stripes*30 - 16, 22, 16);
      ctx.fillStyle = '#ffd60a'; ctx.fillRect(-7, -o.stripes*30 - 13, 14, 10);
      if (night || o.lit) { const a = Math.sin(t / 1400) * .5;
        ctx.fillStyle = 'rgba(255,214,10,.30)'; ctx.beginPath();
        ctx.moveTo(0, -o.stripes*30 - 8); ctx.lineTo(Math.cos(a)*150, -o.stripes*30 - 8 + Math.sin(a)*60 - 26);
        ctx.lineTo(Math.cos(a)*150, -o.stripes*30 - 8 + Math.sin(a)*60 + 26); ctx.closePath(); ctx.fill(); }
      break; }
    case 'tree': {
      ctx.scale(o.s, o.s);
      ctx.fillStyle = '#7f5539'; ctx.fillRect(-4, -34, 8, 34);
      ctx.fillStyle = night ? '#1d5c4d' : '#2a9d5c';
      [[0,-58,26],[-17,-42,19],[17,-42,19]].forEach(([cx,cy,cr]) => { ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill(); });
      ctx.fillStyle = '#ff5964';
      [[-10,-52],[12,-62],[4,-40]].forEach(([cx,cy]) => { ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, 7); ctx.fill(); });
      break; }
    case 'lamp': {
      ctx.strokeStyle = '#264653'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke();
      ctx.fillStyle = o.lit ? '#ffd60a' : '#adb5bd';
      ctx.beginPath(); ctx.arc(0, -52, 8, 0, 7); ctx.fill();
      if (o.lit) { ctx.fillStyle = 'rgba(255,214,10,.30)'; ctx.beginPath(); ctx.arc(0, -52, 21, 0, 7); ctx.fill(); }
      break; }
    case 'crate': isoBox(ctx, 0, 0, 34, 26, 18, shade(o.c, 1.15), o.c, shade(o.c, .8));
      ctx.strokeStyle = 'rgba(16,34,46,.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-17, -26); ctx.lineTo(0, -13); ctx.lineTo(17, -26); ctx.stroke(); break;
    case 'barrel': {
      ctx.fillStyle = o.c; rr(ctx, -12, -32, 24, 32, 7); ctx.fill();
      ctx.fillStyle = 'rgba(16,34,46,.35)'; ctx.fillRect(-12, -24, 24, 4); ctx.fillRect(-12, -10, 24, 4);
      ctx.fillStyle = shade(o.c, 1.2); ctx.beginPath(); ctx.ellipse(0, -32, 12, 4.5, 0, 0, 7); ctx.fill();
      break; }
    case 'cart': {
      ctx.fillStyle = '#a98467'; ctx.fillRect(-24, -26, 48, 16);
      ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(-6, -30, 13, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#5e503f';
      [-15, 15].forEach(wx => { ctx.beginPath(); ctx.arc(wx, -4, 8, 0, 7); ctx.fill();
        ctx.fillStyle = '#e9e2cf'; ctx.beginPath(); ctx.arc(wx, -4, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#5e503f'; });
      break; }
    case 'sign': {
      ctx.fillStyle = '#7f5539'; ctx.fillRect(-3, -44, 6, 44);
      ctx.fillStyle = o.c; rr(ctx, -26, -66, 52, 24, 5); ctx.fill();
      text(ctx, 'FISH', 0, -53, 14, '#ffffff', 'center');
      break; }
    case 'flagpole': {
      ctx.strokeStyle = '#264653'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -86); ctx.stroke();
      ctx.fillStyle = o.c; const wv = Math.sin(t / 300) * 4;
      ctx.beginPath(); ctx.moveTo(0, -86); ctx.quadraticCurveTo(20, -82 + wv, 38, -78 + wv);
      ctx.quadraticCurveTo(20, -70 + wv, 0, -64); ctx.closePath(); ctx.fill();
      break; }
    case 'boat': {
      ctx.scale(o.flip ? -1 : 1, 1);
      ctx.fillStyle = o.hull; ctx.beginPath();
      ctx.moveTo(-34, -8); ctx.lineTo(34, -8); ctx.lineTo(22, 10); ctx.lineTo(-22, 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(o.hull, 1.3); ctx.fillRect(-34, -13, 68, 6);
      ctx.strokeStyle = '#5e503f'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -66); ctx.stroke();
      ctx.fillStyle = o.sail; ctx.beginPath();
      ctx.moveTo(3, -64); ctx.quadraticCurveTo(30, -40, 4, -16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath();
      ctx.moveTo(-3, -60); ctx.quadraticCurveTo(-24, -40, -4, -16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath();
      ctx.moveTo(0, -66); ctx.lineTo(15, -61); ctx.lineTo(0, -56); ctx.closePath(); ctx.fill();
      break; }
    case 'buoy': {
      ctx.fillStyle = o.c; ctx.beginPath();
      ctx.moveTo(-11, 4); ctx.lineTo(0, -20); ctx.lineTo(11, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-7.5, -9, 15, 5);
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(0, -23, 4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 7, 17 + Math.sin(t/500 + o.x)*3, 4.5, 0, 0, 7); ctx.stroke();
      break; }
  }
  ctx.restore();
}

export function drawPanel(ctx, px, py, harbor, side, pal, night, tideRow, t, opts = {}) {
  const objs = side === 'left' ? harbor.left : harbor.right;
  ctx.save();
  rr(ctx, px, py, PANEL_W, PANEL_H, 12); ctx.clip();
  const sky = ctx.createLinearGradient(0, py, 0, py + 300);
  sky.addColorStop(0, pal.sky); sky.addColorStop(1, pal.sky2);
  ctx.fillStyle = sky; ctx.fillRect(px, py, PANEL_W, PANEL_H);
  // distant headland
  ctx.fillStyle = night ? '#232a52' : 'rgba(42,157,143,.45)';
  ctx.beginPath(); ctx.moveTo(px, py + 210);
  ctx.quadraticCurveTo(px + 140, py + 150, px + 300, py + 196);
  ctx.quadraticCurveTo(px + 450, py + 232, px + PANEL_W, py + 190);
  ctx.lineTo(px + PANEL_W, py + 300); ctx.lineTo(px, py + 300); ctx.closePath(); ctx.fill();
  // quay / sand
  ctx.fillStyle = pal.sand; ctx.fillRect(px, py + 196, PANEL_W, 118);
  ctx.fillStyle = 'rgba(141,90,43,.35)';
  for (let i = 0; i < 9; i++) ctx.fillRect(px + i * 66, py + 300, 60, 5);
  ctx.fillStyle = '#b08968'; ctx.fillRect(px, py + 306, PANEL_W, 12);
  // harbor floor (revealed as tide drains)
  const floorY = py + 318;
  ctx.fillStyle = night ? '#4a4238' : '#d9b380'; ctx.fillRect(px, floorY, PANEL_W, PANEL_H - 318);
  ctx.fillStyle = 'rgba(141,90,43,.4)';
  for (let i = 0; i < 26; i++) { const sx = px + ((i * 83) % PANEL_W), sy = floorY + 14 + ((i * 47) % 110);
    ctx.beginPath(); ctx.ellipse(sx, sy, 9, 3.4, 0, 0, 7); ctx.fill(); }
  // drowned clues on the floor
  for (const c of harbor.clues) {
    const revealed = tideRow <= c.row;
    ctx.save(); ctx.translate(px + c.x, py + c.y);
    ctx.globalAlpha = revealed ? 1 : 0.25;
    ctx.fillStyle = revealed ? '#ffd60a' : '#8d8577';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI/2 + i * Math.PI * 2 / 5, a2 = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.lineTo(Math.cos(a2) * 5, Math.sin(a2) * 5); }
    ctx.closePath(); ctx.fill();
    if (revealed && !c.taken) { ctx.strokeStyle = 'rgba(255,214,10,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 16 + Math.sin(t / 350) * 3, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  // objects sorted by y
  const sorted = objs.slice().sort((a, b) => a.y - b.y);
  for (const o of sorted) { ctx.save(); ctx.translate(px, py); drawObj(ctx, o, pal, night, t); ctx.restore(); }
  // sea: waterline from tide ledger (row 9 = full, row 0 = drained)
  const waterY = floorY + (PANEL_H - 318) * (1 - tideRow / 9) - 6;
  const sea = ctx.createLinearGradient(0, waterY, 0, py + PANEL_H);
  sea.addColorStop(0, pal.sea2); sea.addColorStop(1, pal.sea);
  ctx.globalAlpha = 0.82; ctx.fillStyle = sea;
  ctx.beginPath(); ctx.moveTo(px, waterY);
  for (let x = 0; x <= PANEL_W; x += 24) ctx.lineTo(px + x, waterY + Math.sin(t / 480 + x / 38) * 3.2);
  ctx.lineTo(px + PANEL_W, py + PANEL_H); ctx.lineTo(px, py + PANEL_H); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= PANEL_W; x += 24) { const yy = waterY + Math.sin(t / 480 + x / 38) * 3.2;
    x === 0 ? ctx.moveTo(px + x, yy) : ctx.lineTo(px + x, yy); }
  ctx.stroke();
  // tide row ticks on the right edge
  for (let i = 0; i <= 9; i++) {
    const ty = floorY + (PANEL_H - 318) * (1 - i / 9);
    ctx.fillStyle = i <= tideRow ? '#ffd60a' : 'rgba(255,255,255,.35)';
    ctx.fillRect(px + PANEL_W - 16, ty - 1.5, 12, 3);
  }
  if (opts.storm) {
    ctx.fillStyle = 'rgba(20,27,61,.28)'; ctx.fillRect(px, py, PANEL_W, PANEL_H);
    ctx.strokeStyle = 'rgba(205,214,244,.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 46; i++) { const rx = px + ((i * 97 + t / 6) % PANEL_W), ry = py + ((i * 61 + t / 3) % PANEL_H);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke(); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
  rr(ctx, px, py, PANEL_W, PANEL_H, 12); ctx.stroke();
}
