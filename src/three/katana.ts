import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Site, paint } from './build';
import { hallX, hallZ } from './layout';

const guard = -0.86;
const length = 2.74;
const tilt = 0.105;
const gauge = 0.74;
const supports = [-0.6, 0.84];
const curve = (u: number) => 1.756 + 0.37 * u - 0.43 * u * u;
const spine = (u: number) => curve(u) - 0.085 * gauge;
const breadth = (u: number) =>
  gauge * (0.177 - 0.056 * u) * (1 - Math.pow(Math.max(0, (u - 0.889) / 0.111), 1.85));

// A single cutting edge curves down to the spine at the tip. The recessed
// channel and the changing bevel angles catch different lights as you move.
function blade() {
  const finish = paint(2048, (c, n) => {
    c.canvas.height = 160;
    const g = c.createLinearGradient(0, 0, 0, 160);
    for (const [i, color] of [
      '#ffffff',
      '#e0d5c1',
      '#828287',
      '#4c5058',
      '#4a5460',
      '#939ea8',
      '#242931',
      '#ced2d5',
      '#3f4650',
    ].entries())
      g.addColorStop(i / 8, color);
    c.fillStyle = g;
    c.fillRect(0, 0, n, 160);
    for (let k = 0; k < 18; k++) {
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const wave =
          4 * Math.sin(i * 0.045) +
          2 * Math.sin(i * 0.091) +
          1.5 * Math.sin(i * 0.14) +
          Math.sin(i * 0.27);
        c.lineTo(i, 42 + k * 2.1 + wave * (1 - k * 0.047) + 2 * Math.cos(i * 0.018 + k * 0.38));
      }
      c.strokeStyle = k === 0 ? '#fff8df' : k % 2 ? '#34446354' : '#ffffff60';
      c.lineWidth = k === 0 ? 4 : 1;
      c.stroke();
    }
    for (let i = 0; i < 160; i++) {
      c.fillStyle = 'rgba(20,28,49,' + (0.031 + 0.027 * Math.sin(i * 17)) + ')';
      c.fillRect(0, i, n, 1);
    }
  });
  finish.anisotropy = 8;
  const steel = new T.MeshStandardMaterial({
    map: finish,
    metalness: 0.73,
    roughness: 0.37,
    emissiveMap: finish,
    emissive: 0x6e7b87,
    side: T.DoubleSide,
  });
  const geo = new T.BufferGeometry();
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const profile = [
    [0, 0],
    [0, 0.013],
    [0.1, 0.023],
    [0.16, 0.014],
    [0.24, 0.014],
    [0.3, 0.026],
    [0.51, 0.024],
    [0.93, 0.006],
    [1, 0],
  ];
  for (const face of [-1, 1]) {
    for (let i = 0; i <= 88; i++) {
      const u = i / 88;
      const thickness = 1 - 0.29 * u - 0.71 * Math.pow(u, 22);
      for (const [k, [v, depth]] of profile.entries()) {
        const j = vertices.length / 3;
        vertices.push(guard + length * u, spine(u) + v * breadth(u), face * depth * thickness * gauge);
        uv.push(u, v);
        if (i && k) {
          const a = j - profile.length;
          if (face > 0) indices.push(a - 1, j - 1, j, a - 1, j, a);
          else indices.push(a - 1, j, j - 1, a - 1, a, j);
        }
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, steel };
}

type Mount = (geo: T.BufferGeometry, m: T.Material, x?: number, y?: number, z?: number) => void;
function grip(s: Site, mount: Mount) {
  const gilding = s.metal(0xe7b86b, 0.6, 0.33);
  gilding.emissive.setHex(0x60431d);
  const angle = Math.atan(0.37 / length);
  const fit = (geo: T.BufferGeometry, m: T.Material, x: number) => {
    mount(geo.translate(x, 0, 0).scale(0.9, gauge, gauge).rotateZ(angle), m, guard, curve(0));
  };
  const ring = (x: number, r: number, d: number, m: T.Material) => {
    fit(new T.CylinderGeometry(r, r, d, 48).rotateZ(Math.PI / 2), m, x);
  };
  // Brass-rimmed iron tsuba, collar and pommel.
  ring(0, 0.193, 0.035, gilding);
  ring(0, 0.183, 0.044, s.iron);
  for (const side of [-1, 1]) {
    for (const r of [0.099, 0.157])
      fit(new T.TorusGeometry(r, 0.004, 5, 48).rotateY(Math.PI / 2), gilding, side * 0.022);
  }
  fit(new RoundedBoxGeometry(0.115, 0.184, 0.067, 2, 0.009), gilding, 0.078);
  ring(-0.046, 0.109, 0.05, gilding);
  ring(-0.553, 0.093, 0.98, s.iron);
  ring(-1.029, 0.102, 0.016, gilding);
  ring(-1.067, 0.107, 0.06, s.iron);
  ring(-1.099, 0.083, 0.011, gilding);
  ring(-1.106, 0.066, 0.009, s.iron);
  const braid = paint(256, (c, n) => {
    c.fillStyle = '#fff6e7';
    c.fillRect(0, 0, n, n);
    for (let row = 0; row < n; row += 8) {
      for (let col = -8; col < n; col += 16) {
        c.fillStyle = '#a9876760';
        c.beginPath();
        c.moveTo(col, row);
        c.lineTo(col + 8, row + 6);
        c.lineTo(col + 16, row);
        c.lineTo(col + 8, row + 9);
        c.fill();
      }
    }
    const shade = c.createLinearGradient(0, 0, n, 0);
    shade.addColorStop(0, '#421d0899');
    shade.addColorStop(0.12, '#61361800');
    shade.addColorStop(0.88, '#61361800');
    shade.addColorStop(1, '#421d0899');
    c.fillStyle = shade;
    c.fillRect(0, 0, n, n);
  });
  braid.wrapT = T.RepeatWrapping;
  braid.anisotropy = 4;
  const silk = new T.MeshStandardMaterial({ map: braid, roughness: 0.83 });
  // Each raised strand crosses its partner on the side of the grip, leaving
  // a row of diamond openings onto the darker core.
  for (let i = 0; i < 10; i++) {
    const center = -0.118 - i * 0.096;
    for (const dir of [-1, 1]) {
      const wrap = new T.PlaneGeometry(1, 1, 8, 48);
      const { position, uv } = wrap.attributes;
      for (let j = 0; j < position.count; j++) {
        const t = uv.getY(j) * Math.PI * 2;
        const w = uv.getX(j) - 0.5;
        const a = Math.sin(t);
        const radius = 0.105 + 0.007 * (1 - 4 * w * w) + dir * 0.007 * Math.cos(t);
        position.setXYZ(
          j,
          dir * 0.046 * a + w * (0.057 - 0.007 * Math.abs(a)),
          Math.sin(t) * radius,
          Math.cos(t) * radius * 0.96,
        );
        uv.setXY(j, uv.getX(j), uv.getY(j) * 6);
      }
      wrap.computeVertexNormals();
      fit(wrap, silk, center);
    }
    fit(new T.SphereGeometry(0.016, 10, 8).scale(0.8, 1.7, 1).translate(0.048, 0, 0.09), gilding, center);
  }
}

function rack(s: Site, mount: Mount) {
  const wood = s.lacquer(new T.Color(6.0, 10.5, 9.2));
  wood.normalScale.set(0.65, 0.65);
  function cut(shape: T.Shape, depth: number, x: number, y: number, vertical = false) {
    const g = new T.ExtrudeGeometry(shape, {
      depth: depth - 0.016,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 3,
      curveSegments: 10,
    });
    g.translate(0, 0, -(depth - 0.016) / 2);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const a = position.getX(i),
        b = position.getY(i),
        d = position.getZ(i);
      uv.setXY(i, (vertical ? a : b) + d, vertical ? b : a);
    }
    mount(g.rotateY(Math.PI / 2), wood, x, y);
  }
  const sole = new T.Shape();
  sole.moveTo(-0.36, 0);
  sole.lineTo(-0.36, 0.062);
  sole.quadraticCurveTo(-0.36, 0.133, -0.25, 0.133);
  sole.lineTo(0.25, 0.133);
  sole.quadraticCurveTo(0.36, 0.133, 0.36, 0.062);
  sole.lineTo(0.36, 0);
  sole.lineTo(0.197, 0);
  sole.quadraticCurveTo(0.16, 0.046, 0.108, 0.046);
  sole.lineTo(-0.108, 0.046);
  sole.quadraticCurveTo(-0.16, 0.046, -0.197, 0);
  sole.closePath();
  for (const x of supports) {
    cut(sole, 0.186, x, 1.04);
    const rest = spine((x - guard) / length) - 1.163;
    const arm = new T.Shape();
    arm.moveTo(-0.148, 0);
    arm.lineTo(0.148, 0);
    arm.bezierCurveTo(0.093, 0.19, 0.119, rest - 0.08, 0.167, rest + 0.072);
    arm.bezierCurveTo(0.17, rest + 0.146, 0.081, rest + 0.148, 0.055, rest + 0.06);
    arm.bezierCurveTo(0.044, rest - 0.019, -0.044, rest - 0.019, -0.055, rest + 0.06);
    arm.bezierCurveTo(-0.081, rest + 0.148, -0.17, rest + 0.146, -0.167, rest + 0.072);
    arm.bezierCurveTo(-0.119, rest - 0.08, -0.093, 0.19, -0.148, 0);
    cut(arm, 0.097, x, 1.163, true);
  }
  mount(new RoundedBoxGeometry(1.69, 0.233, 0.09, 2, 0.012), wood, 0.12, 1.345);
}

function panel(s: Site, x: number, z: number) {
  const sign = paint(1536, (c, n) => {
    c.canvas.height = 940;
    const g = c.createLinearGradient(0, 0, 0, 940);
    g.addColorStop(0, '#0c1421');
    g.addColorStop(0.57, '#1d3042');
    g.addColorStop(1, '#0d1621');
    c.fillStyle = g;
    c.fillRect(0, 0, n, 940);
    c.strokeStyle = '#af905b';
    c.lineWidth = 3;
    c.strokeRect(20, 20, n - 40, 900);
    c.strokeStyle = '#806536';
    c.lineWidth = 1;
    c.strokeRect(30, 30, n - 60, 880);
    const lettering = c.createLinearGradient(0, 148, 0, 219);
    lettering.addColorStop(0, '#fff4cd');
    lettering.addColorStop(1, '#dcb071');
    c.fillStyle = lettering;
    c.font = 'small-caps 86px Georgia, serif';
    c.textAlign = 'center';
    const title = 'Sword of Coding Samurai';
    c.letterSpacing = (n * 0.815 - c.measureText(title).width) / title.length + 'px';
    c.fillText(title, n / 2, 216, n - 148);
    c.fillStyle = '#c69e62';
    c.fillRect(202, 272, 520, 2);
    c.fillRect(n - 722, 272, 520, 2);
    c.translate(n / 2, 273);
    c.rotate(Math.PI / 4);
    c.strokeStyle = '#dabb82';
    c.lineWidth = 2;
    c.strokeRect(-13, -13, 26, 26);
    c.fillRect(-6, -6, 12, 12);
  });
  s.box(s.timber, x, 1.974, z, 4.12, 2.576, 0.1);
  s.add(new T.PlaneGeometry(4, 2.448), new T.MeshBasicMaterial({ map: sign }), x, 1.974, z + 0.054);
}

export function katana(s: Site) {
  const x = -hallX,
    z = hallZ - 3.035;
  const mount: Mount = (geo, m, a = 0, b = 0, c = 0) => {
    s.add(geo.translate(a, b, c).rotateY(tilt), m, x, 0, z);
  };
  panel(s, x, hallZ - 3.66);
  s.block(x, z, 3.54, 1.38);
  s.contact(x, z, 5, 2.2, 0.125);
  const walnut = s.lacquer(new T.Color(2.3, 2.55, 2.4));
  s.box(walnut, x, 0.495, z, 3.37, 0.74, 1.095);
  s.box(s.iron, x, 0.218, z, 3.48, 0.168, 1.17);
  s.box(s.brass, x, 0.816, z, 3.52, 0.028, 1.205);
  s.box(s.iron, x, 0.862, z, 3.57, 0.078, 1.235);
  s.add(new RoundedBoxGeometry(3.74, 0.132, 1.315, 3, 0.023), walnut, x, 0.966, z);
  const { geo, steel } = blade();
  mount(geo, steel);
  grip(s, mount);
  rack(s, mount);
  for (const a of supports) s.contact(x + a * Math.cos(tilt), z - a * Math.sin(tilt), 0.655, 1.18, 1.034);
  s.lamp(x + 1.68, 3.42, z + 0.96, 0xffda9d);
}
