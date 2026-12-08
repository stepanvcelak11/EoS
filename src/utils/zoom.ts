import { getSettings } from './settings';
// Zvětšení celého rozhraní na velkých obrazovkách (Full HD, 4K, velké tablety)
let z = 1;

export function uiZoom(): number {
  return z;
}

/** Velikost okna v jednotkách rozhraní (po zvětšení) */
export function viewSize(): { w: number; h: number } {
  return { w: window.innerWidth / z, h: window.innerHeight / z };
}

export function applyZoom(): void {
  const root = document.getElementById('root');
  if (!root) return;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cap = fine ? 2 : 1.35; // dotykové tablety jen mírně
  const auto = w > h ? Math.max(1, Math.min(cap, Math.min(w / 1150, h / 700))) : 1;
  const next = Math.max(0.75, Math.min(2.4, auto * getSettings().uiScale));
  z = Math.round(next * 100) / 100;
  (root.style as CSSStyleDeclaration & { zoom: string }).zoom = z === 1 ? '' : String(z);
}
