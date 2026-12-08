// Animované pozadí úvodní obrazovky – krajina se dvěma pevnostmi a plachetnicemi
import { drawSideFort } from './sideScene';

type Ctx = CanvasRenderingContext2D;

const H = 330; // výška světa
const GY = 250;
const SHORE = 268;

function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function poly(c: Ctx, pts: number[], fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
}

interface Layout {
  W: number;
  far: number[];
  near: number[];
  trees: { x: number; y: number; s: number; round: boolean }[];
  tents: { x: number; y: number; col: string }[];
}

function layout(W: number): Layout {
  const r = rand(7);
  const far: number[] = [];
  for (let x = -40; x <= W + 40; x += 38) far.push(x, 150 - r() * 62);
  const near: number[] = [];
  for (let x = -40; x <= W + 40; x += 30) near.push(x, 204 - r() * 24);
  const trees = [];
  for (let i = 0; i < Math.round(W / 22); i++) trees.push({ x: r() * W, y: 206 + r() * 26, s: 0.6 + r() * 0.55, round: r() < 0.4 });
  trees.sort((a, b) => a.y - b.y);
  const tents = [];
  for (let i = 0; i < 5; i++) tents.push({ x: W * 0.36 + r() * W * 0.28, y: 236 + r() * 16, col: i % 2 ? '#e9dcc0' : '#d9c7a1' });
  tents.sort((a, b) => a.y - b.y);
  return { W, far, near, trees, tents };
}

let cache: Layout | null = null;

export function drawTitle(c: Ctx, w: number, h: number, t: number): void {
  const s = h / H;
  const W = w / s;
  if (!cache || Math.abs(cache.W - W) > 1) cache = layout(W);
  const L = cache;
  c.save();
  c.scale(s, s);
  // obloha – zlaté ráno
  const g = c.createLinearGradient(0, 0, 0, GY);
  g.addColorStop(0, '#1e2f57');
  g.addColorStop(0.45, '#5b6f9c');
  g.addColorStop(0.8, '#e7a86a');
  g.addColorStop(1, '#f7d39a');
  c.fillStyle = g;
  c.fillRect(0, 0, W, GY);
  // slunce
  const sx = W * 0.5;
  const sy = 168;
  const halo = c.createRadialGradient(sx, sy, 10, sx, sy, 150);
  halo.addColorStop(0, 'rgba(255,226,150,0.75)');
  halo.addColorStop(1, 'rgba(255,226,150,0)');
  c.fillStyle = halo;
  c.fillRect(sx - 160, sy - 160, 320, 320);
  c.fillStyle = '#ffe9b0';
  c.beginPath();
  c.arc(sx, sy, 22, 0, Math.PI * 2);
  c.fill();
  // mraky
  for (let i = 0; i < 7; i++) {
    const x = ((t * 4 + i * 157) % (W + 260)) - 130;
    const y = 30 + (i % 4) * 22;
    c.fillStyle = i % 2 ? 'rgba(255,214,186,0.5)' : 'rgba(255,236,214,0.4)';
    for (const [dx, dy, rx, ry] of [[0, 0, 34, 8], [20, -6, 20, 9], [-16, -3, 14, 6]]) {
      c.beginPath();
      c.ellipse(x + dx, y + dy, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  // vzdálené hory
  c.fillStyle = '#7f8db0';
  c.beginPath();
  c.moveTo(L.far[0], GY);
  for (let i = 0; i < L.far.length; i += 2) c.lineTo(L.far[i], L.far[i + 1]);
  c.lineTo(L.far[L.far.length - 2], GY);
  c.closePath();
  c.fill();
  for (let i = 2; i < L.far.length - 2; i += 2) {
    if (L.far[i + 1] < L.far[i - 1] && L.far[i + 1] < L.far[i + 3] && L.far[i + 1] < 112)
      poly(c, [L.far[i] - 9, L.far[i + 1] + 9, L.far[i], L.far[i + 1], L.far[i] + 9, L.far[i + 1] + 9], '#e8e4ef');
  }
  // opar
  const mist = c.createLinearGradient(0, 150, 0, 215);
  mist.addColorStop(0, 'rgba(247,211,154,0)');
  mist.addColorStop(1, 'rgba(247,211,154,0.55)');
  c.fillStyle = mist;
  c.fillRect(0, 150, W, 70);
  // kopce
  c.fillStyle = '#5e8f4a';
  c.beginPath();
  c.moveTo(L.near[0], GY + 10);
  for (let i = 0; i < L.near.length; i += 2) {
    const xm = i + 2 < L.near.length ? (L.near[i] + L.near[i + 2]) / 2 : L.near[i];
    const ym = i + 2 < L.near.length ? (L.near[i + 1] + L.near[i + 3]) / 2 : L.near[i + 1];
    c.quadraticCurveTo(L.near[i], L.near[i + 1], xm, ym);
  }
  c.lineTo(L.near[L.near.length - 2], GY + 10);
  c.closePath();
  c.fill();
  // louka
  const mg = c.createLinearGradient(0, 220, 0, SHORE);
  mg.addColorStop(0, '#6f9e4f');
  mg.addColorStop(1, '#4e7d38');
  c.fillStyle = mg;
  c.fillRect(0, 226, W, SHORE - 226);
  for (const tr of L.trees) {
    if (tr.round) {
      c.fillStyle = '#4a2f18';
      c.fillRect(tr.x - 1, tr.y - 8 * tr.s, 2, 8 * tr.s);
      c.fillStyle = '#3f7a30';
      c.beginPath();
      c.arc(tr.x, tr.y - 12 * tr.s, 7 * tr.s, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,220,150,0.18)';
      c.beginPath();
      c.arc(tr.x + 2 * tr.s, tr.y - 14 * tr.s, 3 * tr.s, 0, Math.PI * 2);
      c.fill();
    } else {
      poly(c, [tr.x - 7 * tr.s, tr.y, tr.x, tr.y - 24 * tr.s, tr.x + 7 * tr.s, tr.y], '#2a5f33');
      poly(c, [tr.x, tr.y - 24 * tr.s, tr.x + 7 * tr.s, tr.y, tr.x + 2 * tr.s, tr.y], '#224f2a');
    }
  }
  // tábor uprostřed
  for (const tn of L.tents) {
    poly(c, [tn.x - 9, tn.y, tn.x, tn.y - 13, tn.x + 9, tn.y], tn.col);
    poly(c, [tn.x, tn.y - 13, tn.x + 9, tn.y, tn.x + 2, tn.y], 'rgba(0,0,0,0.18)');
    c.fillStyle = '#3a2a1a';
    c.fillRect(tn.x - 1.5, tn.y - 6, 3, 6);
  }
  // táborák
  const fx = W * 0.5;
  const fy = 252;
  const fl = 0.8 + 0.2 * Math.sin(t * 9);
  const glow = c.createRadialGradient(fx, fy - 4, 1, fx, fy - 4, 26);
  glow.addColorStop(0, 'rgba(255,180,80,0.55)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  c.fillStyle = glow;
  c.fillRect(fx - 30, fy - 30, 60, 60);
  poly(c, [fx - 4, fy, fx, fy - 10 * fl, fx + 4, fy], '#ff7a1a');
  poly(c, [fx - 2, fy, fx, fy - 6 * fl, fx + 2, fy], '#ffd43b');
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.25 + i * 0.25) % 1;
    c.fillStyle = `rgba(200,200,200,${0.35 * (1 - k)})`;
    c.beginPath();
    c.arc(fx + Math.sin(k * 6 + i) * 4 + k * 10, fy - 12 - k * 50, 2 + k * 6, 0, Math.PI * 2);
    c.fill();
  }
  // moře
  const wg = c.createLinearGradient(0, SHORE, 0, H);
  wg.addColorStop(0, '#c99a6e');
  wg.addColorStop(0.15, '#5577a0');
  wg.addColorStop(1, '#22385e');
  c.fillStyle = '#d8c08a';
  c.fillRect(0, SHORE - 4, W, 6);
  c.fillStyle = wg;
  c.fillRect(0, SHORE, W, H - SHORE);
  for (let i = 0; i < 40; i++) {
    const k = (t * 0.3 + i * 0.37) % 1;
    const x = ((i * 61) % (W + 60)) - 30 + k * 12;
    const y = SHORE + 8 + ((i * 17) % (H - SHORE - 10));
    c.strokeStyle = `rgba(255,225,180,${0.4 * Math.sin(k * Math.PI)})`;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 10, y);
    c.stroke();
  }
  // plachetnice
  for (let i = 0; i < 2; i++) {
    const x = ((t * (6 + i * 3) + i * W * 0.55) % (W + 120)) - 60;
    const y = SHORE + 22 + i * 20;
    const bob = Math.sin(t * 1.5 + i) * 1.2;
    c.save();
    c.translate(x, y + bob);
    const sc = 0.8 + i * 0.25;
    c.scale(sc, sc);
    poly(c, [-22, 0, 22, 0, 16, 8, -16, 8], '#4a2f1b');
    c.fillStyle = '#3a2414';
    c.fillRect(-1, -30, 2, 30);
    c.fillRect(-13, -22, 1.5, 22);
    poly(c, [1, -28, 16, -16, 1, -6], '#f3ead6');
    poly(c, [-12, -20, -1, -12, -12, -4], '#e8dcc2');
    poly(c, [1, -30, 9, -33, 1, -35], i ? '#1d4ed8' : '#b91c1c');
    c.restore();
  }
  // pevnosti po stranách
  const fs = Math.min(1.1, Math.max(0.6, (W * 0.17) / 175));
  c.save();
  c.translate(-6, GY * (1 - fs) + 4);
  c.scale(fs, fs);
  drawSideFort(c, '#b91c1c', t, 1, 0, 1);
  c.restore();
  c.save();
  c.translate(W + 6, GY * (1 - fs) + 4);
  c.scale(-fs, fs);
  drawSideFort(c, '#1d4ed8', t + 1.3, 1, 0, 2);
  c.restore();
  c.restore();
}
