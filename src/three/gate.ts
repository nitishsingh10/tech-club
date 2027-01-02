import { clubZ, fireZ } from './layout';
import * as T from 'three';
import { Site } from './build';

export const bridgeHeight = (z: number) =>
  z < -4 && z > -16 ? 0.88 * Math.sin((Math.PI * (-z - 4)) / 12) : 0;

export function lantern(s: Site, x: number, y: number, z: number, k = 1, blue = false) {
  s.cylinder(blue ? s.bluePaper : s.paper, x, y, z, 0.33 * k, 0.82 * k, 0.33 * k, 8);
  for (const side of [-1, 1]) {
    s.cylinder(s.iron, x, y + side * 0.426 * k, z, 0.36 * k, 0.074 * k, 0.36 * k, 8);
    s.cylinder(s.brass, x, y + side * 0.377 * k, z, 0.34 * k, 0.026 * k, 0.34 * k, 8);
    s.cylinder(s.iron, x, y + side * 0.485 * k, z, 0.21 * k, 0.08 * k, 0.21 * k, 8);
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    s.cylinder(
      s.timber,
      x + 0.33 * Math.cos(a) * k,
      y,
      z + 0.33 * Math.sin(a) * k,
      0.021 * k,
      0.83 * k,
      0.021 * k,
      5,
    );
  }
  s.cylinder(s.brass, x, y - 0.61 * k, z, 0.054 * k, 0.21 * k);
  s.cylinder(s.red, x, y - 0.82 * k, z, 0.066 * k, 0.29 * k, 0.03 * k);
  s.glow(x, y, z + 0.31 * k, 3.35 * k, blue ? '#40a6ff' : '#ff812d', 0.32);
  s.lamp(x, y - 0.2 * k, z + 0.14 * k, blue ? 0x328dff : 0xff933c);
}

export function toro(s: Site, x: number, z: number, y = 0, k = 1, blue = false) {
  const layer = (m: T.Material, h: number, w: number, thickness: number) =>
    s.box(m, x, y + h * k, z, w * k, thickness * k, w * k);
  layer(s.stone, 0.11, 0.91, 0.22);
  layer(s.stone, 0.27, 0.67, 0.12);
  s.cylinder(s.stone, x, y + 0.79 * k, z, 0.29 * k, 0.95 * k, 0.19 * k, 8);
  layer(s.stone, 1.24, 0.73, 0.14);
  layer(s.iron, 1.33, 0.58, 0.05);
  layer(blue ? s.bluePaper : s.paper, 1.61, 0.49, 0.55);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      s.box(s.iron, x + i * 0.25 * k, y + 1.61 * k, z + j * 0.25 * k, 0.047 * k, 0.6 * k, 0.047 * k);
      s.box(s.iron, x + i * 0.25 * k, y + 1.61 * k, z + j * 0.083 * k, 0.026 * k, 0.6 * k, 0.018 * k);
      s.box(s.iron, x + i * 0.083 * k, y + 1.61 * k, z + j * 0.25 * k, 0.018 * k, 0.6 * k, 0.026 * k);
    }
  layer(s.iron, 1.62, 0.525, 0.026);
  layer(s.stone, 1.92, 1, 0.12);
  s.add(
    new T.CylinderGeometry(0.19 * k, 0.71 * k, 0.27 * k, 4).rotateY(Math.PI / 4),
    s.stone,
    x,
    y + 2.1 * k,
    z,
  );
  s.cylinder(s.brass, x, y + 2.29 * k, z, 0.104 * k, 0.13 * k, 0.06 * k);
  s.add(new T.SphereGeometry(0.108 * k, 10, 8), s.stone, x, y + 2.41 * k, z);
  s.glow(x, y + 1.61 * k, z + 0.27 * k, 3.9 * k, blue ? '#3eaeff' : '#ff7b29');
  s.lamp(x, y + 1.54 * k, z, blue ? 0x399aff : 0xff913b);
  s.contact(x, z, 2.7 * k, 2.7 * k, y + 0.014);
  s.block(x, z, 0.9 * k, 0.9 * k);
}

export function gate(s: Site) {
  const r = s.red,
    b = s.brass,
    black = s.iron;
  const neon = new T.MeshBasicMaterial({ color: new T.Color(1.95, 0.36, 0.07) });
  for (const side of [-1, 1]) {
    s.box(neon, side * 2.02, 7.813, 0.523, 3.7, 0.028, 0.035);
    s.glow(side * 3.1, 7.83, 0.7, 2.7, '#ff5828', 0.16);
    s.glow(side * 3.6, 1.98, 0.75, 2.55, '#fa4e15', 0.21);
  }
  for (const sign of [-1, 1]) {
    const post = (m: T.Material, y: number, rad: number, h: number, top = rad) => {
      s.cylinder(m, sign * (3.48 - 0.042 * y), y, 0, rad, h, top, 48, sign * 0.042);
    };
    s.cylinder(s.stone, sign * 3.48, 0.16, 0, 0.97, 0.32, 0.9, 12);
    s.cylinder(black, sign * 3.48, 0.35, 0, 0.83, 0.1, 0.79, 32);
    post(r, 4.12, 0.66, 7.55, 0.52);
    post(black, 1.02, 0.708, 1.31, 0.68);
    post(black, 1.69, 0.72, 0.16);
    post(b, 1.77, 0.69, 0.041);
    post(b, 0.51, 0.719, 0.052);
    post(b, 7.33, 0.573, 0.065);
    post(black, 7.48, 0.63, 0.21);
    post(b, 7.61, 0.66, 0.083);
    post(black, 7.78, 0.75, 0.28, 0.84);
    for (let j = 0; j < 18; j++) {
      const a = (j * Math.PI) / 9;
      s.add(
        new T.SphereGeometry(0.046, 7, 5),
        b,
        sign * 3.41 + 0.714 * Math.sin(a),
        1.675,
        0.716 * Math.cos(a),
      );
    }
    for (let j = 0; j < 3; j++) post(s.cord, 5.66 + 0.108 * j, 0.65, 0.103);
    for (let j = 0; j < 18; j++) {
      const x = sign * (3.25 + 0.2 * Math.sin(j * 3.2));
      s.cylinder(
        s.cord,
        x,
        5.29,
        0.64 + 0.055 * Math.cos(j * 1.65),
        0.027,
        0.86 + 0.13 * s.random(),
        0.018,
        5,
        0.1 * Math.sin(j),
      );
    }
    s.contact(sign * 3.48, 0, 5);
    s.block(sign * 3.48, 0, 1.65, 1.65);
    s.box(black, sign * 5.31, 6.3, 0, 0.15, 0.56, 0.54);
    s.box(b, sign * 5.23, 6.3, 0, 0.03, 0.55, 0.52);
    s.box(r, sign * 3.19, 7.77, 0, 1.93, 0.27, 1.05);
    s.cylinder(black, sign * 4.42, 5.65, 0, 0.028, 0.83);
    lantern(s, sign * 4.42, 4.86, 0, 0.94);
  }
  s.box(r, 0, 6.32, 0, 10.52, 0.52, 0.48);
  s.box(b, 0, 6.065, 0.22, 10.4, 0.028, 0.066);
  s.box(r, 0, 7.17, 0, 0.74, 1.36, 0.45);
  // Sweep several cross sections to form the upturned cap and its gilded lip.
  function sweep(m: T.Material, width: number, y: number, h: number, d: number, lift: number) {
    const g = new T.BoxGeometry(width, h, d, 56);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + lift * Math.pow((2 * a.getX(i)) / width, 4));
    g.computeVertexNormals();
    s.add(g, m, 0, y, 0);
  }
  sweep(r, 11.65, 8.02, 0.41, 1.04, 0.43);
  sweep(s.ember, 11.8, 8.24, 0.045, 1.1, 0.47);
  sweep(black, 12.08, 8.33, 0.14, 1.29, 0.51);
  sweep(b, 12.28, 8.415, 0.046, 1.38, 0.55);
  sweep(s.tile, 12.6, 8.59, 0.31, 1.52, 0.63);
  sweep(black, 12.71, 8.76, 0.07, 1.57, 0.67);
  for (let i = -27; i <= 27; i++) {
    const x = i * 0.224;
    s.add(
      new T.CylinderGeometry(0.064, 0.064, 1.59, 8).rotateX(Math.PI / 2),
      black,
      x,
      8.8 + 0.67 * (x / 6.35) ** 4,
      0,
    );
  }
  // Twisted rice-straw rope, folded paper streamers, and a bronze crest.
  const sag = (x: number) => 5.75 - 0.51 * (1 - (x / 3.3) ** 2);
  for (let j = 0; j < 3; j++) {
    const path = Array.from({ length: 220 }, (_, i) => {
      const x = (i / 219 - 0.5) * 6.58;
      const a = x * 14 + (j * Math.PI * 2) / 3;
      return new T.Vector3(x, sag(x) + 0.046 * Math.sin(a), 0.58 + 0.046 * Math.cos(a));
    });
    s.add(new T.TubeGeometry(new T.CatmullRomCurve3(path), 220, 0.056, 6), s.cord, 0, 0, 0);
  }
  for (const x of [-2.48, -1.68, -0.87, 0.87, 1.68, 2.48]) {
    for (let j = 0; j < 4; j++) {
      s.box(
        s.ivory,
        x + (j % 2) * 0.07,
        sag(x) - 0.16 - j * 0.19,
        0.605 + j * 0.028,
        0.19,
        0.31,
        0.013,
        j % 2 ? -0.61 : 0.49,
      );
    }
  }
  s.cylinder(black, 0, 5.51, 0, 0.026, 1.21);
  lantern(s, 0, 4.52, 0, 0.76);
  s.box(b, 0, 7.07, 0.33, 1.04, 1.49, 0.15);
  s.box(black, 0, 7.07, 0.426, 0.94, 1.38, 0.07);
  for (const side of [-1, 1]) s.box(b, side * 0.16, 7, 0.48, 0.055, 0.55, 0.04, side * 0.1);
  s.box(b, 0, 7.27, 0.48, 0.72, 0.073, 0.04);
  s.box(b, 0, 7.12, 0.48, 0.55, 0.05, 0.04);

  for (const side of [-1, 1]) {
    for (const z of [5, 13.7, 17]) toro(s, side * 3.3, z, 0, z === 5 ? 0.84 : 0.76);
    for (const z of [-1, fireZ + 6.6, fireZ - 6.6, clubZ + 8]) toro(s, side * 4, z, 0, 0.83);
    for (const z of [-19, -58]) for (const x of [10, 21]) toro(s, x * side, z, 0, 0.88);
    for (let j = 0; j < 2; j++) {
      const x = side * (2.64 + j * 0.24);
      s.box(j ? s.stone : s.brass, x, 0.013, 7.1, j ? 0.45 : 0.035, 0.025, 22.1);
    }
  }
}

export function bridge(s: Site) {
  for (const side of [-1, 1]) {
    for (const z of [-6.14, -10.14, -14.14]) {
      const y = bridgeHeight(z) + 1.43;
      s.cylinder(s.iron, side * 2.46, y - 0.22, z, 0.17, 0.07);
      s.cylinder(s.paper, side * 2.46, y, z, 0.136, 0.38, 0.136, 8);
      s.cylinder(s.iron, side * 2.46, y + 0.22, z, 0.216, 0.115, 0.089);
      s.glow(side * 2.46, y, z + 0.13, 2.36);
      s.lamps.push(new T.Vector3(side * 2.24, y, z));
    }
  }
  const oak = new T.MeshPhongMaterial({
    map: s.map('wood_table_001'),
    normalMap: s.map('wood_table_001-normal'),
    normalScale: new T.Vector2(0.68, 0.68),
    color: new T.Color(1.6, 1.19, 0.95),
    specular: 0x42404c,
    shininess: 25,
  });
  const boards = new T.MeshPhongMaterial({
    map: s.map('wood_table_001'),
    normalMap: s.map('wood_table_001-normal'),
    normalScale: new T.Vector2(0.85, 0.85),
    color: new T.Color(1.25, 1.38, 1.5),
    specular: 0x444866,
    shininess: 18,
  });
  for (let i = 0; i < 48; i++) {
    const z = -4 - i * 0.25 - 0.125;
    const y = bridgeHeight(z);
    const dy = bridgeHeight(z - 0.125) - bridgeHeight(z + 0.125);
    const g = new T.BoxGeometry(5.35, 0.32, 0.243).rotateX(Math.atan(dy / 0.25));
    const coords = g.attributes.uv;
    for (let j = 0; j < coords.count; j++) {
      const u = coords.getX(j),
        v = coords.getY(j);
      coords.setXY(j, (v + (i % 8)) * 0.125, u * 2.3);
    }
    s.add(g, i % 6 === 0 ? boards : oak, 0, y - 0.16, z);
    s.box(s.timber, 0, y - 0.32, z, 5.22, 0.16, 0.29);
    for (const x of [-1.84, 1.84]) s.cylinder(s.brass, x, y + 0.002, z, 0.027, 0.01, 0.027, 6);
    for (const x of [-2.46, 2.46]) {
      if (i % 2 === 0) s.box(s.red, x, y + 0.47, z, 0.084, 0.84, 0.077);
      if (i % 8 === 0) {
        s.box(s.red, x, y + 0.51, z, 0.231, 1.25, 0.231);
        s.box(s.iron, x, y + 1.17, z, 0.271, 0.14, 0.271);
        s.add(new T.SphereGeometry(0.112, 10, 8), s.brass, x, y + 1.31, z);
      }
      for (const h of [0.12, 0.78, 1.02]) {
        const rail = new T.BoxGeometry(0.173, 0.115, 0.263).rotateX(Math.atan(dy / 0.25));
        s.add(rail, h === 1.02 ? s.iron : s.red, x, y + h, z);
      }
    }
  }
}
