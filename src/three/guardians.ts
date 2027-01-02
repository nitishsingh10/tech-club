import { helmet } from './helmet';
import { attire } from './attire';
import * as T from 'three';
import { guides, guideIds, type Guide } from '../data/guides';
import { clubZ } from './layout';
import { batch, type Site } from './build';
import type { Walk } from './walk';

export function closestGuide(w: Walk, pointer?: T.Vector2) {
  if (!w.inLounge) return;
  let best = 3.45,
    selected: Guide | undefined;
  for (const id of guideIds) {
    const g = w.people.get(id);
    if (!g) continue;
    const x = g.x - w.pos.x,
      z = g.z - w.pos.y,
      d = Math.hypot(x, z);
    if (pointer) {
      const ray = new T.Raycaster();
      ray.setFromCamera(pointer, w.camera);
      if (
        !ray.ray.intersectsBox(
          new T.Box3(
            new T.Vector3(g.x - 0.38, 0.12, g.z - 0.34),
            new T.Vector3(g.x + 0.38, 2.1, g.z + 0.34),
          ),
        )
      )
        continue;
    } else if (
      d > 1.35 &&
      -Math.sin(w.camera.rotation.y) * x - Math.cos(w.camera.rotation.y) * z < 0.57 * d
    )
      continue;
    if (d < best) {
      best = d;
      selected = id;
    }
  }
  return selected;
}

// Patrol opposite sides of the table and meet in the centre for a bow.
const routes: Record<Guide, number[][]> = {
  akari: [
    [0, -0.93, 3.08],
    [4, -3.48, 3.18],
    [9, -3.48, 1.13],
    [14, -3.48, 3.18],
    [18, -0.82, 3.46],
    [31, -1.96, 4.1],
    [36, -0.93, 3.08],
  ],
  ren: [
    [0, 2.27, 3.05],
    [5, 3.45, 4.24],
    [11, 3.57, 2.83],
    [18, 0.82, 3.44],
    [31, 3.41, 3.89],
    [37, 2.27, 3.05],
  ],
};
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function guardians(s: Site, w: Walk) {
  const gold = new T.MeshPhongMaterial({
    color: 0xd29b50,
    specular: 0xffcc76,
    emissive: 0x422007,
    shininess: 55,
  });
  const actors = guideIds.map((id, i) => {
    const { x, z, yaw } = guides[id];
    const accent = new T.MeshPhongMaterial({
      color: [0xe55136, 0x47c5cc][i],
      specular: 0x876848,
    });
    const body = attire(s, i, gold, accent);
    const head = helmet(s, i, gold, accent);
    const actor = new T.Group();
    actor.position.set(x, 0.139, clubZ + z);
    actor.rotation.y = yaw;
    actor.scale.setScalar([0.99, 1.035][i]);
    body.model.scale.x = 0.91;
    actor.add(
      body.model,
      head,
      batch(s, () => s.contact(0, 0, 1.24, 1, 0.005)),
    );
    s.scene.add(actor);
    w.people.set(id, actor.position);
    return { actor, body, head, id, phase: 0, walk: 0, gesture: 0 };
  });
  let time = 0,
    cycle = 0;
  return (speaker: Guide | null, dt: number) => {
    const visible = w.exploring && !w.inObservatory && !w.floor && !w.raised && w.pos.y < clubZ + 19;
    time += dt;
    if (visible && !speaker) cycle = (cycle + dt) % 43;
    const meeting =
      cycle > 21 && cycle < 31 && actors[0].actor.position.distanceTo(actors[1].actor.position) < 1.95;
    for (const { actor } of actors) actor.visible = visible;
    if (!visible) return;
    // Don't frame another guide between the speaker and the player's viewpoint.
    if (speaker) {
      const focus = w.people.get(speaker)!;
      const ray = new T.Vector2(w.pos.x - focus.x, w.pos.y - focus.z).normalize();
      for (const { actor, id } of actors) {
        if (id === speaker) continue;
        const x = actor.position.x - focus.x,
          z = actor.position.z - focus.z;
        const distance = x * ray.x + z * ray.y;
        actor.visible = distance < 0 || distance > 1.55 || Math.abs(x * ray.y - z * ray.x) > 0.48;
      }
    }
    for (const a of actors) {
      const { actor, head, body, id } = a;
      const p = actor.position;
      const active = speaker === id;
      let [, x, z] = routes[id].filter(([start]) => cycle >= start).at(-1)!;
      // If interrupted near the library, round the table before catching up.
      if (id === 'akari' && ((p.z < clubZ + 2.6 && x > -3) || (z < 2.6 && p.x > -3))) {
        x = -3.53;
        z = 2.91;
      }
      const dx = x - p.x,
        dz = clubZ + z - p.z,
        d = Math.hypot(dx, dz);
      const dist = Math.hypot(w.pos.x - p.x, w.pos.y - p.z);
      const watch = active || (dist < 1.74 && w.inLounge && !speaker);
      const friend = meeting ? w.people.get(id === 'akari' ? 'ren' : 'akari') : undefined;
      const walking = !speaker && !watch && d > 0.035;
      const yaw = watch
        ? Math.atan2(w.pos.x - p.x, w.pos.y - p.z)
        : walking
          ? Math.atan2(dx, dz)
          : friend
            ? Math.atan2(friend.x - p.x, friend.z - p.z)
            : guides[id].yaw;
      const diff = angle(yaw - actor.rotation.y);
      actor.rotation.y += diff * (active ? 1 : 1 - Math.exp(-dt * 4.8));
      let step = walking ? Math.min(d, dt * 0.91 * Math.max(0, Math.cos(diff))) : 0;
      if (step) {
        const nx = p.x + (step * dx) / d,
          nz = p.z + (step * dz) / d;
        const blocked = actors.some((b) => {
          const q = b.actor.position;
          const distance = Math.hypot(nx - q.x, nz - q.z);
          return a !== b && distance < 0.68 && distance < p.distanceTo(q);
        });
        if (blocked) step = 0;
        else p.set(nx, p.y, nz);
      }
      a.phase += step * 6.3;
      a.walk = T.MathUtils.damp(a.walk, step > 0 ? 1 : 0, 10, dt);
      const bow =
        friend && !watch
          ? Math.max(0, Math.sin((cycle - (id === 'akari' ? 23 : 24)) * 2)) *
            (cycle > 23 && cycle < 25.55 ? 1 : 0)
          : 0;
      a.gesture = T.MathUtils.damp(
        a.gesture,
        active ? 0.22 + 0.14 * Math.sin(time * 2) : bow * 0.55,
        5,
        dt,
      );
      const lift = body.animate(time, a.phase, a.walk, a.gesture);
      head.position.y = 1.61 + lift;
      head.rotation.y = active
        ? 0.035 * Math.sin(time * 1.65)
        : T.MathUtils.clamp(angle(yaw - actor.rotation.y), -0.63, 0.63);
      head.rotation.x = 0.018 * Math.sin(time * 2.3) + bow * 0.31;
      head.rotation.z = 0.025 * Math.sin(time * 1.2 + a.phase * 0.4);
      if (active) {
        const mobile = w.width < w.height;
        const distance = mobile ? 1.18 : 1.1;
        w.camera.position.set(
          p.x + Math.sin(yaw) * distance,
          p.y + 1.59 * actor.scale.y,
          p.z + Math.cos(yaw) * distance,
        );
        w.camera.rotation.set(mobile ? -0.265 : -0.1, yaw + (mobile ? 0 : 0.225), 0, 'YXZ');
        w.camera.clearViewOffset();
        w.camera.fov = mobile ? 58 : 43;
        w.camera.updateProjectionMatrix();
        w.camera.updateMatrixWorld();
      }
    }
  };
}
