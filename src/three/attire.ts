import * as T from 'three';
import { paint, type Site, batch } from './build';

export function attire(s: Site, index: number, gold: T.Material, accent: T.Material) {
  const lining = new T.MeshPhongMaterial({ color: 0x191820, specular: 0x2b2630, side: T.DoubleSide });
  const leather = new T.MeshPhongMaterial({
    color: 0x382222,
    specular: 0x564036,
    shininess: 27,
    side: T.DoubleSide,
  });
  const silk = paint(256, (ctx) => {
    ctx.fillStyle = '#c6beba';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ffedca';
    ctx.lineWidth = 1;
    for (let i = -1; i < 10; i++)
      for (let j = -1; j < 7; j++) {
        const x = j * 64 + (i % 2) * 32,
          y = i * 32;
        for (let k = 1; k <= 5; k++) {
          ctx.beginPath();
          ctx.arc(x, y, 6 * k, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
      }
  });
  silk.wrapS = silk.wrapT = T.RepeatWrapping;
  silk.repeat.set(4, 3);
  const cloth = new T.MeshPhongMaterial({
    color: [0x932924, 0x1b5d74][index],
    map: silk,
    normalMap: s.map('wood_table_001-normal'),
    normalScale: new T.Vector2(0.15, 0.17),
    specular: 0x231d24,
    side: T.DoubleSide,
  });
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const curve = (m: T.Material, r: number, points: number[][]) =>
    s.add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z]) => V(x, y, z))), 25, r, 7),
      m,
      0,
      0,
      0,
    );
  const oval = (m: T.Material, x: number, y: number, z: number, a: number, b: number, c: number) =>
    s.add(new T.SphereGeometry(1, 20, 13).scale(a, b, c), m, x, y, z);
  // Cross sections of the wrap, with stitched seams and folds that converge at the belt.
  function wrap(m: T.Material, rows: number[][], fold = 0.046, angle = 0, off = 0) {
    const g = new T.PlaneGeometry(1, 1, 64, rows.length - 1);
    const p = g.attributes.position;
    rows.forEach(([y, w, d, z = 0], j) => {
      for (let i = 0; i <= 64; i++) {
        const a = (i * Math.PI) / 32,
          k = 1 + fold * (Math.sin(9 * a + y * 8) + 0.48 * Math.sin(17 * a - y * 12));
        p.setXYZ(
          j * 65 + i,
          Math.sin(a) * w * k,
          y + 0.17 * fold * Math.sin(a * 4 + j),
          z + Math.cos(a) * d * k,
        );
      }
    });
    g.computeVertexNormals();
    const center = rows[0][0];
    g.translate(0, -center, 0).rotateZ(angle).translate(0, center, 0);
    s.add(g, m, off, 0, 0);
  }
  const torso = batch(s, () => {
    wrap(
      cloth,
      [
        [1.437, 0.078, 0.072],
        [1.407, 0.17, 0.078],
        [1.37, 0.211, 0.096],
        [1.308, 0.182, 0.119, 0.015],
        [1.25, 0.164, 0.132, 0.014],
        [1.169, 0.139, 0.104],
        [1.08, 0.147, 0.101],
        [0.991, 0.164, 0.105],
        [0.91, 0.183, 0.122],
        [0.79, 0.205, 0.129],
      ],
      0.049,
    );
    for (const k of [-1, 1]) {
      for (const [width, mat, off] of [
        [0.025, lining, 0],
        [0.0027, gold, 0.022],
      ] as const) {
        const q = k * 0.008 + off * 0.96;
        curve(mat, width, [
          [k * (0.088 + off), 1.42, 0.052],
          [k * (0.066 + off), 1.34, 0.133 + q],
          [k * (0.014 + off), 1.255, 0.161 + q],
          [-k * (0.118 - off), 1.087, 0.085],
        ]);
      }
    }
    wrap(
      leather,
      [
        [1.11, 0.157, 0.121],
        [1.082, 0.158, 0.126],
        [0.982, 0.176, 0.133],
        [0.958, 0.18, 0.139],
      ],
      0.015,
    );
    for (let i = 0; i < 5; i++)
      wrap(
        i === 2 ? gold : lining,
        [
          [1.09 - i * 0.022, 0.169 + i * 0.003, 0.129 + i * 0.003],
          [1.083 - i * 0.022, 0.169 + i * 0.003, 0.129 + i * 0.003],
        ],
        0.012,
      );
    oval(gold, 0, 1.03, 0.14, 0.048, 0.041, 0.015);
    oval(accent, 0, 1.03, 0.152, 0.036, 0.03, 0.008);
    s.add(new T.TorusGeometry(0.023, 0.0025, 6, 25), gold, 0, 1.03, 0.16);
    const skin = new T.MeshStandardMaterial({
      color: [0xad7863, 0x996a54][index],
      roughness: 0.86,
    });
    wrap(skin, [
      [1.57, 0.055, 0.057],
      [1.493, 0.054, 0.052],
      [1.4, 0.089, 0.079],
    ]);
    for (let i = 0; i < 4; i++) {
      const y = 1.504 - i * 0.026;
      wrap(
        i === 0 ? accent : cloth,
        [
          [y, 0.096 + i * 0.013, 0.105 + i * 0.006],
          [y - 0.024, 0.119 + i * 0.014, 0.118 + i * 0.008],
          [y - 0.055, 0.098 + i * 0.013, 0.097 + i * 0.007],
        ],
        0.048,
        (i % 2 ? 1 : -1) * 0.12,
      );
    }
    // Lacquered shoulder guards, joined by braided ties.
    for (const k of [-1, 1]) {
      oval(cloth, k * 0.174, 1.329, 0, 0.092, 0.098, 0.094);
      for (let j = 0; j < 4; j++) {
        const y = 1.399 - j * 0.034,
          x = k * (0.176 + j * 0.016);
        const plate = new T.CylinderGeometry(0.095, 0.112, 0.054, 22, 1, false)
          .scale(0.87, 1, 1.08)
          .rotateZ(k * 0.35);
        s.add(plate, j % 2 ? lining : leather, x, y - 0.032, 0);
        curve(gold, 0.0023, [
          [x - k * 0.074, y - 0.079, 0.041],
          [x, y - 0.056, 0.12],
          [x + k * 0.075, y - 0.031, 0.053],
        ]);
        for (let i = 0; i < 4; i++)
          oval(gold, x + (i - 1.5) * 0.021, y - 0.04 + (i - 1.5) * k * 0.008, 0.113, 0.004, 0.005, 0.004);
      }
    }
  });
  const limbs = [-1, 1].map((k) => {
    const thigh = batch(s, () => {
      wrap(
        lining,
        [
          [0.08, 0.099, 0.12],
          [0, 0.112, 0.13],
          [-0.14, 0.117, 0.118],
          [-0.31, 0.096, 0.093],
          [-0.438, 0.069, 0.079],
        ],
        0.063,
      );
      wrap(
        cloth,
        [
          [0.024, 0.114, 0.14],
          [-0.12, 0.131, 0.15],
          [-0.24, 0.126, 0.132],
          [-0.29, 0.119, 0.128],
        ],
        0.05,
      );
      wrap(
        gold,
        [
          [-0.266, 0.131, 0.143],
          [-0.27, 0.13, 0.142],
        ],
        0.011,
      );
    });
    const shin = batch(s, () => {
      wrap(
        lining,
        [
          [0.06, 0.077, 0.084],
          [-0.04, 0.072, 0.079],
          [-0.128, 0.081, 0.075],
          [-0.23, 0.064, 0.056],
          [-0.37, 0.048, 0.051],
        ],
        0.044,
      );
      oval(leather, 0, -0.007, 0.034, 0.074, 0.087, 0.059);
      for (let i = 0; i < 6; i++) {
        const y = -0.066 - i * 0.047,
          r = 0.082 - 0.005 * i;
        wrap(
          i === 0 || i === 5 ? leather : accent,
          [
            [y, r, r],
            [y - 0.023, r, r],
          ],
          0.012,
        );
      }
    });
    const boot = batch(s, () => {
      oval(leather, 0, 0.01, 0.047, 0.058, 0.052, 0.129);
      oval(lining, 0, -0.016, 0.051, 0.063, 0.025, 0.137);
      oval(leather, 0, 0.061, 0, 0.06, 0.079, 0.069);
    });
    thigh.add(shin);
    shin.add(boot);
    shin.position.y = -0.427;
    boot.position.y = -0.412;
    const arm = batch(s, () => {
      wrap(
        cloth,
        [
          [0.019, 0.084, 0.091],
          [-0.1, 0.093, 0.102],
          [-0.21, 0.097, 0.098],
          [-0.31, 0.08, 0.077],
        ],
        0.067,
      );
    });
    const fore = batch(s, () => {
      wrap(lining, [
        [0.073, 0.069, 0.071],
        [0, 0.074, 0.077],
        [-0.097, 0.064, 0.066],
        [-0.224, 0.045, 0.046],
        [-0.265, 0.04, 0.04],
      ]);
      for (let i = 0; i < 4; i++) {
        const y = -0.043 - i * 0.045,
          r = 0.077 - i * 0.008;
        wrap(
          leather,
          [
            [y, r, r],
            [y - 0.035, r - 0.004, r - 0.004],
          ],
          0.016,
        );
        wrap(
          gold,
          [
            [y, r + 0.002, r + 0.002],
            [y - 0.004, r + 0.002, r + 0.002],
          ],
          0.005,
        );
      }
      oval(leather, 0, -0.286, 0, 0.031, 0.056, 0.043);
      for (let i = 0; i < 4; i++)
        oval(
          leather,
          -k * 0.009,
          -0.349 + Math.abs(i - 1.4) * 0.008,
          0.029 - i * 0.02,
          0.015,
          0.041,
          0.011,
        );
      oval(leather, -k * 0.024, -0.298, 0.037, 0.015, 0.037, 0.018);
    });
    arm.add(fore);
    fore.position.y = -0.292;
    return { k, thigh, shin, boot, arm, fore };
  });
  const model = new T.Group();
  model.add(torso);
  for (const { arm, thigh } of limbs) model.add(arm, thigh);
  return {
    model,
    animate(t: number, phase: number, amount: number, gesture: number) {
      const lift = amount * (-0.012 + 0.016 * Math.cos(2 * phase)) + 0.003 * Math.sin(t * 2 + index);
      torso.position.y = lift;
      torso.rotation.y = 0.09 * amount * Math.sin(phase) + 0.02 * Math.cos(t);
      for (const { k, arm, fore, thigh, shin, boot } of limbs) {
        const stride = k * Math.sin(phase) * amount;
        const bend = Math.max(0, -k * Math.cos(phase)) * amount;
        thigh.position.set(k * 0.096, 0.89 + lift, 0);
        thigh.rotation.x = -0.05 - 0.36 * stride - 0.37 * bend;
        shin.rotation.x = 0.115 + 0.88 * bend;
        boot.rotation.x = -thigh.rotation.x - shin.rotation.x + 0.24 * bend;
        arm.position.set(0.195 * k, 1.336 + lift, 0);
        arm.rotation.z = k * (0.138 + 0.08 * gesture);
        arm.rotation.x = 0.16 + 0.27 * stride;
        fore.rotation.x = -0.39 - 0.11 * amount - (k > 0 ? gesture * 1.12 : gesture * 0.18);
        fore.rotation.z = -k * (0.12 + 0.52 * gesture);
      }
      return lift;
    },
  };
}
