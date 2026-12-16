// Painter: turns a harbor scene into a saturated little diorama. The
// waterline is not decoration — it is drawn from the tide ledger, so the
// draining mechanic is visible in every single frame.
import { PANEL_W, PANEL_H } from './scene.js';
import { TIDE_ROWS } from './tuning.js';

// ---- shared canvas helpers (also used by the HUD) ----
export function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function write(ctx, s, x, y, size, colour, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

// Write text that shrinks to fit its box instead of truncating with an
// ellipsis — no label in the game is ever cut off mid-word.
export function writeFit(ctx, s, x, y, size, colour, align = 'left', weight = 800, maxW = Infinity) {
  let sz = size;
  ctx.font = `${weight} ${sz}px "Trebuchet MS", Verdana, sans-serif`;
  while (ctx.measureText(s).width > maxW && sz > 9) {
    sz -= 0.5;
    ctx.font = `${weight} ${sz}px "Trebuchet MS", Verdana, sans-serif`;
  }
  write(ctx, s, x, y, sz, colour, align, weight);
  return sz;
}

// A pill-shaped floating label, big enough to read at thumbnail size.
export function pillSize(ctx, s, size = 15.5) {
  ctx.font = `800 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  return { w: ctx.measureText(s).width + 20, h: size + 11 };
}
export function pill(ctx, s, x, y, bg, fg = '#10222e', size = 15.5) {
  const { w, h } = pillSize(ctx, s, size);
  ctx.fillStyle = bg;
  rounded(ctx, x - w / 2, y - h / 2, w, h, Math.min(8, h / 2 - 1));
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,46,.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  write(ctx, s, x, y + 1, size, fg, 'center');
  return { w, h };
}

function tint(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift) => Math.min(255, Math.round(((n >> shift) & 255) * factor));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

function disc(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// A three-faced isometric block: left wall, right wall, roof diamond.
function isoBlock(ctx, w, h, depth, top, left, right) {
  const hw = w / 2, hd = depth / 2;
  const faces = [
    [left, [[-hw, -h], [0, -h + hd], [0, hd], [-hw, 0]]],
    [right, [[hw, -h], [0, -h + hd], [0, hd], [hw, 0]]],
    [top, [[-hw, -h], [0, -h - hd], [hw, -h], [0, -h + hd]]],
  ];
  for (const [colour, pts] of faces) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  }
}

// ---- one painter per object kind; ctx is already at the object's feet ----
const PAINTERS = {
  sun(ctx, o, art, night, t) {
    disc(ctx, 0, 0, night ? 17 : 24, night ? '#f4f1de' : '#ffd60a');
    if (night) return;
    ctx.strokeStyle = 'rgba(255,183,3,.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + t / 4000;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
      ctx.stroke();
    }
  },
  cloud(ctx, o, art, night) {
    ctx.scale(o.s, o.s);
    const colour = night ? 'rgba(70,76,120,.9)' : 'rgba(255,255,255,.95)';
    for (const [cx, cy, cr] of [[0, 0, 26], [24, 4, 20], [-24, 5, 19], [8, -10, 20]]) {
      disc(ctx, cx, cy, cr, colour);
    }
  },
  gull(ctx, o, art, night, t) {
    ctx.strokeStyle = night ? '#cdd6f4' : '#264653';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const flap = Math.sin(t / 220 + o.x) * 5 * o.s;
    ctx.beginPath();
    ctx.moveTo(-13 * o.s, flap);
    ctx.quadraticCurveTo(-5 * o.s, -6 * o.s, 0, 0);
    ctx.quadraticCurveTo(5 * o.s, -6 * o.s, 13 * o.s, flap);
    ctx.stroke();
  },
  house(ctx, o, art, night, t) {
    isoBlock(ctx, o.w, o.h, 26, tint(art.wall, 0.92), art.wall, tint(art.wall, 0.8));
    // roof prism, sunlit slope and shaded slope
    ctx.fillStyle = art.roof;
    ctx.beginPath();
    ctx.moveTo(-o.w / 2 - 5, -o.h);
    ctx.lineTo(0, -o.h - 30);
    ctx.lineTo(o.w / 2 + 5, -o.h);
    ctx.lineTo(0, -o.h + 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = tint(art.roof, 0.78);
    ctx.beginPath();
    ctx.moveTo(0, -o.h - 30);
    ctx.lineTo(o.w / 2 + 5, -o.h);
    ctx.lineTo(0, -o.h + 13);
    ctx.closePath();
    ctx.fill();
    if (o.chimney) {
      ctx.fillStyle = '#9d6b53';
      ctx.fillRect(o.w / 4, -o.h - 34, 10, 20);
      for (let i = 0; i < 3; i++) {
        disc(ctx, o.w / 4 + 5 + Math.sin(t / 700 + i) * 3, -o.h - 42 - i * 11,
          5 + i * 2.4, 'rgba(255,255,255,.75)');
      }
    }
    // four windows; lit-or-dark is itself one of the differences
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const wx = -o.w / 4 + (col * o.w) / 2.6;
        const wy = -o.h + 22 + row * 26;
        if (o.lit) disc(ctx, wx, wy, 17, 'rgba(255,214,10,.28)');
        ctx.fillStyle = o.lit ? '#ffd60a' : night ? '#2b2d5c' : '#7fd1d9';
        ctx.fillRect(wx - 6, wy - 8, 12, 16);
        ctx.strokeStyle = 'rgba(16,34,46,.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(wx - 6, wy - 8, 12, 16);
      }
    }
    ctx.fillStyle = o.door;
    ctx.fillRect(-7, -24, 14, 24);
    if (o.awning) {
      ctx.fillStyle = art.pop;
      ctx.beginPath();
      ctx.moveTo(-o.w / 2 + 2, -30);
      ctx.lineTo(o.w / 2 - 2, -30);
      ctx.lineTo(o.w / 2 - 8, -18);
      ctx.lineTo(-o.w / 2 + 8, -18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-o.w / 2 + 6 + (i * (o.w - 12)) / 4, -30, (o.w - 12) / 8, 12);
      }
    }
  },
  lighthouse(ctx, o, art, night, t) {
    for (let i = 0; i < o.stripes; i++) {
      ctx.fillStyle = i % 2 ? '#f1fa8c' : '#e63946';
      const wTop = 15 - i * 1.6, wBot = 17 - i * 1.6, yy = -i * 30;
      ctx.beginPath();
      ctx.moveTo(-wBot, yy);
      ctx.lineTo(-wTop, yy - 30);
      ctx.lineTo(wTop, yy - 30);
      ctx.lineTo(wBot, yy);
      ctx.closePath();
      ctx.fill();
    }
    const lampY = -o.stripes * 30;
    ctx.fillStyle = '#10222e';
    ctx.fillRect(-11, lampY - 16, 22, 16);
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(-7, lampY - 13, 14, 10);
    if (night || o.lit) {
      const swing = Math.sin(t / 1400) * 0.5;
      ctx.fillStyle = 'rgba(255,214,10,.30)';
      ctx.beginPath();
      ctx.moveTo(0, lampY - 8);
      ctx.lineTo(Math.cos(swing) * 150, lampY - 8 + Math.sin(swing) * 60 - 26);
      ctx.lineTo(Math.cos(swing) * 150, lampY - 8 + Math.sin(swing) * 60 + 26);
      ctx.closePath();
      ctx.fill();
    }
  },
  tree(ctx, o, art, night) {
    ctx.scale(o.s, o.s);
    ctx.fillStyle = '#7f5539';
    ctx.fillRect(-4, -34, 8, 34);
    const leaf = night ? '#1d5c4d' : '#2a9d5c';
    for (const [cx, cy, cr] of [[0, -58, 26], [-17, -42, 19], [17, -42, 19]]) {
      disc(ctx, cx, cy, cr, leaf);
    }
    for (const [cx, cy] of [[-10, -52], [12, -62], [4, -40]]) disc(ctx, cx, cy, 3.4, '#ff5964');
  },
  lamp(ctx, o) {
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -46);
    ctx.stroke();
    if (o.lit) disc(ctx, 0, -52, 21, 'rgba(255,214,10,.30)');
    disc(ctx, 0, -52, 8, o.lit ? '#ffd60a' : '#adb5bd');
  },
  crate(ctx, o) {
    isoBlock(ctx, 34, 26, 18, tint(o.c, 1.15), o.c, tint(o.c, 0.8));
    ctx.strokeStyle = 'rgba(16,34,46,.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-17, -26);
    ctx.lineTo(0, -13);
    ctx.lineTo(17, -26);
    ctx.stroke();
  },
  barrel(ctx, o) {
    ctx.fillStyle = o.c;
    rounded(ctx, -12, -32, 24, 32, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(16,34,46,.35)';
    ctx.fillRect(-12, -24, 24, 4);
    ctx.fillRect(-12, -10, 24, 4);
    ctx.fillStyle = tint(o.c, 1.2);
    ctx.beginPath();
    ctx.ellipse(0, -32, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  cart(ctx, o) {
    ctx.fillStyle = '#a98467';
    ctx.fillRect(-24, -26, 48, 16);
    ctx.fillStyle = o.c;
    ctx.beginPath();
    ctx.arc(-6, -30, 13, Math.PI, 0);
    ctx.fill();
    for (const wx of [-15, 15]) {
      disc(ctx, wx, -4, 8, '#5e503f');
      disc(ctx, wx, -4, 3, '#e9e2cf');
    }
  },
  sign(ctx, o) {
    ctx.fillStyle = '#7f5539';
    ctx.fillRect(-3, -44, 6, 44);
    ctx.fillStyle = o.c;
    rounded(ctx, -26, -66, 52, 24, 5);
    ctx.fill();
    write(ctx, 'FISH', 0, -53, 14, '#ffffff', 'center');
  },
  flagpole(ctx, o, art, night, t) {
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -86);
    ctx.stroke();
    const wave = Math.sin(t / 300) * 4;
    ctx.fillStyle = o.c;
    ctx.beginPath();
    ctx.moveTo(0, -86);
    ctx.quadraticCurveTo(20, -82 + wave, 38, -78 + wave);
    ctx.quadraticCurveTo(20, -70 + wave, 0, -64);
    ctx.closePath();
    ctx.fill();
  },
  boat(ctx, o) {
    if (o.flip) ctx.scale(-1, 1);
    ctx.fillStyle = o.hull;
    ctx.beginPath();
    ctx.moveTo(-34, -8);
    ctx.lineTo(34, -8);
    ctx.lineTo(22, 10);
    ctx.lineTo(-22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = tint(o.hull, 1.3);
    ctx.fillRect(-34, -13, 68, 6);
    ctx.strokeStyle = '#5e503f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -66);
    ctx.stroke();
    ctx.fillStyle = o.sail;
    ctx.beginPath();
    ctx.moveTo(3, -64);
    ctx.quadraticCurveTo(30, -40, 4, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.beginPath();
    ctx.moveTo(-3, -60);
    ctx.quadraticCurveTo(-24, -40, -4, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -66);
    ctx.lineTo(15, -61);
    ctx.lineTo(0, -56);
    ctx.closePath();
    ctx.fill();
  },
  buoy(ctx, o, art, night, t) {
    ctx.fillStyle = o.c;
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.lineTo(0, -20);
    ctx.lineTo(11, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7.5, -9, 15, 5);
    disc(ctx, 0, -23, 4, '#ffd60a');
    ctx.strokeStyle = 'rgba(255,255,255,.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 7, 17 + Math.sin(t / 500 + o.x) * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  },
};

function paintThing(ctx, thing, art, night, t) {
  if (thing.gone) return;
  const painter = PAINTERS[thing.kind];
  if (!painter) return;
  const bob = thing.kind === 'boat' || thing.kind === 'buoy'
    ? Math.sin(t / 600 + thing.x) * 2.5 : 0;
  ctx.save();
  ctx.translate(thing.x, thing.y + bob);
  painter(ctx, thing, art, night, t);
  ctx.restore();
}

const FLOOR_TOP = 318; // harbor floor begins here; tide rows span below it

function paintBackdrop(ctx, art, night) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, art.skyTop);
  sky.addColorStop(1, art.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // distant headland behind the rooftops
  ctx.fillStyle = night ? '#232a52' : 'rgba(42,157,143,.45)';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(140, 150, 300, 196);
  ctx.quadraticCurveTo(450, 232, PANEL_W, 190);
  ctx.lineTo(PANEL_W, 300);
  ctx.lineTo(0, 300);
  ctx.closePath();
  ctx.fill();

  // quay the houses stand on
  ctx.fillStyle = art.sand;
  ctx.fillRect(0, 196, PANEL_W, 118);
  ctx.fillStyle = 'rgba(141,90,43,.35)';
  for (let i = 0; i < 9; i++) ctx.fillRect(i * 66, 300, 60, 5);
  ctx.fillStyle = '#b08968';
  ctx.fillRect(0, 306, PANEL_W, 12);

  // harbor floor, exposed row by row as the sea drains
  ctx.fillStyle = night ? '#4a4238' : '#d9b380';
  ctx.fillRect(0, FLOOR_TOP, PANEL_W, PANEL_H - FLOOR_TOP);
  ctx.fillStyle = 'rgba(141,90,43,.4)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 83) % PANEL_W, FLOOR_TOP + 14 + ((i * 47) % 110),
      9, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintClues(ctx, harbor, tideRow, t) {
  for (const clue of harbor.clues) {
    const revealed = tideRow <= clue.row;
    ctx.save();
    ctx.translate(clue.x, clue.y);
    ctx.globalAlpha = revealed ? 1 : 0.25;
    ctx.fillStyle = revealed ? '#ffd60a' : '#8d8577';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const outer = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const inner = outer + Math.PI / 5;
      ctx.lineTo(Math.cos(outer) * 11, Math.sin(outer) * 11);
      ctx.lineTo(Math.cos(inner) * 5, Math.sin(inner) * 5);
    }
    ctx.closePath();
    ctx.fill();
    if (revealed && !clue.taken) {
      ctx.strokeStyle = 'rgba(255,214,10,.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 16 + Math.sin(t / 350) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function paintSea(ctx, art, tideRow, t, storm) {
  const span = PANEL_H - FLOOR_TOP;
  const waterY = FLOOR_TOP + span * (1 - tideRow / TIDE_ROWS) - 6;
  const waveAt = (x) => waterY + Math.sin(t / 480 + x / 38) * 3.2;

  const sea = ctx.createLinearGradient(0, waterY, 0, PANEL_H);
  sea.addColorStop(0, art.seaLite);
  sea.addColorStop(1, art.seaDeep);
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(0, waveAt(0));
  for (let x = 24; x <= PANEL_W; x += 24) ctx.lineTo(x, waveAt(x));
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= PANEL_W; x += 24) {
    if (x === 0) ctx.moveTo(x, waveAt(x)); else ctx.lineTo(x, waveAt(x));
  }
  ctx.stroke();

  // tide-row ticks down the right edge, lit up to the current waterline
  for (let row = 0; row <= TIDE_ROWS; row++) {
    const ty = FLOOR_TOP + span * (1 - row / TIDE_ROWS);
    ctx.fillStyle = row <= tideRow ? '#ffd60a' : 'rgba(255,255,255,.35)';
    ctx.fillRect(PANEL_W - 16, ty - 1.5, 12, 3);
  }

  if (storm) {
    ctx.fillStyle = 'rgba(20,27,61,.28)';
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.strokeStyle = 'rgba(205,214,244,.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 46; i++) {
      const rx = (i * 97 + t / 6) % PANEL_W;
      const ry = (i * 61 + t / 3) % PANEL_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
      ctx.stroke();
    }
  }
}

// Draw one twin picture with its top-left corner at the origin; the
// caller translates/scales. side is 'before' or 'after'.
export function paintPanel(ctx, harbor, side, art, night, tideRow, t, storm = false) {
  ctx.save();
  rounded(ctx, 0, 0, PANEL_W, PANEL_H, 12);
  ctx.clip();
  paintBackdrop(ctx, art, night);
  paintClues(ctx, harbor, tideRow, t);
  const things = (side === 'before' ? harbor.before : harbor.after)
    .slice().sort((a, b) => a.y - b.y);
  for (const thing of things) paintThing(ctx, thing, art, night, t);
  paintSea(ctx, art, tideRow, t, storm);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.lineWidth = 3;
  rounded(ctx, 0, 0, PANEL_W, PANEL_H, 12);
  ctx.stroke();
}
