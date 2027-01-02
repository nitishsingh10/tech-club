import { weave } from './finishes';
import { rugs } from './floors';
import { projects, projector } from './projector';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Room } from './clubhouse';
import { clubZ } from './layout';
import { DOMAINS } from '../data/clubData';

function cushion(
  r: Room,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  r.s.add(new RoundedBoxGeometry(w, h, d, 2, 0.056), m, x, r.y + y, clubZ + z);
}
function plant(r: Room, x: number, z: number) {
  const { s } = r;
  r.block(x, z, 0.61, 0.61);
  r.cyl(s.stone, x, 0.33, z, 0.29, 0.66, 0.403);
  r.cyl(s.brass, x, 0.63, z, 0.413, 0.042);
  r.cyl(s.iron, x, 0.66, z, 0.37, 0.03);
  const leaf = new T.MeshStandardMaterial({ color: 0x487454, roughness: 0.54, side: T.DoubleSide });
  for (let j = 0; j < 26; j++) {
    const a = j * 2.4,
      l = 0.59 + 0.39 * Math.cos(j * 1.8),
      h = 0.79 + 0.55 * Math.sin(j * 1.22);
    const g = new T.PlaneGeometry(1, 1, 2, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + 0.5,
        u = p.getX(i);
      p.setXYZ(
        i,
        u * 0.24 * Math.sin(v * Math.PI),
        v * h + 0.35 * Math.sin(v * 3.1) - 0.12 * Math.abs(u),
        l * v * v,
      );
    }
    g.computeVertexNormals();
    g.rotateY(a);
    s.add(g, leaf, x, r.y + 0.62, clubZ + z);
  }
}
function carpet(r: Room, color: number) {
  const [w, d] = rugs[r.level];
  const fabric = weave(r.level);
  const rug = new T.MeshStandardMaterial({
    map: fabric,
    bumpMap: fabric,
    bumpScale: 0.003,
    color,
    roughness: 1,
  });
  r.box(rug, 0, 0.007, 0, w, 0.012, d);
  for (const k of [-1, 1])
    for (const inset of [0.08, 0.16]) {
      r.box(r.s.brass, k * (w / 2 - inset), 0.014, 0, 0.018, 0.002, d - 0.12);
      r.box(r.s.brass, 0, 0.014, k * (d / 2 - inset), w - 0.12, 0.002, 0.018);
    }
}
function backdrop(r: Room, title: string, caption: string) {
  const { s } = r;
  r.box(s.iron, 0, 1.87, -6.66, 8.18, 3.74, 0.25);
  for (let j = -31; j <= 31; j++) r.box(r.wood, j * 0.129, 1.86, -6.49, 0.087, 3.71, 0.104);
  r.box(s.brass, 0, r.level === 2 ? 2.75 : 2.5, -6.39, 6.99, 1.73, 0.07);
  r.art(0, r.level === 2 ? 2.75 : 2.5, -6.347, 6.93, 1.68, 0, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#31241e');
    g.addColorStop(0.48, '#121619');
    g.addColorStop(1, '#242522');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = r.accent;
    c.font = 'bold 27px monospace';
    c.fillText(caption, w / 2, r.level === 2 ? 213 : 71);
    c.fillStyle = '#ffefd7';
    c.font = 'bold 102px serif';
    c.fillText(title, w / 2, r.level === 2 ? 142 : 186, w * 0.9);
  });
  r.box(s.light, 0, 3.54, -6.23, 7.34, 0.036, 0.035);
  r.block(0, -6.56, 8.08, 0.52);
}
function team(r: Room) {
  const { s } = r;
  backdrop(r, 'Team Lounge', 'P W   I O I     /     T E C H   C L U B');
  carpet(r, 0xb83b23);
  const leather = new T.MeshStandardMaterial({
    color: 0x6c3422,
    roughness: 0.53,
    normalMap: s.map('dark_rock_02-normal'),
    normalScale: new T.Vector2(0.12, 0.12),
  });
  // Shared oak table with brass rails, leather seating and open notebooks.
  r.block(0, 0, 4.86, 3.16);
  cushion(r, r.wood, 0, 0.83, 0, 4.95, 0.145, 1.88);
  for (const k of [-1, 1]) {
    r.box(s.brass, 0, 0.747, k * 0.89, 4.74, 0.027, 0.023);
    r.box(s.iron, k * 1.86, 0.403, 0, 0.19, 0.754, 1.43);
    for (const x of [-1.64, 0, 1.64]) {
      const z = k * 1.27;
      r.cyl(s.iron, x, 0.25, z, 0.063, 0.47);
      r.cyl(s.brass, x, 0.052, z, 0.29, 0.048);
      cushion(r, leather, x, 0.5, z, 0.69, 0.13, 0.64);
      cushion(r, leather, x, 0.815, z + k * 0.3, 0.69, 0.68, 0.107);
      r.box(s.iron, x, 0.94, k * 0.461, 0.64, 0.043, 0.38);
      r.box(s.iron, x, 1.145, k * 0.282, 0.64, 0.416, 0.033);
      r.box(s.brass, x, 1.145, k * 0.263, 0.095, 0.049, 0.005);
      r.art(x, 1.145, k * 0.301, 0.599, 0.382, k === 1 ? 0 : Math.PI, (c, w, h) => {
        c.fillStyle = '#111e2a';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#305461';
        c.fillRect(0, 0, w, 31);
        c.fillStyle = '#80e6f1';
        c.font = 'bold 21px monospace';
        c.fillText('PW IOI   /   ' + (x === 0 ? 'TEAM' : 'WORKSPACE'), 22, 22);
        for (let j = 0; j < 13; j++) {
          c.fillStyle = ['#b5dbfa', '#ffb280', '#71b5af'][j % 3];
          c.fillRect(27 + (j % 4) * 24, 59 + 19 * j, 104 + 88 * Math.sin(j * 9 + x), 7);
          c.fillStyle = '#384957';
          c.fillRect(356, 58 + j * 19, 120, 9);
        }
      });
      for (let j = 0; j < 5; j++) r.box(s.tile, x, 0.966, k * (0.338 + j * 0.042), 0.566, 0.01, 0.034);
      s.contact(x, clubZ + z, 1.4, 1.3, r.y + 0.02);
      r.box(s.brass, x + 0.48, 0.941, k * 0.58, 0.02, 0.012, 0.245, 0.19);
      r.box(s.ivory, x + 0.48, 0.919, k * 0.58, 0.238, 0.031, 0.347, 0.19);
      r.cyl(s.ivory, x - 0.52, 0.986, k * 0.65, 0.082, 0.164);
      r.cyl(s.iron, x - 0.52, 1.07, k * 0.65, 0.073, 0.004);
      s.add(new T.TorusGeometry(0.055, 0.012, 6, 20), s.ivory, x - 0.6, r.y + 0.989, clubZ + k * 0.65);
      for (let row = 0; row < 6; row++)
        r.box(s.timber, x + 0.44, 0.936, k * 0.58 + (row - 2.5) * 0.033, 0.09, 0.001, 0.003, 0.19);
    }
    r.lamp(k * 1.5, 0);
    r.lamp(k * 2.84, -4.74);
    plant(r, k * 3.42, -5.42);
  }
  // One notice for each of the four groups that meet here.
  DOMAINS.forEach((d, j) => {
    const x = -2.55 + j * 1.7;
    r.art(x, 1.1, -6.37, 1.57, 0.76, 0, (c, w, h) => {
      c.fillStyle = '#291715';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = r.accent;
      c.font = 'bold 51px monospace';
      c.fillText(d.code, w / 2, 69);
      c.fillStyle = '#fff4d9';
      c.font = 'bold 42px sans-serif';
      c.fillText(d.name, w / 2, 139, w * 0.92);
      c.font = '29px sans-serif';
      c.fillText(d.ritual.split(' — ')[0], w / 2, 197, w * 0.93);
    });
  });
  // Library alcove with paneled shelves and a padded bench.
  r.block(-6.39, 0, 2.52, 6);
  const spines = [0x385154, 0xc27642, 0xb39b73, 0x642721, 0x162534].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  for (let j = 0; j < 5; j++) {
    r.box(r.wood, -7.21, 0.54 + j * 0.603, 0, 0.84, 0.069, 6.1);
    for (let i = 0; i < 42; i++) {
      const h = 0.31 + 0.17 * Math.abs(Math.sin(i * 13 + j)),
        z = -2.91 + i * 0.14;
      r.box(spines[(i * 3 + j * 2) % 5], -7.1, 0.573 + j * 0.603 + h / 2, z, 0.43, h, 0.125);
      r.box(s.brass, -6.88, 0.69 + j * 0.603, z, 0.014, 0.021, 0.105);
    }
  }
  for (const z of [-3.03, 0, 3.03]) r.box(r.wood, -7.2, 1.77, z, 0.9, 3.54, 0.084);
  cushion(r, leather, -5.75, 0.41, 0, 1.14, 0.6, 4.35);
  cushion(r, leather, -6.23, 0.89, 0, 0.23, 0.73, 4.41);
  for (const k of [-1, 1]) r.lamp(-5.91, k * 2.1);
}

function lab(r: Room) {
  const { s } = r;
  backdrop(r, 'Project Lab', '0 2    /    S A N C T U A R Y   S Y S T E M S');
  carpet(r, 0x294378);
  r.block(0, 0, 3.08, 2.61);
  r.cyl(s.iron, 0, 0.445, 0, 1.48, 0.85, 1.38, 12);
  r.cyl(s.brass, 0, 0.878, 0, 1.51, 0.06, 1.51, 12);
  r.cyl(s.tile, 0, 0.935, 0, 1.51, 0.073, 1.51, 12);
  const cyan = new T.MeshBasicMaterial({ color: new T.Color(0.15, 1.45, 2.75) });
  for (const radius of [1.06, 1.28, 1.45])
    s.add(new T.TorusGeometry(radius, 0.011, 6, 64).rotateX(Math.PI / 2), cyan, 0, r.y + 0.982, clubZ);
  const model = new T.Group();
  for (const size of [1.2, 0.82, 0.46]) {
    const mesh = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(size, size, size)),
      new T.LineBasicMaterial({ color: size === 0.82 ? 0xffbd64 : 0x65faff }),
    );
    model.add(mesh);
  }
  s.scene.add(model);
  r.sign(0, 0.56, 1.486, 1.53, 0.282, 'INTERACTIVE    /    03');
  s.updates.push((t) => {
    model.position.set(0, r.y + 2.03 + 0.078 * Math.sin(t * 1.9), clubZ);
    model.rotation.set(0.53, t * 0.45, 0.32);
    model.children[1].rotation.x = t * 0.8;
  });
  s.glow(0, r.y + 2.02, clubZ, 2.7, '#32aeff', 0.32);
  s.lamp(0, r.y + 1.65, clubZ, 0x28baff);
  // Diagrams for the three working systems in this site.
  projector(r, model);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 2.52;
    r.block(x, 5.66, 2.36, 1.05);
    r.box(s.tile, x, 0.88, 5.66, 2.44, 0.14, 1.11);
    for (const k of [-1, 1]) r.box(r.wood, x + k * 1.06, 0.43, 5.66, 0.104, 0.86, 1.06);
    r.box(s.iron, x, 1.25, 5.96, 0.14, 0.61, 0.09);
    r.box(s.iron, x, 1.83, 5.87, 2.23, 1.39, 0.124);
    r.box(s.iron, x, 1, 5.36, 0.78, 0.047, 0.25);
    for (let j = 0; j < 5; j++) r.box(cyan, x, 1.028, 5.276 + j * 0.04, 0.665, 0.006, 0.005);
    r.art(x, 1.83, 5.8, 2.115, 1.275, Math.PI, (c, w, h) => {
      c.fillStyle = '#051629';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#193647';
      c.lineWidth = 1;
      for (let j = 0; j < 28; j++) {
        c.strokeRect(j * 20, 0, 20, h);
        c.strokeRect(0, j * 20, w, 20);
      }
      c.fillStyle = '#97f5ff';
      c.font = 'bold 21px monospace';
      c.fillText('0' + (i + 1) + '   /   ' + projects[i].toUpperCase(), 19, 39);
      c.lineWidth = 3;
      c.strokeStyle = '#61dfff';
      if (i === 0) {
        for (let j = 0; j < 7; j++)
          for (let k = 0; k < 4; k++) c.strokeRect(78 + j * 54, 80 + 49 * k, 32, 28);
        c.strokeStyle = '#ffb641';
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(95, 242);
        c.lineTo(202, 242);
        c.lineTo(202, 94);
        c.lineTo(418, 94);
        c.stroke();
      } else if (i === 1) {
        for (let j = 0; j < 9; j++) {
          c.beginPath();
          c.ellipse(256, 177, 21 + j * 21, 10 + j * 11, 0, 0, Math.PI * 2);
          c.stroke();
        }
      } else
        for (const sign of [-1, 1]) {
          for (let j = 0; j < 16; j++) {
            c.beginPath();
            c.moveTo(256, 220);
            c.lineTo(256 + sign * 123, 114);
            c.lineTo(256 + sign * (113 + 94 * Math.cos(j * 0.1)), 93 + j * 10);
            c.stroke();
          }
        }
    });
    r.lamp(x, 4.41, true);
  }
  for (const k of [-1, 1]) r.lamp(k * 2.58, -3.15, true);
  r.sign(0, 1.04, -6.35, 4.48, 0.47, '←   ACHIEVEMENTS      /      TEAM   →');
}
function gallery(r: Room) {
  // One inscription on the cedar wall, opposite the stair landing.
  r.art(0, 1.98, -6.68, 7.48, 1.52, 0, (ctx, w, h) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe3a6';
    ctx.font = 'italic 94px Georgia,serif';
    ctx.fillText('A lot to be achieved', w / 2, h / 2, w * 0.94);
  });
}

export function furnish(r: Room) {
  if (r.level === 0) team(r);
  else if (r.level === 1) lab(r);
  else gallery(r);
}
