import * as T from 'three';
import type { Room } from './clubhouse';
import { clubZ } from './layout';
import { storey } from './floors';

export const projects = ['Route planner', 'Water surface', 'Garuda orrery'];
export const projection = new T.Vector3(0, storey + 2.15, clubZ);

export function projector(r: Room, model: T.Group) {
  const { s } = r;
  const wire = new T.LineBasicMaterial({ color: new T.Color(0.16, 1.52, 2.4) });
  const gold = new T.LineBasicMaterial({ color: new T.Color(2, 0.73, 0.19) });
  const dot = new T.MeshBasicMaterial({ color: new T.Color(3, 1.4, 0.18) });
  const meshes = [model, new T.Group(), new T.Group(), new T.Group()];
  for (const g of meshes.slice(1)) {
    g.position.copy(projection);
    g.visible = false;
    s.scene.add(g);
  }

  const path = meshes[1];
  const stops = [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 2],
    [2, 3],
    [2, 4],
    [3, 4],
    [4, 4],
  ];
  const square = (x: number, y: number) => new T.Vector3(0.35 * (x - 2), 0.33 * (y - 2), 0);
  const frame = new T.EdgesGeometry(new T.BoxGeometry(0.22, 0.21, 0.14));
  for (let i = 0; i < 25; i++) {
    const tile = new T.LineSegments(frame, wire);
    tile.position.copy(square(i % 5, Math.floor(i / 5)));
    path.add(tile);
  }
  const track = stops.map(([x, y]) => square(x, y).setZ(0.13));
  path.add(new T.Line(new T.BufferGeometry().setFromPoints(track), gold));
  const cursor = new T.Mesh(new T.SphereGeometry(0.085, 14, 10), dot);
  path.add(cursor);

  const pond = meshes[2];
  const water = new T.PlaneGeometry(1.82, 1.82, 28, 28).rotateX(-Math.PI / 2);
  const net = new T.Mesh(water, new T.MeshBasicMaterial({ color: 0x43e7ff, wireframe: true }));
  pond.add(net);

  const rig = meshes[3];
  const orbits = [0.42, 0.63, 0.83].map((radius, i) => {
    const orbit = new T.Group();
    orbit.rotation.set(0, i * 0.87, -0.47);
    const line = new T.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
    orbit.add(new T.Line(new T.BufferGeometry().setFromPoints(line.getPoints(64)), wire));
    const planet = new T.Mesh(new T.SphereGeometry(0.063, 12, 8), dot);
    planet.position.x = radius;
    orbit.add(planet);
    rig.add(orbit);
    return orbit;
  });
  rig.add(new T.Mesh(new T.SphereGeometry(0.135, 18, 12), dot));

  s.updates.push((t) => {
    meshes.forEach((g, i) => (g.visible = i === s.demo));
    if (!s.demo || Math.abs(s.scene.userData.eye.z - clubZ) > 13) return;
    const eye = s.scene.userData.eye;
    const group = meshes[s.demo];
    group.rotation.y = Math.atan2(eye.x, eye.z - clubZ);
    if (s.demo === 1) {
      const progress = (t * 2) % (track.length - 1),
        i = Math.floor(progress);
      cursor.position.lerpVectors(track[i], track[i + 1], progress - i);
    } else if (s.demo === 2) {
      net.rotation.x = 0.39;
      const p = water.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i), p.getZ(i));
        p.setY(i, 0.26 * Math.sin(13 * d - t * 4.6) * Math.exp(-d));
      }
      p.needsUpdate = true;
    } else {
      orbits.forEach((orbit, i) => (orbit.rotation.z = t / (i + 1) + i * 2));
    }
  });
}
