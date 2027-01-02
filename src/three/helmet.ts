import * as T from 'three';
import { batch, paint, type Site } from './build';

// Lacquer follows the curved cheek plates, with mirrored brushwork on either
// side of the nose ridge. The two guards carry a sun and a crescent crest.
export function helmet(s: Site, index: number, gold: T.Material, accent: T.Material) {
  const sun = index === 0;
  const iron = new T.MeshPhongMaterial({
    color: sun ? 0x261818 : 0x10202c,
    specular: 0x605652,
    shininess: 41,
    side: T.DoubleSide,
  });
  const hood = new T.MeshPhongMaterial({ color: 0x15121a, specular: 0x1a1210 });
  const lacquer = new T.MeshPhongMaterial({
    color: sun ? 0x771c12 : 0x143e50,
    specular: 0x5a5550,
    shininess: 43,
    side: T.DoubleSide,
  });
  const enamel = paint(768, (c, n) => {
    c.scale(n / 512, n / 512);
    const base = c.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, sun ? '#ad9073' : '#142337');
    base.addColorStop(0.4, sun ? '#fff4da' : '#2c4757');
    base.addColorStop(1, sun ? '#dfc7a9' : '#0e1520');
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 0);
    const gilt = '#e3a952',
      ink = sun ? '#a0271e' : '#b88743';
    const brush = (path: string, color: string) => {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    };
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      brush('M 0 49 L 21 80 L 0 157 Z', gilt);
      brush('M 16 153 Q 95 47 188 69 Q 102 79 16 164 Z', ink);
      brush('M 57 132 Q 101 98 160 89 L 114 107 Z', gilt);
      brush('M 30 202 Q 85 152 159 160 Q 212 161 242 106 Q 224 175 193 205 Q 99 245 30 202', ink);
      brush('M 32 201 Q 92 143 204 166 Q 126 255 32 201', '#170e13');
      brush('M 50 197 Q 105 160 180 172 Q 111 154 50 188', gilt);
      brush('M 49 201 Q 107 173 177 174 Q 134 216 49 201', '#594436');
      brush('M 85 188 L 121 179 Q 118 215 85 202 Z', '#090b10');
      brush('M 179 229 Q 107 270 52 229 Q 121 255 221 185 L 179 229', gilt);
      brush(
        'M 227 229 Q 186 283 90 272 Q 157 303 232 257 L 225 289 Q 169 322 128 385 Q 210 328 256 305 V 209 Z',
        ink,
      );
      brush('M 224 321 Q 181 344 124 400 L 156 354 Z', gilt);
      brush('M 0 423 Q 62 433 119 390 Q 96 421 64 435 L 0 439 Z', '#351a16');
      brush('M 0 465 L 39 453 Q 19 475 0 477 Z', ink);
      c.restore();
    }
  });
  const face = new T.MeshPhongMaterial({
    map: enamel,
    specular: 0x423830,
    shininess: 31,
    side: T.DoubleSide,
  });
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const line = (mat: T.Material, r: number, ...pts: T.Vector3[]) =>
    s.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, r, 7), mat, 0, 0, 0);
  const oval = (mat: T.Material, x: number, y: number, z: number, a: number, b: number, d: number) =>
    s.add(new T.SphereGeometry(1, 32, 20).scale(a, b, d), mat, x, y, z);
  return batch(s, () => {
    oval(hood, 0, -0.019, -0.023, 0.105, 0.142, 0.102);
    const mask = new T.PlaneGeometry(1, 1, 64, 56);
    const { position, uv } = mask.attributes;
    for (let k = 0; k < position.count; k++) {
      const u = uv.getX(k) * 2 - 1,
        t = 1 - uv.getY(k);
      const width = 0.103 - 0.054 * T.MathUtils.smoothstep(t, 0.57, 1);
      const y = 0.078 - 0.195 * t + 0.013 * u * u * t;
      const nose = Math.exp(-u * u * 54 - (t - 0.633) ** 2 * 31);
      const eye = Math.exp(-((Math.abs(u) - 0.393) ** 2) * 15 - (t - 0.38) ** 2 * 220);
      const z = 0.104 - 0.074 * u * u - 0.014 * t + 0.032 * nose - 0.015 * eye - 0.008 * Math.cos(t * 12);
      position.setXYZ(k, width * u, y, z);
    }
    mask.computeVertexNormals();
    s.add(mask, face, 0, 0, 0);
    // Flared neck protection, silk lacing and riveted brow band.
    for (let j = 0; j < 4; j++) {
      const r = 0.128 + j * 0.008;
      s.add(
        new T.CylinderGeometry(r - 0.014, r, 0.043, 44, 1, true, 0.93, Math.PI * 2 - 1.86).scale(
          1,
          1,
          0.92,
        ),
        j % 2 ? iron : lacquer,
        0,
        0.031 - j * 0.037,
        -0.018,
      );
      s.add(
        new T.CylinderGeometry(r, r + 0.001, 0.003, 44, 1, true, 0.93, Math.PI * 2 - 1.86).scale(
          1,
          1,
          0.92,
        ),
        gold,
        0,
        0.011 - j * 0.037,
        -0.018,
      );
      for (const side of [-1, 1]) {
        oval(gold, side * r * 0.826, 0.025 - j * 0.037, r * 0.52 - 0.017, 0.004, 0.004, 0.004);
        s.beam(
          accent,
          v(side * r * 0.93, 0.039 - j * 0.037, r * 0.36 - 0.016),
          v(side * (r + 0.005) * 0.93, 0.012 - j * 0.037, r * 0.36 - 0.016),
          0.003,
        );
      }
    }
    s.add(
      new T.SphereGeometry(1, 48, 18, 0, Math.PI * 2, 0, 1.56).scale(0.13, 0.119, 0.139),
      iron,
      0,
      0.041,
      -0.013,
    );
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9;
      line(
        lacquer,
        0.0027,
        ...Array.from({ length: 12 }, (_, j) => {
          const b = j * 0.14;
          return v(
            0.13 * Math.sin(b) * Math.cos(a),
            0.043 + 0.118 * Math.cos(b),
            -0.013 + 0.139 * Math.sin(a) * Math.sin(b),
          );
        }),
      );
    }
    s.cylinder(gold, 0, 0.162, -0.013, 0.023, 0.009);
    s.cylinder(iron, 0, 0.169, -0.013, 0.012, 0.007);
    s.cylinder(lacquer, 0, 0.051, -0.013, 0.133, 0.027, 0.13, 56);
    for (const y of [0.038, 0.064]) s.cylinder(gold, 0, y, -0.013, 0.134, 0.0025, 0.134, 56);
    for (let i = -7; i <= 7; i++)
      oval(
        gold,
        0.134 * Math.sin(i * 0.193),
        0.05,
        0.134 * Math.cos(i * 0.193) - 0.013,
        0.0036,
        0.0036,
        0.0036,
      );
    for (const side of [-1, 1]) {
      const horn = new T.Shape();
      horn.moveTo(0.003, 0.061);
      if (sun) {
        horn.bezierCurveTo(0.049, 0.111, 0.12, 0.119, 0.174, 0.183);
        horn.quadraticCurveTo(0.14, 0.103, 0.032, 0.051);
      } else {
        horn.bezierCurveTo(0.079, 0.072, 0.136, 0.109, 0.129, 0.19);
        horn.bezierCurveTo(0.157, 0.131, 0.098, 0.049, 0.01, 0.044);
      }
      horn.closePath();
      s.add(
        new T.ExtrudeGeometry(horn, {
          depth: 0.004,
          bevelThickness: 0.001,
          bevelSize: 0.001,
          bevelSegments: 2,
        })
          .scale(side, 1, 1)
          .rotateY(side * 0.3),
        gold,
        0,
        0,
        0.137,
      );
      line(gold, 0.0019, v(0, 0.021, 0.108), v(side * 0.055, 0.034, 0.101), v(side * 0.103, 0.039, 0.072));
      line(
        iron,
        0.003,
        v(side * 0.096, 0.012, 0.04),
        v(side * 0.079, -0.064, 0.066),
        v(side * 0.039, -0.118, 0.066),
      );
    }
    oval(gold, 0, 0.071, 0.137, 0.027, 0.027, 0.006);
    oval(lacquer, 0, 0.071, 0.142, 0.022, 0.022, 0.004);
    s.add(new T.OctahedronGeometry(0.016).scale(0.7, 1, 0.36), gold, 0, 0.071, 0.147);
  });
}
