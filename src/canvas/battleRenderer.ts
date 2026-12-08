// Vykreslení bitvy: jednotky, projektily, blesky, částice, plovoucí čísla
import { BUILDING_MAP } from '../data/buildings';
import { HERO_MAP } from '../data/nations';
import { Battle, KINGDOM_W, LANE_Y, WORLD_H, WORLD_W, type Entity } from '../engine/battleEngine';
import { Camera, attachGestures } from './camera';
import { INK, drawBuilding, drawCastle, drawStars, hexA, shade, type Ctx } from './sprites';
import { getBattleTerrain } from './terrainRenderer';

export class BattleRenderer {
  cam = new Camera(WORLD_W, WORLD_H, 0.9, 3);
  private ctx: Ctx;
  private dpr = 1;
  private autoZoomed = false;
  private detach: () => void;
  private resizeObs: ResizeObserver;
  private colors: [string, string];

  constructor(private canvas: HTMLCanvasElement, colors: [string, string]) {
    this.ctx = canvas.getContext('2d')!;
    this.colors = colors;
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas);
    this.resize();
    this.detach = attachGestures(canvas, this.cam, {});
  }

  destroy(): void {
    this.detach();
    this.resizeObs.disconnect();
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    const firstFit = !this.autoZoomed && r.width > 0 && r.height > 0;
    if (firstFit) this.autoZoomed = true;
    this.cam.fit(r.width, r.height, 1);
    if (firstFit && r.height > r.width * 0.7) {
      this.cam.zoom = Math.min(1.25, Math.max(1, (r.height / WORLD_H / this.cam.base) * 0.8));
      this.cam.clamp();
    }
  }

  render(b: Battle, realTime: number): void {
    const ctx = this.ctx;
    const t = realTime;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.cam.apply(ctx, this.dpr);
    const scale = Math.min(2, Math.max(1, Math.round(this.cam.scale * this.dpr * 2) / 2));
    ctx.drawImage(getBattleTerrain(b.setup.seed % 7, scale, this.colors[0], this.colors[1]), 0, 0, WORLD_W, WORLD_H);

    // třpyt řeky
    for (let i = 0; i < 10; i++) {
      const y = ((t * 40 + i * 95) % (WORLD_H + 40)) - 20;
      ctx.fillStyle = 'rgba(224,242,254,0.35)';
      ctx.beginPath();
      ctx.ellipse(800 + Math.sin(y * 0.012) * 30 + Math.sin(i * 3) * 10, y, 2.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // radnice
    for (const side of [0, 1] as const) {
      const tc = b.tc[side];
      drawCastle(ctx, tc.x, tc.y + 40, 1.05, this.colors[side], t, tc.hp / tc.maxHp);
      if (!tc.alive) this.drawRubble(ctx, tc.x, tc.y + 30, 60);
      this.bar(ctx, tc.x - 50, tc.y + 52, 100, 9, tc.hp / tc.maxHp, side === 0 ? '#22c55e' : '#ef4444');
      this.text(ctx, `${Math.max(0, Math.ceil(tc.hp))}`, tc.x, tc.y + 67, 11, '#fef3c7');
    }

    // budovy (seřazené podle y)
    const buildings = b.ents.filter((e) => e.kind === 'BUILDING' && !e.isTC).sort((a, c) => a.y - c.y);
    for (const e of buildings) this.drawBuildingEnt(ctx, b, e, t);

    // jednotky
    const units = b.ents.filter((e) => e.kind === 'UNIT' && e.alive).sort((a, c) => a.y - c.y);
    for (const u of units) this.drawUnit(ctx, u, t);

    // výbuchy
    for (const bl of b.blasts) {
      const k = 1 - bl.life / bl.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      const g = ctx.createRadialGradient(bl.x, bl.y, 0, bl.x, bl.y, bl.r * (0.4 + k * 0.6));
      g.addColorStop(0, hexA('#fffbeb', 0.9));
      g.addColorStop(0.4, hexA(bl.color.startsWith('#') ? bl.color : '#f59e0b', 0.6));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bl.r * (0.4 + k * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexA(bl.color.startsWith('#') ? bl.color : '#f59e0b', 0.8 * (1 - k));
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bl.r * (0.5 + k * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // projektily
    for (const p of b.projectiles) {
      if (!p.alive) continue;
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      ctx.save();
      if (p.kind === 'ARROW' || p.kind === 'BOLT') {
        const len = p.kind === 'BOLT' ? 12 : 10;
        const tx = p.x - Math.cos(ang) * 22;
        const ty = p.y - Math.sin(ang) * 22;
        const g = ctx.createLinearGradient(tx, ty, p.x, p.y);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(1, hexA(p.color, 0.6));
        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.strokeStyle = '#44403c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = '#e7e5e4';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'STONE') {
        // balistický oblouk
        const total = Math.max(1, p.dist);
        const done = Math.min(1, Math.hypot(p.x - p.sx, p.y - p.sy) / total);
        const arcH = Math.sin(done * Math.PI) * Math.min(80, total * 0.3);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 4, 5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.arc(p.x, p.y - arcH, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, p.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hexA(p.color, 0.4);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(ang) * 16, p.y - Math.sin(ang) * 16);
        ctx.stroke();
      }
      ctx.restore();
    }

    // blesky
    for (const a of b.arcs) {
      if (a.points.length < 2) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a.life * 3));
      ctx.lineJoin = 'round';
      ctx.shadowColor = a.color;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = hexA(a.color.startsWith('#') ? a.color : '#7dd3fc', 0.5);
      ctx.lineWidth = 6;
      this.poly(ctx, a.points);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      this.poly(ctx, a.points);
      ctx.stroke();
      ctx.restore();
    }

    // částice
    for (const p of b.particles) {
      if (p.life <= 0) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // plovoucí texty
    for (const f of b.floaters) {
      if (f.life <= 0) continue;
      const k = f.life / f.maxLife;
      ctx.globalAlpha = Math.min(1, k * 2);
      const pop = k > 0.85 ? 1 + (k - 0.85) * 2 : 1;
      ctx.font = `bold ${f.size * pop}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(28,25,23,0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // mlha války – nepřítel se odhalí na začátku bitvy
    if (b.time < 2) {
      const k = 1 - b.time / 2;
      const g = ctx.createLinearGradient(WORLD_W - KINGDOM_W - 100, 0, WORLD_W, 0);
      g.addColorStop(0, `rgba(28,25,23,0)`);
      g.addColorStop(0.3, `rgba(28,25,23,${0.85 * k})`);
      g.addColorStop(1, `rgba(28,25,23,${0.95 * k})`);
      ctx.fillStyle = g;
      ctx.fillRect(WORLD_W - KINGDOM_W - 100, 0, KINGDOM_W + 100, WORLD_H);
      if (k > 0.3) this.text(ctx, 'Odhalování nepřítele…', WORLD_W - KINGDOM_W / 2, WORLD_H / 2, 20, `rgba(254,243,199,${k})`);
    }

    // přesčas
    if (b.time > 60 && !b.finished) {
      this.text(ctx, '⚔️ Přesčas – budovy dostávají zvýšené poškození!', WORLD_W / 2, 26, 16, '#fca5a5');
    }

    // popisky pruhů
    for (const [lane, y] of Object.entries(LANE_Y)) {
      const name = lane === 'TOP' ? 'Horní pruh' : lane === 'MID' ? 'Střední pruh' : 'Dolní pruh';
      this.text(ctx, name, 520, y - 34, 11, 'rgba(254,243,199,0.6)');
    }
  }

  private poly(ctx: Ctx, pts: { x: number; y: number }[]): void {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  }

  private text(ctx: Ctx, s: string, x: number, y: number, size: number, color: string): void {
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(28,25,23,0.85)';
    ctx.strokeText(s, x, y);
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }

  private bar(ctx: Ctx, x: number, y: number, w: number, h: number, frac: number, color: string): void {
    ctx.fillStyle = 'rgba(28,25,23,0.85)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#44403c';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  }

  private drawRubble(ctx: Ctx, x: number, y: number, r: number): void {
    ctx.fillStyle = 'rgba(41,37,36,0.75)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78716c';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 2.1) * r * 0.7, y + Math.cos(i * 1.7) * r * 0.3, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawBuildingEnt(ctx: Ctx, b: Battle, e: Entity, t: number): void {
    const def = BUILDING_MAP[e.defId];
    if (!def) return;
    const color = this.colors[e.side];
    if (!e.alive) {
      this.drawRubble(ctx, e.x, e.y + 6, 26);
      return;
    }
    const heroColor = def.isHero ? HERO_MAP[Object.keys(HERO_MAP).find((k) => HERO_MAP[k].buildingId === def.id)!]?.color : undefined;
    ctx.save();
    if (e.side === 1) {
      ctx.translate(e.x * 2, 0);
      ctx.scale(-1, 1);
    }
    drawBuilding(ctx, def, e.x, e.y + 10, 0.9, color, t, heroColor);
    ctx.restore();
    if (e.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${e.flash * 3})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 6, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    drawStars(ctx, e.x, e.y - 44, e.tier, t, 10);
    if (e.hp < e.maxHp) this.bar(ctx, e.x - 18, e.y + 16, 36, 4, e.hp / e.maxHp, e.side === 0 ? '#22c55e' : '#ef4444');
    // cooldown bar
    if (def.unit && !def.isHero && e.cooldown > 0) {
      const frac = 1 - e.timer / e.cooldown;
      this.bar(ctx, e.x - 18, e.y + 22, 36, 3, frac, '#fbbf24');
    }
    if (def.isHero) {
      const hu = b.byId.get(e.childUnitId);
      if (!hu || !hu.alive) {
        this.bar(ctx, e.x - 18, e.y + 22, 36, 3, e.childRespawn / 15, '#a78bfa');
      }
    }
  }

  private drawUnit(ctx: Ctx, u: Entity, t: number): void {
    const color = this.colors[u.side];
    const light = shade(color, 0.35);
    const dark = shade(color, -0.35);
    const x = u.x;
    const y = u.y;
    const bob = u.moving ? Math.sin(t * 12 + u.id) * 1.4 : 0;
    const f = u.facing;
    const swing = u.swing > 0 ? Math.sin((u.swing / 0.25) * Math.PI) : 0;

    if (u.isStructure) {
      this.drawStructureUnit(ctx, u, t);
      return;
    }
    let r = 7;
    if (u.role === 'CAVALRY') r = 8;
    if (u.role === 'SIEGE') r = 10;
    if (u.role === 'HERO') r = 11;
    // stín
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + r * 0.7, r * 1.2, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // aura hrdiny
    if (u.isHero) {
      const hc = HERO_MAP[u.heroId!]?.color ?? color;
      const p = (t * 0.8) % 1;
      ctx.strokeStyle = hexA(hc, 0.6 * (1 - p));
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 18 + p * 20, 7 + p * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (u.role === 'CAVALRY') {
      // kůň
      ctx.fillStyle = '#7c4a24';
      ctx.beginPath();
      ctx.ellipse(x, y + 2 + bob * 0.5, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x + f * 10, y - 3 + bob * 0.5, 3.5, 5, f * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // nohy
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 1.5;
      const leg = u.moving ? Math.sin(t * 16 + u.id) * 3 : 0;
      for (const lx of [-7, -3, 4, 8]) {
        ctx.beginPath();
        ctx.moveTo(x + lx, y + 5);
        ctx.lineTo(x + lx + leg * (lx > 0 ? 1 : -1), y + 10);
        ctx.stroke();
      }
    }
    if (u.role === 'SIEGE') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x - 10, y - 2, 20, 8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - 10, y - 2, 20, 8);
      ctx.fillStyle = '#44403c';
      ctx.beginPath();
      ctx.arc(x - 7, y + 7, 3.2, 0, Math.PI * 2);
      ctx.arc(x + 7, y + 7, 3.2, 0, Math.PI * 2);
      ctx.fill();
      const armA = -Math.PI / 2 - f * (0.9 - swing * 1.4);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(armA) * 16, y + Math.sin(armA) * 16);
      ctx.stroke();
      // obsluha
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x - f * 13, y - 2 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      // tělo
      const by = u.role === 'CAVALRY' ? y - 7 + bob : y + bob;
      const g = ctx.createRadialGradient(x - 2, by - 3, 1, x, by, r);
      g.addColorStop(0, light);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, by, u.role === 'CAVALRY' ? 5.5 : r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // hlava
      ctx.fillStyle = '#f5d0a9';
      ctx.beginPath();
      ctx.arc(x + f * 1, by - r * 0.85, u.isHero ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.stroke();
      // zbraň
      ctx.lineCap = 'round';
      if (u.role === 'SPEARMAN' || (u.role === 'CAVALRY' && u.defId === 'cavalry_stables')) {
        const a = -0.6 * f + swing * 0.9 * f;
        const ang = f > 0 ? a : Math.PI + a;
        const len = u.role === 'CAVALRY' ? 18 : 16;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(ang) * 5, by - Math.sin(ang) * 5 + 2);
        ctx.lineTo(x + Math.cos(ang) * len, by + Math.sin(ang) * len);
        ctx.stroke();
        ctx.fillStyle = '#e7e5e4';
        ctx.beginPath();
        ctx.arc(x + Math.cos(ang) * len, by + Math.sin(ang) * len, 1.8, 0, Math.PI * 2);
        ctx.fill();
        if (u.role === 'SPEARMAN') {
          // štít
          ctx.fillStyle = light;
          ctx.beginPath();
          ctx.ellipse(x - f * 5, by + 1, 3, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (u.role === 'CAVALRY') {
        // vrah – dýky
        const a = swing * 1.6;
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1.6;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + f * 3, by + s * 2);
          ctx.lineTo(x + f * (9 + a * 3), by + s * (4 - a * 2));
          ctx.stroke();
        }
      } else if (u.role === 'ARCHER' || (u.role === 'HERO' && u.projectile === 'ARROW')) {
        const draw = u.swing > 0 ? 1 - swing : 0.2;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x + f * 5, by, 7, f > 0 ? -1.2 : Math.PI - 1.2 + 0.0, f > 0 ? 1.2 : Math.PI + 1.2);
        ctx.stroke();
        ctx.strokeStyle = '#e7e5e4';
        ctx.lineWidth = 0.8;
        const sx = x + f * 5 + Math.cos(f > 0 ? 1.2 : Math.PI + 1.2) * 7;
        ctx.beginPath();
        ctx.moveTo(x + f * 5 + Math.cos(f > 0 ? -1.2 : Math.PI - 1.2) * 7, by + Math.sin(-1.2) * 7);
        ctx.lineTo(x + f * (5 - draw * 6), by);
        ctx.lineTo(sx, by + Math.sin(1.2) * 7);
        ctx.stroke();
        if (u.projectile === 'ORB' || u.defId === 'lightning_temple') {
          ctx.fillStyle = `rgba(125,211,252,${0.6 + 0.4 * Math.sin(t * 8 + u.id)})`;
          ctx.beginPath();
          ctx.arc(x + f * 7, by - 6, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (u.role === 'HERO') {
        if (u.heroId === 'kaelen') {
          const a = -1 + swing * 2;
          ctx.strokeStyle = '#e5e7eb';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + f * 3, by);
          ctx.lineTo(x + f * (3 + Math.cos(a) * 16), by + Math.sin(a) * 16);
          ctx.stroke();
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.ellipse(x - f * 6, by + 1, 4, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          // hůl mága
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + f * 7, by + 8);
          ctx.lineTo(x + f * 7, by - 14);
          ctx.stroke();
          ctx.fillStyle = `rgba(196,181,253,${0.7 + 0.3 * Math.sin(t * 6)})`;
          ctx.beginPath();
          ctx.arc(x + f * 7, by - 16, 3.5 + swing * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (u.isHero) {
        // koruna
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        const cy = by - r * 0.85 - 5;
        ctx.moveTo(x - 4, cy + 2);
        ctx.lineTo(x - 4, cy - 2);
        ctx.lineTo(x - 2, cy);
        ctx.lineTo(x, cy - 3);
        ctx.lineTo(x + 2, cy);
        ctx.lineTo(x + 4, cy - 2);
        ctx.lineTo(x + 4, cy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    if (u.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, u.flash * 5)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (u.shield > 0) {
      ctx.strokeStyle = 'rgba(203,213,225,0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 2, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // statusy
    let si = 0;
    const statusCol: [keyof Entity['status'], string][] = [
      ['BURN', '#f97316'],
      ['POISON', '#84cc16'],
      ['BLEED', '#e11d48'],
      ['SHOCK', '#38bdf8'],
      ['REGEN', '#4ade80'],
    ];
    for (const [k, c] of statusCol) {
      if (u.status[k] > 0) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x - 6 + si * 4, y - r - 9, 1.8, 0, Math.PI * 2);
        ctx.fill();
        si++;
      }
    }
    if (u.status.BURN > 0 && Math.sin(t * 20 + u.id) > 0.2) {
      ctx.fillStyle = 'rgba(251,146,60,0.7)';
      ctx.beginPath();
      ctx.moveTo(x - 3, y - 2);
      ctx.quadraticCurveTo(x, y - 14, x + 3, y - 2);
      ctx.fill();
    }
    if (u.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#fde047';
        ctx.font = '7px serif';
        ctx.fillText('✦', x + Math.cos(a) * 7, y - r - 14 + Math.sin(a) * 2);
      }
    }
    if (u.hp < u.maxHp) {
      const w = u.isHero ? 26 : 14;
      this.bar(ctx, x - w / 2, y - r - 6, w, u.isHero ? 3.5 : 2.5, u.hp / u.maxHp, u.side === 0 ? '#4ade80' : '#f87171');
    }
  }

  private drawStructureUnit(ctx: Ctx, u: Entity, t: number): void {
    const def = BUILDING_MAP[u.defId];
    if (!def) return;
    ctx.save();
    drawBuilding(ctx, def, u.x, u.y + 12, def.id === 'stone_bastion' ? 0.95 : 0.85, this.colors[u.side], t);
    ctx.restore();
    if (u.taunt > 0) {
      const p = (t * 0.5) % 1;
      ctx.strokeStyle = `rgba(254,202,202,${0.25 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.taunt * p, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (u.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, u.flash * 4)})`;
      ctx.beginPath();
      ctx.arc(u.x, u.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    this.bar(ctx, u.x - 20, u.y + 18, 40, 4, u.hp / u.maxHp, u.side === 0 ? '#4ade80' : '#f87171');
    if (u.shield > 0) this.bar(ctx, u.x - 20, u.y + 23, 40, 2, Math.min(1, u.shield / u.maxHp), '#cbd5e1');
  }
}
