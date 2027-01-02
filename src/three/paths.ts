import * as T from 'three';
import { Site, paint } from './build';
import { toro } from './gate';
import { clubZ, courtRadius, fireZ, forkZ, hallX, hallZ, pathRadius as radius, crossZ } from './layout';

const turn = hallX - radius;
// The same centre line drives the inlaid paving, its kerbs and the lights.
export const paving = `
  float crosswalk(vec2 p) {
    return length(vec2(max(abs(p.x)-7.15,0.),p.y - ${crossZ.toFixed(2)}))-1.67;
  }
  float pathDistance(vec2 p) {
    vec2 q=vec2(abs(p.x)-${turn.toFixed(1)},p.y - ${(forkZ - radius).toFixed(1)});
    if(q.x<0.)return abs(q.y-${radius.toFixed(1)});
    if(q.y<0.)return length(vec2(q.x-${radius.toFixed(1)},min(0.,p.y - ${(hallZ + 4).toFixed(1)})));
    return abs(length(q)-${radius.toFixed(1)});
  }
  float avenue(vec2 p){
    float straight=length(vec2(p.x,min(0.,p.y - ${(clubZ + 5).toFixed(1)})))-2.58;
    return min(straight,length(p-vec2(0.,${fireZ.toFixed(1)}))-${courtRadius});
  }`;
export function paths(s: Site) {
  const join = Math.sqrt(courtRadius ** 2 - 2.58 ** 2);
  for (const side of [-1, 1]) {
    const blue = side < 0;
    const inlay = blue ? s.bluePaper : s.light;
    const line = (ax: number, az: number, bx: number, bz: number, w: number, y: number, m: T.Material) => {
      s.box(
        m,
        (side * (ax + bx)) / 2,
        y,
        (az + bz) / 2,
        w,
        0.036,
        Math.hypot(ax - bx, az - bz) + 0.007,
        0,
        Math.atan2(side * (bx - ax), bz - az),
      );
    };
    for (const sign of [-1, 1]) {
      const edge = 1.84 * sign;
      const r = radius + edge;
      const curve = (angle: number) => [turn + r * Math.sin(angle), forkZ - radius + r * Math.cos(angle)];
      const segments = [
        [2.55, forkZ + edge],
        ...Array.from({ length: 25 }, (_, i) => curve((i * Math.PI) / 48)),
        [hallX + edge, hallZ + 4],
      ];
      for (let i = 1; i < segments.length; i++) {
        const [x, z] = segments[i - 1],
          [u, v] = segments[i];
        line(x, z, u, v, 0.22, 0.025, s.stone);
        line(x, z, u, v, 0.029, 0.047, s.brass);
      }
      for (const x of [3.6, 5.7, 7.8, 9.9, 12])
        line(x - 0.13, forkZ + edge, x + 0.13, forkZ + edge, 0.075, 0.055, inlay);
      for (const z of [-37, -39, -41])
        line(hallX + edge, z - 0.12, hallX + edge, z + 0.12, 0.075, 0.055, inlay);
      for (const f of [0.2, 0.5, 0.8]) {
        const [x, z] = curve(f * 1.57);
        s.cylinder(inlay, side * x, 0.069, z, 0.07, 0.025);
      }
      for (const [x, z] of [
        [8.9, forkZ + 2.37 * sign],
        [hallX + 2.37 * sign, -38.9],
        [turn + (radius + sign * 2.4) * 0.707, forkZ - radius + (radius + sign * 2.4) * 0.707],
      ])
        toro(s, side * x, z, 0, 0.61, blue);
    }
    for (const [a, b] of [
      [-16, crossZ + 1.67],
      [crossZ - 1.67, forkZ + 1.84],
      [forkZ - 1.84, fireZ + join],
      [fireZ - join, clubZ + 5],
    ])
      line(2.58, a, 2.58, b, 0.23, 0.027, s.stone);
    for (const sign of [-1, 1]) {
      const z = crossZ + 1.67 * sign;
      line(2.58, z, 7.15, z, 0.18, 0.023, s.stone);
      line(2.58, z, 7.15, z, 0.024, 0.045, s.brass);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 24,
          b = ((i + 1) * Math.PI) / 24;
        line(
          7.15 + 1.67 * Math.sin(a),
          crossZ + sign * 1.67 * Math.cos(a),
          7.15 + 1.67 * Math.sin(b),
          crossZ + sign * 1.67 * Math.cos(b),
          0.17,
          0.022,
          s.stone,
        );
      }
    }
    const extent = Math.acos(2.58 / courtRadius);
    for (let i = 0; i < 32; i++) {
      const a = extent * ((2 * i) / 32 - 1),
        b = extent * ((2 * (i + 1)) / 32 - 1);
      line(
        courtRadius * Math.cos(a),
        fireZ + courtRadius * Math.sin(a),
        courtRadius * Math.cos(b),
        fireZ + courtRadius * Math.sin(b),
        0.21,
        0.028,
        s.stone,
      );
    }

    const x = side * 5.8,
      z = forkZ + 2.55;
    const sign = paint(1024, (c, n) => {
      c.canvas.height = 200;
      c.fillStyle = blue ? '#07182a' : '#28120a';
      c.fillRect(0, 0, n, 200);
      c.strokeStyle = blue ? '#86cfff' : '#ffa866';
      c.lineWidth = 7;
      c.strokeRect(9, 9, n - 18, 182);
      c.textAlign = 'center';
      c.font = 'bold 93px serif';
      c.fillStyle = blue ? '#c6eaff' : '#ffdda2';
      c.fillText(blue ? '←  CODING DOJO' : 'GARUDA  →', 512, 133);
    });
    sign.anisotropy = 8;
    s.box(s.timber, x, 0.68, z, 0.13, 1.36, 0.13);
    s.box(s.brass, x, 1.42, z, 2.24, 0.46, 0.138);
    s.add(new T.PlaneGeometry(2.2, 0.43), new T.MeshBasicMaterial({ map: sign }), x, 1.42, z + 0.071);
    s.cylinder(s.stone, x, 0.13, z, 0.28, 0.26, 0.22, 8);
    s.contact(x, z, 1.6);
    s.block(x, z, 2.24, 0.2);
  }
}
