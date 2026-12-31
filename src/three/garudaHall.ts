import * as T from 'three';
import { Site, paint } from './build';
import { exterior } from './garudaExterior';
import { lantern } from './gate';
import { hallX, hallZ } from './layout';

const tau = Math.PI * 2;
const sides = [-1, 1];
export const garudaWidth = 10.9;
// Shared with the walk controller. Coordinates mark the face of each exhibit.
export const exhibits = [
  { x: hallX - 3.56, z: hallZ - 1.35, y: 1.84, radius: 1.19, panel: 'builders', label: 'Core Builders' },
  { x: hallX + 3.56, z: hallZ - 1.35, y: 1.84, radius: 1.19, panel: 'voyagers', label: 'Voyagers' },
] as const;

function panel(
  s: Site,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, h: number) => void,
) {
  const map = paint(1024, (c, n) => {
    c.canvas.height = Math.round((n * h) / w);
    draw(c, c.canvas.height);
  });
  map.anisotropy = 8;
  s.box(s.brass, x, y, z - 0.054, w + 0.06, h + 0.06, 0.1);
  s.add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z);
}

function lettering(c: CanvasRenderingContext2D, text: string, y: number, font: string, color = '#ffe3a9') {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 512, y, 961);
}

function stars(c: CanvasRenderingContext2D, h: number) {
  const g = c.createRadialGradient(512, h * 0.45, 0, 512, h * 0.45, 810);
  g.addColorStop(0, '#14494b');
  g.addColorStop(1, '#031317');
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, h);
  for (let i = 1; i <= 550; i++) {
    c.fillStyle = i % 8 ? '#ffe9ba65' : '#fff5bc';
    c.fillRect((i * 382.4) % 1024, (Math.sin(59 * i) * 0.5 + 0.5) * h, (i % 3) + 1, (i % 3) + 1);
  }
  c.strokeStyle = '#f6c98777';
  c.lineWidth = 2;
  c.strokeRect(15, 15, 994, h - 30);
}

function dial(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = '#f7ce84a6';
  for (const size of [1, 0.975, 0.91, 0.55, 0.32]) {
    c.beginPath();
    c.arc(0, 0, r * size, 0, tau);
    c.stroke();
  }
  for (let i = 0; i < 120; i++) {
    c.rotate(tau / 120);
    c.fillStyle = '#f7ce84';
    c.fillRect(-1, r * 0.915, 2, r * (i % 5 ? 0.022 : 0.054));
  }
  for (let i = 0; i < 3; i++) {
    c.rotate(tau / 3);
    c.beginPath();
    c.ellipse(0, 0, 0.31 * r, 0.85 * r, 0, 0, tau);
    c.stroke();
    c.beginPath();
    c.arc(0, r * 0.85, 7, 0, tau);
    c.fill();
  }
  c.restore();
}

// A brass armillary with a fixed meridian and three independently geared orbits.
function orrery(s: Site, x: number, z: number) {
  const y = 2.08;
  const gold = s.metal(0xf3b45b, 0.53, 0.27);
  gold.emissive.set(0x482408);
  const jade = s.metal(0x146566, 0.32, 0.32);
  const warm = new T.MeshBasicMaterial({ color: new T.Color(2.7, 1.45, 0.42) });
  const ring = (r: number, t: number, mat: T.Material, at: number, tilt = 0) => {
    s.add(new T.TorusGeometry(r, t, 8, 108).rotateX(tilt), mat, x, at, z);
  };
  s.block(x, z, 2.46, 2.46);
  s.block(x, z + 1.55, 2.18, 0.21);
  s.contact(x, z, 5.7, 5.7, 0.132);
  for (const radius of [1.39, 1.45, 1.9, 1.925]) ring(radius, 0.01, gold, 0.139, tau / 4);
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72;
    s.box(
      gold,
      x + Math.sin(a) * 1.54,
      0.138,
      z + Math.cos(a) * 1.54,
      0.017,
      0.012,
      i % 6 ? 0.075 : 0.195,
      0,
      a,
    );
  }
  for (const [r, h, bottom, top, m] of [
    [1.22, 0.13, 0.125, 1.18, s.stone],
    [1.18, 0.045, 0.25, 1.18, gold],
    [1.13, 0.085, 0.29, 1.07, s.iron],
    [1.03, 0.46, 0.375, 0.93, jade],
    [1.08, 0.035, 0.805, 1.08, warm],
    [1.15, 0.089, 0.84, 1.2, s.iron],
    [1.21, 0.038, 0.93, 1.21, gold],
    [1.18, 0.077, 0.968, 1.15, s.iron],
    [0.51, 0.21, 1.045, 0.28, gold],
    [0.29, 0.15, 1.255, 0.29, s.iron],
    [0.15, 0.48, 1.4, 0.08, gold],
  ] as const)
    s.cylinder(m, x, bottom + h / 2, z, r, h, top, 64);
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52;
    s.box(
      i % 4 ? s.iron : gold,
      x + Math.sin(a) * 1.03,
      0.592,
      z + Math.cos(a) * 1.03,
      0.057,
      0.424,
      0.07,
      0,
      a,
    );
  }
  for (const r of [0.57, 0.88, 0.98, 1.1]) ring(r, 0.012, gold, 1.05, tau / 4);
  ring(1.135, 0.047, gold, y);
  ring(1.215, 0.012, gold, y);
  ring(1.21, 0.026, gold, y, tau * 0.209);
  ring(1.18, 0.009, warm, y, tau * 0.209);
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72;
    s.box(gold, x + Math.cos(a) * 1.17, y + Math.sin(a) * 1.17, z, 0.074, i % 6 ? 0.012 : 0.036, 0.02, a);
  }
  for (const side of sides) {
    s.cylinder(s.iron, x + side * 1.073, 1.505, z, 0.062, 0.964, 0.047);
    s.add(new T.SphereGeometry(0.091, 16, 12), gold, x + side * 1.13, y, z);
  }
  // Low gallery rail protects the drive and keeps the orbits visible up close.
  for (const sign of sides) {
    s.cylinder(s.iron, x + sign * 1.09, 0.32, z + 1.55, 0.049, 0.4);
    s.cylinder(gold, x + sign * 1.09, 0.153, z + 1.55, 0.093, 0.055);
  }
  s.box(gold, x, 0.51, z + 1.55, 2.24, 0.047, 0.056);
  for (let i = -5; i <= 5; i++) s.box(s.iron, x + i * 0.181, 0.51, z + 1.55, 0.046, 0.066, 0.074);
  const sun = paint(256, (c, n) => {
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, '#fff4cd');
    g.addColorStop(0.52, '#ffc759');
    g.addColorStop(1, '#df5419');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 800; i++) {
      c.fillStyle = '#fff5a535';
      c.fillRect((i * 31.7) % 256, 128 + Math.sin(i * 11) * 128, 27, 1);
    }
  });
  s.add(
    new T.SphereGeometry(0.316, 48, 32),
    new T.MeshBasicMaterial({ map: sun, color: new T.Color(3, 2, 1.4) }),
    x,
    y,
    z,
  );
  s.glow(x, y, z + 0.19, 2.25, '#ffab39', 0.52);
  s.lamp(x, y + 1.54, z + 1.2, 0xffcb8a);
  const planets = [0x5fefe4, 0xf47842, 0x71b4fd].map((color, i) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.set([0.47, -0.39, 1.06][i], 0, [-0.72, 0.46, -0.34][i]);
    const r = 0.53 + i * 0.235;
    g.add(new T.Mesh(new T.TorusGeometry(r, 0.014, 6, 86), gold));
    const arm = new T.Group();
    const enamel = s.metal(color, 0.24, 0.24);
    enamel.emissive.set(color).multiplyScalar(0.36);
    const sphere = new T.Mesh(new T.SphereGeometry([0.081, 0.107, 0.154][i], 24, 16), enamel);
    sphere.position.x = r;
    arm.add(sphere);
    if (i === 2)
      sphere.add(new T.Mesh(new T.TorusGeometry(0.225, 0.015, 8, 48).rotateX(1.3).rotateZ(0.65), gold));
    g.add(arm);
    s.scene.add(g);
    return arm;
  });
  s.updates.push((t) =>
    planets.forEach((arm, i) => (arm.rotation.z = 0.58 + i * 2.52 + t * [0.63, 0.37, 0.19][i])),
  );
}

// The two work bays carry different schematics and a common parts cabinet.
function bay(s: Site, side: number, wood: T.Material, accent: T.Material) {
  const build = side < 0;
  const { x, z } = exhibits[build ? 0 : 1];
  s.block(x, z - 0.34, 2.5, 1.28);
  s.contact(x, z, 4.25, 2.6, 0.135);
  s.box(s.iron, x, 1.59, z - 0.55, 2.56, 2.95, 0.19);
  for (let i = -10; i <= 10; i++) s.box(wood, x + i * 0.12, 1.67, z - 0.435, 0.076, 3, 0.08);
  panel(s, x, 2.07, z - 0.34, 2.2, 1.82, (c, h) => {
    if (build) stars(c, h);
    else {
      c.fillStyle = '#431914';
      c.fillRect(0, 0, 1024, h);
      c.strokeStyle = '#ffa2656b';
      c.lineWidth = 3;
      c.strokeRect(15, 15, 994, h - 30);
      for (let i = 0; i < 16; i++) {
        c.beginPath();
        c.arc(512, 575, 175 + i * 14, 0, tau);
        c.stroke();
      }
      c.fillStyle = '#431914';
      c.fillRect(26, 30, 970, 219);
    }
    lettering(c, build ? '01   /   TEAM PROJECTS' : '02   /   GUIDED SESSIONS', 81, 'bold 37px monospace');
    lettering(c, build ? 'CORE BUILDERS' : 'VOYAGERS', 183, 'bold 102px sans-serif', '#ffefd1');
    c.save();
    c.translate(512, 485);
    c.strokeStyle = build ? '#86e5d0' : '#ffcf84';
    c.lineWidth = 7;
    if (build) {
      // Three connected blocks share the same edges.
      for (const [u, v] of [
        [0, -95],
        [-86, 54],
        [86, 54],
      ]) {
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const angle = (tau * k) / 6;
          c.lineTo(u + 100 * Math.sin(angle), v + 100 * Math.cos(angle));
        }
        c.closePath();
        c.fillStyle = '#103f42';
        c.fill();
        c.stroke();
        for (let j = 0; j < 3; j++) {
          c.moveTo(u, v);
          c.lineTo(u + 100 * Math.sin((j * tau) / 3), v + 100 * Math.cos((j * tau) / 3));
        }
        c.stroke();
      }
    } else {
      // Eight-point compass rose.
      c.beginPath();
      c.arc(0, 0, 158, 0, tau);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8);
        const tip = i % 2 ? 113 : 196;
        c.beginPath();
        c.moveTo(-30, -32);
        c.lineTo(0, -tip);
        c.lineTo(30, -32);
        c.closePath();
        c.fillStyle = '#f8d69b';
        c.fill();
        c.beginPath();
        c.moveTo(0, -32);
        c.lineTo(0, -tip);
        c.lineTo(30, -32);
        c.fillStyle = '#ad5f32';
        c.fill();
      }
      c.beginPath();
      c.arc(0, 0, 29, 0, tau);
      c.fillStyle = '#ffe1ab';
      c.fill();
    }
    c.restore();
    c.fillStyle = build ? '#103a3a' : '#391611';
    c.fillRect(20, h - 121, 984, 100);
    lettering(c, build ? 'BUILD   /   COMPETE' : 'LEARN   /   PRACTICE', h - 70, 'bold 42px monospace');
  });
  s.box(wood, x, 0.611, z, 2.44, 0.956, 0.94);
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 3; j++) {
      s.box(s.iron, x + i * 0.773, 0.351 + j * 0.282, z + 0.48, 0.75, 0.248, 0.044);
      s.box(s.brass, x + i * 0.773, 0.392 + j * 0.282, z + 0.52, 0.224, 0.024, 0.051);
    }
  s.box(s.brass, x, 1.062, z, 2.58, 0.03, 1.16);
  s.box(wood, x, 1.128, z, 2.62, 0.109, 1.17);
  s.box(accent, x, 1.078, z + 0.585, 2.38, 0.021, 0.014);
  for (let i = 0; i < 3; i++) {
    const a = x + side * (0.64 + i * 0.2);
    s.cylinder(s.ivory, a, 1.233, z + 0.15, 0.053, 0.54, 0.053, 16, Math.PI / 2);
    s.cylinder(s.brass, a, 1.233, z + 0.15, 0.057, 0.049, 0.057, 16, Math.PI / 2);
  }
  s.box(s.iron, x - side * 0.44, 1.213, z + 0.19, 0.83, 0.062, 0.48);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 12; j++)
      s.box(
        j === 11 ? accent : s.tile,
        x - side * 0.44 + (j - 5.5) * 0.063,
        1.254,
        z + 0.047 + i * 0.07,
        0.053,
        0.019,
        0.054,
      );
  s.box(s.brass, x, 3.172, z - 0.22, 2.64, 0.071, 0.61);
  s.box(s.light, x, 3.113, z, 2.23, 0.042, 0.078);
  s.lamp(x, 2.93, z + 0.47, build ? 0x8ae6df : 0xffad6a);
}

export function garudaHall(s: Site, x: number, z: number, paper: T.Material) {
  const wood = s.lacquer(new T.Color(1.37, 1.17, 1.06));
  const jade = s.lacquer(new T.Color(0.2, 2.6, 2.55));
  const mint = new T.MeshBasicMaterial({ color: new T.Color(0.47, 2.4, 1.94) });
  const amber = new T.MeshBasicMaterial({ color: new T.Color(3, 1.29, 0.31) });
  const crest = new Image();
  const w = garudaWidth,
    d = 8.5;
  for (let j = 0; j < 32; j++)
    s.box(wood, x, 0.06, z + ((j + 0.5) / 32 - 0.5) * d, w, 0.12, d / 32 - 0.006);
  s.box(s.iron, x, 4.92, z, w, 0.19, d);
  s.box(jade, x, 2.46, z - d / 2, w, 4.91, 0.17);
  for (let i = -3; i <= 3; i++) {
    s.box(wood, x, 4.63, z + i * 1.33, 11.86, 0.33, 0.23);
    for (const side of sides) s.box(s.brass, x + side * 5.85, 4.63, z + i * 1.33, 0.23, 0.358, 0.268);
  }
  // A celestial chart across the end wall, framed in vertical cedar fins.
  panel(s, x, 2.51, z - 4.11, 6.16, 4.28, (c, h) => {
    stars(c, h);
    dial(c, 512, 352, 322);
    for (const sign of sides) {
      dial(c, 512 + sign * 380, 139, 76);
      dial(c, 512 + sign * 405, 320, 45);
    }
    for (let j = 0; j < 22; j++) {
      c.beginPath();
      c.strokeStyle = '#76ccb577';
      for (let i = 0; i < 1024; i += 4)
        c.lineTo(i, 505 + j * 9 + Math.cos(i * 0.013) * 38 + Math.sin(i * 0.021 + j * 0.12) * 28);
      c.stroke();
    }
  });
  const banner = paint(384, (c, n) => {
    c.canvas.height = 1024;
    c.fillStyle = '#082d32';
    c.fillRect(0, 0, n, 1024);
    c.strokeStyle = '#ddac58';
    c.lineWidth = 4;
    for (const off of [9, 21]) c.strokeRect(off, off, n - 2 * off, 1024 - 2 * off);
    for (let i = 0; i < 8; i++)
      for (let j = -1; j <= 5; j++) {
        c.strokeStyle = '#fbdc834a';
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          c.arc(j * 84 + (i % 2) * 42, 755 + i * 37, 40 - k * 8, Math.PI, tau);
          c.stroke();
        }
      }
    for (const u of [1, 2, 3]) {
      c.fillStyle = '#e0b977';
      c.fillRect(n / 2 + 16 * (u - 2), 40, 3, u === 2 ? 220 : 168);
    }
    crest.onload = () => {
      c.drawImage(crest, 31, 303, 322, 322);
      banner.needsUpdate = true;
    };
  });
  const medallion = paint(1024, (c, n) => {
    stars(c, n);
    dial(c, 512, 512, 474);
    crest.addEventListener('load', () => {
      c.drawImage(crest, 112, 112, 800, 800);
      medallion.needsUpdate = true;
    });
  });
  crest.src = '/garuda.svg';
  exterior(s, x, z, w, d, { wood, jade, paper, medallion: new T.MeshBasicMaterial({ map: medallion }) });
  const silk = new T.MeshBasicMaterial({ map: banner, side: T.DoubleSide });
  for (const side of sides) {
    const a = x + (side * w) / 2;
    s.box(s.iron, a, 2.52, z, 0.2, 5, d);
    for (let i = -2; i <= 2; i++) {
      const b = z + i * 1.65;
      s.box(jade, a - side * 0.12, 2.36, b, 0.18, 4.6, 1.58);
      s.box(s.paper, a - side * 0.23, 2.72, b, 0.065, 2.56, 1.28);
      for (let j = -3; j <= 3; j++) s.box(wood, a - side * 0.3, 2.72, b + j * 0.18, 0.14, 2.59, 0.041);
      for (let j = -2; j <= 2; j++) s.box(wood, a - side * 0.31, 2.72 + j * 0.55, b, 0.13, 0.05, 1.39);
      s.box(s.brass, a - side * 0.34, 1.47, b, 0.11, 0.078, 1.42);
    }
    for (let i = 0; i < 16; i++) {
      const xx = x + side * (3.22 + i * 0.14);
      s.box(wood, xx, 2.4, z - 4, 0.082, 4.8, 0.19);
      if (i % 5 === 0) s.box(amber, xx + 0.06, 2.48, z - 3.98, 0.022, 3.9, 0.05);
    }
    for (const u of [3.09, 5.32]) {
      const xx = x + side * u;
      s.block(xx, z + 4, 0.36, 0.36);
      s.box(jade, xx, 2.41, z + 4, 0.39, 4.81, 0.4);
      for (const h of [0.38, 4.07, 4.54]) {
        s.box(s.iron, xx, h, z + 4, 0.57, 0.4, 0.57);
        for (const k of [-1, 1]) s.box(s.brass, xx, h + 0.19 * k, z + 4, 0.58, 0.038, 0.58);
      }
    }
    for (let i = 0; i < 13; i++)
      s.box(wood, x + side * (3.33 + i * 0.146), 2.51, z + 4, 0.077, 4.55, 0.15);
    const flag = x + side * 4.19;
    s.add(new T.PlaneGeometry(1.28, 3.41), silk, flag, 2.47, z + 4.25);
    for (const k of sides) s.box(s.brass, flag, 2.47 + k * 1.71, z + 4.25, 1.49, 0.064, 0.088);
    for (const u of [-2.67, 0.74, 4.37]) {
      const xx = x + side * 2.66;
      lantern(s, xx, 3.67, z + u, 0.72);
      s.cylinder(s.iron, xx, 4.31, z + u, 0.018, 0.85);
    }
    s.block(flag, z + 4, 1.86, 0.27);
    s.box(s.brass, x + side * 1.68, 0.126, z + 3.04, 0.044, 0.018, 2.4);
    bay(s, side, wood, side < 0 ? mint : amber);
  }
  s.contact(x, z + 4.15, 13.45, 2.2);
  s.box(s.brass, x, 0.109, z + 4.23, w, 0.036, 0.07);
  s.box(jade, x, 4.54, z + 4.14, 12.18, 0.6, 0.41);
  s.box(s.brass, x, 4.23, z + 4.14, 11.82, 0.059, 0.45);
  s.box(s.iron, x, 4.53, z + 4.42, 4.67, 0.99, 0.27);
  panel(s, x, 4.53, z + 4.574, 4.49, 0.848, (c, h) => {
    stars(c, h);
    lettering(c, 'G A R U D A', h * 0.5, 'bold 123px serif');
  });
  orrery(s, x, z - 0.35);
}
