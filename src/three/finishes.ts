import * as T from 'three';
import { Site, paint, randomStream } from './build';
import { windField } from './wind';
import { beds, clubZ, hallX, hallZ, fireZ } from './layout';
import { storey } from './floors';

// Narrow floorboards use a strip of grain at a consistent world scale.
// Vary the cut even when neighbouring boards share one material.
export function board(width: number, height: number, depth: number, row: number) {
  const g = new T.BoxGeometry(width, height, depth);
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) {
    uv.setXY(k, (uv.getX(k) * width) / 4.4 + row * 0.379, (uv.getY(k) * depth) / 2.3 + row * 0.167);
  }
  return g;
}

export function weave(level: number) {
  const rand = randomStream(433 + level);
  const map = paint(1024, (c, n) => {
    c.fillStyle = '#a99d91';
    c.fillRect(0, 0, n, n);
    // Staggered waves woven into the centre and a double knot border.
    for (let row = -2; row < 35; row++) {
      for (let i = -1; i < 17; i++) {
        const x = i * 64 + 32 * (row % 2),
          y = row * 32;
        for (let r = 32; r > 4; r -= 7) {
          c.beginPath();
          c.arc(x, y, r, Math.PI, Math.PI * 2);
          c.strokeStyle = r === 32 ? '#55453d' : '#d2c7b4';
          c.lineWidth = 2;
          c.stroke();
        }
      }
    }
    c.strokeStyle = '#483b35';
    c.lineWidth = 34;
    c.strokeRect(43, 43, n - 86, n - 86);
    c.strokeStyle = '#ffebcc';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.translate(n, 0);
      c.rotate(Math.PI / 2);
      for (let x = 49; x < 993; x += 31) {
        c.save();
        c.translate(x, 43);
        c.rotate(Math.PI / 4);
        c.strokeRect(-9, -9, 18, 18);
        c.strokeRect(-5, -5, 10, 10);
        c.restore();
      }
    }
    for (let y = 0; y < n; y += 3) {
      c.fillStyle = '#26181339';
      c.fillRect(0, y, n, 1);
      for (let i = 0; i < 248; i++) {
        c.fillStyle = rand() < 0.5 ? '#28191744' : '#ffe3c52e';
        c.fillRect(rand() * n, y, 3, 2);
      }
    }
  });
  map.anisotropy = 8;
  return map;
}

export function undergrowth(s: Site) {
  const rand = randomStream(2782);
  const points: number[] = [],
    colors: number[] = [];
  // Tufts and seed heads use one mesh. Dark, still roots give way to sunlit tips.
  function clump(x: number, z: number, k: number) {
    const dry = rand() > 0.73;
    for (let j = 0; j < 15; j++) {
      const a = rand() * Math.PI * 2,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const length = k * (0.1 + rand() * 0.31),
        bend = k * (0.06 + rand() * 0.28);
      const w = k * (0.008 + rand() * 0.014),
        ox = x + bend * dx * 0.37,
        oz = z + bend * dz * 0.37;
      const green = 0.19 + rand() * 0.22;
      function vertex(t: number, edge: number) {
        const fold = t * t * bend;
        points.push(
          ox + dx * fold + dz * w * edge,
          length * t * (1.3 - 0.3 * t) - 0.006,
          oz + dz * fold - dx * w * edge,
        );
        const lit = (0.14 + 0.86 * t) * green;
        colors.push(lit * (dry ? 1.15 : 0.43), lit, lit * (dry ? 0.35 : 0.42));
      }
      vertex(0, -1);
      vertex(0, 1);
      vertex(0.56, -0.64);
      vertex(0.56, -0.64);
      vertex(0, 1);
      vertex(0.56, 0.64);
      vertex(0.56, -0.64);
      vertex(0.56, 0.64);
      vertex(1, 0);
    }
  }
  for (const sign of [-1, 1]) {
    for (const [x, z] of beds) {
      s.contact(sign * x, z, 5.5, 4.4);
      for (let i = 0; i < 62; i++) {
        const a = rand() * Math.PI * 2,
          r = 0.58 + rand() * 1.68;
        const u = x + Math.sin(a) * r,
          v = z + Math.cos(a) * r * 0.79;
        if (Math.abs(v - hallZ) < 4.8 && Math.abs(u - hallX) < 5.8) continue;
        clump(sign * u, v, 0.65 + rand() * 0.92);
      }
    }
    for (let i = 0; i < 180; i++) {
      const z = rand() * 21 - 3.45;
      if (Math.abs(z) < 1.35) continue;
      clump(sign * (3.26 + rand() * 1.16), z, 0.38 + rand() * 0.84);
    }
    for (let i = 0; i < 150; i++) {
      const z = -17 - rand() * 41;
      if (Math.abs(z - fireZ) < 6.9 || Math.abs(z + 30.7) < 2.3 || Math.abs(z + 20.8) < 2.35) continue;
      clump(sign * (3.3 + rand() * 0.72), z, 0.27 + rand() * 0.72);
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const grass = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  grass.onBeforeCompile = (shader) => {
    shader.uniforms.gust = s.clock;
    shader.vertexShader =
      'uniform float gust;\n' +
      windField +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      float wind=breeze(position.xz,gust);
      transformed.xz+=position.y*position.y*vec2(wind,.25*wind)*.63;
    `,
      );
  };
  const mesh = new T.Mesh(geom, grass);
  mesh.receiveShadow = true;
  s.scene.add(mesh);
}

// A few fine particles catch the window light in each room.
export function motes(s: Site) {
  const rand = randomStream(194);
  const data: number[] = [];
  for (const [x, z, y] of [
    [hallX, hallZ, 0],
    [-hallX, hallZ, 0],
    ...[0, 1, 2].map((i) => [0, clubZ, i * storey]),
  ]) {
    for (let i = 0; i < 140; i++)
      data.push(x + (rand() - 0.5) * 8.8, y + 0.53 + rand() * 2.85, z + (rand() - 0.5) * 7);
  }
  const cloud = new T.BufferGeometry();
  cloud.setAttribute('position', new T.Float32BufferAttribute(data, 3));
  const dust = new T.ShaderMaterial({
    uniforms: { time: s.clock },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying float strength;
      void main(){
        float a=time*.46+position.x*25.;
        vec3 p=position+vec3(.19*sin(a),.21*cos(a+position.z),.1*cos(time*.31+a));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(9./max(.2,-eye.z),1.,6.);
        strength=(.17+.15*cos(a*2.))*(1.-smoothstep(3.,11.,-eye.z));
      }`,
    fragmentShader: `
      varying float strength;
      void main(){
        gl_FragColor=vec4(1.,.84,.6,strength*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
      }`,
  });
  s.scene.add(new T.Points(cloud, dust));
}
