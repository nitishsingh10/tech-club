import * as T from 'three';
import { equipped, observatoryOpen, type Journal } from '../data/mysteries';
import { type Site, randomStream, batch } from './build';
import { clubZ } from './layout';
import type { Walk } from './walk';

const tau = Math.PI * 2;
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
function shine(r: number, g: number, b: number) {
  return new T.MeshBasicMaterial({ color: new T.Color(r, g, b) });
}

export function observatory(s: Site, w: Walk) {
  const amber = shine(2.8, 1.39, 0.43),
    aqua = shine(0.34, 2.15, 2.75);
  const gold = s.metal(0xeeb466, 0.66, 0.33);
  gold.emissive.setHex(0x402209);
  const makeDoor = () =>
    batch(s, () => {
      for (const [r, d, m] of [
        [1.17, 0.091, gold],
        [1.05, 0.025, aqua],
        [0.93, 0.014, amber],
      ] as const)
        s.add(new T.TorusGeometry(r, d, 10, 84), m, 0, 1.43, 0);
      s.add(new T.CircleGeometry(1.12, 80), shine(0.005, 0.026, 0.066), 0, 1.43, -0.028);
      for (let i = 0; i < 60; i++) {
        const a = (tau * i) / 60;
        s.box(
          i % 5 ? gold : amber,
          0.989 * Math.sin(a),
          1.43 + 0.989 * Math.cos(a),
          0,
          0.013,
          i % 5 ? 0.05 : 0.109,
          0.02,
          -a,
        );
      }
      s.add(new T.CircleGeometry(0.49, 64), aqua, 0, 1.43, 0);
      s.add(new T.CircleGeometry(0.435, 64), shine(0.005, 0.026, 0.066), 0.105, 1.56, 0.009);
      s.glow(0, 1.37, 0.08, 2.96, '#42ddff', 0.49);
      for (const k of [-1, 1]) {
        s.cylinder(gold, k * 0.87, 0.354, 0, 0.081, 0.71);
        s.cylinder(s.iron, k * 0.87, 0.092, 0, 0.216, 0.185, 0.137);
      }
    });
  const entry = makeDoor();
  entry.position.set(0, 0.12, clubZ - 5.73);
  s.scene.add(entry);
  const platform = batch(s, () => {
    s.cylinder(s.stone, 0, -0.36, 0, 7, 0.71, 7, 96);
    s.cylinder(gold, 0, -0.13, 0, 7.04, 0.081, 7.04, 96);
    for (const r of [1.66, 1.74, 2.9, 4.15, 5.87, 6.06, 6.75])
      s.add(
        new T.TorusGeometry(r, 0.019, 6, 128).rotateX(Math.PI / 2),
        r === 1.74 || r === 6.06 ? aqua : gold,
        0,
        0.009,
        0,
      );
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48,
        x = Math.sin(a),
        z = Math.cos(a);
      s.box(gold, x * 5.61, 0.012, z * 5.61, 0.026, 0.018, i % 3 ? 0.18 : 0.48, 0, a);
      if (i % 3) continue;
      s.beam(gold, vec(x * 1.74, 0, z * 1.74), vec(x * 4.15, 0, z * 4.15), 0.015);
      s.add(new T.OctahedronGeometry(0.101).scale(1, 0.2, 1), aqua, x * 4.15, 0.024, z * 4.15);
      s.cylinder(s.iron, x * 6.46, 0.48, z * 6.46, 0.135, 0.98, 0.106);
      s.cylinder(gold, x * 6.46, 0.94, z * 6.46, 0.141, 0.12);
      if (i !== 0) {
        s.cylinder(amber, x * 6.46, 1.18, z * 6.46, 0.109, 0.33);
        s.cylinder(s.tile, x * 6.46, 1.41, z * 6.46, 0.24, 0.16, 0.044);
        s.glow(x * 6.46, 1.18, z * 6.46, 1.57, '#ff9035', 0.49);
      }
    }
    for (const h of [0.42, 0.86])
      s.add(new T.TorusGeometry(6.46, 0.038, 7, 96).rotateX(Math.PI / 2), gold, 0, h, 0);
    for (let i = 0; i < 4; i++) {
      s.cylinder(i % 2 ? gold : s.iron, 0, 0.1 + i * 0.17, 0, 1.37 - i * 0.13, 0.166, 1.35 - i * 0.13, 64);
    }
    s.glow(0, 2.41, 0, 5, '#70d7ff', 0.6);
  });
  const rings = Array.from({ length: 3 }, (_, i) =>
    batch(s, () => {
      const r = 1.26 + i * 0.23;
      s.add(new T.TorusGeometry(r, 0.032, 10, 92), gold, 0, 0, 0);
      s.add(new T.TorusGeometry(r - 0.066, 0.009, 8, 92), i === 1 ? aqua : amber, 0, 0, 0);
      for (let j = 0; j < 60; j++) {
        const a = (tau * j) / 60;
        s.box(gold, Math.sin(a) * r, Math.cos(a) * r, 0, 0.013, 0.11, 0.033, -a);
      }
      for (const k of [-1, 1]) s.add(new T.OctahedronGeometry(0.155), i === 1 ? amber : aqua, 0, k * r, 0);
    }),
  );
  const moon = new T.Mesh(
    new T.SphereGeometry(0.785, 64, 48),
    // The source is a disc on black. Blend three projections inside its
    // radius so neither the backdrop nor a UV seam can rotate into view.
    new T.ShaderMaterial({
      uniforms: { lunar: { value: s.map('moon') } },
      vertexShader: `
        varying vec3 localDir, viewDir;
        void main() {
          localDir=normal;
          viewDir=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D lunar;
        varying vec3 localDir, viewDir;
        void main() {
          vec3 n=normalize(localDir);
          vec3 w=pow(abs(n),vec3(8.));
          w/=w.x+w.y+w.z;
          vec3 p=n*.417;
          vec3 albedo=texture2D(lunar,.5+p.zy).rgb*w.x
                     +texture2D(lunar,.5+p.xz).rgb*w.y
                     +texture2D(lunar,.5+p.xy).rgb*w.z;
          vec3 v=normalize(viewDir);
          float light=.57+.59*max(0.,dot(v,normalize(vec3(-.46,.58,.94))));
          float rim=pow(1.-max(0.,v.z),3.);
          gl_FragColor=vec4(albedo*light*vec3(1.33,1.85,2.12)+vec3(.06,.17,.21)*rim,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  const sky = new T.Group();
  sky.position.set(0, 39.12, clubZ);
  const exit = makeDoor();
  exit.position.z = 5.9;
  exit.rotation.y = Math.PI;
  sky.add(platform, exit, moon, ...rings);
  s.scene.add(sky);
  s.lamp(0, 41.4, clubZ, 0x65eaff);
  const rand = randomStream(715);
  const stars = new T.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 2400; i++) {
    const a = rand() * tau,
      d = 10 + rand() * 35;
    positions.push(Math.cos(a) * d, rand() * 24 - 3, Math.sin(a) * d);
  }
  stars.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  sky.add(
    new T.Points(
      stars,
      new T.PointsMaterial({
        color: 0xace9ff,
        size: 0.06,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
    ),
  );
  const curtains = new T.Mesh(
    new T.CylinderGeometry(18, 23, 22, 96, 1, true),
    new T.ShaderMaterial({
      side: T.BackSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { time: s.clock },
      vertexShader: `varying vec2 st;
    void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st; uniform float time;
      void main(){
       float a=6.283185*st.x, t=time*.32;
       float y=st.y-.32-.11*sin(4.*a+t)-.04*sin(10.*a-t)+.024*sin(21.*a+t);
       float ribbon=smoothstep(-.055,.03,y)*exp(-max(0.,y)*6.);
       float strand=.65+.16*sin(181.*a+6.*sin(27.*a+t)+t)+.13*cos(323.*a-2.*t);
       vec3 light=mix(vec3(.03,1.25,.87),vec3(.59,.18,1.3),smoothstep(.0,.22,y));
       gl_FragColor=vec4(light,ribbon*strand);
      }`,
    }),
  );
  curtains.position.y = 8;
  sky.add(curtains);
  return (j: Journal, t: number) => {
    w.mirrorOpen = w.exploring && observatoryOpen(j);
    entry.visible = w.mirrorOpen && !w.inObservatory;
    sky.visible = w.inObservatory;
    if (!sky.visible) return;
    curtains.visible = w.aurora;
    moon.position.y = 2.48 + 0.083 * Math.sin(t);
    moon.rotation.y = t * 0.092;
    rings.forEach((ring, i) => {
      ring.position.y = moon.position.y;
      ring.rotation.set(0.56 + i * 1.1, 0.52 + i * 2.11 + t * 0.16, t * 0.31 + i);
    });
  };
}

export function rewards(s: Site, w: Walk) {
  const light = shine(3.64, 1.94, 0.52);
  const moth = new T.Group();
  const wings = [-1, 1].map((k) => {
    const wing = new T.Mesh(
      new T.SphereGeometry(1, 12, 8).scale(0.059, 0.007, 0.034).translate(k * 0.056, 0, 0),
      light,
    );
    moth.add(wing);
    return wing;
  });
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: s.soft,
      color: 0xffad39,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(0.48);
  moth.add(halo);
  s.scene.add(moth);
  const trail = Array.from({ length: 5 }, () => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.95, 1, 42).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0xffc465,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    s.scene.add(ring);
    return { ring, born: -10 };
  });
  let step = 0,
    elapsed = 0;
  const rand = randomStream(92);
  const sparks = Array.from({ length: 30 }, () =>
    vec(4 + rand() * 20, 0.81 + rand() * 2, -11.56 + (rand() - 0.5) * 4),
  );
  const fireflies = new T.Points(
    new T.BufferGeometry().setFromPoints(sparks),
    new T.PointsMaterial({
      color: new T.Color(0.25, 1.65, 1.55),
      size: 0.104,
      map: s.soft,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  s.scene.add(fireflies);
  return (j: Journal, t: number, dt: number) => {
    elapsed += dt;
    const active = w.exploring;
    fireflies.visible = active && equipped(j, 3);
    if (fireflies.visible) {
      const p = fireflies.geometry.attributes.position;
      sparks.forEach(({ x, y, z }, i) =>
        p.setXYZ(
          i,
          x + 0.3 * Math.sin(t + i),
          y + 0.27 * Math.cos(t + i * 4),
          z + 0.39 * Math.cos(i + t * 0.64),
        ),
      );
      p.needsUpdate = true;
    }
    moth.visible = active && equipped(j, 0) && !w.inLounge && !w.inObservatory;
    if (moth.visible) {
      moth.position
        .set(
          Math.min(0.72, (w.width / w.height) * 0.59) + 0.08 * Math.sin(t * 1.71),
          -0.19 + 0.085 * Math.sin(t * 2),
          -1.29,
        )
        .applyQuaternion(w.camera.quaternion)
        .add(w.camera.position);
      moth.rotation.y = w.camera.rotation.y + 0.33 * Math.sin(t * 3);
      wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.4 + Math.sin(t * 21) * 0.66)));
    }
    if (active && w.footstep && equipped(j, 1)) {
      const mark = trail[step++ % trail.length];
      mark.born = elapsed;
      mark.ring.position.copy(w.eye);
      mark.ring.position.y -= 1.63;
    }
    for (const { ring, born } of trail) {
      const age = elapsed - born;
      ring.visible = active && age < 1 && equipped(j, 1);
      ring.scale.setScalar(w.reduced ? 0.46 : 0.09 + age * 1.6);
      ring.material.opacity = (1 - age) * 0.77;
    }
  };
}
