import * as T from 'three';
import type { Room } from './clubhouse';
import { clubZ } from './layout';
import { storey } from './floors';

export const projects = ['Route planner', 'Water surface', 'Garuda rig'];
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
  const wings = [-1, 1].map((sign) => {
    const wing = new T.Group();
    wing.scale.x = sign;
    for (let i = 0; i < 17; i++) {
      const f = i / 16;
      const quill = [
        new T.Vector3(0, 0, 0),
        new T.Vector3(0.28 + 0.32 * f, 0.19, 0.13),
        new T.Vector3(0.18 + 0.98 * f, -0.46 + 0.43 * f, -0.31),
      ];
      wing.add(new T.Line(new T.BufferGeometry().setFromPoints(quill), i % 4 ? wire : gold));
    }
    rig.add(wing);
    return wing;
  });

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
      wings.forEach((wing) => (wing.rotation.z = wing.scale.x * (0.26 + 0.55 * Math.sin(t * 2.25))));
    }
  });
}
