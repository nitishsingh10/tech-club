import { cutMouth } from './grotto';
import * as T from 'three';
import type { Site } from './build';

// The stream, terrain and tree roots share the same world-space profile.
// X runs upstream, away from the bridge.
export const lipX = 15.1;
export const streamZ = (x: number) => -11.73 + 0.84 * (1 - Math.cos((x - lipX) * 0.34));
export const streamY = (x: number) => 6.65 + Math.max(0, x - lipX) * 0.126;

const smooth = T.MathUtils.smoothstep;
export function bankHeight(x: number, z: number) {
  const u = x - lipX;
  const across = z - streamZ(x);
  const d = Math.abs(across);
  const fold =
    Math.sin(0.74 * x + 0.38 * z) + 0.48 * Math.sin(1.9 * z - 0.55 * x) + 0.24 * Math.sin(x * 3 + z * 2);
  // Cut a channel between two uneven shoulders. The far slope recedes
  // behind the line of maples along the domain court.
  const channel = smooth(d + 0.18 * fold, 2.03, 4.54);
  const ridge =
    channel * (2.25 + 0.67 * fold + 0.5 * Math.sin(0.46 * x)) + smooth(u, 5, 26) * (4.3 + fold);
  const face = smooth(u + channel * (1.1 + 0.53 * fold), -1.86, 0.38 + smooth(across, 4.2, 7.25) * 3.2);
  const shore = smooth(z + smooth(u, 10, 18) * 7 + 0.39 * fold, -18.12, -14.16 + smooth(u, 2, 6) * 1.83);
  const slope = 1 - smooth(z + fold, -5, 9);
  const back = 1 - smooth(u, 24, 36);
  return -1.2 + face * shore * slope * back * (streamY(x) + 0.96 + ridge + 0.086 * fold);
}

export function riverbank(s: Site) {
  const ground = new T.PlaneGeometry(44, 38, 132, 114).rotateX(-Math.PI / 2).translate(lipX + 14, 0, -8);
  const p = ground.attributes.position,
    uv = ground.attributes.uv;
  const tint = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = bankHeight(x, z);
    p.setY(i, y);
    uv.setXY(i, (x + 0.58 * z) / 2.75, (z + 0.83 * y) / 2.9);
    const steep = Math.hypot(bankHeight(x + 0.28, z) - y, bankHeight(x, z + 0.28) - y);
    const moss = 1 - smooth(steep, 0.1, 0.64);
    tint.push(0.34 - 0.2 * moss, 0.37 + 0.05 * moss, 0.41 - 0.24 * moss);
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  ground.computeVertexNormals();
  const bank = new T.MeshPhongMaterial({
    map: s.map('mossy_rock'),
    normalMap: s.map('dark_rock_02-normal'),
    normalScale: new T.Vector2(0.53, 0.53),
    vertexColors: true,
    specular: 0x020303,
    shininess: 9,
  });
  bank.onBeforeCompile = cutMouth;
  s.add(ground, bank, 0, 0, 0);
  s.rocks.add(ground);
  // Keep the walkable strip in front of the slope clear.
  s.block(21, -16.98, 16, 1.82);
  s.block(lipX - 0.4, -17.46, 6.1, 2.87);
}
