import * as T from 'three';
import { Site, paint } from './build';
import { fireZ as z } from './layout';

// Cast bronze tongues twist around an open brazier. The fire itself is
// layered volumetrically with independent rising, tapering streams.
export function willOfFire(s: Site) {
  s.block(0, z, 4.88, 4.88);
  s.contact(0, z, 10);
  const bronze = s.metal(0xae552c, 0.7, 0.33);
  for (let i = 0; i < 3; i++)
    s.cylinder(s.stone, 0, 0.105 + 0.21 * i, z, 2.69 - 0.26 * i, 0.21, 2.59 - 0.26 * i, 32);
  s.cylinder(s.brass, 0, 0.65, z, 2.08, 0.062, 2.08, 48);
  s.box(s.iron, 0, 1.07, z, 3.36, 0.85, 2.55);
  s.box(bronze, 0, 1.52, z, 3.54, 0.09, 2.67);
  s.cylinder(s.iron, 0, 1.81, z, 1.08, 0.56, 1.75, 40);
  const lip = (r: number, h: number, m: T.Material, w: number) =>
    s.add(new T.TorusGeometry(r, w, 10, 72).rotateX(Math.PI / 2), m, 0, h, z);
  lip(1.74, 2.08, s.brass, 0.07);
  lip(1.67, 2, s.ember, 0.025);
  lip(2.47, 0.215, s.brass, 0.026);
  const inscription = paint(1024, (c, n) => {
    c.canvas.height = 210;
    c.fillStyle = '#180e09';
    c.fillRect(0, 0, n, 210);
    c.strokeStyle = '#d29c53';
    c.lineWidth = 6;
    c.strokeRect(9, 9, n - 18, 192);
    c.fillStyle = '#ffdda1';
    c.textAlign = 'center';
    c.font = 'bold 106px serif';
    c.fillText('W I L L   O F   F I R E', 512, 141, 947);
  });
  const plaque = new T.MeshBasicMaterial({ map: inscription });
  for (const sign of [-1, 1]) {
    s.add(
      new T.PlaneGeometry(3.08, 0.63).rotateY(sign < 0 ? Math.PI : 0),
      plaque,
      0,
      1.09,
      z + sign * 1.282,
    );
  }
  for (let i = 0; i < 5; i++) {
    const phase = (i * 2 * Math.PI) / 5 + 0.63;
    const height = 3.35 - 1.22 * Math.cos(phase);
    const point = (t: number) => {
      const a = phase + 0.54 * t - 0.21 * Math.sin(t * 5);
      const r = 1.61 + 0.43 * Math.sin(t * 4.55) - 0.35 * t;
      return new T.Vector3(r * Math.sin(a), 1.94 + t * height, z + r * Math.cos(a));
    };
    const curve = new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, j) => point(j / 59)));
    const tube = new T.TubeGeometry(curve, 64, 1, 16, false);
    const vertices = tube.attributes.position;
    const n = tube.attributes.normal;
    const inset: T.Vector3[] = [];
    for (let row = 0; row <= 64; row++) {
      const t = row / 64;
      const center = curve.getPointAt(t);
      const r = 0.21 * Math.pow(1 - t, 0.63) * (1 + 0.62 * Math.sin(t * 4));
      for (let k = 0; k <= 16; k++) {
        const index = row * 17 + k;
        const p = new T.Vector3().fromBufferAttribute(n, index).multiplyScalar(r).add(center);
        vertices.setXYZ(index, p.x, p.y, p.z);
      }
      const flat = new T.Vector3(center.x, 0, center.z - z).normalize();
      inset.push(center.clone().addScaledVector(flat, -r));
    }
    s.add(tube, bronze, 0, 0, 0);
    s.add(new T.TubeGeometry(new T.CatmullRomCurve3(inset), 64, 0.022, 5), s.ember, 0, 0, 0);
  }
  // Each streamline has distinct turbulence, lifetime and cross section.
  const streams = new T.InstancedBufferGeometry();
  const base = new T.CylinderGeometry(1, 1, 1, 12, 26, true);
  streams.setIndex(base.index);
  streams.setAttribute('position', base.attributes.position);
  streams.setAttribute('uv', base.attributes.uv);
  const seeds = Array.from({ length: 42 }, (_, i) => i * 2.39996);
  streams.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 1));
  streams.instanceCount = seeds.length;
  const flame = new T.Mesh(
    streams,
    new T.ShaderMaterial({
      uniforms: { time: s.clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    attribute float seed;uniform float time;
    varying float h;varying float fade;
    void main(){
      float t=time*(2.7+fract(seed)*1.7);
      h=uv.y;
      float r=sqrt(fract(seed*.093));
      float angle=seed+.65*h+.21*sin(t*.6+h);
      float pulse=sin(t+seed)*.14+.08*sin(2.19*t);
      fade=.56+.3*sin(seed+t*.69);
      float height=(3.53-2.05*r)*(1.+pulse);
      vec2 drift=vec2(sin(h*7.-t+seed),cos(h*8.-t*1.2+seed));
      vec2 axis=r*vec2(sin(angle),cos(angle))*(1.26-.66*h)+
        drift*(.06+.21*h)+vec2(.27*sin(7.*h-time*3.5)+.17,.16*cos(5.*h-time))*h;
      float w=(.25+.13*cos(seed))*(1.-h)*(.86+.22*cos(h*15.-t*2.));
      vec3 p=vec3(axis.x,h*height,axis.y)+vec3(position.x,0.,position.z)*w;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
      varying float h;varying float fade;
      void main(){
        vec3 fire=mix(vec3(2.7,.24,.012),vec3(3.,1.17,.13),pow(1.-h,3.));
        gl_FragColor=vec4(fire,fade*(1.-smoothstep(.35,1.,h)));
      }`,
    }),
  );
  flame.frustumCulled = false;
  flame.position.set(0, 2.05, z);
  s.scene.add(flame);
  s.cylinder(s.ember, 0, 2.098, z, 1.41, 0.026, 1.41, 36);
  s.glow(0, 2.92, z, 7.8, '#ff5417', 0.62);
  for (const side of [-1, 1]) s.lamp(side * 1.16, 2.77, z + 0.92, 0xff691e);
  const sparkGeo = new T.BufferGeometry();
  const sparks = new T.BufferAttribute(new Float32Array(94 * 3), 3);
  sparkGeo.setAttribute('position', sparks);
  const ash = new T.Points(
    sparkGeo,
    new T.PointsMaterial({
      map: s.soft,
      color: new T.Color(5, 1.1, 0.08),
      size: 0.089,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  ash.frustumCulled = false;
  s.scene.add(ash);
  s.updates.push((t) => {
    for (let i = 0; i < sparks.count; i++) {
      const a = (i * 0.618 + t * (0.25 + 0.12 * Math.sin(i))) % 1;
      sparks.setXYZ(
        i,
        1.13 * Math.sin(i * 2.4 + t) + a * 0.94,
        2.09 + a * (3.4 + 1.73 * Math.sin(i * 7)),
        z + Math.cos(i + a * 3),
      );
    }
    sparks.needsUpdate = true;
  });
}
