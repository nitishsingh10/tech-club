import { clubZ } from './layout';
import type { Site } from './build';

export const storey = 4.2;
export const run = 3.7;
export const halfWidth = 8;
export const halfDepth = 7;
export const flightX = 5.6;
export const flightWidth = 2.35;
export const rugs = [
  [6.7, 6],
  [6.4, 6.9],
  [7.52, 10.8],
] as const;
export const rooms = ['Team Lounge', 'Project Lab', 'Achievements'];
export const clubIndex = 5;
export function sideFor(lower: number) {
  return lower === 0 ? 1 : -1;
}
export function landing(lower: number, top: boolean) {
  const sign = sideFor(lower);
  return [sign * flightX, clubZ + sign * (top ? -1 : 1) * (run + 1.19)] as const;
}
export function stairAt(x: number, z: number) {
  if (Math.abs(z - clubZ) > run || Math.abs(Math.abs(x) - flightX) > flightWidth / 2) return -1;
  return x > 0 ? 0 : 1;
}
export function stairProgress(lower: number, z: number) {
  return Math.min(1, Math.max(0, 0.5 - (sideFor(lower) * (z - clubZ)) / (run * 2)));
}
export function roomBlock(s: Site, level: number, x: number, z: number, w: number, d: number) {
  const walls = level === 0 ? s.walls : s.upper[level - 1];
  walls.push([x - w / 2 - 0.28, x + w / 2 + 0.28, clubZ + z - d / 2 - 0.28, clubZ + z + d / 2 + 0.28]);
}
