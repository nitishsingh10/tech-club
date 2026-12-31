import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Site, paint } from './build';
import { katana } from './katana';
import { hallX, hallZ } from './layout';

export const stations = Array.from({ length: 4 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const z = hallZ + 2.26 - 2.03 * Math.floor(i / 2);
  const screen = new T.Vector3(-hallX + side * 2.9, 1.62, z);
  const seat = new T.Vector3(-hallX + side * 1.58, 1.51, z);
  const bounds = new T.Box3().setFromCenterAndSize(screen, new T.Vector3(0.26, 1, 1.58));
  return { side, screen, seat, bounds, label: String(i + 1).padStart(2, '0') };
});

export function dojo(s: Site) {
  const cyan = new T.MeshBasicMaterial({ color: new T.Color(0.1, 1.7, 3.6) });
  const cloth = new T.MeshStandardMaterial({ color: 0x152339, roughness: 0.72 });
  const oak = s.lacquer(new T.Color(0.98, 1.35, 2.05));
  const front = stations[0].screen.z + 1.1;
  const back = stations[stations.length - 1].screen.z - 1.1;
  const deskZ = (front + back) / 2;
  const depth = front - back;
  for (const side of [-1, 1]) {
    const x = -hallX + side * 2.96;
    s.box(oak, x, 0.96, deskZ, 1.42, 0.115, depth);
    s.box(cyan, x - side * 0.71, 0.922, deskZ, 0.013, 0.011, depth - 0.08);
    s.block(x, deskZ, 1.5, depth);
  }
  stations.forEach(({ side, screen, seat, label }) => {
    const z = seat.z,
      x = screen.x + side * 0.06;
    const monitor = paint(768, (c, n) => {
      c.canvas.height = 432;
      const g = c.createLinearGradient(0, 0, n, 432);
      g.addColorStop(0, '#112b51');
      g.addColorStop(1, '#040915');
      c.fillStyle = g;
      c.fillRect(0, 0, n, 432);
      c.strokeStyle = '#21405c';
      c.lineWidth = 1;
      for (let i = 0; i < 20; i++) {
        c.strokeRect(i * 42, 0, 42, 432);
        c.strokeRect(0, i * 42, n, 42);
      }
      c.lineWidth = 10;
      c.strokeStyle = '#61eaff';
      c.beginPath();
      c.moveTo(340, 102);
      c.lineTo(295, 140);
      c.lineTo(340, 178);
      c.moveTo(402, 80);
      c.lineTo(364, 197);
      c.moveTo(428, 102);
      c.lineTo(473, 140);
      c.lineTo(428, 178);
      c.stroke();
      c.textAlign = 'center';
      c.font = 'bold 52px monospace';
      c.fillStyle = '#dcf7ff';
      c.fillText('CODING DOJO', 384, 270);
      c.font = '26px monospace';
      c.fillStyle = '#52d5ff';
      c.fillText('STATION  ' + label + '    /    READY', 384, 333);
    });
    s.box(s.iron, x, 0.51, z, 0.12, 0.8, 1.06);
    s.box(s.iron, x, 1.27, z, 0.085, 0.59, 0.156);
    s.box(s.iron, x, 1.037, z, 0.39, 0.032, 0.62);
    s.box(s.iron, x, screen.y, z, 0.105, 0.894, 1.54);
    s.add(
      new T.PlaneGeometry(1.49, 0.838).rotateY((-side * Math.PI) / 2),
      new T.MeshBasicMaterial({ map: monitor }),
      screen.x,
      screen.y,
      z,
    );
    s.glow(x - side * 0.18, 1.64, z, 1.83, '#28b9ff', 0.22);
    s.box(cloth, x - side * 0.41, 1.027, z, 0.5, 0.016, 1.18);
    s.box(s.iron, x - side * 0.43, 1.05, z, 0.285, 0.03, 0.747);
    for (let j = 0; j < 5; j++) {
      s.box(cyan, x - side * 0.43 + (j - 2) * 0.053, 1.064, z, 0.035, 0.007, 0.72);
      for (let k = 0; k < 13; k++)
        s.box(cloth, x - side * 0.43 + (j - 2) * 0.053, 1.078, z + (k - 6) * 0.055, 0.043, 0.02, 0.046);
    }
    s.add(
      new T.SphereGeometry(0.069, 12, 8).scale(1.48, 0.63, 1),
      s.iron,
      x - side * 0.43,
      1.057,
      z - side * 0.487,
    );
    const a = seat.x;
    s.block(a, z, 0.75, 0.72);
    s.contact(a, z, 1.64, 1.6, 0.125);
    s.cylinder(s.iron, a, 0.36, z, 0.068, 0.44);
    for (let j = 0; j < 5; j++) {
      const angle = (2 * Math.PI * j) / 5;
      s.beam(
        s.iron,
        new T.Vector3(a, 0.259, z),
        new T.Vector3(a + 0.39 * Math.sin(angle), 0.18, z + 0.39 * Math.cos(angle)),
        0.039,
      );
    }
    s.add(new RoundedBoxGeometry(0.72, 0.132, 0.691, 2, 0.06), cloth, a, 0.601, z);
    s.add(
      new RoundedBoxGeometry(0.135, 0.878, 0.659, 3, 0.066).rotateZ(0.11 * side),
      cloth,
      a - side * 0.348,
      1.033,
      z,
    );
    s.box(s.indigo, a - side * 0.426, 1.13, z, 0.029, 0.6, 0.12, side * 0.11);
    s.box(cyan, a - side * 0.45, 1.325, z, 0.028, 0.024, 0.249);
    for (const k of [-1, 1]) {
      s.box(s.iron, a, 0.75, z + k * 0.342, 0.075, 0.291, 0.046);
      s.box(cloth, a, 0.902, z + k * 0.342, 0.465, 0.056, 0.089);
    }
  });
  katana(s);
}
