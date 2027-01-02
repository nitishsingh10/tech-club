import * as T from 'three';
import { Site, paint } from './build';
import { DOMAINS } from '../data/clubData';

export const monuments = [
  { x: -7.15, z: -25.9, color: 0x3bdcfd },
  { x: 7.15, z: -25.9, color: 0xff6e35 },
  { x: -5.25, z: -35.65, color: 0xbf8bff },
  { x: 5.25, z: -35.65, color: 0x3ae6ac },
];

const tau = Math.PI * 2;
const sides = [-1, 1];
type Point = (x: number, y: number, z?: number) => T.Vector3;
type Finish = { gold: T.Material; steel: T.Material; light: T.Material; jewel: T.Material };

function pedestal(s: Site, i: number, { gold, light, jewel }: Finish) {
  const { x, z, color } = monuments[i];
  const { code, name } = DOMAINS[i];
  const accent = '#' + color.toString(16).padStart(6, '0');
  const plaque = paint(1024, (c, n) => {
    c.canvas.height = 294;
    const g = c.createLinearGradient(0, 0, 0, 294);
    g.addColorStop(0, '#1b1514');
    g.addColorStop(0.48, '#080d14');
    g.addColorStop(1, '#1a1212');
    c.fillStyle = g;
    c.fillRect(0, 0, n, 294);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = accent;
    c.font = 'bold 46px monospace';
    c.fillText('D O M A I N  /  ' + code, n / 2, 84);
    for (const side of sides) {
      c.fillRect(side < 0 ? 72 : 827, 84, 125, 3);
      c.save();
      c.translate(n / 2 + side * 282, 85);
      c.rotate(Math.PI / 4);
      c.fillRect(-9, -9, 18, 18);
      c.restore();
    }
    c.fillStyle = '#ffedc8';
    c.font = 'bold 83px serif';
    c.fillText(name.toUpperCase(), 512, 189, 929);
    c.strokeStyle = '#d6a05a';
    for (const d of [6, 17]) {
      c.lineWidth = d === 6 ? 6 : 2;
      c.strokeRect(d, d, n - d * 2, 294 - d * 2);
    }
  });
  plaque.anisotropy = 8;
  const enamel = new T.MeshBasicMaterial({ map: plaque });
  s.block(x, z, 3, 3);
  s.contact(x, z, 6.4);
  for (let j = 0; j < 3; j++) {
    const w = 3 - j * 0.266;
    s.box(s.stone, x, 0.081 + j * 0.157, z, w, 0.156, w);
    s.box(j === 2 ? gold : s.brass, x, 0.147 + j * 0.157, z, w + 0.008, 0.018, w + 0.008);
  }
  s.box(s.iron, x, 0.902, z, 2.256, 0.888, 2.256);
  s.box(jewel, x, 0.513, z, 2.36, 0.062, 2.36);
  s.box(gold, x, 1.278, z, 2.384, 0.047, 2.384);
  s.box(s.stone, x, 1.36, z, 2.54, 0.129, 2.54);
  for (let j = 0; j < 4; j++) {
    const a = (j * tau) / 4,
      b = a + Math.PI / 4;
    const px = x + 1.537 * Math.sin(b),
      pz = z + 1.537 * Math.cos(b);
    s.cylinder(s.red, px, 0.903, pz, 0.094, 0.805, 0.094, 12);
    for (const h of [0.57, 1.23]) s.cylinder(gold, px, h, pz, 0.125, 0.077, 0.125, 12);
    s.add(new T.OctahedronGeometry(0.115), light, px, 1.471, pz);
    s.cylinder(gold, px, 1.44, pz, 0.134, 0.035, 0.122);
    const face = (geo: T.BufferGeometry, m: T.Material, h: number, d: number) =>
      s.add(geo.rotateY(a), m, x + d * Math.sin(a), h, z + d * Math.cos(a));
    if (j !== 2) face(new T.PlaneGeometry(1.982, 0.595), enamel, 0.903, 1.137);
    else {
      for (const side of sides) {
        for (const row of [-1, 0, 1])
          s.box(gold, x + side * 0.66, 0.902 + row * 0.061, z - 1.133, row ? 0.39 : 0.58, 0.009, 0.012);
        s.box(gold, x + side * 0.66, 0.902, z - 1.15, 0.118, 0.118, 0.027, Math.PI / 4);
        s.box(jewel, x + side * 0.66, 0.902, z - 1.167, 0.071, 0.071, 0.018, Math.PI / 4);
      }
    }
    face(new T.BoxGeometry(1.713, 0.025, 0.031), light, 0.256, 1.37);
    for (const side of sides)
      face(new T.BoxGeometry(1.996, 0.024, 0.059), gold, 0.902 + side * 0.309, 1.131);
  }
  s.cylinder(s.iron, x, 1.509, z, 1.19, 0.17, 1.069, 40);
  for (const r of [1.076, 0.785])
    s.add(new T.TorusGeometry(r, 0.021, 6, 64).rotateX(Math.PI / 2), r > 1 ? light : gold, x, 1.595, z);
  for (let j = 0; j < 36; j++) {
    const a = (tau * j) / 36;
    s.box(
      j % 9 ? gold : light,
      x + 0.932 * Math.sin(a),
      1.602,
      z + 0.932 * Math.cos(a),
      0.033,
      0.019,
      j % 3 ? 0.094 : 0.197,
      0,
      a,
    );
  }
  s.lamp(x, 2.52, z + 1.243, color);
  s.glow(x, 2.867, z + 0.218, 3.85, accent, 0.153);
}

// A hammered brass globe with a moving equatorial track. The dots and
// connecting arcs share spherical coordinates, so they turn as one.
function web(s: Site, v: Point, { gold, light, steel }: Finish) {
  const p = v(0, 2.967);
  const map = paint(1024, (c, n) => {
    c.canvas.height = 512;
    c.fillStyle = '#041329';
    c.fillRect(0, 0, n, 512);
    for (let i = 0; i < 200; i++) {
      const a = i * 2.4,
        x = (i * 231.7) % n,
        y = 256 + 192 * Math.sin(a);
      c.beginPath();
      c.fillStyle = i % 6 ? '#207daf' : '#84ebff';
      c.arc(x, y, i % 6 ? 2.6 : 5.3, 0, tau);
      c.fill();
      c.strokeStyle = i % 3 ? '#2176a6' : '#57d4ed';
      c.lineWidth = i % 6 ? 1 : 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 19, y + 19);
      c.lineTo(x + 68, y + 19);
      c.stroke();
    }
    c.strokeStyle = '#54adc5';
    for (let i = 0; i < 32; i++) c.strokeRect(i * 32, 0, 32, 512);
    for (let i = 0; i < 16; i++) c.strokeRect(0, i * 32, 1024, 32);
  });
  const sphere = new T.Mesh(
    new T.SphereGeometry(0.843, 48, 32),
    new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: new T.Color(0.27, 1.61, 1.97),
      roughness: 0.34,
      metalness: 0.42,
    }),
  );
  sphere.position.copy(p);
  s.scene.add(sphere);
  s.cylinder(gold, p.x, 1.765, p.z, 0.375, 0.322, 0.152);
  s.cylinder(s.iron, p.x, 1.858, p.z, 0.211, 0.111);
  const at = (g: T.BufferGeometry, m: T.Material) => s.add(g, m, p.x, p.y, p.z);
  for (let i = 0; i < 6; i++)
    at(new T.TorusGeometry(0.914, 0.017, 6, 56).rotateY((i * Math.PI) / 6), gold);
  for (const y of [-0.64, -0.37, 0, 0.37, 0.64])
    at(
      new T.TorusGeometry(Math.sqrt(0.916 ** 2 - y * y), 0.022, 6, 56)
        .rotateX(Math.PI / 2)
        .translate(0, y, 0),
      gold,
    );
  at(new T.TorusGeometry(1.084, 0.051, 8, 72).rotateY(0.204), gold);
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48;
    at(
      new T.BoxGeometry(0.029, i % 4 ? 0.063 : 0.159, 0.032)
        .translate(0, 1.14, 0)
        .rotateZ(a)
        .rotateY(0.204),
      i % 4 ? gold : light,
    );
  }
  const orbitAngle = new T.Euler(1.186, 0, 0.47, 'ZXY');
  const orbit = (g: T.BufferGeometry) => g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(orbitAngle));
  at(orbit(new T.TorusGeometry(1.33, 0.046, 8, 88)), steel);
  at(orbit(new T.TorusGeometry(1.385, 0.014, 6, 88)), light);
  const satellite = new T.Mesh(new T.IcosahedronGeometry(0.108, 1), light);
  s.scene.add(satellite);
  s.updates.push((t) => {
    sphere.rotation.y = t * 0.199;
    satellite.position
      .set(1.339 * Math.cos(t * 0.528), 1.339 * Math.sin(t * 0.528), 0)
      .applyEuler(orbitAngle)
      .add(p);
  });
}

// Paired curved blades with contrasting bevels, round guards and bound grips.
function contest(s: Site, v: Point, { gold, light, steel, jewel }: Finish) {
  const center = v(0, 2.857, -0.295);
  const at = (g: T.BufferGeometry, m: T.Material) => s.add(g, m, center.x, center.y, center.z);
  for (const r of [1.154, 1.068, 0.987])
    at(new T.TorusGeometry(r, r > 1.1 ? 0.069 : 0.021, 8, 72), r > 1.1 ? gold : light);
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36;
    at(
      new T.ConeGeometry(i % 3 ? 0.042 : 0.083, i % 3 ? 0.129 : 0.295, 4)
        .translate(0, i % 3 ? 1.25 : 1.323, 0)
        .rotateZ(a),
      gold,
    );
  }
  const sun = new T.Mesh(new T.TorusGeometry(1.11, 0.021, 5, 76, tau * 0.213), light);
  sun.position.copy(center);
  sun.position.z += 0.061;
  s.scene.add(sun);
  s.updates.push((t) => {
    sun.rotation.z = 0.53 * t;
  });
  for (const sign of sides) {
    const point = (t: number, u = 0, d = 0) =>
      v(sign * (-0.864 + 0.608 * t + 0.794 * u), 1.66 + 0.794 * t - 0.608 * u, 0.147 * sign + d);
    s.beam(s.iron, point(0), point(0.753), 0.103);
    for (let i = 0; i < 9; i++)
      s.beam(i % 8 ? jewel : gold, point(0.084 * i), point(0.084 * i + 0.041), 0.112);
    s.beam(gold, point(0.707), point(0.809), 0.285, 0.285, 24);
    s.beam(s.iron, point(0.734), point(0.774), 0.293, 0.293, 24);
    s.beam(gold, point(0.815), point(0.927), 0.123);
    const blade = new T.PlaneGeometry(1, 1, 4, 30);
    const ridge: T.Vector3[] = [];
    for (let i = 0; i <= 30; i++) {
      const f = i / 30;
      const w = 0.135 * (1 - 0.26 * f) * (1 - f ** 19);
      const curve = 0.237 * f * f;
      for (const [j, k] of [-1, 0, 1, 0, -1].entries()) {
        const p = point(0.889 + f * 2.441, curve + k * w, (j === 1 ? 0.48 : j === 3 ? -0.48 : 0) * w);
        blade.attributes.position.setXYZ(i * 5 + j, p.x, p.y, p.z);
        if (j === 1) ridge.push(p);
      }
    }
    blade.computeVertexNormals();
    s.add(blade, steel, 0, 0, 0);
    s.add(new T.TubeGeometry(new T.CatmullRomCurve3(ridge), 30, 0.014, 5), light, 0, 0, 0);
  }
}

// Signals converge on a slowly turning crystal between the two hemispheres.
function intelligence(s: Site, v: Point, { gold, steel, light, jewel }: Finish) {
  const hub = v(0, 2.961);
  s.cylinder(gold, hub.x, 1.772, hub.z, 0.423, 0.347, 0.135);
  const cage = new T.IcosahedronGeometry(1.19).rotateX(0.553574);
  const edges = new T.EdgesGeometry(cage);
  const a = edges.attributes.position;
  const nodes: T.Vector3[] = [];
  for (let i = 0; i < a.count; i += 2) {
    const p = new T.Vector3().fromBufferAttribute(a, i).add(hub);
    const q = new T.Vector3().fromBufferAttribute(a, i + 1).add(hub);
    s.beam(steel, p, q, 0.024);
    for (const node of [p, q]) {
      if (nodes.some((n) => n.distanceToSquared(node) < 0.0001)) continue;
      nodes.push(node);
      const { x, y, z } = node;
      s.beam(gold, node, hub, 0.016);
      s.add(new T.IcosahedronGeometry(0.157, 1), jewel, x, y, z);
      s.add(new T.TorusGeometry(0.163, 0.024, 6, 20).rotateX(1.18), gold, x, y, z);
      s.add(new T.OctahedronGeometry(0.119), light, x, y, z + 0.123);
    }
  }
  edges.dispose();
  cage.dispose();
  const core = new T.Mesh(new T.OctahedronGeometry(0.49).scale(0.9, 1.39, 0.9), jewel);
  core.position.copy(hub);
  const frame = new T.LineSegments(
    new T.EdgesGeometry(core.geometry),
    new T.LineBasicMaterial({ color: new T.Color(1.96, 0.59, 3.2) }),
  );
  core.add(frame);
  s.scene.add(core);
  const signal = new T.InstancedMesh(new T.IcosahedronGeometry(0.052), light, nodes.length);
  const transform = new T.Matrix4(),
    pos = new T.Vector3();
  signal.frustumCulled = false;
  s.scene.add(signal);
  s.updates.push((t) => {
    core.rotation.y = t * 0.423;
    nodes.forEach((n, i) => {
      pos.lerpVectors(n, hub, (t * 0.51 + i * 0.382) % 1);
      signal.setMatrixAt(i, transform.makeTranslation(pos.x, pos.y, pos.z));
    });
    signal.instanceMatrix.needsUpdate = true;
  });
}

// Cast branches carry light from the trunk to each contribution.
function openSource(s: Site, v: Point, { gold, jewel, light, steel }: Finish) {
  const p = v(0, 1.752);
  s.cylinder(gold, p.x, p.y, p.z, 0.367, 0.32, 0.186);
  const paths: T.CatmullRomCurve3[] = [];
  for (const dir of [-1, 0, 1]) {
    const height = dir === 0 ? 3.867 : 3.188;
    const curve = new T.CatmullRomCurve3([
      v(0, 1.843),
      v(0, 2.063),
      v(dir * 0.33, 2.331),
      v(dir * 0.837, 2.536),
      v(dir * 0.958, height - 0.288),
    ]);
    paths.push(curve);
    s.add(new T.TubeGeometry(curve, 32, 0.099, 10), dir ? gold : steel, 0, 0, 0);
    s.add(new T.TubeGeometry(curve, 32, 0.023, 6), light, 0, 0, 0.097);
    const node = v(dir * 0.958, height);
    for (const [r, m] of [
      [0.338, gold],
      [0.252, light],
    ] as const)
      s.add(new T.TorusGeometry(r, r > 0.3 ? 0.061 : 0.018, 8, 36), m, node.x, node.y, node.z);
    s.add(new T.OctahedronGeometry(0.194).scale(0.8, 1.116, 0.8), jewel, node.x, node.y, node.z);
    for (const side of sides) {
      s.add(new T.OctahedronGeometry(0.073), gold, node.x + 0.416 * side, node.y, node.z);
    }
    if (dir) {
      // Paired gilt leaves with a raised central vein.
      for (let j = 0; j < 2; j++) {
        const root = v(dir * (j ? 0.752 : 0.16), j ? 2.487 : 2.2, -0.093);
        const angle = dir * (j ? 0.465 : -0.38);
        const leaf = new T.SphereGeometry(1, 14, 10)
          .scale(0.121, 0.34, 0.065)
          .translate(0, 0.264, 0)
          .rotateZ(angle);
        s.add(leaf, jewel, root.x, root.y, root.z);
        s.beam(
          gold,
          root.clone().add(new T.Vector3(0, 0, 0.045)),
          root.clone().add(new T.Vector3(-Math.sin(angle) * 0.524, Math.cos(angle) * 0.524, 0.035)),
          0.012,
        );
      }
    }
  }
  // Side shoots keep the silhouette readable in profile.
  for (const sign of sides) {
    const a = v(sign * 0.586, 2.448);
    const b = v(sign * 0.67, 2.82, sign * 0.56);
    s.beam(gold, a, b, 0.036);
    s.add(new T.OctahedronGeometry(0.152), jewel, b.x, b.y, b.z);
  }
  const marker = new T.Mesh(new T.SphereGeometry(0.069, 10, 8), light);
  s.scene.add(marker);
  s.updates.push((t) => {
    const phase = t * 0.666;
    paths[Math.floor(phase) % 3].getPointAt(phase % 1, marker.position);
    marker.position.z += 0.121;
  });
}

export function courtyard(s: Site) {
  const gold = s.metal(0xf1ba66, 0.68, 0.31);
  gold.emissive.set(0x663812);
  const steel = s.metal(0xc1d8e6, 0.66, 0.26);
  steel.emissive.set(0x263851);
  steel.side = T.DoubleSide;
  const designs = { 'web-dev': web, cp: contest, aiml: intelligence, 'open-source': openSource };
  for (const [i, { x, z, color }] of monuments.entries()) {
    const light = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(2.37) });
    const jewel = s.metal(color, 0.4, 0.19);
    jewel.emissive.set(color).multiplyScalar(0.45);
    const finish = { gold, steel, light, jewel };
    pedestal(s, i, finish);
    designs[DOMAINS[i].id](s, (a, b, c = 0) => new T.Vector3(x + a, b, z + c), finish);
  }
}
