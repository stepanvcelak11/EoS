// Offscreen cachovaný malířský terén (království i bojiště)
import type { MapNode } from '../types/game';
import { Rng, hashString } from '../utils/rng';
import { drawTree, shade, type Ctx } from './sprites';
import { LANE_Y, RIVER_X, WORLD_H, WORLD_W, KINGDOM_W } from '../engine/battleEngine';

export const KINGDOM_WORLD_W = 1000;
export const KINGDOM_WORLD_H = 700;

export function kingdomNodePos(n: { x: number; y: number }): { x: number; y: number } {
  return { x: 70 + n.x * 860, y: 60 + n.y * 580 };
}

export const KINGDOM_TC = { x: 70, y: 350 };

const cache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Malířský podklad: překrývající se průsvitné skvrny barev */
function paintGround(ctx: Ctx, w: number, h: number, rng: Rng, base: string[], scale: number): void {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, base[0]);
  g.addColorStop(0.5, base[1]);
  g.addColorStop(1, base[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const blobs = Math.floor((w * h) / (900 * scale));
  const palette = ['#4d7c0f', '#65a30d', '#3f6212', '#84cc16', '#a3a65a', '#57773a', '#6b8e23', '#bef264'];
  for (let i = 0; i < blobs; i++) {
    const x = rng.next() * w;
    const y = rng.next() * h;
    const r = (8 + rng.next() * 40) * scale;
    ctx.globalAlpha = 0.05 + rng.next() * 0.08;
    ctx.fillStyle = rng.pick(palette);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + rng.next() * 0.5), rng.next() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // tahy trávy
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1 * scale;
  for (let i = 0; i < blobs * 1.5; i++) {
    const x = rng.next() * w;
    const y = rng.next() * h;
    ctx.strokeStyle = rng.chance(0.5) ? '#365314' : '#a3e635';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng.next() - 0.5) * 4 * scale, y - (3 + rng.next() * 5) * scale);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function road(ctx: Ctx, pts: { x: number; y: number }[], width: number, rng: Rng): void {
  if (pts.length < 2) return;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[i - 1];
      const mx = (p.x + prev.x) / 2 + (rng.next() - 0.5) * width;
      const my = (p.y + prev.y) / 2 + (rng.next() - 0.5) * width;
      ctx.quadraticCurveTo(mx, my, p.x, p.y);
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const saved = rng.state;
  path();
  ctx.strokeStyle = 'rgba(68,52,30,0.35)';
  ctx.lineWidth = width + 6;
  ctx.stroke();
  // stejná trasa
  const r2 = new Rng(saved);
  const path2 = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[i - 1];
      const mx = (p.x + prev.x) / 2 + (r2.next() - 0.5) * width;
      const my = (p.y + prev.y) / 2 + (r2.next() - 0.5) * width;
      ctx.quadraticCurveTo(mx, my, p.x, p.y);
    }
  };
  path2();
  ctx.strokeStyle = '#b08d57';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(253,230,138,0.25)';
  ctx.lineWidth = width * 0.4;
  ctx.stroke();
}

function river(ctx: Ctx, pts: { x: number; y: number }[], width: number): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const p = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  };
  p();
  ctx.strokeStyle = '#6b5a3a';
  ctx.lineWidth = width + 10;
  ctx.stroke();
  p();
  ctx.strokeStyle = '#1e6091';
  ctx.lineWidth = width;
  ctx.stroke();
  p();
  ctx.strokeStyle = '#3a86b8';
  ctx.lineWidth = width * 0.6;
  ctx.stroke();
  p();
  ctx.strokeStyle = 'rgba(186,230,253,0.35)';
  ctx.lineWidth = width * 0.15;
  ctx.stroke();
}

function hill(ctx: Ctx, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(217,249,157,0.55)');
  g.addColorStop(0.6, 'rgba(101,163,13,0.35)');
  g.addColorStop(1, 'rgba(54,83,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(54,83,20,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.1, r * 0.8, r * 0.5, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
}

function rock(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 2, 7 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8a29e';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x - 3 * s, y - 6 * s);
  ctx.lineTo(x + 4 * s, y - 5 * s);
  ctx.lineTo(x + 6 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#44403c';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export interface KingdomTerrainOptions {
  nodes: MapNode[];
  seed: number;
  scale: number;
}

/** Terén království (bez uzlů a budov), cachovaný podle uzlů a měřítka */
export function getKingdomTerrain(opts: KingdomTerrainOptions): HTMLCanvasElement {
  const key = `k_${opts.seed}_${opts.scale}_${opts.nodes.map((n) => n.id + n.terrainFeature).join(',')}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = opts.scale;
  const [c, ctx] = makeCanvas(Math.round(KINGDOM_WORLD_W * s), Math.round(KINGDOM_WORLD_H * s));
  ctx.scale(s, s);
  const rng = new Rng(hashString(key));
  paintGround(ctx, KINGDOM_WORLD_W, KINGDOM_WORLD_H, rng, ['#5f8a3a', '#6e9a40', '#577f34'], 1);

  // řeka na východní straně
  river(
    ctx,
    [
      { x: 985, y: -20 },
      { x: 950, y: 150 },
      { x: 975, y: 330 },
      { x: 940, y: 520 },
      { x: 965, y: 720 },
    ],
    26,
  );

  // kopce
  for (const n of opts.nodes) {
    const p = kingdomNodePos(n);
    if (n.terrainFeature === 'HILL') {
      hill(ctx, p.x - 10, p.y + 8, 90);
      hill(ctx, p.x + 40, p.y - 20, 60);
    }
    if (n.terrainFeature === 'RIVER') {
      river(ctx, [{ x: p.x + 20, y: p.y - 70 }, { x: p.x + 50, y: p.y }, { x: 960, y: p.y + 30 }], 12);
    }
  }

  // cesty po hranách grafu
  const drawn = new Set<string>();
  for (const n of opts.nodes) {
    for (const adj of n.adjacentNodeIds) {
      const k = [n.id, adj].sort().join('-');
      if (drawn.has(k)) continue;
      drawn.add(k);
      const m = opts.nodes.find((x) => x.id === adj);
      if (!m) continue;
      road(ctx, [kingdomNodePos(n), kingdomNodePos(m)], 9, rng);
    }
  }
  // cesty k radnici a k pruhům
  const n3 = opts.nodes.find((n) => n.id === 'n3');
  if (n3) road(ctx, [KINGDOM_TC, kingdomNodePos(n3)], 12, rng);
  for (const y of [0.22, 0.5, 0.78]) road(ctx, [{ x: 900, y: y * 700 }, { x: 1010, y: y * 700 }], 14, rng);

  // lesy
  const trees: { x: number; y: number; s: number }[] = [];
  for (const n of opts.nodes) {
    if (n.terrainFeature !== 'FOREST') continue;
    const p = kingdomNodePos(n);
    for (let i = 0; i < 26; i++) {
      const a = rng.next() * Math.PI * 2;
      const d = 55 + rng.next() * 55;
      trees.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.75, s: 0.9 + rng.next() * 0.5 });
    }
  }
  // okrajové lesy
  for (let i = 0; i < 40; i++) {
    const edge = rng.int(0, 2);
    const x = edge === 0 ? rng.next() * 1000 : edge === 1 ? rng.next() * 30 : 120 + rng.next() * 760;
    const y = edge === 0 ? (rng.chance(0.5) ? rng.next() * 25 : 680 + rng.next() * 20) : edge === 1 ? rng.next() * 700 : rng.chance(0.5) ? 5 + rng.next() * 15 : 685 + rng.next() * 15;
    trees.push({ x, y, s: 0.8 + rng.next() * 0.5 });
  }
  const free = (x: number, y: number) =>
    opts.nodes.every((n) => {
      const p = kingdomNodePos(n);
      return (p.x - x) ** 2 + (p.y - y) ** 2 > 48 * 48;
    }) && (KINGDOM_TC.x - x) ** 2 + (KINGDOM_TC.y - y) ** 2 > 70 * 70;
  trees
    .filter((t) => free(t.x, t.y))
    .sort((a, b) => a.y - b.y)
    .forEach((t) => drawTree(ctx, t.x, t.y, t.s, 0));
  for (let i = 0; i < 18; i++) {
    const x = 120 + rng.next() * 760;
    const y = 30 + rng.next() * 640;
    if (free(x, y)) rock(ctx, x, y, 0.7 + rng.next() * 0.6);
  }
  // vinětace
  const vg = ctx.createRadialGradient(500, 350, 250, 500, 350, 650);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(41,37,36,0.45)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, KINGDOM_WORLD_W, KINGDOM_WORLD_H);
  cache.set(key, c);
  return c;
}

/** Terén bojiště: dvě království, tři pruhy, řeka a mosty */
export function getBattleTerrain(seed: number, scale: number, leftColor: string, rightColor: string): HTMLCanvasElement {
  const key = `b_${seed}_${scale}_${leftColor}_${rightColor}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, ctx] = makeCanvas(Math.round(WORLD_W * scale), Math.round(WORLD_H * scale));
  ctx.scale(scale, scale);
  const rng = new Rng(hashString(key));
  paintGround(ctx, WORLD_W, WORLD_H, rng, ['#5d8a3c', '#6f9a45', '#5b8538'], 1);

  // tónování království
  const tint = (x0: number, color: string) => {
    const g = ctx.createLinearGradient(x0 === 0 ? 0 : WORLD_W, 0, x0 === 0 ? KINGDOM_W : WORLD_W - KINGDOM_W, 0);
    g.addColorStop(0, `${color}33`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x0 === 0 ? 0 : WORLD_W - KINGDOM_W, 0, KINGDOM_W, WORLD_H);
  };
  tint(0, leftColor);
  tint(1, rightColor);
  // hraniční palisády
  for (const bx of [KINGDOM_W, WORLD_W - KINGDOM_W]) {
    ctx.strokeStyle = 'rgba(68,52,30,0.5)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx, WORLD_H);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // pruhy
  for (const ly of Object.values(LANE_Y)) {
    const pts = [];
    for (let x = KINGDOM_W - 40; x <= WORLD_W - KINGDOM_W + 40; x += 100) pts.push({ x, y: ly + (rng.next() - 0.5) * 16 });
    road(ctx, pts, 34, rng);
  }
  // cesty od radnic k pruhům
  for (const side of [0, 1]) {
    const tcx = side === 0 ? 70 : WORLD_W - 70;
    const ex = side === 0 ? KINGDOM_W : WORLD_W - KINGDOM_W;
    for (const ly of Object.values(LANE_Y)) road(ctx, [{ x: tcx, y: 450 }, { x: (tcx + ex) / 2, y: (450 + ly) / 2 }, { x: ex, y: ly }], 16, rng);
  }

  // řeka
  const rpts = [];
  for (let y = -30; y <= WORLD_H + 30; y += 90) rpts.push({ x: RIVER_X + Math.sin(y * 0.012) * 30, y });
  river(ctx, rpts, 54);
  // mosty
  for (const ly of Object.values(LANE_Y)) {
    const bx = RIVER_X + Math.sin(ly * 0.012) * 30;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(bx - 50, ly - 22, 104, 48);
    const g = ctx.createLinearGradient(0, ly - 24, 0, ly + 24);
    g.addColorStop(0, '#d6d3d1');
    g.addColorStop(1, '#a8a29e');
    ctx.fillStyle = g;
    ctx.fillRect(bx - 52, ly - 24, 104, 48);
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 52, ly - 24, 104, 48);
    ctx.strokeStyle = 'rgba(68,64,60,0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(bx - 52 + i * 13, ly - 24);
      ctx.lineTo(bx - 52 + i * 13, ly + 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#78716c';
    ctx.fillRect(bx - 52, ly - 28, 104, 5);
    ctx.fillRect(bx - 52, ly + 23, 104, 5);
  }

  // stromy a skály mimo pruhy
  const trees: { x: number; y: number; s: number }[] = [];
  for (let i = 0; i < 220; i++) {
    const x = rng.next() * WORLD_W;
    const y = rng.next() * WORLD_H;
    const nearLane = Object.values(LANE_Y).some((ly) => Math.abs(ly - y) < 55);
    const nearRiver = Math.abs(x - RIVER_X) < 60;
    const inKingdom = x < KINGDOM_W + 10 || x > WORLD_W - KINGDOM_W - 10;
    if (nearLane || nearRiver || inKingdom) continue;
    trees.push({ x, y, s: 0.9 + rng.next() * 0.7 });
  }
  for (let i = 0; i < 40; i++) {
    const side = rng.chance(0.5);
    const x = side ? rng.next() * 30 : WORLD_W - rng.next() * 30;
    trees.push({ x, y: rng.next() * WORLD_H, s: 0.8 + rng.next() * 0.4 });
  }
  trees.sort((a, b) => a.y - b.y).forEach((t) => drawTree(ctx, t.x, t.y, t.s, 0, rng.chance(0.3) ? 1 : 0));
  for (let i = 0; i < 50; i++) {
    const x = KINGDOM_W + rng.next() * (WORLD_W - 2 * KINGDOM_W);
    const y = rng.next() * WORLD_H;
    if (Object.values(LANE_Y).some((ly) => Math.abs(ly - y) < 40) || Math.abs(x - RIVER_X) < 60) continue;
    rock(ctx, x, y, 0.6 + rng.next() * 0.8);
  }
  const vg = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, 400, WORLD_W / 2, WORLD_H / 2, 950);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(41,37,36,0.4)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  cache.set(key, c);
  return c;
}

export function clearTerrainCache(): void {
  cache.clear();
}

export { shade };
