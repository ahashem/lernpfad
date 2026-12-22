export interface Point {
  x: number;
  y: number;
  r: number;
}
export interface PathLayout {
  labelW: number;
  height: number;
  pos: Point[];
  segments: string[];
}

/** Rows alternate direction and end in a summit. `count` is without the summit. */
export function layoutPath(W: number, count: number, rowH = 190): PathLayout {
  const M = Math.min(96, W / 4);
  const per = Math.max(2, Math.floor((W - 2 * M) / 165) + 1);
  const gap = (W - 2 * M) / Math.max(1, per - 1);
  const labelW = Math.round(Math.max(110, Math.min(180, gap - 14, 2 * M - 8)));
  const at = (i: number): Point => {
    const r = Math.floor(i / per),
      k = i % per;
    return { r, x: M + (r % 2 ? per - 1 - k : k) * gap, y: 72 + r * rowH + (k % 2 ? 12 : -4) };
  };
  const pos = Array.from({ length: count + 1 }, (_, i) => at(i));
  const n = (v: number) => Math.round(v * 10) / 10;
  const segments = pos.slice(1).map((b, i) => {
    const a = pos[i]!;
    if (a.r === b.r) {
      const mx = n((a.x + b.x) / 2);
      return `M${n(a.x)} ${a.y} C${mx} ${a.y} ${mx} ${b.y} ${n(b.x)} ${b.y}`;
    }
    const d = a.r % 2 ? -1 : 1;
    return `M${n(a.x)} ${a.y} C${n(a.x + 60 * d)} ${a.y} ${n(b.x + 60 * d)} ${b.y} ${n(b.x)} ${b.y}`;
  });
  return { labelW, height: Math.ceil((count + 1) / per) * rowH + 30, pos, segments };
}
