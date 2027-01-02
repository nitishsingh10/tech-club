import * as T from 'three';
import { Site, paint } from './build';
import { halfDepth, halfWidth, storey } from './floors';
import { clubZ } from './layout';

const front = clubZ + halfDepth;
const sides = [-1, 1];
const tau = Math.PI * 2;

// The club's torii in gold leaf, surrounded by a chrysanthemum border.
function seal() {
  const map = paint(768, (c, n) => {
    const lacquer = c.createRadialGradient(330, 280, 10, 390, 390, 390);
    lacquer.addColorStop(0, '#af251a');
    lacquer.addColorStop(1, '#390406');
    c.fillStyle = lacquer;
    c.fillRect(0, 0, n, n);
    const foil = c.createLinearGradient(0, 120, 0, 648);
    foil.addColorStop(0, '#c78831');
    foil.addColorStop(0.32, '#fff3af');
    foil.addColorStop(0.63, '#ffca64');
    foil.addColorStop(1, '#b76a21');
    c.fillStyle = c.strokeStyle = foil;
    c.translate(n / 2, n / 2);
    for (const r of [286, 298, 366]) {
      c.lineWidth = r === 286 ? 9 : 4;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 36; i++) {
      c.rotate(tau / 36);
      c.beginPath();
      c.ellipse(0, 332, 14, 27, 0, 0, tau);
      c.fill();
    }
    c.scale(10, 10);
    c.translate(-24, -22);
    c.fill(
      new Path2D(
        'M1 2Q24 7 47 2l-3.5 6.3Q24 12 4.5 8.3ZM6 15h36v5H6zM12 8h6l-2.8 30-6.6 3ZM30 8h6l3.4 33-6.6-3ZM22 8h4v9h-4zM24 23l4 4-4 4-4-4Z',
      ),
    );
  });
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.62, 1.4, 1.02) });
}

// Mirrored cranes on folded silk. The outer feathers and cloud lines stay
// thin enough to read as embroidery from the entrance.
function brocade() {
  const map = paint(512, (c, n) => {
    const h = 1152;
    c.canvas.height = h;
    const dye = c.createLinearGradient(0, 0, 0, h);
    dye.addColorStop(0, '#400307');
    dye.addColorStop(0.45, '#bb291c');
    dye.addColorStop(1, '#600711');
    c.fillStyle = dye;
    c.fillRect(0, 0, n, h);
    c.strokeStyle = '#e5a344';
    for (const i of [13, 25]) {
      c.lineWidth = i === 13 ? 6 : 2;
      c.strokeRect(i, i, n - 2 * i, h - 2 * i);
    }
    for (let row = 0; row < 8; row++) {
      for (let j = -1; j < 7; j++) {
        for (const r of [40, 32, 24, 16]) {
          c.beginPath();
          c.arc(j * 83 + (row % 2) * 41.5, 865 + row * 39, r, Math.PI, tau);
          c.fillStyle = '#700c12';
          c.fill();
          c.strokeStyle = '#edbd6e9e';
          c.stroke();
        }
      }
    }
    for (const r of [163, 174]) {
      c.strokeStyle = '#f6b74d';
      c.lineWidth = r === 163 ? 8 : 2;
      c.beginPath();
      c.arc(260, 476, r, 0, tau);
      c.stroke();
    }
    c.fillStyle = '#faac39';
    c.beginPath();
    c.arc(260, 476, 150, 0, tau);
    c.fill();
    const shape = (d: string, color: string) => {
      c.fillStyle = color;
      c.fill(new Path2D(d));
    };
    // Far wing, then the trailing legs, arched neck and near wing.
    shape('M222 493 Q253 308 398 220 Q354 300 354 432 L288 505Z', '#fcd694');
    shape('M212 520 L79 751 L190 575 L105 765 L241 550Z', '#260e12');
    shape(
      'M177 612 Q201 453 329 445 C393 441 340 361 399 349 Q423 344 432 358 L486 362 L427 370 C381 370 430 464 340 493 Q269 517 177 612Z',
      '#fff4cd',
    );
    shape('M398 350 Q418 336 431 357 L404 356Z', '#c92b0c');
    shape('M432 357 L490 361 L428 369Z', '#180b19');
    shape('M182 565 Q132 508 62 294 Q191 314 286 478 L219 546Z', '#190f1d');
    for (let j = 0; j < 12; j++) {
      const t = j / 11;
      c.beginPath();
      c.moveTo(259, 520 - 39 * t);
      c.quadraticCurveTo(98 + t * 77, 573 - 114 * t, 51 + 58 * t * t, 455 - 255 * t);
      c.quadraticCurveTo(112 + t * 111, 468 - 156 * t, 286, 478);
      c.fillStyle = j % 2 ? '#ffefc6' : '#eed7a1';
      c.fill();
    }
    c.fillStyle = '#250d19';
    c.beginPath();
    c.arc(416, 361, 4, 0, tau);
    c.fill();
    for (let i = 0; i < n; i++) {
      c.fillStyle =
        'rgba(31,2,6,' +
        (0.13 + 0.07 * Math.cos(i * 0.049) + 0.05 * Math.sin(i * 0.094) + 0.05 * (i % 2)) +
        ')';
      c.fillRect(i, 0, 1, h);
    }
  });
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}

// A ridged roof over the great hall and a smaller curved canopy over the door.
// Sweep the tile courses back into the hip roof; the layered fascia follows
// the same section, including the upturned ends.
function gable(s: Site, gold: T.Material, upper: boolean) {
  const width = upper ? 6.56 : 3.94,
    rise = upper ? 4.08 : 1.89,
    base = upper ? 12.53 : 4.03;
  const lip = front + (upper ? 2.18 : 3.08);
  const depth = upper ? 8.3 : 3.25;
  const height = (u: number) => {
    const t = Math.abs(u);
    return base + rise * (upper ? (1 - t) ** 1.84 : Math.exp(-8.4 * t * t)) + 0.34 * t ** 9;
  };
  const count = 48;
  const surface = new T.PlaneGeometry(1, 1, count, 1);
  const panel = new T.PlaneGeometry(1, 1, count, 1);
  for (let i = 0; i <= count; i++) {
    const t = (2 * i) / count - 1;
    const x = width * t,
      y = height(t);
    for (const j of [0, 1]) {
      const v = i + (count + 1) * j;
      surface.attributes.position.setXYZ(v, x, y - j * 0.39, lip - depth * j);
      panel.attributes.position.setXYZ(v, x, j ? base - 0.19 : y, lip - 0.26);
    }
    if (i % 2 === 0) {
      s.beam(
        i === count / 2 ? gold : s.iron,
        new T.Vector3(x, y + 0.053, lip + 0.04),
        new T.Vector3(x, y - 0.337, lip - depth),
        i === count / 2 ? 0.125 : 0.066,
      );
    }
    if (i === 0) continue;
    const prev = t - 2 / count;
    const x0 = width * prev,
      y0 = height(prev);
    for (const [m, h, z, r] of [
      [s.tile, 0.025, 0, 0.138],
      [gold, -0.127, 0.016, 0.042],
      [s.red, -0.232, -0.026, 0.103],
      [gold, -0.331, -0.02, 0.027],
    ] as const) {
      s.beam(m, new T.Vector3(x0, y0 + h, lip + z), new T.Vector3(x, y + h, lip + z), r, r, 9);
    }
    if (i % 2 === 0 && y > base + 0.5)
      s.box(s.red, x, (y + base - 0.37) / 2, lip - 0.196, 0.082, y - base - 0.08, 0.115);
  }
  surface.computeVertexNormals();
  s.add(surface, s.tile, 0, 0, 0);
  s.add(panel, s.red, 0, 0, 0);
  s.box(s.red, 0, base - 0.24, lip - 0.33, width * 1.91, 0.27, 0.53);
  s.box(gold, 0, base - 0.388, lip - 0.05, width * 1.93, 0.043, 0.064);
  // Closely spaced rafters tie the projecting face back to the wall.
  const span = lip - front;
  for (let i = -8; i <= 8; i++) {
    const x = i * width * 0.108;
    s.box(s.red, x, base - 0.337, front + span * 0.5, 0.115, 0.139, span - 0.22);
    s.box(gold, x, base - 0.384, lip - 0.104, 0.118, 0.072, 0.044);
  }
  for (const dir of sides) {
    s.box(s.iron, dir * width * 0.85, base - 0.462, lip - 0.29, 0.49, 0.13, 0.54);
    // Gilt scrolls flanking the central boss.
    for (let i = 0; i < 3; i++) {
      const h = base + 0.016 + i * 0.14;
      const end = (upper ? 3.58 : 1.84) - i * (upper ? 0.48 : 0.28);
      s.box(gold, dir * end * 0.5, h, lip - 0.097, end, 0.039, 0.041);
      s.add(new T.TorusGeometry(0.067, 0.022, 5, 14), gold, dir * end, h + 0.045, lip - 0.097);
    }
  }
  if (upper) {
    for (const dir of sides) {
      const side = dir * width;
      s.cylinder(gold, side, base + 0.57, lip, 0.102, 0.52, 0.016);
      s.add(new T.SphereGeometry(0.143, 12, 8), gold, side, base + 0.46, lip);
    }
    s.cylinder(gold, 0, base + rise + 0.32, lip - 0.21, 0.163, 0.72, 0.015);
    s.add(new T.SphereGeometry(0.2, 14, 10), gold, 0, base + rise + 0.16, lip - 0.21);
  }
}

export function clubhouseExterior(s: Site, paper: T.Material) {
  const gold = s.metal(0xffc466, 0.69, 0.3);
  gold.emissive.set(0x864819);
  const scarlet = s.lacquer(new T.Color(8.9, 0.84, 0.45));
  scarlet.emissive.set(0x480507);
  const mon = seal(),
    silk = brocade();
  const shade = new T.MeshBasicMaterial({ map: s.paper.map, color: new T.Color(3.2, 0.108, 0.042) });
  function crest(x: number, y: number, z: number, r: number, angle = 0) {
    const mount = (g: T.BufferGeometry, m: T.Material, d: number) =>
      s.add(g.rotateY(angle), m, x + d * Math.sin(angle), y, z + d * Math.cos(angle));
    mount(new T.CylinderGeometry(r, r, 0.14, 64).rotateX(Math.PI / 2), s.iron, 0);
    mount(new T.CircleGeometry(r, 64), mon, 0.075);
    mount(new T.TorusGeometry(r, 0.046, 8, 64), gold, 0.085);
  }
  function banner(x: number, y: number, z: number, sign: number, angle = 0) {
    const nx = Math.sin(angle),
      nz = Math.cos(angle);
    for (const dir of sides) {
      s.box(
        s.red,
        x + dir * nz * 0.66 - nx * 0.72,
        y + 1.775,
        z - dir * nx * 0.66 - nz * 0.72,
        0.099,
        0.133,
        1.59,
        0,
        angle,
      );
    }
    const cloth = new T.PlaneGeometry(1.51, 3.4, 28, 1);
    const pos = cloth.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      pos.setZ(i, 0.045 * Math.cos(u * 16) + 0.021 * Math.sin(u * 29));
      pos.setX(i, -u * sign);
    }
    s.add(cloth.rotateY(angle), silk, x, y, z);
    for (const end of sides) s.box(gold, x, y + end * 1.71, z, 1.7, 0.065, 0.104, 0, angle);
  }
  function pendant(x: number, y: number, z: number, k: number) {
    const bulb = new T.SphereGeometry(0.37 * k, 20, 14);
    bulb.scale(1, 1.49, 1);
    s.add(bulb, shade, x, y, z);
    for (let j = -5; j <= 5; j++) {
      const r = 0.37 * k * Math.sqrt(1 - (j * 0.16) ** 2);
      s.add(
        new T.TorusGeometry(r, 0.009 * k, 4, 20).rotateX(Math.PI / 2),
        j % 5 === 0 ? gold : s.iron,
        x,
        y + j * 0.088 * k,
        z,
      );
    }
    for (const end of sides) {
      s.cylinder(s.iron, x, y + end * 0.532 * k, z, 0.2 * k, 0.101 * k);
      s.cylinder(gold, x, y + end * 0.48 * k, z, 0.215 * k, 0.037 * k);
    }
    s.cylinder(gold, x, y - 0.643 * k, z, 0.037 * k, 0.19 * k);
    s.cylinder(scarlet, x, y - 0.848 * k, z, 0.079 * k, 0.283 * k, 0.032 * k);
    s.glow(x, y, z + 0.31 * k, 2.49 * k, '#ff300b', 0.22);
  }

  gable(s, gold, true);
  gable(s, gold, false);
  crest(0, 13.775, front + 2.24, 1.135);
  crest(0, 4.544, front + 3.12, 0.681);

  // A timber portico carried by paired vermilion pillars on granite shoes.
  for (const side of sides) {
    const x = 2.28 * side,
      z = front + 2.32;
    s.block(x, z, 0.91, 0.91);
    s.contact(x, z, 2.34);
    s.cylinder(s.stone, x, 0.159, z, 0.584, 0.318, 0.524, 12);
    s.cylinder(s.iron, x, 0.498, z, 0.428, 0.37, 0.418);
    s.cylinder(scarlet, x, 2.055, z, 0.351, 3.16, 0.317, 24);
    for (const [y, r, h] of [
      [0.346, 0.469, 0.063],
      [0.712, 0.425, 0.071],
      [0.817, 0.36, 0.024],
      [3.14, 0.36, 0.04],
      [3.318, 0.407, 0.104],
    ]) {
      s.cylinder(gold, x, y, z, r, h, r, 24);
    }
    s.box(scarlet, x, 3.47, z, 0.86, 0.26, 0.89);
    s.box(s.iron, x, 3.629, z, 1.17, 0.082, 1.07);
    s.box(s.red, x, 3.73, z - 1.02, 0.44, 0.22, 2.61);
    for (const sign of sides) s.box(scarlet, x + sign * 0.47, 3.486, z, 0.84, 0.173, 0.258, sign * 0.41);
    // Interlocking bearing blocks and diagonal struts beneath the canopy.
    for (let i = 0; i < 3; i++) {
      const u = side * (1.67 + 0.73 * i);
      s.box(s.iron, u, 3.59, z + 0.262, 0.244, 0.126, 0.61);
      s.box(gold, u, 3.59, z + 0.579, 0.16, 0.09, 0.027);
    }
    s.beam(s.red, new T.Vector3(x, 2.94, z), new T.Vector3(x, 3.71, z - 1.43), 0.129, 0.129, 8);
    const u = side * 3.213;
    pendant(u, 2.844, z + 0.25, 1.18);
    s.cylinder(s.iron, u, 3.594, z + 0.25, 0.024, 0.29);
    s.lamp(u, 2.82, z + 0.46, 0xff4923);
    for (const dx of [-0.24, 0.24]) {
      s.box(gold, x + dx, 0.482, z + 0.365, 0.07, 0.07, 0.045, Math.PI / 4);
    }
    banner(side * 3.2, 6.424, front + 1.79, side);
    // Ornamental end caps above the tall outer windows.
    for (const u of [1.6, 4.8, 8]) {
      for (const y of [3.42, 7.62, 11.82]) {
        s.box(scarlet, side * u, y, front + 0.337, 0.44, 0.215, 0.285);
        s.box(gold, side * u, y, front + 0.492, 0.131, 0.131, 0.052, Math.PI / 4);
      }
    }
  }
  const sign = paint(1024, (c, n) => {
    c.canvas.height = 209;
    c.fillStyle = '#200d0c';
    c.fillRect(0, 0, n, 209);
    c.strokeStyle = '#d39641';
    for (const t of [9, 22]) {
      c.lineWidth = t === 9 ? 6 : 2;
      c.strokeRect(t, t, n - t * 2, 209 - t * 2);
    }
    c.font = 'bold 96px serif';
    c.fillStyle = '#ffe2a4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('C L U B H O U S E', 512, 109, 858);
  });
  sign.anisotropy = 8;
  s.box(s.iron, 0, 3.304, front + 3.045, 3.85, 0.865, 0.232);
  s.add(new T.PlaneGeometry(3.74, 0.763), new T.MeshBasicMaterial({ map: sign }), 0, 3.304, front + 3.165);
  // The runner is flush at the threshold to keep the walk into the lounge level.
  const weave = paint(512, (c, n) => {
    c.fillStyle = '#85131a';
    c.fillRect(0, 0, n, n);
    c.lineWidth = 1;
    for (let y = 0; y < n + 32; y += 16) {
      for (let i = -1; i <= 16; i++) {
        for (let r = 4; r <= 16; r += 4) {
          c.beginPath();
          c.arc(i * 32 + (y % 32), y, r, Math.PI, tau);
          c.fillStyle = '#85131a';
          c.fill();
          c.strokeStyle = '#f4834b48';
          c.stroke();
        }
      }
    }
    for (const inset of [14, 22, 32]) {
      c.lineWidth = inset === 22 ? 4 : 1;
      c.strokeStyle = '#ffbb62';
      c.strokeRect(inset, inset, n - inset * 2, n - inset * 2);
    }
  });
  weave.anisotropy = 8;
  const runner = new T.MeshStandardMaterial({
    map: weave,
    roughness: 1,
    emissiveMap: weave,
    emissive: 0x742e2c,
  });
  s.box(scarlet, 0, 0.034, front + 1.69, 2.99, 0.068, 3.44);
  s.add(new T.PlaneGeometry(2.99, 3.44).rotateX(-Math.PI / 2), runner, 0, 0.071, front + 1.69);
  for (const side of sides) {
    // Brass and lacquer panels below each ground-floor window.
    for (const u of [3.2, 6.4]) {
      s.box(s.red, side * u, 0.717, front + 0.165, 2.79, 0.398, 0.112);
      for (const y of [0.563, 0.876]) s.box(gold, side * u, y, front + 0.226, 2.779, 0.027, 0.028);
      for (let j = -4; j <= 4; j++) {
        s.box(s.iron, side * u + j * 0.29, 0.713, front + 0.227, 0.186, 0.186, 0.057, Math.PI / 4);
        s.box(gold, side * u + j * 0.29, 0.713, front + 0.261, 0.073, 0.073, 0.031, Math.PI / 4);
      }
    }
    s.box(s.stone, side * 4.91, 0.215, front + 0.062, 6.196, 0.43, 0.488);
    s.box(gold, side * 4.91, 0.452, front + 0.087, 6.196, 0.036, 0.469);
    s.block(side * 4.91, front + 0.17, 6.196, 0.32);
  }

  // Use the same bay spacing on each long side as the interior screens.
  for (const side of sides) {
    const wall = halfWidth * side;
    const x = (offset: number) => wall + side * offset;
    const turn = (side * Math.PI) / 2;
    s.block(x(0.179), clubZ, 0.38, halfDepth * 2);
    s.contact(wall, clubZ, 2.88, 16);
    s.box(s.stone, x(0.18), 0.29, clubZ, 0.365, 0.58, 14.42);
    s.box(gold, x(0.188), 0.611, clubZ, 0.38, 0.043, 14.27);
    for (let floor = 0; floor < 3; floor++) {
      const y = 0.12 + floor * storey;
      for (let i = -2; i <= 2; i++) {
        const z = clubZ + 2.74 * i;
        s.box(paper, x(0.148), y + 2, z, 0.065, 2.52, 2.49);
        for (let j = -4; j <= 4; j++) s.box(s.timber, x(0.21), y + 2, z + j * 0.264, 0.09, 2.57, 0.045);
        for (let j = -3; j <= 3; j++) s.box(s.timber, x(0.21), y + 2 + j * 0.387, z, 0.11, 0.052, 2.53);
        if (floor === 1 && Math.abs(i) === 1) banner(x(1.23), y + 2, z, i * side, turn);
      }
      s.box(scarlet, x(0.197), y + 3.56, clubZ, 0.39, 0.34, 14.65);
      s.box(gold, x(0.19), y + 3.383, clubZ, 0.405, 0.051, 14.64);
      s.box(s.red, x(0.223), y + 0.702, clubZ, 0.216, 0.133, 14);
      for (let i = 0; i < 6; i++) {
        const z = clubZ + (i - 2.5) * 2.74;
        s.cylinder(scarlet, x(0.215), y + 2, z, 0.158, 3.98);
        for (const v of [0.601, 3.24]) s.cylinder(gold, x(0.215), y + v, z, 0.194, 0.079);
        s.box(s.red, x(0.379), y + 3.66, z, 0.907, 0.217, 0.525);
      }
      if (floor !== 1) {
        crest(x(0.345), y + 2, clubZ, 1.065, turn);
        for (const dir of sides) {
          const z = clubZ + dir * 4.11;
          pendant(x(0.74), y + 2.66, z, 0.896);
          s.cylinder(s.iron, x(0.74), y + 3.364, z, 0.026, 0.437);
          if (!floor) s.lamp(x(0.899), y + 2.51, z, 0xff642f);
        }
      }
    }
  }

  // Small cantilevers at the corners carry the deep eaves.
  for (const side of sides)
    for (const level of [0, 1, 2]) {
      const y = 3.775 + level * storey;
      const reach = 1.94 - 0.41 * level;
      for (const u of [1.6, 4.8, 8]) {
        const x = u * side;
        s.box(s.red, x, y + 0.13, front + reach * 0.5, 0.255, 0.216, reach + 0.11);
        s.box(gold, x, y + 0.125, front + reach + 0.058, 0.194, 0.131, 0.033);
        s.box(scarlet, x, y, front + 0.469, 0.683, 0.165, 0.438);
        for (const sign of sides)
          s.box(s.red, x + 0.362 * sign, y + 0.078, front + 0.439, 0.5, 0.112, 0.288, sign * 0.57);
      }
      const corner = side * (halfWidth + 0.287);
      s.box(s.red, corner, y + 0.035, front, 0.656, 0.211, 0.594);
      s.box(gold, corner, y + 0.168, front, 0.694, 0.052, 0.645);
    }

  // The two projecting galleries step back under the upper eaves.
  for (const floor of [1, 2]) {
    const y = 0.12 + floor * storey;
    const reach = floor === 1 ? 1.51 : 1.14;
    const outer = halfWidth + reach;
    const railing = (turn: number, depth: number, span: number, count: number) => {
      const nx = Math.sin(turn),
        nz = Math.cos(turn);
      const pos = (u: number) => [depth * nx + u * nz, clubZ + depth * nz - u * nx] as const;
      const bar = (mat: T.Material, h: number, t: number, width: number) => {
        const [a, b] = pos(0);
        s.box(mat, a, y + h, b, span * 2, t, width, 0, turn);
      };
      const [x, z] = pos(0);
      const width = turn === 0 ? span * 2 : (span - reach) * 2;
      s.box(
        s.red,
        x - nx * reach * 0.5,
        y + 0.246,
        z - nz * reach * 0.5,
        width,
        0.162,
        reach + 0.049,
        0,
        turn,
      );
      bar(s.red, 0.34, 0.168, 0.34);
      bar(gold, 0.43, 0.034, 0.35);
      bar(scarlet, 0.64, 0.063, 0.08);
      bar(scarlet, 0.997, 0.112, 0.14);
      bar(gold, 1.064, 0.028, 0.157);
      for (let j = -count; j <= count; j++) {
        const [a, b] = pos((j * span) / count);
        const main = j % 4 === 0;
        const size = main ? 0.135 : 0.064;
        s.box(scarlet, a, y + 0.72, b, size, main ? 0.918 : 0.629, size);
        if (main) {
          s.box(s.red, a - nx * 0.384, y + 0.116, b - nz * 0.384, 0.29, 0.144, 1.07, 0, turn);
          s.cylinder(gold, a, y + 1.207, b, 0.111, 0.108, 0.073, 8);
          s.add(new T.SphereGeometry(0.076, 8, 6), gold, a, y + 1.29, b);
        }
      }
    };
    railing(0, halfDepth + reach, outer, 24);
    for (const side of sides) {
      railing((side * Math.PI) / 2, outer, halfDepth + reach, 20);
      const z = front + 0.838;
      pendant(side * 7.935, y + 2.734, z, 0.931);
      s.cylinder(s.iron, side * 7.935, y + 3.523, z, 0.023, 0.522);
    }
  }
}
