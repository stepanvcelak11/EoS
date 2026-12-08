// Sdílené kreslicí funkce: budovy, jednotky, hvězdy (malířský styl)
import type { BuildingDef } from '../types/game';

export type Ctx = CanvasRenderingContext2D;

export const INK = '#292524';
export const GOLD = '#d97706';

export function shade(hex: string, amt: number): string {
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
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    r = (n >> 16) & 255;
    g = (n >> 8) & 255;
    b = n & 255;
  }
  if (amt >= 0) {
    r = Math.round(r + (255 - r) * amt);
    g = Math.round(g + (255 - g) * amt);
    b = Math.round(b + (255 - b) * amt);
  } else {
    r = Math.round(r * (1 + amt));
    g = Math.round(g * (1 + amt));
    b = Math.round(b * (1 + amt));
  }
  return `rgb(${r},${g},${b})`;
}

export function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

type Shape =
  | 'barracks'
  | 'range'
  | 'stables'
  | 'workshop'
  | 'guild'
  | 'temple'
  | 'smithy'
  | 'alchemy'
  | 'pit'
  | 'stormtower'
  | 'shrine'
  | 'monastery'
  | 'granary'
  | 'market'
  | 'tower'
  | 'bastion'
  | 'hero';

const SHAPES: Record<string, Shape> = {
  spear_barracks: 'barracks',
  archery_range: 'range',
  cavalry_stables: 'stables',
  siege_workshop: 'workshop',
  assassin_guild: 'guild',
  lightning_temple: 'temple',
  blacksmith: 'smithy',
  alchemist_tower: 'alchemy',
  pitch_pit: 'pit',
  storm_tower: 'stormtower',
  echo_shrine: 'shrine',
  monastery: 'monastery',
  granary: 'granary',
  market: 'market',
  watchtower: 'tower',
  stone_bastion: 'bastion',
};

const ROOF: Record<Shape, string> = {
  barracks: '#9a3412',
  range: '#166534',
  stables: '#78350f',
  workshop: '#57534e',
  guild: '#3f3f46',
  temple: '#1e40af',
  smithy: '#44403c',
  alchemy: '#6b21a8',
  pit: '#7c2d12',
  stormtower: '#0e7490',
  shrine: '#a16207',
  monastery: '#b45309',
  granary: '#a16207',
  market: '#b91c1c',
  tower: '#57534e',
  bastion: '#78716c',
  hero: '#7f1d1d',
};

function outline(ctx: Ctx, w = 1.6): void {
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function wall(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, shade(color, 0.12));
  g.addColorStop(1, shade(color, -0.18));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  outline(ctx, 1.3);
}

function gableRoof(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(x - w * 0.08, y);
  ctx.lineTo(x + w / 2, y - h);
  ctx.lineTo(x + w * 1.08, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x, y - h, x + w, y);
  g.addColorStop(0, shade(color, 0.25));
  g.addColorStop(1, shade(color, -0.2));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, 1.4);
  // šindele
  ctx.strokeStyle = hexA('#000000', 0.18);
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 4; i++) {
    const yy = y - (h * i) / 4;
    const half = (w * 1.16 * (4 - i)) / 8;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - half, yy);
    ctx.lineTo(x + w / 2 + half, yy);
    ctx.stroke();
  }
}

function coneRoof(ctx: Ctx, cx: number, y: number, r: number, h: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.15, y);
  ctx.lineTo(cx, y - h);
  ctx.lineTo(cx + r * 1.15, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - r, y, cx + r, y);
  g.addColorStop(0, shade(color, 0.25));
  g.addColorStop(1, shade(color, -0.25));
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, 1.4);
}

export function banner(ctx: Ctx, x: number, y: number, h: number, color: string, t: number): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  const wave = Math.sin(t * 4 + x) * 2;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + h * 0.3, y - h + wave, x + h * 0.55, y - h + 3 + wave);
  ctx.lineTo(x + h * 0.5, y - h * 0.62 + wave);
  ctx.quadraticCurveTo(x + h * 0.25, y - h * 0.62 - wave, x, y - h * 0.6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.stroke();
}

function crenels(ctx: Ctx, x: number, y: number, w: number, n: number, color: string): void {
  const cw = w / (n * 2 - 1);
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.rect(x + i * cw * 2, y - cw, cw, cw);
    ctx.fillStyle = color;
    ctx.fill();
    outline(ctx, 1);
  }
}

/** Nakreslí budovu se středem základny v (x, y). s = měřítko (~ 1 = 40px široká) */
export function drawBuilding(ctx: Ctx, def: BuildingDef, x: number, y: number, s: number, nationColor: string, t: number, heroColor?: string): void {
  const shape: Shape = def.isHero ? 'hero' : SHAPES[def.id] ?? 'barracks';
  const roof = ROOF[shape];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // stín
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(3, 2, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const stone = '#d6cbb5';
  const wood = '#a87b4f';
  switch (shape) {
    case 'barracks':
      wall(ctx, -18, -18, 36, 18, wood);
      gableRoof(ctx, -18, -18, 36, 14, roof);
      ctx.fillStyle = INK;
      ctx.fillRect(-4, -10, 8, 10);
      banner(ctx, 14, -18, 20, nationColor, t);
      // kopí u zdi
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-15 + i * 3, 0);
        ctx.lineTo(-13 + i * 3, -24);
        ctx.stroke();
      }
      break;
    case 'range':
      wall(ctx, -17, -14, 34, 14, wood);
      gableRoof(ctx, -17, -14, 34, 10, roof);
      // terč
      ctx.beginPath();
      ctx.arc(20, -8, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      outline(ctx, 1);
      ctx.beginPath();
      ctx.arc(20, -8, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      banner(ctx, -14, -14, 18, nationColor, t);
      break;
    case 'stables':
      wall(ctx, -22, -14, 44, 14, wood);
      gableRoof(ctx, -22, -14, 44, 9, roof);
      ctx.fillStyle = '#44403c';
      for (let i = 0; i < 3; i++) ctx.fillRect(-16 + i * 12, -10, 7, 10);
      banner(ctx, 18, -14, 18, nationColor, t);
      break;
    case 'workshop':
      wall(ctx, -18, -14, 30, 14, '#8b7355');
      gableRoof(ctx, -18, -14, 30, 9, roof);
      // rameno katapultu
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, -2);
      ctx.lineTo(24, -22 + Math.sin(t * 2) * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, -23 + Math.sin(t * 2) * 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#78716c';
      ctx.fill();
      outline(ctx, 1);
      banner(ctx, -15, -14, 16, nationColor, t);
      break;
    case 'guild':
      wall(ctx, -14, -22, 28, 22, '#52525b');
      gableRoof(ctx, -14, -22, 28, 14, roof);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-3, -15, 6, 5);
      // dýka
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(8, -4);
      ctx.stroke();
      banner(ctx, 12, -22, 16, nationColor, t);
      break;
    case 'temple':
      wall(ctx, -18, -16, 36, 16, '#e7e5e4');
      ctx.fillStyle = '#f5f5f4';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-15 + i * 9, -16, 4, 16);
      }
      ctx.beginPath();
      ctx.moveTo(-21, -16);
      ctx.lineTo(0, -28);
      ctx.lineTo(21, -16);
      ctx.closePath();
      ctx.fillStyle = roof;
      ctx.fill();
      outline(ctx);
      // blesk
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, -38);
      ctx.lineTo(-3, -31);
      ctx.lineTo(2, -31);
      ctx.lineTo(-2, -24);
      ctx.stroke();
      break;
    case 'smithy':
      wall(ctx, -16, -14, 32, 14, stone);
      gableRoof(ctx, -16, -14, 32, 9, roof);
      // komín a kouř
      ctx.fillStyle = '#57534e';
      ctx.fillRect(8, -28, 6, 14);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(8, -28, 6, 14);
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.6 + i / 3) % 1;
        ctx.fillStyle = `rgba(120,113,108,${0.45 * (1 - k)})`;
        ctx.beginPath();
        ctx.arc(11 + k * 6, -30 - k * 18, 3 + k * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-10, -8, 6, 5);
      break;
    case 'alchemy':
      wall(ctx, -9, -28, 18, 28, '#a8a29e');
      coneRoof(ctx, 0, -28, 9, 16, roof);
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(0, -16, 3, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.5 + i / 2) % 1;
        ctx.fillStyle = `rgba(168,85,247,${0.6 * (1 - k)})`;
        ctx.beginPath();
        ctx.arc(0, -46 - k * 14, 2 + k * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'pit':
      ctx.beginPath();
      ctx.ellipse(0, -4, 20, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#292524';
      ctx.fill();
      outline(ctx);
      ctx.beginPath();
      ctx.ellipse(0, -4, 15, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#7c2d12';
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const k = (t * 1.2 + i / 4) % 1;
        ctx.fillStyle = `rgba(251,146,60,${0.9 * (1 - k)})`;
        ctx.beginPath();
        ctx.moveTo(-10 + i * 7, -4);
        ctx.quadraticCurveTo(-12 + i * 7, -10 - k * 10, -8 + i * 7, -18 - k * 12);
        ctx.quadraticCurveTo(-5 + i * 7, -10, -6 + i * 7, -4);
        ctx.fill();
      }
      break;
    case 'stormtower':
      wall(ctx, -8, -32, 16, 32, '#94a3b8');
      coneRoof(ctx, 0, -32, 8, 12, roof);
      ctx.strokeStyle = `rgba(125,211,252,${0.5 + 0.5 * Math.sin(t * 8)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -46);
      ctx.lineTo(-5, -52);
      ctx.lineTo(3, -55);
      ctx.lineTo(-2, -62);
      ctx.stroke();
      break;
    case 'shrine': {
      ctx.beginPath();
      ctx.arc(0, -12, 14, Math.PI, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      outline(ctx);
      ctx.beginPath();
      ctx.arc(0, -12, 14, Math.PI, 0);
      ctx.fillStyle = shade(roof, 0.1);
      ctx.fill();
      outline(ctx);
      const pulse = (t * 0.8) % 1;
      ctx.strokeStyle = `rgba(250,204,21,${0.7 * (1 - pulse)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -12, 16 + pulse * 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.quadraticCurveTo(0, -20, 4, -8);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'monastery':
      wall(ctx, -20, -14, 28, 14, stone);
      gableRoof(ctx, -20, -14, 28, 9, roof);
      wall(ctx, 8, -30, 10, 30, stone);
      coneRoof(ctx, 13, -30, 5, 10, roof);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(13, -46);
      ctx.lineTo(13, -38);
      ctx.moveTo(10, -43);
      ctx.lineTo(16, -43);
      ctx.stroke();
      break;
    case 'granary':
      ctx.beginPath();
      ctx.ellipse(0, -12, 14, 14, 0, Math.PI, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fillStyle = '#d4a373';
      ctx.fill();
      outline(ctx);
      coneRoof(ctx, 0, -18, 14, 12, roof);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(18, -3, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      outline(ctx, 1);
      break;
    case 'market': {
      ctx.fillStyle = '#a87b4f';
      ctx.fillRect(-18, -14, 3, 14);
      ctx.fillRect(15, -14, 3, 14);
      ctx.beginPath();
      ctx.moveTo(-22, -12);
      ctx.lineTo(0, -26);
      ctx.lineTo(22, -12);
      ctx.closePath();
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = roof;
      for (let i = -22; i < 22; i += 8) ctx.fillRect(i, -26, 4, 16);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-22, -12);
      ctx.lineTo(0, -26);
      ctx.lineTo(22, -12);
      ctx.closePath();
      outline(ctx);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-6, -4, 3, 0, Math.PI * 2);
      ctx.arc(2, -3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(6, -8, 8, 8);
      break;
    }
    case 'tower':
      wall(ctx, -9, -36, 18, 36, stone);
      crenels(ctx, -11, -36, 22, 3, stone);
      ctx.fillStyle = INK;
      ctx.fillRect(-2, -26, 4, 7);
      banner(ctx, 0, -40, 14, nationColor, t);
      break;
    case 'bastion':
      wall(ctx, -24, -18, 48, 18, '#a8a29e');
      crenels(ctx, -24, -18, 48, 5, '#a8a29e');
      ctx.strokeStyle = hexA('#000000', 0.2);
      ctx.lineWidth = 0.8;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(-24, -6 * r - 6);
        ctx.lineTo(24, -6 * r - 6);
        ctx.stroke();
      }
      break;
    case 'hero': {
      const hc = heroColor ?? nationColor;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(0, -30);
      ctx.lineTo(22, 0);
      ctx.closePath();
      const g = ctx.createLinearGradient(-20, -30, 20, 0);
      g.addColorStop(0, shade(hc, 0.35));
      g.addColorStop(1, shade(hc, -0.25));
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(0, -14);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fillStyle = INK;
      ctx.fill();
      banner(ctx, 0, -30, 16, '#facc15', t);
      break;
    }
  }
  ctx.restore();
}

export function drawStars(ctx: Ctx, x: number, y: number, tier: number, t: number, size = 9): void {
  if (tier <= 0) return;
  ctx.save();
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const str = '★'.repeat(tier);
  const glow = tier >= 2 ? 6 + Math.sin(t * 4) * 3 : 0;
  ctx.shadowColor = tier === 3 ? '#fde047' : '#fbbf24';
  ctx.shadowBlur = glow;
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = tier === 3 ? '#fde047' : tier === 2 ? '#fbbf24' : '#fef3c7';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawTree(ctx: Ctx, x: number, y: number, s: number, t: number, hue = 0): void {
  const sway = Math.sin(t * 1.3 + x * 0.05) * 1.2 * s;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x + 3 * s, y + 1, 9 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(x - 1.5 * s, y - 8 * s, 3 * s, 8 * s);
  const greens = hue === 0 ? ['#14532d', '#166534', '#15803d', '#4d7c0f'] : ['#365314', '#3f6212', '#4d7c0f', '#65a30d'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.arc(x + sway * (i / 2) + (i - 1) * 3 * s, y - 12 * s - i * 3 * s, (8 - i * 1.5) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,242,100,0.25)';
  ctx.beginPath();
  ctx.arc(x + sway - 2 * s, y - 17 * s, 3 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCastle(ctx: Ctx, x: number, y: number, s: number, color: string, t: number, hpFrac = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(4, 4, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  const stone = hpFrac < 0.3 ? '#a8a29e' : '#d6cbb5';
  wall(ctx, -34, -30, 68, 30, stone);
  crenels(ctx, -34, -30, 68, 7, stone);
  wall(ctx, -44, -46, 18, 46, stone);
  crenels(ctx, -46, -46, 22, 3, stone);
  wall(ctx, 26, -46, 18, 46, stone);
  crenels(ctx, 24, -46, 22, 3, stone);
  wall(ctx, -12, -58, 24, 58, shade(stone, -0.05));
  coneRoof(ctx, 0, -58, 12, 20, color);
  coneRoof(ctx, -35, -46, 9, 14, color);
  coneRoof(ctx, 35, -46, 9, 14, color);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(-7, -12);
  ctx.quadraticCurveTo(0, -20, 7, -12);
  ctx.lineTo(7, 0);
  ctx.fill();
  banner(ctx, 0, -78, 18, color, t);
  if (hpFrac < 0.6) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.5 + i / 3) % 1;
      ctx.fillStyle = `rgba(68,64,60,${0.5 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(-20 + i * 18, -40 - k * 40, 5 + k * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
