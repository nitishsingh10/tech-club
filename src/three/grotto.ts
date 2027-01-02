import * as T from 'three';
import { Site, randomStream } from './build';
import { grottoZ as z } from './traversal';

// Both the bank mesh and its overlapping rock strata close the stream bed.
// Carve the same arched passage through their world-space geometry.
export function cutMouth(shader: Parameters<T.Material['onBeforeCompile']>[0]) {
  shader.vertexShader =
    'varying vec3 bankPoint;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    bankPoint=position;
  `,
    );
  shader.fragmentShader =
    'varying vec3 bankPoint;\n' +
    shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `
    #include <clipping_planes_fragment>
    vec3 p=bankPoint;
    float across=abs(p.z- (${z}));
    if(p.x>12.4 && p.x<18. && across<1.45 && p.y<3.95-.43*across*across) discard;
  `,
    );
}

export function grotto(s: Site) {
  const random = randomStream(173);
  const stone = new T.MeshPhongMaterial({
    map: s.map('dark_rock_02'),
    normalMap: s.map('dark_rock_02-normal'),
    color: 0x686574,
    shininess: 36,
    specular: 0x426375,
    side: T.DoubleSide,
  });
  // A narrow fissure opens into a high basalt vault below the stream.
  const ribs = 32,
    steps = 40;
  const tunnel = new T.PlaneGeometry(1, 1, ribs, steps);
  const { position, uv } = tunnel.attributes;
  for (let i = 0; i <= steps; i++) {
    const x = 14.48 + i * 0.272;
    const widen = T.MathUtils.smoothstep(x, 16, 19.8);
    for (let j = 0; j <= ribs; j++) {
      const a = (Math.PI * j) / ribs,
        k = i * (ribs + 1) + j;
      const fault = 0.23 * random() + 0.12 * Math.sin(12 * a + x * 0.77);
      const radius = 1.32 + 2.52 * widen + fault;
      const y = 0.29 + Math.pow(Math.sin(a), 0.67) * (3.43 + 1.75 * widen + fault);
      position.setXYZ(k, x, y, z + radius * Math.cos(a));
      uv.setXY(k, x * 0.37, j / 10);
    }
  }
  tunnel.computeVertexNormals();
  s.add(tunnel, stone, 0, 0, 0);
  const floor = new T.MeshPhongMaterial({
    map: s.map('dark_rock_02'),
    normalMap: s.map('dark_rock_02-normal'),
    normalScale: new T.Vector2(0.36, 0.36),
    color: 0x4d5661,
    specular: 0x92a5ac,
    shininess: 57,
  });
  for (let i = 1; i < 13; i++) {
    const x = 13 + i;
    const width = 2.68 + 5.4 * T.MathUtils.smoothstep(x, 15.6, 19.6);
    const g = new T.BoxGeometry(1.004, 0.7, width);
    const tc = g.attributes.uv;
    for (let j = 0; j < tc.count; j++) tc.setXY(j, (tc.getX(j) + i) * 0.42, tc.getY(j) * width * 0.42);
    s.add(g, floor, x, 0.22, z);
  }
  s.box(stone, 25.08, 2.51, z, 0.81, 5.7, 8.3);
  const cyan = new T.MeshBasicMaterial({ color: new T.Color(0.16, 1.98, 2.45) });
  const vein = s.metal(0x278484, 0.4, 0.27);
  vein.emissive.setHex(0x074842);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      const x = 14.88 + i * 0.33;
      const wide = T.MathUtils.smoothstep(x, 16, 20);
      const edge = z + side * (1.44 + wide * 2.52);
      const y = 0.24 + random() * 0.44;
      s.add(new T.DodecahedronGeometry(0.36 + random() * 0.39, 1).scale(1, 1.89, 0.8), stone, x, y, edge);
      s.cylinder(
        stone,
        x,
        3.84 + wide * 1.53,
        z + side * random() * (0.86 + wide * 1.85),
        0.015,
        0.35 + random() * 1.05,
        0.29,
        6,
      );
      if (i % 5 === 0) {
        for (let k = 0; k < 6; k++) {
          const h = 0.31 + random() * 0.64;
          const p = new T.Vector3(x + random() * 0.42, 0.66, edge - side * (0.28 + random() * 0.33));
          const top = p.clone().add(new T.Vector3(random() * 0.37 - 0.18, h, -side * random() * 0.36));
          s.beam(vein, p, top, 0.112, 0.059, 5);
          s.beam(cyan, top, top.clone().add(new T.Vector3(0, 0.135, -side * 0.055)), 0.061, 0.001, 5);
        }
        s.glow(x, 1.3, edge - side * 0.73, 1.36, '#31f7ee', 0.37);
      }
    }
    for (const x of [15.5, 20.6, 23.45]) s.lamp(x, 1.45, z + side * (x < 17 ? 0.84 : 2.52), 0x46d6ef);
    for (let i = 0; i < 8; i++) {
      const y = 1 + random();
      s.add(
        new T.IcosahedronGeometry(0.87, 1).scale(0.78, y, 1),
        stone,
        25.24,
        1 + random() * 2.8,
        z + side * (1.55 + i * 0.36),
      );
    }
  }
  s.lamp(23.3, 2.47, z, 0xffad54);
}

export function caveDial(s: Site) {
  const cyan = new T.MeshBasicMaterial({ color: new T.Color(0.16, 1.98, 2.45) });
  // A recessed stone iris with a brass outer dial and a black centre.
  const turn = Math.PI / 2;
  s.add(new T.CylinderGeometry(1.67, 1.81, 0.42, 44).rotateZ(turn), s.stone, 24.67, 2.23, z);
  s.add(new T.CircleGeometry(1.41, 64).rotateY(-turn), s.iron, 24.44, 2.23, z);
  for (const r of [1.47, 1.39, 0.94, 0.38])
    s.add(new T.TorusGeometry(r, 0.035, 8, 72).rotateY(turn), s.brass, 24.39, 2.23, z);
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    s.add(
      new T.BoxGeometry(0.035, i % 6 ? 0.104 : 0.23, 0.025).rotateX(a),
      i % 6 ? s.brass : cyan,
      24.38,
      2.23 + Math.cos(a) * 1.24,
      z + Math.sin(a) * 1.24,
    );
  }
  s.glow(24.14, 2.23, z, 2.58, '#31d7e8', 0.26);
}
