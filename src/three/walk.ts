import type { Guide } from '../data/guides';
import { caveFloor, inPool, ropes, roofLevel, type Rope } from './traversal';
import { fallsYaw, tourShot, type TourShot } from './tour';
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
import { DOMAINS, type DomainId } from '../data/clubData';
import { hallX, hallZ, clubZ, fireZ, inWestForest } from './layout';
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
// Several views share a map location. Keep map indices
// stable while the guided route visits each monument individually.
export type Focus = DomainId | 'fire' | 'entrance' | 'lounge';
export interface Visit {
  to: number;
  focus?: Focus;
}
export type ExploreMode = 'tour' | 'walk';
export type Notify = (
  where: number,
  free: boolean,
  floor: number,
  mode: ExploreMode,
  focus?: Focus,
  exploring?: boolean,
) => void;
export const checkpoints: readonly Visit[] = [
  { to: 0 },
  { to: 1 },
  { to: 2 },
  ...DOMAINS.map((d) => ({ to: 2, focus: d.id })),
  { to: 3 },
  { to: 4 },
  { to: 2, focus: 'fire' },
  { to: clubIndex, focus: 'entrance' },
  { to: clubIndex, focus: 'lounge' },
];

// Camera pitch is in radians. Offsets are fractions of the viewport.
const compositions = {
  fire: { pitch: 0.148, fov: 56, mobileFov: 94, mobileOffset: 0.221 },
  entrance: { pitch: 0.402, fov: 83, mobileFov: 94, mobileOffset: 0.11 },
  lounge: { pitch: 0.035, fov: 56, mobileFov: 94, mobileOffset: 0.221 },
  domain: { pitch: 0.122, fov: 62, mobileFov: 104, mobileOffset: 0.258 },
};

function viewpoint(to: number, focus?: Focus) {
  if (focus === 'fire') return new T.Vector2(0, fireZ + 8.85);
  if (focus === 'entrance') return new T.Vector2(0, clubZ + 17.2);
  const i = DOMAINS.findIndex((d) => d.id === focus);
  if (i >= 0) {
    const { x, z } = monuments[i];
    return new T.Vector2(x, z + 5.1);
  }
  return new T.Vector2(...stops[to]);
}

export function locationAt(x: number, z: number) {
  if (inWestForest(x, z)) return 2;
  if (Math.abs(x) < halfWidth && Math.abs(z - clubZ) < halfDepth) return clubIndex;
  if (z > -0.9) return 0;
  if (z < -33 && z > hallZ - 9 && Math.abs(x) > 10) return x < 0 ? 3 : 4;
  return z < -14.45 ? 2 : 1;
}

function canWalk(site: Site, x: number, z: number, floor = 0, manual = false) {
  if (floor > 0 && (Math.abs(x) > halfWidth - 0.45 || Math.abs(z - clubZ) > halfDepth - 0.45))
    return false;
  const width = z > -3.84 ? 7.56 : z > -16.16 ? 2.09 : 24.8;
  if ((Math.abs(x) > width && !inWestForest(x, z)) || z > 17.8 || z < clubZ - 7) return false;
  if (!manual && !floor && site.rocks.height(x, z) > 0.18) return false;
  for (const wall of floor ? site.upper[floor - 1] : site.walls) {
    if (manual && site.climbable.has(wall)) continue;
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
    if (Math.min(a.x, b.x) < -24.8 && (hits(-56, -24.8, -80, -40) || hits(-56, -24.8, -18, 20)))
      return false;
    if (!floor && Math.max(a.y, b.y) > -25) {
      const steps = Math.ceil(a.distanceTo(b) * 5);
      for (let i = 1; i <= steps; i++)
        if (site.rocks.height(a.x + (dx * i) / steps, a.y + (dz * i) / steps) > 0.18) return false;
    }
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
  readonly people = new Map<Guide, T.Vector3>();
  readonly keys = new Set<string>();
  readonly stick = new T.Vector2();
  readonly eye = new T.Vector3();
  readonly pos = new T.Vector2();
  readonly velocity = new T.Vector2();
  private waypoints: T.Vector2[] = [];
  private target = 0;
  // Travel and reading a landmark are temporary in either exploration mode.
  private traveling = false;
  private exploration: ExploreMode = 'tour';
  get mode() {
    return this.exploration;
  }
  private wheelDistance = 0;
  private step = 0;
  private stride = 0;
  footstep = 0;
  jumpHeight = 0;
  private vertical = 0;
  private landingTime = 0;
  private altitude = 0;
  private safe = new T.Vector2();
  private climb?: { rope: Rope; time: number; from: T.Vector2; y: number; down: boolean };
  private finishTour = false;
  onTourEnd?: () => void;
  get climbing() {
    return !!this.climb;
  }
  get inCave() {
    return caveFloor(this.pos.x, this.pos.y) && this.pos.x > 14;
  }
  get raised() {
    return this.altitude > 1.4 || this.climbing;
  }
  get rooftop() {
    if (this.altitude < 4.9 || this.climbing) return;
    return this.site.roofs.find((r) => roofLevel(r, this.pos.x, this.pos.y) > 0);
  }
  released?: Rope;
  ropeAt() {
    if (!this.exploring || this.vertical || this.floor || this.climb) return;
    return ropes.find(
      (l) =>
        Math.abs(this.pos.y - l.z) < 1.1 &&
        ((Math.abs(this.pos.x - l.x) < 1.51 && this.altitude < 0.1) ||
          (Math.abs(this.pos.x - l.edge) < 1.52 && this.altitude >= l.top - 0.05)),
    );
  }
  useRope() {
    const rope = this.ropeAt();
    if (!rope || (!this.rooftop && this.released !== rope)) return;
    this.released = rope;
    this.reset();
    this.climb = { rope, time: 0, from: this.pos.clone(), y: this.altitude, down: this.altitude > 4 };
  }
  private climbTick(dt: number) {
    const c = this.climb!;
    const l = c.rope;
    const t = (c.time = this.reduced ? 1 : Math.min(1, c.time + dt / (0.72 + l.top / 3.45)));
    const f = c.down ? 1 - t : t;
    const end = l.edge + l.side * 0.79;
    const roof = this.site.roofs.find((r) => r.x === l.roof)!;
    const top = roofLevel(roof, end, l.z);
    const rail = l.edge - l.side * (l.top > 10 ? 1.96 : 1.24);
    const u = T.MathUtils.smootherstep(f, 0, 0.2),
      v = T.MathUtils.smootherstep(f, 0.78, 1);
    const lo = c.down ? l.x : c.from.x,
      hi = c.down ? c.from.x : end;
    this.pos.set(
      T.MathUtils.lerp(T.MathUtils.lerp(lo, rail, u), hi, v),
      T.MathUtils.lerp(c.from.y, l.z, T.MathUtils.smootherstep(t, 0, 0.24)),
    );
    this.altitude = T.MathUtils.lerp(
      c.down ? 0 : c.y,
      c.down ? c.y : top,
      T.MathUtils.smootherstep(f, 0.07, 0.84),
    );
    const turn = (-l.side * Math.PI) / 2 - this.yaw;
    this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (this.reduced ? 1 : 1 - Math.exp(-dt * 7));
    const haul = u * (1 - v);
    this.altitude += haul * 0.047 * Math.sin(f * l.top * 6.8);
    this.pitch = this.reduced ? 0 : T.MathUtils.damp(this.pitch, (c.down ? -0.76 : 0.75) * haul, 9, dt);
    if (t === 1) {
      this.released = undefined;
      this.climb = undefined;
      this.footstep = 1;
    }
  }
  private surfaceAt(x: number, z: number) {
    if (this.inObservatory || this.floor || this.flight >= 0) return 0;
    if (this.altitude > 4.7) {
      for (const roof of this.site.roofs) {
        const level = roofLevel(roof, x, z);
        if (level >= 0 && this.altitude > roof.y - 0.34) return level;
      }
    }
    if (caveFloor(x, z)) return 0.57;
    const rock = this.site.rocks.height(x, z);
    if (rock) return rock;
    return inPool(x, z) ? -1 : 0;
  }
  private physics(dt: number) {
    const level = this.surfaceAt(this.pos.x, this.pos.y);
    this.landingTime = Math.max(0, this.landingTime - dt);
    if (!this.vertical && this.altitude - level <= 0.21) {
      this.altitude = level;
    } else {
      this.altitude += dt * (this.vertical - 8 * dt);
      this.vertical -= 16 * dt;
      if (this.altitude <= level && this.vertical < 0) {
        this.ground();
        this.altitude = level;
        this.stride = -0.55;
        this.landingTime = 0.19;
        this.footstep = 1.45;
      }
    }
    if (this.altitude < -0.28) {
      this.reset();
      this.ground();
      this.pos.set(8.1, -17.65);
    }
    this.jumpHeight = this.vertical ? Math.max(0, this.altitude - Math.max(0, level)) : 0;
    if (
      !this.inObservatory &&
      !this.altitude &&
      !this.vertical &&
      !this.floor &&
      !this.climbing &&
      canWalk(this.site, this.pos.x, this.pos.y)
    )
      this.safe.copy(this.pos);
  }
  mirrorOpen = false;
  inObservatory = false;
  aurora = false;
  secondWind = false;
  emberStride = false;
  private extraJump = false;
  crossPortal(enter: boolean) {
    this.reset();
    this.ground();
    this.inObservatory = enter;
    this.pos.set(0, clubZ + (enter ? 4.65 : -4.08));
    this.yaw = enter ? 0 : Math.PI;
    this.pitch = enter ? 0.12 : 0;
    if (!enter) this.safe.copy(this.pos);
  }
  get inLounge() {
    return (
      this.exploring &&
      this.area === clubIndex &&
      !this.inObservatory &&
      this.floor === 0 &&
      this.flight < 0 &&
      !this.raised &&
      this.pos.y > clubZ - halfDepth &&
      this.pos.y < clubZ + halfDepth
    );
  }
  get exploring() {
    return this.free && !this.traveling && !this.atDesk && this.mode === 'walk';
  }
  jump() {
    if (!this.exploring || this.climbing || this.landingTime > 0.1) return;
    if (this.vertical) {
      if (
        !this.secondWind ||
        this.extraJump ||
        this.vertical > 3.5 ||
        (this.inClub() && !this.inObservatory)
      )
        return;
      this.extraJump = true;
    }
    this.vertical = 5.75;
  }
  private ground() {
    this.extraJump = false;
    this.climb = undefined;
    this.altitude = this.vertical = this.jumpHeight = this.landingTime = this.stride = 0;
  }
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
    if (this.inObservatory) {
      const radius = Math.hypot(x, z - clubZ);
      return radius > 1.46 && radius < 6.05 && (Math.abs(x) > 1.38 || z < clubZ + 5.12);
    }
    if (this.inLounge)
      for (const p of this.people.values()) {
        const distance = Math.hypot(x - p.x, z - p.z);
        if (distance < 0.53 && distance < Math.hypot(this.pos.x - p.x, this.pos.y - p.z)) return false;
      }
    if (this.flight >= 0) {
      return Math.abs(x - sideFor(this.flight) * flightX) < flightWidth / 2 - 0.31;
    }
    if (this.mirrorOpen && !this.floor && !this.raised && Math.abs(x) < 1.45 && z < clubZ - 5.17)
      return false;
    const level = this.surfaceAt(x, z);
    if (level > this.altitude + (this.vertical ? 0.035 : 0.18)) return false;
    if (level > 4.7) {
      if (Math.hypot(x, z - clubZ) < 0.57 || Math.hypot(x + hallX, z - hallZ) < 0.53) return false;
      return true;
    }
    if (caveFloor(x, z)) return true;
    if (inPool(x, z))
      return !this.site.walls.some(
        ([left, right, back, front]) => x > left && x < right && z > back && z < front,
      );
    return canWalk(this.site, x, z, this.floor, true);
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
  private focus?: Focus;
  private endFocus?: Focus;
  private destination = new T.Vector2();
  private guided = false;
  private shot?: TourShot;
  private lift = 0;
  private shotTime = 0;
  private departureFrame = 0;
  private get endYaw() {
    return this.target === 1 && !this.endFree ? fallsYaw : 0;
  }
  private pitch = 0;
  private incline = 0;
  private yaw = 0;
  private framing = 1;
  private framedFocus?: Focus;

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
    private notify: Notify,
  ) {
    this.pos.set(stops[initial][0], stops[initial][1]);
    this.safe.copy(this.pos);
    this.target = this.area = initial;
    this.yaw = this.endYaw;
    if (initial === clubIndex) this.focus = 'lounge';
    this.site.scene.userData.eye = this.eye;
  }
  // Pick against the actual court layout, including the asymmetric menu camera.
  pickDomain(x: number, y: number) {
    if (this.traveling || this.area !== 2) return -1;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(x, y), this.camera);
    const hit = new T.Vector3();
    let best = 24,
      id = -1;
    monuments.forEach((m, i) => {
      const bounds = new T.Box3(
        new T.Vector3(m.x - 1.5, 0, m.z - 1.5),
        new T.Vector3(m.x + 1.5, 4.36, m.z + 1.5),
      );
      if (ray.ray.intersectBox(bounds, hit) && hit.distanceTo(this.eye) < best) {
        best = hit.distanceTo(this.eye);
        id = i;
      }
    });
    return id;
  }
  nearbyDomain() {
    if (!this.free || this.traveling || this.area !== 2) return -1;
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
    if (this.raised) return -1;
    if (
      !this.free ||
      this.traveling ||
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
    if (this.raised) return -1;
    if (
      this.atDesk ||
      !this.free ||
      this.area !== 3 ||
      this.traveling ||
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
    this.ground();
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
  }
  private sync() {
    this.notify(this.area, this.free, this.floor, this.mode, this.focus, this.exploring);
  }

  // Return to the landmark reached on foot without skipping to the next one.
  resumeTour() {
    if (this.atDesk || this.mode === 'tour') return;
    this.exploration = 'tour';
    let to = this.traveling ? this.target : this.area;
    let focus = this.traveling ? this.endFocus : this.focus;
    if (to === 2 && !focus && !this.traveling) {
      const nearby = this.nearbyDomain();
      if (nearby >= 0) focus = DOMAINS[nearby].id;
      else if (this.pos.y < fireZ - 3.2) {
        to = clubIndex;
        focus = 'entrance';
      } else if (this.pos.y < fireZ + 9.5) focus = 'fire';
    }
    this.navigate(to, focus, true);
  }

  advance(direction: number) {
    if (this.atDesk || this.mode !== 'tour' || !direction) return;
    const where = this.traveling ? this.target : this.area;
    const view = this.traveling ? this.endFocus : this.focus;
    const current = checkpoints.findIndex((v) => v.to === where && v.focus === view);
    const next = checkpoints[current + Math.sign(direction)];
    if (next) this.navigate(next.to, next.focus, true, next.focus === 'lounge');
    else if (!this.traveling && current === checkpoints.length - 1 && direction > 0) this.onTourEnd?.();
  }

  trip = 0;
  navigate(to: number, focus?: Focus, guided = false, finishTour = false) {
    if (this.inObservatory) this.crossPortal(false);
    this.released = undefined;
    this.trip++;
    this.finishTour = finishTour;
    if (
      !this.floor &&
      this.flight < 0 &&
      (this.altitude > 0 || this.inCave || inPool(this.pos.x, this.pos.y))
    )
      this.pos.copy(this.safe);
    if (this.mode === 'tour' && to === clubIndex && !focus) focus = 'lounge';
    this.desk = -1;
    this.seated = false;
    this.progress = 0;
    this.reset();
    this.ground();
    this.target = to;
    this.endFocus = focus;
    this.guided = this.mode === 'tour' || guided || !!focus || !!this.focus;
    this.endFree = this.mode === 'walk' && !focus && !guided && to !== 0;
    this.traveling = true;
    this.destination = viewpoint(to, focus);
    this.departureFrame = this.framing;
    this.shot =
      !this.reduced && this.guided && this.floor === 0 && this.flight < 0
        ? tourShot(
            this.pos,
            this.destination,
            to === 1,
            (p) => canWalk(this.site, p.x, p.y) && stairAt(p.x, p.y) < 0,
          )
        : undefined;
    this.waypoints = this.shot ? [] : this.routeDown(this.destination);
    // A reduced-motion visit skips the automatic camera path. Manual walking stays enabled.
    if (this.reduced || (!this.shot && !this.waypoints.length)) {
      this.pos.copy(this.destination);
      this.floor = this.elevation = 0;
      this.flight = -1;
      this.waypoints.length = 0;
      this.arrive();
      return;
    }
    this.free = true;
    this.focus = undefined;
    this.sync();
  }
  private arrive() {
    this.traveling = false;
    this.yaw = this.endYaw;
    this.lift = this.pitch = 0;
    this.shot = undefined;
    this.free = this.endFree;
    this.focus = this.endFocus;
    this.area = this.target;
    this.safe.copy(this.pos);
    this.sync();
    if (this.finishTour && this.mode === 'tour') this.onTourEnd?.();
    this.finishTour = false;
  }
  projectorHint() {
    if (
      this.area !== clubIndex ||
      this.floor !== 1 ||
      this.traveling ||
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
    return this.area === clubIndex && !this.raised && !this.inObservatory;
  }
  toggleInfo() {
    if (this.inObservatory) return;
    if (this.mode !== 'walk' || this.traveling) return;
    if (this.free && this.area === 2) {
      const id = this.nearbyDomain();
      if (id >= 0) return this.navigate(2, DOMAINS[id].id);
      if (this.pos.y < fireZ - 3.2) return this.navigate(clubIndex, 'entrance');
      if (this.pos.y < fireZ + 9.5) return this.navigate(2, 'fire');
    }
    this.reset();
    this.focus = undefined;
    this.free = !this.free;
    this.sync();
  }
  control() {
    if (this.atDesk || (this.mode === 'walk' && this.free && !this.traveling)) return;
    this.exploration = 'walk';
    this.shot = undefined;
    this.focus = undefined;
    this.traveling = false;
    this.waypoints.length = 0;
    this.free = true;
    this.sync();
  }

  // A wheel gesture travels a short distance along the current heading.
  // Limit momentum so stopping or reversing still feels precise on a trackpad.
  walkWheel(pixels: number) {
    if (this.atDesk || this.mode !== 'walk') return;
    this.control();
    if (pixels * this.wheelDistance < 0) this.wheelDistance = 0;
    this.wheelDistance = T.MathUtils.clamp(this.wheelDistance + pixels * 0.009, -1.8, 1.8);
  }

  get canWalk() {
    return this.mode === 'walk' || (this.area === 0 && !this.traveling);
  }

  look(x: number, y: number) {
    this.control();
    this.yaw -= x * 0.004;
    this.pitch = T.MathUtils.clamp(this.pitch - y * 0.004, -1.25, 1.35);
  }
  reset() {
    this.wheelDistance = 0;
    this.keys.clear();
    this.velocity.set(0, 0);
    this.stick.set(0, 0);
  }
  tick(dt: number) {
    this.footstep = 0;
    const walking = this.exploring && !this.climb;
    if (this.atDesk) {
      this.stride = 0;
      this.moveToScreen(dt);
      return;
    }
    const previousFloor = this.floor;
    const k = this.keys;
    const p = this.pos;
    const was = p.clone();
    const blend = 1 - Math.exp(-dt * 7);
    if (this.climb) this.climbTick(dt);
    else if (this.traveling && this.shot) {
      const frame = this.shot.tick(p, dt);
      this.shotTime = frame.t;
      const turn = frame.yaw - this.yaw;
      const ease = 1 - Math.exp(-4.6 * dt);
      const pan = Math.atan2(Math.sin(turn), Math.cos(turn));
      const maxTurn = 2.3 * dt * T.MathUtils.smoothstep(frame.t, 0, 0.095);
      this.yaw += T.MathUtils.clamp(pan * ease, -maxTurn, maxTurn);
      this.pitch = T.MathUtils.damp(this.pitch, frame.pitch, 5, dt);
      this.lift = T.MathUtils.damp(this.lift, frame.lift, 7, dt);
      if (frame.t === 1 && Math.abs(Math.sin((this.yaw - this.endYaw) / 2)) < 0.006) this.arrive();
    } else if (this.traveling) {
      const next = this.waypoints[0];
      const len = next?.distanceTo(p) || 0;
      const dist = p.distanceTo(this.destination);
      let yaw = 0;
      if (next && len > 0.001) {
        const speed =
          this.flight >= 0
            ? 4.6
            : this.guided
              ? Math.min(27, 4 + dist * 2.1)
              : this.endFree && this.target === 1
                ? 5.5
                : Math.min(21, 4 + dist * 1.1);
        yaw = Math.atan2(p.x - next.x, p.y - next.y);
        p.lerp(next, Math.min(1, (dt * speed) / len));
        this.updateFloor();
      }
      if (next && next.distanceToSquared(p) < 1e-6) {
        p.copy(next);
        this.waypoints.shift();
      }
      if (this.waypoints.length === 0 || dist < 2) yaw = this.endYaw;
      const angle = yaw - this.yaw;
      this.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
      this.pitch *= 1 - blend;
      if (!this.waypoints.length && Math.abs(Math.sin((this.yaw - this.endYaw) / 2)) < 0.03) {
        this.arrive();
      }
    } else {
      if (k.has('ArrowLeft')) this.yaw += dt * 1.85;
      if (k.has('ArrowRight')) this.yaw -= dt * 1.85;
      const forward =
        Number(k.has('KeyW') || k.has('ArrowUp')) -
        Number(k.has('KeyS') || k.has('ArrowDown')) -
        this.stick.y;
      const right = Number(k.has('KeyD')) - Number(k.has('KeyA')) + this.stick.x;
      const speed =
        (k.has('ShiftLeft') || k.has('ShiftRight') ? 7.6 : 4.15) *
        (this.flight >= 0
          ? 0.67
          : this.area === clubIndex
            ? 0.82
            : this.emberStride && !this.raised && !this.inCave
              ? 1.25
              : 1);
      if (forward) this.wheelDistance = 0;
      const step = T.MathUtils.clamp(
        this.wheelDistance * (1 - Math.exp(-9 * dt)),
        -speed * dt,
        speed * dt,
      );
      this.wheelDistance -= step;
      const wheel = dt > 0 ? step / (speed * dt) : 0;
      const v = new T.Vector2(right, -forward - wheel).clampLength(0, 1).multiplyScalar(speed);
      v.rotateAround(origin, -this.yaw);
      this.velocity.lerp(v, 1 - Math.exp(-18 * dt));
      const n = Math.max(1, Math.ceil(dt * 90), Math.ceil((this.velocity.length() * dt) / 0.08));
      for (let i = 0; i < n; i++) {
        const x = p.x + (this.velocity.x * dt) / n,
          z = p.y + (this.velocity.y * dt) / n;
        if (this.canMove(x, p.y)) p.x = x;
        if (this.canMove(p.x, z)) p.y = z;
        if (!this.inObservatory && this.altitude < 1.4) this.updateFloor();
        if (walking || this.vertical) this.physics(dt / n);
      }
    }
    if (this.free && !this.traveling) {
      const id = locationAt(p.x, p.y);
      if (this.area !== id || previousFloor !== this.floor) {
        this.area = id;
        this.sync();
      }
    }
    const moved = was.distanceTo(p);
    // Count ground covered after collision resolution, including wheel and joystick input.
    if (walking && !this.vertical && !this.footstep && moved > dt * 0.15) {
      const pace = this.flight >= 0 ? 0.67 : this.area === clubIndex ? 0.82 : 1;
      const speed = moved / Math.max(0.001, dt * pace);
      const length = 1.61 + 0.54 * T.MathUtils.smoothstep(speed, 4.15, 7.6);
      this.stride += moved / (length * pace);
      if (this.stride >= 0.14) {
        this.stride -= 1;
        this.footstep = T.MathUtils.clamp(speed / 4.15, 0.5, 1.25);
      }
    } else if (!this.footstep) this.stride = 0;
    this.step += moved * 3.9;
    const bob =
      this.reduced || this.traveling || this.vertical
        ? 0
        : Math.min(1, moved / Math.max(dt * 3, 0.001)) * 0.028 * Math.sin(this.step);
    const inside =
      locationAt(p.x, p.y) === clubIndex ||
      (Math.abs(Math.abs(p.x) - hallX) < 5 && Math.abs(p.y - hallZ) < 3.95);
    if (!this.shot) this.lift = T.MathUtils.damp(this.lift, 0, 7, dt);
    const jump =
      this.altitude - (this.reduced ? 0 : 0.055 * Math.sin((Math.PI * this.landingTime) / 0.19));
    this.eye.set(
      p.x,
      1.69 +
        this.lift +
        (this.inObservatory ? 39 : this.elevation * storey) +
        (Math.abs(p.x) < 3 ? bridgeHeight(p.y) : 0) +
        (inside && !this.raised ? 0.12 : 0) +
        bob +
        jump,
      p.y,
    );
    const camera = this.camera;
    camera.position.copy(this.eye);
    const incline = this.flight < 0 || this.reduced ? 0 : sideFor(this.flight) * Math.cos(this.yaw) * 0.22;
    this.incline = T.MathUtils.damp(this.incline, incline, 6, dt);
    camera.rotation.set(T.MathUtils.clamp(this.pitch + this.incline, -1.4, 1.4), this.yaw, 0, 'YXZ');
    const aspect = this.width / this.height;
    const arriving = this.shot && this.shotTime > 0.5;
    const area = arriving ? this.target : this.area;
    if (this.shot) {
      // Release the reading column as we depart and compose the new view
      // during the deceleration, before revealing the next heading.
      this.framing = arriving
        ? T.MathUtils.smootherstep(this.shotTime, 0.64, 1)
        : this.departureFrame * (1 - T.MathUtils.smootherstep(this.shotTime, 0, 0.32));
      if (arriving) this.framedFocus = this.endFocus;
    } else {
      this.framing += ((this.free ? 0 : 1) - this.framing) * (this.reduced ? 1 : blend);
      if (!this.free || this.framing < 0.001) this.framedFocus = this.focus;
    }
    const focus = this.framedFocus;
    const frame =
      focus &&
      compositions[focus === 'fire' || focus === 'entrance' || focus === 'lounge' ? focus : 'domain'];
    const f = this.framing,
      portrait = aspect < 1.1;
    if (area === 1) camera.position.y += 0.78 * f;
    const h = focus
      ? focus === 'entrance'
        ? 0.025
        : 0.006
      : area === 0
        ? 0.142
        : area === 1
          ? 0.023
          : area >= 3
            ? 0.18
            : area === 2
              ? 0.01
              : 0.08;
    // Keep the workshop and its banners in view on portrait screens.
    const hallDistance = Math.hypot(p.x - hallX, p.y - hallZ + 1);
    const hallView = 1 - T.MathUtils.smoothstep(hallDistance, 9, 17);
    const wide = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(0.423 / aspect)), 68, 89);
    camera.fov = T.MathUtils.lerp(
      T.MathUtils.lerp(
        68,
        wide,
        Math.max(hallView, 1 - T.MathUtils.smoothstep(p.distanceTo(loungeCenter), 8, 14)),
      ),
      frame
        ? portrait
          ? frame.mobileFov
          : frame.fov
        : portrait
          ? area === 0
            ? 94
            : area === 2
              ? Math.min(122, (2 * Math.atan(0.89 / aspect) * 180) / Math.PI)
              : area === 4
                ? 98
                : 89
          : area === 2
            ? Math.max(66, 89 / aspect)
            : area >= 3
              ? 63
              : area === 1
                ? 55
                : 54,
      f,
    );
    // Give the outer ring room above the rail on the closest approach.
    if (area === 4 && this.free && hallDistance < 3.6) {
      const near = 1 - T.MathUtils.smoothstep(hallDistance, 2.4, 3.6);
      camera.fov += near * 8;
      camera.rotation.x += near * 0.109 * T.MathUtils.smoothstep(Math.cos(this.yaw), 0.55, 1);
    }
    if (frame) camera.rotation.x += frame.pitch * f;
    const portraitOffset = frame?.mobileOffset ?? (area === 0 ? 0.145 : area === 4 ? 0.144 : 0.156);
    const offsetX = portrait
      ? 0
      : focus
        ? Math.min(0.226, 0.335 / aspect)
        : area === 2
          ? 0
          : Math.min(0.2, (0.18 * 1.68) / aspect);
    camera.setViewOffset(
      this.width,
      this.height,
      -offsetX * f * this.width,
      (portrait ? portraitOffset : -h) * f * this.height,
      this.width,
      this.height,
    );
    camera.updateMatrixWorld();
  }
}
const origin = new T.Vector2();
const loungeCenter = new T.Vector2(0, clubZ);
