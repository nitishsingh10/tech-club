import { closestGuide } from './guardians';
import {
  observatoryOpen,
  equipped,
  activeQuest,
  nextQuest,
  nextBeacon,
  checkpoints,
} from '../data/mysteries';
import * as T from 'three';
import { marks, order, type Journal, type Relic, type Action } from '../data/mysteries';
import { Site, paint, randomStream, batch } from './build';
import { grottoZ, roofLevel, catchX, beaconFor } from './traversal';
import { caveDial } from './grotto';
import { bridgeHeight } from './gate';
import { clubZ, fireZ, hallX, hallZ } from './layout';
import { monuments } from './monuments';
import type { Walk } from './walk';

const bellX = -1.68,
  bellZ = -10.12;
const plates: {
  id: Exclude<Relic, 'bell'>;
  x: number;
  y: number;
  z: number;
  r: number;
  face: number;
  text: string;
}[] = [
  ...monuments.map(({ x, z }, id) => ({
    id,
    x,
    y: 0.91,
    z: z - 1.14,
    r: 0.32,
    face: -1,
    text: ['◎', '⚔', '✦', '⑂'][id],
  })),
  { id: 'blade', x: -hallX, y: 0.54, z: hallZ - 2.47, r: 0.229, face: 1, text: marks.blade },
  { id: 'sun', x: hallX, y: 0.59, z: hallZ + 0.74, r: 0.225, face: 1, text: marks.sun },
  { id: 'vault', x: 0, y: 0.93, z: fireZ - 2.39, r: 0.36, face: -1, text: '✧' },
];

const watchfires = [
  { x: -hallX, z: hallZ + 1.5, id: 'west', bit: 1 },
  { x: hallX, z: hallZ + 1.5, id: 'east', bit: 2 },
  { x: -1.75, z: clubZ, id: 'summit', bit: 4 },
] as const;

export function nearbyRelic(walk: Walk, j: Journal): Action | null {
  if (!walk.exploring || walk.climbing) return null;

  const { x, y: z } = walk.pos;
  if (walk.inObservatory) {
    if (Math.hypot(x, z - clubZ) < 3.18) return 'stars';
    return z > clubZ + 3.7 && Math.abs(x) < 2 && Math.cos(walk.camera.rotation.y) < -0.1 ? 'return' : null;
  }
  if (walk.inLounge) {
    if (observatoryOpen(j) && Math.hypot(x, z - clubZ + 5.65) < 2.18) return 'portal';
    return closestGuide(walk) ?? null;
  }
  if (!j.contracts) return null;
  const stage = activeQuest(j);
  const rope = walk.ropeAt();
  const yaw = walk.camera.rotation.y;
  if (rope) {
    if (walk.rooftop) return 'down';
    if (walk.released === rope) return 'up';
    if (nextQuest(j) > 4 || (stage === 4 && beaconFor(rope.roof) === nextBeacon(j))) {
      const dx = x - catchX(rope.roof),
        dz = z - rope.z;
      if (Math.hypot(dx, dz) < 2.68 && dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.68 * Math.hypot(dx, dz))
        return 'release';
    }
  }
  if (walk.raised) {
    if (stage === 4 && walk.rooftop)
      for (const fire of watchfires)
        if (fire.id === nextBeacon(j) && Math.hypot(x - fire.x, z - fire.z) < 2.28) return fire.id;
    return null;
  }
  if (walk.floor !== 0) return null;
  if (stage === 3 && walk.inCave && x > 21.1 && Math.abs(z - grottoZ) < 2.4) return 'iris';
  if (stage === 5 && Math.hypot(x - 3.08, z - fireZ) < 2.04) return 'torch';
  if (stage === 0 && Math.hypot(x - bellX, z - bellZ) < 1.02) return 'bell';
  for (const plate of plates) {
    if (stage !== (typeof plate.id === 'number' ? 1 : 2)) continue;
    const dx = x - plate.x,
      dz = z - plate.z,
      distance = Math.hypot(dx, dz);
    if (
      dz * plate.face > 0.12 &&
      distance < 2.45 &&
      dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.64 * distance
    )
      return plate.id;
  }
  return null;
}

// The brass inlays have a raised rim, etched dial and independent luminous enamel.
export function relics(s: Site, read: () => Journal) {
  return [0, 1, 2, 3, 4, 5].map((id) => {
    const objects = batch(s, () => buildRelics(s, read, id));
    s.scene.add(objects);
    return { objects, task: id };
  });
}
function buildRelics(s: Site, read: () => Journal, task: number) {
  const gold = s.metal(0xf3bf73, 0.63, 0.34);
  gold.emissive.setHex(0x401904);
  if (task === 2) {
    s.box(s.iron, 0, 0.91, fireZ - 2.24, 0.82, 0.92, 0.28);
    s.box(gold, 0, 1.392, fireZ - 2.24, 0.89, 0.045, 0.31);
  }
  for (const { id, x, y, z, r, face, text } of plates) {
    if (task !== (typeof id === 'number' ? 1 : 2)) continue;
    const dial = paint(256, (c, n) => {
      c.translate(n / 2, n / 2);
      c.fillStyle = '#291915';
      c.fillRect(-128, -128, n, n);
      c.strokeStyle = c.fillStyle = '#ffcc76';
      for (const radius of [82, 88, 122]) {
        c.beginPath();
        c.arc(0, 0, radius, 0, 2 * Math.PI);
        c.lineWidth = radius === 88 ? 4 : 2;
        c.stroke();
      }
      for (let i = 0; i < 48; i++) {
        c.rotate(Math.PI / 24);
        c.fillRect(-1.5, 94, 3, i % 6 ? 10 : 22);
      }
      c.font = text.length === 2 ? 'bold 85px serif' : '100px serif';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.fillText(text, 0, 5);
    });
    const enamel = new T.MeshBasicMaterial({ map: dial });
    s.add(new T.CylinderGeometry(r, r, 0.06, 48).rotateX(Math.PI / 2), s.iron, x, y, z);
    s.add(
      new T.CircleGeometry(r * 0.99, 48).rotateY(face < 0 ? Math.PI : 0),
      enamel,
      x,
      y,
      z + face * 0.033,
    );
    s.add(new T.TorusGeometry(r, 0.019, 8, 48), gold, x, y, z + face * 0.04);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s.add(
        new T.SphereGeometry(r * 0.047, 7, 5),
        gold,
        x + r * 0.9 * Math.cos(a),
        y + r * 0.9 * Math.sin(a),
        z + face * 0.049,
      );
    }
    s.updates.push((t) => {
      const journal = read();
      const lit =
        typeof id === 'number'
          ? order.indexOf(id) < journal.thread
          : id === 'vault'
            ? journal.open
            : journal[id];
      enamel.color.setScalar(lit ? 3.5 : 0.72 + 0.18 * Math.cos(t * 2 + x));
    });
  }

  if (task === 0) {
    const base = bridgeHeight(bellZ),
      top = base + 3.5;
    s.cylinder(s.iron, -2.66, base + 2.05, bellZ, 0.057, 3.05);
    s.beam(gold, new T.Vector3(-2.66, top - 0.62, bellZ), new T.Vector3(-2.14, top, bellZ), 0.035);
    s.box(s.timber, -2.16, top, bellZ, 1.33, 0.106, 0.12);
    for (const x of [-2.73, -2.57, -1.68, -1.55]) s.box(gold, x, top, bellZ, 0.052, 0.13, 0.14);
    const bell = new T.Group();
    bell.position.set(bellX, top, bellZ);
    function hang(g: T.BufferGeometry, m: T.Material, y: number) {
      const item = new T.Mesh(g, m);
      item.position.y = y;
      bell.add(item);
    }
    hang(new T.CylinderGeometry(0.018, 0.018, 0.26), s.cord, -0.14);
    const profile = [
      [0.03, 0],
      [0.13, -0.03],
      [0.19, -0.16],
      [0.21, -0.39],
      [0.27, -0.45],
      [0.27, -0.48],
      [0.23, -0.48],
      [0.18, -0.38],
      [0.14, -0.15],
      [0, -0.08],
    ];
    hang(
      new T.LatheGeometry(
        profile.map(([a, b]) => new T.Vector2(a, b)),
        36,
      ),
      gold,
      -0.23,
    );
    for (const [r, h] of [
      [0.185, 0.38],
      [0.204, 0.52],
      [0.21, 0.58],
      [0.27, 0.7],
    ])
      hang(new T.TorusGeometry(r, 0.012, 6, 36).rotateX(Math.PI / 2), s.iron, -h);
    hang(new T.CylinderGeometry(0.018, 0.018, 0.46), s.cord, -0.76);
    hang(new T.SphereGeometry(0.066, 14, 10), gold, -0.947);
    const silk = s.red.clone();
    hang(new T.BoxGeometry(0.094, 0.31, 0.024), silk, -1.137);
    hang(new T.BoxGeometry(0.105, 0.023, 0.031), gold, -1.253);
    s.scene.add(bell);
    let rung = read().bell,
      start = -100;
    s.updates.push((t) => {
      if (!rung && read().bell) {
        rung = true;
        start = t;
      }
      const age = t - start;
      bell.rotation.z = 0.065 * Math.sin(t * 2) + 0.64 * Math.sin(age * 12) * Math.exp(-age * 1.6);
      silk.emissive.setHex(rung ? 0xff9e23 : 0x791305);
    });
  } else if (task === 2) lanternFestival(s, read);
  else if (task === 4) {
    // Roof signals are a separate batch so none appear during the guided tour.
    for (const fire of watchfires) {
      const { x, z, bit } = fire;
      const roof = s.roofs.find((r) => Math.abs(r.x - x) < 2)!;
      const y = roofLevel(roof, x, z);
      const flame = s.paper.clone();
      s.cylinder(s.iron, x, y, z, 0.28, 0.69, 0.23);
      s.cylinder(gold, x, y + 0.38, z, 0.26, 0.08);
      s.cylinder(flame, x, y + 0.715, z, 0.21, 0.61, 0.21, 10);
      s.cylinder(s.tile, x, y + 1.12, z, 0.42, 0.21, 0.085, 8);
      for (const dir of [-1, 1]) s.box(gold, x + dir * 0.215, y + 0.712, z, 0.024, 0.63, 0.04);
      s.updates.push(() => flame.color.setScalar(read().fires & bit ? 5.8 : 0.26));
    }
  } else if (task === 5) {
    for (const [i, [x, z]] of checkpoints.slice(0, 2).entries()) {
      const ring = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.44, 0.19) });
      s.add(new T.TorusGeometry(1.26, 0.034, 8, 72), ring, x, 1.29, z);
      s.add(new T.TorusGeometry(1.34, 0.017, 8, 72), s.brass, x, 1.29, z);
      for (let k = 0; k <= i; k++)
        s.add(new T.OctahedronGeometry(0.117), ring, x + (k - i / 2) * 0.34, 2.95, z);
    }
    s.cylinder(s.iron, 2.64, 0.72, fireZ, 0.112, 1.28);
    s.cylinder(gold, 2.64, 1.36, fireZ, 0.11, 0.29, 0.27);
    s.add(new T.OctahedronGeometry(0.189).scale(1, 1.8, 1), s.ember, 2.64, 1.67, fireZ);
  } else if (task === 3) {
    caveDial(s);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const x = 24.31,
        y = 2.23 + 0.71 * Math.cos(a),
        v = grottoZ + 0.71 * Math.sin(a);
      const eye = new T.MeshBasicMaterial();
      s.add(new T.TorusGeometry(0.225, 0.034, 8, 32).rotateY(Math.PI / 2), gold, x, y, v);
      s.add(new T.IcosahedronGeometry(0.189, 1), eye, x, y, v);
      s.updates.push(() => eye.color.setHex(read().eyes & (1 << i) ? 0x78fff1 : 0x1e393e));
    }
  }
}

// A completed watch releases a procession of paper lanterns above the trees.
function lanternFestival(s: Site, read: () => Journal) {
  const rand = randomStream(4119);
  const lanterns = Array.from({ length: 80 }, () => ({
    x: (rand() - 0.5) * 86,
    z: -rand() * 95 - 4,
    phase: rand(),
    speed: 0.017 + rand() * 0.012,
    scale: 0.4 + rand() * 0.64,
  }));
  const skin = s.paper.clone();
  skin.color.setRGB(5.8, 1.95, 0.49);
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(0.27, 0.21, 0.67, 8), skin, lanterns.length);
  const light = new T.InstancedMesh(
    new T.PlaneGeometry(3.2, 3.2),
    new T.MeshBasicMaterial({
      map: s.soft,
      color: 0xff7f29,
      transparent: true,
      depthWrite: false,
      opacity: 0.26,
      blending: T.AdditiveBlending,
    }),
    lanterns.length,
  );
  light.frustumCulled = false;
  s.scene.add(light);
  const obj = new T.Object3D();
  mesh.frustumCulled = false;
  s.scene.add(mesh);
  s.updates.push((t) => {
    mesh.visible = light.visible = equipped(read(), 2);
    if (!mesh.visible) return;
    lanterns.forEach(({ x, z, phase, speed, scale }, i) => {
      const f = (phase + t * speed) % 1;
      obj.position.set(x + f * 6 + Math.sin(t * 0.4 + i), 14 + f * 32, z + 2 * Math.sin(i + t * 0.15));
      obj.rotation.set(0, 0, 0.14 * Math.sin(i + t * 0.7));
      obj.scale.setScalar(scale * Math.min(1, f * 9, (1 - f) * 8));
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      obj.lookAt(s.scene.userData.eye);
      obj.updateMatrix();
      light.setMatrixAt(i, obj.matrix);
    });
    mesh.instanceMatrix.needsUpdate = light.instanceMatrix.needsUpdate = true;
  });
}
