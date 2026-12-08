// Vlastní nízkopolygonové ikony: předměty, suroviny, stavy, vlajky národů. Kresleno v souřadnicích 64×64.
export type Ctx = CanvasRenderingContext2D;

const shadeCache = new Map<string, string>();
export function shade(hex: string, amt: number): string {
  const key = hex + amt;
  const c = shadeCache.get(key);
  if (c) return c;
  let r: number;
  let g: number;
  let b: number;
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(hex);
  if (m) {
    r = +m[1];
    g = +m[2];
    b = +m[3];
  } else {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
    r = (n >> 16) & 255;
    g = (n >> 8) & 255;
    b = n & 255;
  }
  if (amt >= 0) {
    r += (255 - r) * amt;
    g += (255 - g) * amt;
    b += (255 - b) * amt;
  } else {
    r *= 1 + amt;
    g *= 1 + amt;
    b *= 1 + amt;
  }
  const out = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  shadeCache.set(key, out);
  return out;
}

const OUT = 'rgba(24,18,12,0.9)';

export function poly(c: Ctx, pts: number[], fill: string, stroke = true, lw = 1.6): void {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = lw;
    c.strokeStyle = OUT;
    c.stroke();
  }
}

function line(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, w: number): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.lineCap = 'round';
  c.strokeStyle = OUT;
  c.lineWidth = w + 2.4;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

function circle(c: Ctx, x: number, y: number, r: number, fill: string, stroke = true): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = 1.6;
    c.strokeStyle = OUT;
    c.stroke();
  }
}

/** Nízkopolygonová koule (dvě fazety) */
function gem(c: Ctx, x: number, y: number, r: number, col: string): void {
  const pts: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
    pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  poly(c, pts, col);
  poly(c, [x - r * 0.92, y - r * 0.38, x - r * 0.38, y - r * 0.92, x, y], shade(col, 0.28), false);
  poly(c, [x + r * 0.92, y + r * 0.38, x + r * 0.38, y + r * 0.92, x, y], shade(col, -0.25), false);
}

// ---------------------------------------------------------------------------
// Postavy
// ---------------------------------------------------------------------------

const SKIN = '#e9b98f';

type Hat = 'tricorn' | 'bearskin' | 'shako' | 'cap' | 'papakha' | 'helmet' | 'feather' | 'headdress' | 'kabuto' | 'jingasa' | 'hood' | 'turban' | 'borg' | 'sikke' | 'none';

function hat(c: Ctx, kind: Hat, x: number, y: number, col: string): void {
  switch (kind) {
    case 'tricorn':
      poly(c, [x - 12, y + 1, x, y - 8, x + 12, y + 1, x, y + 4], '#2b2b33');
      poly(c, [x - 12, y + 1, x, y - 8, x, y + 4], '#3a3a44', false);
      break;
    case 'bearskin':
      poly(c, [x - 8, y + 3, x - 9, y - 12, x - 3, y - 18, x + 4, y - 18, x + 9, y - 12, x + 8, y + 3], '#1f1c1a');
      poly(c, [x - 8, y + 3, x - 9, y - 12, x - 3, y - 18, x - 1, y + 3], '#34302c', false);
      line(c, x + 6, y - 14, x + 9, y - 4, '#e8c547', 1.4);
      break;
    case 'shako':
      poly(c, [x - 8, y + 2, x - 7, y - 11, x + 7, y - 11, x + 8, y + 2], '#1d2433');
      poly(c, [x - 8, y + 2, x + 9, y + 2, x + 11, y + 5, x - 8, y + 5], '#111');
      circle(c, x, y - 7, 2, '#e8c547', false);
      break;
    case 'cap':
      poly(c, [x - 8, y + 2, x - 6, y - 6, x + 6, y - 6, x + 8, y + 2], col);
      break;
    case 'papakha':
      poly(c, [x - 9, y + 2, x - 8, y - 9, x + 8, y - 9, x + 9, y + 2], '#3b2a1e');
      poly(c, [x - 8, y - 9, x + 8, y - 9, x + 3, y - 12, x - 4, y - 12], '#c0392b');
      break;
    case 'helmet':
      poly(c, [x - 9, y + 3, x - 8, y - 6, x, y - 11, x + 8, y - 6, x + 9, y + 3], '#c9ced6');
      poly(c, [x - 9, y + 3, x - 8, y - 6, x, y - 11, x, y + 3], '#e6e9ee', false);
      line(c, x, y - 11, x - 3, y - 18, '#c0392b', 2.2);
      break;
    case 'feather':
      poly(c, [x - 2, y - 6, x + 4, y - 24, x + 6, y - 6], '#f2efe6');
      poly(c, [x + 2, y - 6, x + 3, y - 20, x + 6, y - 6], '#c0392b', false);
      poly(c, [x - 8, y - 2, x + 8, y - 2, x + 8, y + 2, x - 8, y + 2], '#d35400');
      break;
    case 'headdress':
      for (let i = -3; i <= 3; i++) {
        const a = -Math.PI / 2 + i * 0.32;
        poly(c, [x + Math.cos(a - 0.08) * 6, y - 2 + Math.sin(a - 0.08) * 6, x + Math.cos(a) * 20, y - 2 + Math.sin(a) * 20, x + Math.cos(a + 0.08) * 6, y - 2 + Math.sin(a + 0.08) * 6], i % 2 ? '#f2efe6' : '#c0392b');
      }
      poly(c, [x - 9, y - 2, x + 9, y - 2, x + 9, y + 2, x - 9, y + 2], '#2e86c1');
      break;
    case 'kabuto':
      poly(c, [x - 10, y + 3, x - 9, y - 6, x, y - 10, x + 9, y - 6, x + 10, y + 3], '#2b2b33');
      poly(c, [x - 12, y + 1, x - 6, y + 4, x - 12, y + 6], '#2b2b33');
      poly(c, [x + 12, y + 1, x + 6, y + 4, x + 12, y + 6], '#2b2b33');
      poly(c, [x - 2, y - 9, x - 10, y - 20, x - 6, y - 9], '#e8c547');
      poly(c, [x + 2, y - 9, x + 10, y - 20, x + 6, y - 9], '#e8c547');
      break;
    case 'jingasa':
      poly(c, [x - 14, y + 2, x, y - 9, x + 14, y + 2], '#3a3a44');
      poly(c, [x - 14, y + 2, x, y - 9, x, y + 2], '#4c4c58', false);
      break;
    case 'hood':
      poly(c, [x - 8, y + 9, x - 9, y - 4, x - 4, y - 9, x + 4, y - 9, x + 9, y - 4, x + 8, y + 9], '#1f1f26');
      poly(c, [x - 6, y + 1, x + 6, y + 1, x + 6, y + 4, x - 6, y + 4], SKIN, false);
      break;
    case 'turban':
      poly(c, [x - 10, y + 2, x - 9, y - 7, x, y - 11, x + 9, y - 7, x + 10, y + 2], '#f2efe6');
      line(c, x - 8, y - 3, x + 8, y - 6, '#d8d2c2', 1.4);
      circle(c, x, y - 7, 2.4, '#c0392b');
      poly(c, [x, y - 9, x + 3, y - 20, x + 4, y - 9], '#2e86c1');
      break;
    case 'borg':
      poly(c, [x - 8, y + 2, x - 7, y - 10, x + 7, y - 10, x + 8, y + 2], '#f2efe6');
      poly(c, [x + 4, y - 10, x + 7, y - 10, x + 14, y + 8, x + 10, y + 8], '#f2efe6');
      poly(c, [x - 9, y - 1, x + 9, y - 1, x + 9, y + 3, x - 9, y + 3], '#b8862f');
      break;
    case 'sikke':
      poly(c, [x - 7, y + 2, x - 5, y - 18, x + 5, y - 18, x + 7, y + 2], '#a88c64');
      poly(c, [x - 7, y + 2, x - 5, y - 18, x, y - 18, x, y + 2], '#b89c74', false);
      break;
    default:
      break;
  }
}

/** Voják: tělo v kabátě, hlava, klobouk */
function soldier(c: Ctx, x: number, y: number, coat: string, h: Hat, s = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // nohy
  poly(c, [-6, 10, -2, 10, -2, 24, -7, 24], '#e7e1d3');
  poly(c, [2, 10, 6, 10, 7, 24, 2, 24], '#d6cfbf');
  poly(c, [-8, 22, -1, 22, -1, 26, -9, 26], '#1c1917');
  poly(c, [1, 22, 8, 22, 9, 26, 1, 26], '#1c1917');
  // kabát
  poly(c, [-10, -6, 10, -6, 12, 13, -12, 13], coat);
  poly(c, [-10, -6, 0, -6, 0, 13, -12, 13], shade(coat, 0.18), false);
  poly(c, [-3, -6, 3, -6, 2, 12, -2, 12], '#efe8d8', false);
  line(c, -9, 6, 9, 6, '#efe8d8', 1.6);
  // hlava
  gem(c, 0, -12, 6.5, SKIN);
  hat(c, h, 0, -15, coat);
  c.restore();
}

function musketGun(c: Ctx, x1: number, y1: number, x2: number, y2: number): void {
  line(c, x1, y1, x2, y2, '#7a4a25', 3.2);
  const dx = x2 - x1;
  const dy = y2 - y1;
  line(c, x1 + dx * 0.45, y1 + dy * 0.45, x2, y2, '#5b6470', 1.8);
}

function horse(c: Ctx, x: number, y: number, col: string, s = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // nohy
  for (const lx of [-14, -8, 8, 14]) poly(c, [lx - 2, 4, lx + 2, 4, lx + 2, 18, lx - 2, 18], shade(col, -0.25));
  poly(c, [-18, -6, 14, -8, 18, 6, -16, 8], col);
  poly(c, [-18, -6, 14, -8, 14, 0, -17, 1], shade(col, 0.15), false);
  // krk a hlava
  poly(c, [10, -6, 18, -20, 26, -18, 28, -12, 20, -10, 18, 2], col);
  poly(c, [18, -20, 26, -18, 22, -15], shade(col, 0.2), false);
  poly(c, [14, -12, 18, -22, 20, -12], '#2b1d14', false);
  // ocas
  poly(c, [-18, -4, -26, 4, -22, 8, -17, 0], '#2b1d14');
  c.restore();
}

function rider(c: Ctx, coat: string, h: Hat, weapon: 'saber' | 'lance' | 'pistol' | 'none', horseCol = '#8b5a2b'): void {
  horse(c, 30, 40, horseCol, 0.95);
  // jezdec
  poly(c, [24, 18, 36, 18, 37, 34, 22, 34], coat);
  poly(c, [24, 18, 30, 18, 30, 34, 22, 34], shade(coat, 0.18), false);
  gem(c, 30, 12, 5.5, SKIN);
  hat(c, h, 30, 9, coat);
  if (weapon === 'saber') {
    c.beginPath();
    c.moveTo(38, 24);
    c.quadraticCurveTo(50, 12, 52, 2);
    c.strokeStyle = OUT;
    c.lineWidth = 4.2;
    c.stroke();
    c.strokeStyle = '#e5e8ec';
    c.lineWidth = 2.2;
    c.stroke();
  } else if (weapon === 'lance') {
    line(c, 14, 40, 58, 4, '#8a6a43', 2.4);
    poly(c, [56, 2, 62, 0, 58, 7], '#dfe3e8');
    poly(c, [44, 13, 52, 8, 50, 14], '#c0392b');
  } else if (weapon === 'pistol') {
    line(c, 36, 24, 46, 20, '#4b4b52', 3);
    circle(c, 49, 19, 2.4, '#ffd27a', false);
  }
}

// ---------------------------------------------------------------------------
// Děla, lodě, stavby
// ---------------------------------------------------------------------------

function wheel(c: Ctx, x: number, y: number, r: number): void {
  circle(c, x, y, r, '#7a4a25');
  circle(c, x, y, r * 0.35, '#3b2a1e', false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    c.beginPath();
    c.moveTo(x - Math.cos(a) * r * 0.85, y - Math.sin(a) * r * 0.85);
    c.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
    c.strokeStyle = '#3b2a1e';
    c.lineWidth = 1.2;
    c.stroke();
  }
}

function cannonArt(c: Ctx, len: number, bronze: boolean, angle = -0.25): void {
  const col = bronze ? '#b8862f' : '#4b5059';
  poly(c, [10, 50, 44, 50, 40, 40, 16, 40], '#8a5a2b');
  c.save();
  c.translate(28, 38);
  c.rotate(angle);
  poly(c, [-10, -6, len, -4, len, 4, -10, 6], col);
  poly(c, [-10, -6, len, -4, len, -1, -10, -1], shade(col, 0.25), false);
  poly(c, [len - 2, -6, len + 3, -6, len + 3, 6, len - 2, 6], shade(col, -0.2));
  circle(c, -12, 0, 4, col);
  c.restore();
  wheel(c, 22, 48, 9);
}

function ship(c: Ctx, masts: number, hull: string, sail: string, size = 1): void {
  c.save();
  c.translate(32, 36);
  c.scale(size, size);
  // vlny
  poly(c, [-30, 16, 30, 16, 30, 22, -30, 22], '#2e86c1', false);
  poly(c, [-24, 4, 26, 2, 20, 16, -18, 16], hull);
  poly(c, [-24, 4, 26, 2, 25, 6, -23, 8], shade(hull, 0.25), false);
  for (let i = 0; i < 4; i++) poly(c, [-12 + i * 8, 9, -9 + i * 8, 9, -9 + i * 8, 12, -12 + i * 8, 12], '#1c1917', false);
  const xs = masts === 1 ? [2] : masts === 2 ? [-8, 10] : [-12, 2, 15];
  for (const mx of xs) {
    line(c, mx, 4, mx, -28, '#5b3a1e', 2);
    poly(c, [mx - 10, -24, mx + 10, -24, mx + 12, -10, mx - 12, -10], sail);
    poly(c, [mx - 10, -24, mx, -24, mx, -10, mx - 12, -10], shade(sail, 0.15), false);
    poly(c, [mx - 8, -8, mx + 8, -8, mx + 9, 2, mx - 9, 2], sail);
  }
  poly(c, [xs[0] - 1, -36, xs[0] + 9, -33, xs[0] - 1, -30], '#c0392b');
  c.restore();
}

function isoBlock(c: Ctx, x: number, y: number, w: number, h: number, d: number, col: string): void {
  // jednoduchý izometrický kvádr: x,y = přední spodní roh
  poly(c, [x - w, y - w * 0.5, x, y, x, y - h, x - w, y - w * 0.5 - h], shade(col, 0.1));
  poly(c, [x, y, x + d, y - d * 0.5, x + d, y - d * 0.5 - h, x, y - h], shade(col, -0.22));
  poly(c, [x - w, y - w * 0.5 - h, x, y - h, x + d, y - d * 0.5 - h, x + d - w, y - d * 0.5 - w * 0.5 - h], shade(col, 0.3));
}

function gableRoof(c: Ctx, x: number, y: number, w: number, d: number, rh: number, col: string): void {
  // střecha nad kvádrem s hřebenem rovnoběžným s levou stranou
  const top = [x - w, y - w * 0.5, x, y, x + d, y - d * 0.5, x + d - w, y - d * 0.5 - w * 0.5];
  const mx1 = (top[0] + top[6]) / 2;
  const my1 = (top[1] + top[7]) / 2 - rh;
  const mx2 = (top[2] + top[4]) / 2;
  const my2 = (top[3] + top[5]) / 2 - rh;
  poly(c, [top[0], top[1], top[2], top[3], mx2, my2, mx1, my1], shade(col, 0.15));
  poly(c, [top[2], top[3], top[4], top[5], mx2, my2], shade(col, -0.3));
  poly(c, [mx1, my1, mx2, my2, top[4], top[5], top[6], top[7]], shade(col, -0.1));
}

function flagOn(c: Ctx, x: number, y: number, h: number, col: string): void {
  line(c, x, y, x, y - h, '#5b3a1e', 1.6);
  poly(c, [x, y - h, x + 12, y - h + 3, x, y - h + 8], col);
}

function flame(c: Ctx, x: number, y: number, s: number): void {
  poly(c, [x - 8 * s, y, x - 6 * s, y - 12 * s, x - 1 * s, y - 8 * s, x + 1 * s, y - 20 * s, x + 6 * s, y - 9 * s, x + 8 * s, y], '#e8590c');
  poly(c, [x - 4 * s, y, x - 2 * s, y - 8 * s, x + 1 * s, y - 13 * s, x + 4 * s, y - 6 * s, x + 4 * s, y], '#fcc419', false);
}

function coinStack(c: Ctx, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.ellipse(x, y - i * 4, 11, 4.5, 0, 0, Math.PI * 2);
    c.fillStyle = i === n - 1 ? '#f7c948' : '#d4a017';
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = OUT;
    c.stroke();
  }
}

// ---------------------------------------------------------------------------
// Hlavní tabulka ikon
// ---------------------------------------------------------------------------

const RED = '#b8312f';
const BLUE = '#2c5aa0';
const GREEN = '#2f7d32';

const ARTS: Record<string, (c: Ctx) => void> = {

  // ---------------- suroviny a osada ----------------
  food: (c) => {
    // pečená kýta s kostí a červené jablko – jasný symbol jídla i v malé velikosti
    c.save();
    c.translate(3, 2);
    const ol = (w = 1.8) => {
      c.lineWidth = w;
      c.strokeStyle = OUT;
      c.stroke();
    };
    // kost
    c.save();
    c.translate(44, 20);
    c.rotate(-0.75);
    c.fillStyle = '#f5efe0';
    c.beginPath();
    c.rect(-3.5, -2, 7, 16);
    c.fill();
    ol(1.6);
    for (const dx of [-4, 4]) {
      c.beginPath();
      c.arc(dx, -3, 4.2, 0, Math.PI * 2);
      c.fillStyle = '#f5efe0';
      c.fill();
      ol(1.6);
    }
    c.restore();
    // maso
    c.save();
    c.translate(28, 36);
    c.rotate(-0.75);
    c.beginPath();
    c.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2);
    c.fillStyle = '#a0522d';
    c.fill();
    ol(2);
    c.beginPath();
    c.ellipse(-3, -4, 8, 12, 0, 0, Math.PI * 2);
    c.fillStyle = '#c8743c';
    c.fill();
    c.beginPath();
    c.ellipse(-5, -8, 3, 5, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,230,190,0.75)';
    c.fill();
    c.restore();
    // jablko
    c.beginPath();
    c.arc(47, 47, 10, 0, Math.PI * 2);
    c.fillStyle = '#d62828';
    c.fill();
    ol(1.8);
    c.beginPath();
    c.arc(44, 43, 3, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fill();
    line(c, 47, 37, 49, 32, '#5b3a1a', 2);
    poly(c, [49, 34, 56, 31, 52, 37], '#4caf50');
    c.restore();
  },
  wood: (c) => {
    const log = (x: number, y: number) => {
      poly(c, [x - 18, y - 6, x + 10, y - 6, x + 10, y + 6, x - 18, y + 6], '#8b5a2b');
      line(c, x - 14, y - 2, x + 4, y - 2, '#6b4423', 1);
      c.beginPath();
      c.ellipse(x + 10, y, 5, 6, 0, 0, Math.PI * 2);
      c.fillStyle = '#e0b878';
      c.fill();
      c.lineWidth = 1.4;
      c.strokeStyle = OUT;
      c.stroke();
      circle(c, x + 10, y, 1.6, '#a07040', false);
    };
    log(30, 50);
    log(42, 50);
    log(36, 38);
    log(30, 26);
  },
  stone: (c) => {
    poly(c, [10, 52, 18, 36, 32, 32, 38, 44, 34, 56, 16, 58], '#9aa0a6');
    poly(c, [18, 36, 32, 32, 26, 44], '#c3c8cd', false);
    poly(c, [30, 54, 36, 34, 50, 28, 58, 42, 54, 56], '#868c93');
    poly(c, [36, 34, 50, 28, 46, 40], '#b3b9bf', false);
    poly(c, [22, 32, 28, 18, 42, 14, 46, 26, 36, 32], '#a6acb2');
    poly(c, [28, 18, 42, 14, 36, 24], '#d0d4d8', false);
  },
  villager: (c) => {
    soldier(c, 30, 30, '#8a6a43', 'cap');
    // koš na zádech
    poly(c, [40, 30, 52, 30, 50, 46, 42, 46], '#c49a5a');
    line(c, 41, 36, 51, 36, '#8a5a2b', 1);
    line(c, 42, 41, 50, 41, '#8a5a2b', 1);
  },
  mill: (c) => {
    isoBlock(c, 32, 60, 12, 26, 12, '#e6dccb');
    poly(c, [20, 28, 32, 16, 44, 28, 32, 34], '#b5562f');
    const cx = 32;
    const cy = 22;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const x2 = cx + Math.cos(a) * 24;
      const y2 = cy + Math.sin(a) * 24;
      line(c, cx, cy, x2, y2, '#6b4423', 2);
      const nx = -Math.sin(a) * 5;
      const ny = Math.cos(a) * 5;
      poly(c, [cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, x2, y2, x2 + nx, y2 + ny, cx + Math.cos(a) * 8 + nx, cy + Math.sin(a) * 8 + ny], '#f3ead3');
    }
    circle(c, cx, cy, 3, '#6b4423');
  },
  lumber: (c) => {
    ARTS.wood(c);
    line(c, 14, 50, 44, 12, '#8a5a2b', 3);
    poly(c, [38, 8, 52, 14, 48, 24, 40, 18], '#aab2bd');
  },
  quarry: (c) => {
    ARTS.stone(c);
    line(c, 46, 58, 22, 14, '#8a5a2b', 3);
    poly(c, [10, 20, 24, 10, 36, 14, 24, 18], '#7d8794');
  },
  goldmine: (c) => {
    poly(c, [8, 58, 20, 22, 44, 22, 56, 58], '#7a6a58');
    poly(c, [22, 58, 26, 36, 38, 36, 42, 58], '#2b2420');
    line(c, 24, 36, 40, 36, '#8a5a2b', 3);
    gem(c, 18, 52, 6, '#f2b632');
    gem(c, 46, 50, 7, '#f2b632');
    gem(c, 32, 54, 5, '#ffd43b');
  },
  house: (c) => {
    isoBlock(c, 30, 58, 16, 16, 14, '#e6dccb');
    gableRoof(c, 30, 42, 16, 14, 12, '#b5562f');
    poly(c, [36, 56, 36, 46, 41, 43.5, 41, 53.5], '#6b4423');
    line(c, 20, 36, 20, 28, '#6b6b6b', 3);
  },
  town_center: (c) => {
    isoBlock(c, 30, 60, 22, 18, 20, '#d8cdb8');
    gableRoof(c, 30, 42, 22, 20, 14, '#2c5aa0');
    flagOn(c, 31, 26, 14, '#f2c94c');
  },
  pitchfork: (c) => {
    soldier(c, 28, 30, '#8a6a43', 'cap');
    line(c, 44, 58, 44, 10, '#8a6a43', 2.4);
    for (const dx of [-4, 0, 4]) line(c, 44 + dx, 14, 44 + dx, 4, '#aab2bd', 1.4);
    line(c, 40, 14, 48, 14, '#aab2bd', 1.4);
  },
  musket: (c) => {
    soldier(c, 28, 30, RED, 'tricorn');
    musketGun(c, 18, 44, 58, 12);
  },
  pike: (c) => {
    soldier(c, 26, 30, '#2f4f7f', 'helmet');
    line(c, 44, 62, 44, 6, '#8a6a43', 2.2);
    poly(c, [40, 8, 44, -2, 48, 8], '#dfe3e8');
  },
  grenade: (c) => {
    soldier(c, 24, 32, RED, 'bearskin', 0.9);
    gem(c, 46, 32, 9, '#2b2b33');
    line(c, 46, 23, 50, 15, '#8a6a43', 1.6);
    flame(c, 51, 15, 0.45);
  },
  rifle: (c) => {
    soldier(c, 26, 30, GREEN, 'shako');
    musketGun(c, 14, 40, 60, 20);
    circle(c, 40, 23, 2.5, '#9ad1ff');
  },
  tricorn: (c) => {
    soldier(c, 18, 32, RED, 'tricorn', 0.75);
    soldier(c, 34, 30, RED, 'tricorn', 0.8);
    soldier(c, 48, 32, RED, 'tricorn', 0.75);
    musketGun(c, 40, 44, 60, 10);
  },
  whistle: (c) => {
    soldier(c, 28, 30, '#3b4a6b', 'shako');
    line(c, 36, 20, 50, 14, '#d9a400', 3);
    circle(c, 52, 13, 3, '#d9a400');
    c.fillStyle = '#fff';
    c.font = 'bold 12px serif';
    c.fillText('♪', 50, 8);
  },
  bearskin: (c) => {
    soldier(c, 30, 32, RED, 'bearskin');
    musketGun(c, 16, 46, 54, 8);
    poly(c, [52, 6, 56, 0, 58, 8], '#dfe3e8');
  },
  volley: (c) => {
    soldier(c, 18, 32, '#2c5aa0', 'tricorn', 0.7);
    soldier(c, 34, 32, '#2c5aa0', 'tricorn', 0.7);
    musketGun(c, 22, 40, 50, 30);
    musketGun(c, 38, 40, 62, 30);
    for (const [x, y] of [[54, 26], [62, 24], [58, 18]]) circle(c, x, y, 4, 'rgba(230,230,230,0.9)', false);
  },
  scope: (c) => {
    soldier(c, 24, 32, '#1f4d2e', 'shako');
    musketGun(c, 10, 44, 62, 18);
    poly(c, [34, 26, 46, 20, 47, 23, 35, 29], '#3b3b42');
    gem(c, 50, 10, 5, '#5fd4f0');
  },
  horse: (c) => rider(c, '#6b4f2a', 'cap', 'none', '#a0703c'),
  pistol: (c) => rider(c, BLUE, 'tricorn', 'pistol'),
  saber: (c) => rider(c, '#7d2b8a', 'shako', 'saber', '#5a3a22'),
  lance: (c) => rider(c, RED, 'helmet', 'lance', '#d9d0c1'),
  cuirass: (c) => {
    rider(c, '#c9ced6', 'helmet', 'saber', '#3b2a1e');
    poly(c, [24, 18, 36, 18, 35, 28, 25, 28], '#e6e9ee');
  },
  papakha: (c) => rider(c, '#25507a', 'papakha', 'saber', '#7a4a25'),
  horn: (c) => {
    c.beginPath();
    c.moveTo(12, 40);
    c.quadraticCurveTo(20, 18, 44, 22);
    c.lineTo(54, 12);
    c.lineTo(58, 34);
    c.lineTo(46, 30);
    c.quadraticCurveTo(26, 30, 18, 44);
    c.closePath();
    c.fillStyle = '#d9a400';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = OUT;
    c.stroke();
    poly(c, [54, 12, 58, 34, 52, 30], '#f2c94c', false);
    poly(c, [20, 46, 34, 40, 36, 52, 22, 56], RED);
  },
  wings: (c) => {
    for (let i = 0; i < 6; i++) poly(c, [14 + i * 2, 30 - i * 2, 8 + i * 3, 4 + i * 2, 14 + i * 3, 6 + i * 2, 18 + i * 2, 30 - i * 2], i % 2 ? '#f2efe6' : '#d8d2c4');
    rider(c, RED, 'helmet', 'lance', '#f2efe6');
  },
  keg: (c) => {
    poly(c, [16, 18, 48, 18, 52, 32, 48, 50, 16, 50, 12, 32], '#9a6a3a');
    poly(c, [16, 18, 30, 18, 28, 50, 16, 50, 12, 32], '#b88350', false);
    for (const y of [24, 44]) line(c, 14, y, 50, y, '#4b5059', 2);
    flame(c, 44, 18, 0.5);
    c.fillStyle = '#1c1917';
    c.font = 'bold 12px serif';
    c.fillText('X', 27, 38);
  },
  rocket: (c) => {
    poly(c, [10, 54, 50, 54, 46, 46, 14, 46], '#8a5a2b');
    wheel(c, 18, 54, 6);
    wheel(c, 44, 54, 6);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(20 + i * 10, 44);
      c.rotate(-0.8);
      poly(c, [0, -3, 22, -3, 28, 0, 22, 3, 0, 3], '#c0392b');
      c.restore();
    }
    flame(c, 54, 14, 0.5);
  },
  cannon: (c) => cannonArt(c, 30, true),
  longgun: (c) => cannonArt(c, 40, false, -0.15),
  battery: (c) => {
    c.save();
    c.translate(-6, -8);
    c.scale(0.7, 0.7);
    cannonArt(c, 30, false);
    c.restore();
    c.save();
    c.translate(18, 14);
    c.scale(0.75, 0.75);
    cannonArt(c, 30, true);
    c.restore();
    flame(c, 56, 18, 0.5);
  },
  mortar: (c) => {
    poly(c, [12, 52, 52, 52, 48, 42, 16, 42], '#8a5a2b');
    poly(c, [20, 42, 16, 22, 30, 14, 44, 22, 40, 42], '#4b5059');
    poly(c, [20, 42, 16, 22, 30, 14, 30, 42], '#6b717b', false);
    c.beginPath();
    c.ellipse(30, 18, 10, 4, -0.3, 0, Math.PI * 2);
    c.fillStyle = '#1c1917';
    c.fill();
    gem(c, 46, 8, 5, '#2b2b33');
  },
  shot: (c) => {
    cannonArt(c, 26, false);
    for (const [x, y] of [[50, 14], [56, 22], [58, 10], [62, 18], [52, 6]]) circle(c, x, y, 2.6, '#9aa0a8');
  },
  rammer: (c) => {
    soldier(c, 22, 30, '#3b4a6b', 'cap');
    line(c, 30, 56, 58, 6, '#8a6a43', 2.4);
    poly(c, [54, 4, 62, 2, 60, 12, 52, 12], '#5b3a1e');
  },
  palisade: (c) => {
    for (let i = 0; i < 6; i++) {
      const x = 10 + i * 8.5;
      poly(c, [x, 56, x + 7, 56, x + 7, 18 + (i % 2) * 4, x + 3.5, 10 + (i % 2) * 4, x, 18 + (i % 2) * 4], i % 2 ? '#9a6a3a' : '#b88350');
    }
    line(c, 8, 34, 60, 34, '#5b3a1e', 2);
  },
  sandbag: (c) => {
    const bag = (x: number, y: number) => {
      poly(c, [x - 10, y, x - 8, y - 7, x + 8, y - 7, x + 10, y, x + 8, y + 5, x - 8, y + 5], '#cdb88a');
      poly(c, [x - 10, y, x - 8, y - 7, x, y - 7, x, y + 5, x - 8, y + 5], '#e0cea2', false);
    };
    bag(20, 50);
    bag(42, 50);
    bag(31, 39);
    bag(16, 39);
    bag(46, 39);
    bag(31, 28);
  },
  watchtower: (c) => {
    line(c, 20, 60, 26, 24, '#7a4a25', 3);
    line(c, 44, 60, 38, 24, '#7a4a25', 3);
    line(c, 22, 46, 42, 38, '#7a4a25', 2);
    line(c, 42, 46, 22, 38, '#7a4a25', 2);
    poly(c, [16, 26, 48, 26, 46, 18, 18, 18], '#9a6a3a');
    poly(c, [14, 18, 32, 4, 50, 18], RED);
    poly(c, [14, 18, 32, 4, 32, 18], shade(RED, 0.2), false);
  },
  wall: (c) => {
    isoBlock(c, 30, 54, 22, 26, 18, '#b9b2a3');
    for (let i = 0; i < 3; i++) isoBlock(c, 14 + i * 9, 32 - i * 4.5 + 4, 4, 6, 4, '#b9b2a3');
  },
  tent: (c) => {
    poly(c, [8, 52, 32, 14, 56, 52], '#efe8d8');
    poly(c, [8, 52, 32, 14, 32, 52], '#fffaf0', false);
    poly(c, [26, 52, 32, 34, 38, 52], '#5b3a1e');
    poly(c, [29, 24, 35, 24, 35, 30, 29, 30], RED, false);
    poly(c, [26, 26, 38, 26, 38, 28, 26, 28], RED, false);
    poly(c, [29, 21, 35, 21, 35, 33, 29, 33], RED, false);
  },
  hammer: (c) => {
    line(c, 14, 54, 44, 22, '#8a6a43', 3.4);
    poly(c, [36, 12, 52, 28, 46, 34, 30, 18], '#5b6470');
    poly(c, [36, 12, 44, 20, 38, 26, 30, 18], '#7d8794', false);
    gem(c, 50, 50, 7, '#cdb88a');
  },
  star_fort: (c) => {
    const pts: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 13 : 26;
      pts.push(32 + Math.cos(a) * r, 34 + Math.sin(a) * r * 0.62);
    }
    poly(c, pts.map((v, i) => (i % 2 ? v + 6 : v)), shade('#a89f8d', -0.3));
    poly(c, pts, '#c9c0ac');
    poly(c, [26, 30, 38, 30, 38, 20, 26, 20], '#8b8270');
    flagOn(c, 32, 22, 16, BLUE);
  },
  citadel: (c) => {
    isoBlock(c, 30, 58, 22, 20, 20, '#a9a294');
    isoBlock(c, 30, 40, 10, 22, 10, '#c4bcac');
    poly(c, [20, 18, 30, 4, 40, 18, 30, 23], '#2c5aa0');
    flagOn(c, 30, 6, 6, '#f2c94c');
  },
  stall: (c) => {
    line(c, 14, 54, 14, 26, '#7a4a25', 2);
    line(c, 50, 54, 50, 26, '#7a4a25', 2);
    poly(c, [10, 28, 54, 28, 50, 16, 14, 16], '#efe8d8');
    for (let i = 0; i < 4; i++) poly(c, [14 + i * 9, 16, 19 + i * 9, 16, 20 + i * 11, 28, 14 + i * 11, 28], RED, false);
    poly(c, [16, 42, 48, 42, 48, 54, 16, 54], '#9a6a3a');
    gem(c, 24, 38, 4, '#e67e22');
    gem(c, 34, 38, 4, '#27ae60');
    gem(c, 43, 38, 4, '#c0392b');
  },
  book: (c) => {
    poly(c, [8, 20, 32, 26, 32, 56, 8, 50], '#7a2e2e');
    poly(c, [56, 20, 32, 26, 32, 56, 56, 50], '#5e2121');
    poly(c, [11, 20, 31, 25, 31, 51, 11, 46], '#f3ead3', false);
    poly(c, [53, 20, 33, 25, 33, 51, 53, 46], '#e8dcc0', false);
    for (let i = 0; i < 4; i++) {
      line(c, 15, 28 + i * 5, 27, 31 + i * 5, '#b9ab8c', 0.8);
      line(c, 37, 31 + i * 5, 49, 28 + i * 5, '#b9ab8c', 0.8);
    }
  },
  trading_post: (c) => {
    isoBlock(c, 30, 56, 18, 16, 16, '#9a6a3a');
    gableRoof(c, 30, 40, 18, 16, 12, '#6b4f2a');
    flagOn(c, 48, 40, 26, '#f2c94c');
    gem(c, 14, 54, 5, '#c08a54');
  },
  chest: (c) => {
    poly(c, [10, 30, 54, 30, 54, 54, 10, 54], '#8a5a2b');
    poly(c, [10, 30, 32, 30, 32, 54, 10, 54], '#a56f38', false);
    poly(c, [10, 30, 14, 16, 50, 16, 54, 30], '#a56f38');
    line(c, 10, 30, 54, 30, '#d4a017', 2);
    poly(c, [28, 28, 36, 28, 36, 38, 28, 38], '#d4a017');
    gem(c, 22, 14, 4, '#f7c948');
    gem(c, 40, 12, 3.5, '#f7c948');
  },
  bank: (c) => {
    poly(c, [8, 56, 56, 56, 56, 50, 8, 50], '#b9b2a3');
    for (let i = 0; i < 4; i++) poly(c, [12 + i * 12, 50, 18 + i * 12, 50, 18 + i * 12, 26, 12 + i * 12, 26], '#e6dfd0');
    poly(c, [6, 26, 32, 10, 58, 26], '#cfc6b3');
    poly(c, [6, 26, 32, 10, 32, 26], '#e6dfd0', false);
    circle(c, 32, 20, 3.5, '#d4a017');
  },
  coins_sword: (c) => {
    coinStack(c, 22, 52, 4);
    coinStack(c, 40, 54, 3);
    line(c, 18, 10, 52, 44, '#e5e8ec', 3);
    line(c, 24, 26, 34, 16, '#d4a017', 3);
  },
  coin: (c) => {
    gem(c, 32, 32, 20, '#f2b632');
    c.fillStyle = '#7a5209';
    c.font = 'bold 22px Georgia';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('$', 32, 33);
  },
  crates: (c) => {
    isoBlock(c, 22, 58, 12, 14, 12, '#a56f38');
    isoBlock(c, 42, 54, 12, 14, 12, '#8a5a2b');
    isoBlock(c, 32, 40, 12, 14, 12, '#b88350');
    coinStack(c, 32, 24, 2);
  },
  wagon: (c) => {
    poly(c, [10, 30, 50, 30, 50, 46, 10, 46], '#9a6a3a');
    c.beginPath();
    c.ellipse(30, 30, 22, 16, 0, Math.PI, 0);
    c.fillStyle = '#efe8d8';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = OUT;
    c.stroke();
    wheel(c, 18, 48, 8);
    wheel(c, 44, 48, 8);
  },
  scroll: (c) => {
    poly(c, [14, 14, 50, 14, 50, 50, 14, 50], '#f3ead3');
    circle(c, 14, 14, 5, '#d8c9a3');
    circle(c, 50, 50, 5, '#d8c9a3');
    for (let i = 0; i < 5; i++) line(c, 20, 22 + i * 6, 44, 22 + i * 6, '#a08d64', 0.9);
    gem(c, 40, 46, 5, RED);
  },
  map: (c) => {
    poly(c, [8, 14, 24, 10, 40, 16, 56, 12, 56, 52, 40, 56, 24, 50, 8, 54], '#ead9b0');
    poly(c, [24, 10, 40, 16, 40, 56, 24, 50], '#dcc79a', false);
    c.setLineDash([3, 3]);
    line(c, 14, 44, 46, 22, RED, 1.4);
    c.setLineDash([]);
    c.fillStyle = RED;
    c.font = 'bold 14px serif';
    c.fillText('X', 44, 28);
  },
  heart: (c) => {
    poly(c, [32, 56, 8, 30, 10, 16, 22, 10, 32, 18, 42, 10, 54, 16, 56, 30], '#d63031');
    poly(c, [32, 56, 8, 30, 10, 16, 22, 10, 32, 18], '#ff5a5a', false);
  },
  caravel: (c) => ship(c, 2, '#8a5a2b', '#efe8d8', 0.9),
  frigate: (c) => ship(c, 3, '#3b2a1e', '#f3ead3', 0.95),
  galleon: (c) => ship(c, 3, '#7a2e2e', '#efe2c0', 1),
  man_o_war: (c) => {
    ship(c, 3, '#1c1917', '#f8f4e8', 1.05);
    for (let i = 0; i < 4; i++) circle(c, 14 + i * 9, 44, 1.6, '#f2c94c', false);
  },
  fireship: (c) => {
    ship(c, 2, '#5b3a1e', '#7a6a5a', 0.9);
    flame(c, 22, 30, 0.9);
    flame(c, 40, 24, 1.1);
  },
  anchor: (c) => {
    circle(c, 32, 12, 5, 'rgba(0,0,0,0)');
    line(c, 32, 16, 32, 52, '#5b6470', 3.4);
    line(c, 20, 24, 44, 24, '#5b6470', 3);
    c.beginPath();
    c.arc(32, 36, 18, 0.2, Math.PI - 0.2);
    c.lineWidth = 6;
    c.strokeStyle = OUT;
    c.stroke();
    c.lineWidth = 3.4;
    c.strokeStyle = '#5b6470';
    c.stroke();
    poly(c, [12, 40, 16, 48, 20, 42], '#5b6470');
    poly(c, [52, 40, 48, 48, 44, 42], '#5b6470');
  },
  feather: (c) => {
    poly(c, [20, 58, 44, 6, 50, 10, 26, 58], '#f2efe6');
    poly(c, [20, 58, 44, 6, 36, 34], '#d8d2c4', false);
    poly(c, [40, 14, 48, 10, 46, 20], '#2f7d32', false);
    line(c, 22, 58, 46, 8, '#8a6a43', 1.2);
    gem(c, 18, 56, 4, '#2e86c1');
  },
  arrows: (c) => {
    for (let i = 0; i < 3; i++) {
      const o = i * 8;
      line(c, 8 + o, 58, 46 + o, 12, '#8a6a43', 1.8);
      poly(c, [44 + o, 8, 52 + o, 6, 48 + o, 14], '#7bd389');
      poly(c, [8 + o, 58, 4 + o, 52, 12 + o, 54], '#c0392b');
    }
    c.beginPath();
    c.arc(50, 18, 4, 0, Math.PI * 2);
    c.fillStyle = 'rgba(123,211,137,0.6)';
    c.fill();
  },
  herbs: (c) => {
    poly(c, [16, 58, 48, 58, 44, 40, 20, 40], '#9a6a3a');
    for (let i = 0; i < 5; i++) {
      const x = 20 + i * 6;
      line(c, x, 40, x + (i - 2) * 3, 16, '#2f7d32', 1.6);
      poly(c, [x + (i - 2) * 3, 16, x + (i - 2) * 3 - 5, 24, x + (i - 2) * 3 + 2, 26], i % 2 ? '#3fa34d' : '#62c370');
    }
  },
  mask: (c) => {
    poly(c, [12, 18, 22, 8, 42, 8, 52, 18, 50, 40, 32, 56, 14, 40], '#e0a030');
    poly(c, [12, 18, 22, 8, 32, 8, 32, 56, 14, 40], '#f0b84c', false);
    for (const [x, y] of [[22, 22], [40, 18], [30, 36], [44, 34], [18, 34]]) circle(c, x, y, 2.6, '#3b2a1e', false);
    poly(c, [18, 24, 28, 22, 26, 28], '#1c1917');
    poly(c, [46, 24, 36, 22, 38, 28], '#1c1917');
    poly(c, [24, 44, 40, 44, 32, 50], '#f2efe6');
  },
  headdress: (c) => {
    gem(c, 32, 40, 12, SKIN);
    hat(c, 'headdress', 32, 32, RED);
    poly(c, [22, 52, 42, 52, 46, 62, 18, 62], '#8a5a2b');
  },
  totem: (c) => {
    for (let i = 0; i < 3; i++) {
      const y = 14 + i * 15;
      const col = ['#c0392b', '#2e86c1', '#2f7d32'][i];
      poly(c, [20, y, 44, y, 44, y + 14, 20, y + 14], col);
      poly(c, [20, y, 32, y, 32, y + 14, 20, y + 14], shade(col, 0.2), false);
      circle(c, 27, y + 6, 2.4, '#fff', false);
      circle(c, 37, y + 6, 2.4, '#fff', false);
      line(c, 26, y + 11, 38, y + 11, '#1c1917', 1.2);
    }
    poly(c, [10, 18, 20, 14, 20, 22], '#f2c94c');
    poly(c, [54, 18, 44, 14, 44, 22], '#f2c94c');
  },
  flame: (c) => {
    flame(c, 32, 56, 2.2);
  },
  sun: (c) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      poly(c, [32 + Math.cos(a - 0.14) * 14, 32 + Math.sin(a - 0.14) * 14, 32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28, 32 + Math.cos(a + 0.14) * 14, 32 + Math.sin(a + 0.14) * 14], i % 2 ? '#f39c12' : '#f7c948');
    }
    gem(c, 32, 32, 14, '#f2b632');
    circle(c, 27, 30, 2, '#7a3e00', false);
    circle(c, 37, 30, 2, '#7a3e00', false);
  },
  flag: (c) => {
    line(c, 16, 60, 16, 6, '#5b3a1e', 2.6);
    poly(c, [17, 8, 54, 12, 48, 24, 56, 36, 17, 32], RED);
    poly(c, [17, 8, 54, 12, 48, 24, 17, 20], shade(RED, 0.15), false);
    gem(c, 32, 21, 5, '#f2c94c');
    circle(c, 16, 5, 3, '#d4a017');
  },
  drum: (c) => {
    c.beginPath();
    c.ellipse(32, 24, 20, 7, 0, 0, Math.PI * 2);
    c.fillStyle = '#efe8d8';
    c.fill();
    poly(c, [12, 24, 52, 24, 52, 48, 12, 48], RED);
    c.beginPath();
    c.ellipse(32, 24, 20, 7, 0, 0, Math.PI * 2);
    c.fillStyle = '#f3ead3';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = OUT;
    c.stroke();
    for (let i = 0; i < 5; i++) line(c, 14 + i * 9, 30, 18 + i * 9, 44, '#f2c94c', 1.2);
    line(c, 20, 6, 30, 22, '#8a6a43', 2);
    line(c, 46, 6, 36, 22, '#8a6a43', 2);
  },
  spyglass: (c) => {
    c.save();
    c.translate(32, 32);
    c.rotate(-0.6);
    poly(c, [-26, -4, -8, -5, -8, 5, -26, 4], '#8a5a2b');
    poly(c, [-8, -6, 10, -7, 10, 7, -8, 6], '#d4a017');
    poly(c, [10, -8, 26, -9, 26, 9, 10, 8], '#b8862f');
    c.restore();
    gem(c, 50, 14, 4, '#9ad1ff');
  },
  barrels: (c) => {
    const barrel = (x: number, y: number) => {
      poly(c, [x - 9, y - 12, x + 9, y - 12, x + 11, y, x + 9, y + 12, x - 9, y + 12, x - 11, y], '#9a6a3a');
      poly(c, [x - 9, y - 12, x, y - 12, x, y + 12, x - 9, y + 12, x - 11, y], '#b88350', false);
      line(c, x - 10, y - 6, x + 10, y - 6, '#4b5059', 1.4);
      line(c, x - 10, y + 6, x + 10, y + 6, '#4b5059', 1.4);
    };
    barrel(20, 46);
    barrel(44, 46);
    barrel(32, 22);
  },
  bell: (c) => {
    line(c, 32, 4, 32, 12, '#5b3a1e', 2);
    poly(c, [20, 22, 26, 12, 38, 12, 44, 22, 46, 44, 52, 50, 12, 50, 18, 44], '#d4a017');
    poly(c, [20, 22, 26, 12, 32, 12, 32, 50, 12, 50, 18, 44], '#f2c94c', false);
    circle(c, 32, 54, 4, '#8a6a43');
  },
  crown: (c) => {
    poly(c, [10, 48, 8, 18, 20, 30, 32, 12, 44, 30, 56, 18, 54, 48], '#f2b632');
    poly(c, [10, 48, 8, 18, 20, 30, 32, 12, 32, 48], '#f7cf5a', false);
    poly(c, [10, 48, 54, 48, 54, 54, 10, 54], '#d4a017');
    gem(c, 32, 36, 5, '#c0392b');
    gem(c, 19, 40, 3.5, '#2e86c1');
    gem(c, 45, 40, 3.5, '#27ae60');
  },
};

export const ART_KEYS = Object.keys(ARTS);

// ---------------------------------------------------------------------------
// Suroviny, stavy, pozice
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Ikony národních předmětů
// ---------------------------------------------------------------------------

function elephant(c: Ctx, x: number, y: number, s = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const g = '#8d8f97';
  for (const lx of [-14, -6, 8, 15]) poly(c, [lx - 3, 4, lx + 3, 4, lx + 3, 20, lx - 3, 20], shade(g, -0.2));
  poly(c, [-20, -10, 14, -12, 20, 6, -18, 8], g);
  poly(c, [-20, -10, 14, -12, 14, -4, -19, -2], shade(g, 0.15), false);
  // hlava, ucho a chobot
  poly(c, [12, -14, 26, -12, 28, 2, 16, 4], g);
  poly(c, [12, -10, 6, -2, 14, 6, 18, -4], shade(g, -0.12));
  poly(c, [24, 0, 30, 2, 32, 18, 28, 20, 26, 6], g);
  poly(c, [22, 2, 32, 4, 34, 0], '#f2efe6');
  circle(c, 22, -6, 1.4, '#1c1917', false);
  c.restore();
}

function camel(c: Ctx, x: number, y: number): void {
  const k = '#c89a5c';
  for (const lx of [-12, -6, 8, 13]) poly(c, [x + lx - 2, y + 4, x + lx + 2, y + 4, x + lx + 2, y + 20, x + lx - 2, y + 20], shade(k, -0.2));
  poly(c, [x - 16, y - 2, x - 6, y - 14, x + 2, y - 6, x + 10, y - 12, x + 16, y + 6, x - 16, y + 6], k);
  poly(c, [x + 12, y - 2, x + 22, y - 20, x + 28, y - 18, x + 24, y - 14, x + 18, y + 2], k);
}

function sword(c: Ctx, x1: number, y1: number, x2: number, y2: number, curve = 0): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2 + curve, (y1 + y2) / 2 - curve, x2, y2);
  c.lineCap = 'round';
  c.strokeStyle = OUT;
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = '#e5e8ec';
  c.lineWidth = 2;
  c.stroke();
}

Object.assign(ARTS, {
  samurai: (c: Ctx) => {
    soldier(c, 28, 30, '#8e2a2a', 'kabuto');
    poly(c, [16, 22, 40, 22, 38, 30, 18, 30], '#2b2b33', false);
    sword(c, 36, 40, 58, 8, 4);
  },
  ashigaru: (c: Ctx) => {
    soldier(c, 26, 30, '#3b4a6b', 'jingasa');
    line(c, 44, 62, 44, 4, '#8a6a43', 2.2);
    poly(c, [41, 8, 44, -2, 47, 8], '#dfe3e8');
  },
  teppo: (c: Ctx) => {
    soldier(c, 28, 30, '#5a4636', 'jingasa');
    musketGun(c, 16, 44, 58, 14);
    flame(c, 20, 44, 0.3);
  },
  ninja: (c: Ctx) => {
    soldier(c, 26, 30, '#26262e', 'hood');
    c.save();
    c.translate(48, 18);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      poly(c, [0, 0, 3, -3, 0, -11], '#c9ced6');
    }
    c.restore();
    circle(c, 48, 18, 2, '#4b4b52', false);
  },
  daimyo: (c: Ctx) => {
    rider(c, '#8e2a2a', 'kabuto', 'saber', '#2b1d14');
    flagOn(c, 14, 4, 22, '#f2efe6');
    circle(c, 21, 11, 2.6, '#c0392b', false);
  },
  shogun: (c: Ctx) => {
    soldier(c, 30, 32, '#b8862f', 'kabuto');
    poly(c, [16, 24, 44, 24, 42, 34, 18, 34], '#7a1f1f', false);
    poly(c, [44, 14, 58, 6, 60, 20], '#f2efe6');
    line(c, 44, 14, 52, 22, '#2b2b33', 1.4);
  },
  janissary: (c: Ctx) => {
    soldier(c, 26, 30, '#2c5aa0', 'borg');
    musketGun(c, 14, 46, 56, 12);
  },
  azap: (c: Ctx) => {
    soldier(c, 26, 30, '#b8312f', 'turban');
    sword(c, 36, 40, 56, 16, 6);
  },
  sipahi: (c: Ctx) => rider(c, '#b8312f', 'turban', 'lance', '#f2efe6'),
  dervish: (c: Ctx) => {
    soldier(c, 30, 30, '#efe8d8', 'sikke');
    poly(c, [16, 40, 44, 40, 50, 56, 10, 56], '#efe8d8');
    poly(c, [16, 40, 30, 40, 30, 56, 10, 56], '#ffffff', false);
  },
  vizier: (c: Ctx) => {
    soldier(c, 30, 30, '#1e7a4a', 'turban');
    poly(c, [16, 40, 44, 40, 48, 58, 12, 58], '#1e7a4a');
    gem(c, 48, 40, 5, '#e8c547');
  },
  war_elephant: (c: Ctx) => {
    elephant(c, 28, 40, 0.95);
    poly(c, [16, 20, 34, 20, 36, 28, 14, 28], '#c0392b');
    poly(c, [18, 10, 32, 10, 32, 20, 18, 20], '#e8c547');
    poly(c, [16, 10, 25, 2, 34, 10], '#b8312f');
  },
  camel: (c: Ctx) => {
    camel(c, 30, 40);
    gem(c, 28, 14, 5, SKIN);
    hat(c, 'turban', 28, 11, '#fff');
    poly(c, [22, 18, 34, 18, 34, 28, 22, 28], '#2c5aa0');
  },
  mughal: (c: Ctx) => {
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.36;
      poly(c, [32, 40, 32 + Math.cos(a - 0.12) * 28, 40 + Math.sin(a - 0.12) * 28, 32 + Math.cos(a + 0.12) * 28, 40 + Math.sin(a + 0.12) * 28], i % 2 ? '#1e7a4a' : '#2e86c1');
      circle(c, 32 + Math.cos(a) * 24, 40 + Math.sin(a) * 24, 2.4, '#e8c547', false);
    }
    soldier(c, 32, 34, '#f2efe6', 'turban', 0.85);
  },
  war_junk: (c: Ctx) => ship(c, 2, '#7a3b1e', '#c0562f'),
  fluyt: (c: Ctx) => {
    ship(c, 2, '#8b5a2b', '#f3ead6', 0.9);
    poly(c, [22, 6, 34, 9, 22, 12], '#ea580c');
  },
  atakebune: (c: Ctx) => {
    poly(c, [2, 52, 62, 52, 62, 58, 2, 58], '#2e86c1', false);
    poly(c, [6, 40, 58, 40, 52, 52, 12, 52], '#5a3a22');
    poly(c, [12, 26, 52, 26, 52, 40, 12, 40], '#8a5a2b');
    for (let i = 0; i < 5; i++) poly(c, [15 + i * 8, 31, 19 + i * 8, 31, 19 + i * 8, 35, 15 + i * 8, 35], '#1c1917', false);
    poly(c, [20, 14, 44, 14, 48, 26, 16, 26], '#2b2b33');
    flagOn(c, 32, 16, 10, '#e11d48');
  },
  tsar_cannon: (c: Ctx) => {
    cannonArt(c, 34, true, -0.12);
    for (const [x, y] of [[44, 54], [52, 54], [48, 47]]) circle(c, x, y, 4.5, '#3b3b42');
  },
  bombard: (c: Ctx) => {
    poly(c, [8, 52, 54, 52, 50, 44, 12, 44], '#7a4a25');
    c.save();
    c.translate(30, 36);
    c.rotate(-0.3);
    poly(c, [-16, -10, 22, -12, 22, 12, -16, 10], '#4b5059');
    poly(c, [-16, -10, 22, -12, 22, -2, -16, -1], '#6b717c', false);
    for (const bx of [-8, 4, 14]) line(c, bx, -11, bx, 11, '#2b2b33', 2);
    c.restore();
    circle(c, 54, 30, 6, '#9a9a9a');
  },
  tomahawk: (c: Ctx) => {
    line(c, 14, 56, 46, 14, '#8a6a43', 4);
    poly(c, [40, 8, 54, 4, 58, 20, 46, 18], '#c9ced6');
    for (const [x, y] of [[22, 44], [26, 40]]) circle(c, x, y, 2.4, '#c0392b');
    poly(c, [20, 46, 10, 52, 12, 56], '#f2efe6');
  },
  longhouse: (c: Ctx) => {
    c.beginPath();
    c.moveTo(6, 50);
    c.lineTo(6, 32);
    c.quadraticCurveTo(32, 6, 58, 32);
    c.lineTo(58, 50);
    c.closePath();
    c.fillStyle = '#8a6a43';
    c.fill();
    c.strokeStyle = OUT;
    c.lineWidth = 1.6;
    c.stroke();
    for (const x of [16, 26, 38, 48]) line(c, x, 22, x, 50, '#6b4f2a', 1.4);
    poly(c, [27, 50, 27, 38, 37, 38, 37, 50], '#3b2a1e');
    c.fillStyle = 'rgba(200,200,200,0.6)';
    c.beginPath();
    c.arc(32, 10, 4, 0, Math.PI * 2);
    c.fill();
  },
  thunderbird: (c: Ctx) => {
    poly(c, [32, 18, 4, 10, 12, 24, 2, 30, 24, 32], '#2e86c1');
    poly(c, [32, 18, 60, 10, 52, 24, 62, 30, 40, 32], '#2e86c1');
    poly(c, [26, 14, 38, 14, 40, 42, 32, 52, 24, 42], '#c0392b');
    poly(c, [28, 6, 36, 6, 38, 16, 26, 16], '#1c1917');
    poly(c, [36, 10, 44, 12, 36, 14], '#e8c547');
    poly(c, [30, 36, 36, 36, 30, 46, 38, 46, 26, 62, 30, 48, 24, 48], '#ffd43b');
  },
  eagle_warrior: (c: Ctx) => {
    soldier(c, 28, 30, '#8a5a2b', 'none');
    poly(c, [18, 18, 28, 8, 38, 18, 32, 14], '#6b4f2a');
    poly(c, [36, 16, 44, 18, 36, 21], '#e8c547');
    for (let i = 0; i < 5; i++) poly(c, [16 + i * 6, 20, 18 + i * 6, 8, 20 + i * 6, 20], i % 2 ? '#f2efe6' : '#3b2a1e', false);
    poly(c, [42, 30, 58, 24, 58, 30, 44, 36], '#2b2b33');
    for (let i = 0; i < 3; i++) poly(c, [46 + i * 4, 28, 48 + i * 4, 24, 50 + i * 4, 28], '#e6e9ee', false);
  },
  crossbow: (c: Ctx) => {
    line(c, 12, 52, 48, 16, '#8a5a2b', 4.5);
    c.beginPath();
    c.moveTo(26, 14);
    c.quadraticCurveTo(46, 22, 52, 42);
    c.strokeStyle = OUT;
    c.lineWidth = 3.6;
    c.stroke();
    c.strokeStyle = '#6b4f2a';
    c.lineWidth = 2;
    c.stroke();
    line(c, 26, 14, 52, 42, '#e6e1d3', 1);
    poly(c, [36, 24, 46, 14, 50, 20, 40, 30], '#5a3a22');
  },
  fire_lance: (c: Ctx) => {
    soldier(c, 24, 32, '#b8312f', 'cap');
    line(c, 30, 44, 54, 18, '#8a6a43', 2.6);
    poly(c, [48, 20, 56, 12, 60, 18, 52, 26], '#3b3b42');
    flame(c, 58, 12, 0.6);
  },
  lion: (c: Ctx) => {
    // hříva z kadeří
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      circle(c, 32 + Math.cos(a) * 17, 36 + Math.sin(a) * 17, 7, i % 2 ? '#8a4a1c' : '#a65d24');
    }
    circle(c, 32, 36, 15, '#a65d24', false);
    // uši a tvář
    circle(c, 21, 25, 4, '#e0a85a');
    circle(c, 43, 25, 4, '#e0a85a');
    poly(c, [20, 30, 32, 22, 44, 30, 42, 44, 32, 50, 22, 44], '#e8b866');
    poly(c, [26, 40, 32, 38, 38, 40, 36, 48, 32, 50, 28, 48], '#f2d39a', false);
    circle(c, 26, 33, 2, '#1c1917', false);
    circle(c, 38, 33, 2, '#1c1917', false);
    poly(c, [29, 39, 35, 39, 32, 43], '#5b2a14');
    line(c, 32, 43, 32, 46, '#5b2a14', 1);
    // koruna
    poly(c, [20, 16, 22, 6, 27, 12, 32, 3, 37, 12, 42, 6, 44, 16], '#ffd43b');
    circle(c, 32, 11, 1.6, '#c0392b', false);
  },
  fritz: (c: Ctx) => {
    soldier(c, 28, 30, '#1d3b70', 'tricorn');
    poly(c, [22, 20, 26, 18, 27, 24], '#e8c547', false);
    line(c, 40, 58, 46, 26, '#3b2a1e', 2.4);
    circle(c, 46, 25, 2.4, '#e8c547');
  },
  conquistador: (c: Ctx) => {
    rider(c, '#c9ced6', 'helmet', 'saber', '#6b4f2a');
    poly(c, [22, 4, 38, 4, 36, 8, 24, 8], '#c9ced6');
  },
  tercio: (c: Ctx) => {
    for (const [x, sc] of [[18, 0.75], [44, 0.75]] as [number, number][]) {
      soldier(c, x, 34, '#b8862f', 'helmet', sc);
      line(c, x + 8, 60, x + 8, 2, '#8a6a43', 1.8);
      poly(c, [x + 6, 5, x + 8, -2, x + 10, 5], '#dfe3e8');
    }
    soldier(c, 31, 38, '#8e2a2a', 'helmet', 0.8);
  },
  polder: (c: Ctx) => {
    poly(c, [2, 44, 62, 44, 62, 60, 2, 60], '#2e86c1', false);
    poly(c, [4, 46, 20, 30, 44, 30, 60, 46], '#7fb069');
    poly(c, [20, 30, 44, 30, 40, 26, 24, 26], '#a3c47f', false);
    // mlýn
    poly(c, [28, 30, 30, 10, 36, 10, 38, 30], '#d9c8a6');
    c.save();
    c.translate(33, 12);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      poly(c, [-1.5, 0, 1.5, 0, 2.5, -16, -2.5, -16], '#f2efe6');
    }
    c.restore();
    circle(c, 33, 12, 2, '#5b3a1e', false);
  },
  exchange: (c: Ctx) => {
    poly(c, [6, 22, 32, 8, 58, 22], '#e6e1d3');
    poly(c, [8, 22, 56, 22, 56, 26, 8, 26], '#cfc6b2');
    for (const x of [12, 22, 32, 42, 50]) poly(c, [x, 26, x + 4, 26, x + 4, 48, x, 48], '#f2efe6');
    poly(c, [6, 48, 58, 48, 58, 54, 6, 54], '#cfc6b2');
    poly(c, [40, 52, 46, 40, 52, 46, 60, 30], '#16a34a', true, 1.2);
    coinStack(c, 14, 58, 2);
  },
});

/** Ikona zvláštní pozice: vypůjčená kresba (vyhodnotí se až při kreslení) */
function slotArt(k: string, c: Ctx): void {
  const f = UI_ARTS[k] ?? ARTS[k] ?? ARTS_EXTRA[k];
  if (f) f(c);
}
const UI_ARTS: Record<string, (c: Ctx) => void> = {
  gold: (c) => {
    coinStack(c, 30, 50, 3);
    gem(c, 40, 22, 13, '#f2b632');
  },
  xp: (c) => {
    const pts: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 11 : 26;
      pts.push(32 + Math.cos(a) * r, 34 + Math.sin(a) * r);
    }
    poly(c, pts, '#5fa8f0');
    poly(c, [32, 8, 32, 34, 7, 26], '#9bd0ff', false);
  },
  heart: ARTS.heart,
  trophy: (c) => {
    poly(c, [18, 10, 46, 10, 44, 30, 32, 38, 20, 30], '#f2b632');
    poly(c, [18, 10, 32, 10, 32, 38, 20, 30], '#f7cf5a', false);
    poly(c, [28, 38, 36, 38, 36, 48, 28, 48], '#d4a017');
    poly(c, [18, 48, 46, 48, 48, 56, 16, 56], '#8a5a2b');
    c.beginPath();
    c.arc(16, 18, 7, Math.PI * 0.5, Math.PI * 1.5);
    c.arc(48, 18, 7, Math.PI * 1.5, Math.PI * 0.5);
    c.lineWidth = 3;
    c.strokeStyle = '#d4a017';
    c.stroke();
  },
  shield: (c) => {
    poly(c, [32, 6, 54, 14, 52, 36, 32, 58, 12, 36, 10, 14], '#7f93ad');
    poly(c, [32, 6, 32, 58, 12, 36, 10, 14], '#a4b5ca', false);
    poly(c, [32, 14, 46, 19, 44, 34, 32, 48], '#5d6f88', false);
  },
  burn: (c) => flame(c, 32, 58, 2.3),
  bleed: (c) => {
    // kapka krve
    c.beginPath();
    c.moveTo(32, 8);
    c.bezierCurveTo(44, 26, 50, 34, 50, 42);
    c.bezierCurveTo(50, 53, 42, 58, 32, 58);
    c.bezierCurveTo(22, 58, 14, 53, 14, 42);
    c.bezierCurveTo(14, 34, 20, 26, 32, 8);
    c.closePath();
    c.fillStyle = '#b3202a';
    c.fill();
    c.strokeStyle = OUT;
    c.lineWidth = 3;
    c.stroke();
    circle(c, 25, 42, 4, 'rgba(255,255,255,0.55)', false);
  },
  shock: (c) => {
    poly(c, [36, 6, 14, 36, 30, 36, 24, 58, 50, 24, 34, 24, 42, 6], '#ffd84a');
  },
  poison: (c) => {
    poly(c, [32, 6, 48, 34, 44, 50, 32, 58, 20, 50, 16, 34], '#5fbf3f');
    poly(c, [32, 6, 32, 58, 20, 50, 16, 34], '#86d96a', false);
    circle(c, 26, 38, 4, '#c8f5b0', false);
  },
  regen: (c) => {
    poly(c, [24, 8, 40, 8, 40, 24, 56, 24, 56, 40, 40, 40, 40, 56, 24, 56, 24, 40, 8, 40, 8, 24, 24, 24], '#3fbf6a');
    poly(c, [24, 8, 32, 8, 32, 56, 24, 56, 24, 40, 8, 40, 8, 24, 24, 24], '#6fdc8f', false);
  },
  dmg: (c) => {
    line(c, 12, 52, 50, 14, '#e5e8ec', 4);
    line(c, 52, 52, 14, 14, '#e5e8ec', 4);
    line(c, 18, 38, 26, 46, '#d4a017', 4);
    line(c, 46, 38, 38, 46, '#d4a017', 4);
  },
  heal: (c) => {
    gem(c, 32, 32, 22, '#e74c3c');
    poly(c, [28, 18, 36, 18, 36, 28, 46, 28, 46, 36, 36, 36, 36, 46, 28, 46, 28, 36, 18, 36, 18, 28, 28, 28], '#fff', false);
  },
  clock: (c) => {
    gem(c, 32, 32, 24, '#efe8d8');
    line(c, 32, 32, 32, 16, '#1c1917', 2.6);
    line(c, 32, 32, 44, 38, '#1c1917', 2.6);
  },
  slow: (c) => {
    poly(c, [16, 8, 48, 8, 36, 32, 48, 56, 16, 56, 28, 32], '#9ad1ff');
    poly(c, [20, 12, 44, 12, 32, 28], '#f2c94c', false);
    poly(c, [20, 52, 44, 52, 32, 40], '#f2c94c', false);
  },
  haste: (c) => {
    poly(c, [36, 4, 14, 36, 30, 36, 24, 60, 50, 24, 34, 24], '#f2c94c');
    poly(c, [36, 4, 14, 36, 30, 36], '#ffe08a', false);
  },
  crit: (c) => {
    gem(c, 32, 32, 22, '#c0392b');
    gem(c, 32, 32, 14, '#efe8d8');
    gem(c, 32, 32, 6, '#c0392b');
  },
  multi: (c) => {
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(i * 9 - 9, 0);
      poly(c, [20, 12, 40, 32, 20, 52, 26, 32], i === 2 ? '#f2c94c' : '#d4a017');
      c.restore();
    }
  },
  trigger: (c) => {
    poly(c, [8, 28, 38, 28, 38, 18, 58, 32, 38, 46, 38, 36, 8, 36], '#e67e22');
  },
  lock: (c) => {
    c.beginPath();
    c.arc(32, 26, 12, Math.PI, 0);
    c.lineWidth = 7;
    c.strokeStyle = OUT;
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = '#aab2bd';
    c.stroke();
    poly(c, [14, 26, 50, 26, 50, 54, 14, 54], '#d4a017');
    poly(c, [14, 26, 32, 26, 32, 54, 14, 54], '#f2c94c', false);
    circle(c, 32, 38, 4, '#1c1917', false);
  },
  snow: (c) => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      line(c, 32 - Math.cos(a) * 24, 32 - Math.sin(a) * 24, 32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24, '#bfe6ff', 3);
    }
    gem(c, 32, 32, 6, '#e8f6ff');
  },
  fort: (c) => ARTS.citadel(c),
  swords: (c) => UI_ARTS.dmg(c),
  hourglass: (c) => UI_ARTS.slow(c),
  grow: (c) => {
    poly(c, [32, 6, 54, 30, 40, 30, 40, 58, 24, 58, 24, 30, 10, 30], '#3fbf6a');
    poly(c, [32, 6, 32, 58, 24, 58, 24, 30, 10, 30], '#6fdc8f', false);
  },
  cleanse: (c) => {
    poly(c, [32, 6, 48, 34, 44, 50, 32, 58, 20, 50, 16, 34], '#5fd4f0');
    poly(c, [32, 6, 32, 58, 20, 50, 16, 34], '#a5ecff', false);
  },
  charge: (c) => UI_ARTS.haste(c),
  // pozice pevnosti
  slot_DMG: (c) => slotArt('dmg', c),
  slot_SHIELD: (c) => slotArt('shield', c),
  slot_CRIT: (c) => slotArt('crit', c),
  slot_MULTI: (c) => slotArt('multi', c),
  slot_HEAL: (c) => slotArt('heal', c),
  slot_LIFESTEAL: (c) => slotArt('vial_vampire', c),
  slot_BURN: (c) => slotArt('burn', c),
  slot_POISON: (c) => slotArt('poison', c),
  slot_BLEED: (c) => slotArt('bleed', c),
  slot_SHOCK: (c) => slotArt('shock', c),
  slot_MELEE: (c) => slotArt('saber', c),
  slot_ARTILLERY: (c) => slotArt('cannon', c),
  slot_MAGIC: (c) => slotArt('book', c),
  slot_NIGHT: (c) => slotArt('mask', c),
  slot_VITALITY: (c) => slotArt('grow', c),
  slot_FROG: (c) => slotArt('herbs', c),
  slot_TIME: (c) => slotArt('clock', c),
  slot_MIDAS: (c) => slotArt('gold', c),
  slot_PANDORA: (c) => slotArt('mirror_drops', c),
  slot_HEX: (c) => slotArt('cursed_crown', c),
  slot_WILD: (c) => slotArt('vial_morph', c),
};

// ---------------------------------------------------------------------------
// Vlajky národů (zjednodušené historické vlajky)
// ---------------------------------------------------------------------------

function flagShape(c: Ctx, draw: (c: Ctx) => void): void {
  c.save();
  c.beginPath();
  c.moveTo(6, 12);
  c.quadraticCurveTo(32, 6, 58, 12);
  c.lineTo(58, 52);
  c.quadraticCurveTo(32, 46, 6, 52);
  c.closePath();
  c.clip();
  draw(c);
  c.restore();
  c.beginPath();
  c.moveTo(6, 12);
  c.quadraticCurveTo(32, 6, 58, 12);
  c.lineTo(58, 52);
  c.quadraticCurveTo(32, 46, 6, 52);
  c.closePath();
  c.lineWidth = 2;
  c.strokeStyle = OUT;
  c.stroke();
  // lesk
  c.save();
  c.globalAlpha = 0.18;
  poly(c, [6, 12, 32, 9, 32, 49, 6, 52], '#fff', false);
  c.restore();
}

function rect(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

const FLAGS: Record<string, (c: Ctx) => void> = {
  britain: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#1f3f8f');
      c.lineWidth = 9;
      c.strokeStyle = '#fff';
      c.beginPath();
      c.moveTo(0, 6);
      c.lineTo(64, 58);
      c.moveTo(64, 6);
      c.lineTo(0, 58);
      c.stroke();
      c.lineWidth = 3.5;
      c.strokeStyle = '#c8102e';
      c.stroke();
      rect(c, 26, 0, 12, 64, '#fff');
      rect(c, 0, 26, 64, 12, '#fff');
      rect(c, 28.5, 0, 7, 64, '#c8102e');
      rect(c, 0, 28.5, 64, 7, '#c8102e');
    }),
  netherlands: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 24, '#e8590c');
      rect(c, 0, 24, 64, 16, '#fff');
      rect(c, 0, 40, 64, 24, '#1f3f8f');
    }),
  portugal: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#fff');
      rect(c, 0, 0, 64, 64, '#fff');
      gem(c, 32, 30, 12, '#1f3f8f');
      line(c, 32, 18, 32, 42, '#fff', 2);
      line(c, 20, 30, 44, 30, '#fff', 2);
      c.globalAlpha = 1;
    }),
  spain: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#f2efe6');
      c.lineWidth = 6;
      c.strokeStyle = '#c8102e';
      c.beginPath();
      c.moveTo(10, 8);
      c.lineTo(54, 56);
      c.moveTo(54, 8);
      c.lineTo(10, 56);
      c.stroke();
    }),
  habsburg: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 32, '#1c1917');
      rect(c, 0, 32, 64, 32, '#f2c94c');
    }),
  france: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#1f3f8f');
      for (const [x, y] of [[20, 20], [44, 20], [32, 38]]) {
        poly(c, [x, y - 7, x + 4, y, x, y + 5, x - 4, y], '#f2c94c', false);
      }
    }),
  russia: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 24, '#fff');
      rect(c, 0, 24, 64, 16, '#1f5fbf');
      rect(c, 0, 40, 64, 24, '#c8102e');
    }),
  sweden: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#1f5fbf');
      rect(c, 18, 0, 9, 64, '#f2c94c');
      rect(c, 0, 26, 64, 9, '#f2c94c');
    }),
  ottoman: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#c8102e');
      c.beginPath();
      c.arc(28, 30, 12, 0, Math.PI * 2);
      c.fillStyle = '#fff';
      c.fill();
      c.beginPath();
      c.arc(32, 30, 10, 0, Math.PI * 2);
      c.fillStyle = '#c8102e';
      c.fill();
      poly(c, [44, 24, 46, 29, 51, 29, 47, 32, 49, 37, 44, 34, 40, 37, 42, 32, 38, 29, 43, 29], '#fff', false);
    }),
  prussia: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#fff');
      rect(c, 0, 0, 64, 12, '#1c1917');
      rect(c, 0, 46, 64, 18, '#1c1917');
      poly(c, [32, 18, 44, 24, 40, 34, 32, 40, 24, 34, 20, 24], '#1c1917', false);
    }),
  japan: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#f8f5ee');
      c.beginPath();
      c.arc(32, 30, 11, 0, Math.PI * 2);
      c.fillStyle = '#c8102e';
      c.fill();
    }),
  china: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#f2c94c');
      c.beginPath();
      c.arc(22, 22, 6, 0, Math.PI * 2);
      c.fillStyle = '#c8102e';
      c.fill();
      c.beginPath();
      c.moveTo(16, 44);
      c.bezierCurveTo(26, 30, 36, 50, 50, 34);
      c.lineWidth = 4;
      c.strokeStyle = '#1f5fbf';
      c.stroke();
    }),
  mughal: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#1e7a3c');
      ARTS.sun(c);
    }),
  aztec: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#0d9488');
      for (let i = 0; i < 6; i++) rect(c, i * 11, 44, 6, 6, '#f2c94c');
      poly(c, [32, 14, 44, 26, 32, 38, 20, 26], '#f2c94c', false);
      circle(c, 32, 26, 4, '#c8102e', false);
    }),
  iroquois: (c) =>
    flagShape(c, (c) => {
      rect(c, 0, 0, 64, 64, '#5b2c8f');
      for (let i = 0; i < 5; i++) poly(c, [8 + i * 12, 30, 14 + i * 12, 22, 20 + i * 12, 30, 14 + i * 12, 38], '#f2efe6', false);
      rect(c, 0, 29, 64, 2, '#f2efe6');
    }),
};


// ---------------------------------------------------------------------------
// Další ikony: každý předmět má vlastní obrázek
// ---------------------------------------------------------------------------

function clover(c: Ctx, x: number, y: number, s: number): void {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    gem(c, x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s, 6.5 * s, i % 2 ? '#3fa34d' : '#62c370');
  }
  circle(c, x, y, 2.4 * s, '#2f7d32', false);
}

function cross(c: Ctx, x: number, y: number, s: number, col = '#c0392b'): void {
  poly(c, [x - 2 * s, y - 7 * s, x + 2 * s, y - 7 * s, x + 2 * s, y - 2 * s, x + 7 * s, y - 2 * s, x + 7 * s, y + 2 * s, x + 2 * s, y + 2 * s, x + 2 * s, y + 7 * s, x - 2 * s, y + 7 * s, x - 2 * s, y + 2 * s, x - 7 * s, y + 2 * s, x - 7 * s, y - 2 * s, x - 2 * s, y - 2 * s], col);
}

function skull(c: Ctx, x: number, y: number, s: number): void {
  gem(c, x, y, 6 * s, '#efe8d8');
  poly(c, [x - 4 * s, y + 3 * s, x + 4 * s, y + 3 * s, x + 3 * s, y + 8 * s, x - 3 * s, y + 8 * s], '#efe8d8');
  circle(c, x - 2.4 * s, y, 1.6 * s, '#1c1917', false);
  circle(c, x + 2.4 * s, y, 1.6 * s, '#1c1917', false);
}

function bow(c: Ctx, x1: number, y1: number, x2: number, y2: number, bend: number, col = '#7a4a25'): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2 - bend, (y1 + y2) / 2 - bend * 0.3, x2, y2);
  c.lineCap = 'round';
  c.strokeStyle = OUT;
  c.lineWidth = 4.4;
  c.stroke();
  c.strokeStyle = col;
  c.lineWidth = 2.4;
  c.stroke();
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = '#efe8d8';
  c.lineWidth = 0.9;
  c.stroke();
}

function star5(c: Ctx, x: number, y: number, r: number, col: string): void {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  poly(c, pts, col);
}


function vial(c: Ctx, liquid: string, round = true): void {
  // hrdlo
  rect(c, 27, 10, 10, 12, '#d8e4ea');
  rect(c, 25, 7, 14, 5, '#8b5a2b');
  if (round) {
    circle(c, 32, 40, 17, '#d8e4ea');
    c.beginPath();
    c.arc(32, 40, 14, 0.15 * Math.PI, 0.85 * Math.PI, false);
    c.closePath();
    c.fillStyle = liquid;
    c.fill();
    c.beginPath();
    c.arc(32, 40, 14, -0.05 * Math.PI, 1.05 * Math.PI, false);
    c.closePath();
    c.fillStyle = liquid;
    c.fill();
  } else {
    poly(c, [27, 22, 37, 22, 50, 56, 14, 56], '#d8e4ea');
    poly(c, [22, 38, 42, 38, 48, 54, 16, 54], liquid);
  }
  circle(c, 25, 34, 3, 'rgba(255,255,255,0.75)', false);
}

const curseAura = (c: Ctx) => {
  circle(c, 32, 32, 27, 'rgba(110,40,160,0.28)', false);
  circle(c, 32, 32, 22, 'rgba(110,40,160,0.22)', false);
};
const ARTS_EXTRA: Record<string, (c: Ctx) => void> = {
  // sladkosti: bonbon v barevném papírku
  ...Object.fromEntries(
    ([['candy_blue', '#4f6fe0'], ['candy_caramel', '#c98a3a'], ['candy_cherry', '#d6334a'], ['candy_liquorice', '#3a2f2f'], ['candy_mint', '#4fd1a5'], ['candy_sun', '#f5b82e']] as [string, string][]).map(([k, col]) => [
      k,
      (c: Ctx) => {
        poly(c, [8, 22, 20, 30, 20, 34, 8, 42], col);
        poly(c, [56, 22, 44, 30, 44, 34, 56, 42], col);
        circle(c, 32, 32, 14, col);
        circle(c, 27, 27, 4, 'rgba(255,255,255,0.55)', false);
        line(c, 24, 38, 40, 26, 'rgba(255,255,255,0.35)', 3);
      },
    ]),
  ),
  // dárky: krabička s mašlí
  ...Object.fromEntries(
    ([['present_green', '#3fa34d', '#f4d35e'], ['present_blue', '#3b6fd6', '#f4f4f4'], ['present_purple', '#8b45c9', '#f4d35e'], ['present_shiny', '#e8b923', '#fff6c8'], ['present_fragile', '#b98b5a', '#d33'], ['present_special', '#d6336c', '#5fd4f0']] as [string, string, string][]).map(([k, box, rib]) => [
      k,
      (c: Ctx) => {
        poly(c, [12, 28, 52, 28, 52, 56, 12, 56], box);
        poly(c, [9, 20, 55, 20, 55, 29, 9, 29], box);
        poly(c, [28, 20, 36, 20, 36, 56, 28, 56], rib);
        poly(c, [32, 20, 20, 8, 16, 16, 30, 20], rib);
        poly(c, [32, 20, 44, 8, 48, 16, 34, 20], rib);
        if (k === 'present_shiny') {
          star5(c, 50, 12, 6, '#fff6c8');
          star5(c, 14, 44, 4, '#fff6c8');
        }
        if (k === 'present_fragile') line(c, 16, 44, 24, 36, '#3a2a1a', 2);
      },
    ]),
  ),
  cursed_crown: (c) => {
    curseAura(c);
    poly(c, [12, 46, 10, 20, 22, 32, 32, 14, 42, 32, 54, 20, 52, 46], '#5b3a7a');
    poly(c, [12, 46, 52, 46, 52, 52, 12, 52], '#3b2350');
    circle(c, 32, 38, 4, '#b0352c');
    circle(c, 20, 40, 2.5, '#9be36b');
    circle(c, 44, 40, 2.5, '#9be36b');
  },
  cursed_saber: (c) => {
    curseAura(c);
    poly(c, [14, 52, 46, 12, 52, 14, 20, 54], '#c9c2c2');
    poly(c, [44, 14, 50, 10, 52, 14], '#8a1c1c');
    line(c, 10, 46, 22, 56, '#4a2c12', 4);
    circle(c, 30, 34, 2.5, '#b0141c', false);
    circle(c, 38, 26, 2, '#b0141c', false);
  },
  cursed_pearl: (c) => {
    poly(c, [8, 40, 20, 28, 32, 34, 44, 28, 56, 40, 32, 52], '#3d5a6b');
    circle(c, 32, 34, 11, '#1a1224');
    circle(c, 28, 30, 3, 'rgba(200,170,255,0.8)', false);
    curseAura(c);
  },
  cursed_idol: (c) => {
    curseAura(c);
    poly(c, [20, 54, 22, 18, 32, 10, 42, 18, 44, 54], '#6b5a3a');
    circle(c, 27, 26, 3, '#9be36b');
    circle(c, 37, 26, 3, '#9be36b');
    poly(c, [26, 38, 38, 38, 36, 44, 28, 44], '#2a1f12');
  },
  cursed_hourglass: (c) => {
    curseAura(c);
    poly(c, [16, 10, 48, 10, 48, 14, 16, 14], '#4a2c12');
    poly(c, [16, 50, 48, 50, 48, 54, 16, 54], '#4a2c12');
    poly(c, [20, 14, 44, 14, 34, 32, 44, 50, 20, 50, 30, 32], 'rgba(200,220,255,0.55)');
    poly(c, [24, 46, 40, 46, 32, 36], '#8a5ad0', false);
    poly(c, [26, 18, 38, 18, 32, 26], '#8a5ad0', false);
  },
  forged_cuts: (c) => {
    poly(c, [12, 50, 44, 10, 50, 14, 18, 54], '#e6e9ee');
    poly(c, [20, 50, 52, 12, 56, 16, 24, 54], '#c4ccd6');
    line(c, 8, 46, 20, 58, '#7a5a35', 4);
    star5(c, 46, 46, 6, '#f2b632');
  },
  forged_rose: (c) => {
    line(c, 32, 58, 32, 30, '#2f5a2a', 3);
    circle(c, 32, 22, 12, '#1d1a20');
    circle(c, 32, 22, 7, '#3a2234', false);
    poly(c, [32, 40, 22, 34, 30, 32], '#2f5a2a');
    poly(c, [46, 50, 54, 42, 56, 46, 48, 54], '#c4ccd6');
  },
  forged_core: (c) => {
    circle(c, 32, 32, 20, '#3a2a22');
    circle(c, 32, 32, 13, '#ff7a1a', false);
    circle(c, 32, 32, 7, '#ffd36b', false);
    line(c, 14, 18, 22, 24, '#ff7a1a', 2);
    line(c, 50, 46, 42, 40, '#ff7a1a', 2);
  },
  forged_star: (c) => {
    poly(c, [30, 56, 30, 18, 34, 10, 38, 18, 38, 56], '#d8e3f0');
    poly(c, [22, 50, 46, 50, 46, 54, 22, 54], '#7a5a35');
    star5(c, 34, 30, 9, '#5fd4f0');
  },
  voucher: (c) => {
    poly(c, [12, 14, 52, 14, 52, 50, 12, 50], '#efe2bf');
    line(c, 18, 22, 46, 22, '#7a5a35', 2);
    line(c, 18, 29, 46, 29, '#7a5a35', 2);
    line(c, 18, 36, 36, 36, '#7a5a35', 2);
    circle(c, 44, 46, 8, '#b0352c');
    star5(c, 44, 46, 4.5, '#f2b632');
  },
  mirror_drops: (c) => {
    vial(c, '#c9d6e3');
    circle(c, 27, 44, 4.5, '#7fb3e0', false);
    circle(c, 37, 44, 4.5, '#7fb3e0', false);
    circle(c, 32, 22, 2, '#ffffff', false);
  },
  home_brew: (c) => {
    vial(c, '#b5651d', false);
    rect(c, 22, 30, 20, 9, '#efe2bf');
    line(c, 25, 34.5, 39, 34.5, '#7a4a25', 1.6);
    circle(c, 40, 50, 2, '#ffd08a', false);
    circle(c, 26, 48, 1.6, '#ffd08a', false);
  },
  vial_blood: (c) => {
    vial(c, '#8e1620');
    circle(c, 32, 46, 4, '#e04a55', false);
  },
  vial_shock: (c) => {
    vial(c, '#2b3a66');
    poly(c, [34, 36, 26, 46, 31, 46, 28, 54, 38, 43, 33, 43, 36, 36], '#ffd84a');
  },
  vial_fire: (c) => {
    vial(c, '#d9541e', false);
    flame(c, 32, 54, 0.7);
  },
  vial_venom: (c) => {
    vial(c, '#3f7d2a', false);
    circle(c, 28, 48, 2.5, '#b7f08a', false);
    circle(c, 36, 44, 2, '#b7f08a', false);
  },
  vial_phantom: (c) => {
    vial(c, '#9fb3d9');
    circle(c, 28, 44, 5, 'rgba(255,255,255,0.7)', false);
    circle(c, 36, 44, 5, 'rgba(255,255,255,0.45)', false);
  },
  vial_time: (c) => {
    vial(c, '#3d8fd1');
    circle(c, 32, 44, 7, '#f4f1e8');
    line(c, 32, 44, 32, 39, '#1c1917', 1.6);
    line(c, 32, 44, 36, 46, '#1c1917', 1.6);
  },
  vial_vampire: (c) => {
    vial(c, '#5a1020');
    poly(c, [24, 40, 32, 46, 40, 40, 36, 50, 32, 47, 28, 50], '#e8e2d8');
  },
  vial_mirror: (c) => {
    vial(c, '#b9c8d8', false);
    rect(c, 26, 40, 12, 12, '#e8f2fb');
    line(c, 28, 50, 36, 42, '#8fa6bd', 1.5);
  },
  vial_morph: (c) => {
    vial(c, '#8b5fbf');
    circle(c, 29, 44, 3, '#f2b632', false);
    circle(c, 36, 47, 3, '#5fbf5a', false);
  },
  plating: (c) => {
    coinStack(c, 32, 50, 3);
    star5(c, 44, 20, 7, '#fff3c4');
  },
  vial_appear: (c) => {
    vial(c, '#e58fb5');
    circle(c, 32, 45, 5, '#ffffff', false);
    circle(c, 32, 45, 2.2, '#1c1917', false);
  },
  vial_gold: (c) => {
    vial(c, '#f2b632');
    circle(c, 32, 45, 5, '#fff3c4');
  },
  vial_xp: (c) => {
    vial(c, '#4aa3df');
    star5(c, 32, 45, 6, '#fff3c4');
  },
  vial_health: (c) => {
    vial(c, '#d94a4a');
    poly(c, [32, 52, 25, 44, 26, 39, 30, 38, 32, 41, 34, 38, 38, 39, 39, 44], '#ffd0d0');
  },
  vial_income: (c) => {
    vial(c, '#c9962a', false);
    coinStack(c, 32, 54, 2);
  },
  vial_level: (c) => {
    vial(c, '#2f6fb5');
    poly(c, [32, 36, 40, 46, 35, 46, 35, 52, 29, 52, 29, 46, 24, 46], '#fff3c4');
  },
  vial_luck: (c) => {
    vial(c, '#3fae4a', false);
    clover(c, 32, 46, 0.6);
  },
  vial_red: (c) => {
    vial(c, '#c0392b');
    flame(c, 32, 46, 0.6);
  },
  vial_yellow: (c) => {
    vial(c, '#f2b632');
    circle(c, 32, 44, 6, '#fff3c4');
    circle(c, 32, 44, 2.5, '#c0392b', false);
  },
  vial_grey: (c) => {
    vial(c, '#7f8c99', false);
    rect(c, 26, 44, 12, 8, '#b8c2cc');
  },
  vial_green: (c) => {
    vial(c, '#3f9c4a');
    cross(c, 32, 44, 0.8, '#f4f1e8');
  },
  vial_blue: (c) => {
    vial(c, '#2f6fb5', false);
    line(c, 24, 46, 40, 46, '#e8f2fb', 2);
    line(c, 28, 50, 44, 50, '#e8f2fb', 2);
  },
  seal: (c) => {
    circle(c, 32, 34, 20, '#a8322d');
    circle(c, 32, 34, 13, '#c64a3f', false);
    star5(c, 32, 34, 9, '#f2b632');
    poly(c, [22, 50, 28, 62, 30, 52], '#a8322d');
    poly(c, [42, 50, 36, 62, 34, 52], '#a8322d');
  },
  vial_clover: (c) => {
    vial(c, '#5fbf5a');
    clover(c, 32, 44, 0.7);
  },
  vial_cloud: (c) => {
    vial(c, '#8fc4ea');
    circle(c, 28, 45, 5, '#ffffff', false);
    circle(c, 35, 43, 6, '#ffffff', false);
    circle(c, 40, 47, 4, '#ffffff', false);
  },
  crown_brew: (c) => {
    vial(c, '#8e44ad');
    poly(c, [22, 50, 24, 38, 29, 44, 32, 36, 35, 44, 40, 38, 42, 50], '#f2b632');
  },

  luck: (c) => clover(c, 32, 32, 2.1),
  clover: (c) => {
    clover(c, 30, 28, 1.9);
    line(c, 32, 40, 40, 58, '#2f7d32', 2);
  },
  lucky_coin: (c) => {
    gem(c, 32, 34, 20, '#f2b632');
    circle(c, 32, 34, 14, '#e0a21f', false);
    clover(c, 32, 34, 1.05);
  },
  horseshoe: (c) => {
    c.beginPath();
    c.arc(32, 30, 18, Math.PI * 0.95, Math.PI * 0.05, false);
    c.lineCap = 'butt';
    c.strokeStyle = OUT;
    c.lineWidth = 12;
    c.stroke();
    c.strokeStyle = '#9aa3ad';
    c.lineWidth = 8.5;
    c.stroke();
    for (const a of [1.05, 1.3, 1.55, 1.8].map((k) => k * Math.PI)) circle(c, 32 + Math.cos(a) * 18, 30 + Math.sin(a) * 18, 1.5, '#3b3f45', false);
    poly(c, [8, 34, 20, 34, 20, 52, 8, 52], '#9aa3ad');
    poly(c, [44, 34, 56, 34, 56, 52, 44, 52], '#9aa3ad');
    clover(c, 32, 46, 0.8);
  },
  crystal: (c) => {
    poly(c, [16, 56, 48, 56, 44, 48, 20, 48], '#7a4a25');
    gem(c, 32, 30, 17, '#8ecae6');
    circle(c, 26, 24, 4, 'rgba(255,255,255,0.75)', false);
    star5(c, 36, 32, 5, '#f7c948');
  },
  chronicle: (c) => {
    poly(c, [10, 16, 50, 12, 54, 50, 14, 54], '#7a2e2e');
    poly(c, [14, 18, 48, 15, 50, 48, 16, 50], '#f3ead3', false);
    for (let i = 0; i < 5; i++) line(c, 19, 24 + i * 5, 44, 22 + i * 5, '#b9ab8c', 0.8);
    line(c, 40, 54, 58, 14, '#efe8d8', 2);
    poly(c, [56, 10, 62, 6, 60, 16], '#c9ced6');
    star5(c, 22, 46, 5, '#f2b632');
  },
  ancestral_wall: (c) => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
      const x = 8 + i * 12 + (r % 2) * 6;
      poly(c, [x, 56 - r * 10, x + 11, 56 - r * 10, x + 11, 47 - r * 10, x, 47 - r * 10], r % 2 ? '#a8a29e' : '#c2bbb0');
    }
    poly(c, [30, 10, 34, 10, 34, 16, 30, 16], '#b8862f');
    poly(c, [26, 16, 38, 16, 36, 20, 28, 20], '#b8862f');
  },
  chaplain: (c) => {
    soldier(c, 28, 32, '#2b2b33', 'none');
    cross(c, 46, 22, 1.3, '#f2b632');
    poly(c, [20, 30, 36, 30, 34, 40, 22, 40], '#efe8d8', false);
  },
  memorial: (c) => {
    poly(c, [14, 58, 50, 58, 46, 50, 18, 50], '#8d8f97');
    poly(c, [24, 50, 40, 50, 38, 10, 32, 4, 26, 10], '#c2bbb0');
    poly(c, [24, 50, 32, 50, 32, 4, 26, 10], '#d6d0c4', false);
    for (let i = 0; i < 4; i++) line(c, 28, 20 + i * 6, 36, 20 + i * 6, '#8d8f97', 0.9);
    star5(c, 32, 14, 3, '#f2b632');
  },
  standard: (c) => {
    line(c, 18, 60, 18, 6, '#5b3a1e', 2.4);
    poly(c, [18, 8, 54, 12, 48, 24, 54, 36, 18, 32], '#b8312f');
    poly(c, [18, 8, 36, 10, 36, 34, 18, 32], '#d24a44', false);
    star5(c, 32, 21, 6, '#f2b632');
    line(c, 18, 32, 24, 50, '#2f7d32', 1.6);
    line(c, 18, 32, 28, 46, '#f2b632', 1.6);
  },
  trophy_hall: (c) => {
    isoBlock(c, 32, 60, 22, 22, 22, '#a8a29e');
    poly(c, [8, 28, 32, 14, 56, 28, 32, 40], '#7a2e2e');
    for (const [x, col] of [[18, '#2c5aa0'], [32, '#b8312f'], [46, '#2f7d32']] as [number, string][]) {
      line(c, x, 44, x, 26, '#5b3a1e', 1.4);
      poly(c, [x, 26, x + 8, 28, x, 32], col);
    }
    star5(c, 32, 50, 4, '#f2b632');
  },
  hospital_reg: (c) => {
    isoBlock(c, 30, 58, 22, 20, 18, '#efe8d8');
    gableRoof(c, 30, 38, 22, 18, 10, '#7a2e2e');
    cross(c, 22, 46, 1.1);
    flagOn(c, 50, 30, 22, '#efe8d8');
  },
  eternal: (c) => {
    poly(c, [8, 58, 56, 58, 54, 26, 10, 26], '#8d8f97');
    poly(c, [8, 58, 32, 58, 32, 26, 10, 26], '#a3a5ad', false);
    for (const x of [8, 20, 32, 44]) poly(c, [x, 26, x + 8, 26, x + 8, 18, x, 18], '#a3a5ad');
    poly(c, [24, 58, 40, 58, 40, 44, 32, 38, 24, 44], '#3b2a1e');
    gem(c, 32, 12, 6, '#5fd4f0');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      line(c, 32 + Math.cos(a) * 8, 12 + Math.sin(a) * 8, 32 + Math.cos(a) * 12, 12 + Math.sin(a) * 12, '#f7c948', 1.2);
    }
  },
  // pěchota
  grenzer: (c) => {
    for (let i = 0; i < 3; i++) poly(c, [44 + i * 6, 60, 49 + i * 6, 60, 49 + i * 6, 30, 46.5 + i * 6, 24, 44 + i * 6, 30], '#9a6a3a');
    soldier(c, 24, 30, '#5a4a2a', 'cap');
    musketGun(c, 12, 46, 48, 6);
  },
  strelets: (c) => {
    soldier(c, 24, 30, '#a82e2e', 'papakha');
    line(c, 44, 62, 40, 6, '#8a6a43', 2.2);
    c.beginPath();
    c.moveTo(40, 8);
    c.quadraticCurveTo(56, 12, 52, 30);
    c.lineTo(42, 22);
    c.closePath();
    c.fillStyle = '#dfe3e8';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = OUT;
    c.stroke();
  },
  fusilier: (c) => {
    soldier(c, 26, 30, '#1f3f7a', 'shako');
    musketGun(c, 14, 50, 54, 6);
    poly(c, [52, 8, 60, -2, 56, 10], '#e5e8ec');
  },
  voltigeur: (c) => {
    soldier(c, 24, 34, '#2c5aa0', 'shako', 0.85);
    poly(c, [22, 12, 26, 0, 28, 12], '#f2c94c');
    musketGun(c, 10, 40, 60, 28);
    poly(c, [44, 46, 58, 46, 58, 58, 44, 58], '#62c370', false);
    poly(c, [48, 42, 54, 36, 58, 46], '#3fa34d', false);
  },
  recruit: (c) => {
    soldier(c, 28, 30, '#8d8f97', 'cap');
    line(c, 44, 60, 44, 10, '#7a4a25', 2.6);
    gem(c, 50, 50, 5, '#f2c94c');
  },
  carolean: (c) => {
    soldier(c, 26, 30, '#1f4e9a', 'tricorn');
    poly(c, [16, 24, 36, 24, 36, 28, 16, 28], '#f2c94c', false);
    sword(c, 36, 34, 56, 6, 0);
    poly(c, [33, 34, 40, 34, 38, 37, 35, 37], '#b8862f');
  },
  drillmaster: (c) => {
    soldier(c, 24, 30, '#5b3a1e', 'tricorn');
    line(c, 38, 26, 54, 56, '#3b2a1e', 2);
    circle(c, 54, 56, 2.2, '#f2c94c');
    for (let i = 0; i < 3; i++) line(c, 40, 12 + i * 5, 50 + i * 2, 8 + i * 5, '#f2efe6', 1.2);
  },
  veteran_co: (c) => {
    soldier(c, 20, 32, '#3b5a2a', 'bearskin', 0.8);
    soldier(c, 40, 30, '#3b5a2a', 'bearskin', 0.85);
    circle(c, 40, 34, 3.2, '#f2b632');
    poly(c, [38, 26, 42, 26, 41, 31, 39, 31], '#c0392b', false);
  },
  giant: (c) => {
    soldier(c, 30, 32, '#1f3f7a', 'bearskin', 1.15);
    soldier(c, 52, 44, '#1f3f7a', 'tricorn', 0.55);
    musketGun(c, 14, 54, 20, 4);
  },
  barrels_rifled: (c) => {
    for (let i = 0; i < 3; i++) {
      const y = 20 + i * 12;
      poly(c, [8, y, 56, y - 4, 56, y + 2, 8, y + 6], '#5b6470');
      for (let k = 0; k < 6; k++) line(c, 14 + k * 7, y + 5, 18 + k * 7, y - 1, '#9aa3ad', 0.8);
    }
    poly(c, [48, 50, 60, 46, 60, 58, 48, 60], '#7a4a25');
  },
  // jízda
  bargir: (c) => rider(c, '#c27c2a', 'turban', 'lance', '#5a3a22'),
  skull_hussar: (c) => {
    rider(c, '#1c1917', 'shako', 'saber', '#2b2b33');
    skull(c, 30, 0, 0.55);
  },
  sowar: (c) => rider(c, '#f2efe6', 'turban', 'saber', '#efe6d6'),
  uhlan: (c) => {
    rider(c, '#2c5aa0', 'cap', 'lance', '#6b4a2b');
    poly(c, [44, 13, 52, 8, 50, 14], '#f2efe6', false);
  },
  bugle: (c) => {
    c.beginPath();
    c.arc(30, 34, 14, 0, Math.PI * 2);
    c.strokeStyle = OUT;
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = '#e0b030';
    c.lineWidth = 4;
    c.stroke();
    poly(c, [40, 22, 56, 10, 60, 24, 46, 28], '#e0b030');
    poly(c, [8, 44, 18, 40, 16, 46], '#e0b030');
    line(c, 30, 48, 40, 60, '#b8312f', 2);
  },
  powderhorn: (c) => {
    c.beginPath();
    c.moveTo(10, 20);
    c.quadraticCurveTo(30, 18, 52, 44);
    c.lineTo(46, 52);
    c.quadraticCurveTo(26, 34, 10, 30);
    c.closePath();
    c.fillStyle = '#e8dcc0';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = OUT;
    c.stroke();
    poly(c, [8, 18, 14, 18, 14, 32, 8, 32], '#b8862f');
    poly(c, [46, 44, 54, 40, 58, 50, 50, 54], '#b8862f');
    line(c, 12, 18, 48, 6, '#7a4a25', 1.4);
  },
  mysore: (c) => {
    for (let i = 0; i < 3; i++) {
      const y = 18 + i * 12;
      line(c, 10, y + 14, 50, y, '#8a6a43', 1.4);
      poly(c, [40, y + 1, 54, y - 4, 56, y + 1, 44, y + 6], '#4b5059');
      flame(c, 14, y + 18, 0.35);
    }
    circle(c, 58, 18, 2.2, '#f2c94c', false);
  },
  unicorn_gun: (c) => {
    cannonArt(c, 30, true, -0.35);
    poly(c, [44, 20, 60, 6, 48, 24], '#f2efe6');
    line(c, 46, 20, 56, 11, '#d8d2c2', 0.8);
  },
  leathergun: (c) => {
    cannonArt(c, 26, false, -0.2);
    for (let i = 0; i < 4; i++) line(c, 22 + i * 6, 40 - i * 1.2, 23 + i * 6, 30 - i * 1.2, '#7a4a25', 2);
  },
  workshop: (c) => {
    isoBlock(c, 30, 58, 20, 18, 18, '#8d6e4f');
    gableRoof(c, 30, 40, 20, 18, 8, '#5b3a1e');
    poly(c, [40, 30, 46, 27, 46, 8, 40, 11], '#7a2e2e');
    gem(c, 44, 4, 4, 'rgba(160,160,160,0.8)');
    gem(c, 18, 50, 6, '#9aa3ad');
    circle(c, 18, 50, 2.2, '#3b3f45', false);
  },
  ketch: (c) => {
    ship(c, 2, '#6b4a2b', '#efe8d8', 0.9);
    gem(c, 46, 12, 6, '#2b2b33');
    flame(c, 50, 6, 0.35);
  },
  casemate: (c) => {
    poly(c, [6, 58, 58, 58, 58, 18, 6, 18], '#8d8f97');
    for (let r = 0; r < 4; r++) line(c, 6, 28 + r * 10, 58, 28 + r * 10, '#6b6d75', 1);
    poly(c, [20, 34, 44, 34, 44, 50, 20, 50], '#1c1917');
    poly(c, [26, 40, 60, 34, 60, 44, 26, 46], '#4b5059');
  },
  arsenal_royal: (c) => {
    isoBlock(c, 32, 58, 22, 16, 22, '#b9b2a3');
    for (let i = 0; i < 3; i++) poly(c, [12 + i * 14, 52 - i * 2, 22 + i * 14, 50 - i * 2, 22 + i * 14, 46 - i * 2, 12 + i * 14, 48 - i * 2], '#4b5059');
    poly(c, [20, 22, 24, 12, 28, 18, 32, 8, 36, 18, 40, 12, 44, 22], '#f2b632');
  },
  spikes: (c) => {
    for (let i = 0; i < 4; i++) {
      const x = 10 + i * 14;
      line(c, x - 6, 56, x + 6, 24, '#9a6a3a', 2.6);
      line(c, x + 6, 56, x - 6, 24, '#b88350', 2.6);
      poly(c, [x + 4, 26, x + 7, 18, x + 8, 27], '#dfe3e8');
      poly(c, [x - 4, 26, x - 7, 18, x - 8, 27], '#dfe3e8');
    }
    line(c, 4, 40, 60, 40, '#5b3a1e', 2.2);
  },
  blockhouse: (c) => {
    isoBlock(c, 30, 58, 18, 14, 18, '#9a6a3a');
    isoBlock(c, 30, 42, 22, 12, 22, '#b88350');
    for (let i = 0; i < 3; i++) line(c, 12, 44 - i * 4, 30, 52 - i * 4, '#6b4a2b', 0.8);
    flagOn(c, 32, 30, 22, '#c0392b');
  },
  semaphore: (c) => {
    isoBlock(c, 32, 60, 8, 34, 8, '#a8a29e');
    line(c, 32, 26, 32, 4, '#3b2a1e', 2.2);
    line(c, 32, 8, 50, 2, '#3b2a1e', 2.2);
    line(c, 32, 16, 14, 26, '#3b2a1e', 2.2);
    poly(c, [48, 0, 56, -2, 54, 6, 48, 6], '#1c1917');
    poly(c, [10, 24, 18, 22, 18, 30, 12, 30], '#1c1917');
  },
  hospital: (c) => {
    poly(c, [6, 54, 32, 18, 58, 54], '#efe8d8');
    poly(c, [6, 54, 32, 18, 32, 54], '#f8f3e6', false);
    poly(c, [26, 54, 32, 38, 38, 54], '#3b2a1e');
    cross(c, 32, 30, 1);
    line(c, 32, 18, 32, 8, '#5b3a1e', 1.4);
  },
  anvil: (c) => {
    poly(c, [10, 30, 50, 30, 54, 26, 58, 30, 44, 40, 20, 40], '#4b5059');
    poly(c, [22, 40, 42, 40, 46, 54, 18, 54], '#3b3f45');
    musketGun(c, 8, 22, 58, 14);
    line(c, 46, 18, 56, 6, '#7a4a25', 2.4);
    poly(c, [52, 2, 62, 4, 58, 10], '#9aa3ad');
  },
  ironwall: (c) => {
    poly(c, [6, 58, 58, 58, 58, 12, 6, 12], '#5b6470');
    for (let i = 0; i < 3; i++) line(c, 6 + i * 18 + 17, 12, 6 + i * 18 + 17, 58, '#3b3f45', 1.4);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) circle(c, 11 + i * 9, 20 + r * 16, 1.6, '#c9ced6', false);
    poly(c, [6, 12, 58, 12, 54, 6, 10, 6], '#7a828c');
  },
  council: (c) => {
    poly(c, [6, 44, 58, 44, 52, 30, 12, 30], '#7a4a25');
    poly(c, [16, 40, 48, 40, 44, 32, 20, 32], '#f3ead3');
    line(c, 22, 36, 40, 35, '#b8312f', 1);
    line(c, 26, 38, 34, 33, '#2c5aa0', 1);
    for (const x of [12, 52]) {
      poly(c, [x - 2, 30, x + 2, 30, x + 2, 20, x - 2, 20], '#efe8d8');
      flame(c, x, 20, 0.3);
    }
    poly(c, [10, 44, 14, 44, 14, 58, 10, 58], '#5b3a1e');
    poly(c, [50, 44, 54, 44, 54, 58, 50, 58], '#5b3a1e');
  },
  manual: (c) => {
    poly(c, [6, 20, 32, 26, 32, 56, 6, 50], '#2c5aa0');
    poly(c, [58, 20, 32, 26, 32, 56, 58, 50], '#22487f');
    poly(c, [9, 20, 31, 25, 31, 51, 9, 46], '#f3ead3', false);
    poly(c, [55, 20, 33, 25, 33, 51, 55, 46], '#e8dcc0', false);
    for (let i = 0; i < 3; i++) circle(c, 14 + i * 5, 34 + i, 1.8, '#b8312f', false);
    line(c, 38, 36, 50, 30, '#1c1917', 1);
    poly(c, [48, 28, 52, 29, 49, 32], '#1c1917', false);
  },
  jewels: (c) => {
    poly(c, [10, 34, 54, 34, 54, 56, 10, 56], '#5e2121');
    poly(c, [10, 34, 32, 34, 32, 56, 10, 56], '#7a2e2e', false);
    line(c, 10, 34, 54, 34, '#d4a017', 2);
    gem(c, 20, 28, 6, '#e74c3c');
    gem(c, 32, 24, 7, '#5fd4f0');
    gem(c, 44, 28, 6, '#2ecc71');
    gem(c, 28, 32, 4, '#f7c948');
  },
  jolly: (c) => {
    ship(c, 2, '#3b2a1e', '#2b2b33', 1);
    skull(c, 26, 18, 0.6);
  },
  canoe: (c) => {
    poly(c, [4, 44, 60, 44, 52, 52, 12, 52], '#a56f38');
    poly(c, [4, 44, 60, 44, 58, 46, 6, 46], '#c08a54', false);
    poly(c, [0, 54, 64, 54, 64, 60, 0, 60], '#2e86c1', false);
    soldier(c, 30, 26, '#6b4a2b', 'feather', 0.7);
    line(c, 42, 24, 52, 56, '#7a4a25', 2);
  },
  longbow: (c) => {
    bow(c, 18, 4, 30, 60, -22);
    line(c, 10, 34, 58, 30, '#8a6a43', 1.4);
    poly(c, [56, 28, 62, 30, 56, 33], '#4b5059');
    poly(c, [10, 31, 14, 34, 10, 37], '#efe8d8');
  },
  atlatl: (c) => {
    line(c, 8, 52, 30, 36, '#7a4a25', 3.2);
    line(c, 14, 50, 58, 10, '#a56f38', 1.6);
    poly(c, [55, 9, 62, 4, 59, 14], '#2b2b33');
    poly(c, [12, 48, 18, 50, 14, 54], '#c0392b');
    poly(c, [16, 44, 20, 46, 16, 50], '#2e86c1');
  },
  grove: (c) => {
    for (const [x, s] of [[16, 0.8], [32, 1.1], [48, 0.85]] as [number, number][]) {
      poly(c, [x - 2, 58, x + 2, 58, x + 2, 40, x - 2, 40], '#5b3a1e');
      gem(c, x, 34 - s * 6, 12 * s, '#2f7d32');
      gem(c, x - 3, 30 - s * 6, 6 * s, '#62c370');
    }
    for (const [x, y] of [[24, 12], [42, 16], [10, 22]]) circle(c, x, y, 1.6, '#f7f3a1', false);
  },
  potion: (c) => {
    poly(c, [26, 8, 38, 8, 38, 22, 50, 50, 46, 58, 18, 58, 14, 50, 26, 22], '#d8eef5');
    poly(c, [18, 44, 46, 44, 50, 50, 46, 58, 18, 58, 14, 50], '#3fa34d', false);
    poly(c, [24, 4, 40, 4, 40, 10, 24, 10], '#7a4a25');
    circle(c, 26, 50, 2, '#b6f2c0', false);
  },
  macuahuitl: (c) => {
    line(c, 14, 58, 46, 10, '#7a4a25', 4);
    for (let i = 0; i < 5; i++) {
      const t = 0.3 + i * 0.13;
      const x = 14 + (46 - 14) * t;
      const y = 58 + (10 - 58) * t;
      poly(c, [x + 2, y - 1, x + 9, y + 3, x + 3, y + 3], '#1c1917');
      poly(c, [x - 2, y + 1, x - 9, y - 3, x - 3, y - 3], '#1c1917');
    }
  },
  skulls: (c) => {
    line(c, 8, 58, 8, 14, '#5b3a1e', 2.4);
    line(c, 56, 58, 56, 14, '#5b3a1e', 2.4);
    for (const y of [24, 42]) line(c, 6, y, 58, y, '#7a4a25', 1.8);
    for (const y of [24, 42]) for (let i = 0; i < 3; i++) skull(c, 18 + i * 14, y, 0.75);
  },
  cauldron: (c) => {
    flame(c, 24, 60, 0.45);
    flame(c, 40, 60, 0.45);
    poly(c, [10, 30, 54, 30, 50, 50, 14, 50], '#3b3f45');
    poly(c, [10, 30, 54, 30, 54, 34, 10, 34], '#5b6470');
    gem(c, 32, 28, 9, '#c98a3c');
    for (let i = 0; i < 3; i++) line(c, 22 + i * 10, 20, 24 + i * 10, 10, 'rgba(240,240,240,0.8)', 1.2);
  },
  banners: (c) => {
    for (const [x, col] of [[14, '#f2c94c'], [30, '#c0392b'], [46, '#2c5aa0']] as [number, string][]) {
      line(c, x, 60, x, 8, '#5b3a1e', 1.8);
      poly(c, [x, 8, x + 12, 10, x + 12, 30, x, 28], col);
      poly(c, [x + 12, 10, x + 16, 12, x + 12, 16], col, false);
    }
  },
  signal: (c) => {
    soldier(c, 32, 34, '#2c5aa0', 'cap', 0.85);
    line(c, 22, 30, 10, 10, '#5b3a1e', 1.6);
    line(c, 42, 30, 54, 10, '#5b3a1e', 1.6);
    poly(c, [10, 10, 2, 4, 8, 2], '#c0392b');
    poly(c, [10, 10, 2, 4, 2, 12], '#f2c94c');
    poly(c, [54, 10, 62, 4, 56, 2], '#c0392b');
    poly(c, [54, 10, 62, 4, 62, 12], '#f2c94c');
  },
  slitdrum: (c) => {
    poly(c, [6, 30, 58, 26, 58, 46, 6, 50], '#8a5a2b');
    poly(c, [6, 30, 58, 26, 58, 32, 6, 36], '#a56f38', false);
    poly(c, [14, 34, 30, 32, 30, 35, 14, 37], '#1c1917', false);
    poly(c, [34, 32, 50, 30, 50, 33, 34, 35], '#1c1917', false);
    for (const x of [22, 42]) {
      line(c, x, 22, x + 6, 6, '#7a4a25', 1.8);
      gem(c, x + 6, 6, 3, '#3b2a1e');
    }
    poly(c, [10, 50, 14, 50, 14, 58, 10, 58], '#5b3a1e');
    poly(c, [50, 47, 54, 47, 54, 58, 50, 58], '#5b3a1e');
  },
  admiral: (c) => {
    soldier(c, 26, 32, '#1f2f5a', 'tricorn');
    poly(c, [14, 16, 38, 16, 36, 19, 16, 19], '#f2c94c', false);
    poly(c, [16, 26, 22, 26, 22, 30, 16, 30], '#f2c94c', false);
    poly(c, [30, 26, 36, 26, 36, 30, 30, 30], '#f2c94c', false);
    line(c, 38, 30, 60, 22, '#b8862f', 3);
    ship(c, 1, '#6b4a2b', '#efe8d8', 0.35);
  },
  depot: (c) => {
    poly(c, [4, 58, 60, 58, 60, 40, 4, 40], '#a8a29e');
    for (const x of [4, 18, 32, 46]) poly(c, [x, 40, x + 8, 40, x + 8, 34, x, 34], '#c2bbb0');
    isoBlock(c, 24, 38, 10, 12, 10, '#a56f38');
    isoBlock(c, 40, 36, 10, 12, 10, '#8a5a2b');
    gem(c, 32, 14, 6, '#4b5059');
  },
  laurel: (c) => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const a = Math.PI / 2 + s * (0.35 + i * 0.38);
      const x = 32 + Math.cos(a) * 20;
      const y = 30 + Math.sin(a) * 20;
      poly(c, [x, y, x + Math.cos(a - s * 1.2) * 8, y + Math.sin(a - s * 1.2) * 8, x + Math.cos(a - s * 0.4) * 6, y + Math.sin(a - s * 0.4) * 6], i % 2 ? '#3fa34d' : '#62c370');
    }
    sword(c, 32, 58, 32, 6, 0);
    poly(c, [24, 46, 40, 46, 38, 50, 26, 50], '#b8862f');
  },
  buckler: (c) => {
    sword(c, 14, 58, 54, 8, 0);
    gem(c, 28, 34, 17, '#9aa3ad');
    circle(c, 28, 34, 11, '#b8862f', false);
    circle(c, 28, 34, 4, '#dfe3e8');
  },
  armor: (c) => {
    poly(c, [16, 12, 48, 12, 52, 26, 46, 56, 18, 56, 12, 26], '#9aa3ad');
    poly(c, [16, 12, 32, 12, 32, 56, 18, 56, 12, 26], '#c9ced6', false);
    poly(c, [24, 12, 40, 12, 36, 20, 28, 20], '#5b6470');
    line(c, 20, 40, 44, 40, '#5b6470', 1.4);
    for (const x of [22, 42]) circle(c, x, 22, 1.6, '#f2c94c', false);
  },
  baton: (c) => {
    poly(c, [8, 34, 50, 30, 54, 46, 12, 50], '#e8dcc0');
    poly(c, [8, 34, 50, 30, 52, 34, 10, 38], '#f3ead3', false);
    line(c, 16, 44, 46, 36, '#b8312f', 1);
    line(c, 12, 56, 54, 12, '#2c5aa0', 4);
    for (let i = 0; i < 4; i++) star5(c, 18 + i * 10, 50 - i * 10.5, 2.4, '#f2c94c');
  },
  chess: (c) => {
    poly(c, [16, 58, 48, 58, 46, 50, 18, 50], '#2b2b33');
    poly(c, [22, 50, 42, 50, 40, 36, 46, 30, 44, 14, 32, 6, 22, 14, 24, 22, 30, 24, 20, 34], '#3b3f45');
    poly(c, [22, 50, 30, 50, 28, 36, 20, 34, 30, 24, 24, 22, 22, 14, 32, 6, 30, 30], '#5b6470', false);
    circle(c, 34, 14, 1.8, '#f2c94c', false);
  },
  bamboo: (c) => {
    for (let i = 0; i < 7; i++) {
      const x = 8 + i * 7;
      poly(c, [x, 12, x + 6, 12, x + 6, 54, x, 54], i % 2 ? '#d8c08a' : '#e6d09c');
      for (let k = 0; k < 4; k++) line(c, x + 2, 18 + k * 9, x + 4, 18 + k * 9, '#3b2a1e', 1);
    }
    line(c, 6, 20, 58, 20, '#7a4a25', 1);
    line(c, 6, 46, 58, 46, '#7a4a25', 1);
    poly(c, [40, 50, 54, 50, 54, 60, 40, 60], '#c0392b');
  },
  cartridges: (c) => {
    poly(c, [8, 26, 56, 26, 54, 54, 10, 54], '#3b2a1e');
    poly(c, [8, 26, 56, 26, 52, 16, 12, 16], '#5b3a1e');
    for (let i = 0; i < 6; i++) poly(c, [14 + i * 7, 26, 19 + i * 7, 26, 19 + i * 7, 12, 14 + i * 7, 12], '#efe8d8');
    circle(c, 32, 40, 5, '#b8862f');
  },
  watch: (c) => {
    gem(c, 32, 36, 20, '#d4a017');
    circle(c, 32, 36, 15, '#f8f3e6');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(c, 32 + Math.cos(a) * 12, 36 + Math.sin(a) * 12, 32 + Math.cos(a) * 13.5, 36 + Math.sin(a) * 13.5, '#3b2a1e', 0.6);
    }
    line(c, 32, 36, 32, 26, '#1c1917', 1.4);
    line(c, 32, 36, 39, 38, '#1c1917', 1.4);
    circle(c, 32, 12, 4, '#d4a017');
  },
  strongbox: (c) => {
    poly(c, [10, 26, 54, 26, 54, 56, 10, 56], '#5b6470');
    poly(c, [10, 26, 32, 26, 32, 56, 10, 56], '#6b7480', false);
    for (const y of [32, 50]) line(c, 10, y, 54, y, '#3b3f45', 1.6);
    poly(c, [27, 36, 37, 36, 37, 46, 27, 46], '#d4a017');
    circle(c, 32, 40, 1.6, '#1c1917', false);
    coinStack(c, 32, 22, 3);
  },
  tower_clock: (c) => {
    isoBlock(c, 32, 60, 12, 40, 12, '#b9b2a3');
    poly(c, [16, 22, 32, 4, 48, 22], '#7a2e2e');
    circle(c, 32, 30, 8, '#f8f3e6');
    line(c, 32, 30, 32, 24, '#1c1917', 1.2);
    line(c, 32, 30, 36, 31, '#1c1917', 1.2);
  },
};
Object.assign(ARTS, ARTS_EXTRA);

// ---------------------------------------------------------------------------
// Kreslení a cache obrázků
// ---------------------------------------------------------------------------

export function drawArt(c: Ctx, key: string): void {
  if (key.startsWith('flag:')) {
    (FLAGS[key.slice(5)] ?? FLAGS.britain)(c);
    return;
  }
  const f = ARTS[key] ?? UI_ARTS[key];
  if (f) f(c);
  else ARTS.scroll(c);
}

const urlCache = new Map<string, string>();

export function artUrl(key: string, size = 64): string {
  const k = `${key}@${size}`;
  const cached = urlCache.get(k);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const cv = document.createElement('canvas');
  const px = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
  cv.width = px;
  cv.height = px;
  const c = cv.getContext('2d')!;
  c.scale(px / 64, px / 64);
  drawArt(c, key);
  const url = cv.toDataURL('image/png');
  urlCache.set(k, url);
  return url;
}

/** Obrázek pro kreslení na plátno (bitmapa v cache) */
const imgCache = new Map<string, HTMLCanvasElement>();
export function artCanvas(key: string, px = 96): HTMLCanvasElement {
  const k = `${key}@${px}`;
  const cached = imgCache.get(k);
  if (cached) return cached;
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = px;
  const c = cv.getContext('2d')!;
  c.scale(px / 64, px / 64);
  drawArt(c, key);
  imgCache.set(k, cv);
  return cv;
}
