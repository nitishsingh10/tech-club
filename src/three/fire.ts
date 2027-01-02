import { flame } from './flame';
import * as T from 'three';
import { Site, paint } from './build';
import { fireZ as z } from './layout';

// Cast bronze tongues twist around an open brazier. The fire itself is
// layered volumetrically with independent rising, tapering streams.
export function willOfFire(s: Site) {
  s.block(0, z, 5.38, 5.38);
  s.contact(0, z, 10);
  const bronze = s.metal(0xae552c, 0.7, 0.33);
  for (let i = 0; i < 3; i++)
    s.cylinder(s.stone, 0, 0.105 + 0.21 * i, z, 2.69 - 0.26 * i, 0.21, 2.59 - 0.26 * i, 32);
  s.cylinder(s.brass, 0, 0.65, z, 2.08, 0.062, 2.08, 48);
  s.box(s.iron, 0, 1.07, z, 3.36, 0.85, 2.55);
  s.box(bronze, 0, 1.52, z, 3.54, 0.09, 2.67);
  s.cylinder(s.iron, 0, 1.81, z, 1.08, 0.56, 1.75, 40);
  const lip = (r: number, h: number, m: T.Material, w: number) =>
    s.add(new T.TorusGeometry(r, w, 10, 72).rotateX(Math.PI / 2), m, 0, h, z);
  lip(1.74, 2.08, s.brass, 0.07);
  lip(1.67, 2, s.ember, 0.025);
  lip(2.47, 0.215, s.brass, 0.026);
  const inscription = paint(1024, (c, n) => {
    c.canvas.height = 210;
    c.fillStyle = '#180e09';
    c.fillRect(0, 0, n, 210);
    c.strokeStyle = '#d29c53';
    c.lineWidth = 6;
    c.strokeRect(9, 9, n - 18, 192);
    c.fillStyle = '#ffdda1';
    c.textAlign = 'center';
    c.font = 'bold 106px serif';
    c.fillText('W I L L   O F   F I R E', 512, 141, 947);
  });
  const plaque = new T.MeshBasicMaterial({ map: inscription });
  s.add(new T.PlaneGeometry(3.08, 0.63), plaque, 0, 1.09, z + 1.282);
  for (let i = 0; i < 5; i++) {
    const phase = (i * 2 * Math.PI) / 5 + 0.63;
    const height = 3.35 - 1.22 * Math.cos(phase);
    const point = (t: number) => {
      const a = phase + 0.54 * t - 0.21 * Math.sin(t * 5);
      const r = 1.61 + 0.43 * Math.sin(t * 4.55) - 0.35 * t;
      return new T.Vector3(r * Math.sin(a), 1.94 + t * height, z + r * Math.cos(a));
    };
    const curve = new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, j) => point(j / 59)));
    const tube = new T.TubeGeometry(curve, 64, 1, 16, false);
    const vertices = tube.attributes.position;
    const n = tube.attributes.normal;
    const inset: T.Vector3[] = [];
    for (let row = 0; row <= 64; row++) {
      const t = row / 64;
      const center = curve.getPointAt(t);
      const r = 0.21 * Math.pow(1 - t, 0.63) * (1 + 0.62 * Math.sin(t * 4));
      for (let k = 0; k <= 16; k++) {
        const index = row * 17 + k;
        const p = new T.Vector3().fromBufferAttribute(n, index).multiplyScalar(r).add(center);
        vertices.setXYZ(index, p.x, p.y, p.z);
      }
      const flat = new T.Vector3(center.x, 0, center.z - z).normalize();
      inset.push(center.clone().addScaledVector(flat, -r));
    }
    s.add(tube, bronze, 0, 0, 0);
    s.add(new T.TubeGeometry(new T.CatmullRomCurve3(inset), 64, 0.022, 5), s.ember, 0, 0, 0);
  }
  // The original open bronze sculpture surrounds a bed of live coals.
  s.cylinder(s.ember, 0, 2.098, z, 1.41, 0.026, 1.41, 36);
  for (let i = 0; i < 128; i++) {
    const a = i * 2.39996,
      r = 1.39 * Math.sqrt(i / 128);
    const coal = new T.DodecahedronGeometry(0.158 + 0.042 * Math.sin(i * 3))
      .scale(1, 0.58, 0.84)
      .rotateY(a);
    s.add(
      coal,
      i % 7 === 0 ? s.ember : s.rock,
      r * Math.sin(a),
      2.09 + 0.041 * Math.sin(i * 7),
      z + r * Math.cos(a),
    );
  }
  flame(s, 2.113, z);
  for (const side of [-1, 1]) {
    const source = s.lamp(side * 1.15, 2.69, z + 0.48, 0xff6319);
    // Keep the shared light pool, but vary the two fireside lights independently.
    const light = s.accents.get(source)!;
    s.updates.push((t) => {
      const pulse =
        Math.sin(t * 9 + side) * 0.112 + 0.077 * Math.cos(t * 17.1) + 0.105 * Math.sin(t * 4.9);
      light.setRGB(1 + pulse, 0.14 + pulse * 0.15, 0.012);
      source.y = 2.69 + pulse;
    });
  }
}
