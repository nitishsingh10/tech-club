import * as T from 'three';
import { hallX, hallZ, clubZ } from './layout';
import { monuments } from './monuments';
import { bridgeHeight } from './gate';
import type { Site } from './build';

export const stops = [
  [0, 15.45],
  [0, -7.3],
  [0, -14.6],
  [-hallX, hallZ + 8.55],
  [hallX, hallZ + 8.55],
];
export const aims = [
  [0, 1.45, 0],
  [0, 2.75, -16],
  [0, 1.05, -24],
  [-hallX, 1.8, hallZ],
  [hallX, 1.41, hallZ + 1],
];

export function locationAt(x: number, z: number) {
  if (z > -0.9) return 0;
  if (z < -33 && z > hallZ - 9 && Math.abs(x) > 10) return x < 0 ? 3 : 4;
  return z < -14.45 ? 2 : 1;
}

function canWalk(site: Site, x: number, z: number) {
  const width = z > -3.84 ? 7.56 : z > -16.16 ? 2.09 : 24.8;
  if (Math.abs(x) > width || z > 17.8 || z < clubZ - 7) return false;
  for (const wall of site.walls) {
    if (x > wall[0] && x < wall[1] && z > wall[2] && z < wall[3]) return false;
  }
  return true;
}

// Build a route on the same collision field as manual movement. Simplify
// visible runs so that a guided walk does not follow the grid's stair steps.
function route(site: Site, from: T.Vector2, to: T.Vector2) {
  const clear = (a: T.Vector2, b: T.Vector2) => {
    // Check rectangle intersections analytically so a shortcut cannot cut a corner.
    const dx = b.x - a.x,
      dz = b.y - a.y;
    const hits = (l: number, r: number, near: number, far: number) => {
      if (
        Math.max(a.x, b.x) <= l ||
        Math.min(a.x, b.x) >= r ||
        Math.max(a.y, b.y) <= near ||
        Math.min(a.y, b.y) >= far
      )
        return false;
      if (!dx || !dz) return true;
      const x1 = (l - a.x) / dx,
        x2 = (r - a.x) / dx,
        z1 = (near - a.y) / dz,
        z2 = (far - a.y) / dz;
      return Math.max(Math.min(x1, x2), Math.min(z1, z2)) < Math.min(Math.max(x1, x2), Math.max(z1, z2));
    };
    for (const wall of site.walls) if (hits(...wall)) return false;
    if (hits(-25, -2.09, -16.16, -3.84) || hits(2.09, 25, -16.16, -3.84)) return false;
    if (hits(-25, -7.56, -3.84, 18) || hits(7.56, 25, -3.84, 18)) return false;
    return true;
  };
  if (clear(from, to)) return [to];
  const queue = [from];
  const parent = new Map<T.Vector2, T.Vector2>();
  const seen = new Set<number>();
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head];
    if (at.distanceTo(to) < 1 && clear(at, to)) {
      const path = [to, at];
      while (parent.has(path[path.length - 1])) path.push(parent.get(path[path.length - 1])!);
      const simple: T.Vector2[] = [];
      for (let j = path.length - 1; j > 0;) {
        let next = 0;
        while (next < j - 1 && !clear(path[j], path[next])) next++;
        simple.push(path[next]);
        j = next;
      }
      return simple;
    }
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const x = Math.round(at.x * 2) + dx,
        z = Math.round(at.y * 2) + dz,
        id = x + 256 * z;
      if (seen.has(id)) continue;
      seen.add(id);
      if (!canWalk(site, x / 2, z / 2)) continue;
      const next = new T.Vector2(x / 2, z / 2);
      if (head === 0 && !clear(from, next)) continue;
      parent.set(next, at);
      queue.push(next);
    }
  }
  return [];
}

export class Walk {
  readonly keys = new Set<string>();
  readonly stick = new T.Vector2();
  readonly eye = new T.Vector3();
  readonly pos = new T.Vector2();
  readonly velocity = new T.Vector2();
  private waypoints: T.Vector2[] = [];
  private target = 0;
  private tour = false;
  private step = 0;
  private scroll = 0;
  private pitch = 0;
  private yaw = 0;
  private framing = 1;

  private free = false;
  private area: number;
  private endFree = false;
  width = 1;
  height = 1;
  reduced = false;
  constructor(
    private site: Site,
    readonly camera: T.PerspectiveCamera,
    initial: number,
    private notify: (where: number, free: boolean) => void,
    private beacon: HTMLButtonElement,
  ) {
    this.pos.set(stops[initial][0], stops[initial][1]);
    this.target = this.area = initial;
    this.site.scene.userData.eye = this.eye;
  }
  // Pick against the actual court layout, including the asymmetric menu camera.
  pickDomain(x: number, y: number) {
    if (this.tour || this.area !== 2) return -1;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(x, y), this.camera);
    const hit = new T.Vector3();
    let best = 24,
      id = -1;
    monuments.forEach((m, i) => {
      const bounds = new T.Box3(
        new T.Vector3(m.x - 1.44, 0, m.z - 1.44),
        new T.Vector3(m.x + 1.44, 4.2, m.z + 1.44),
      );
      if (ray.ray.intersectBox(bounds, hit) && hit.distanceTo(this.eye) < best) {
        best = hit.distanceTo(this.eye);
        id = i;
      }
    });
    return id;
  }
  nearbyDomain() {
    if (!this.free || this.tour || this.area !== 2) return -1;
    let best = 5.8,
      id = -1;
    monuments.forEach((m, i) => {
      const p = new T.Vector3(m.x, 1.98, m.z);
      const d = p.distanceTo(this.eye);
      p.project(this.camera);
      if (d < best && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.87 && p.z < 1 && p.z > 0) {
        best = d;
        id = i;
      }
    });
    return id;
  }
  navigate(to: number, free = false) {
    this.reset();
    this.target = to;
    this.endFree = free;
    this.tour = true;
    const dest = new T.Vector2(...stops[to]);
    this.waypoints = route(this.site, this.pos, dest);
    // A reduced-motion visit skips the automatic camera path. Manual walking stays enabled.
    if (this.reduced || !this.waypoints.length) {
      this.pos.copy(dest);
      this.waypoints.length = 0;
      this.tour = false;
      this.free = free;
      this.area = to;
      this.yaw = this.pitch = 0;
      this.notify(to, free);
      return;
    }
    this.free = true;
    this.notify(this.area, true);
  }
  toggleInfo() {
    this.reset();
    this.waypoints.length = 0;
    this.tour = false;
    this.free = !this.free;
    this.notify(this.area, this.free);
  }
  control() {
    this.tour = false;
    this.waypoints.length = 0;
    if (!this.free) {
      this.free = true;
      this.notify(this.area, true);
    }
  }
  look(x: number, y: number) {
    this.control();
    this.yaw -= x * 0.004;
    this.pitch = T.MathUtils.clamp(this.pitch - y * 0.004, -1.25, 1.35);
  }
  wheel(delta: number) {
    this.control();
    this.scroll = T.MathUtils.clamp(this.scroll + delta * 0.009, -3, 3);
  }
  reset() {
    this.keys.clear();
    this.velocity.set(0, 0);
    this.stick.set(0, 0);
    this.scroll = 0;
  }
  tick(dt: number) {
    const k = this.keys;
    const p = this.pos;
    const was = p.clone();
    const blend = 1 - Math.exp(-dt * 7);
    if (this.tour) {
      const next = this.waypoints[0];
      const len = next?.distanceTo(p) || 0;
      const dist = p.distanceTo(new T.Vector2(...stops[this.target]));
      let yaw = 0;
      if (next && len > 0.001) {
        const speed = this.endFree ? 5.5 : Math.min(21, 4 + dist * 1.1);
        yaw = Math.atan2(p.x - next.x, p.y - next.y);
        p.lerp(next, Math.min(1, (dt * speed) / len));
      }
      if (next && next.distanceToSquared(p) < 1e-6) {
        p.copy(next);
        this.waypoints.shift();
      }
      if (this.waypoints.length === 0 || (dist < 2 && !this.endFree)) yaw = 0;
      const angle = yaw - this.yaw;
      this.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
      this.pitch *= 1 - blend;
      if (!this.waypoints.length && Math.abs(Math.sin(this.yaw / 2)) < 0.03) {
        this.tour = false;
        this.yaw = this.pitch = 0;
        this.free = this.endFree;
        this.area = this.target;
        this.notify(this.area, this.free);
      }
    } else {
      if (k.has('ArrowLeft')) this.yaw += dt * 1.85;
      if (k.has('ArrowRight')) this.yaw -= dt * 1.85;
      const forward =
        Number(k.has('KeyW') || k.has('ArrowUp')) -
        Number(k.has('KeyS') || k.has('ArrowDown')) -
        this.stick.y;
      const right = Number(k.has('KeyD')) - Number(k.has('KeyA')) + this.stick.x;
      const v = new T.Vector2(right, -forward).clampLength(0, 1);
      v.multiplyScalar(k.has('ShiftLeft') || k.has('ShiftRight') ? 7.6 : 4.15);
      v.y -= this.scroll * 6;
      this.scroll *= Math.exp(-6 * dt);
      v.rotateAround(origin, -this.yaw);
      this.velocity.lerp(v, 1 - Math.exp(-18 * dt));
      const n = Math.max(1, Math.ceil((this.velocity.length() * dt) / 0.11));
      for (let i = 0; i < n; i++) {
        const x = p.x + (this.velocity.x * dt) / n,
          z = p.y + (this.velocity.y * dt) / n;
        if (canWalk(this.site, x, p.y)) p.x = x;
        if (canWalk(this.site, p.x, z)) p.y = z;
      }
    }
    if (this.free) {
      const id = locationAt(p.x, p.y);
      if (this.area !== id) {
        this.area = id;
        this.notify(id, true);
      }
    }
    const moved = was.distanceTo(p);
    this.step += moved * 3.9;
    const bob =
      this.reduced || this.tour
        ? 0
        : Math.min(1, moved / Math.max(dt * 3, 0.001)) * 0.028 * Math.sin(this.step);
    const inside =
      (Math.abs(p.x) < 6.5 && Math.abs(p.y - clubZ) < 5.13) ||
      (Math.abs(Math.abs(p.x) - hallX) < 5 && Math.abs(p.y - hallZ) < 3.95);
    this.eye.set(p.x, 1.69 + bridgeHeight(p.y) + (inside ? 0.12 : 0) + bob, p.y);
    const camera = this.camera;
    camera.position.copy(this.eye);
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const aspect = this.width / this.height;
    this.framing += ((this.free ? 0 : 1) - this.framing) * (this.reduced ? 1 : blend);
    const f = this.framing,
      portrait = aspect < 1.1;
    const h =
      this.area === 0
        ? 0.142
        : this.area === 1
          ? 0.085
          : this.area >= 3
            ? 0.18
            : this.area === 2
              ? 0.01
              : 0.08;
    camera.fov = T.MathUtils.lerp(
      68,
      portrait
        ? this.area === 0
          ? 94
          : this.area === 2
            ? Math.min(122, (2 * Math.atan(0.89 / aspect) * 180) / Math.PI)
            : 89
        : this.area === 2
          ? Math.max(66, 89 / aspect)
          : this.area >= 3
            ? 63
            : 54,
      f,
    );
    const offsetX = portrait ? 0 : this.area === 2 ? 0 : Math.min(0.2, (0.18 * 1.68) / aspect);
    camera.setViewOffset(
      this.width,
      this.height,
      -offsetX * f * this.width,
      (portrait ? (this.area === 0 ? 0.145 : this.area === 4 ? 0.09 : 0.156) : -h) * f * this.height,
      this.width,
      this.height,
    );
    camera.updateMatrixWorld();
    const a = new T.Vector3(...aims[this.area]).project(camera);
    const hidden =
      !Number.isFinite(a.x) ||
      a.z > 1 ||
      a.z < 0 ||
      Math.abs(a.x) > 0.93 ||
      Math.abs(a.y) > 0.75 ||
      this.tour;
    this.beacon.hidden = hidden;
    this.beacon.style.left = 50 + 50 * a.x + '%';
    this.beacon.style.top = 50 - 50 * a.y + '%';
  }
}
const origin = new T.Vector2();
