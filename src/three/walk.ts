import { stations } from './dojo';
import { projects, projection } from './projector';
import {
  clubIndex,
  halfDepth,
  halfWidth,
  landing,
  stairAt,
  stairProgress,
  storey,
  run,
  flightWidth,
  flightX,
  sideFor,
} from './floors';
import * as T from 'three';
import { hallX, hallZ, clubZ } from './layout';
import { monuments } from './monuments';
import { bridgeHeight } from './gate';
import type { Site } from './build';
import { exhibits, garudaWidth } from './garudaHall';

export const stops = [
  [0, 15.45],
  [0, -7.3],
  [0, -14.6],
  [-hallX, hallZ + 8.55],
  [hallX, hallZ + 9.92],
  [0, clubZ + 5.87],
];
export const aims = [
  [0, 1.45, 0],
  [0, 2.75, -16],
  [0, 1.05, -24],
  [-hallX, 0.425, hallZ - 2.12],
  [hallX, 0.28, hallZ + 2.65],
  [0, 1.47, clubZ + 1.62],
];

export function locationAt(x: number, z: number) {
  if (Math.abs(x) < halfWidth && Math.abs(z - clubZ) < halfDepth) return clubIndex;
  if (z > -0.9) return 0;
  if (z < -33 && z > hallZ - 9 && Math.abs(x) > 10) return x < 0 ? 3 : 4;
  return z < -14.45 ? 2 : 1;
}

function canWalk(site: Site, x: number, z: number, floor = 0) {
  if (floor > 0 && (Math.abs(x) > halfWidth - 0.45 || Math.abs(z - clubZ) > halfDepth - 0.45))
    return false;
  const width = z > -3.84 ? 7.56 : z > -16.16 ? 2.09 : 24.8;
  if (Math.abs(x) > width || z > 17.8 || z < clubZ - 7) return false;
  for (const wall of floor ? site.upper[floor - 1] : site.walls) {
    if (x > wall[0] && x < wall[1] && z > wall[2] && z < wall[3]) return false;
  }
  return true;
}

// Build a route on the same collision field as manual movement. Simplify
// visible runs so that a guided walk does not follow the grid's stair steps.
function route(site: Site, from: T.Vector2, to: T.Vector2, floor = 0) {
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
    for (const wall of floor ? site.upper[floor - 1] : site.walls) if (hits(...wall)) return false;
    for (const lower of [0, 1])
      if (floor === lower || floor === lower + 1) {
        const x = sideFor(lower) * flightX;
        if (hits(x - flightWidth / 2, x + flightWidth / 2, clubZ - run, clubZ + run)) return false;
      }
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
      if (!canWalk(site, x / 2, z / 2, floor)) continue;
      const stair = stairAt(x / 2, z / 2);
      if (stair >= 0 && (floor === stair || floor === stair + 1)) continue;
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
  floor = 0;
  private flight = -1;
  private elevation = 0;
  // Rails and end guards stop lateral entry. A landing changes the active
  // collision layer only once both feet have cleared the last tread.
  private updateFloor() {
    const stair = stairAt(this.pos.x, this.pos.y);
    if (this.flight >= 0 && stair !== this.flight) {
      this.floor = this.flight + Math.round(stairProgress(this.flight, this.pos.y));
      this.flight = -1;
    }
    if (stair >= 0 && (this.floor === stair || this.floor === stair + 1)) this.flight = stair;
    this.elevation = this.flight >= 0 ? this.flight + stairProgress(this.flight, this.pos.y) : this.floor;
  }
  private canMove(x: number, z: number) {
    if (this.flight >= 0) {
      return Math.abs(x - sideFor(this.flight) * flightX) < flightWidth / 2 - 0.31;
    }
    return canWalk(this.site, x, z, this.floor);
  }
  private routeDown(dest: T.Vector2) {
    const path: T.Vector2[] = [];
    let start = this.pos;
    let floor = this.floor;
    if (this.flight >= 0) {
      floor = this.flight;
      start = new T.Vector2(...landing(floor, false));
      path.push(start);
    }
    while (floor > 0) {
      const top = new T.Vector2(...landing(floor - 1, true));
      const approach = route(this.site, start, top, floor);
      if (!approach.length) return [];
      path.push(...approach);
      start = new T.Vector2(...landing(--floor, false));
      path.push(start);
    }
    const outside = route(this.site, start, dest);
    return outside.length ? [...path, ...outside] : [];
  }
  private scroll = 0;
  private pitch = 0;
  private incline = 0;
  private yaw = 0;
  private pointerYaw = 0;
  private pointerPitch = 0;
  private pointerLookActive = false;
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
    private notify: (where: number, free: boolean, floor: number) => void,
    private beacon: HTMLButtonElement,
  ) {
    this.pos.set(stops[initial][0], stops[initial][1]);
    this.target = this.area = initial;
    this.free = initial === clubIndex;
    if (this.free) this.framing = 0;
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
  exhibitAt(pointer?: T.Vector2) {
    if (
      !this.free ||
      this.tour ||
      this.area !== 4 ||
      this.pos.y > hallZ + 4 ||
      Math.abs(this.pos.x - hallX) >= garudaWidth / 2
    )
      return -1;
    const ray = pointer ? new T.Raycaster() : null;
    if (pointer) ray!.setFromCamera(pointer, this.camera);
    const direction = this.camera.getWorldDirection(new T.Vector3());
    let best = Infinity,
      id = -1;
    exhibits.forEach(({ x, y, z, radius }, i) => {
      const center = new T.Vector3(x, y, z);
      const distance = center.distanceTo(this.eye);
      if (distance > 6.65 || this.eye.z < z - 0.4) return;
      if (ray && !ray.ray.intersectsSphere(new T.Sphere(center, radius))) return;
      const facing = center.sub(this.eye).normalize().dot(direction);
      // Looking straight through the entrance faces the decorative orrery.
      if (!pointer && facing < 0.64) return;
      if (!pointer && Math.abs(this.eye.x - hallX) < 1.1 && Math.abs(direction.x) < 0.16) return;
      const score = distance - facing * 4.2;
      if (score < best) {
        id = i;
        best = score;
      }
    });
    return id;
  }
  private desk = -1;
  private seated = false;
  private progress = 0;
  get atDesk() {
    return this.desk >= 0;
  }
  get editorStation() {
    return this.seated && this.progress === 1 ? this.desk : -1;
  }
  // The walking position stays in the aisle during a seated session.
  stationAt(pointer?: T.Vector2) {
    if (
      this.atDesk ||
      !this.free ||
      this.area !== 3 ||
      this.tour ||
      this.pos.y > hallZ + 3.96 ||
      Math.abs(this.pos.x + hallX) > 2.2
    )
      return -1;
    const ray = pointer ? new T.Raycaster() : null;
    if (pointer) ray!.setFromCamera(pointer, this.camera);
    let best = Infinity,
      result = -1;
    const direction = this.camera.getWorldDirection(new T.Vector3());
    stations.forEach(({ seat, bounds, screen }, id) => {
      const distance = this.eye.distanceTo(seat);
      if (distance > 2.56 || (ray && !ray.ray.intersectsBox(bounds))) return;
      const alignment = screen.clone().sub(this.eye).normalize().dot(direction);
      // Leave the display clear when looking past the last desks at the katana.
      if (!pointer && this.eye.z < screen.z && alignment < 0.2) return;
      const weight = distance - 1.35 * alignment;
      if (weight < best) {
        best = weight;
        result = id;
      }
    });
    return result;
  }
  sit(id = this.stationAt()) {
    if (id < 0 || this.atDesk || !stations[id]) return;
    this.reset();
    this.desk = id;
    this.seated = true;
  }
  stand() {
    this.seated = false;
    this.reset();
  }
  private moveToScreen(dt: number) {
    this.progress = this.reduced
      ? Number(this.seated)
      : T.MathUtils.clamp(this.progress + dt * (this.seated ? 1.54 : -2.22), 0, 1);
    if (!this.seated && !this.progress) {
      this.desk = -1;
      return;
    }
    const { seat, side, screen } = stations[this.desk];
    const amount = T.MathUtils.smootherstep(this.progress, 0, 1);
    const cam = this.camera;
    cam.position.copy(this.eye).lerp(seat, amount);
    cam.position.y += Math.sin(amount * Math.PI) * 0.13;
    const yaw = (-side * Math.PI) / 2 - this.yaw;
    cam.rotation.set(
      T.MathUtils.lerp(this.pitch, Math.atan2(screen.y - seat.y, 1.32), amount),
      this.yaw + Math.atan2(Math.sin(yaw), Math.cos(yaw)) * amount,
      0,
      'YXZ',
    );
    cam.fov = T.MathUtils.lerp(68, 41, amount);
    cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.beacon.hidden = true;
  }
  navigate(to: number, free = false) {
    this.desk = -1;
    this.seated = false;
    this.progress = 0;
    this.reset();
    this.target = to;
    free = free || to === clubIndex;
    this.endFree = free;
    this.tour = true;
    const dest = new T.Vector2(...stops[to]);
    this.waypoints = this.routeDown(dest);
    // A reduced-motion visit skips the automatic camera path. Manual walking stays enabled.
    if (this.reduced || !this.waypoints.length) {
      this.pos.copy(dest);
      this.floor = this.elevation = 0;
      this.flight = -1;
      this.waypoints.length = 0;
      this.tour = false;
      this.free = free;
      this.area = to;
      this.yaw = this.pitch = 0;
      this.notify(to, free, this.floor);
      return;
    }
    this.free = true;
    this.notify(this.area, true, this.floor);
  }
  projectorHint() {
    if (
      this.area !== clubIndex ||
      this.floor !== 1 ||
      this.tour ||
      this.flight >= 0 ||
      this.eye.distanceTo(projection) > 4.85
    )
      return '';
    const p = projection.clone().project(this.camera);
    if (Math.abs(p.x) > 0.92 || Math.abs(p.y) > 1 || p.z > 1 || p.z < 0) return '';
    return 'Show ' + projects[this.site.demo % projects.length];
  }
  switchDemo() {
    if (this.projectorHint()) this.site.demo = 1 + (this.site.demo % projects.length);
  }
  inClub() {
    return this.area === clubIndex;
  }
  get isNavigating() {
    return this.tour;
  }
  get navigationIndex() {
    return this.tour ? this.target : this.area;
  }
  toggleInfo() {
    this.reset();
    this.waypoints.length = 0;
    this.tour = false;
    this.free = !this.free;
    this.notify(this.area, this.free, this.floor);
  }
  control() {
    this.pointerLookActive = false;
    this.tour = false;
    this.waypoints.length = 0;
    if (!this.free) {
      this.free = true;
      this.notify(this.area, true, this.floor);
    }
  }
  private rotateLook(x: number, y: number) {
    this.yaw -= x * 0.004;
    this.pitch = T.MathUtils.clamp(this.pitch - y * 0.004, -1.25, 1.35);
  }
  look(x: number, y: number) {
    this.control();
    this.rotateLook(x, y);
  }
  lookAtPointer(x: number, y: number) {
    if (this.tour || this.atDesk) return;
    this.pointerYaw = -T.MathUtils.clamp(x, -1, 1) * 0.72;
    this.pointerPitch = -T.MathUtils.clamp(y, -1, 1) * 0.48;
    this.pointerLookActive = true;
  }
  clearPointerLook() {
    this.pointerLookActive = false;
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
    this.pointerLookActive = false;
  }
  tick(dt: number) {
    if (this.atDesk) {
      this.moveToScreen(dt);
      return;
    }
    const previousFloor = this.floor;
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
        const speed =
          this.flight >= 0 ? 4.6 : this.endFree && this.target === 1 ? 5.5 : Math.min(21, 4 + dist * 1.1);
        yaw = Math.atan2(p.x - next.x, p.y - next.y);
        p.lerp(next, Math.min(1, (dt * speed) / len));
        this.updateFloor();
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
        this.notify(this.area, this.free, this.floor);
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
      v.multiplyScalar(
        (k.has('ShiftLeft') || k.has('ShiftRight') ? 7.6 : 4.15) *
          (this.flight >= 0 ? 0.67 : this.area === clubIndex ? 0.82 : 1),
      );
      v.y -= this.scroll * 6;
      this.scroll *= Math.exp(-6 * dt);
      v.rotateAround(origin, -this.yaw);
      this.velocity.lerp(v, 1 - Math.exp(-18 * dt));
      const n = Math.max(1, Math.ceil((this.velocity.length() * dt) / 0.11));
      for (let i = 0; i < n; i++) {
        const x = p.x + (this.velocity.x * dt) / n,
          z = p.y + (this.velocity.y * dt) / n;
        if (this.canMove(x, p.y)) p.x = x;
        if (this.canMove(p.x, z)) p.y = z;
        this.updateFloor();
      }
    }
    if (this.pointerLookActive && !this.tour && !this.atDesk) {
      this.yaw = T.MathUtils.damp(this.yaw, this.pointerYaw, 9, dt);
      this.pitch = T.MathUtils.damp(this.pitch, this.pointerPitch, 9, dt);
    }
    if (this.free) {
      const id = locationAt(p.x, p.y);
      if (this.area !== id || previousFloor !== this.floor) {
        this.area = id;
        this.notify(id, true, this.floor);
      }
    }
    const moved = was.distanceTo(p);
    this.step += moved * 3.9;
    const bob =
      this.reduced || this.tour
        ? 0
        : Math.min(1, moved / Math.max(dt * 3, 0.001)) * 0.028 * Math.sin(this.step);
    const inside =
      this.area === clubIndex || (Math.abs(Math.abs(p.x) - hallX) < 5 && Math.abs(p.y - hallZ) < 3.95);
    this.eye.set(p.x, 1.69 + this.elevation * storey + bridgeHeight(p.y) + (inside ? 0.12 : 0) + bob, p.y);
    const camera = this.camera;
    camera.position.copy(this.eye);
    const incline = this.flight < 0 || this.reduced ? 0 : sideFor(this.flight) * Math.cos(this.yaw) * 0.22;
    this.incline = T.MathUtils.damp(this.incline, incline, 6, dt);
    camera.rotation.set(T.MathUtils.clamp(this.pitch + this.incline, -1.4, 1.4), this.yaw, 0, 'YXZ');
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
    // Keep the workshop and its banners in view on portrait screens.
    const hallDistance = Math.hypot(p.x - hallX, p.y - hallZ + 1);
    const hallView = 1 - T.MathUtils.smoothstep(hallDistance, 9, 17);
    const wide = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(0.423 / aspect)), 68, 89);
    camera.fov = T.MathUtils.lerp(
      T.MathUtils.lerp(68, wide, hallView),
      portrait
        ? this.area === 0
          ? 94
          : this.area === 2
            ? Math.min(122, (2 * Math.atan(0.89 / aspect) * 180) / Math.PI)
            : this.area === 4
              ? 98
              : 89
        : this.area === 2
          ? Math.max(66, 89 / aspect)
          : this.area >= 3
            ? 63
            : 54,
      f,
    );
    // Give the outer ring room above the rail on the closest approach.
    if (this.area === 4 && this.free && hallDistance < 3.6) {
      const near = 1 - T.MathUtils.smoothstep(hallDistance, 2.4, 3.6);
      camera.fov += near * 8;
      camera.rotation.x += near * 0.109 * T.MathUtils.smoothstep(Math.cos(this.yaw), 0.55, 1);
    }
    const offsetX = portrait ? 0 : this.area === 2 ? 0 : Math.min(0.2, (0.18 * 1.68) / aspect);
    camera.setViewOffset(
      this.width,
      this.height,
      -offsetX * f * this.width,
      (portrait ? (this.area === 0 ? 0.145 : this.area === 4 ? 0.144 : 0.156) : -h) * f * this.height,
      this.width,
      this.height,
    );
    camera.updateMatrixWorld();
    const a = new T.Vector3(...aims[this.area]).project(camera);
    const hidden =
      (this.area === 4 && this.free && this.pos.y < hallZ + 4.1) ||
      (this.area === clubIndex && (this.floor > 0 || this.flight >= 0)) ||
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
