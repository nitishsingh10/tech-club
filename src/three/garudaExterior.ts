import * as T from 'three';
import { paint, Site } from './build';
import { lantern } from './gate';

// A backlit paper roundel. Draw once, keeping the landscape independent of
// the scene's random seed so the planting around the hall stays put.
function mountainScreen() {
  const map = paint(1024, (c, n) => {
    const sky = c.createRadialGradient(565, 390, 115, 512, 512, 530);
    sky.addColorStop(0, '#ffe6a3');
    sky.addColorStop(0.63, '#e19049');
    sky.addColorStop(1, '#82361c');
    c.fillStyle = sky;
    c.fillRect(0, 0, n, n);
    c.beginPath();
    c.arc(565, 390, 177, 0, Math.PI * 2);
    c.fillStyle = '#fffbd2';
    c.fill();
    // Layered ridges, with haze gathering in the valleys.
    const inks = ['#c47b42', '#995032', '#623128', '#301d20', '#131722'];
    for (const [i, ink] of inks.entries()) {
      const fog = c.createLinearGradient(0, 405 + 87 * i, 0, 615 + 88 * i);
      fog.addColorStop(0, ink);
      fog.addColorStop(1, i < 3 ? '#ffbd67' : '#713729');
      c.fillStyle = fog;
      c.beginPath();
      c.moveTo(0, n);
      for (let u = 0; u <= n; u++) {
        const t = u + i * 163;
        const ridge =
          493 +
          i * 86 +
          78 * Math.cos(0.008 * t) +
          34 * Math.sin(t * 0.023) +
          9 * Math.sin(0.061 * t) +
          4 * Math.cos(0.17 * t) +
          2 * Math.sin(1.18 * t);
        c.lineTo(u, ridge);
      }
      c.lineTo(n, n);
      c.fill();
    }
    // Garuda in silhouette, banking in front of the sun.
    c.translate(532, 330);
    c.rotate(-0.18);
    c.fillStyle = '#2a1817';
    c.fill(
      new Path2D(
        'M-6 0 Q-47 -38 -99 -34 L-183 -62 L-152 -40 L-181 -46 L-144 -27 L-171 -30 Q-148 -13 -122 -9 Q-91 15 -37 16 L-13 12 L-22 43 Q0 50 22 43 L13 12 L37 16 Q91 15 122 -9 Q148 -13 171 -30 L144 -27 L181 -46 L152 -40 L183 -62 L99 -34 Q47 -38 6 0 Q6 -17 -4 -12 L-13 -6 L-7 -6 Z',
      ),
    );
    c.resetTransform();
    for (let i = 0; i < n; i += 5) {
      c.fillStyle = '#3a201210';
      c.fillRect(i, 0, 1, n);
      c.fillRect(0, i, n, 1);
    }
  });
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.72, 1.44, 1.28) });
}

export function exterior(
  s: Site,
  x: number,
  z: number,
  w: number,
  d: number,
  { wood, jade, paper, medallion }: Record<'wood' | 'jade' | 'paper' | 'medallion', T.Material>,
) {
  const screen = mountainScreen();
  // Each elevation uses local coordinates along the wall and out toward the garden.
  function wall(angle: number, length: number, offset: number) {
    const nx = Math.sin(angle),
      nz = Math.cos(angle);
    const at = (u: number, depth: number) =>
      [x + nx * (offset + depth) + nz * u, z + nz * (offset + depth) - nx * u] as const;
    const box = (
      m: T.Material,
      u: number,
      y: number,
      depth: number,
      width: number,
      height: number,
      thickness: number,
    ) => {
      const [a, b] = at(u, depth);
      s.box(m, a, y, b, width, height, thickness, 0, angle);
    };
    const rear = angle === Math.PI;
    const [a, b] = at(0, 0.13);
    // Allow for the projecting stone sill without narrowing the interior.
    s.block(a, b, rear ? length : 0.52, rear ? 0.52 : length);
    s.contact(a, b, rear ? length + 2 : 2.6, rear ? 2.6 : length + 2);
    // End the back courses against the inside faces of the side courses.
    const course = (m: T.Material, y: number, depth: number, thickness: number, height: number) =>
      box(m, 0, y, depth, length + 2 * depth + (rear ? -thickness : thickness), height, thickness);
    course(s.stone, 0.21, 0.16, 0.4, 0.42);
    course(s.tile, 0.44, 0.18, 0.43, 0.09);
    box(jade, 0, 0.85, 0.15, length, 0.76, 0.12);
    course(wood, 1.24, 0.21, 0.27, 0.14);
    course(s.brass, 1.32, 0.24, 0.25, 0.035);
    course(jade, 4.2, 0.21, 0.26, 0.33);
    course(s.brass, 4.04, 0.26, 0.21, 0.04);
    course(wood, 4.93, 0.22, 0.54, 0.23);
    const edge = length / 2 - 0.14;
    const middle = 1.69;
    const span = edge - middle;
    const bays = rear ? 3 : 2;
    for (const side of [-1, 1]) {
      for (let i = 0; i < bays; i++) {
        const width = span / bays;
        const u = side * (middle + (i + 0.5) * width);
        box(paper, u, 2.68, 0.125, width, 2.7, 0.04);
        for (let j = -2; j <= 2; j++) box(wood, u + (j * width) / 5, 2.68, 0.179, 0.036, 2.71, 0.064);
        for (let j = -3; j <= 3; j++) box(wood, u, 2.68 + j * 0.354, 0.185, width, 0.04, 0.07);
        if (i > 0) box(jade, u - (side * width) / 2, 2.68, 0.22, 0.093, 2.71, 0.14);
        for (let j = -3; j <= 3; j++) box(wood, u + (j * width) / 7, 0.84, 0.226, 0.061, 0.7, 0.063);
      }
      for (const u of [side * middle, side * edge]) {
        box(jade, u, 2.34, 0.23, 0.24, 4.2, 0.25);
        for (const y of [0.66, 3.87]) {
          box(s.iron, u, y, 0.23, 0.29, 0.32, 0.29);
          box(s.brass, u, y + 0.155, 0.23, 0.3, 0.038, 0.3);
        }
        box(wood, u, 4.43, 0.4, 0.51, 0.17, 0.84);
        box(jade, u, 4.65, 0.45, 0.3, 0.26, 1.1);
        box(s.brass, u, 4.65, 1, 0.24, 0.19, 0.04);
      }
      const [lx, lz] = at(side * middle, 0.93);
      s.cylinder(s.iron, lx, 4.23, lz, 0.02, 0.53);
      lantern(s, lx, 3.64, lz, 0.68);
    }
    // Recessed moon window with a turned frame and narrow brass inlay.
    for (let i = -12; i <= 12; i++) box(jade, i * 0.129, 2.68, 0.15, 0.091, 2.69, 0.076);
    const mount = (geo: T.BufferGeometry, m: T.Material, depth: number) => {
      const [px, pz] = at(0, depth);
      s.add(geo.rotateY(angle), m, px, 2.68, pz);
    };
    mount(new T.CircleGeometry(1.247, 96), rear ? medallion : screen, 0.2);
    mount(new T.TorusGeometry(1.257, 0.092, 10, 96), wood, 0.243);
    for (const r of [1.176, 1.333]) mount(new T.TorusGeometry(r, 0.021, 6, 96), s.brass, 0.293);
  }
  wall(-Math.PI / 2, d, w / 2);
  wall(Math.PI / 2, d, w / 2);
  wall(Math.PI, w, d / 2);
}
