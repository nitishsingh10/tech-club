import * as T from 'three';
import { courtRadius, fireZ, forkZ, hallX, hallZ, pathRadius } from './layout';
import { monuments } from './monuments';

export const fallsYaw = -1.22;
type Point = T.Vector2;
const point = (x: number, z: number) => new T.Vector2(x, z);

// Connect each viewing position to the centre of its paved junction. The
// outbound and inbound shots use the same path, traversed in opposite order.
function approach(p: Point) {
  const side = Math.sign(p.x);
  if (Math.abs(Math.abs(p.x) - hallX) < 0.01 && p.y < forkZ) {
    const path = [p];
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 16;
      const v = point(
        side * (hallX - pathRadius + pathRadius * Math.cos(a)),
        forkZ - pathRadius + pathRadius * Math.sin(a),
      );
      if (i > 0 || p.y < v.y) path.push(v);
    }
    return path;
  }
  return [p];
}

function anchors(from: Point, to: Point) {
  if (from.distanceTo(to) < 6) return [from, to];
  const start = approach(from),
    finish = approach(to);
  const a = start[start.length - 1],
    b = finish[finish.length - 1];
  const middle: Point[] = [];
  if (Math.abs(a.y - b.y) > 0.3) {
    if (Math.abs(a.x) > 0.1) middle.push(point(0, a.y));
    if ((a.y - fireZ) * (b.y - fireZ) < 0) {
      const r = courtRadius - 0.97;
      const arc = [
        point(0, fireZ + 7),
        point(-3.6, fireZ + 4),
        point(-r, fireZ),
        point(-3.65, fireZ - 3.83),
      ];
      if (Math.min(a.y, b.y) < fireZ - 6) arc.push(point(0, fireZ - 7));
      middle.push(...(a.y > b.y ? arc : arc.reverse()));
    }
    if (Math.abs(b.x) > 0.1) middle.push(point(0, b.y));
  }
  return [...start, ...middle, ...finish.reverse()];
}

// Trim straight runs with tangent quadratic bends. CurvePath samples each
// segment by distance, so speed stays continuous through a corner.
function rail(points: Point[]) {
  const path = new T.CurvePath<Point>();
  let cursor = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1];
    const left = b.distanceTo(a),
      right = b.distanceTo(c);
    const trim = Math.min(2.65, left * 0.495, right * 0.495);
    if (trim < 0.001) continue;
    const enter = b.clone().lerp(a, trim / left),
      leave = b.clone().lerp(c, trim / right);
    path.add(new T.LineCurve(cursor, enter));
    path.add(new T.QuadraticBezierCurve(enter, b, leave));
    cursor = leave;
  }
  path.add(new T.LineCurve(cursor, points[points.length - 1]));
  return path;
}

export class TourShot {
  private elapsed = 0;
  private readonly duration: number;
  private readonly length: number;
  private readonly subject: Point;
  constructor(
    private path: T.CurvePath<Point>,
    private bridge: boolean,
  ) {
    this.length = path.getLength();
    this.duration = Math.min(5.7, 1.15 + this.length * 0.115);
    const end = path.getPoint(1);
    const m = monuments.find((m) => Math.abs(m.x - end.x) < 0.05 && Math.abs(m.z + 5.1 - end.y) < 0.05);
    this.subject = m ? point(m.x, m.z) : point(end.x, end.y - (end.y < hallZ ? 11 : 8));
  }

  tick(p: Point, dt: number) {
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.duration);
    const progress = t * t * (3 - 2 * t);
    p.copy(this.path.getPoint(progress));
    const left = (1 - progress) * this.length;
    // Look ahead through the bend and settle on the landmark. On reverse
    // journeys the dolly backs away rather than spinning through 180 degrees.
    const ahead = this.path.getPoint(Math.min(1, progress + 6 / this.length));
    const lock = 1 - T.MathUtils.smoothstep(left, 3, 14);
    const dx = T.MathUtils.lerp(ahead.x - p.x, this.subject.x - p.x, lock);
    const depth = T.MathUtils.lerp(Math.abs(ahead.y - p.y), Math.abs(this.subject.y - p.y), lock);
    let yaw = -Math.atan2(dx, Math.max(1.65, depth));
    if (this.bridge) yaw += fallsYaw * (1 - T.MathUtils.smoothstep(left, 0, 12));
    const lift = Math.sin(progress * Math.PI);
    return { yaw, lift: lift * 0.22, pitch: lift * 0.055, t };
  }
}

// Free walking, the stairs and mid-shot changes can start off the path.
// Keep the collision planner as a fallback and validate the entire rail.
export function tourShot(from: Point, to: Point, bridge: boolean, clear: (p: Point) => boolean) {
  if (from.distanceTo(to) < 0.4) return;
  const path = rail(anchors(from.clone(), to.clone()));
  const steps = Math.ceil(path.getLength() / 0.065);
  for (let i = 0; i <= steps; i++) if (!clear(path.getPoint(i / steps))) return;
  return new TourShot(path, bridge);
}
