import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Site, paint } from './build';

const smooth = T.MathUtils.smoothstep;
const V = T.Vector3;

// A cambered vane, with a raised shaft and a narrow trailing tip.
function feather() {
  const g = new T.PlaneGeometry(1, 1, 6, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      t = p.getY(i) + 0.5;
    const width = Math.pow(Math.sin(Math.PI * (0.055 + 0.945 * t)), 0.42);
    p.setXYZ(
      i,
      0.5 * u * width + 0.15 * t * t,
      t,
      0.066 * Math.sin(t * 3.14) - 0.034 * Math.abs(u) * width,
    );
  }
  g.computeVertexNormals();
  return g;
}
function wings(s: Site, x: number, z: number) {
  const map = paint(256, (ctx, n) => {
    const grad = ctx.createLinearGradient(0, 0, 0, n);
    grad.addColorStop(0, '#674a35');
    grad.addColorStop(0.16, '#30201c');
    grad.addColorStop(0.74, '#694837');
    grad.addColorStop(1, '#362724');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, n, n);
    for (let j = 0; j < n + 70; j++)
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = j % 3 ? '#160e0a44' : '#dfb88745';
        ctx.beginPath();
        ctx.moveTo(128, j);
        ctx.quadraticCurveTo(128 + dir * 88, j - 19, 128 + dir * 128, j - 63);
        ctx.stroke();
      }
    ctx.fillStyle = '#bf936b99';
    ctx.fillRect(127, 0, 3, n);
  });
  const material = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    roughness: 0.69,
    emissiveMap: map,
    emissive: 0x866346,
  });
  const plumage = new T.InstancedMesh(feather(), material, 2 * (12 + 16 + 21 + 25));
  plumage.position.set(x, 0, z);
  plumage.frustumCulled = false;
  plumage.instanceMatrix.setUsage(T.DynamicDrawUsage);
  plumage.name = 'Garuda flight feathers';
  s.scene.add(plumage);
  const quill = new T.Object3D(),
    end = new V(),
    target = new V();
  const axis = new V(),
    width = new V(),
    normal = new V(),
    basis = new T.Matrix4(),
    up = new V(0, 0, 1);
  // The wrist opens after the elbow. Long primary feathers fan out last.
  return (open: number, time: number) => {
    let id = 0;
    const elbow = smooth(open, 0, 0.76),
      wrist = smooth(open, 0.15, 0.94),
      fan = smooth(open, 0.29, 1);
    const lift = 0.16 * Math.sin(Math.PI * open) + open * 0.026 * Math.sin(time * 2.3);
    for (const sign of [-1, 1]) {
      const shoulder = new V(sign * 0.365, 2.89, 0.23);
      const joint = new V(sign * (0.48 + 0.67 * elbow), 2.69 + 0.51 * elbow + lift, -0.24);
      const hand = new V(
        sign * (0.49 + 1.55 * wrist),
        2.45 + 1.12 * wrist + lift * 1.6,
        -0.37 + 0.52 * wrist,
      );
      for (const [layer, count] of [12, 16, 21, 25].entries()) {
        for (let j = 0; j < count; j++, id++) {
          const f = j / (count - 1);
          const primary = layer === 0;
          const a = primary ? 1 : f;
          const start = quill.position;
          if (a < 0.45) start.lerpVectors(shoulder, joint, a / 0.45);
          else start.lerpVectors(joint, hand, (a - 0.45) / 0.55);
          start.y += 0.12 * Math.sin(a * Math.PI) * elbow;
          start.z += 0.063 * layer + 0.007 * j;
          end.set(sign * (0.32 + a * 0.07), 1.77 - 0.13 * a, -0.54 - 0.44 * a);
          if (primary) {
            const angle = -1.27 + 1.58 * f;
            const length = 1.41 + 0.5 * Math.sin(2.35 * f) + 0.12 * Math.cos(j * 3.2);
            end.lerp(
              target.set(
                hand.x + sign * length * Math.cos(angle),
                hand.y + length * Math.sin(angle) + 0.035 * Math.sin(time * 3 - f * 6),
                -0.42 - 0.29 * f,
              ),
              fan,
            );
          } else {
            end.lerp(
              target.set(
                sign * (0.59 + 1.99 * f),
                2.07 - 0.18 * Math.sin(f * 3.14) + 0.18 * f + lift,
                -0.46 + 0.14 * f,
              ),
              wrist,
            );
          }
          axis.subVectors(end, start);
          const len =
            axis.length() * (primary ? 1 : [1, 1, 0.69, 0.41][layer]) * (1 + 0.025 * Math.sin(j * 9.6));
          axis.normalize();
          width.crossVectors(axis, up).normalize();
          normal.crossVectors(width, axis);
          basis.makeBasis(width, axis, normal);
          quill.quaternion.setFromRotationMatrix(basis);
          quill.scale.set((primary ? 0.287 : 0.31) * (0.29 + 0.71 * elbow) * (1 - 0.084 * layer), len, 1);
          quill.updateMatrix();
          plumage.setMatrixAt(id, quill.matrix);
          if (time === 0)
            plumage.setColorAt(id, new T.Color().setScalar(0.57 + 0.12 * layer + 0.29 * Math.sin(14 * j)));
        }
      }
    }
    plumage.instanceMatrix.needsUpdate = true;
  };
}

export function garuda(s: Site, x: number, z: number) {
  new GLTFLoader().load('/models/eagle.glb', ({ scene }) => {
    if (s.scene.userData.disposed) return;
    const bird = scene.getObjectByName('Eagle') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    bird.material.emissiveMap = bird.material.map;
    bird.material.emissive.set(0x946f4c);
    bird.receiveShadow = true;
    bird.material.color.set(0xffecd2);
    bird.material.roughness = 0.69;
    bird.material.metalness = 0.13;
    scene.scale.setScalar(4.63);
    scene.position.set(x, 1.395, z);
    s.scene.add(scene);
    const pose = wings(s, x, z);
    pose(0, 0);
    // The source has no skeleton. Blend rest-space normals and vertices at
    // the neck, leaving beak and skull rigid and the talons fixed.
    const { position, normal } = bird.geometry.attributes;
    const neck = new V(0, 0.396, 0.103);
    const vertices: { i: number; rest: T.Vector3; n: T.Vector3; weight: number }[] = [];
    for (let i = 0; i < position.count; i++) {
      const p = new V().fromBufferAttribute(position, i);
      const weight = smooth(p.y, 0.36, 0.438);
      if (weight > 0)
        vertices.push({ i, rest: p.sub(neck), n: new V().fromBufferAttribute(normal, i), weight });
    }
    const rotation = new T.Quaternion(),
      q = new T.Quaternion(),
      euler = new T.Euler(),
      v = new V();
    let last = s.clock.value,
      open = 0,
      lastOpen = 0,
      yaw = -0.42,
      pitch = 0,
      active = false;
    s.updates.push((t) => {
      const dt = t - last;
      last = t;
      if (!dt) return;
      const eye = s.scene.userData.eye as T.Vector3;
      const dx = eye.x - x,
        dz = eye.z - z;
      const d = Math.hypot(dx, dz);
      if (d > 21 && open === 0) return;
      active = dz > -0.6 && Math.abs(dx) < 5 && d < (active ? 10.5 : 8.9);
      open = T.MathUtils.clamp(open + (active ? 0.86 : -0.66) * dt, 0, 1);
      const tracking = dz > 0 && d < 13 && Math.abs(dx) < 6;
      const target = tracking
        ? T.MathUtils.clamp(Math.atan2(dx, dz - 0.5), -1.09, 1.09)
        : -0.43 + 0.29 * Math.sin(t * 1.6);
      yaw = T.MathUtils.damp(yaw, target + 0.038 * Math.sin(3 * t), 6, dt);
      pitch = T.MathUtils.damp(
        pitch,
        (tracking ? Math.min(0.48, Math.atan2(1.95, d)) : 0) + 0.047 * Math.sin(t * 2.72),
        5,
        dt,
      );
      rotation.setFromEuler(euler.set(pitch, yaw, 0.044 * Math.sin(t * 1.87), 'YXZ'));
      for (const { i, rest, n, weight } of vertices) {
        q.identity().slerp(rotation, weight);
        v.copy(rest).applyQuaternion(q).add(neck);
        position.setXYZ(i, v.x, v.y, v.z);
        v.copy(n).applyQuaternion(q);
        normal.setXYZ(i, v.x, v.y, v.z);
      }
      position.needsUpdate = normal.needsUpdate = true;
      if (open > 0 || active || lastOpen > 0) pose(open, t);
      lastOpen = open;
    });
  });
}
