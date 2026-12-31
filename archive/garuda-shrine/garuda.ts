import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { coverts, hackles, spread, vane } from './plumage';
import { scapulars, breastFeathers, buildStance, eyes, gaze } from './raptor';
import { Site } from './build';

const smooth = T.MathUtils.smoothstep;
const V = T.Vector3;

// Lift the wrists ahead of the long primaries. Shape the two intermediate
// poses before anchoring the coverts so their roots follow the same arc.
function liftWrists(mesh: T.Mesh) {
  const { position } = mesh.geometry.attributes;
  const poses = mesh.geometry.morphAttributes.position;
  const dict = mesh.morphTargetDictionary;
  if (!dict || !poses) return;
  const start = poses[dict.Open_35],
    reach = poses[dict.Open_70],
    open = poses[dict.Open_100];
  if (!start || !reach || !open) return;
  for (let i = 0; i < position.count; i++) {
    const span = Math.abs(position.getX(i) + open.getX(i));
    const wrist = smooth(span, 0.15, 0.48) * (1 - smooth(span, 0.53, 0.9));
    start.setY(i, start.getY(i) + 0.135 * wrist);
    reach.setY(i, reach.getY(i) + 0.071 * wrist);
  }
}

export function garuda(s: Site, x: number, z: number) {
  new GLTFLoader().load('/models/eagle.glb', ({ scene }) => {
    if (s.scene.userData.disposed) return;
    const eagle = scene.getObjectByName('Eagle') ?? scene;
    scene.scale.setScalar(4.36);
    scene.position.set(x, 1.195, z);
    s.scene.add(scene);
    const brownMap = vane();
    const breast = breastFeathers();
    breast.material.map = brownMap;
    eagle.add(hackles(), ...eyes(), breast, new T.Mesh(scapulars(), breast.material));

    // Blend the neck into the breast, keeping the skull rigid and talons fixed.
    // The wing poses are independent of the gaze and breathing cycle.
    const neck = new V(0, 0.395, 0.125);
    const neckParts: {
      position: T.BufferAttribute;
      normal: T.BufferAttribute;
      vertices: { i: number; rest: T.Vector3; n: T.Vector3; weight: number; breath: number }[];
    }[] = [];
    const morphParts: { mesh: T.Mesh; i35: number; i70: number; i100: number }[] = [];

    let layer: T.Mesh | undefined;
    eagle.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      obj.receiveShadow = true;
      buildStance(obj.geometry);
      liftWrists(obj);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!(m instanceof T.MeshStandardMaterial)) continue;
        const brown = m.name === 'Mat_BrownFeather';
        if (brown && spread(obj)) {
          layer = coverts(obj);
          m.vertexColors = true;
          m.map?.dispose();
          m.map = brownMap;
          m.normalScale.set(0.04, 0.04);
        }
        if (m.name === 'Cornea') continue;
        const dark = brown || m.name === 'Breast';
        m.emissiveMap = m.map;
        if (m.map) m.emissive.set(dark ? 0x8b7664 : 0x343032);
        m.color.set(dark ? 0xbac6d1 : 0xaaa8a2);
        if (m.name.startsWith('Mat_Eagle_Body')) {
          const { position } = obj.geometry.attributes;
          const colors = new Float32Array(position.count * 3);
          for (let i = 0; i < position.count; i++) {
            const h = position.getY(i);
            const feet = smooth(h, 0.0, 0.059);
            const beak = smooth(position.getZ(i), 0.232, 0.257);
            const value = (0.23 + 0.77 * feet) * (1 - beak * 0.62);
            colors.set([value, value * (0.69 + 0.31 * feet), value], i * 3);
          }
          obj.geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
          m.vertexColors = true;
        }
        m.roughness = brown ? 0.78 : 0.73;
        m.metalness = 0;
        m.side = T.DoubleSide;
      }

      const { position, normal } = obj.geometry.attributes;
      if (position && normal) {
        const vertices: { i: number; rest: T.Vector3; n: T.Vector3; weight: number; breath: number }[] =
          [];
        for (let i = 0; i < position.count; i++) {
          const p = new V().fromBufferAttribute(position, i);
          const weight = smooth(p.y, 0.339, 0.432) * (1 - smooth(Math.abs(p.x), 0.083, 0.132));
          const breath =
            smooth(p.y, 0.114, 0.252) * (1 - smooth(p.y, 0.32, 0.442)) * smooth(p.z, 0.036, 0.18);
          if (weight > 0 || breath > 0)
            vertices.push({
              i,
              rest: p.sub(neck),
              n: new V().fromBufferAttribute(normal, i),
              weight,
              breath,
            });
        }
        if (vertices.length > 0) neckParts.push({ position, normal, vertices });
      }

      const dict = obj.morphTargetDictionary;
      if (dict && obj.morphTargetInfluences) {
        morphParts.push({
          mesh: obj,
          i35: dict['Open_35'] ?? -1,
          i70: dict['Open_70'] ?? -1,
          i100: dict['Open_100'] ?? -1,
        });
      }
    });

    if (layer) eagle.add(layer);

    // Blend through the elbow, wrist and flight-feather shapes with a
    // continuous velocity at each joint. The tail fans a little later.
    s.poseGaruda = (extension) => {
      for (const { mesh, i35, i70, i100 } of morphParts) {
        const inf = mesh.morphTargetInfluences!;
        const tail = mesh.material instanceof T.Material && mesh.material.name === 'Mat_WhiteFeather';
        const t = T.MathUtils.smootherstep(extension, tail ? 0.16 : 0.04, 1);
        const folded = 1 - t;
        if (i35 >= 0) inf[i35] = 3 * folded * folded * t;
        if (i70 >= 0) inf[i70] = 3 * folded * t * t;
        if (i100 >= 0) inf[i100] = t * t * t;
      }
    };
    s.poseGaruda(0);

    const look = gaze(),
      q = new T.Quaternion(),
      v = new V(),
      posedNormal = new V();
    let last = s.clock.value;
    s.updates.push((t) => {
      const dt = t - last;
      last = t;
      if (!dt) return;
      const eye = s.scene.userData.eye as T.Vector3;
      const dx = eye.x - x,
        dz = eye.z - z;
      if (Math.hypot(dx, dz) > 19) return;
      const rotation = look(dt, dx, dz);
      const inhale = 0.0026 * Math.sin(2.19 * t + 0.18 * Math.sin(t * 0.61));
      for (const { position, normal, vertices } of neckParts) {
        for (const { i, rest, n, weight, breath } of vertices) {
          v.copy(rest);
          if (weight > 0) {
            const turn = weight === 1 ? rotation : q.identity().slerp(rotation, weight);
            v.applyQuaternion(turn);
            const aligned = posedNormal.copy(n).applyQuaternion(turn);
            normal.setXYZ(i, aligned.x, aligned.y, aligned.z);
          }
          v.add(neck);
          position.setXYZ(i, v.x, v.y + inhale * 0.25 * breath, v.z + inhale * breath);
        }
        position.needsUpdate = normal.needsUpdate = true;
      }
    });
  });
}
