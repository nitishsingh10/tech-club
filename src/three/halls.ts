import { dojo } from './dojo';
import { dojoExterior } from './dojoExterior';
import * as T from 'three';
import { clubhouse } from './clubhouse';
import { hallX, hallZ } from './layout';
import { garudaHall } from './garudaHall';
import { Site, paint } from './build';
import { lantern } from './gate';

// Backlit rice paper. The centre of each bay transmits the most light.
function shoji(blue: boolean) {
  const sheet = paint(512, (c, n) => {
    const g = c.createRadialGradient(n / 2, n * 0.62, 10, n / 2, n * 0.62, n * 0.78);
    g.addColorStop(0, blue ? '#8ad5ff' : '#ffce8c');
    g.addColorStop(0.41, blue ? '#387cbb' : '#d07838');
    g.addColorStop(1, blue ? '#0a1e45' : '#3d180c');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    c.fillStyle = '#0a1020aa';
    for (let i = 0; i <= n; i += 32) c.fillRect(i, 0, 2, n);
    for (let i = 0; i <= n; i += 64) c.fillRect(0, i, n, 2);
  });
  return new T.MeshBasicMaterial({ map: sheet, color: new T.Color(1.66, 1.48, 1.5) });
}

function roof(s: Site, x: number, y: number, z: number, w: number, d: number, h: number, eaves = false) {
  const trim = x < 0 ? s.indigo : x === hallX ? s.iron : s.red;
  // Hip roof with rising ridges and curved eaves. Each strip follows its slope.
  const span = (u: number, t: number) => {
    const a = 1 - 0.94 * t;
    return new T.Vector3(
      w * u * a * 0.5,
      y + h * (t * 0.51 + t * t * 0.49) + w * 0.068 * u ** 4 * a * a,
      d * 0.5 * a,
    );
  };
  for (const side of [-1, 1])
    for (const rotate of [true, false]) {
      const point = (u: number, t: number) => {
        const p = span(u, eaves ? t * 0.192 : t);
        return new T.Vector3(
          x + (rotate ? ((p.z * w) / d) * side : p.x),
          p.y,
          z + (rotate ? (p.x * d) / w : p.z * side),
        );
      };
      const count = Math.ceil((rotate ? d : w) * 3.5);
      const surface = new T.PlaneGeometry(1, 1, count, 10);
      const pos = surface.attributes.position;
      for (let j = 0; j <= 10; j++)
        for (let i = 0; i <= count; i++) {
          const v = point((i / count) * 2 - 1, j / 10);
          pos.setXYZ(j * (count + 1) + i, v.x, v.y, v.z);
        }
      surface.computeVertexNormals();
      s.tile.side = T.DoubleSide;
      s.add(surface, s.tile, 0, 0, 0);
      for (let i = 0; i < count; i++) {
        const a = point((i / count) * 2 - 1, 0),
          b = point(((i + 1) / count) * 2 - 1, 0);
        s.beam(s.tile, a, b, 0.127, 0.127);
        a.y -= 0.155;
        b.y -= 0.155;
        s.beam(s.brass, a, b, 0.037);
        a.y -= 0.11;
        b.y -= 0.11;
        s.beam(trim, a, b, 0.088);
        if (i % 2 === 0) {
          const edge = [0, 0.36, 0.68, 1].map((t) => point((i / count) * 2 - 1, t));
          for (let j = 0; j < 3; j++)
            s.beam(i === 0 ? s.brass : s.iron, edge[j], edge[j + 1], i === 0 ? 0.084 : 0.05, 0.035, 5);
        }
      }
    }
  if (eaves) return;
  s.box(s.timber, x, y - 0.32, z, w * 0.8, 0.35, d * 0.8);
  s.box(s.tile, x, y + h, z, w * 0.09, 0.22, d * 0.09);
}

function temple(s: Site, x: number, z: number, levels: number) {
  const blue = x < 0;
  const trim = blue ? s.indigo : s.red;
  const window = shoji(blue);
  const width = levels > 1 ? 13 : 10;
  for (let j = 0; j < levels; j++) {
    const w = width - j * 2.2,
      y = j === 0 ? 0 : 5.6 + (j - 1) * 3.82,
      h = j === 0 ? 5 : 3.3,
      d = w * 0.79;
    roof(s, x, y + h, z, w + 3.35, d + 3.35, 2.97);
    for (const sign of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const a = x + ((k - 2) * w) / 4,
          b = z + (sign * d) / 2;
        if (k === 2 && j === 0 && sign === 1) continue;
        s.cylinder(trim, a, y + h / 2, b, 0.19, h, 0.17, 12);
        s.cylinder(s.iron, a, y + 0.29, b, 0.24, 0.58);
        s.cylinder(s.brass, a, y + 0.58, b, 0.25, 0.044);
        s.box(trim, a, y + h - 0.86, b, 0.76, 0.28, 0.74);
        s.box(s.brass, a, y + h - 0.64, b, 0.62, 0.14, 0.6);
        if (k % 2 === 0 && sign === 1) lantern(s, a, y + h - 1.21, b + 0.67, 0.59, blue);
      }
      s.box(trim, x, y + h - 0.63, z + (sign * d) / 2, w + 0.95, 0.23, 0.24);
      s.box(trim, x + (sign * w) / 2, y + h - 0.63, z, 0.23, 0.23, d + 0.91);
      const side = x + (sign * w) / 2;
      s.box(window, side, y + h * 0.51, z, 0.12, h * 0.64, d);
      s.box(s.timber, side, y + 0.34, z, 0.21, 0.71, d);
      for (let i = 0; i <= 22; i++)
        s.box(s.timber, side, y + h * 0.5, z + d * (i / 22 - 0.5), 0.19, h, 0.05);
      for (let k = 0; k < 6; k++) s.box(s.timber, side, y + h * (0.18 + 0.12 * k), z, 0.21, 0.054, d);
    }
    // Recessed lintels with repeated mortise blocks below the eaves.
    for (let u = 0; u < 24; u++) {
      const xx = x + ((u + 0.5) / 24 - 0.5) * w * 1.13;
      s.box(s.timber, xx, y + h - 0.43, z + d / 2 + 0.36, 0.14, 0.17, 1.38);
      s.box(s.brass, xx, y + h - 0.43, z + d / 2 + 1.06, 0.11, 0.11, 0.03);
    }
    for (const front of [-1, 1]) {
      if (j === 0 && front === 1) continue;
      const b = z + (front * d) / 2;
      s.box(s.timber, x, y + h * 0.49, b, w, 0.98 * h, 0.1);
      for (let k = 0; k < 4; k++) {
        const a = x + ((k - 1.5) * w) / 4;
        s.box(window, a, y + h * 0.52, b, w * 0.217, h * 0.51, 0.141);
        for (let m = -3; m <= 3; m++)
          s.box(s.timber, a + m * w * 0.029, y + h * 0.5, b, 0.046, h * 0.62, 0.2);
        for (let m = -2; m <= 2; m++)
          s.box(s.timber, a, y + h * (0.52 + 0.117 * m), b, w * 0.225, 0.05, 0.204);
      }
    }
    if (j === 0) {
      dojoExterior(s, x, z, w, d, window);
      for (const side of [-1, 1])
        for (const u of [0.25, 0.5]) s.block(x + w * u * side, z + d / 2, 0.46, 0.46);
      const plank = s.lacquer(new T.Color(1.37, 1.49, 1.61));
      plank.roughness = 0.73;
      plank.envMapIntensity = 0.32;
      for (let i = 0; i < 24; i++) {
        const board = new T.BoxGeometry(w, 0.12, d / 24 - 0.006);
        for (let j = 0; j < board.attributes.uv.count; j++)
          board.attributes.uv.setX(j, board.attributes.uv.getX(j) + i * 0.47);
        s.add(board, plank, x, 0.059, z + d * ((i + 0.5) / 24 - 0.5));
      }
      s.contact(x, z + d / 2, w * 1.55, 2.6);
      s.box(s.brass, x, 0.115, z + d / 2, w, 0.023, 0.09);
    } else {
      s.box(s.iron, x, y, z, w + 1.6, 0.24, d + 1.6);
      for (const side of [-1, 1]) {
        s.box(trim, x, y + 0.63, z + side * (d / 2 + 0.7), w + 1.6, 0.084, 0.1);
        for (let k = 0; k < 28; k++)
          s.box(
            trim,
            x + (k / 27 - 0.5) * (w + 1.6),
            y + 0.37,
            z + side * (d / 2 + 0.7),
            0.052,
            0.58,
            0.05,
          );
      }
    }
  }
  const cap = levels === 1 ? 8 : 5.6 + (levels - 2) * 3.82 + 6.27;
  s.cylinder(s.brass, x, cap + 1.36, z, 0.18, 2.99, 0.025);
  for (let j = 0; j < 7; j++) s.cylinder(s.iron, x, cap + j * 0.28, z, 0.43 - j * 0.04, 0.109);
}

export function halls(s: Site) {
  const paper = shoji(false);
  clubhouse(s, roof, paper);
  temple(s, -hallX, hallZ, 1);
  roof(s, hallX, 5.54, hallZ, 14.25, 11.45, 3.2);
  {
    const x = -hallX;
    // Name sign above the dojo passage.
    const board = paint(1024, (c, n) => {
      c.canvas.height = 205;
      c.fillStyle = '#041129';
      c.fillRect(0, 0, n, n);
      c.strokeStyle = '#a1c6ef';
      c.lineWidth = 5;
      c.strokeRect(9, 9, n - 18, 187);
      c.lineWidth = 2;
      c.strokeStyle = '#d1ad6c';
      c.strokeRect(21, 21, n - 42, 163);
      for (const x of [92, 932]) {
        c.save();
        c.translate(x, 102);
        c.rotate(Math.PI / 4);
        c.fillStyle = '#e9bc6a';
        c.fillRect(-17, -17, 34, 34);
        c.strokeRect(-29, -29, 58, 58);
        c.restore();
      }
      c.scale(2, 2);
      c.font = 'bold 45px serif';
      c.textAlign = 'center';
      c.fillStyle = '#b7e6ff';
      c.fillText('CODING  DOJO', 256, 66);
    });
    board.anisotropy = 4;
    s.box(s.iron, x, 4.13, hallZ + 4.3, 4.16, 0.93, 0.18);
    s.add(new T.PlaneGeometry(4, 0.8), new T.MeshBasicMaterial({ map: board }), x, 4.13, hallZ + 4.4);
    for (const i of [-1, 1]) {
      s.lamp(x + i * 2.84, 2.45, hallZ + 3.49, 0x328dff);
      s.box(s.bluePaper, x + i * 1.78, 0.128, hallZ, 0.043, 0.014, 7.68);
    }
  }
  dojo(s);
  for (const side of [-1, 1]) {
    const x = -hallX + side * 1.67;
    lantern(s, x, 3.13, hallZ + 1, 0.74, true);
    s.cylinder(s.iron, x, 4.1, hallZ + 1, 0.026, 1.61);
    if (side < 0) continue;
    for (let i = 0; i < 4; i++) {
      s.box(s.timber, -hallX, 4.26, hallZ + 3 - i * 1.7, 9.96, 0.26, 0.26);
      for (const dir of [-1, 1])
        s.box(s.brass, -hallX + dir * 4.44, 4.24, hallZ + 3 - i * 1.7, 0.36, 0.32, 0.32);
    }
  }
  garudaHall(s, hallX, hallZ, paper);
}
