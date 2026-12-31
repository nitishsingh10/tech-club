import * as T from 'three';
import { Site, paint } from './build';
import { lantern } from './gate';

// Indigo cloth with a woven wave border. The same sword crest faces the path and the garden.
function standard() {
  const map = paint(512, (c, n) => {
    c.canvas.height = 1280;
    const dye = c.createLinearGradient(0, 0, 0, 1280);
    dye.addColorStop(0, '#05132f');
    dye.addColorStop(0.52, '#123b78');
    dye.addColorStop(1, '#061531');
    c.fillStyle = dye;
    c.fillRect(0, 0, n, 1280);
    for (let y = 0; y < 7; y++) {
      for (let x = -1; x < 7; x++) {
        c.lineWidth = 3;
        c.fillStyle = '#081e48';
        c.strokeStyle = '#558cc2';
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.arc(96 * x + (y % 2) * 48, 994 + 44 * y, 46 - i * 9, Math.PI, 2 * Math.PI);
          c.fill();
          c.stroke();
        }
      }
    }
    c.strokeStyle = '#d5ab63';
    for (const inset of [15, 29]) {
      c.lineWidth = inset === 15 ? 6 : 2;
      c.strokeRect(inset, inset, n - 2 * inset, 1280 - 2 * inset);
    }
    c.translate(256, 535);
    for (const r of [183, 195]) {
      c.lineWidth = r === 183 ? 8 : 3;
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.stroke();
    }
    c.fillStyle = '#efce88';
    for (const y of [-377, -306, 300]) {
      c.save();
      c.translate(0, y);
      c.rotate(Math.PI / 4);
      c.fillRect(-17, -17, 34, 34);
      c.restore();
    }
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.rotate(0.71);
      c.fillStyle = '#071a37';
      c.strokeStyle = '#071a37';
      c.lineWidth = 11;
      const blade = new Path2D('M-12 86 Q-14 -48 7 -171 L24 -205 Q8 -98 11 86 Z');
      c.stroke(blade);
      c.fillStyle = '#dcf5ff';
      c.fill(blade);
      c.fillStyle = '#78aedb';
      c.fill(new Path2D('M-12 86 Q-14 -48 7 -171 L24 -205 Q0 -83 0 86 Z'));
      c.fillStyle = '#f6cf83';
      c.fillRect(-13, 82, 26, 16);
      c.fillRect(-34, 96, 68, 10);
      c.fillRect(-11, 108, 22, 94);
      c.fillStyle = '#0a2453';
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(0, 118 + i * 17);
        c.rotate(Math.PI / 4);
        c.fillRect(-6, -6, 12, 12);
        c.restore();
      }
      c.restore();
    }
    c.resetTransform();
    for (let u = 0; u < n; u++) {
      c.fillStyle =
        'rgba(0,5,22,' +
        (0.15 + 0.08 * Math.cos(u * 0.047) + 0.06 * Math.sin(u * 0.083) + 0.04 * (u % 2)) +
        ')';
      c.fillRect(u, 0, 1, 1280);
    }
  });
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}

function moonPanel() {
  const map = paint(1024, (c, n) => {
    const glow = c.createRadialGradient(512, 500, 220, 512, 500, 650);
    glow.addColorStop(0, '#4da7e4');
    glow.addColorStop(0.61, '#133e7b');
    glow.addColorStop(1, '#050f22');
    c.fillStyle = glow;
    c.fillRect(0, 0, n, n);
    c.beginPath();
    c.arc(512, 500, 344, 0, 2 * Math.PI);
    const moon = c.createLinearGradient(0, 160, 0, 850);
    moon.addColorStop(0, '#e1f8ff');
    moon.addColorStop(1, '#4897dd');
    c.fillStyle = moon;
    c.fill();
    c.strokeStyle = '#a1daff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(512, 500, 359, 0, 2 * Math.PI);
    c.stroke();
    // Bands of mist and the scalloped outline of the sea.
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side === 1 ? 0 : n, side === 1 ? 0 : 110);
      c.scale(side, 1);
      c.lineCap = 'round';
      for (const [x, y, width, line] of [
        [0, 300, 193, 13],
        [63, 321, 206, 8],
        [0, 343, 154, 12],
        [0, 550, 262, 8],
        [42, 526, 149, 17],
      ]) {
        c.lineWidth = line;
        c.strokeStyle = '#87caff99';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + width, y);
        c.stroke();
      }
      c.restore();
    }
    for (let i = 0; i < 21; i++) {
      c.beginPath();
      for (let u = 0; u <= n; u += 3)
        c.lineTo(
          u,
          802 + i * 13 + 54 * Math.sin(u * 0.009 + i * 0.1) + 25 * Math.cos(u * 0.023 - i * 0.15),
        );
      c.strokeStyle = i % 6 === 0 ? '#e6bb72' : '#74c3ff99';
      c.lineWidth = 2;
      c.stroke();
    }
    for (let i = 0; i < n; i += 4) {
      c.fillStyle = '#0717381a';
      c.fillRect(i, 0, 1, n);
      c.fillRect(0, i, n, 1);
    }
    c.strokeStyle = '#b7975a';
    c.lineWidth = 4;
    c.strokeRect(13, 13, 998, 998);
  });
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, color: new T.Color(1, 1.25, 1.9) });
}

type Mount = (
  geometry: T.BufferGeometry,
  material: T.Material,
  u: number,
  y: number,
  depth: number,
) => void;

// Layered relief in the plane of the wall. The projecting brow and gilded crest
// catch the light independently of the backlit moon.
function kabuto(mount: Mount, shell: T.Material, gold: T.Material, steel: T.Material) {
  function plate(
    material: T.Material,
    depth: number,
    draw: (path: T.Shape) => void,
    mirror = 1,
    bevel = 0.012,
  ) {
    const path = new T.Shape();
    draw(path);
    path.closePath();
    const relief = new T.ExtrudeGeometry(path, {
      depth: 0.025,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 12,
    });
    if (mirror < 0) relief.rotateY(Math.PI).translate(0, 0, 0.025);
    mount(relief, material, 0, 2.41, depth);
  }
  function pin(u: number, v: number, z: number, r: number) {
    mount(new T.SphereGeometry(r, 8, 6), gold, u, 2.41 + v, z);
  }
  // Lacquered bowl and its radial ribs.
  plate(shell, 0.244, (p) => {
    p.moveTo(-0.79, -0.04);
    p.bezierCurveTo(-0.77, 1.05, 0.77, 1.05, 0.79, -0.04);
  });
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.18;
    plate(
      steel,
      0.275,
      (p) => {
        p.moveTo(x, -0.012);
        p.quadraticCurveTo(x, 0.54, x * 0.32, 0.707);
        p.quadraticCurveTo(x + 0.045, 0.53, x + 0.036, -0.012);
      },
      1,
      0.004,
    );
  }
  pin(0, 0.751, 0.29, 0.073);
  for (const side of [-1, 1]) {
    // Flared neck plates, spaced rivets and turned-back ear guards.
    for (let i = 0; i < 4; i++) {
      const bottom = -0.31 - i * 0.16;
      const edge = 0.938 + i * 0.091;
      plate(
        shell,
        0.266 - i * 0.024,
        (p) => {
          p.moveTo(0.39, bottom + 0.22);
          p.lineTo(edge - 0.16, bottom + 0.35);
          p.lineTo(edge, bottom + 0.11);
          p.quadraticCurveTo(edge - 0.31, bottom - 0.078, 0.39, bottom - 0.052);
        },
        side,
      );
      plate(
        i === 3 ? gold : steel,
        0.297 - i * 0.024,
        (p) => {
          p.moveTo(0.42, bottom - 0.03);
          p.quadraticCurveTo(edge - 0.3, bottom - 0.036, edge, bottom + 0.14);
          p.quadraticCurveTo(edge - 0.3, bottom - 0.087, 0.42, bottom - 0.061);
        },
        side,
        0.004,
      );
      for (let j = 0; j < 5; j++) {
        const u = side * (0.485 + j * 0.098 + i * 0.072);
        const v = bottom + 0.031 + j * j * 0.005;
        pin(u, v, 0.309 - i * 0.024, 0.017);
        if (i > 0) {
          mount(
            new T.BoxGeometry(0.023, 0.133, 0.016).rotateZ(side * 0.43),
            steel,
            u - side * 0.036,
            2.41 + v + 0.075,
            0.31 - i * 0.024,
          );
        }
      }
    }
    plate(
      gold,
      0.301,
      (p) => {
        p.moveTo(0.48, 0.01);
        p.lineTo(0.93, 0.13);
        p.quadraticCurveTo(0.894, -0.143, 1.07, -0.276);
        p.quadraticCurveTo(0.81, -0.36, 0.585, -0.245);
      },
      side,
    );
    plate(
      shell,
      0.336,
      (p) => {
        p.moveTo(0.54, -0.01);
        p.lineTo(0.884, 0.075);
        p.quadraticCurveTo(0.86, -0.144, 0.981, -0.253);
        p.quadraticCurveTo(0.79, -0.302, 0.615, -0.212);
      },
      side,
    );
    pin(0.763 * side, -0.119, 0.374, 0.048);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      pin(0.763 * side + Math.cos(a) * 0.071, -0.119 + Math.sin(a) * 0.071, 0.373, 0.017);
    }
  }
  plate(shell, 0.315, (p) => {
    p.moveTo(-0.52, -0.08);
    p.lineTo(-0.403, -0.73);
    p.lineTo(0, -0.99);
    p.lineTo(0.403, -0.73);
    p.lineTo(0.52, -0.08);
  });
  for (const side of [-1, 1]) {
    plate(
      steel,
      0.351,
      (p) => {
        p.moveTo(0.035, -0.47);
        p.lineTo(0.19, -0.388);
        p.lineTo(0.485, -0.299);
        p.lineTo(0.369, -0.644);
        p.lineTo(0.155, -0.768);
        p.lineTo(0.084, -0.642);
        p.lineTo(0.246, -0.581);
        p.lineTo(0.318, -0.462);
      },
      side,
    );
    plate(
      gold,
      0.346,
      (p) => {
        p.moveTo(0.083, -0.331);
        p.lineTo(0.412, -0.166);
        p.lineTo(0.342, -0.295);
        p.lineTo(0.165, -0.366);
      },
      side,
      0.005,
    );
    plate(
      steel,
      0.369,
      (p) => {
        p.moveTo(0.012, -0.31);
        p.lineTo(0.118, -0.52);
        p.lineTo(0.012, -0.574);
      },
      side,
      0.006,
    );
  }
  for (let j = 0; j < 3; j++) {
    const half = 0.183 - 0.036 * j;
    const y = -0.697 - 0.087 * j;
    plate(
      steel,
      0.357,
      (p) => {
        p.moveTo(-half, y);
        p.quadraticCurveTo(0, y - 0.06, half, y);
        p.quadraticCurveTo(0, y - 0.145, -half, y);
      },
      1,
      0.006,
    );
  }
  plate(steel, 0.35, (p) => {
    p.moveTo(-0.729, 0.081);
    p.quadraticCurveTo(0, 0.24, 0.729, 0.081);
    p.lineTo(0.55, -0.1);
    p.lineTo(0, -0.273);
    p.lineTo(-0.55, -0.1);
  });
  // A sweeping crescent maedate and a diamond-shaped boss.
  // Vary the section from a narrow polished lip to the spine, then roll it
  // back behind the crest. This keeps the highlight moving as the player turns.
  const profile = [
    [0, 0],
    [0.018, 0.018],
    [0.08, 0.02],
    [0.095, 0.012],
    [0.48, 0.079],
    [0.9, 0.018],
    [0.97, 0.021],
    [1, 0],
    [0.97, -0.021],
    [0.03, -0.021],
    [0, 0],
  ];
  const crest = new T.PlaneGeometry(1, 1, 64, profile.length - 1);
  const vertices = crest.attributes.position;
  for (let i = 0; i <= 64; i++) {
    const t = (i - 32) / 32;
    const tip = Math.abs(t);
    const base = 1.17 - 1.27 * Math.sqrt(Math.max(0, 1 - t * t));
    const height = 0.435 * (1 - tip ** 2) + 0.46 * (Math.sqrt(Math.max(0, 1 - t * t)) - (1 - t * t));
    profile.forEach(([fraction, depth], j) => {
      vertices.setXYZ(
        j * 65 + i,
        t * 1.215,
        base + height * (1 - fraction),
        depth * (1 - tip ** 4) - 0.103 * t * t,
      );
    });
  }
  crest.computeVertexNormals();
  mount(crest, gold, 0, 2.41, 0.422);
  plate(gold, 0.502, (p) => {
    p.moveTo(0, 0.395);
    p.lineTo(0.219, 0.136);
    p.lineTo(0, -0.13);
    p.lineTo(-0.219, 0.136);
  });
  mount(new T.BoxGeometry(0.164, 0.164, 0.041).rotateZ(Math.PI / 4), shell, 0, 2.55, 0.549);
  pin(0, 0.14, 0.575, 0.044);
}

export function dojoExterior(s: Site, x: number, z: number, w: number, d: number, paper: T.Material) {
  const silk = standard();
  const moon = moonPanel();
  const gold = s.metal(0xffca6b, 0.74, 0.29);
  gold.emissive.set(0x824715);
  const shell = s.metal(0x0f2243, 0.49, 0.28);
  shell.emissive.set(0x050e20);
  const steel = s.metal(0x83b1db, 0.7, 0.35);
  steel.emissive.set(0x163562);

  function elevation(angle: number, width: number, offset: number, sideWall: boolean) {
    const nx = Math.sin(angle),
      nz = Math.cos(angle);
    const at = (u: number, depth: number) =>
      [x + u * nz + (offset + depth) * nx, z - u * nx + (offset + depth) * nz] as const;
    const mount: Mount = (g, m, u, y, depth) => {
      const [a, b] = at(u, depth);
      s.add(g.rotateY(angle), m, a, y, b);
    };
    const bar = (m: T.Material, u: number, y: number, depth: number, l: number, h: number, t: number) => {
      mount(new T.BoxGeometry(l, h, t), m, u, y, depth);
    };
    const light = (u: number) => {
      const [a, b] = at(u, 0.84);
      s.cylinder(s.iron, a, 4.09, b, 0.022, 0.71);
      lantern(s, a, 3.46, b, 0.68, true);
      bar(s.indigo, u, 4.43, 0.46, 0.4, 0.2, 1.08);
      bar(s.brass, u, 4.43, 1.01, 0.31, 0.13, 0.027);
    };
    const front = angle === 0;
    if (!front) {
      const [a, b] = at(0, 0.096);
      s.block(a, b, sideWall ? 0.54 : width, sideWall ? width : 0.54);
      s.contact(a, b, sideWall ? 2.4 : width + 2, sideWall ? width + 2 : 2.4);
      // Butt the stone courses together at the corners.
      const base = (material: T.Material, y: number, depth: number, h: number, t: number) =>
        bar(material, 0, y, depth, width + 2 * depth + (sideWall ? t : -t), h, t);
      base(s.stone, 0.19, 0.13, 0.38, 0.34);
      base(s.tile, 0.401, 0.155, 0.065, 0.377);
      bar(s.indigo, 0, 0.697, 0.146, width, 0.53, 0.14);
      bar(s.brass, 0, 0.94, 0.23, width + 0.1, 0.027, 0.14);
      bar(s.indigo, 0, 1.035, 0.207, width + 0.12, 0.147, 0.2);
      bar(s.indigo, 0, 4.081, 0.172, width + 0.34, 0.244, 0.254);
      bar(s.brass, 0, 3.956, 0.21, width + 0.36, 0.036, 0.215);
      for (const sign of [-1, 1]) {
        const post = sign * (sideWall ? 1.67 : 2.5);
        light(post);
        for (let i = 0; i < 3; i++) {
          const y = 0.54 + i * 0.14;
          bar(shell, (sign * width) / 4, y, 0.233, width / 2 - 0.12, 0.112, 0.062);
        }
      }
    }
    if (sideWall) {
      // Keep the original paper facing the room. Separate illuminated panels
      // outside frame the raised armour, even at a grazing angle.
      bar(s.indigo, 0, 2.51, 0.143, 3.35, 3.09, 0.066);
      mount(new T.PlaneGeometry(3.12, 2.88), moon, 0, 2.519, 0.183);
      kabuto(mount, shell, gold, steel);
      const [cx, cz] = at(0, 0.5);
      s.block(cx, cz, 0.16, 2.6);
      for (const sign of [-1, 1]) {
        const post = sign * 1.67;
        bar(s.indigo, post, 2.35, 0.221, 0.196, 3.86, 0.235);
        for (const y of [0.713, 3.791]) {
          bar(s.iron, post, y, 0.23, 0.264, 0.305, 0.262);
          bar(s.brass, post, y + 0.155, 0.23, 0.286, 0.035, 0.282);
        }
        const mid = sign * 2.78;
        bar(paper, mid, 2.52, 0.131, 2.08, 2.89, 0.037);
        for (let i = -4; i <= 4; i++)
          bar(s.indigo, mid + i * 0.21, 2.52, 0.18, i === 0 ? 0.076 : 0.037, 2.89, 0.07);
        for (let i = -3; i <= 3; i++) bar(s.indigo, mid, 2.52 + i * 0.38, 0.186, 2.1, 0.044, 0.087);
        for (const y of [1.48, 3.56])
          for (let i = -2; i < 3; i++) {
            mount(
              new T.BoxGeometry(0.19, 0.19, 0.035).rotateZ(Math.PI / 4),
              s.iron,
              mid + i * 0.42,
              y,
              0.248,
            );
            mount(
              new T.BoxGeometry(0.095, 0.095, 0.04).rotateZ(Math.PI / 4),
              s.brass,
              mid + i * 0.42,
              y,
              0.257,
            );
          }
      }
    } else {
      for (const sign of [-1, 1]) {
        const u = sign * (front ? 3.75 : 1.25);
        const h = front ? 3.17 : 2.69;
        const y = front ? 2.386 : 2.525;
        mount(new T.PlaneGeometry(h * 0.4, h), silk, u, y, 0.335);
        for (const k of [-1, 1]) {
          bar(s.brass, u, y + (k * h) / 2, 0.335, h * 0.4 + 0.21, 0.058, 0.075);
          if (k === 1)
            for (const v of [-1, 1]) {
              bar(s.iron, u + v * 0.435, 4.148, 0.335, 0.052, 0.49, 0.052);
            }
        }
        if (front) {
          // A dark slatted screen gives the hanging fabric a physical backing.
          for (let j = -6; j <= 6; j++) bar(s.indigo, u + j * 0.159, 2.17, 0.021, 0.077, 4.16, 0.127);
          bar(s.indigo, u, 0.369, 0.049, 2.09, 0.508, 0.248);
          bar(s.brass, u, 0.613, 0.05, 2.1, 0.037, 0.278);
          const [a, b] = at(u, 0.045);
          s.block(a, b, 2.08, 0.25);
        }
      }
    }
  }
  elevation(Math.PI / 2, d, w / 2, true);
  elevation(-Math.PI / 2, d, w / 2, true);
  elevation(Math.PI, w, d / 2, false);
  elevation(0, w, d / 2, false);
}
