import * as T from 'three';
import type { Walk } from './walk';
import { activeQuest, nextQuest, nextBeacon, type Journal } from '../data/mysteries';
import { batch, randomStream, type Site } from './build';
import { clubZ, hallX, hallZ } from './layout';

export type Roof = { x: number; z: number; w: number; d: number; y: number; h: number };
export const ropes = [
  { x: -9.8, z: hallZ - 2.52, side: -1, roof: -hallX, edge: -11.325, top: 5 },
  { x: 9.44, z: hallZ - 2.52, side: 1, roof: hallX, edge: 10.875, top: 5.54 },
  { x: -11.37, z: clubZ - 2.47, side: 1, roof: 0, edge: -9.55, top: 12.51 },
];
export const beaconFor = (roof: number) => (roof < 0 ? 'west' : roof > 0 ? 'east' : 'summit');
export function catchX(roof: number) {
  return roof === 0 ? -9.37 : roof < 0 ? -11.89 : 11.45;
}
export type Rope = (typeof ropes)[number];

// Invert the shrinking cross-sections used to build the tiled hip roofs.
export function roofLevel({ x, z, w, d, y, h }: Roof, px: number, pz: number) {
  const u = (Math.abs(px - x) * 2) / w,
    v = (Math.abs(pz - z) * 2) / d;
  const a = Math.max(u, v);
  if (a > 1) return -1;
  const t = Math.min(1, (1 - a) / 0.94);
  const eave = w * 0.068 * (Math.min(u, v) / Math.max(0.06, a)) ** 4 * a * a;
  let level = y + h * t * (0.51 + 0.49 * t) + eave + 0.085;
  if (x === 0 && pz >= clubZ + 0.88 && px >= -6.56 && px <= 6.56) {
    const q = Math.abs(px / 6.56);
    level = Math.max(
      level,
      12.62 + 4.08 * (1 - q) ** 1.84 + 0.34 * q ** 9 - ((clubZ + 9.18 - pz) * 0.39) / 8.3,
    );
  }
  return level;
}

export const grottoZ = -11.56;
export function caveFloor(x: number, z: number) {
  if (x < 12.25 || x > 24.25) return false;
  const halfWidth = 0.87 + 2.2 * T.MathUtils.smoothstep(x, 16.2, 19.8);
  return Math.abs(z - grottoZ) < halfWidth;
}
export const inPool = (x: number, z: number) => x >= 6.55 && x <= 12.65 && z > -16.16 && z <= -10.42;
export function climbingRoutes(s: Site) {
  const rand = randomStream(511);
  const hemp = new T.MeshPhongMaterial({ color: 0x816040, specular: 0x17120e });
  const strand = (points: T.Vector3[], radius: number, m: T.Material = hemp) => {
    const spline = new T.CatmullRomCurve3(points);
    s.add(new T.TubeGeometry(spline, points.length * 2, radius, 7), m, 0, 0, 0);
  };
  s.finish();
  const rigging = ropes.map((rope) => {
    const { x, z, edge, top, side, roof } = rope;
    const cx = catchX(roof);
    // The post is always part of the wall. Only the inlaid moon wakes up.
    s.block(cx, z, 0.37, 0.48);
    s.box(s.stone, cx, 0.55, z, 0.29, 1.1, 0.41);
    s.box(s.timber, cx, 1.12, z, 0.37, 0.09, 0.48);
    s.box(s.brass, cx, 0.99, z, 0.3, 0.022, 0.42);
    s.box(s.iron, cx - side * 0.15, 0.77, z, 0.02, 0.36, 0.32);
    s.contact(cx, z, 1, 1);
    s.finish();
    const latch = batch(s, () => {
      const crescent = new T.TorusGeometry(0.093, 0.018, 8, 30, Math.PI * 1.52)
        .rotateZ(0.78)
        .rotateY((-side * Math.PI) / 2);
      s.add(crescent, s.brass, cx - side * 0.174, 0.77, z);
      s.add(new T.OctahedronGeometry(0.029), s.light, cx - side * 0.18, 0.77, z);
    });
    s.scene.add(latch);
    latch.visible = false;
    const hook = edge - side * (top > 10 ? 1.35 : 0.63);
    const y = top + 0.27;
    const end = edge + side * 0.52;
    const anchor = batch(s, () => {
      s.box(s.timber, (hook + end) / 2, y, z, Math.abs(end - hook) + 0.37, 0.16, 0.19);
      s.box(s.brass, hook - side * 0.16, y, z, 0.075, 0.174, 0.21);
      s.beam(s.iron, new T.Vector3(hook, y - 0.065, z), new T.Vector3(end, top - 0.73, z), 0.067);
      for (const k of [-1, 1]) {
        s.cylinder(s.iron, end, top + 0.17, z + k * 0.24, 0.07, 0.98);
        s.cylinder(s.brass, end, top + 0.65, z + k * 0.24, 0.079, 0.083);
        s.box(s.red, end, top + 0.54, z + k * 0.24, 0.157, 0.08, 0.157);
      }
      s.box(s.timber, end, top + 0.48, z, 0.125, 0.13, 0.82);
      for (let i = -2; i <= 2; i++)
        s.add(new T.TorusGeometry(0.144, 0.022, 6, 18).rotateY(Math.PI / 2), hemp, hook + i * 0.039, y, z);
    });
    const cord = batch(s, () => {
      const steps = Math.ceil(y * 32);
      for (let k = 0; k < 3; k++) {
        strand(
          Array.from({ length: steps + 1 }, (_, i) => {
            const t = i / steps,
              a = t * y * 23 + (2 * Math.PI * k) / 3;
            return new T.Vector3(
              hook + 0.017 * Math.cos(a),
              0.047 + (y - 0.047) * t,
              z + 0.017 * Math.sin(a) + 0.051 * Math.sin(t * 6.28),
            );
          }),
          0.019,
          k === 1 ? s.cord : hemp,
        );
      }
      for (let h = 0.41; h < y - 0.26; h += 0.52) {
        for (let i = -1; i <= 1; i++)
          s.add(
            new T.TorusGeometry(0.039, 0.017, 6, 14).rotateX(Math.PI / 2 + i * 0.15),
            hemp,
            hook,
            h + i * 0.032,
            z + 0.051 * Math.sin((h / y) * 6.28),
          );
      }
    });
    for (const child of cord.children) child.position.y -= y;
    cord.position.y = y;
    cord.scale.y = 0.001;
    anchor.add(cord);
    anchor.visible = false;
    s.scene.add(anchor);
    return { anchor, cord, x, z, edge, latch, rope };
  });
  function shelf(x: number, z: number, rx: number, rz: number, height: number) {
    const g = new T.IcosahedronGeometry(1, 4),
      p = g.attributes.position;
    const phase = rand() * 6;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getZ(i),
        h = p.getY(i);
      const fault = 1 + 0.098 * Math.cos(u * 6 + phase + v * 2) + 0.079 * Math.sin(v * 8 + phase + h);
      p.setXYZ(
        i,
        rx * 1.12 * u * fault,
        height + 0.042 * Math.sin(u * 4 + phase + v * 3) + Math.min(0, h - 0.63) * 0.71,
        rz * 1.15 * v * fault,
      );
    }
    g.computeVertexNormals();
    s.add(g, s.rock, x, 0, z);
    s.rocks.add(g);
  }
  shelf(7.92, -16.21, 1.19, 0.94, 0.28);
  shelf(8.56, -14.12, 0.93, 0.9, 0.41);
  shelf(8.26, -11.86, 1.13, 0.91, 0.29);
  shelf(10.57, -11.36, 0.97, 0.83, 0.43);
  shelf(12.64, grottoZ, 1.15, 0.97, 0.57);
  for (let i = 0; i < 32; i++) {
    const t = rand(),
      r = 0.15 + rand() * 0.46;
    const x = i % 2 ? 5.8 + t * 6 : 7.06 + rand() * 0.48;
    const z = i % 2 ? -15.77 + rand() * 0.67 : -15.6 + 4.9 * t;
    const pebble = new T.IcosahedronGeometry(r, 2).scale(1.23, 0.66, 1);
    s.add(pebble, s.rock, x, -0.21, z);
    s.rocks.add(pebble);
  }
  // Keep the lines stowed until a player on the watchfire mission is
  // standing under the right eave. Keep the anchor visible for descent.
  return (walk: Walk, journal: Journal, dt: number) => {
    const unlocked = walk.exploring && !walk.inObservatory && !walk.floor;
    const quest = activeQuest(journal);
    for (const { anchor, cord, x, z, edge, latch, rope } of rigging) {
      const distance = Math.hypot(walk.pos.x - x, walk.pos.y - z);
      const above =
        (walk.rooftop?.x === rope.roof || (walk.climbing && walk.released === rope)) &&
        Math.hypot(walk.pos.x - edge, walk.pos.y - z) < 5;
      const eligible =
        (quest === 4 && beaconFor(rope.roof) === nextBeacon(journal)) || nextQuest(journal) > 4;
      latch.visible = unlocked && eligible && distance < 7;
      if (walk.released === rope && (!unlocked || (!above && distance > 3.1))) walk.released = undefined;
      const target = unlocked && (above || walk.released === rope) ? 1 : 0;
      const amount = walk.reduced || !unlocked ? target : T.MathUtils.damp(cord.scale.y, target, 7, dt);
      cord.scale.y = Math.max(0.001, amount);
      anchor.visible = unlocked && (target === 1 || amount > 0.015);
    }
  };
}
