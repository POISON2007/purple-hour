export interface Target {
  x: number;
  z: number;
  radius: number;
  label: string;
  active?: () => boolean;
  use: () => void;
}

/** The closest usable thing within reach, if any. */
export function nearest(targets: Target[], x: number, z: number) {
  let best: Target | null = null, bestDist = Infinity;
  for (const t of targets) {
    if (t.active && !t.active()) continue;
    const d = Math.hypot(t.x - x, t.z - z);
    if (d <= t.radius && d < bestDist) { best = t; bestDist = d; }
  }
  return best;
}
