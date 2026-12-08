// Interaktivní mapa království: uzly, aury polí, budovy, synergické paprsky, pruhy
import { BUILDING_MAP } from '../data/buildings';
import { HERO_BY_BUILDING } from '../data/nations';
import { SLOT_MAP } from '../data/slots';
import { isNodeUnlocked } from '../engine/shopEngine';
import type { MapNode, PlacedBuilding, RunState } from '../types/game';
import { Camera, attachGestures } from './camera';
import { INK, drawBuilding, drawCastle, drawStars, hexA, type Ctx } from './sprites';
import { KINGDOM_TC, KINGDOM_WORLD_H, KINGDOM_WORLD_W, getKingdomTerrain, kingdomNodePos } from './terrainRenderer';

export interface KingdomView {
  run: RunState;
  nationColor: string;
  selectedInstanceId: string | null;
  validNodeIds: Set<string> | null;
  hoverNodeId: string | null;
  previewSupportId: string | null; // náhled aury při přetahování podpůrné budovy
  movingInstanceId: string | null; // režim přesunu přes tlačítko
}

export interface KingdomCallbacks {
  onNodeTap: (nodeId: string | null) => void;
  onBuildingDrop: (instanceId: string, nodeId: string | null) => void;
  onBuildingDragStart: (instanceId: string) => void;
}

const NODE_R = 36;
const LANE_EXIT: Record<string, number> = { TOP: 0.22 * 700, MID: 0.5 * 700, BOT: 0.78 * 700 };
const LANE_NAME: Record<string, string> = { TOP: 'Horní', MID: 'Střed', BOT: 'Dolní' };

export class KingdomRenderer {
  cam = new Camera(KINGDOM_WORLD_W, KINGDOM_WORLD_H, 0.85, 2.6);
  private ctx: Ctx;
  private raf = 0;
  private dpr = 1;
  private autoZoomed = false;
  private view: KingdomView | null = null;
  private detach: () => void;
  private drag: { instanceId: string; x: number; y: number; active: boolean } | null = null;
  private resizeObs: ResizeObserver;
  private t0 = performance.now();

  constructor(private canvas: HTMLCanvasElement, private cb: KingdomCallbacks) {
    this.ctx = canvas.getContext('2d')!;
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas);
    this.resize();
    this.detach = attachGestures(canvas, this.cam, {
      onPointerDown: (sx, sy) => {
        const nodeId = this.nodeAt(sx, sy);
        if (!nodeId || !this.view) return false;
        const b = this.view.run.buildings.find((x) => x.nodeId === nodeId);
        if (!b) return false;
        this.drag = { instanceId: b.instanceId, x: sx, y: sy, active: false };
        return true;
      },
      onDragMove: (sx, sy) => {
        if (!this.drag) return;
        if (!this.drag.active) {
          this.drag.active = true;
          this.cb.onBuildingDragStart(this.drag.instanceId);
        }
        this.drag.x = sx;
        this.drag.y = sy;
        if (this.view) this.view.hoverNodeId = this.nodeAt(sx, sy);
      },
      onDragEnd: (sx, sy) => {
        if (!this.drag) return;
        const id = this.drag.instanceId;
        this.drag = null;
        this.cb.onBuildingDrop(id, sx < 0 ? null : this.nodeAt(sx, sy));
      },
      onTap: (sx, sy) => {
        this.drag = null;
        this.cb.onNodeTap(this.nodeAt(sx, sy));
      },
    });
  }

  setView(v: KingdomView): void {
    this.view = v;
  }

  start(): void {
    const loop = () => {
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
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
    this.cam.fit(r.width, r.height);
    // na výšku mapu přiblížíme, aby lépe vyplnila obrazovku (lze posouvat)
    if (firstFit && r.height > r.width * 0.75) {
      this.cam.zoom = Math.min(1.3, Math.max(1, r.height / KINGDOM_WORLD_H / this.cam.base));
      this.cam.clamp();
    }
  }

  /** Najde uzel podle souřadnic plátna (CSS px) */
  nodeAt(sx: number, sy: number): string | null {
    if (!this.view) return null;
    const w = this.cam.toWorld(sx, sy);
    let best: string | null = null;
    let bd = (NODE_R + 14) ** 2;
    for (const n of this.view.run.nodes) {
      const p = kingdomNodePos(n);
      const d = (p.x - w.x) ** 2 + (p.y - w.y) ** 2;
      if (d < bd) {
        bd = d;
        best = n.id;
      }
    }
    return best;
  }

  nodeAtClient(cx: number, cy: number): string | null {
    const r = this.canvas.getBoundingClientRect();
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
    return this.nodeAt(cx - r.left, cy - r.top);
  }

  isDraggingBuilding(): boolean {
    return !!this.drag?.active;
  }

  private render(): void {
    const v = this.view;
    const ctx = this.ctx;
    const t = (performance.now() - this.t0) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!v) return;
    this.cam.apply(ctx, this.dpr);
    const terrainScale = Math.min(2, Math.max(1, Math.round(this.cam.scale * this.dpr * 2) / 2));
    const terrain = getKingdomTerrain({ nodes: v.run.nodes, seed: v.run.seed % 1000, scale: terrainScale });
    ctx.drawImage(terrain, 0, 0, KINGDOM_WORLD_W, KINGDOM_WORLD_H);

    // řeka – třpyt
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const y = ((t * 30 + i * 120) % 760) - 30;
      ctx.fillStyle = 'rgba(224,242,254,0.35)';
      ctx.beginPath();
      ctx.ellipse(962 + Math.sin(y * 0.02) * 12, y, 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawCastle(ctx, KINGDOM_TC.x, KINGDOM_TC.y + 30, 0.9, v.nationColor, t);
    this.label(ctx, 'Radnice', KINGDOM_TC.x, KINGDOM_TC.y + 52, 12);

    this.drawLaneExits(ctx, v, t);
    this.drawSynergyBeams(ctx, v, t);

    // uzly
    const sorted = [...v.run.nodes].sort((a, b) => a.y - b.y);
    for (const n of sorted) this.drawNode(ctx, v, n, t);
    for (const n of sorted) {
      const b = v.run.buildings.find((x) => x.nodeId === n.id);
      if (b && !(this.drag?.active && this.drag.instanceId === b.instanceId)) this.drawPlaced(ctx, v, b, n, t, 1);
    }

    // tažená budova
    if (this.drag?.active) {
      const b = v.run.buildings.find((x) => x.instanceId === this.drag!.instanceId);
      if (b) {
        const w = this.cam.toWorld(this.drag.x, this.drag.y);
        ctx.globalAlpha = 0.85;
        this.drawPlacedAt(ctx, v, b, w.x, w.y + 14, t, 1.1);
        ctx.globalAlpha = 1;
      }
    }
  }

  private label(ctx: Ctx, text: string, x: number, y: number, size: number, color = '#fef3c7'): void {
    ctx.font = `600 ${size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(28,25,23,0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawLaneExits(ctx: Ctx, v: KingdomView, t: number): void {
    const sel = v.run.buildings.find((b) => b.instanceId === v.selectedInstanceId);
    for (const lane of ['TOP', 'MID', 'BOT']) {
      const y = LANE_EXIT[lane];
      const active = sel?.lane === lane;
      ctx.save();
      ctx.translate(985, y);
      ctx.beginPath();
      ctx.moveTo(-16, -13);
      ctx.lineTo(10, 0);
      ctx.lineTo(-16, 13);
      ctx.closePath();
      ctx.fillStyle = active ? '#f59e0b' : 'rgba(254,243,199,0.75)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
      this.label(ctx, LANE_NAME[lane], 945, y - 22, 11, active ? '#fbbf24' : '#fef3c7');
    }
    if (sel) {
      const def = BUILDING_MAP[sel.buildingId];
      if (def.unit || def.structure) {
        const n = v.run.nodes.find((x) => x.id === sel.nodeId);
        if (n) {
          const p = kingdomNodePos(n);
          ctx.save();
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = -t * 30;
          ctx.strokeStyle = 'rgba(251,191,36,0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.quadraticCurveTo((p.x + 975) / 2, (p.y + LANE_EXIT[sel.lane]) / 2 - 30, 970, LANE_EXIT[sel.lane]);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  private drawSynergyBeams(ctx: Ctx, v: KingdomView, t: number): void {
    const nodePos = new Map(v.run.nodes.map((n) => [n.id, kingdomNodePos(n)]));
    const beams: { from: { x: number; y: number }; to: { x: number; y: number }; strong: boolean; color: string }[] = [];
    const sel = v.selectedInstanceId;
    for (const b of v.run.buildings) {
      const to = nodePos.get(b.nodeId);
      if (!to) continue;
      const sources = new Set<string>();
      for (const m of b.positionalModifiers) if (m.sourceNodeId && m.sourceNodeId !== b.nodeId) sources.add(m.sourceNodeId);
      for (const s of sources) {
        const from = nodePos.get(s);
        if (!from) continue;
        const src = v.run.buildings.find((x) => x.nodeId === s);
        const strong = !sel || b.instanceId === sel || src?.instanceId === sel;
        beams.push({ from, to, strong, color: '#4ade80' });
      }
    }
    // náhled aury při přetahování podpůrné budovy
    if (v.previewSupportId && v.hoverNodeId) {
      const hn = v.run.nodes.find((n) => n.id === v.hoverNodeId);
      const def = BUILDING_MAP[v.previewSupportId];
      if (hn && def?.auraTargets === 'ADJACENT') {
        for (const adj of hn.adjacentNodeIds) {
          const nb = v.run.buildings.find((x) => x.nodeId === adj);
          if (!nb) continue;
          const nd = BUILDING_MAP[nb.buildingId];
          if (nd.category === 'SUPPORT' || nd.id === 'market') continue;
          beams.push({ from: nodePos.get(hn.id)!, to: nodePos.get(adj)!, strong: true, color: '#fde047' });
        }
      }
    }
    for (const bm of beams) {
      ctx.save();
      ctx.globalAlpha = bm.strong ? 0.9 : 0.25;
      ctx.lineCap = 'round';
      ctx.strokeStyle = hexA(bm.color === '#4ade80' ? '#22c55e' : '#facc15', 0.35);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(bm.from.x, bm.from.y);
      ctx.lineTo(bm.to.x, bm.to.y);
      ctx.stroke();
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = -t * 40;
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      // šipka u cíle
      const ang = Math.atan2(bm.to.y - bm.from.y, bm.to.x - bm.from.x);
      const ax = bm.to.x - Math.cos(ang) * (NODE_R + 4);
      const ay = bm.to.y - Math.sin(ang) * (NODE_R + 4);
      ctx.setLineDash([]);
      ctx.fillStyle = bm.color;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - Math.cos(ang - 0.5) * 12, ay - Math.sin(ang - 0.5) * 12);
      ctx.lineTo(ax - Math.cos(ang + 0.5) * 12, ay - Math.sin(ang + 0.5) * 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.stroke();
      // putující jiskra
      const k = (t * 0.8 + (bm.from.x + bm.to.y) * 0.001) % 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bm.from.x + (bm.to.x - bm.from.x) * k, bm.from.y + (bm.to.y - bm.from.y) * k, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSlotAura(ctx: Ctx, n: MapNode, x: number, y: number, t: number): void {
    const slot = SLOT_MAP[n.slotType];
    if (n.slotType === 'NORMAL') return;
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.5 + x);
    const g = ctx.createRadialGradient(x, y, 10, x, y, NODE_R * 1.7);
    g.addColorStop(0, slot.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, NODE_R * 1.7, NODE_R * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const seed = x * 13.7 + y * 7.1;
    switch (n.slotType) {
      case 'BURN_CRATER':
        for (let i = 0; i < 8; i++) {
          const k = (t * 0.7 + i / 8 + seed) % 1;
          const ox = Math.sin(i * 2.3 + seed) * NODE_R * 0.8 + Math.sin(t * 3 + i) * 4;
          ctx.fillStyle = `rgba(${251 - i * 4},${146 - k * 80},60,${1 - k})`;
          ctx.beginPath();
          ctx.arc(x + ox, y + 10 - k * 60, 2.5 * (1 - k) + 1, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'POISON_SWAMP':
        for (let i = 0; i < 7; i++) {
          const k = (t * 0.45 + i / 7 + seed) % 1;
          const ox = Math.cos(i * 1.9 + seed) * NODE_R * 0.9;
          ctx.strokeStyle = `rgba(192,132,252,${0.9 * (1 - k)})`;
          ctx.fillStyle = `rgba(126,34,206,${0.35 * (1 - k)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x + ox, y + 8 - k * 40, 2 + k * 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      case 'ECHO_SPRING':
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.5 + i / 3) % 1;
          ctx.strokeStyle = `rgba(250,204,21,${0.8 * (1 - k)})`;
          ctx.lineWidth = 2.5 * (1 - k) + 0.5;
          ctx.beginPath();
          ctx.ellipse(x, y + 4, NODE_R * (0.6 + k), NODE_R * (0.4 + k * 0.7), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      case 'HOLY_WELL':
        for (let i = 0; i < 6; i++) {
          const k = (t * 0.6 + i / 6) % 1;
          const a = i * 1.05 + t * 0.8;
          ctx.fillStyle = `rgba(186,230,253,${1 - k})`;
          const px = x + Math.cos(a) * NODE_R * 0.9;
          const py = y + Math.sin(a) * NODE_R * 0.55 - k * 22;
          ctx.beginPath();
          ctx.moveTo(px, py - 4);
          ctx.lineTo(px + 1.5, py);
          ctx.lineTo(px, py + 4);
          ctx.lineTo(px - 1.5, py);
          ctx.fill();
        }
        break;
      case 'GOLD_VEIN':
        for (let i = 0; i < 6; i++) {
          const k = (t * 0.9 + i / 6 + seed) % 1;
          const a = i * 1.7 + seed;
          ctx.fillStyle = `rgba(253,224,71,${Math.sin(k * Math.PI)})`;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * NODE_R * 0.8, y + Math.sin(a) * NODE_R * 0.5, 2 + Math.sin(k * Math.PI) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
    }
  }

  private drawNode(ctx: Ctx, v: KingdomView, n: MapNode, t: number): void {
    const { x, y } = kingdomNodePos(n);
    const unlocked = isNodeUnlocked(v.run, n);
    const slot = SLOT_MAP[n.slotType];
    if (unlocked) this.drawSlotAura(ctx, n, x, y, t);
    // podložka
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y + 4, NODE_R, NODE_R * 0.62, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - 8, y - 4, 4, x, y + 4, NODE_R);
    if (n.slotType === 'NORMAL') {
      g.addColorStop(0, '#d6c08f');
      g.addColorStop(1, '#8a6d40');
    } else {
      g.addColorStop(0, hexA(slot.color, 0.65));
      g.addColorStop(1, hexA(slot.color, 0.95));
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // kamenný lem
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(254,243,199,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, NODE_R - 5, NODE_R * 0.62 - 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const valid = v.validNodeIds?.has(n.id);
    if (valid) {
      const p = 0.5 + 0.5 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(74,222,128,${0.5 + p * 0.5})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, NODE_R + 4 + p * 3, NODE_R * 0.62 + 4 + p * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (v.hoverNodeId === n.id) {
      ctx.strokeStyle = valid ? '#bbf7d0' : v.validNodeIds ? '#fca5a5' : '#fde68a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, NODE_R + 8, NODE_R * 0.62 + 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const sel = v.run.buildings.find((b) => b.instanceId === v.selectedInstanceId);
    if (sel && sel.nodeId === n.id) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -t * 20;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, NODE_R + 6, NODE_R * 0.62 + 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (v.movingInstanceId && valid) {
      // nic navíc
    }
    if (!unlocked) {
      ctx.fillStyle = 'rgba(28,25,23,0.72)';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, NODE_R + 2, NODE_R * 0.62 + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      // zámek
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y - 2, 6, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(x - 8, y - 2, 16, 11);
      const need = n.unlockOrder <= 4 ? `Věk ${['I', 'II', 'III', 'IV'][n.unlockOrder - 1]}` : 'Setkání';
      this.label(ctx, need, x, y + 24, 10, '#d6d3d1');
    } else if (!v.run.buildings.some((b) => b.nodeId === n.id)) {
      if (n.slotType !== 'NORMAL') this.label(ctx, slot.name, x, y + 30, 10, '#fef3c7');
      if (n.terrainFeature) {
        const tl = n.terrainFeature === 'FOREST' ? '🌲' : n.terrainFeature === 'HILL' ? '⛰️' : '🌊';
        ctx.font = '14px serif';
        ctx.textAlign = 'center';
        ctx.fillText(tl, x + NODE_R - 6, y - 10);
      }
    }
    ctx.restore();
  }

  private drawPlaced(ctx: Ctx, v: KingdomView, b: PlacedBuilding, n: MapNode, t: number, s: number): void {
    const p = kingdomNodePos(n);
    this.drawPlacedAt(ctx, v, b, p.x, p.y + 10, t, s);
    if (n.terrainFeature) {
      const tl = n.terrainFeature === 'FOREST' ? '🌲' : n.terrainFeature === 'HILL' ? '⛰️' : '🌊';
      ctx.font = '12px serif';
      ctx.textAlign = 'center';
      ctx.fillText(tl, p.x + NODE_R - 4, p.y - 6);
    }
  }

  private drawPlacedAt(ctx: Ctx, v: KingdomView, b: PlacedBuilding, x: number, y: number, t: number, s: number): void {
    const def = BUILDING_MAP[b.buildingId];
    const hero = HERO_BY_BUILDING[def.id];
    const bob = b.instanceId === v.selectedInstanceId ? Math.sin(t * 5) * 1.5 : 0;
    drawBuilding(ctx, def, x, y + bob, 1.45 * s, v.nationColor, t, hero?.color);
    drawStars(ctx, x, y - 70 * s, b.tier, t, 15);
    // odznak pruhu
    if (def.unit || def.structure) {
      const lx = x + 32 * s;
      const ly = y - 4;
      ctx.beginPath();
      ctx.arc(lx, ly, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = 'bold 9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.lane === 'TOP' ? 'H' : b.lane === 'MID' ? 'S' : 'D', lx, ly + 0.5);
    }
    // trvalé modifikátory – zlatá tečka
    if (b.permanentModifiers.length > 0) {
      ctx.beginPath();
      ctx.arc(x - 32 * s, y - 4, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = 'bold 9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(b.permanentModifiers.length), x - 32 * s, y - 3.5);
    }
  }
}
