import * as T from 'three';
import { Site, paint } from './build';
import { DOMAINS } from '../data/clubData';

export const monuments = [
  { x: -7.15, z: -25.9, color: 0x3bdcfd },
  { x: 7.15, z: -25.9, color: 0xff6e35 },
  { x: -5.25, z: -35.65, color: 0xbf8bff },
  { x: 5.25, z: -35.65, color: 0x3ae6ac },
];

export function courtyard(s: Site) {
  const bronze = s.metal(0xcda065, 0.51, 0.31);
  const silver = s.metal(0xb7cbd7, 0.58, 0.27);
  for (const [index, { x, z, color }] of monuments.entries()) {
    const domain = DOMAINS[index];
    const bright = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(3.9) });
    const ring = (r: number, y: number, mat: T.Material) =>
      s.add(new T.TorusGeometry(r, 0.024, 7, 60).rotateX(Math.PI / 2), mat, x, y, z);
    s.block(x, z, 2.92, 2.92);
    s.contact(x, z, 6);
    for (let step = 0; step < 3; step++) {
      const w = 3 - step * 0.31;
      s.box(s.stone, x, 0.09 + 0.176 * step, z, w, 0.176, w);
    }
    s.box(s.brass, x, 0.552, z, 2.42, 0.052, 2.42);
    s.box(s.iron, x, 0.898, z, 2.24, 0.65, 2.24);
    s.box(s.brass, x, 1.217, z, 2.34, 0.048, 2.34);
    s.box(s.stone, x, 1.324, z, 2.55, 0.164, 2.55);
    s.cylinder(s.iron, x, 1.491, z, 1.17, 0.17, 1.08, 32);
    ring(1.08, 1.576, bright);
    ring(0.94, 1.58, bronze);
    const label = paint(1024, (c, n) => {
      c.fillStyle = '#121419';
      c.fillRect(0, 0, n, n);
      c.scale(1, 4);
      c.textAlign = 'center';
      c.fillStyle = '#' + color.toString(16).padStart(6, '0');
      c.font = 'bold 47px monospace';
      c.fillText('D O M A I N   /   ' + domain.code, 512, 80);
      c.font = 'bold 71px sans-serif';
      c.fillStyle = '#ffedc8';
      c.fillText(domain.name.toUpperCase(), 512, 187, 981);
      c.strokeStyle = '#ae8251';
      c.lineWidth = 4;
      c.strokeRect(7, 7, 1010, 242);
    });
    label.anisotropy = 8;
    for (const side of [-1, 1]) {
      s.add(
        new T.PlaneGeometry(2.11, 0.54).rotateY(side === 1 ? 0 : Math.PI),
        new T.MeshBasicMaterial({ map: label }),
        x,
        0.89,
        z + side * 1.123,
      );
      s.box(bright, x, 0.39, z + side * 1.37, 1.81, 0.025, 0.024);
    }
    s.lamp(x, 2.61, z + 1.13, color);
    s.glow(x, 2.53, z + 0.24, 4.1, '#' + color.toString(16), 0.23);
    const v = (a: number, b: number, c = 0) => new T.Vector3(x + a, b, z + c);
    const orb = (p: T.Vector3, r: number, material: T.Material) =>
      s.add(new T.SphereGeometry(r, 18, 14), material, p.x, p.y, p.z);
    if (index === 0) {
      // Web development: bronze armillary sphere and a tilted luminous orbit.
      s.cylinder(bronze, x, 1.825, z, 0.36, 0.5, 0.128);
      for (let j = 0; j < 6; j++)
        s.add(new T.TorusGeometry(1, 0.033, 8, 64).rotateY((j * Math.PI) / 6), bronze, x, 3, z);
      for (const dy of [-0.68, -0.38, 0, 0.38, 0.68])
        ring(Math.sqrt(1 - dy * dy), 3 + dy, dy === 0 ? bright : bronze);
      s.add(new T.TorusGeometry(1.29, 0.046, 10, 68).rotateX(1.16).rotateZ(0.43), silver, x, 3, z);
      orb(v(0, 3), 0.196, bright);
      orb(v(1.17, 3.54), 0.098, bright);
    } else if (index === 1) {
      // Competitive programming: a pair of crossed swords under a sun disk.
      s.add(new T.TorusGeometry(1.1, 0.082, 9, 70), s.brass, x, 2.76, z - 0.14);
      s.add(new T.TorusGeometry(1.01, 0.023, 8, 64), bright, x, 2.76, z - 0.14);
      for (const dir of [-1, 1]) {
        const dz = dir * 0.15;
        const blade = (t: number) => v(dir * (t * 0.607 - 0.85), 1.59 + t * 0.794, dz);
        s.beam(s.iron, blade(0), blade(0.74), 0.093);
        for (let i = 0; i < 7; i++) s.beam(bronze, blade(i * 0.093), blade(i * 0.093 + 0.034), 0.099);
        const pivot = blade(0.75);
        s.box(bronze, pivot.x, pivot.y, pivot.z, 0.69, 0.1, 0.185, -dir * 0.652);
        s.beam(silver, pivot, blade(3.1), 0.132, 0.078, 4);
        s.beam(silver, blade(3.1), blade(3.39), 0.078, 0, 4);
        s.beam(
          bright,
          blade(0.78).add(new T.Vector3(0, 0, 0.1)),
          blade(3.1).add(new T.Vector3(0, 0, 0.066)),
          0.018,
        );
      }
    } else if (index === 2) {
      // Machine learning: a network of connected crystal junctions.
      const hub = v(0, 2.98);
      s.cylinder(s.brass, x, 1.72, z, 0.44, 0.31, 0.13);
      const points = new T.IcosahedronGeometry(1.23).rotateX(0.55357);
      const edges = new T.EdgesGeometry(points);
      const a = edges.attributes.position;
      const nodes: T.Vector3[] = [];
      for (let j = 0; j < a.count; j += 2) {
        const p = new T.Vector3().fromBufferAttribute(a, j).add(hub);
        const q = new T.Vector3().fromBufferAttribute(a, j + 1).add(hub);
        s.beam(silver, p, q, 0.037);
        for (const pt of [p, q])
          if (!nodes.some((n) => pt.distanceTo(n) < 0.01)) {
            nodes.push(pt);
            orb(pt, 0.129, bright);
            s.beam(bronze, pt, hub, 0.026);
          }
      }
      orb(hub, 0.29, bright);
      points.dispose();
      edges.dispose();
    } else {
      // Open source: cast branching paths terminating in three hollow nodes.
      s.cylinder(bronze, x, 1.72, z, 0.38, 0.33, 0.21);
      s.cylinder(silver, x, 2.71, z, 0.116, 1.76);
      for (const dir of [-1, 1]) {
        const path = new T.CatmullRomCurve3([
          v(0, 2.04),
          v(0.36 * dir, 2.25),
          v(0.91 * dir, 2.51),
          v(1 * dir, 2.98),
        ]);
        s.add(new T.TubeGeometry(path, 24, 0.118, 9), bronze, 0, 0, 0);
      }
      for (const dx of [-1, 0, 1]) {
        const y = dx === 0 ? 3.92 : 3.28;
        s.add(new T.TorusGeometry(0.334, 0.106, 10, 40), bronze, x + dx, y, z);
        s.add(new T.TorusGeometry(0.226, 0.035, 8, 40), bright, x + dx, y, z);
        orb(v(dx, y), 0.082, bright);
      }
    }
  }
}
