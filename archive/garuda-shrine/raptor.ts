import * as T from 'three';
import { paint } from './build';

const smooth = T.MathUtils.smoothstep;
const V = T.Vector3;

// Shape the folded shoulders, keel and thighs independently. Use the same
// profile on the rig's absolute pose positions before converting back to deltas.
function shape(p: T.Vector3) {
  const { x, y, z } = p;
  const body = smooth(y, 0.026, 0.143) * (1 - smooth(y, 0.33, 0.447));
  const breast = smooth(y, 0.09, 0.24) * (1 - smooth(y, 0.29, 0.43));
  const toe = 1 - smooth(y, 0.048, 0.125);
  const neck = smooth(y, 0.32, 0.402) * (1 - smooth(y, 0.4, 0.49));
  const root = 1 - smooth(Math.abs(x), 0.13, 0.4);
  const flank = Math.exp(-(((y - 0.184) / 0.077) ** 2));
  const shoulder =
    smooth(Math.abs(x), 0.076, 0.122) * smooth(y, 0.147, 0.255) * (1 - smooth(y, 0.336, 0.389));
  const head = smooth(y, 0.375, 0.45);
  const width = 1 + root * (0.154 * body + 0.162 * flank + 0.105 * neck + 0.042 * shoulder + 0.075 * head);
  p.x = x * width + 0.015 * toe * Math.tanh(x * 60);
  p.y = y - 0.011 * smooth(y, 0.24, 0.43) + 0.05 * head * (y - 0.45);
  p.z =
    z +
    root * (0.011 * breast + 0.005 * neck + 0.015 * body * Math.tanh((z - 0.03) * 13)) +
    0.012 * smooth(y, 0.34, 0.456) +
    head * 0.05 * (z - 0.142);
  return p;
}

export function buildStance(g: T.BufferGeometry) {
  const { position, normal } = g.attributes;
  const before = new V(),
    after = new V(),
    posed = new V(),
    n = new V(),
    tangent = new V();
  const dx = new V(),
    dy = new V(),
    dz = new V();
  for (let i = 0; i < position.count; i++) {
    before.fromBufferAttribute(position, i);
    shape(after.copy(before));
    for (const target of g.morphAttributes.position ?? []) {
      posed.fromBufferAttribute(target, i);
      if (posed.lengthSq() === 0) continue;
      shape(posed.add(before)).sub(after);
      target.setXYZ(i, posed.x, posed.y, posed.z);
    }
    position.setXYZ(i, after.x, after.y, after.z);
    // Inverse transpose of the local deformation, preserving the original
    // split normals across the feather shafts and face UV seams.
    dx.set(0.001, 0, 0);
    dy.set(0, 0.001, 0);
    dz.set(0, 0, 0.001);
    shape(dx.add(before)).sub(after);
    shape(dy.add(before)).sub(after);
    shape(dz.add(before)).sub(after);
    n.fromBufferAttribute(normal, i);
    tangent.crossVectors(dy, dz).multiplyScalar(n.x);
    tangent.addScaledVector(posed.crossVectors(dz, dx), n.y);
    tangent.addScaledVector(posed.crossVectors(dx, dy), n.z).normalize();
    normal.setXYZ(i, tangent.x, tangent.y, tangent.z);
  }
  g.computeBoundingSphere();
}

export function eyes() {
  const iris = paint(256, (c, n) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#050406');
    g.addColorStop(0.44, '#100908');
    g.addColorStop(0.47, '#bb6a1c');
    g.addColorStop(0.59, '#ce9237');
    g.addColorStop(0.77, '#9c5917');
    g.addColorStop(0.87, '#49260f');
    g.addColorStop(1, '#1b0e09');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    c.save();
    c.translate(128, 128);
    for (let i = 0; i < 177; i++) {
      c.rotate((2 * Math.PI) / 177);
      c.fillStyle = i % 2 ? '#fbe79c7f' : '#4d240d5e';
      c.fillRect(53, 0, 27 + 23 * Math.cos(27 * i), 1.75);
    }
    c.restore();
    const shade = c.createLinearGradient(0, 12, 0, 157);
    shade.addColorStop(0, '#130906f5');
    shade.addColorStop(1, '#10060500');
    c.fillStyle = shade;
    c.fillRect(0, 0, n, n);
    c.fillStyle = '#fffadc';
    c.beginPath();
    c.arc(99, 105, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#c3ddff99';
    c.fillRect(115, 98, 9, 13);
  });
  const lens = new T.MeshStandardMaterial({
    map: iris,
    roughness: 0.39,
    emissiveMap: iris,
    emissive: 0x26170c,
  });
  lens.name = 'Cornea';
  const eyes = [];
  for (const side of [-1, 1]) {
    const geo = new T.CircleGeometry(0.00755, 40);
    // The centre of the cornea sits just forward of the recessed iris.
    geo.attributes.position.setZ(0, 0.0024);
    geo
      .scale(1, 0.92, 1)
      .rotateZ(side * 0.22)
      .rotateY(side * 0.84);
    geo.translate(0.033 * side, 0.492, 0.2004);
    geo.computeVertexNormals();
    eyes.push(new T.Mesh(geo, lens));
  }
  return eyes;
}

// Raptors hold their heads still between rapid changes of focus. Sample a
// new gaze only after the visitor moves enough or the bird starts a new scan.
export function gaze() {
  const rotation = new T.Quaternion(),
    euler = new T.Euler();
  const start = new V(-0.41, 0.06, 0),
    current = start.clone(),
    target = start.clone();
  let elapsed = 1,
    duration = 0.25,
    hold = 0,
    scan = 0,
    lastBearing = Infinity,
    near = false;
  const stops = [-0.35, 0.17, -0.08, -0.56, 0.34, -0.15, 0.48];
  return (dt: number, dx: number, dz: number) => {
    const distance = Math.hypot(dx, dz);
    const watch = dz > 0.25 && distance < (near ? 10.8 : 9.4) && Math.abs(dx) < 5.8;
    const bearing = Math.atan2(dx, Math.max(0.1, dz - 0.56));
    hold -= dt;
    elapsed += dt;
    if (
      elapsed >= duration &&
      (near !== watch || hold <= 0 || (watch && Math.abs(bearing - lastBearing) > 0.21))
    ) {
      near = watch;
      lastBearing = bearing;
      if (hold <= 0) {
        scan = (scan + 1) % stops.length;
        hold = 2.5 + 1.5 * Math.cos(scan * 4.61);
      }
      const offset = stops[scan];
      start.copy(current);
      target.set(
        watch ? T.MathUtils.clamp(bearing + offset * 0.68, -1.14, 1.14) : offset * 1.56,
        watch
          ? Math.min(0.53, Math.atan2(1.27, distance)) + 0.045 * Math.sin(scan * 2)
          : 0.04 + 0.075 * Math.cos(scan * 2),
        watch ? offset * 0.087 : 0,
      );
      duration = 0.145 + 0.172 * start.distanceTo(target);
      elapsed = 0;
    }
    current.lerpVectors(start, target, T.MathUtils.smootherstep(elapsed, 0, duration));
    return rotation.setFromEuler(euler.set(current.y, current.x, current.z, 'YXZ'));
  };
}

// The chest surface follows the keel as it curves away towards the thighs.
// At each height the measurements are half-width, front and centre depth.
export function breastFeathers() {
  const sections = [
    [0.085, 0.056, 0.06, 0.007],
    [0.12, 0.078, 0.085, 0.008],
    [0.16, 0.084, 0.121, 0.014],
    [0.2, 0.092, 0.15, 0.027],
    [0.25, 0.104, 0.178, 0.043],
    [0.3, 0.111, 0.192, 0.062],
    [0.338, 0.106, 0.196, 0.079],
    [0.37, 0.092, 0.197, 0.092],
    [0.4, 0.08, 0.195, 0.113],
  ];
  const points: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const seed = (i: number) => 0.5 + 0.5 * Math.sin(i * 78.3094);
  for (let row = 0; row < 16; row++) {
    const n = 23 - Math.floor(Math.abs(row - 5) * 0.73);
    for (let i = 0; i < n; i++) {
      const id = row * 67 + i;
      const angle = ((i + 0.5 + 0.45 * (row % 2)) / n - 0.5) * 2.17 + 0.031 * Math.sin(12.47 * id);
      const base = 0.363 - row * 0.0136 + 0.012 * seed(id);
      const len = 0.039 + 0.018 * seed(15 + id);
      const tone = (0.69 + 0.35 * seed(id + 573)) * (1.15 - row * 0.021);
      for (let j = 0; j <= 7; j++) {
        const t = j / 7;
        const h = base - len * t;
        const section = Math.max(
          1,
          sections.findIndex((s) => s[0] >= h),
        );
        const [, width, front, center] = sections[section].map((v, k) => {
          const low = sections[section - 1];
          return T.MathUtils.lerp(low[k], v, (h - low[0]) / (sections[section][0] - low[0]));
        });
        for (let k = -2; k <= 2; k++) {
          const f = k / 2;
          const a =
            angle +
            0.112 * f * Math.pow(Math.max(0.015, 1 - t ** 3), 0.38) +
            t * (angle * 0.068 + 0.077 * seed(id + 5) - 0.039);
          const lift = 0.002 + 0.009 * t - 0.0016 * f * f + 0.003 * seed(id + 16);
          const z = center + (front - center + lift) * Math.cos(a);
          const x = (width + lift) * Math.sin(a);
          const b = points.length / 3;
          points.push(x, h + 0.002 * f * f, z);
          uv.push(0.5 + 0.5 * f, 1 - t);
          const light = tone * (0.67 + 0.39 * t - 0.08 * f * f);
          colors.push(light, light * 1.03, light * 1.11);
          if (j && k > -2) indices.push(b - 6, b - 1, b, b - 6, b, b - 5);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ roughness: 0.9, vertexColors: true, side: T.DoubleSide });
  mat.name = 'Breast';
  return new T.Mesh(geo, mat);
}

// Scapular feathers sweep from the shoulders down the sides of the body.
// Their tips become longer and darker where they overlap the folded wings.
export function scapulars() {
  const points: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (const side of [-1, 1])
    for (let row = 0; row < 10; row++) {
      const count = 11 + Math.min(row, 4);
      for (let i = 0; i < count; i++) {
        const u = (i + 0.4 * (row % 2)) / (count - 1);
        const seed = Math.sin(i * 49 + row * 126);
        const length = 0.044 + 0.004 * row + 0.012 * seed;
        const root = 0.386 - 0.018 * row - 0.022 * (1 - u) ** 2 + 0.007 * Math.sin(i * 11 + row * 17);
        for (let j = 0; j <= 7; j++) {
          const t = j / 7;
          const h = root - t * length;
          const lower = smooth(0.31 - h, 0, 0.2);
          const top = smooth(h, 0.332, 0.405);
          const width = 0.139 - 0.05 * lower - 0.047 * top + 0.009 * Math.sin(Math.PI * t);
          const depth = 0.112 - 0.045 * top;
          for (let k = -1; k <= 1; k++) {
            const b = points.length / 3;
            const a = (u - 0.5) * 2.42 + 0.137 * k * (1 - t ** 4) ** 0.46 - 0.14 * t;
            const x = side * (width * (0.49 + 0.51 * Math.cos(a)) - 0.003 * k * k);
            const z =
              0.067 - 0.129 * lower + 0.018 * top + depth * Math.sin(a) - t * (0.021 + (0.021 * row) / 10);
            points.push(x, h + 0.004 * k * k, z);
            uv.push(0.5 + 0.5 * k, 1 - t);
            const shade = (0.64 + 0.18 * seed) * (0.54 + 0.45 * t - 0.17 * k * k);
            colors.push(shade, shade * 0.98, shade * 1.09);
            if (j && k > -1) {
              if (side === 1) indices.push(b - 4, b, b - 1, b - 4, b - 3, b);
              else indices.push(b - 4, b - 1, b, b - 4, b, b - 3);
            }
          }
        }
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
