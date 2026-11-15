// Zwei Koordinatensysteme:
//  Welt    VW × VH, Maßstab SC – wird zu Beginn jeder Szene aufs Fenster gesetzt und bleibt dann stehen.
//  Fenster RW × RH             – echte Größe. Ändert sie sich mitten in der Szene, wird die Welt mit VK eingepasst.
// Die Werte sind Live-Bindings: Importeure sehen immer den aktuellen Stand.
export let VW = innerWidth, VH = innerHeight, SC = Math.min(innerHeight, innerWidth * 1.6);
export let RW = VW, RH = VH, VK = 1, DPR = 1;

export const worldX = x => (x - RW / 2) / VK + VW / 2;
export const worldY = y => (y - RH / 2) / VK + VH / 2;
export const screenX = x => (x - VW / 2) * VK + RW / 2;
export const screenY = y => (y - VH / 2) * VK + RH / 2;

// Fenstergröße neu messen
export function measure() {
  DPR = Math.min(devicePixelRatio || 1, 2); RW = innerWidth; RH = innerHeight;
  VK = Math.min(RW / VW, RH / VH);
}
// Welt passgenau aufs Fenster setzen (nur zwischen Szenen)
export function fitWorld() { VW = RW; VH = RH; SC = Math.min(VH, VW * 1.6); VK = 1; }
