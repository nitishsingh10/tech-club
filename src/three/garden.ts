import { breeze, windField } from './wind';
import * as T from 'three';
import { Site, paint } from './build';

import { beds } from './layout';
import { forest } from './forest';

export function garden(s: Site) {
  const rand = s.random;
  forest(s);
  const rock = (x: number, y: number, z: number, k: number) => {
    const g = new T.IcosahedronGeometry(k, 3);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(a, i);
      const n = 1 + 0.15 * Math.sin(v.x * 3 + v.y) * Math.cos(v.z * 5) - 0.09 * Math.cos(v.y * 6);
      v.multiplyScalar(n);
      a.setXYZ(i, v.x, v.y, v.z);
    }
    g.rotateY(rand() * 6.28).scale(1, 0.7 + rand() * 0.58, 0.74);
    s.add(g, s.rock, x, y, z);
    s.rocks.add(g);
    if (y > -0.2) {
      s.contact(x, z, k * 4);
      s.block(x, z, k * 1.63, k * 1.3, true);
    }
  };
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const z = rand() * 24 - 3.6,
        x = sign * (5.25 + rand() * 2.93);
      rock(x, 0, z, 0.36 + rand() * 1.39);
    }
    for (let i = 0; i < 18; i++) {
      rock(sign * ((sign < 0 && i < 9 ? 59 : 27.6) + rand() * 2), 0, -16 - i * 3.11, 1.63 + rand() * 2.36);
    }
    for (const z of [-16, -3.9])
      for (let j = 0; j < 19; j++)
        rock(
          sign * (3.95 + j * 0.72),
          sign > 0 && z === -16 && j >= 4 && j <= 8 ? -1.08 : -0.29,
          z,
          0.52 + rand() * 0.59,
        );
    for (let i = 0; i < 9; i++)
      rock(sign * (11 + rand() * 2), 0, -21.7 - rand() * 1.9, 0.4 + rand() * 0.62);
    for (let j = 0; j < 14; j++)
      rock(sign * (8 + rand() * 6), -0.35, rand() * 20 - 4, 1.85 + rand() * 1.9);
  }
  // Ridge lines, broken up at several scales and separated by blue atmospheric haze.
  for (let band = 0; band < 3; band++) {
    const g = new T.PlaneGeometry(1, 1, 464, 18);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) + 0.5) * Math.PI * 2;
      const t = p.getY(i) + 0.5;
      const f = a + band * 3.7;
      const peak =
        19 + band * 9 + 7 * Math.cos(f * 6) + 4 * Math.sin(f * 13) + 2 * Math.cos(f * 27) + 1.9 * rand();
      const radius = 62 + band * 24 + t * 24 + 4 * Math.sin(a * 11) + 2 * rand();
      p.setXYZ(i, Math.sin(a) * radius, t * peak - 6, Math.cos(a) * radius - 27);
    }
    g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({
      color: 0x101923,
      emissive: [0x10243a, 0x213f58, 0x365771][band],
      side: T.DoubleSide,
      fog: false,
    });
    s.add(g, mat, 0, 0, 0);
  }
}

export function particles(s: Site) {
  const leaf = paint(64, (c) => {
    c.fillStyle = '#fff';
    c.fill(
      new Path2D(
        'M31 47L12 52 22 43 0 29 17 32 12 26 24 32 11 9 28 24 32 0 37 25 53 11 41 33 61 25 45 42 54 50 34 47 31 63 29 63Z',
      ),
    );
  });
  const m = new T.MeshStandardMaterial({
    map: leaf,
    alphaTest: 0.4,
    color: 0xe16618,
    emissive: 0x541501,
    roughness: 0.68,
    side: T.DoubleSide,
  });
  for (let i = 0; i < 1250; i++) {
    const z = s.random() * 72 - 56;
    if (z < -4 && z > -16) continue;
    const x = (s.random() - 0.5) * (z < -16 ? 41 : 12);
    const k = 0.066 + 0.133 * s.random();
    s.add(
      new T.PlaneGeometry(k, k).rotateZ(s.random() * 6).rotateX(-1.56),
      m,
      x,
      0.015 + 0.008 * s.random(),
      z,
    );
  }
  // Curved maple leaves drift in from the banks and the courtyard trees.
  const vane = new T.PlaneGeometry(0.17, 0.175, 4, 4);
  const pos = vane.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, 0.029 * Math.abs(pos.getX(i) / 0.085) + 0.02 * Math.sin(pos.getY(i) * 19));
  vane.computeVertexNormals();
  const count = 260;
  const leaves = new T.InstancedMesh(vane, m, count);
  leaves.frustumCulled = false;
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const obj = new T.Object3D();
  const rand = s.random;
  const origins = [
    [7.5, 1.2],
    [7, 8.4],
    [-6, 9],
    [-6, -2],
    ...beds.flatMap(([x, z]) => [
      [x, z],
      [-x, z],
    ]),
  ];
  const falling = Array.from({ length: count }, (_, i) => {
    const river = i % 5 === 0;
    const [cx, cz] = origins[i % 3 === 0 ? i % 4 : i % origins.length];
    const x = river ? (i % 2 === 0 ? 1 : -1) * (4.6 + rand() * 8) : cx + (rand() - 0.5) * 6;
    const z = river ? -5.9 - rand() * 8 : cz + (rand() - 0.5) * 7;
    leaves.setColorAt(
      i,
      new T.Color().setRGB(0.71 + 0.52 * rand(), 0.19 + 0.94 * rand(), 0.17 + 0.46 * rand()),
    );
    return {
      x,
      z,
      h: river ? 4 + rand() * 4 : 5 + rand() * 5,
      duration: 6 + rand() * 6,
      phase: rand(),
      seed: rand() * 6.28,
      scale: 0.51 + rand() * 0.83,
      drift: river ? (rand() - 0.5) * 2 : -Math.sign(cx) * (1 + rand() * 7),
      previous: 1,
    };
  });
  let cursor = 0;
  function fall(t: number) {
    for (const [i, p] of falling.entries()) {
      const life = (p.phase + t / p.duration) % 1;
      const age = Math.min(1, life / 0.88);
      const air = 1 - T.MathUtils.smoothstep(age, 0.935, 1);
      const w = breeze(p.x, p.z, t);
      const a = t * (2.47 + 0.16 * p.seed) + p.seed;
      const x = p.x + p.drift * age + air * (0.52 * Math.sin(a) + w * 0.76);
      const z = p.z + air * (0.63 * Math.cos(0.75 * a) + 0.44 * w);
      const onRiver = p.z < -4 && p.z > -16 && Math.abs(p.x + p.drift) > 2.8;
      if (onRiver && p.previous < 1 && age === 1) {
        s.ripples[cursor].set(p.x + p.drift, p.z, t);
        cursor = (cursor + 1) % s.ripples.length;
      }
      p.previous = age;
      const k =
        p.scale * (1 - T.MathUtils.smoothstep(life, 0.952, 1)) * T.MathUtils.smoothstep(life, 0, 0.042);
      obj.scale.setScalar(k);
      obj.position.set(x, 0.024 + p.h * (1 - age) + air * (0.19 * Math.cos(2 * a) + 0.14 * w), z);
      obj.rotation.set(
        -1.57 + air * (0.7 * Math.sin(a) + 0.52 * Math.cos(a * 2.8)),
        air * 0.92 * Math.sin(a * 0.64),
        p.seed + age * 13 + air * 0.67 * Math.cos(a),
      );
      obj.updateMatrix();
      leaves.setMatrixAt(i, obj.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
  }
  const sparkCount = 90;
  const sparks = new T.BufferGeometry();
  const coords = new T.BufferAttribute(new Float32Array(sparkCount * 3), 3);
  sparks.setAttribute('position', coords);
  const fire = new T.Points(
    sparks,
    new T.PointsMaterial({
      map: s.soft,
      transparent: true,
      depthWrite: false,
      color: 0xff9e36,
      size: 0.14,
      opacity: 0.75,
      blending: T.AdditiveBlending,
    }),
  );
  fire.frustumCulled = false;
  s.scene.add(leaves, fire);
  s.updates.push((t) => {
    fall(t);
    for (let i = 0; i < sparkCount; i++) {
      const x = Math.sin(i * 24.54) * (i % 2 === 0 ? 8 : 20);
      let z = ((i * 6.7) % 59) - 43;
      if (z < -33) z += 18;
      const a = t * (0.48 + (i % 7) * 0.061);
      coords.setXYZ(i, x + Math.sin(a + i) * 1.6, (a + i * 0.447) % 8, z + Math.sin(a * 0.7));
    }
    coords.needsUpdate = true;
  });
}

// Low river mist, anchored to the banks so it moves past the camera.
export function banks(s: Site) {
  const rand = s.random;
  const fogMap = paint(256, (c) => {
    for (let i = 0; i < 220; i++) {
      const x = 55 + rand() * 146,
        y = 71 + rand() * 114;
      const r = 8 + rand() * 43;
      const brush = c.createRadialGradient(x, y, 0, x, y, r);
      brush.addColorStop(0, '#ffffff49');
      brush.addColorStop(1, '#ffffff00');
      c.fillStyle = brush;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  s.textures.set('river-mist', fogMap);
  for (let j = 0; j < 12; j++) {
    const fog = new T.Sprite(
      new T.SpriteMaterial({
        map: fogMap,
        color: 0x95ccf1,
        opacity: 0.14,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    const sign = j % 2 ? 1 : -1;
    const base = sign * (6 + rand() * 11);
    fog.position.set(base, 0.26 + rand() * 0.67, -5 - rand() * 10);
    fog.scale.set(10 + rand() * 7, 2 + rand() * 2, 1);
    s.scene.add(fog);
    s.updates.push((t) => {
      fog.position.x = base + 1.75 * Math.cos(j + t * 0.19);
      fog.material.opacity = 0.094 + Math.sin(j + t * 0.3) * 0.046;
    });
  }
  const reeds = new T.MeshLambertMaterial({ color: 0x5b5e32, side: T.DoubleSide });
  reeds.onBeforeCompile = (shader) => {
    shader.uniforms.gust = s.clock;
    shader.vertexShader =
      'uniform float gust;\n' +
      windField +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      float lean=breeze(position.xz,gust);
      transformed.x+=.51*position.y*position.y*lean;
      transformed.z+=.09*position.y*sin(position.x*2.+gust*4.);
    `,
      );
  };
  const vertices: number[] = [];
  function tuft(x: number, z: number, y = 0) {
    for (let i = 0; i < 18; i++) {
      const x0 = x + rand() * 0.43;
      const z0 = z + rand() * 0.27;
      const a = rand() * 6.28,
        h = 0.17 + 0.48 * rand(),
        r = h * (0.4 + 0.6 * rand());
      vertices.push(
        x0 - 0.023,
        y,
        z0,
        x0 + 0.023,
        y,
        z0 + 0.014,
        x0 + Math.sin(a) * r,
        h + y,
        z0 + Math.cos(a) * r,
      );
    }
  }
  for (let i = 0; i < 210; i++) {
    const sign = i % 2 ? 1 : -1;
    tuft(sign * (4.44 + rand() * 1.15), rand() * 22 - 4);
    tuft(sign * (3.5 + rand() * 17), -16.16 - rand() * 0.9);
  }
  for (const side of [-1, 1]) {
    for (const [x, z] of beds) {
      for (let i = 0; i < 22; i++) {
        const angle = i * 2.4,
          radius = 0.27 + rand() * 0.53;
        tuft(side * x + Math.cos(angle) * radius - 0.2, z + Math.sin(angle) * radius - 0.12, 0.21);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  s.scene.add(new T.Mesh(geo, reeds));
}
