import { bend } from './wind';
import * as T from 'three';
import { beds, clubZ } from './layout';
import { Site, randomStream } from './build';
import { bankHeight, lipX, streamZ } from './riverbank';

// Branches use tapered segments. Each spray of leaves is oriented to the local
// tangent, with a second set of normals for light passing through the canopy.
export function forest(s: Site) {
  let rand = s.random;
  const bark = new T.MeshStandardMaterial({
    map: s.map('japanese_cedar_bark'),
    color: 0x8c8071,
    normalMap: s.map('dark_rock_02-normal'),
    normalScale: new T.Vector2(0.53, 0.53),
    roughness: 0.93,
  });
  bark.onBeforeCompile = (shader) => bend(shader, s);
  const foliage = [false, true].map((autumn) => {
    const positions: number[] = [],
      uv: number[] = [],
      normals: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    const m = new T.MeshLambertMaterial({
      map: s.map(autumn ? 'oak' : 'pine'),
      alphaTest: 0.29,
      side: T.DoubleSide,
      vertexColors: true,
    });
    m.onBeforeCompile = (shader) => {
      bend(shader, s, true);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec4 sampleLeaf = texture2D(map,vMapUv);
        diffuseColor *= vec4(vec3(.013+sampleLeaf.g),sampleLeaf.a);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        normal *= faceDirection;
      `,
        );
    };
    const leaf = (base: T.Vector3, tip: T.Vector3, width: number, brightness: number) => {
      const d = tip.clone().sub(base).normalize();
      const across = new T.Vector3(rand() - 0.5, 0.46 + rand(), rand() - 0.5)
        .cross(d)
        .normalize()
        .multiplyScalar(width * 0.5);
      const first = positions.length / 3;
      const n = new T.Vector3(d.x, 0.44 + rand(), d.z).normalize();
      const tint = autumn
        ? new T.Color(1.65 + rand(), 0.055 + 0.23 * rand(), 0.018)
        : new T.Color(0.16, 0.366, 0.265);
      for (const p of [base, tip])
        for (const sign of [-1, 1]) {
          const v = p.clone().addScaledVector(across, sign);
          positions.push(v.x, v.y, v.z);
          normals.push(n.x, n.y, n.z);
          const value = brightness * (p === base ? 0.5 : 1.2);
          colors.push(tint.r * value, tint.g * value, tint.b * value);
        }
      uv.push(0, 0, 1, 0, 0, 1, 1, 1);
      indices.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    };
    function finish() {
      if (!positions.length) return;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      const mesh = new T.Mesh(g, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      s.scene.add(mesh);
      positions.length = uv.length = normals.length = colors.length = indices.length = 0;
    }
    return { leaf, finish };
  });

  const offset = (p: T.Vector3, a: number, r: number, dy: number) =>
    new T.Vector3(p.x + r * Math.sin(a), p.y + dy, p.z + r * Math.cos(a));
  function tree(x: number, z: number, h: number, autumn: boolean, distant = false, ground = 0) {
    const spray = foliage[Number(autumn)].leaf;
    const root = new T.Vector3(x, ground - 0.21, z);
    const radius = h * (autumn ? 0.034 : 0.018),
      bend = rand() * 6.28;
    const trunk = [root];
    const crown = autumn ? 0.71 : 1;
    for (let j = 1; j <= 8; j++) {
      const f = j / 8;
      const p = offset(
        root,
        bend + Math.sin(f * 5) * 0.72,
        h * f * (autumn ? 0.143 : 0.035),
        f * h * crown,
      );
      const r = radius * (1 - f * 0.975);
      s.beam(bark, trunk[j - 1], p, j === 1 ? radius * 1.5 : r + radius * 0.14, r, distant ? 5 : 9);
      trunk.push(p);
    }
    if (!distant) {
      for (let i = 0; i < 7; i++)
        s.beam(
          bark,
          trunk[1],
          offset(root, i * 0.91, radius * (2 + rand() * 2), 0.14),
          radius * 0.6,
          0.018,
        );
      s.contact(x, z, radius * 15);
      if (z < -16) {
        const bed = 0.96 + radius;
        s.cylinder(s.stone, x, 0.084, z, bed, 0.17, bed, 12);
        s.cylinder(s.rock, x, 0.179, z, bed * 0.95, 0.09, bed * 0.9, 12);
        s.contact(x, z, bed * 4.7);
        s.block(x, z, bed * 1.9, bed * 1.9);
      } else s.block(x, z, radius * 2.3, radius * 2.3);
    }
    const count = autumn ? 13 : 28;
    for (let i = 0; i < count; i++) {
      const f = (i + rand()) / count,
        a = i * 2.39996 + rand() * 0.7;
      const base = trunk[2 + Math.floor(f * 6)].clone().lerp(trunk[3 + Math.floor(f * 6)], (f * 6) % 1);
      const r = h * (autumn ? 0.38 : 0.202) * (0.62 + rand() * 0.43) * (1 - f * (autumn ? 0.37 : 0.85));
      const rise = autumn ? h * (0.19 + rand() * 0.153) : r * (-0.46 + rand() * 0.52);
      const elbow = offset(base, a + 0.17, r * 0.48, rise * 0.43 - r * 0.14);
      const end = offset(base, a, r, rise);
      const k = radius * (autumn ? 0.5 : 0.26) * (1 - f * 0.66);
      s.beam(bark, base, elbow, k, k * 0.62, 5);
      s.beam(bark, elbow, end, k * 0.67, k * 0.18, 4);
      const forks = autumn ? 7 : distant ? 4 : 7;
      for (let j = 0; j < forks; j++) {
        const u = (j + 1) / forks;
        const b = elbow.clone().lerp(end, u);
        const angle = a + (j % 2 ? 1 : -1) * (0.46 + rand() * 0.94);
        const length = autumn ? h * (0.07 + rand() * 0.1) : r * (0.25 + rand() * 0.31);
        const tip = offset(b, angle, length, autumn ? length * (rand() - 0.25) : length * 0.2);
        if (autumn || !distant) s.beam(bark, b, tip, k * 0.24, 0.008, 4);
        const scale = autumn ? h * 0.115 : h * (distant ? 0.18 : 0.111) * (0.98 - f * 0.51);
        const leaves = distant ? 3 : autumn ? 10 : 6;
        for (let m = 0; m < leaves; m++) {
          const start = b.clone().lerp(tip, m / leaves);
          const size = scale * (0.61 + rand() * 0.68);
          const direction = angle + (rand() - 0.5) * 3.7;
          const v = offset(start, direction, size * (0.57 + 0.42 * rand()), size * (rand() - 0.33));
          spray(
            start,
            v,
            size * (autumn ? 0.91 : 0.82),
            (0.36 + 0.72 * u) * (0.52 + 0.55 * f) * (0.6 + rand() * 0.63),
          );
        }
      }
    }
  }
  // Limit each draw to one grove for frustum culling in both cameras.
  function finishGrove() {
    for (const f of foliage) f.finish();
    s.finish(bark);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 12; i++) tree(sign * (8.5 + rand() * 5), i * 2 - 5, 7 + rand() * 9, false, true);
    finishGrove();
    for (let i = 0; i < 15; i++)
      tree(
        sign * ((sign < 0 && i < 8 ? 57 : 27) + rand() * 6),
        -14 - i * 3.85,
        11 + rand() * 12,
        false,
        true,
      );
    finishGrove();
    for (let i = 0; i < 15; i++)
      tree(
        i * 3.7 - 24,
        sign < 0 ? clubZ - 12 - rand() * 8 : 24 + rand() * 7,
        11 + rand() * 12,
        false,
        true,
      );
    finishGrove();
    for (const [x, z] of beds.slice(0, 2)) tree(sign * x, z, 9, true);
    finishGrove();
    tree(sign * 8.1, -4.7, 9.3, false);
    tree(sign < 0 ? -7.75 : 7, 8.4, 10.8, sign === 1);
    tree(sign * 9.3, 15.7, 13.5, false);
    finishGrove();
    for (const [x, z] of beds.slice(2)) tree(sign * x, z, z < -40 ? 9.5 : 7, z !== -37.5 && z !== -63);
    finishGrove();
  }
  tree(-7.61, 2.4, 8.8, false);
  tree(7.5, 1.2, 10.7, true);
  finishGrove();

  rand = randomStream(912);
  for (const [x, z] of [
    [-26, -21],
    [-27, -30],
    [-26, -36],
    [-30, -19],
    [-34, -20],
    [-37, -24],
    [-31, -34],
    [-36, -36],
    [-40, -38],
    [-45, -39],
    [-51, -37],
    [-52, -31],
    [-48, -30],
    [-42, -23],
    [-46, -19],
    [-54, -21],
    [-54, -26],
    [-39, -20],
    [-34, -39],
  ]) {
    const autumn = rand() < 0.42;
    const h = 8 + rand() * 6;
    tree(x, z, h, autumn, true);
    s.contact(x, z, 4.3);
    s.block(x, z, autumn ? 1.05 : 0.64, autumn ? 1.05 : 0.64);
  }
  finishGrove();
  for (let j = 0; j < 26; j++) {
    tree(-25 - (j % 13) * 2.8, j < 13 ? -16 + rand() : -42 - rand() * 2, 10 + rand() * 10, false, true);
    if (j === 12) finishGrove();
  }
  finishGrove();

  // A separate sequence keeps the established forest and gardens unchanged.
  rand = randomStream(1804);
  for (const [x, z, h] of [
    [14.6, -6.45, 5.35],
    [15.4, -5.1, 4],
    [16.3, -7.32, 4.85],
    [23.7, -15.65, 7.2],
    [19.2, -15.22, 5.4],
  ]) {
    tree(x, z, h, false, true, bankHeight(x, z) - 0.22);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = lipX + 0.45 + i * 1.75 + rand() * 0.78;
      const z = streamZ(x) + side * (3.2 + rand() * 1.16);
      tree(x, z, 4.1 + rand() * 4 + i * 0.37, false, true, bankHeight(x, z) - 0.16);
    }
    finishGrove();
  }
}
