import * as T from 'three';
import { Site, paint } from './build';
import { clubZ } from './layout';
import {
  flightWidth,
  flightX,
  halfDepth,
  halfWidth,
  roomBlock,
  run,
  sideFor,
  storey,
  rooms,
} from './floors';
import { lantern } from './gate';
import { furnish } from './interiors';

type Roof = (
  s: Site,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  eaves: boolean,
) => void;
const colors = ['#ffac72', '#77dcf9', '#ffce65'];
// Interior coordinates are relative to the centre of each finished floor.
export class Room {
  y: number;
  accent: string;
  wood: T.MeshStandardMaterial;
  constructor(
    public s: Site,
    public level: number,
  ) {
    this.y = 0.12 + storey * level;
    this.accent = colors[level];
    this.wood = s.lacquer(new T.Color(1.85, 1.54, 1.28));
    this.wood.roughness = 0.72;
  }
  box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    this.s.box(m, x, this.y + y, clubZ + z, w, h, d, 0, angle);
  }
  cyl(m: T.Material, x: number, y: number, z: number, r: number, h: number, top = r, n = 24) {
    this.s.cylinder(m, x, this.y + y, clubZ + z, r, h, top, n);
  }
  beam(m: T.Material, a: number[], b: number[], r: number) {
    const v = ([x, y, z]: number[]) => new T.Vector3(x, this.y + y, clubZ + z);
    this.s.beam(m, v(a), v(b), r, r, 10);
  }
  block(x: number, z: number, w: number, d: number) {
    roomBlock(this.s, this.level, x, z, w, d);
    this.s.contact(x, clubZ + z, w + 1.9, d + 1.9, this.y + 0.016);
  }
  art(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    turn: number,
    draw: (c: CanvasRenderingContext2D, W: number, H: number) => void,
  ) {
    const tex = paint(w > 3 ? 1024 : 512, (c, n) => {
      c.canvas.height = Math.round((n * h) / w);
      draw(c, n, c.canvas.height);
    });
    tex.anisotropy = 8;
    this.s.add(
      new T.PlaneGeometry(w, h).rotateY(turn),
      new T.MeshBasicMaterial({ map: tex }),
      x,
      this.y + y,
      z + clubZ,
    );
  }
  sign(x: number, y: number, z: number, w: number, h: number, text: string, turn = 0, back = false) {
    if (!back) this.box(this.s.brass, x, y, z, w + 0.05, h + 0.05, 0.068, turn);
    this.art(x + 0.036 * Math.sin(turn), y, z + 0.036 * Math.cos(turn), w, h, turn, (c, W, H) => {
      c.fillStyle = '#131412';
      c.fillRect(0, 0, W, H);
      c.fillStyle = this.accent;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '600 ' + H * 0.55 + 'px sans-serif';
      c.fillText(text, W / 2, H * 0.53, W * 0.9);
    });
  }
  lamp(x: number, z: number, blue = false) {
    const { s, y } = this;
    this.cyl(s.iron, x, 3.63, z, 0.021, 0.82);
    this.cyl(s.brass, x, 3.83, z, 0.126, 0.05);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI * 0.2;
      this.cyl(s.timber, x + 0.291 * Math.cos(a), 3.05, z + 0.291 * Math.sin(a), 0.009, 0.56, 0.009, 5);
    }
    this.cyl(blue ? s.bluePaper : s.paper, x, 3.05, z, 0.29, 0.58);
    for (const k of [-1, 1]) {
      this.cyl(s.brass, x, 3.05 + k * 0.29, z, 0.303, 0.034);
      this.cyl(s.iron, x, 3.05 + k * 0.329, z, 0.33, 0.045);
    }
    s.lamp(x, y + 2.77, z + clubZ, blue ? 0x69ccff : 0xffb565);
    s.glow(x, y + 3.04, clubZ + z, 2.1, blue ? '#7ecbff' : '#ffb26b', 0.32);
  }
}

function shell(r: Room, roof: Roof, window: T.Material) {
  const { level, s, y } = r;
  const w = halfWidth,
    d = halfDepth;
  roof(s, 0, y + 3.99, clubZ, w * 2 + 5 - level * 0.95, d * 2 + 5 - level * 0.85, 3.25, level < 2);
  // Floor boards terminate at the open well of the arriving flight.
  const hole = level ? sideFor(level - 1) * flightX : 0;
  const rows = Array.from({ length: 41 }, (_, j) => -d + (2 * d * j) / 40).filter(
    (z) => !level || Math.abs(Math.abs(z) - run) > 0.09,
  );
  if (level) rows.push(-run, run);
  rows.sort((a, b) => a - b);
  for (let j = 1; j < rows.length; j++) {
    const z = (rows[j - 1] + rows[j]) / 2;
    const spans =
      level && Math.abs(z) < run
        ? [
            [-w, hole - flightWidth / 2],
            [hole + flightWidth / 2, w],
          ]
        : [[-w, w]];
    for (const [a, b] of spans) {
      const g = new T.BoxGeometry(b - a, 0.19, rows[j] - rows[j - 1] - 0.004);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) + j * 0.379);
      s.add(g, r.wood, (a + b) / 2, y - 0.095, clubZ + z);
    }
  }
  if (level === 2) r.box(r.wood, 0, 3.92, 0, w * 2, 0.14, d * 2);
  for (let j = -4; j <= 4; j++) {
    const z = j * 1.55;
    const split = level < 2 && Math.abs(z) < run;
    r.box(s.timber, split ? -sideFor(level) * 1.85 : 0, 3.89, z, split ? 12.3 : 16, 0.22, 0.19);
  }
  for (const side of [-1, 1]) {
    r.box(r.wood, side * w, 2, 0, 0.19, 4.22, 2 * d);
    if (level === 0) r.block(side * w, 0, 0.21, 2 * d);
    for (let j = -2; j <= 2; j++) {
      r.box(window, side * (w - 0.116), 2, j * 2.67, 0.06, 2.68, 2.43);
      r.box(s.red, side * (w - 0.19), 2, j * 2.67 + 1.3, 0.22, 4, 0.18);
    }
    for (let j = -3; j <= 3; j++) r.box(s.timber, side * (w - 0.19), 2 + j * 0.42, 0, 0.12, 0.046, d * 2);
    for (let j = -26; j <= 26; j++) r.box(s.timber, side * (w - 0.19), 2, j * 0.26, 0.11, 2.75, 0.035);
    for (let j = -2; j <= 2; j++) {
      const x = j * 3.2;
      if (level === 0 && side === 1 && j === 0) continue;
      r.box(r.wood, x, 2, side * d, 3.23, 4.21, 0.18);
      if (!level) r.block(x, side * d, 3.2, 0.18);
      for (const face of [-1, 1]) {
        const z = side * d + face * 0.115;
        r.box(window, x, 2, z, 2.91, 2.38, 0.068);
        for (let k = -5; k <= 5; k++)
          r.box(s.timber, x + k * 0.269, 2, z + face * 0.05, 0.042, 2.49, 0.06);
        for (let k = -3; k <= 3; k++)
          r.box(s.timber, x, 2 + 0.39 * k, z + face * 0.05, 2.95, 0.052, 0.064);
      }
    }
    for (let j = 0; j <= 5; j++) {
      const x = 3.2 * j - w;
      r.cyl(s.red, x, 2, side * d, 0.21, 4.2);
      r.cyl(s.iron, x, 0.25, side * d, 0.24, 0.5);
      for (const h of [0.51, 3.45]) r.cyl(s.brass, x, h, side * d, 0.25, 0.06);
      r.box(s.red, x, 3.61, side * d, 0.74, 0.27, 0.79);
    }
    r.box(s.red, 0, 3.72, side * d, 16.75, 0.23, 0.62);
    r.box(s.brass, 0, 3.56, side * d, 16.68, 0.049, 0.57);
    for (let j = -15; j <= 15; j++) r.box(s.timber, j * 0.55, 3.81, side * d, 0.134, 0.19, 1.94);
    lantern(s, side * 4.8, y + 2.9, clubZ + d + 0.76, 0.76);
    r.cyl(s.iron, side * 4.8, 3.43, d + 0.76, 0.024, 0.65);
  }
  if (!level) r.sign(0, 3.29, d + 0.36, 3.95, 0.62, 'C L U B H O U S E');
  if (level === 0) {
    r.sign(0, 3.22, d - 0.31, 3.14, 0.52, 'COURTYARD', Math.PI);
    r.sign(3.29, 2.35, d - 0.32, 2.82, 0.46, '←    02    PROJECT LAB', Math.PI);
  }
}
function stair(lower: Room, upper: Room) {
  const { s, level } = lower;
  const sign = sideFor(level),
    x = sign * flightX,
    w = flightWidth;
  const n = 24,
    rise = storey / n,
    tread = (run * 2) / n;
  for (let i = 0; i < n; i++) {
    const z = sign * (run - (i + 0.5) * tread);
    const y = (i + 1) * rise;
    lower.box(lower.wood, x, y / 2, z, w, y, tread + 0.004);
    lower.box(s.brass, x, y - 0.024, z + sign * (tread / 2), w, 0.036, 0.03);
    for (const dir of [-1, 1]) {
      const a = x + dir * (w / 2 - 0.055);
      if (i % 2 === 0) lower.cyl(s.iron, a, y + 0.455, z, 0.033, 0.91, 0.033, 8);
      lower.box(s.light, a - dir * 0.13, y - 0.077, z + sign * (tread / 2 + 0.012), 0.128, 0.024, 0.016);
    }
  }
  for (const dir of [-1, 1]) {
    const a = x + dir * (w / 2 - 0.055);
    for (const r of [lower, upper]) roomBlock(s, r.level, a, 0, 0.12, run * 2);
    lower.beam(s.brass, [a, 0.99, sign * run], [a, storey + 0.99, -sign * run], 0.068);
    lower.beam(s.iron, [a, 0.52, sign * run], [a, storey + 0.52, -sign * run], 0.035);
    upper.box(s.brass, a, 0.99, 0, 0.1, 0.09, run * 2);
    for (let j = -10; j <= 10; j++) upper.cyl(s.iron, a, 0.5, j * 0.366, 0.028, 1, 0.028, 8);
  }
  roomBlock(s, level, x, -sign * run, w, 0.09);
  roomBlock(s, level + 1, x, sign * run, w, 0.09);
  upper.box(s.brass, x, 0.99, sign * run, w, 0.096, 0.1);
  for (let j = -3; j <= 3; j++) upper.cyl(s.iron, x + j * 0.32, 0.5, sign * run, 0.035, 1);
  lower.sign(
    x,
    2.83,
    sign * (run + 0.19),
    2.5,
    0.47,
    '↑   ' + rooms[level + 1].toUpperCase(),
    level * Math.PI,
  );
  upper.sign(
    x,
    2.83,
    -sign * (run + 0.19),
    2.5,
    0.47,
    '↓   ' + rooms[level].toUpperCase(),
    (1 - level) * Math.PI,
  );
  for (const dir of [-1, 1]) {
    lower.cyl(s.iron, x + dir, 3.51, sign * (run + 0.19), 0.018, 0.91);
    upper.cyl(s.iron, x + dir, 3.51, -sign * (run + 0.19), 0.018, 0.91);
  }
  upper.sign(
    x,
    1.82,
    -sign * 6.72,
    3,
    0.59,
    level === 0 ? '←    02    PROJECT LAB' : '←   03    ACHIEVEMENTS',
    level * Math.PI,
  );
  // Matching reverse faces on the hanging direction boards.
  lower.sign(
    x,
    2.83,
    sign * (run + 0.19),
    2.5,
    0.47,
    '0' + (level + 1) + '    ' + rooms[level].toUpperCase(),
    (1 - level) * Math.PI,
    true,
  );
  upper.sign(
    x,
    2.83,
    -sign * (run + 0.19),
    2.5,
    0.47,
    '0' + (level + 2) + '    ' + rooms[level + 1].toUpperCase(),
    level * Math.PI,
    true,
  );
  s.lamp(x + sign * 0.85, lower.y + 3.75, clubZ, 0xffbd7d);
}

export function clubhouse(s: Site, roof: Roof, window: T.Material) {
  const floors = rooms.map((_, i) => new Room(s, i));
  floors.forEach((r) => shell(r, roof, window));
  stair(floors[0], floors[1]);
  stair(floors[1], floors[2]);
  floors.forEach(furnish);
  s.cylinder(s.brass, 0, 17.1, clubZ, 0.18, 3, 0.025);
  for (let i = 0; i < 7; i++) s.cylinder(s.iron, 0, 15.89 + i * 0.28, clubZ, 0.43 - i * 0.04, 0.11);
}
