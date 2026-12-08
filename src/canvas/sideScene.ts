import { getSettings } from '../utils/settings';
// Boční pohled na bitvu: vaše pevnost vlevo, nepřítel vpravo, jednotky na poli mezi nimi, lodě na vodě vpředu
import { ITEM_MAP, RARITY_COLOR, SLOT_INFO } from '../data/items';
import type { Combat, CombatEvent, LiveItem } from '../engine/combat';
import { Rng } from '../utils/rng';
import { artCanvas, shade, type Ctx } from './art';

export const SW = 640; // šířka světa
const GY = 250; // základna pevností
const GRASS_TOP = 226; // zadní okraj pole
const SHORE = 264; // přední okraj (začátek vody)
// Na výšku: nepřítel nahoře na terase, vy dole – obě pevnosti stále z boku, ale větší
const PW = 330;
const TIER = 300;
let PORTRAIT = false;
const WW = () => (PORTRAIT ? PW : SW);
function M(side: 0 | 1, x: number, y: number): { x: number; y: number } {
  if (PORTRAIT) return side === 0 ? { x, y: y + TIER } : { x: PW - x, y };
  return { x: side === 0 ? x : SW - x, y };
}
const tierY = (side: 0 | 1) => (PORTRAIT && side === 0 ? TIER : 0);
const CELL = 30;

/** Výřez, který se musí vejít na obrazovku */
export function sideFocus(): { x: number; y: number; w: number; h: number } {
  return PORTRAIT ? { x: 0, y: 4, w: PW, h: TIER + 300 } : { x: 0, y: 24, w: SW, h: 272 };
}

/** Pozice předmětu na hradbách (patro 0 = před zdí, 1 = dolní hradba, 2 = horní hradba) */
function emplacement(side: 0 | 1, idx: number): { x: number; y: number } {
  const col = idx % 3;
  const floor = Math.floor(idx / 3);
  const x = 36 + col * 36;
  const y = [210, 178, 146, 114][floor] ?? 114;
  return M(side, x, y);
}

function fortTarget(side: 0 | 1): { x: number; y: number } {
  const x = 84;
  return M(side, x, 164);
}

type FieldKind = 'INF' | 'CAV' | 'ART' | 'SHIP';
function fieldKind(it: LiveItem): FieldKind | null {
  const t = it.eff.def.tags;
  if (!it.eff.def.cooldown) return null;
  if (t.includes('NAVAL')) return 'SHIP';
  if (t.includes('ARTILLERY') && !t.includes('FORT')) return 'ART';
  if (t.includes('CAVALRY')) return 'CAV';
  if (t.includes('INFANTRY') || t.includes('MYSTIC')) return 'INF';
  return null;
}

// na bojišti kreslíme jen postavy, koně, děla a lodě – předměty s jinou ikonou dostanou náhradní
const FIELD_ARTS: Record<FieldKind, [Set<string>, string]> = {
  SHIP: [new Set(['caravel', 'frigate', 'galleon', 'man_o_war', 'fireship', 'war_junk', 'fluyt', 'atakebune']), 'caravel'],
  CAV: [new Set(['horse', 'pistol', 'saber', 'lance', 'cuirass', 'papakha', 'wings', 'daimyo', 'sipahi', 'camel', 'war_elephant', 'conquistador']), 'horse'],
  ART: [new Set(['cannon', 'longgun', 'battery', 'mortar', 'rocket', 'tsar_cannon', 'bombard']), 'cannon'],
  INF: [new Set(['pitchfork', 'musket', 'pike', 'grenade', 'rifle', 'tricorn', 'bearskin', 'volley', 'scope', 'mask', 'feather', 'headdress', 'samurai', 'ashigaru', 'teppo', 'ninja', 'shogun', 'janissary', 'azap', 'dervish', 'vizier', 'eagle_warrior', 'fire_lance', 'fritz', 'tercio']), 'musket'],
};
function fieldArt(kind: FieldKind, def: { art: string; tags: string[] }): string {
  const [ok, fb] = FIELD_ARTS[kind];
  if (ok.has(def.art)) return def.art;
  return kind === 'INF' && def.tags.includes('MYSTIC') && !def.tags.includes('INFANTRY') ? 'feather' : fb;
}

interface Fx {
  kind: 'BALL' | 'BULLET' | 'ARROW' | 'RIDER' | 'POISON' | 'FIRE' | 'SHIELD' | 'HEAL' | 'BOOM' | 'SMOKE' | 'TEXT' | 'SPARK' | 'DEBRIS' | 'FLASH';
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
  vx?: number;
  vy?: number;
}

function poly(c: Ctx, pts: number[], fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
}

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function crenelTex(c: Ctx, x0: number, x1: number, y: number, col: string): void {
  c.fillStyle = col;
  for (let x = x0; x < x1 - 4; x += 9) c.fillRect(x, y - 6, 5, 6);
}

function planks(c: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  c.strokeStyle = 'rgba(40,25,10,0.35)';
  c.lineWidth = 0.8;
  c.beginPath();
  for (let x = x0 + 7; x < x1; x += 7) {
    c.moveTo(x, y0);
    c.lineTo(x, y1);
  }
  c.stroke();
  c.fillStyle = 'rgba(40,25,10,0.3)';
  for (let y = y0 + 14; y < y1; y += 30) c.fillRect(x0, y, x1 - x0, 2);
}

function stakes(c: Ctx, x0: number, x1: number, y: number, col: string): void {
  for (let x = x0; x < x1 - 3; x += 7) poly(c, [x, y, x + 3.5, y - 8, x + 7, y], col);
}

function brickTex(c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string): void {
  c.strokeStyle = col;
  c.lineWidth = 0.6;
  c.beginPath();
  for (let y = y0 + 8, r = 0; y < y1; y += 8, r++) {
    c.moveTo(x0, y);
    c.lineTo(x1, y);
    for (let x = x0 + (r % 2 ? 7 : 0); x < x1; x += 14) {
      c.moveTo(x, y);
      c.lineTo(x, y - 8);
    }
  }
  c.stroke();
}

/** Pevnost z boku, otočená doprava (nepřítel se zrcadlí) */
export function drawSideFort(c: Ctx, color: string, t: number, hpFrac: number, dead: number, age: number): void {
  // věk 0 = dřevěná pevnost, 1 = kamenný hrad, 2 = císařská citadela
  const wood = age === 0;
  const stone = wood ? '#a87a4f' : age === 2 ? '#ece5d4' : '#d8cfbd';
  const stoneD = wood ? '#8f6540' : age === 2 ? '#d3c9b2' : '#b9ae98';
  const stoneB = wood ? '#7a5434' : age === 2 ? '#bdb197' : '#a3977f';
  const bricks = (cc: Ctx, x0: number, y0: number, x1: number, y1: number, col: string) => (wood ? planks(cc, x0, y0, x1, y1) : brickTex(cc, x0, y0, x1, y1, col));
  const crenels = (cc: Ctx, x0: number, x1: number, y: number, col: string) => (wood ? stakes(cc, x0, x1, y, col) : crenelTex(cc, x0, x1, y, col));
  const roof = color;
  c.save();
  if (dead > 0) {
    // zřícení: pevnost se propadá a naklání
    c.translate(84, GY);
    c.rotate(-0.06 * dead);
    c.translate(-84, -GY + dead * 30);
  }
  // hlavní věž (vzadu)
  c.fillStyle = stoneB;
  c.fillRect(22, 58, 48, 50);
  bricks(c, 22, 58, 70, 108, 'rgba(0,0,0,0.12)');
  c.fillStyle = 'rgba(0,0,0,0.12)';
  c.fillRect(60, 58, 10, 50);
  poly(c, [17, 60, 46, 30, 75, 60], roof);
  poly(c, [46, 30, 75, 60, 58, 60], shade(roof, -0.25));
  c.fillStyle = '#3a2f26';
  c.fillRect(42, 70, 8, 12);
  // vlajka
  c.fillStyle = '#4a3a2a';
  c.fillRect(45, 6, 2, 26);
  const w = Math.sin(t * 4) * 2;
  poly(c, [47, 7, 66, 10 + w, 64, 16 + w, 47, 19], color);
  // hlavní hradba s posádkou
  c.fillStyle = stone;
  c.fillRect(4, 104, 140, GY - 104);
  bricks(c, 4, 104, 144, GY, 'rgba(0,0,0,0.1)');
  crenels(c, 4, 144, 104, stone);
  c.fillStyle = 'rgba(255,255,255,0.2)';
  c.fillRect(4, 104, 140, 2);
  // římsy mezi patry
  for (const y of [144, 184, 224]) {
    c.fillStyle = stoneB;
    c.fillRect(2, y - 2, 144, 4);
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.fillRect(2, y - 2, 144, 1);
  }
  // sokl
  c.fillStyle = stoneB;
  c.fillRect(2, 226, 144, GY - 226);
  bricks(c, 2, 226, 146, GY, 'rgba(0,0,0,0.15)');
  // přední věž s bránou
  c.fillStyle = stoneD;
  c.fillRect(140, 82, 28, GY - 82);
  bricks(c, 140, 82, 168, GY, 'rgba(0,0,0,0.12)');
  c.fillStyle = 'rgba(0,0,0,0.13)';
  c.fillRect(161, 82, 7, GY - 82);
  crenels(c, 140, 170, 82, stoneD);
  poly(c, [136, 80, 154, 54, 172, 80], roof);
  poly(c, [154, 54, 172, 80, 161, 80], shade(roof, -0.25));
  c.fillStyle = '#3a2f26';
  c.fillRect(151, 100, 6, 10);
  c.fillRect(151, 150, 6, 10);
  c.fillStyle = '#4a3a2a';
  c.beginPath();
  c.moveTo(145, GY);
  c.lineTo(145, 226);
  c.arc(154, 226, 9, Math.PI, 0);
  c.lineTo(163, GY);
  c.closePath();
  c.fill();
  c.strokeStyle = '#2b2118';
  c.lineWidth = 1;
  for (let x = 148; x < 163; x += 4) {
    c.beginPath();
    c.moveTo(x, 220);
    c.lineTo(x, GY);
    c.stroke();
  }
  // poškození: praskliny, černé skvrny
  if (hpFrac < 0.66) {
    c.strokeStyle = 'rgba(40,30,25,0.7)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(8, 106);
    c.lineTo(14, 120);
    c.lineTo(10, 132);
    c.moveTo(146, 90);
    c.lineTo(152, 110);
    c.lineTo(148, 124);
    c.lineTo(156, 140);
    c.stroke();
  }
  if (hpFrac < 0.33) {
    c.fillStyle = 'rgba(30,25,20,0.4)';
    c.beginPath();
    c.ellipse(150, 190, 10, 14, 0.3, 0, Math.PI * 2);
    c.ellipse(40, 66, 9, 10, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (age === 2) {
    // zlaté lemování a praporce
    c.fillStyle = '#e0b43a';
    c.fillRect(4, 106, 140, 2);
    c.fillRect(140, 84, 28, 2);
    poly(c, [44, 30, 46, 22, 48, 30], '#f6d365');
    poly(c, [152, 54, 154, 46, 156, 54], '#f6d365');
    for (const [x, y] of [[20, 104], [124, 104]] as const) {
      c.fillStyle = '#4a3a2a';
      c.fillRect(x, y - 22, 1.6, 22);
      const ww = Math.sin(t * 4 + x) * 1.5;
      poly(c, [x + 1.6, y - 22, x + 12, y - 19 + ww, x + 1.6, y - 15], color);
    }
  }
  c.restore();
}

export class SideBattleScene {
  private bg: HTMLCanvasElement | null = null;
  private bgScale = 0;
  private fx: Fx[] = [];
  private seen = 0;
  private now = 0;
  private flash = new Map<string, number>();
  /** poslední vystřelený projektil předmětu – při velmi rychlé palbě se animace zředí (čísla zůstávají přesná) */
  private lastShot = new Map<string, number>();
  private hitAt: [number, number] = [-9, -9];
  private deadAt: [number, number] = [-1, -1];
  private unitPos = new Map<string, { x: number; y: number; kind: FieldKind | null; n: number }>();
  private layoutDone = false;
  private rng: Rng;
  private hills: number[][] = [];
  private tufts: { x: number; y: number; s: number }[] = [];
  private trees: { x: number; y: number; s: number; round: boolean }[] = [];

  constructor(
    seed: number,
    private colors: [string, string],
    portrait = false,
  ) {
    PORTRAIT = portrait;
    this.rng = new Rng(seed);
    const r = this.rng;
    for (let layer = 0; layer < 2; layer++) {
      const pts: number[] = [];
      const base = layer === 0 ? 150 : 196;
      const amp = layer === 0 ? 50 : 22;
      for (let x = -200; x <= SW + 200; x += layer === 0 ? 40 : 30) pts.push(x, base - r.next() * amp);
      this.hills.push(pts);
    }
    for (let i = 0; i < 40; i++) this.tufts.push({ x: r.next() * SW, y: GRASS_TOP + 4 + r.next() * (SHORE - GRASS_TOP - 8), s: 0.6 + r.next() * 0.6 });
    for (let i = 0; i < 22; i++) this.trees.push({ x: -100 + r.next() * (SW + 200), y: 200 + r.next() * 24, s: 0.6 + r.next() * 0.5, round: r.next() < 0.4 });
    this.trees.sort((a, b) => a.y - b.y);
  }

  private buildBg(scale: number): void {
    const pad = 220;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil((SW + pad * 2) * scale);
    cv.height = Math.ceil(SHORE * scale);
    const c = cv.getContext('2d')!;
    c.scale(scale, scale);
    c.translate(pad, 0);
    // vzdálené hory
    const [far, near] = this.hills;
    c.fillStyle = '#9db8c9';
    c.beginPath();
    c.moveTo(far[0], SHORE);
    for (let i = 0; i < far.length; i += 2) c.lineTo(far[i], far[i + 1]);
    c.lineTo(far[far.length - 2], SHORE);
    c.closePath();
    c.fill();
    // sněhové čepice
    for (let i = 2; i < far.length - 2; i += 2) {
      if (far[i + 1] < far[i - 1] && far[i + 1] < far[i + 3] && far[i + 1] < 120) {
        poly(c, [far[i] - 8, far[i + 1] + 8, far[i], far[i + 1], far[i] + 8, far[i + 1] + 8], '#eef4f7');
      }
    }
    // bližší kopce
    c.fillStyle = '#7fb069';
    c.beginPath();
    c.moveTo(near[0], SHORE);
    for (let i = 0; i < near.length; i += 2) {
      const xm = i + 2 < near.length ? (near[i] + near[i + 2]) / 2 : near[i];
      const ym = i + 2 < near.length ? (near[i + 1] + near[i + 3]) / 2 : near[i + 1];
      c.quadraticCurveTo(near[i], near[i + 1], xm, ym);
    }
    c.lineTo(near[near.length - 2], SHORE);
    c.closePath();
    c.fill();
    // stromy
    for (const t of this.trees) {
      if (t.round) {
        c.fillStyle = '#5b3a1e';
        c.fillRect(t.x - 1, t.y - 8 * t.s, 2, 8 * t.s);
        c.fillStyle = '#4f8f3a';
        c.beginPath();
        c.arc(t.x, t.y - 12 * t.s, 7 * t.s, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.12)';
        c.beginPath();
        c.arc(t.x - 2 * t.s, t.y - 14 * t.s, 3 * t.s, 0, Math.PI * 2);
        c.fill();
      } else {
        poly(c, [t.x - 7 * t.s, t.y, t.x, t.y - 24 * t.s, t.x + 7 * t.s, t.y], '#2f6b3a');
        poly(c, [t.x, t.y - 24 * t.s, t.x + 7 * t.s, t.y, t.x + 2 * t.s, t.y], '#265a30');
      }
    }
    // pole (louka)
    const g = c.createLinearGradient(0, GRASS_TOP, 0, SHORE);
    g.addColorStop(0, '#8cc265');
    g.addColorStop(1, '#6aa14a');
    c.fillStyle = g;
    c.fillRect(-pad, GRASS_TOP, SW + pad * 2, SHORE - GRASS_TOP);
    // cesta
    c.fillStyle = 'rgba(196,160,108,0.55)';
    c.beginPath();
    c.ellipse(SW / 2, 248, SW / 2 - 40, 8, 0, 0, Math.PI * 2);
    c.fill();
    for (const tf of this.tufts) {
      c.strokeStyle = '#4e8a35';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(tf.x - 2 * tf.s, tf.y);
      c.lineTo(tf.x - 3 * tf.s, tf.y - 4 * tf.s);
      c.moveTo(tf.x, tf.y);
      c.lineTo(tf.x, tf.y - 5 * tf.s);
      c.moveTo(tf.x + 2 * tf.s, tf.y);
      c.lineTo(tf.x + 3 * tf.s, tf.y - 4 * tf.s);
      c.stroke();
    }
    // břeh
    c.fillStyle = '#d9c38c';
    c.fillRect(-pad, SHORE - 4, SW + pad * 2, 6);
    this.bg = cv;
    this.bgScale = scale;
  }

  private layoutUnits(cb: Combat): void {
    if (this.layoutDone) return;
    this.layoutDone = true;
    for (const side of [0, 1] as const) {
      const counts: Record<FieldKind, number> = { INF: 0, CAV: 0, ART: 0, SHIP: 0 };
      const items = [...cb.sides[side].items].sort((a, b) => a.eff.idx - b.eff.idx);
      for (const it of items) {
        const kind = fieldKind(it);
        let x: number;
        let y: number;
        if (!kind) {
          const p = emplacement(side, it.eff.idx);
          this.unitPos.set(`${side}_${it.eff.idx}`, { ...p, kind: null, n: 1 });
          continue;
        }
        const raw = counts[kind]++;
        // na bojišti jen několik skupin, další předměty stejného typu se k nim přidají
        const cap = { INF: 4, CAV: 3, ART: 2, SHIP: 3 }[kind];
        const i = raw % cap;
        const extra = raw >= cap;
        if (kind === 'SHIP') {
          x = (PORTRAIT ? 196 : 214) + i * 50;
          y = 284 + (i % 2) * 8;
        } else {
          const base = PORTRAIT ? { INF: 226, CAV: 204, ART: 184 }[kind] : { INF: 262, CAV: 234, ART: 200 }[kind];
          x = base - Math.floor(i / 2) * (kind === 'ART' ? 22 : 18) + (i % 2) * 8;
          y = 240 + (i % 2) * 14 - (kind === 'CAV' ? 3 : 0);
        }
        this.unitPos.set(`${side}_${it.eff.idx}`, { ...M(side, x, y), kind, n: extra ? 0 : kind === 'INF' ? 2 : 1 });
      }
    }
  }

  private posOf(side: 0 | 1, idx: number): { x: number; y: number } {
    const p = this.unitPos.get(`${side}_${idx}`);
    if (!p) return emplacement(side, idx);
    return p.kind ? { x: p.x + (side === 0 ? 8 : -8), y: p.y - 14 } : { x: p.x, y: p.y };
  }

  private ingest(cb: Combat): void {
    for (; this.seen < cb.events.length; this.seen++) this.spawn(cb.events[this.seen]);
    // průběžné tiky (hoření, jed, regenerace) ukazuje lišta nahoře – bez létajících čísel

    for (const si of [0, 1] as const) {
      if (cb.sides[si].hp <= 0 && this.deadAt[si] < 0) {
        this.deadAt[si] = this.now;
        const c = fortTarget(si);
        for (let i = 0; i < 9; i++)
          this.fx.push({ kind: 'BOOM', x0: c.x + (Math.random() - 0.5) * 110, y0: c.y + (Math.random() - 0.5) * 90, x1: 0, y1: 0, t0: this.now + i * 0.12, dur: 0.6, color: i % 2 ? '#ffb347' : '#ff6b1a', size: 26 + Math.random() * 18 });
        for (let i = 0; i < 16; i++)
          this.fx.push({ kind: 'DEBRIS', x0: c.x + (Math.random() - 0.5) * 60, y0: c.y - 20, x1: 0, y1: 0, t0: this.now + Math.random() * 0.4, dur: 1.4, color: '#a3977f', vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 120 });
        for (let i = 0; i < 10; i++)
          this.fx.push({ kind: 'SMOKE', x0: c.x + (Math.random() - 0.5) * 100, y0: c.y + Math.random() * 40, x1: 0, y1: 0, t0: this.now + 0.3 + i * 0.15, dur: 2.2, color: '#555', size: 16 });
        this.fx.push({ kind: 'FLASH', x0: 0, y0: 0, x1: 0, y1: 0, t0: this.now, dur: 0.35, color: '#fff' });
      }
    }
  }

  private spawn(e: CombatEvent): void {
    const def = ITEM_MAP[e.itemId];
    if (!def) return;
    const from = this.posOf(e.side, e.idx);
    const foe = fortTarget((1 - e.side) as 0 | 1);
    const me = fortTarget(e.side);
    const key = `${e.side}_${e.idx}`;
    this.flash.set(key, this.now);
    const thin = this.now - (this.lastShot.get(key) ?? -9) < 0.12;
    if (!thin) this.lastShot.set(key, this.now);
    const tx = foe.x + (Math.random() - 0.5) * 70;
    const ty = foe.y + (Math.random() - 0.5) * 60;
    const tags = def.tags;
    const has = (k: string) => e.kinds.includes(k as never);
    if (has('DMG') || has('BURN') || has('POISON')) {
      let kind: Fx['kind'] = 'BULLET';
      let dur = 0.32;
      let arc = 6;
      if (tags.includes('ARTILLERY') || tags.includes('NAVAL')) {
        kind = 'BALL';
        dur = 0.8;
        arc = 60;
      } else if (tags.includes('MYSTIC')) {
        kind = has('POISON') && !has('DMG') ? 'POISON' : 'ARROW';
        dur = 0.6;
        arc = 46;
      } else if (tags.includes('CAVALRY')) {
        kind = 'RIDER';
        dur = 0.7;
        arc = 0;
      }
      if (has('BURN') && !has('DMG')) {
        kind = 'BALL';
        arc = 55;
        dur = 0.7;
      }
      const col = has('BURN') ? '#ff7a1a' : has('POISON') ? '#7bd389' : '#f4f0e6';
      if (thin) {
        /* zředěná animace: bez projektilu a kouře */
      } else if (kind === 'RIDER') this.fx.push({ kind, x0: from.x, y0: from.y + 10, x1: foe.x + (e.side === 0 ? -50 : 50), y1: 246 + tierY((1 - e.side) as 0 | 1), t0: this.now, dur, color: col, art: fieldArt('CAV', def) });
      else this.fx.push({ kind, x0: from.x, y0: from.y, x1: tx, y1: ty, t0: this.now, dur, color: col, arc, art: def.art });
      const dir = e.side === 0 ? 1 : -1;
      if (!thin) this.fx.push({ kind: 'SMOKE', x0: from.x + dir * 10, y0: from.y - 2, x1: 0, y1: 0, t0: this.now, dur: 0.7, color: '#e7e2d8', size: kind === 'BALL' ? 9 : 5 });
      if (e.dmg > 0) {
        const showNum = getSettings().dmgNumbers;
        const hx = kind === 'RIDER' ? foe.x + (e.side === 0 ? -40 : 40) : tx;
        const hy = kind === 'RIDER' ? 220 + tierY((1 - e.side) as 0 | 1) : ty;
        if (showNum)
          this.fx.push({
          kind: 'TEXT',
          x0: hx,
          y0: hy - 14,
          x1: 0,
          y1: 0,
          t0: this.now + dur,
          dur: 1.1,
          color: e.crit ? '#ffd43b' : e.side === 1 ? '#ff7b7b' : '#ffffff',
          text: `${e.crit ? '‼ ' : ''}${Math.round(e.dmg)}`,
          size: e.crit ? 19 : 14,
        });
        this.fx.push({ kind: 'BOOM', x0: hx, y0: hy, x1: 0, y1: 0, t0: this.now + dur, dur: 0.45, color: kind === 'BALL' ? '#ffb347' : '#fff3c4', size: kind === 'BALL' ? 22 : 10 });
        if (kind === 'BALL')
          for (let i = 0; i < 4; i++) this.fx.push({ kind: 'DEBRIS', x0: hx, y0: hy, x1: 0, y1: 0, t0: this.now + dur, dur: 0.8, color: '#b9ae98', vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60 });
        const victim = (1 - e.side) as 0 | 1;
        this.hitAt[victim] = Math.max(this.hitAt[victim], this.now + dur);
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
    const want = Math.min(4, Math.max(1, Math.round(scale * 2) / 2));
    if (!this.bg || this.bgScale !== want) this.buildBg(want);
    // obloha
    const g = c.createLinearGradient(0, -200, 0, GRASS_TOP);
    g.addColorStop(0, '#5fa8de');
    g.addColorStop(1, '#cfe9f7');
    c.fillStyle = g;
    c.fillRect(-3000, -3000, 6000 + SW, 3000 + GRASS_TOP);
    // slunce
    c.fillStyle = 'rgba(255,244,190,0.9)';
    c.beginPath();
    c.arc(WW() * 0.78, 70, 16, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,244,190,0.25)';
    c.beginPath();
    c.arc(WW() * 0.78, 70, 26, 0, Math.PI * 2);
    c.fill();
    this.drawClouds(c, realTime);
    c.drawImage(this.bg!, -220, 0, SW + 440, SHORE);
    let seaY = SHORE;
    if (PORTRAIT) {
      // horní terasa: jezírko, svah a dolní louka
      c.fillStyle = '#4f9fd1';
      c.fillRect(-3000, SHORE, 6000, 34);
      c.fillStyle = '#d9c38c';
      c.fillRect(-3000, SHORE + 32, 6000, 5);
      const hg = c.createLinearGradient(0, SHORE + 36, 0, TIER + GRASS_TOP);
      hg.addColorStop(0, '#5d9443');
      hg.addColorStop(1, '#7fb069');
      c.fillStyle = hg;
      c.fillRect(-3000, SHORE + 36, 6000, TIER + GRASS_TOP - SHORE - 36);
      for (const t of this.trees) {
        const ty = t.y + 120;
        poly(c, [t.x * 0.7 - 7 * t.s, ty, t.x * 0.7, ty - 24 * t.s, t.x * 0.7 + 7 * t.s, ty], '#2f6b3a');
      }
      const b = this.bg!;
      const sc = this.bgScale;
      c.drawImage(b, 0, GRASS_TOP * sc, b.width, (SHORE - GRASS_TOP) * sc, -220, TIER + GRASS_TOP, SW + 440, SHORE - GRASS_TOP);
      seaY = TIER + SHORE;
    }
    // moře vpředu (nekonečně dolů)
    const wg = c.createLinearGradient(0, seaY, 0, seaY + 80);
    wg.addColorStop(0, '#4f9fd1');
    wg.addColorStop(1, '#2d6f9e');
    c.fillStyle = wg;
    c.fillRect(-3000, seaY, 6000 + SW, 3000);
    for (let i = 0; i < 26; i++) {
      const k = (realTime * 0.35 + i * 0.37) % 1;
      const x = ((i * 53) % (SW + 80)) - 40 + k * 12;
      const y = seaY + 8 + ((i * 17) % 50);
      c.strokeStyle = `rgba(255,255,255,${0.45 * Math.sin(k * Math.PI)})`;
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 10, y);
      c.stroke();
    }
    // pevnosti (vzdálenější první)
    for (const si of [1, 0] as const) {
      const s = cb.sides[si];
      const shake = Math.max(0, this.hitAt[si] - realTime + 0.18) > 0 && this.hitAt[si] <= realTime ? Math.sin(realTime * 80) * 1.6 : 0;
      const dead = this.deadAt[si] >= 0 ? Math.min(1, (realTime - this.deadAt[si]) / 1.2) : 0;
      c.save();
      c.translate(shake, tierY(si));
      if (si === 1) {
        c.translate(WW(), 0);
        c.scale(-1, 1);
      }
      drawSideFort(c, this.colors[si], realTime, Math.max(0, s.hp / s.maxHp), dead, s.setup.level >= 7 ? 2 : s.setup.level >= 4 ? 1 : 0);
      c.restore();
      if (!dead) this.drawGarrison(c, si, cb);
    }
    this.drawStatus(c, cb, realTime);
    this.drawField(c, cb);
    this.drawFx(c);
  }

  private drawClouds(c: Ctx, t: number): void {
    for (let i = 0; i < 5; i++) {
      const x = ((t * 5 + i * 170) % (SW + 300)) - 150;
      const y = 40 + (i % 3) * 26;
      c.fillStyle = 'rgba(255,255,255,0.88)';
      c.beginPath();
      c.ellipse(x, y, 26, 9, 0, 0, Math.PI * 2);
      c.ellipse(x + 16, y - 6, 16, 10, 0, 0, Math.PI * 2);
      c.ellipse(x - 12, y - 3, 12, 7, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  private flameAt(c: Ctx, x: number, y: number, s: number): void {
    poly(c, [x - 6 * s, y, x - 4 * s, y - 9 * s, x, y - 6 * s, x + 1 * s, y - 15 * s, x + 5 * s, y - 7 * s, x + 6 * s, y], '#ff6b1a');
    poly(c, [x - 3 * s, y, x - 1 * s, y - 6 * s, x + 1 * s, y - 10 * s, x + 3 * s, y - 4 * s, x + 3 * s, y], '#ffd43b');
  }

  private drawStatus(c: Ctx, cb: Combat, t: number): void {
    for (const si of [0, 1] as const) {
      const s = cb.sides[si];
      const fc = fortTarget(si);
      if (s.shield > 0 && s.hp > 0) {
        const a = Math.min(0.3, 0.1 + s.shield / (s.maxHp * 2));
        c.save();
        c.globalAlpha = a + Math.sin(t * 3) * 0.03;
        c.fillStyle = '#9fc5ff';
        c.beginPath();
        c.ellipse(fc.x, fc.y + 86, 88, 170, 0, Math.PI, 0);
        c.fill();
        c.globalAlpha = Math.min(0.8, a * 2.4);
        c.strokeStyle = '#dbe9ff';
        c.lineWidth = 2;
        c.stroke();
        c.restore();
      }
      if (s.burn > 0) {
        for (let i = 0; i < Math.min(7, 1 + Math.floor(s.burn / 5)); i++) {
          const fx = fc.x - 55 + ((i * 37) % 110);
          const fy = fc.y + 8 - ((i * 29) % 60);
          this.flameAt(c, fx, fy, 0.9 + Math.sin(t * 9 + i) * 0.15);
        }
      }
      if (s.poison > 0) {
        for (let i = 0; i < Math.min(9, 2 + Math.floor(s.poison / 4)); i++) {
          const k = (t * 0.4 + i / 9) % 1;
          c.fillStyle = `rgba(123,211,137,${0.55 * (1 - k)})`;
          c.beginPath();
          c.arc(fc.x - 55 + ((i * 23) % 110), fc.y + 36 - k * 70, 3 + k * 5, 0, Math.PI * 2);
          c.fill();
        }
      }
      // kouř z poškozené pevnosti
      const frac = s.hp / s.maxHp;
      if (frac < 0.5) {
        for (let i = 0; i < (frac < 0.25 ? 4 : 2); i++) {
          const k = (t * 0.3 + i * 0.27) % 1;
          c.fillStyle = `rgba(70,64,60,${0.45 * (1 - k)})`;
          c.beginPath();
          c.arc(fc.x - 30 + i * 22 + k * 10, fc.y - 44 - k * 60, 6 + k * 12, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
  }

  private drawGarrison(c: Ctx, side: 0 | 1, cb: Combat): void {
    const sd = cb.sides[side];
    const unlocked = sd.setup.unlocked;
    const h = CELL / 2;
    for (let idx = 0; idx < 12; idx++) {
      const p = emplacement(side, idx);
      const slotType = sd.setup.slots[idx]?.type ?? 'NORMAL';
      if (idx >= unlocked) {
        // zazděné okno
        c.fillStyle = 'rgba(90,80,65,0.35)';
        c.fillRect(p.x - h + 4, p.y - h + 4, CELL - 8, CELL - 8);
        continue;
      }
      const it = sd.byIdx.get(idx);
      const fl = it ? this.flash.get(`${side}_${idx}`) : undefined;
      const k = fl !== undefined ? Math.max(0, 1 - (this.now - fl) / 0.35) : 0;
      // výklenek
      c.fillStyle = 'rgba(40,30,22,0.75)';
      roundRect(c, p.x - h - 1, p.y - h - 1, CELL + 2, CELL + 2, 4);
      c.fill();
      if (slotType !== 'NORMAL') {
        c.strokeStyle = SLOT_INFO[slotType].color;
        c.lineWidth = 2;
        roundRect(c, p.x - h - 1, p.y - h - 1, CELL + 2, CELL + 2, 4);
        c.stroke();
      }
      if (!it) continue;
      const def = it.eff.def;
      const grow = k * 3;
      const col = RARITY_COLOR[def.rarity];
      const g = c.createLinearGradient(0, p.y - h, 0, p.y + h);
      g.addColorStop(0, col);
      g.addColorStop(1, shade(col, -0.35));
      c.fillStyle = g;
      roundRect(c, p.x - h + 1 - grow, p.y - h + 1 - grow, CELL - 2 + grow * 2, CELL - 2 + grow * 2, 3);
      c.fill();
      if (k > 0) {
        c.strokeStyle = `rgba(255,240,170,${k})`;
        c.lineWidth = 2;
        c.stroke();
      }
      // nabíjení – ukazatel stoupá zdola
      if (it.eff.cooldown) {
        const frac = Math.min(1, it.timer / it.eff.cooldown);
        c.fillStyle = side === 0 ? 'rgba(255,212,59,0.35)' : 'rgba(255,120,120,0.35)';
        const hh = (CELL - 2) * frac;
        c.fillRect(p.x - h + 1, p.y + h - 1 - hh, CELL - 2, hh);
      }
      c.save();
      c.translate(p.x, p.y);
      if (side === 1) c.scale(-1, 1);
      const sz = CELL - 4 + grow * 2;
      c.drawImage(artCanvas(def.art, 64), -sz / 2, -sz / 2, sz, sz);
      c.restore();
      if (it.eff.item.star > 1) {
        c.font = 'bold 8px Georgia, serif';
        c.textAlign = 'left';
        c.textBaseline = 'top';
        c.fillStyle = '#ffd43b';
        c.strokeStyle = '#1c1917';
        c.lineWidth = 2;
        const st = '★'.repeat(it.eff.item.star);
        c.strokeText(st, p.x - h + 2, p.y - h + 1);
        c.fillText(st, p.x - h + 2, p.y - h + 1);
      }
    }
  }

  /** Který předmět je na daném místě scény (pro klepnutí) */
  hitTest(cb: Combat, x: number, y: number): { side: 0 | 1; idx: number } | null {
    for (const side of [0, 1] as const) {
      for (const it of cb.sides[side].items) {
        const e = emplacement(side, it.eff.idx);
        if (Math.abs(x - e.x) <= CELL / 2 + 2 && Math.abs(y - e.y) <= CELL / 2 + 2) return { side, idx: it.eff.idx };
        const u = this.unitPos.get(`${side}_${it.eff.idx}`);
        if (u?.kind && Math.abs(x - u.x) < 20 && y < u.y + 6 && y > u.y - 34) return { side, idx: it.eff.idx };
      }
    }
    return null;
  }

  private cdBar(c: Ctx, x: number, y: number, side: 0 | 1, it: LiveItem): void {
    const frac = Math.min(1, it.timer / (it.eff.cooldown || 1));
    c.fillStyle = 'rgba(20,15,10,0.75)';
    c.fillRect(x - 11, y, 22, 4);
    c.fillStyle = side === 0 ? '#ffd43b' : '#ff8a8a';
    c.fillRect(x - 10.5, y + 0.5, 21 * frac, 3);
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
      const fl = this.flash.get(`${side}_${it.eff.idx}`);
      const k = fl !== undefined ? Math.max(0, 1 - (this.now - fl) / 0.4) : 0;
      const dead = cb.sides[side].hp <= 0;
      const won = cb.finished && !dead && cb.sides[(1 - side) as 0 | 1].hp <= 0;
      const dir = side === 0 ? 1 : -1;
      const img = artCanvas(fieldArt(p.kind!, it.eff.def), 64);
      const size = p.kind === 'SHIP' ? 50 : p.kind === 'ART' ? 38 : p.kind === 'CAV' ? 34 : 30;
      // výpad vpřed při výstřelu (děla se naopak zpětně odrazí)
      const push = p.kind === 'ART' || p.kind === 'SHIP' ? -k * 5 : p.kind === 'CAV' ? k * 10 : k * 3;
      const bob = p.kind === 'SHIP' ? Math.sin(this.now * 2 + p.x) * 2 : 0;
      const cheer = won ? Math.abs(Math.sin(this.now * 6 + p.x)) * 4 : 0;
      for (let j = 0; j < p.n; j++) {
        const ox = (j - (p.n - 1) / 2) * 13 * dir;
        const oy = (j % 2) * 4;
        const x = p.x + ox + push * dir;
        const y = p.y + oy + bob - cheer;
        if (p.kind !== 'SHIP') {
          c.fillStyle = 'rgba(0,0,0,0.25)';
          c.beginPath();
          c.ellipse(x, p.y + oy + 1, size * 0.32, size * 0.09, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.save();
        if (dead) c.globalAlpha = 0.3;
        c.translate(x, y);
        if (side === 1) c.scale(-1, 1);
        if (dead) c.rotate(0.9);
        c.drawImage(img, -size / 2, -size + (p.kind === 'SHIP' ? size * 0.35 : 2), size, size);
        c.restore();
      }
      // praporek strany
      const fy = p.y - size - 6 + bob;
      c.fillStyle = '#3a2f26';
      c.fillRect(p.x - 1, fy, 1.6, 12);
      poly(c, [p.x + 0.6, fy, p.x + 0.6 + 10 * dir, fy + 3, p.x + 0.6, fy + 6], this.colors[side]);
      if (it.eff.cooldown && !dead) this.cdBar(c, p.x, p.y + 6 + (p.kind === 'SHIP' ? 6 : 0), side, it);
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
          c.fillStyle = f.color === '#ff7a1a' ? '#ff7a1a' : '#2b2b33';
          c.beginPath();
          c.arc(x, y, 3.6, 0, Math.PI * 2);
          c.fill();
          if (f.color === '#ff7a1a') this.flameAt(c, x, y + 2, 0.55);
          break;
        case 'BULLET': {
          const dx = f.x1 - f.x0;
          const dy = f.y1 - f.y0;
          const len = Math.hypot(dx, dy) || 1;
          c.strokeStyle = 'rgba(255,240,200,0.95)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x - (dx / len) * 16, y - (dy / len) * 16);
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
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
          c.lineTo(x, y);
          c.stroke();
          c.fillStyle = f.color;
          c.beginPath();
          c.arc(x, y, 1.7, 0, Math.PI * 2);
          c.fill();
          break;
        }
        case 'RIDER': {
          const img = artCanvas(f.art ?? 'horse', 64);
          const bob = Math.abs(Math.sin(k * 26)) * 3;
          c.save();
          c.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
          c.translate(x, y - bob);
          if (f.x1 < f.x0) c.scale(-1, 1);
          c.drawImage(img, -15, -28, 30, 30);
          c.restore();
          c.fillStyle = 'rgba(200,170,120,0.4)';
          c.beginPath();
          c.arc(x - (f.x1 - f.x0) * 0.05, y, 5 + k * 3, 0, Math.PI * 2);
          c.fill();
          break;
        }
        case 'POISON':
          for (let i = 0; i < 5; i++) {
            c.fillStyle = `rgba(123,211,137,${0.6 * (1 - k * 0.5)})`;
            c.beginPath();
            c.arc(x + Math.sin(i * 2 + k * 6) * 6, y + Math.cos(i * 3) * 4, 2.5 + k * 2, 0, Math.PI * 2);
            c.fill();
          }
          break;
        case 'FIRE':
          for (let i = 0; i < 4; i++) this.flameAt(c, f.x0 - 30 + i * 20, f.y0 - k * 10, (1 - k) * 1.2);
          break;
        case 'SHIELD':
          c.save();
          c.globalAlpha = 0.7 * (1 - k);
          c.strokeStyle = f.color;
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(f.x0, f.y0 + 86, 80 + k * 14, 160 + k * 14, 0, Math.PI, 0);
          c.stroke();
          c.restore();
          break;
        case 'HEAL':
          for (let i = 0; i < 6; i++) {
            const px = f.x0 - 50 + i * 20;
            const py = f.y0 - k * 50 - (i % 2) * 12;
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
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const rr = i % 2 ? r * 0.55 : r;
            pts.push(f.x0 + Math.cos(a) * rr, f.y0 + Math.sin(a) * rr);
          }
          poly(c, pts, f.color);
          c.fillStyle = 'rgba(255,250,220,0.9)';
          c.beginPath();
          c.arc(f.x0, f.y0, r * 0.3 * (1 - k), 0, Math.PI * 2);
          c.fill();
          c.restore();
          break;
        }
        case 'DEBRIS': {
          const tt = k * f.dur;
          const dx = f.x0 + (f.vx ?? 0) * tt;
          const dy = f.y0 + (f.vy ?? 0) * tt + 260 * tt * tt;
          if (dy > f.y0 + 110) break;
          c.save();
          c.translate(dx, dy);
          c.rotate(tt * 8);
          c.fillStyle = f.color;
          c.fillRect(-2.5, -2, 5, 4);
          c.restore();
          break;
        }
        case 'SMOKE': {
          const s = f.size ?? 5;
          c.fillStyle = f.color === '#555' ? `rgba(60,55,50,${0.55 * (1 - k)})` : `rgba(235,230,220,${0.75 * (1 - k)})`;
          c.beginPath();
          c.arc(f.x0 + k * 8, f.y0 - k * 16, s * (0.8 + k * 1.4), 0, Math.PI * 2);
          c.fill();
          break;
        }
        case 'SPARK':
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + k * 2;
            c.fillStyle = `rgba(255,212,59,${1 - k})`;
            c.beginPath();
            c.arc(f.x0 + Math.cos(a) * (8 + k * 14), f.y0 + Math.sin(a) * (6 + k * 10), 2, 0, Math.PI * 2);
            c.fill();
          }
          break;
        case 'FLASH':
          c.fillStyle = `rgba(255,250,230,${0.55 * (1 - k)})`;
          c.fillRect(-3000, -3000, 6000 + SW, 6000);
          break;
        case 'TEXT': {
          const yy = f.y0 - k * 30;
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
