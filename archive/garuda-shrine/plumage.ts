import * as T from 'three';
import { paint } from './build';

const smooth = T.MathUtils.smoothstep;

// Change the camber of the open wings, leaving the folded pose and the
// shoulder sockets in place. The tips separate as the wrists rise.
export function spread(mesh: T.Mesh) {
  const g = mesh.geometry,
    morph = g.morphAttributes.position,
    { position, uv } = g.attributes;
  const open = mesh.morphTargetDictionary?.Open_100;
  if (open === undefined || !morph || !g.morphAttributes.normal) return false;
  const end = morph[open];
  const colors = new Float32Array(position.count * 3).fill(1);
  const local = new T.Vector3(),
    delta = new T.Vector3();
  const target = (i: number) =>
    local.fromBufferAttribute(position, i).add(delta.fromBufferAttribute(end, i));
  const raised = new T.BufferGeometry();
  raised.setIndex(g.index);
  // The feather cards run from root to tip in rows of three vertices.
  // Extended primary tips from the inner digit outward, in model space.
  const fanTips = [
    [0.5, 0.5, 0.34],
    [0.56, 0.57, 0.34],
    [0.616, 0.65, 0.34],
    [0.669, 0.72, 0.35],
    [0.718, 0.78, 0.38],
    [0.759, 0.846, 0.426],
    [0.795, 0.905, 0.475],
    [0.825, 0.948, 0.535],
    [0.847, 0.966, 0.612],
    [0.859, 0.939, 0.7],
  ];
  let tip = 0,
    tone = 1,
    cardEnd = -1;
  const quill = new T.Vector3();
  let aim: number[] | undefined;
  const points = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    if (uv.getX(i) === 0 && uv.getY(i) === 1 && i + 20 < position.count && uv.getY(i + 20) === 0) {
      cardEnd = i + 20;
      const p = target(i + 19);
      tip = p.z < -0.145 ? Math.abs(p.x) : 0;
      aim = fanTips.find(([x]) => Math.abs(tip - x) < 0.005);
      quill.copy(p);
      tone = 0.68 + 0.45 * (0.5 + 0.5 * Math.sin(i * 12.437));
    }
    const p = target(i),
      a = Math.abs(p.x),
      sign = Math.sign(p.x);
    const wing = smooth(a, 0.098, 0.18);
    const t = i <= cardEnd ? 1 - uv.getY(i) : 0;
    const primary = smooth(tip, 0.48, 0.87);

    const lift =
      wing *
      (0.46 * (p.z - 0.02) -
        0.018 * Math.sin(12 * (a - 0.12) + 0.42) -
        0.018 * smooth(a, 0.35, 0.62) +
        0.099 * smooth(a, 0.56, 0.91));
    if (i > cardEnd) {
      uv.setXY(i, 0.76, 0.42);
    }
    if (aim && t > 0) {
      const lateral = uv.getX(i) - 0.5;
      const offset = Math.sin(2.9 * t) * lateral;
      const rise = smooth(tip, 0.64, 0.85);
      const blend = t * (0.9 + 0.1 * t);
      p.y += lift * (1 - blend) + blend * (aim[2] - quill.y) + offset * 0.022;
      p.x += sign * (blend * (aim[1] - tip) + offset * 0.015 * (1 - rise));
    } else p.y += lift;
    p.z += wing * (0.075 * Math.sin(a * 6.5) - p.z * 0.29);
    points.setXYZ(i, p.x, p.y, p.z);
    end.setXYZ(i, p.x - position.getX(i), p.y - position.getY(i), p.z - position.getZ(i));
    const rim = primary * t * (0.42 + 0.45 * Math.abs(uv.getX(i) - 0.5));
    const value = tone * (1 + 0.43 * wing - 0.15 * primary + rim);
    colors.set([value, value * (1 + 0.13 * wing), value * (1 + 0.27 * wing)], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  raised.setAttribute('position', points);
  raised.computeVertexNormals();
  const n = raised.attributes.normal,
    normal = g.attributes.normal,
    offset = g.morphAttributes.normal[open];
  for (let i = 0; i < position.count; i++) {
    offset.setXYZ(i, n.getX(i) - normal.getX(i), n.getY(i) - normal.getY(i), n.getZ(i) - normal.getZ(i));
  }
  g.computeBoundingSphere();
  return true;
}

export function vane() {
  const texture = paint(512, (c, n) => {
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, '#261e1b');
    g.addColorStop(0.42, '#47342a');
    g.addColorStop(0.82, '#594332');
    g.addColorStop(0.945, '#674b35');
    g.addColorStop(1, '#8d6948');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < n + 160; i += 3.6) {
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(256, i);
        c.quadraticCurveTo(256 + 178 * side, i - 53, 256 + 260 * side, i - 124 + 9 * Math.sin(i * 0.15));
        c.strokeStyle = Math.sin(i * 17) > 0 ? '#fff1cd39' : '#0c08114e';
        c.lineWidth = 1.8;
        c.stroke();
      }
    }
    c.fillStyle = '#daa16d99';
    c.beginPath();
    c.moveTo(245, 0);
    c.lineTo(267, 0);
    c.lineTo(256, 505);
    c.fill();
  });
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
}

// Stagger the hackles in overlapping rows. These share the head's blended
// neck rotation so the lower tips stay against the breast during a turn.
export function hackles() {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    uv: number[] = [];
  const knot = (i: number) => 0.5 + 0.5 * Math.sin(97.452 * i + 1);
  for (let row = 0; row < 6; row++) {
    const count = 51 + row * 3;
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.45 * (row % 2)) * Math.PI * 2) / count;
      const front = Math.cos(angle);
      const seed = row * 64 + i;
      const root = 0.48 - 0.014 * row - 0.04 * Math.max(front, 0) ** 4 + 0.008 * knot(seed + 51);
      const length = 0.032 + 0.019 * knot(seed) + 0.004 * row;
      const width = 0.004 + 0.003 * knot(seed + 20);
      const tone = 0.66 + 0.24 * knot(seed + 67);
      for (let j = 0; j <= 5; j++) {
        const t = j / 5;
        const a = angle + 0.135 * Math.sin(angle) * t + 0.04 * knot(seed) * t;
        const h = root - length * t;
        const r = 0.062 + (0.46 - h) * 0.201 + 0.017 * t * t - 0.008 * (1 - t) ** 3;
        const z = 0.145 + Math.min(h - 0.46, 0) * 0.385;
        for (let k = -1; k <= 1; k++) {
          const v = k * width * (1 - t ** 3);
          const bulge = 0.002 * (1 - k * k);
          const x = (r + bulge) * Math.sin(a) + v * Math.cos(a);
          const depth = z + (r + 0.008 + bulge) * Math.cos(a) - v * Math.sin(a);
          const b = vertices.length / 3;
          vertices.push(x, h + 0.003 * k * k * (1 - t), depth);
          uv.push(0.5 * k + 0.5, t);
          const shade = tone * (0.65 + 0.35 * t - 0.2 * k * k);
          colors.push(shade, shade * 0.97, shade * 0.89);
          if (j && k > -1) indices.push(b - 4, b - 1, b, b - 4, b, b - 3);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.87 }),
  );
}

// Short coverts lie over the leading edge. Anchor each to its nearest
// shoulder/wrist vertex in all four poses so no detached strips trail a wing.
export function coverts(wing: T.Mesh) {
  const g = wing.geometry,
    root = g.attributes.position,
    shapes = g.morphAttributes.position!;
  const open = shapes[wing.morphTargetDictionary!.Open_100];
  const coords: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    tints: number[] = [];
  const poses = shapes.map(() => [] as number[]);
  const p = new T.Vector3(),
    d = new T.Vector3(),
    anchor = new T.Vector3();
  const edge = [];
  for (let i = 0; i < root.count; i++) {
    p.fromBufferAttribute(root, i).add(d.fromBufferAttribute(open, i));
    if (Math.abs(p.x) > 0.105 && p.y > 0.3 && p.z < 0.143) edge.push({ i, x: p.x, y: p.y, z: p.z });
  }
  for (const side of [-1, 1])
    for (let row = 0; row < 4; row++) {
      const count = 25 + row * 4;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.45 * (row % 2)) / (count - 1);
        const x = side * (0.099 + u * 0.595);
        let best = -Infinity,
          idx = 0,
          top = 0,
          front = -1;
        for (const v of edge) {
          const dist = Math.abs(v.x - x);
          if (dist > 0.033) continue;
          const y = v.y - 0.8 * dist;
          front = Math.max(front, v.z - dist);
          top = Math.max(top, y);
          const score = y + v.z * 0.32;
          if (score > best) {
            best = score;
            idx = v.i;
          }
        }
        if (!Number.isFinite(best)) continue;
        anchor.fromBufferAttribute(root, idx);
        const width = 0.019 - 0.0014 * row;
        const len = 0.115 - 0.023 * row + 0.005 * Math.sin(23 * i);
        const tone = 0.89 + 0.28 * Math.cos(i * 69 + row * 24);
        for (let j = 0; j <= 6; j++) {
          const t = j / 6;
          for (let k = -1; k <= 1; k++) {
            const v = coords.length / 3;
            const offset = width * k * Math.pow(Math.sin(Math.PI * t), 0.42);
            const y = top - 0.01 * row + 0.018 - len * t + 0.31 * offset;
            const z =
              front +
              0.009 +
              0.009 * row +
              0.01 * Math.sin(t * Math.PI) -
              0.004 * k * k -
              0.033 * (1 - t) ** 3;
            const px = x + side * (offset + t * (0.014 + 0.032 * u));
            coords.push(anchor.x, anchor.y, anchor.z);
            for (const [n, target] of shapes.entries()) {
              d.fromBufferAttribute(target, idx);
              if (target === open) poses[n].push(px - anchor.x, y - anchor.y, z - anchor.z);
              else poses[n].push(d.x, d.y, d.z);
            }
            const shade = tone * (0.44 + 0.85 * t - 0.14 * k * k);
            tints.push(shade, shade * 1.09, shade * 1.23);
            uv.push((k + 1) / 2, 1 - t);
            if (j && k > -1) {
              if (side > 0) indices.push(v - 4, v - 1, v, v - 4, v, v - 3);
              else indices.push(v - 4, v, v - 1, v - 4, v - 3, v);
            }
          }
        }
      }
    }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = poses.map((points) => new T.Float32BufferAttribute(points, 3));
  const normals = new T.BufferGeometry();
  const extended = poses[shapes.indexOf(open)];
  normals.setIndex(geo.index);
  normals.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      coords.map((v, i) => v + extended[i]),
      3,
    ),
  );
  normals.computeVertexNormals();
  geo.setAttribute('normal', normals.attributes.normal);
  const layer = new T.Mesh(geo, wing.material);
  layer.morphTargetInfluences = wing.morphTargetInfluences;
  return layer;
}
