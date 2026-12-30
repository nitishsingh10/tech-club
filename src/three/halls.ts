import * as T from 'three';
import { hallX, hallZ, clubZ } from './layout';
import { garuda } from './garuda';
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

function roof(s: Site, x: number, y: number, z: number, w: number, d: number, h: number) {
  const trim = x < 0 ? s.indigo : s.red;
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
        const p = span(u, t);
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
      if (j === 0) s.block(side, z, 0.32, d);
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
      if (j === 0) s.block(x, b, w, 0.35);
    }
    if (j === 0) {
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

function consoleScreens(s: Site) {
  const screen = new T.MeshBasicMaterial({
    map: paint(512, (c, n) => {
      c.fillStyle = '#061320';
      c.fillRect(0, 0, n, n);
      c.font = 'bold 24px monospace';
      c.fillStyle = '#7cfff7';
      c.fillText('PW IOI  /  CODING DOJO', 24, 46);
      c.font = '16px monospace';
      for (let i = 0; i < 17; i++) {
        c.fillStyle = ['#50deed', '#99b2fa', '#faa463'][i % 3];
        c.fillText(
          [
            'const dojo = new Arena()',
            '  await dojo.connect()',
            '  const belt = await duel()',
            '  if (belt) score++',
            '  // review solution',
            '  return score',
          ][i % 6],
          24,
          91 + i * 23,
        );
      }
    }),
  });
  for (const side of [-1, 1]) {
    const x = -hallX + side * 2.96;
    s.box(s.timber, x, 1, hallZ, 1.42, 0.15, 6.8);
    s.block(x, hallZ, 1.5, 6.8);
    for (let j = 0; j < 3; j++) {
      const z = hallZ + 2 - 2 * j;
      s.box(s.iron, x, 0.57, z, 0.12, 1.07, 0.84);
      s.box(s.iron, x, 1.34, z, 0.07, 0.64, 0.18);
      s.box(s.iron, x, 1.78, z, 0.106, 0.86, 1.39);
      s.box(s.iron, x - side * 0.42, 1.1, z, 0.34, 0.05, 0.75);
      s.add(
        new T.PlaneGeometry(1.34, 0.8).rotateY((-side * Math.PI) / 2),
        screen,
        x - side * 0.061,
        1.78,
        z,
      );
      s.glow(x - side * 0.25, 1.75, z, 2, '#21c8fd', 0.18);
    }
  }
}

export function halls(s: Site) {
  temple(s, 0, clubZ, 3);
  temple(s, -hallX, hallZ, 1);
  temple(s, hallX, hallZ, 1);
  for (const side of [-1, 1]) {
    const x = side * hallX,
      blue = side < 0;
    // The name signs sit above open passages into both buildings.
    const board = paint(1024, (c, n) => {
      c.canvas.height = 205;
      c.fillStyle = blue ? '#041129' : '#160c09';
      c.fillRect(0, 0, n, n);
      c.strokeStyle = blue ? '#609dcc' : '#c29756';
      c.lineWidth = 5;
      c.strokeRect(9, 9, n - 18, 187);
      c.scale(2, 2);
      c.font = 'bold 45px serif';
      c.textAlign = 'center';
      c.fillStyle = blue ? '#b7e6ff' : '#ffdda2';
      c.fillText(blue ? 'CODING  DOJO' : 'G A R U D A', 256, 66);
    });
    board.anisotropy = 4;
    s.box(s.iron, x, 4.13, hallZ + 4.3, 4.16, 0.93, 0.18);
    s.add(new T.PlaneGeometry(4, 0.8), new T.MeshBasicMaterial({ map: board }), x, 4.13, hallZ + 4.4);
    for (const i of [-1, 1]) {
      const a = x + 3.71 * i;
      s.box(blue ? s.indigo : s.red, a, 2.4, hallZ + 4.2, 1.11, 2.97, 0.04);
      s.box(s.brass, a, 0.917, hallZ + 4.2, 1.19, 0.064, 0.08);
      s.box(s.brass, a, 3.885, hallZ + 4.2, 1.19, 0.064, 0.08);
      for (const r of [0.31, 0.4])
        s.add(new T.TorusGeometry(r, 0.018, 5, 36), s.brass, a, 2.48, hallZ + 4.231);
      s.box(blue ? s.bluePaper : s.light, a, 2.48, hallZ + 4.24, 0.25, 0.25, 0.04, 0.785);
      s.lamp(x + i * 2.84, 2.45, hallZ + 3.49, blue ? 0x328dff : 0xff8320);
      s.box(blue ? s.bluePaper : s.light, x + i * 1.78, 0.128, hallZ, 0.043, 0.014, 7.68);
    }
  }
  consoleScreens(s);
  const gold = new T.LineBasicMaterial({ color: 0xffc267 });
  const hologram = new T.Group();
  for (const size of [2.2, 1.75, 0.68]) {
    const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(size, size, size)), gold);
    hologram.add(frame);
  }
  hologram.position.set(0, 2.6, clubZ + 1);
  s.scene.add(hologram);
  s.glow(0, 2.6, clubZ + 2, 5, '#ffa12c', 0.45);
  for (const r of [1.36, 1.51])
    s.add(new T.TorusGeometry(r, 0.017, 6, 64).rotateX(Math.PI / 2), s.light, 0, 0.65, clubZ + 1);
  s.cylinder(s.iron, 0, 0.33, clubZ + 1, 1.92, 0.48, 1.71, 8);
  s.block(0, clubZ + 1, 3.28, 3.28);
  s.updates.push((t) => {
    hologram.rotation.set(0.46, t * 0.24, 0.58);
    hologram.children[2].rotation.y = -t;
    hologram.position.y = 2.65 + 0.12 * Math.sin(t * 1.6);
  });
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
  for (const side of [-1, 1]) {
    lantern(s, side * 3.9, 3.16, clubZ - 0.5, 0.8);
    s.cylinder(s.iron, side * 3.9, 4.14, clubZ - 0.5, 0.021, 1.38);
    s.box(s.red, side * 3.85, 4.37, clubZ, 0.18, 0.27, 10);
    for (let i = 0; i < 7; i++) {
      if (side === 1) s.box(s.timber, 0, 4.48, clubZ + 5 - i * 1.5, 12.91, 0.26, 0.22);
      s.box(s.brass, side * 3.85, 4.36, clubZ + 5 - i * 1.5, 0.23, 0.31, 0.24);
    }
  }
  const x = hallX,
    z = hallZ - 1;
  s.block(x, z, 3.85, 3.85);
  s.contact(x, z, 6, 6, 0.134);
  for (let i = 0; i < 3; i++) s.box(s.stone, x, 0.24 + i * 0.215, z, 4 - i * 0.35, 0.215, 4 - i * 0.35);
  s.cylinder(s.brass, x, 0.8, z, 1.68, 0.079, 1.68, 12);
  s.cylinder(s.iron, x, 1.07, z, 1.68, 0.5, 1.44, 12);
  s.cylinder(s.brass, x, 1.349, z, 1.57, 0.084, 1.57, 12);
  s.lamp(x, 2.26, z + 1.89, 0xffb358);
  // Circular bronze screen behind the eagle, leaving an aisle on each side.
  s.add(new T.CylinderGeometry(1.94, 1.94, 0.11, 72).rotateX(Math.PI / 2), s.iron, x, 2.53, z - 2.23);
  for (const r of [1.41, 1.61, 1.82, 1.91])
    s.add(new T.TorusGeometry(r, 0.028, 8, 80), s.brass, x, 2.53, z - 2.15);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    s.box(s.brass, x + 1.71 * Math.cos(a), 2.53 + 1.71 * Math.sin(a), z - 2.13, 0.12, 0.059, 0.04, a);
  }
  s.block(x, z - 2.22, 3.91, 0.12);
  for (const i of [-1, 1]) {
    lantern(s, x + i * 3.55, 3.14, z + 1.75, 0.89);
    s.cylinder(s.iron, x + i * 3.55, 4.1, z + 1.75, 0.026, 1.53);
    s.box(s.timber, x + i * 2.27, 4.36, z + 1, 0.26, 0.31, 7.88);
  }
  garuda(s, x, z);
}
