// Izometrická nízkopolygonová krajina se dvěma pevnostmi: projektily, jízda, štíty, oheň, jed
import { ITEM_MAP } from '../data/items';
import type { Combat, CombatEvent, LiveItem } from '../engine/combat';
import { Rng } from '../utils/rng';
import { artCanvas, shade, type Ctx } from './art';

const TW = 64;
const TH = 24; // nižší úhel kamery – pohled více ze strany
const EH = 9; // výška jednoho výškového stupně
const GW = 16;
const GH = 11;
export const SCENE_W = (GW + GH) * (TW / 2) + 40;
export const SCENE_H = (GW + GH) * (TH / 2) + 150;
const OX = GH * (TW / 2) + 20;
const OY = 110;

type Kind = 'GRASS' | 'FOREST' | 'WATER' | 'ROCK' | 'ROAD' | 'FIELD' | 'SAND';
interface Tile {
  gx: number;
  gy: number;
  elev: number;
  kind: Kind;
  v: number;
  trees: number;
}

export function iso(gx: number, gy: number, elev = 0): { x: number; y: number } {
  return { x: OX + (gx - gy) * (TW / 2), y: OY + (gx + gy) * (TH / 2) - elev * EH };
}

function noise2(rng: Rng): (x: number, y: number) => number {
  const g: number[] = [];
  for (let i = 0; i < 400; i++) g.push(rng.next());
  const at = (i: number, j: number) => g[((((i + 40) % 20) + 20) % 20) + ((((j + 40) % 20) + 20) % 20) * 20];
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const tx = sm(x - i);
    const ty = sm(y - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * tx;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * tx;
    return a + (b - a) * ty;
  };
}

// pozice pevností v mřížce
const LAYOUTS = {
  landscape: [
    [3.2, 7.2],
    [12.6, 3.0],
  ],
  portrait: [
    [11.6, 9.0],
    [4.0, 2.6],
  ],
} as const;
export type BattleLayout = keyof typeof LAYOUTS;
let LAYOUT: BattleLayout = 'landscape';
let FORT_POS: [number, number][] = LAYOUTS.landscape.map((p) => [...p] as [number, number]);

export function setBattleLayout(l: BattleLayout): void {
  LAYOUT = l;
  FORT_POS = LAYOUTS[l].map((p) => [...p] as [number, number]);
}

function genTerrain(seed: number): Tile[] {
  const rng = new Rng(seed);
  const n1 = noise2(rng);
  const n2 = noise2(rng);
  const riverOff = rng.next() * 6;
  const tiles: Tile[] = [];
  for (let gy = 0; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      // vzdálenost od úhlopříčky mezi pevnostmi (řeka teče "napříč" bojištěm)
      const sx =
        LAYOUT === 'landscape'
          ? gx - gy * (GW / GH) * 0.62 - 4.4 + Math.sin(gy * 0.8 + riverOff) * 0.9
          : (gx + gy - 13.6) * 0.72 + Math.sin((gx - gy) * 0.7 + riverOff) * 0.9;
      const d = Math.abs(sx);
      let h = 0.6 + Math.min(d, 4) * 0.35 + (n1(gx / 3, gy / 3) - 0.5) * 2.2;
      const edge = Math.min(gx, gy, GW - 1 - gx, GH - 1 - gy);
      if (edge === 0) h += 0.7;
      let kind: Kind = 'GRASS';
      let elev = Math.max(1, Math.min(3, Math.floor(h)));
      if (d < 0.75) {
        kind = 'WATER';
        elev = 0;
      } else if (d < 1.3) {
        kind = 'SAND';
        elev = 1;
      }
      // rovina u pevností
      for (const [fx, fy] of FORT_POS) {
        const fd = Math.hypot(gx - fx, gy - fy);
        if (fd < 2.6) {
          elev = 2;
          if (kind !== 'WATER') kind = 'GRASS';
        }
      }
      if (kind === 'GRASS' && n2(gx / 2.5, gy / 2.5) > 0.6) kind = 'FOREST';
      if (kind === 'GRASS' && elev >= 3 && n2(gx / 2, gy / 2 + 7) > 0.55) kind = 'ROCK';
      if (kind === 'GRASS' && rng.next() < 0.1) kind = 'FIELD';
      tiles.push({ gx, gy, elev, kind, v: rng.next(), trees: 1 + Math.floor(rng.next() * 3) });
    }
  }
  const at = (x: number, y: number) => tiles[y * GW + x];
  // vyhlazení výšek
  for (let pass = 0; pass < 3; pass++) {
    for (const t of tiles) {
      if (t.kind === 'WATER') continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nb = tiles[(t.gy + dy) * GW + t.gx + dx];
        if (t.gx + dx < 0 || t.gx + dx >= GW || t.gy + dy < 0 || t.gy + dy >= GH || !nb) continue;
        if (nb.kind !== 'WATER' && t.elev - nb.elev > 1) t.elev = nb.elev + 1;
      }
    }
  }
  // cesta mezi pevnostmi (přímka po mřížce) s mostem
  let [x, y] = [Math.round(FORT_POS[0][0]), Math.round(FORT_POS[0][1])];
  const [tx, ty] = [Math.round(FORT_POS[1][0]), Math.round(FORT_POS[1][1])];
  let guard = 0;
  while ((x !== tx || y !== ty) && guard++ < 60) {
    if (Math.abs(tx - x) > Math.abs(ty - y)) x += Math.sign(tx - x);
    else y += Math.sign(ty - y);
    const t = at(x, y);
    if (t.kind !== 'WATER') {
      t.kind = 'ROAD';
    } else t.kind = 'WATER';
    (t as Tile & { road?: boolean }).road = true;
  }
  return tiles;
}

// ---------------------------------------------------------------------------
// Kreslení dlaždic a dekorací
// ---------------------------------------------------------------------------

const TOP: Record<Kind, string> = {
  GRASS: '#7cc348',
  FOREST: '#5fae3e',
  WATER: '#47a7e0',
  ROCK: '#9a9a8e',
  ROAD: '#c9a46a',
  FIELD: '#d8c45a',
  SAND: '#e4d08e',
};

function poly(c: Ctx, pts: number[], fill: string): void {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function tileColor(t: Tile): string {
  const base = TOP[t.kind];
  const jitter = (t.v - 0.5) * 0.08 + (t.elev - 1.5) * 0.04;
  return shade(base, jitter);
}

function drawTile(c: Ctx, t: Tile): void {
  const p = iso(t.gx, t.gy, t.elev);
  const hw = TW / 2;
  const hh = TH / 2;
  const depth = (t.elev + 1) * EH + 8;
  const top = tileColor(t);
  const soil = t.kind === 'WATER' ? '#2f7fb0' : t.kind === 'ROCK' ? '#6f6b62' : '#9a6b3e';
  // boční stěny
  poly(c, [p.x - hw, p.y, p.x, p.y + hh, p.x, p.y + hh + depth, p.x - hw, p.y + depth], shade(soil, 0.05));
  poly(c, [p.x, p.y + hh, p.x + hw, p.y, p.x + hw, p.y + depth, p.x, p.y + hh + depth], shade(soil, -0.25));
  if (t.kind !== 'WATER' && t.kind !== 'ROCK') {
    // tenký pruh trávy na hraně
    poly(c, [p.x - hw, p.y, p.x, p.y + hh, p.x, p.y + hh + 4, p.x - hw, p.y + 4], shade(top, -0.18));
    poly(c, [p.x, p.y + hh, p.x + hw, p.y, p.x + hw, p.y + 4, p.x, p.y + hh + 4], shade(top, -0.32));
  }
  // horní plocha – dvě fazety pro nízkopolygonový vzhled
  poly(c, [p.x - hw, p.y, p.x, p.y - hh, p.x, p.y + hh], shade(top, 0.05));
  poly(c, [p.x, p.y - hh, p.x + hw, p.y, p.x, p.y + hh], shade(top, -0.04));
  if (t.kind === 'FIELD') {
    c.strokeStyle = shade(top, -0.2);
    c.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      const k = i / 4;
      c.beginPath();
      c.moveTo(p.x - hw + hw * k, p.y - hh * k);
      c.lineTo(p.x + hw * k, p.y + hh - hh * k);
      c.stroke();
    }
  }
  if (t.kind === 'ROAD') {
    poly(c, [p.x - hw * 0.5, p.y, p.x, p.y - hh * 0.5, p.x + hw * 0.5, p.y, p.x, p.y + hh * 0.5], shade(top, -0.08));
  }
}

function pine(c: Ctx, x: number, y: number, s: number, col: string): void {
  poly(c, [x - 1.5 * s, y, x + 1.5 * s, y, x + 1.5 * s, y - 5 * s, x - 1.5 * s, y - 5 * s], '#6b4423');
  for (let i = 0; i < 3; i++) {
    const by = y - 4 * s - i * 6 * s;
    const w = (9 - i * 2.2) * s;
    const h = 10 * s;
    poly(c, [x - w, by, x, by - h, x, by + 2 * s], shade(col, 0.12 - i * 0.02));
    poly(c, [x, by - h, x + w, by, x, by + 2 * s], shade(col, -0.2 - i * 0.02));
  }
}

function roundTree(c: Ctx, x: number, y: number, s: number, col: string): void {
  poly(c, [x - 1.5 * s, y, x + 1.5 * s, y, x + 1.5 * s, y - 7 * s, x - 1.5 * s, y - 7 * s], '#6b4423');
  const cy = y - 13 * s;
  const r = 8 * s;
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    pts.push(x + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  poly(c, pts, col);
  poly(c, [pts[6], pts[7], pts[8], pts[9], x, cy], shade(col, 0.2));
  poly(c, [pts[0], pts[1], pts[10], pts[11], x, cy], shade(col, -0.22));
  poly(c, [pts[10], pts[11], pts[2], pts[3], x, cy], shade(col, -0.1));
}

function rock(c: Ctx, x: number, y: number, s: number): void {
  poly(c, [x - 14 * s, y, x - 8 * s, y - 16 * s, x + 2 * s, y - 24 * s, x + 12 * s, y - 12 * s, x + 14 * s, y], '#8d8a80');
  poly(c, [x - 14 * s, y, x - 8 * s, y - 16 * s, x + 2 * s, y - 24 * s, x, y], '#aaa79d');
  poly(c, [x + 2 * s, y - 24 * s, x - 3 * s, y - 18 * s, x + 4 * s, y - 16 * s, x + 7 * s, y - 18 * s], '#f4f6f8');
}

function drawDecor(c: Ctx, t: Tile): void {
  const p = iso(t.gx, t.gy, t.elev);
  if (t.kind === 'FOREST') {
    const offs: [number, number][] = [[-10, -2], [8, -4], [0, 6], [-4, -8]];
    for (let i = 0; i < t.trees + 1; i++) {
      const [ox, oy] = offs[i % offs.length];
      if ((t.v * 10 + i) % 3 < 1.5) pine(c, p.x + ox, p.y + oy, 0.95, '#3d8b37');
      else roundTree(c, p.x + ox, p.y + oy, 0.9, '#5aa63a');
    }
  } else if (t.kind === 'ROCK') {
    rock(c, p.x, p.y + 4, 1);
  } else if (t.kind === 'GRASS' && t.v > 0.86) {
    roundTree(c, p.x + (t.v - 0.9) * 60, p.y, 0.75, '#6cbf45');
  }
}

// ---------------------------------------------------------------------------
// Pevnost
// ---------------------------------------------------------------------------

function box(c: Ctx, x: number, y: number, w: number, d: number, h: number, col: string): void {
  // x,y = střed základny; w podél osy gx, d podél osy gy (v dlaždicích)
  const ax = { x: (TW / 2) * w * 0.5, y: (TH / 2) * w * 0.5 };
  const ay = { x: -(TW / 2) * d * 0.5, y: (TH / 2) * d * 0.5 };
  const N = [x - ax.x - ay.x, y - ax.y - ay.y];
  const E = [x + ax.x - ay.x, y + ax.y - ay.y];
  const S = [x + ax.x + ay.x, y + ax.y + ay.y];
  const W = [x - ax.x + ay.x, y - ax.y + ay.y];
  poly(c, [W[0], W[1], S[0], S[1], S[0], S[1] - h, W[0], W[1] - h], shade(col, 0.08));
  poly(c, [S[0], S[1], E[0], E[1], E[0], E[1] - h, S[0], S[1] - h], shade(col, -0.25));
  poly(c, [N[0], N[1] - h, E[0], E[1] - h, S[0], S[1] - h, W[0], W[1] - h], shade(col, 0.22));
}

function pyramid(c: Ctx, x: number, y: number, w: number, h: number, rh: number, col: string): void {
  const ax = { x: (TW / 2) * w * 0.5, y: (TH / 2) * w * 0.5 };
  const ay = { x: -(TW / 2) * w * 0.5, y: (TH / 2) * w * 0.5 };
  const N = [x - ax.x - ay.x, y - ax.y - ay.y - h];
  const E = [x + ax.x - ay.x, y + ax.y - ay.y - h];
  const S = [x + ax.x + ay.x, y + ax.y + ay.y - h];
  const W = [x - ax.x + ay.x, y - ax.y + ay.y - h];
  const A = [x, y - h - rh];
  poly(c, [N[0], N[1], E[0], E[1], A[0], A[1]], shade(col, -0.05));
  poly(c, [N[0], N[1], W[0], W[1], A[0], A[1]], shade(col, 0.15));
  poly(c, [W[0], W[1], S[0], S[1], A[0], A[1]], shade(col, 0.05));
  poly(c, [S[0], S[1], E[0], E[1], A[0], A[1]], shade(col, -0.3));
}

function tower(c: Ctx, x: number, y: number, h: number, col: string, roof: string): void {
  box(c, x, y, 0.42, 0.42, h, col);
  // cimbuří
  for (const [dx, dy] of [[-6, -h - 2], [6, -h - 2], [0, -h + 1], [0, -h - 5]]) box(c, x + dx, y + dy + h, 0.1, 0.1, h + 5, shade(col, 0.05));
  pyramid(c, x, y, 0.5, h + 4, 16, roof);
}

function flag(c: Ctx, x: number, y: number, h: number, col: string, t: number): void {
  c.strokeStyle = '#3b2a1e';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - h);
  c.stroke();
  const w = Math.sin(t * 4 + x) * 2;
  poly(c, [x, y - h, x + 14, y - h + 3 + w, x + 12, y - h + 7, x, y - h + 9], col);
}

export function drawFort(c: Ctx, side: 0 | 1, color: string, t: number, hpFrac: number): void {
  const [gx, gy] = FORT_POS[side];
  const p = iso(gx, gy, 2);
  const stone = '#cfc6b3';
  const darkStone = '#a99f8b';
  // hradby (4 strany kolem středu)
  const ring = 1.15;
  const wallH = 16;
  const back: [number, number][] = [
    [-ring, -ring],
    [ring, -ring],
  ];
  // zadní věže
  for (const [dx, dy] of back) {
    const q = iso(gx + dx, gy + dy, 2);
    tower(c, q.x, q.y, 30, darkStone, color);
  }
  // zadní zdi
  box(c, iso(gx, gy - ring, 2).x, iso(gx, gy - ring, 2).y, 2.1, 0.22, wallH, darkStone);
  box(c, iso(gx - ring, gy, 2).x, iso(gx - ring, gy, 2).y, 0.22, 2.1, wallH, darkStone);
  // nádvoří a domy
  box(c, iso(gx + 0.45, gy - 0.4, 2).x, iso(gx + 0.45, gy - 0.4, 2).y, 0.55, 0.45, 12, '#e6dccb');
  pyramid(c, iso(gx + 0.45, gy - 0.4, 2).x, iso(gx + 0.45, gy - 0.4, 2).y, 0.62, 12, 10, shade(color, -0.1));
  box(c, iso(gx - 0.45, gy + 0.45, 2).x, iso(gx - 0.45, gy + 0.45, 2).y, 0.5, 0.5, 10, '#e6dccb');
  pyramid(c, iso(gx - 0.45, gy + 0.45, 2).x, iso(gx - 0.45, gy + 0.45, 2).y, 0.58, 10, 9, '#b5562f');
  // hlavní věž (donjon)
  box(c, p.x, p.y, 0.8, 0.8, 44 * Math.max(0.55, hpFrac) + 8, stone);
  const kh = 44 * Math.max(0.55, hpFrac) + 8;
  for (const [dx, dy] of [[-10, -4], [10, -4], [0, 2], [0, -10]]) box(c, p.x + dx, p.y + dy, 0.14, 0.14, kh + 6, stone);
  pyramid(c, p.x, p.y, 0.86, kh + 4, 22, color);
  flag(c, p.x, p.y - kh - 24, 18, color, t);
  // přední zdi
  box(c, iso(gx + ring, gy, 2).x, iso(gx + ring, gy, 2).y, 0.22, 2.1, wallH, stone);
  box(c, iso(gx, gy + ring, 2).x, iso(gx, gy + ring, 2).y, 2.1, 0.22, wallH, stone);
  // brána
  const gate = iso(gx + (side === 0 ? ring : 0), gy + (side === 0 ? 0 : ring), 2);
  poly(c, [gate.x - 5, gate.y + 1, gate.x + 5, gate.y - 4, gate.x + 5, gate.y - 14, gate.x - 5, gate.y - 9], '#4a3420');
  // přední věže
  for (const [dx, dy] of [[-ring, ring], [ring, ring], [ring, -ring]] as [number, number][]) {
    const q = iso(gx + dx, gy + dy, 2);
    tower(c, q.x, q.y, 30, stone, color);
  }
  if (hpFrac < 0.6) {
    // kouř z poškozené pevnosti
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.35 + i / 4) % 1;
      c.fillStyle = `rgba(60,55,50,${0.45 * (1 - k)})`;
      c.beginPath();
      c.arc(p.x - 10 + i * 6 + k * 14, p.y - 40 - k * 50, 6 + k * 12, 0, Math.PI * 2);
      c.fill();
    }
  }
}

/** Pozice předmětu na pevnosti (ikona posádky) */
export function emplacement(side: 0 | 1, idx: number): { x: number; y: number } {
  const [gx, gy] = FORT_POS[side];
  const floor = Math.floor(idx / 4);
  const col = idx % 4;
  // přední hradby – podél strany obrácené k nepříteli
  const along = (col - 1.5) * 0.68;
  const out = 1.15 + 0.12;
  let g: [number, number];
  if (side === 0) g = [gx + out - floor * 0.55, gy + along];
  else g = [gx + along, gy + out - floor * 0.55];
  const p = iso(g[0], g[1], 2);
  return { x: p.x, y: p.y - 18 - floor * 14 };
}

/** Výřez kamery – oblast mezi oběma pevnostmi */
export function battleFocus(): { x: number; y: number; w: number; h: number } {
  const a = fortCenter(0);
  const b = fortCenter(1);
  const x0 = Math.min(a.x, b.x) - 115;
  const x1 = Math.max(a.x, b.x) + 115;
  const y0 = Math.min(a.y, b.y) - 112;
  const y1 = Math.max(a.y, b.y) + 85;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function fortCenter(side: 0 | 1): { x: number; y: number } {
  const [gx, gy] = FORT_POS[side];
  const p = iso(gx, gy, 2);
  return { x: p.x, y: p.y - 26 };
}

// ---------------------------------------------------------------------------
// Efekty
// ---------------------------------------------------------------------------

interface Fx {
  kind: 'BALL' | 'BULLET' | 'ARROW' | 'RIDER' | 'POISON' | 'FIRE' | 'SHIELD' | 'HEAL' | 'BOOM' | 'SMOKE' | 'TEXT' | 'SPARK';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t0: number;
  dur: number;
  color: string;
  text?: string;
  size?: number;
  art?: string;
  arc?: number;
}

type FieldKind = 'INF' | 'CAV' | 'ART' | 'SHIP';
function fieldKind(it: LiveItem): FieldKind | null {
  const t = it.eff.def.tags;
  if (t.includes('NAVAL') && it.eff.def.cooldown) return 'SHIP';
  if (t.includes('ARTILLERY') && it.eff.def.cooldown && !t.includes('FORT')) return 'ART';
  if (t.includes('CAVALRY')) return 'CAV';
  if ((t.includes('INFANTRY') || t.includes('MYSTIC')) && it.eff.def.cooldown) return 'INF';
  return null;
}

export class BattleScene {
  private terrain: HTMLCanvasElement | null = null;
  private terrainScale = 0;
  private tiles: Tile[];
  private fx: Fx[] = [];
  private seen = 0;
  private seenTicks = 0;
  private now = 0;
  private emplacementFlash = new Map<string, number>();
  private unitPos = new Map<string, { x: number; y: number; kind: FieldKind | null; n: number }>();
  private layoutDone = false;
  private water: Tile[];

  constructor(
    seed: number,
    private colors: [string, string],
    layout: BattleLayout = 'landscape',
  ) {
    setBattleLayout(layout);
    this.tiles = genTerrain(seed);
    this.water = this.tiles.filter((t) => t.kind === 'WATER');
  }

  private buildTerrain(scale: number): void {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(SCENE_W * scale);
    cv.height = Math.ceil(SCENE_H * scale);
    const c = cv.getContext('2d')!;
    c.scale(scale, scale);
    const order = [...this.tiles].sort((a, b) => a.gx + a.gy - (b.gx + b.gy) || a.gx - b.gx);
    for (const t of order) {
      drawTile(c, t);
      drawDecor(c, t);
    }
    this.terrain = cv;
    this.terrainScale = scale;
  }

  /** Zpracuje nové události boje a vytvoří vizuální efekty */
  private ingest(cb: Combat): void {
    const evs = cb.events;
    for (; this.seen < evs.length; this.seen++) this.spawn(evs[this.seen]);
    const ticks = cb.ticks;
    for (; this.seenTicks < ticks.length; this.seenTicks++) {
      const tk = ticks[this.seenTicks];
      const c = fortCenter(tk.side);
      const col = tk.kind === 'BURN' ? '#ff8a3d' : tk.kind === 'POISON' ? '#8ee05a' : tk.kind === 'REGEN' ? '#6fffa0' : '#ff5a5a';
      const sign = tk.kind === 'REGEN' ? '+' : '−';
      this.fx.push({ kind: 'TEXT', x0: c.x + (Math.random() - 0.5) * 40, y0: c.y - 10, x1: 0, y1: 0, t0: this.now, dur: 1, color: col, text: `${sign}${tk.amount}`, size: 13 });
      if (tk.kind === 'BURN') this.fx.push({ kind: 'FIRE', x0: c.x, y0: c.y + 10, x1: 0, y1: 0, t0: this.now, dur: 0.9, color: col });
      if (tk.kind === 'POISON') this.fx.push({ kind: 'POISON', x0: c.x, y0: c.y + 6, x1: c.x, y1: c.y + 6, t0: this.now, dur: 0.9, color: col });
    }
  }

  /** Rozestavení jednotek na bojišti (pěchota, jízda, děla, lodě) – zbytek zůstává na hradbách */
  private layoutUnits(cb: Combat): void {
    if (this.layoutDone) return;
    this.layoutDone = true;
    for (const side of [0, 1] as const) {
      const me = fortCenter(side);
      const foe = fortCenter((1 - side) as 0 | 1);
      const dx = foe.x - me.x;
      const dy = foe.y - me.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const px = -uy;
      const py = ux;
      const counts: Record<FieldKind, number> = { INF: 0, CAV: 0, ART: 0, SHIP: 0 };
      const items = [...cb.sides[side].items].sort((a, b) => a.eff.idx - b.eff.idx);
      for (const it of items) {
        const kind = fieldKind(it);
        if (!kind) {
          const p = emplacement(side, it.eff.idx);
          this.unitPos.set(`${side}_${it.eff.idx}`, { ...p, kind: null, n: 1 });
          continue;
        }
        const i = counts[kind]++;
        const lane = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * (kind === 'SHIP' ? 56 : kind === 'INF' ? 52 : 44) + (kind === 'CAV' ? 22 : kind === 'ART' ? -24 : 0);
        const dist = { INF: 0.3, CAV: 0.22, ART: 0.16, SHIP: 0.4 }[kind] * len + (kind === 'INF' ? Math.floor(i / 4) * 14 : 0);
        const n = kind === 'INF' ? 3 : kind === 'CAV' ? 2 : 1;
        this.unitPos.set(`${side}_${it.eff.idx}`, { x: me.x + ux * dist + px * lane, y: me.y + 26 + uy * dist + py * lane * 0.5, kind, n });
      }
    }
  }

  private posOf(side: 0 | 1, idx: number): { x: number; y: number } {
    return this.unitPos.get(`${side}_${idx}`) ?? emplacement(side, idx);
  }

  private drawField(c: Ctx, cb: Combat): void {
    const list: { side: 0 | 1; it: LiveItem; p: { x: number; y: number; kind: FieldKind | null; n: number } }[] = [];
    for (const side of [0, 1] as const)
      for (const it of cb.sides[side].items) {
        const p = this.unitPos.get(`${side}_${it.eff.idx}`);
        if (p && p.kind) list.push({ side, it, p });
      }
    list.sort((a, b) => a.p.y - b.p.y);
    for (const { side, it, p } of list) {
      const fl = this.emplacementFlash.get(`${side}_${it.eff.idx}`);
      const k = fl !== undefined ? Math.max(0, 1 - (this.now - fl) / 0.35) : 0;
      const dead = cb.sides[side].hp <= 0;
      const img = artCanvas(it.eff.def.art, 64);
      const size = p.kind === 'SHIP' ? 46 : p.kind === 'ART' ? 38 : 30;
      for (let j = 0; j < p.n; j++) {
        const ox = (j - (p.n - 1) / 2) * 15;
        const oy = (j % 2) * 6 - 3;
        const x = p.x + ox;
        const y = p.y + oy - (dead ? 0 : k * 4 * ((j + 1) % 2));
        c.fillStyle = 'rgba(0,0,0,0.28)';
        c.beginPath();
        c.ellipse(x, y + size * 0.42, size * 0.3, size * 0.1, 0, 0, Math.PI * 2);
        c.fill();
        c.save();
        if (dead) c.globalAlpha = 0.35;
        c.translate(x, 0);
        if (side === 1) c.scale(-1, 1);
        c.drawImage(img, -size / 2, y - size / 2, size, size);
        c.restore();
      }
      // praporek strany
      c.fillStyle = this.colors[side];
      c.fillRect(p.x - 1, p.y - size * 0.95, 2, 12);
      poly(c, [p.x + 1, p.y - size * 0.95, p.x + 11, p.y - size * 0.95 + 3, p.x + 1, p.y - size * 0.95 + 7], this.colors[side]);
      if (it.eff.cooldown) {
        const frac = Math.min(1, it.timer / it.eff.cooldown);
        const by = p.y + size * 0.55;
        c.fillStyle = 'rgba(20,15,10,0.75)';
        c.fillRect(p.x - 14, by, 28, 4);
        c.fillStyle = side === 0 ? '#ffd43b' : '#ff8a8a';
        c.fillRect(p.x - 13.5, by + 0.5, 27 * frac, 3);
      }
    }
  }

  private drawHpBars(c: Ctx, cb: Combat): void {
    // na výšku jsou životy v horní liště – v krajině by překážely
    if (LAYOUT === 'portrait') return;
    for (const side of [0, 1] as const) {
      const s = cb.sides[side];
      const fc = fortCenter(side);
      const w = 104;
      const x = fc.x - w / 2;
      const portrait = Math.abs(fortCenter(0).y - fortCenter(1).y) > 100;
      const y = portrait && fc.y > fortCenter((1 - side) as 0 | 1).y ? fc.y + 62 : fc.y - 92;
      const frac = Math.max(0, s.hp / s.maxHp);
      c.fillStyle = 'rgba(20,15,10,0.85)';
      c.fillRect(x - 2, y - 2, w + 4, 13);
      c.fillStyle = '#3f3a36';
      c.fillRect(x, y, w, 9);
      c.fillStyle = side === 0 ? '#4ade80' : '#f87171';
      c.fillRect(x, y, w * frac, 9);
      if (s.shield > 0) {
        c.fillStyle = 'rgba(191,219,254,0.85)';
        c.fillRect(x, y, w * Math.min(1, s.shield / s.maxHp), 4);
      }
      c.font = 'bold 9px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fff';
      c.fillText(`${Math.max(0, Math.ceil(s.hp))}`, fc.x, y + 5);
    }
  }

  private spawn(e: CombatEvent): void {
    const def = ITEM_MAP[e.itemId];
    if (!def) return;
    const from = this.posOf(e.side, e.idx);
    const foe = fortCenter((1 - e.side) as 0 | 1);
    const me = fortCenter(e.side);
    this.emplacementFlash.set(`${e.side}_${e.idx}`, this.now);
    const tx = foe.x + (Math.random() - 0.5) * 50;
    const ty = foe.y + (Math.random() - 0.5) * 24;
    const tags = def.tags;
    const has = (k: string) => e.kinds.includes(k as never);
    const delay = 0;
    if (has('DMG') || has('BURN') || has('POISON')) {
      let kind: Fx['kind'] = 'BULLET';
      let dur = 0.35;
      let arc = 0;
      if (tags.includes('ARTILLERY') || tags.includes('NAVAL')) {
        kind = 'BALL';
        dur = 0.75;
        arc = 70;
      } else if (tags.includes('MYSTIC')) {
        kind = has('POISON') && !has('DMG') ? 'POISON' : 'ARROW';
        dur = 0.6;
        arc = 50;
      } else if (tags.includes('CAVALRY')) {
        kind = 'RIDER';
        dur = 0.7;
      }
      if (has('BURN') && !has('DMG')) {
        kind = 'BALL';
        arc = 60;
        dur = 0.7;
      }
      const col = has('BURN') ? '#ff7a1a' : has('POISON') ? '#7bd389' : '#f4f0e6';
      this.fx.push({ kind, x0: from.x, y0: from.y, x1: tx, y1: ty, t0: this.now + delay, dur, color: col, arc, art: def.art });
      this.fx.push({ kind: 'SMOKE', x0: from.x, y0: from.y, x1: 0, y1: 0, t0: this.now, dur: 0.6, color: '#e7e2d8' });
      // číslo poškození po dopadu
      if (e.dmg > 0) {
        this.fx.push({
          kind: 'TEXT',
          x0: tx,
          y0: ty - 16,
          x1: 0,
          y1: 0,
          t0: this.now + dur,
          dur: 1.1,
          color: e.crit ? '#ffd43b' : e.side === 1 ? '#ff7b7b' : '#ffffff',
          text: `${e.crit ? '‼ ' : ''}${Math.round(e.dmg)}`,
          size: e.crit ? 24 : 18,
        });
        this.fx.push({ kind: 'BOOM', x0: tx, y0: ty, x1: 0, y1: 0, t0: this.now + dur, dur: 0.45, color: kind === 'BALL' ? '#ffb347' : '#fff3c4', size: kind === 'BALL' ? 26 : 12 });
      }
    }
    if (has('SHIELD')) this.fx.push({ kind: 'SHIELD', x0: me.x, y0: me.y, x1: 0, y1: 0, t0: this.now, dur: 0.8, color: '#9fc5ff' });
    if (has('HEAL') || has('REGEN')) this.fx.push({ kind: 'HEAL', x0: me.x, y0: me.y, x1: 0, y1: 0, t0: this.now, dur: 1, color: '#6fffa0' });
    if (has('HASTE') || has('CHARGE') || has('TRIGGER') || has('GROW')) this.fx.push({ kind: 'SPARK', x0: from.x, y0: from.y, x1: 0, y1: 0, t0: this.now, dur: 0.6, color: '#ffd43b' });
  }

  render(c: Ctx, cb: Combat, realTime: number, scale: number): void {
    this.now = realTime;
    this.layoutUnits(cb);
    this.ingest(cb);
    const want = Math.min(3.5, Math.max(1, Math.round(scale * 2) / 2));
    if (!this.terrain || this.terrainScale !== want) this.buildTerrain(want);
    // obloha/pozadí
    const g = c.createLinearGradient(0, 0, 0, SCENE_H);
    g.addColorStop(0, '#9fd3f2');
    g.addColorStop(1, '#d9eef8');
    c.fillStyle = g;
    c.fillRect(-2000, -2000, 6000, 6000);
    this.drawClouds(c, realTime);
    c.drawImage(this.terrain!, 0, 0, SCENE_W, SCENE_H);
    // třpyt vody
    for (const w of this.water) {
      const p = iso(w.gx, w.gy, 0);
      const k = (realTime * 0.6 + w.v * 3) % 1;
      c.strokeStyle = `rgba(255,255,255,${0.5 * Math.sin(k * Math.PI)})`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(p.x - 12 + k * 10, p.y + 2);
      c.lineTo(p.x - 2 + k * 10, p.y - 3);
      c.stroke();
    }
    // pevnosti (vzdálenější první)
    const s0 = cb.sides[0];
    const s1 = cb.sides[1];
    this.drawFortWithGarrison(c, 1, cb, realTime, s1.hp / s1.maxHp);
    this.drawFortWithGarrison(c, 0, cb, realTime, s0.hp / s0.maxHp);
    this.drawField(c, cb);
    // stavy na pevnostech
    for (const si of [0, 1] as const) {
      const s = cb.sides[si];
      const fc = fortCenter(si);
      if (s.shield > 0) {
        const a = Math.min(0.32, 0.1 + s.shield / (s.maxHp * 2));
        c.save();
        c.globalAlpha = a + Math.sin(realTime * 3) * 0.03;
        c.fillStyle = '#9fc5ff';
        c.beginPath();
        c.ellipse(fc.x, fc.y + 14, 86, 62, 0, Math.PI, 0);
        c.lineTo(fc.x + 86, fc.y + 30);
        c.ellipse(fc.x, fc.y + 30, 86, 30, 0, 0, Math.PI);
        c.fill();
        c.globalAlpha = a * 2;
        c.strokeStyle = '#dbe9ff';
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(fc.x, fc.y + 14, 86, 62, 0, Math.PI, 0);
        c.stroke();
        c.restore();
      }
      if (s.burn > 0) {
        for (let i = 0; i < Math.min(6, 1 + Math.floor(s.burn / 5)); i++) {
          const fx = fc.x - 40 + ((i * 37) % 80);
          const fy = fc.y + 18 - ((i * 13) % 20);
          this.flameAt(c, fx, fy, 0.8 + Math.sin(realTime * 9 + i) * 0.15);
        }
      }
      if (s.poison > 0) {
        for (let i = 0; i < Math.min(8, 2 + Math.floor(s.poison / 4)); i++) {
          const k = (realTime * 0.4 + i / 8) % 1;
          c.fillStyle = `rgba(123,211,137,${0.55 * (1 - k)})`;
          c.beginPath();
          c.arc(fc.x - 40 + ((i * 23) % 80), fc.y + 20 - k * 40, 3 + k * 5, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    this.drawFx(c);
    this.drawHpBars(c, cb);
  }

  private drawClouds(c: Ctx, t: number): void {
    c.save();
    for (let i = 0; i < 5; i++) {
      const x = ((t * 6 + i * 260) % (SCENE_W + 300)) - 150;
      const y = 30 + (i % 3) * 22;
      c.fillStyle = 'rgba(255,255,255,0.85)';
      poly(c, [x, y, x + 30, y - 16, x + 60, y - 10, x + 86, y, x + 60, y + 8, x + 20, y + 8], 'rgba(255,255,255,0.9)');
      poly(c, [x + 30, y - 16, x + 60, y - 10, x + 52, y], 'rgba(230,240,248,0.95)');
    }
    c.restore();
  }

  private flameAt(c: Ctx, x: number, y: number, s: number): void {
    poly(c, [x - 6 * s, y, x - 4 * s, y - 9 * s, x, y - 6 * s, x + 1 * s, y - 15 * s, x + 5 * s, y - 7 * s, x + 6 * s, y], '#ff6b1a');
    poly(c, [x - 3 * s, y, x - 1 * s, y - 6 * s, x + 1 * s, y - 10 * s, x + 3 * s, y - 4 * s, x + 3 * s, y], '#ffd43b');
  }

  private drawFortWithGarrison(c: Ctx, side: 0 | 1, cb: Combat, t: number, hpFrac: number): void {
    drawFort(c, side, this.colors[side], t, Math.max(0, hpFrac));
    const s = cb.sides[side];
    // posádka – ikony předmětů na hradbách
    const items = [...s.items].filter((it) => !fieldKind(it)).sort((a, b) => b.eff.idx - a.eff.idx);
    for (const it of items) {
      const p = emplacement(side, it.eff.idx);
      const fl = this.emplacementFlash.get(`${side}_${it.eff.idx}`);
      const k = fl !== undefined ? Math.max(0, 1 - (this.now - fl) / 0.35) : 0;
      const size = 34 + k * 10;
      c.save();
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.beginPath();
      c.ellipse(p.x, p.y + 12, 10, 4, 0, 0, Math.PI * 2);
      c.fill();
      if (side === 1) {
        c.translate(p.x, 0);
        c.scale(-1, 1);
        c.translate(-p.x, 0);
      }
      c.drawImage(artCanvas(it.eff.def.art, 64), p.x - size / 2, p.y - size / 2 - k * 6, size, size);
      c.restore();
      if (it.eff.cooldown) {
        // malý ukazatel nabití
        const frac = Math.min(1, it.timer / it.eff.cooldown);
        c.strokeStyle = 'rgba(28,25,23,0.7)';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(p.x, p.y + 18, 5, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = side === 0 ? '#ffd43b' : '#ff8a8a';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(p.x, p.y + 18, 5, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        c.stroke();
      }
    }
  }

  private drawFx(c: Ctx): void {
    const now = this.now;
    this.fx = this.fx.filter((f) => now - f.t0 < f.dur + 0.05);
    for (const f of this.fx) {
      const k = (now - f.t0) / f.dur;
      if (k < 0 || k > 1) continue;
      const x = f.x0 + (f.x1 - f.x0) * k;
      const y = f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * (f.arc ?? 0);
      switch (f.kind) {
        case 'BALL':
          c.fillStyle = 'rgba(0,0,0,0.2)';
          c.beginPath();
          c.ellipse(f.x0 + (f.x1 - f.x0) * k, f.y0 + (f.y1 - f.y0) * k + 6, 5, 2, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = f.color === '#ff7a1a' ? '#ff7a1a' : '#2b2b33';
          c.beginPath();
          c.arc(x, y, 4.5, 0, Math.PI * 2);
          c.fill();
          if (f.color === '#ff7a1a') this.flameAt(c, x, y + 2, 0.6);
          break;
        case 'BULLET': {
          const dx = f.x1 - f.x0;
          const dy = f.y1 - f.y0;
          const len = Math.hypot(dx, dy) || 1;
          c.strokeStyle = 'rgba(255,240,200,0.9)';
          c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(x - (dx / len) * 20, y - (dy / len) * 20);
          c.lineTo(x, y);
          c.stroke();
          break;
        }
        case 'ARROW': {
          const k2 = Math.min(1, k + 0.04);
          const x2 = f.x0 + (f.x1 - f.x0) * k2;
          const y2 = f.y0 + (f.y1 - f.y0) * k2 - Math.sin(k2 * Math.PI) * (f.arc ?? 0);
          const a = Math.atan2(y2 - y, x2 - x);
          c.strokeStyle = '#5b3a1e';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
          c.lineTo(x, y);
          c.stroke();
          c.fillStyle = f.color;
          c.beginPath();
          c.arc(x, y, 1.8, 0, Math.PI * 2);
          c.fill();
          break;
        }
        case 'RIDER': {
          const img = artCanvas(f.art ?? 'horse', 64);
          const bob = Math.sin(k * 30) * 2;
          c.save();
          c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
          const flip = f.x1 < f.x0;
          c.translate(x, y + bob);
          if (flip) c.scale(-1, 1);
          c.drawImage(img, -16, -22, 32, 32);
          c.restore();
          // prach
          c.fillStyle = 'rgba(200,170,120,0.35)';
          c.beginPath();
          c.arc(x - (f.x1 - f.x0) * 0.04, y + 8, 6, 0, Math.PI * 2);
          c.fill();
          break;
        }
        case 'POISON':
          for (let i = 0; i < 5; i++) {
            c.fillStyle = `rgba(123,211,137,${0.6 * (1 - k)})`;
            c.beginPath();
            c.arc(x + Math.sin(i * 2 + k * 6) * 10, y + Math.cos(i * 3) * 6 - k * 10, 4 + k * 6, 0, Math.PI * 2);
            c.fill();
          }
          break;
        case 'FIRE':
          for (let i = 0; i < 4; i++) this.flameAt(c, f.x0 - 30 + i * 20, f.y0 - k * 10, (1 - k) * 1.2);
          break;
        case 'SHIELD':
          c.save();
          c.globalAlpha = 0.6 * (1 - k);
          c.strokeStyle = f.color;
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(f.x0, f.y0 + 14, 70 + k * 20, 50 + k * 14, 0, Math.PI, 0);
          c.stroke();
          c.restore();
          break;
        case 'HEAL':
          for (let i = 0; i < 6; i++) {
            const px = f.x0 - 40 + i * 16;
            const py = f.y0 + 10 - k * 40 - (i % 2) * 10;
            c.fillStyle = `rgba(111,255,160,${1 - k})`;
            c.fillRect(px - 1.5, py - 5, 3, 10);
            c.fillRect(px - 5, py - 1.5, 10, 3);
          }
          break;
        case 'BOOM': {
          const r = (f.size ?? 14) * (0.4 + k * 0.8);
          c.save();
          c.globalAlpha = 1 - k;
          const pts: number[] = [];
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            const rr = i % 2 ? r * 0.55 : r;
            pts.push(f.x0 + Math.cos(a) * rr, f.y0 + Math.sin(a) * rr * 0.7);
          }
          poly(c, pts, f.color);
          c.restore();
          break;
        }
        case 'SMOKE':
          c.fillStyle = `rgba(235,230,220,${0.7 * (1 - k)})`;
          c.beginPath();
          c.arc(f.x0 + k * 8, f.y0 - k * 14, 4 + k * 8, 0, Math.PI * 2);
          c.fill();
          break;
        case 'SPARK':
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + k * 2;
            c.fillStyle = `rgba(255,212,59,${1 - k})`;
            c.beginPath();
            c.arc(f.x0 + Math.cos(a) * (8 + k * 14), f.y0 + Math.sin(a) * (6 + k * 10), 2, 0, Math.PI * 2);
            c.fill();
          }
          break;
        case 'TEXT': {
          const yy = f.y0 - k * 34;
          c.save();
          c.globalAlpha = Math.min(1, (1 - k) * 2.5);
          c.font = `bold ${f.size ?? 14}px Georgia, serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.lineWidth = 3.5;
          c.strokeStyle = 'rgba(20,15,10,0.9)';
          c.strokeText(f.text ?? '', f.x0, yy);
          c.fillStyle = f.color;
          c.fillText(f.text ?? '', f.x0, yy);
          c.restore();
          break;
        }
      }
    }
  }
}

/** Statický náhled krajiny s pevností (pro obchod / úvodní obrazovku) */
export function drawFortPreview(c: Ctx, color: string, t: number): void {
  drawFort(c, 0, color, t, 1);
}
