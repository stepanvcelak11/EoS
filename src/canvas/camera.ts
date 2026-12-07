// Kamera s posunem a přiblížením (myš, kolečko, dotyk, pinch)
export class Camera {
  zoom = 1;
  panX = 0;
  panY = 0;
  base = 1;
  offX = 0;
  offY = 0;
  cw = 1;
  ch = 1;
  constructor(public worldW: number, public worldH: number, public minZoom = 0.8, public maxZoom = 2.6) {}

  fit(cw: number, ch: number, pad = 0.98): void {
    this.cw = cw;
    this.ch = ch;
    this.base = Math.min(cw / this.worldW, ch / this.worldH) * pad;
    this.clamp();
    this.update();
  }

  private update(): void {
    const s = this.scale;
    this.offX = (this.cw - this.worldW * s) / 2 + this.panX;
    this.offY = (this.ch - this.worldH * s) / 2 + this.panY;
  }

  get scale(): number {
    return this.base * this.zoom;
  }

  clamp(): void {
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom));
    const s = this.base * this.zoom;
    const maxX = Math.max(0, (this.worldW * s - this.cw) / 2) + this.cw * 0.15;
    const maxY = Math.max(0, (this.worldH * s - this.ch) / 2) + this.ch * 0.15;
    this.panX = Math.max(-maxX, Math.min(maxX, this.panX));
    this.panY = Math.max(-maxY, Math.min(maxY, this.panY));
  }

  toWorld(sx: number, sy: number): { x: number; y: number } {
    this.update();
    return { x: (sx - this.offX) / this.scale, y: (sy - this.offY) / this.scale };
  }

  toScreen(wx: number, wy: number): { x: number; y: number } {
    this.update();
    return { x: wx * this.scale + this.offX, y: wy * this.scale + this.offY };
  }

  pan(dx: number, dy: number): void {
    this.panX += dx;
    this.panY += dy;
    this.clamp();
    this.update();
  }

  zoomAt(sx: number, sy: number, factor: number): void {
    const before = this.toWorld(sx, sy);
    this.zoom *= factor;
    this.clamp();
    this.update();
    const after = this.toScreen(before.x, before.y);
    this.panX += sx - after.x;
    this.panY += sy - after.y;
    this.clamp();
    this.update();
  }

  reset(): void {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.update();
  }

  apply(ctx: CanvasRenderingContext2D, dpr: number): void {
    this.update();
    ctx.setTransform(dpr * this.scale, 0, 0, dpr * this.scale, dpr * this.offX, dpr * this.offY);
  }
}

export interface GestureHandlers {
  onTap?: (sx: number, sy: number, e: PointerEvent) => void;
  onPointerDown?: (sx: number, sy: number, e: PointerEvent) => boolean; // true = převzít gesto (drag objektu)
  onDragMove?: (sx: number, sy: number, e: PointerEvent) => void;
  onDragEnd?: (sx: number, sy: number, e: PointerEvent) => void;
  onHover?: (sx: number, sy: number) => void;
}

/** Připojí ovládání kamery a gest na plátno. Vrací funkci pro odpojení. */
export function attachGestures(canvas: HTMLCanvasElement, cam: Camera, h: GestureHandlers): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  let mode: 'none' | 'pan' | 'object' | 'pinch' = 'none';
  let startX = 0;
  let startY = 0;
  let moved = false;
  let pinchDist = 0;
  let lastTapTime = 0;

  const local = (e: PointerEvent | WheelEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: PointerEvent) => {
    const p = local(e);
    pointers.set(e.pointerId, p);
    canvas.setPointerCapture?.(e.pointerId);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      mode = 'pinch';
      return;
    }
    startX = p.x;
    startY = p.y;
    moved = false;
    if (h.onPointerDown && h.onPointerDown(p.x, p.y, e)) mode = 'object';
    else mode = 'pan';
  };

  const move = (e: PointerEvent) => {
    const p = local(e);
    if (!pointers.has(e.pointerId)) {
      h.onHover?.(p.x, p.y);
      return;
    }
    const prev = pointers.get(e.pointerId)!;
    pointers.set(e.pointerId, p);
    if (mode === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) cam.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinchDist);
      pinchDist = d;
      return;
    }
    if (Math.hypot(p.x - startX, p.y - startY) > 7) moved = true;
    if (mode === 'pan' && moved) cam.pan(p.x - prev.x, p.y - prev.y);
    else if (mode === 'object' && moved) h.onDragMove?.(p.x, p.y, e);
    h.onHover?.(p.x, p.y);
  };

  const up = (e: PointerEvent) => {
    const p = local(e);
    pointers.delete(e.pointerId);
    if (mode === 'pinch') {
      if (pointers.size === 0) mode = 'none';
      return;
    }
    if (mode === 'object') {
      if (moved) h.onDragEnd?.(p.x, p.y, e);
      else h.onTap?.(p.x, p.y, e);
    } else if (mode === 'pan' && !moved) {
      const now = performance.now();
      if (now - lastTapTime < 300 && e.pointerType === 'touch') cam.reset();
      lastTapTime = now;
      h.onTap?.(p.x, p.y, e);
    }
    mode = 'none';
  };

  const cancel = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (mode === 'object') h.onDragEnd?.(-1, -1, e);
    mode = 'none';
  };

  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    const p = local(e);
    cam.zoomAt(p.x, p.y, e.deltaY < 0 ? 1.12 : 1 / 1.12);
  };

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', cancel);
    canvas.removeEventListener('wheel', wheel);
  };
}
