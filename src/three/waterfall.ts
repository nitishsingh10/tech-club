import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { grottoZ } from './traversal';
import { cutMouth } from './grotto';
import * as T from 'three';
import { beds, fireZ } from './layout';
import { bankHeight, lipX, riverbank, streamY, streamZ } from './riverbank';
import { toro } from './gate';
import { Site, paint, randomStream } from './build';

// World-space footprints, shared by the spray and the reflecting river.
const runs = [
  // lip x, centre z, height, width, horizontal throw
  [lipX, -11.54, 6.75, 1.73, 1.96],
  [lipX - 0.06, -12.94, 6.62, 0.78, 1.43],
  [lipX - 0.19, -10.33, 6.56, 0.81, 1.74],
  [lipX - 0.03, -13.55, 6.58, 0.52, 1.36],
  [lipX - 0.94, -9.55, 3.06, 1.32, 1.25],
  [lipX - 1.23, -14.04, 2.41, 1.78, 1.06],
  [lipX - 0.79, -8.61, 2.8, 0.38, 0.89],
  [lipX - 1.65, -12.97, 3.9, 0.57, 1.13],
  [lipX - 1.53, -12.49, 3.81, 0.23, 0.73],
  [lipX - 1.18, -10.14, 2.99, 0.48, 1.42],
] as const;
export const plunge = new T.Vector2(lipX - runs[0][4], streamZ(lipX));

export function waterfall(s: Site) {
  riverbank(s);
  const rand = s.random;
  const cliff = new T.MeshPhongMaterial({
    map: s.map('dark_rock_02'),
    color: 0xcac4b8,
    specular: 0x030403,
    shininess: 9,
    vertexColors: true,
  });
  // Project stone grain on all three axes. Blending by slope avoids streaks
  // on the walls and leaves the moss mostly on the upper ledges.
  cliff.onBeforeCompile = (shader) => {
    cutMouth(shader);
    shader.uniforms.mossMap = { value: s.map('mossy_rock') };
    shader.vertexShader =
      'varying vec3 rockNormal;\n' +
      shader.vertexShader.replace('bankPoint=position;', 'bankPoint=position;rockNormal=normal;');
    shader.fragmentShader =
      'uniform sampler2D mossMap; varying vec3 rockNormal;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 slope = normalize(rockNormal);
      vec3 weights = pow(abs(slope),vec3(4.0));
      weights /= max(dot(weights,vec3(1.)),.001);
      vec3 q = bankPoint*.6;
      vec3 grain = texture2D(map,q.zy).rgb * weights.x
                 + texture2D(map,q.xz).rgb * weights.y
                 + texture2D(map,q.xy).rgb * weights.z;
      vec3 moss = texture2D(mossMap,q.xz+.18*q.yy).rgb;
      float cover = smoothstep(.28,.9,slope.y+.24*sin(q.x*11.+q.z*7.)+moss.g-.14);
      diffuseColor.rgb *= mix(grain,moss*vec3(.69,.84,.56),cover*.86);
    `,
      );
  };
  const ledges: T.Vector3[] = [];
  function crag(x: number, y: number, z: number, w: number, h: number, d: number, phase = rand() * 13) {
    // Leave the natural break in the shoreline clear for the first jump.
    if (z < -14.7 && z > -17.7 && x > 8.5 && x - w < 9.08) x = 9.08 + w;
    const raw = new T.IcosahedronGeometry(1, Math.max(w, h, d) > 1 ? 6 : 3);
    raw.deleteAttribute('normal');
    raw.deleteAttribute('uv');
    const g = mergeVertices(raw);
    const p = g.attributes.position,
      colors = [];
    const shape = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.76);
    const shear = 0.13 * Math.sin(phase * 3.2);
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i);
      const fault =
        0.088 * Math.sin(5 * a + phase + 3 * c) * Math.cos(6 * b + phase) +
        0.046 * Math.cos(9 * c + 7 * b + phase) +
        0.022 * Math.sin(a * 15 + c * 9);
      const k = 1 + fault + 0.047 * Math.sin(16 * b + a * 3 + phase) * Math.cos(4 * c);
      // Thin bedding planes and a sloped break through one shoulder.
      const cut = Math.max(0, 0.76 * b - 0.53 * a + 0.38 * c - 0.69);
      const u = (shape(a) * k + b * shear + cut * 0.27) * w;
      const v = (shape(b) * (1 + 0.57 * fault) + a * (0.1 + shear) + c * 0.085 - cut * 0.34) * h;
      const t = (shape(c) * k - b * 0.11 * Math.cos(phase)) * d;
      p.setXYZ(i, u, v, t);
      const shade = (0.79 + 0.28 * b + 0.066 * Math.cos(v * 12 + phase)) * (0.86 + 0.17 * Math.sin(phase));
      colors.push(shade, shade * 1.02, shade * 0.99);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    s.add(g, cliff, x, y, z);
    if (y - h < 2.7) s.rocks.add(g);
    if (h > 0.74 && y > 1 && Math.abs(z - grottoZ) > 2.85 && x < lipX + 1) {
      let best = 0;
      for (let i = 1; i < p.count; i++) {
        if (p.getX(i) - 0.63 * p.getY(i) < p.getX(best) - 0.63 * p.getY(best)) best = i;
      }
      ledges.push(new T.Vector3().fromBufferAttribute(p, best));
    }
  }
  // Keep the flanks below the banks at the back. Stagger the stone
  // shelves into the slope so there is no exposed stack facing the court.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const z = streamZ(lipX) + side * (3.64 + j * 0.81);
      const height = side === 1 ? 7.9 - j * 0.78 : 6.96 - j * 1.9;
      const depth = side === 1 ? 1.27 : 0.95;
      for (let i = 0; i < 4; i++) {
        const x = lipX - 2.02 + rand() * 0.9 + i * 0.52;
        const scale = height * (0.181 + 0.026 * Math.sin(j * 31 + i * 17));
        crag(
          x,
          (i + 0.34) * height * 0.236,
          z + 0.24 * Math.sin(j * 3 + i * 7),
          1.12 + rand() * 0.85,
          scale,
          depth * (1 + 0.17 * Math.cos(j * 4 + i * 11)),
        );
      }
    }
    for (let i = 0; i < 23; i++) {
      const r = 0.23 + rand() ** 2 * 1.11;
      crag(
        lipX - 6 + rand() * 4,
        0.24 * r - 0.18,
        -11.46 + side * (3.86 + rand() * 1.65),
        r,
        r * (0.64 + rand() * 0.47),
        r * 0.72,
      );
    }
  }
  // Wet rock behind the sheets and smaller steps at each side.
  crag(lipX + 0.74, 3.08, -11.84, 1.32, 3.33, 2.62);
  crag(lipX + 0.67, 6.2, -11.77, 0.91, 0.31, 2.22);
  crag(lipX + 0.41, 1.1, -9.35, 1.43, 1.81, 1.36);
  crag(lipX + 0.19, 0.78, -14.34, 1.55, 1.49, 1.21);
  crag(plunge.x + 0.17, 0.12, -13.2, 0.64, 0.62, 0.42);
  crag(plunge.x, 0.18, -10.21, 0.53, 0.7, 0.65);
  crag(plunge.x - 0.9, 0.17, -15.53, 1.21, 0.54, 1);
  toro(s, plunge.x - 0.9, -15.53, 0.65, 0.66);
  crag(lipX - 0.61, 0.14, -7.98, 0.88, 0.79, 0.92);
  crag(plunge.x - 0.66, 0.02, -9.01, 0.54, 0.28, 0.56);
  crag(plunge.x + 0.03, 0.02, -12.63, 0.31, 0.21, 0.25);
  // A notched crest splits the current. A projecting shelf catches the
  // narrower branch halfway down and sends two fans out over the pool.
  crag(lipX, 6.44, -12.52, 0.55, 0.49, 0.34, 5);
  crag(lipX + 0.04, 6.36, -10.72, 0.4, 0.41, 0.21, 2);
  crag(lipX - 0.32, 3.36, -12.84, 1.38, 0.48, 0.65, 8);
  crag(lipX - 0.42, 2.69, -13.09, 1.09, 0.65, 0.92, 2);
  crag(lipX - 1.29, 0.23, -13.89, 1.05, 0.82, 0.56, 3);
  crag(lipX - 1.06, 0.47, -9.84, 1.13, 0.86, 0.56, 4);
  // Break up the shoreline with boulders partly buried in the bank.
  for (let i = 0; i < 45; i++) {
    const x = lipX - 2.4 + rand() * 15;
    const z = -16.86 - rand() * 0.79;
    const r = 0.4 + rand() * 0.64;
    crag(x, Math.min(0.77, bankHeight(x, z)) - 0.12, z, r, 0.91 * r, 0.78 * r);
  }
  // Water uses flight time as the vertical texture coordinate. Features
  // stretch as gravity accelerates them, independent of frame rate.
  const noise = paint(256, (c, n) => {
    const pixels = c.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const k = i * 4;
      pixels.data[k] = 255 * rand();
      pixels.data[k + 1] = 255 * rand();
      pixels.data[k + 2] = 255 * rand();
      pixels.data[k + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
  });
  noise.colorSpace = T.NoColorSpace;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  s.textures.set('cascade', noise);
  const flow = new T.ShaderMaterial({
    uniforms: { grain: { value: noise }, time: s.clock },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      uniform float time;
      varying vec2 st;
      varying float across;
      void main(){
        // The planar mirror uses a virtual camera below the river.
        // White water scatters its light into the pool instead.
        if(cameraPosition.y<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 p=position;
        st=uv;
        across=p.z;
        float drop=max(uv.y,0.);
        float phase=uv.y-time;
        p.x+=drop*(.048*sin(p.z*18.+phase*7.)+.024*sin(phase*18.+p.z*32.));
        p.z+=drop*.026*sin(phase*6.+p.z*4.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      uniform float time;
      varying vec2 st;
      varying float across;
      void main(){
        float drop=clamp(st.y,0.,1.);
        float edge=1.-abs(2.*st.x-1.);
        float t=st.y-time;
        // Slow variations in discharge leave gaps between fast, fine strands.
        float channel=texture2D(grain,vec2(across*.014,time*.0016)).b;
        vec2 surge=texture2D(grain,vec2(across*.022,t*.021)).rg-.5;
        float x=across+(.038+.10*drop)*surge.r+.013*sin(t*16.+across*9.);
        vec3 strands=texture2D(grain,vec2(x*.077,t*.019)).rgb;
        float thread=texture2D(grain,vec2(x*.35,t*.036)).r;
        float bubbles=texture2D(grain,vec2(x*.114,t*.16)).g;
        float body=.46*strands.r+.23*channel+.18*thread+.13*bubbles+.33*surge.g;
        // A clear film at the crest fragments into pockets of aerated water.
        float air=texture2D(grain,vec2(x*.038,t*.073)+.023*surge).r;
        float foam=smoothstep(.37,.79,body+drop*(.27*air-.05));
        vec3 col=mix(vec3(.012,.051,.086),vec3(.34,.53,.63),foam);
        col+=vec3(.14,.20,.23)*smoothstep(.53,.88,thread+.27*surge.r)*foam;
        float fringe=edge+.41*(strands.b-.5)+.24*surge.r;
        float opacity=smoothstep(.0,.36,fringe)*(.11+.83*smoothstep(.25,.66,body));
        opacity*=.79+.21*smoothstep(-.04,.18,st.y);
        // A deeper veil of spray at the foot of the main cascade.
        float veil=smoothstep(.63,.93,drop)*(1.-smoothstep(.36,1.13,abs(across+11.56)));
        opacity=mix(opacity,1.,veil*.78*smoothstep(.0,.25,fringe));
        #ifdef DENSE_FLOW
          gl_FragColor=vec4(col*.69+vec3(.01,.04,.055),1.);
        #else
          gl_FragColor=vec4(col,opacity);
        #endif
        #include <colorspace_fragment>
      }`,
  });
  // The main current fills the whole cleft, including when seen from
  // downstream. Write depth here so the tunnel and its lights stay hidden.
  const core = new T.ShaderMaterial({
    defines: { DENSE_FLOW: 1 },
    uniforms: flow.uniforms,
    side: T.DoubleSide,
    vertexShader: flow.vertexShader,
    fragmentShader: flow.fragmentShader,
  });
  const curtain = new T.PlaneGeometry(1, 1, 56, 36);
  const { position, uv } = curtain.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i);
    const side = 2 * u - 1;
    const z = grottoZ + (1.86 + 0.23 * v) * side;
    const x = lipX - 0.23 - 1.28 * v + 0.65 * side ** 4 + 0.057 * Math.cos(z * 12);
    position.setXYZ(i, x, 6.36 - 6.88 * v * v, z);
    uv.setXY(i, u, 1.18 * v);
  }
  s.add(curtain, core, 0, 0, 0);
  // Roll the main streams over the crest. Negative flight times
  // carry their streaks continuously from the upstream bed onto the face.
  for (const [x, z, h, w, reach] of runs) {
    const rows = h > 5 ? 64 : 39;
    const g = new T.PlaneGeometry(1, 1, 36, rows);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = 1 - (rows * uv.getY(i)) / 36;
      const a = z + w * (u - 0.5);
      const lip = 0.17 * Math.cos(7 * a) + 0.056 * Math.sin(32 * a);
      if (v < 0) {
        const upstream = -v * (h > 5 ? 17 : 8);
        const px = x + lip + upstream;
        const py = h - 0.07 + 0.08 * Math.sin(a * 9);
        const join = T.MathUtils.smoothstep(upstream, 0, 1.5);
        const level = h > 5 ? streamY(px) : py + 0.2;
        p.setXYZ(i, px, T.MathUtils.lerp(py, level, join), a + join * (streamZ(px) - streamZ(lipX)));
        uv.setXY(i, u, -upstream / 1.7);
        continue;
      }
      p.setXYZ(
        i,
        x + lip - reach * v * (1 + 0.079 * Math.sin(8 * a) + 0.064 * Math.cos(18 * a)),
        h * (1 - v * v) - 0.07 + 0.08 * Math.sin(a * 9) * (1 - v),
        a + (u - 0.5) * v * v * 0.57 + v * 0.06 * Math.sin(13 * a),
      );
      uv.setXY(i, u, Math.sqrt((2 * h) / 9.81) * v);
    }
    s.add(g, flow, 0, 0, 0);
  }
  // Spray arcs start on the wet ledges as well as in the pool. Animate
  // on the GPU, using flight duration to derive the height under gravity.
  const sprayRand = randomStream(3096);
  const spray = new T.BufferGeometry();
  const data = [];
  const seeds = [];
  for (let i = 0; i < 2700; i++) {
    const [x, z, , w, reach] = runs[i % runs.length];
    const u = sprayRand() - 0.5;
    if (i < 440) data.push(lipX - 1.62, 3.81, -12.86 + 0.72 * u);
    else if (i < 710) data.push(lipX - 1.21, 2.96, -10.04 + 0.64 * u);
    else data.push(x - reach + sprayRand() * 0.58 - 0.36, 0.045, z + w * u);
    seeds.push(sprayRand(), sprayRand(), sprayRand());
  }
  spray.setAttribute('position', new T.Float32BufferAttribute(data, 3));
  spray.setAttribute('seed', new T.Float32BufferAttribute(seeds, 3));
  s.scene.add(
    new T.Points(
      spray,
      new T.ShaderMaterial({
        uniforms: { time: s.clock },
        transparent: true,
        depthWrite: false,
        vertexShader: `
      uniform float time;
      attribute vec3 seed;
      varying float opacity;
      void main(){
        if(cameraPosition.y<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float ledge=step(1.,position.y);
        float life=.32+.63*seed.x*seed.x;
        float f=fract(time/life+seed.y);
        float a=seed.z*6.283;
        vec3 p=position;
        p.y+=4.905*life*life*f*(1.-f-ledge*.77);
        p.xz+=(vec2(-.78-.72*ledge,0.)+vec2(cos(a),sin(a))*1.33)*life*f;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((14.+48.*seed.y)/-mv.z,1.,13.);
        opacity=(.32+.4*seed.x)*(1.-smoothstep(.25,1.,f));
      }`,
        fragmentShader: `
      varying float opacity;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.56,.78,.9,opacity*(1.-smoothstep(.03,.5,r)));
        #include <colorspace_fragment>
      }`,
      }),
    ),
  );
  for (let i = 0; i < 21; i++) {
    const z = -14.6 + i * 0.31;
    const cloud = new T.Sprite(
      new T.SpriteMaterial({ map: s.textures.get('river-mist'), color: 0x96d6fb, depthWrite: false }),
    );
    // Mist should never read as a reflected copy of the impact plume.
    cloud.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (cameraPosition.y < 0.) discard;`,
      );
    };
    const height = 1.32 + rand();
    s.scene.add(cloud);
    s.updates.push((t) => {
      const age = (t * (0.31 + (i % 4) * 0.042) + i * 0.618) % 1;
      const drift = Math.sin(t * 1.3 + i * 2.1);
      cloud.position.set(
        plunge.x - 0.32 - 1.75 * age,
        0.19 + age * (0.55 + height * 0.24),
        z + 0.46 * drift,
      );
      cloud.scale.set(1.93 + 2.6 * age, height * (0.56 + age), 1);
      cloud.material.opacity = 0.128 * Math.sin(age * Math.PI);
    });
  }
  // Spreading ferns between stones, including the damp side of the garden
  // lanterns. Each curved frond has a midrib and paired tapering leaflets.
  const greens: number[] = [],
    colors: number[] = [];
  function fern(x: number, y: number, z: number, k: number) {
    const base = new T.Vector3(x, y, z);
    for (let j = 0; j < 10; j++) {
      const a = 2.4 * j + rand() * 0.46,
        span = k * (0.46 + 0.68 * rand()),
        arch = rand() * 0.54 + 0.4;
      const dir = new T.Vector3(Math.cos(a), 0, Math.sin(a));
      const cross = new T.Vector3(-dir.z, 0, dir.x);
      function vert(t: number, width: number) {
        const v = base
          .clone()
          .addScaledVector(dir, t * span)
          .addScaledVector(cross, span * width);
        v.y += span * (t * (1.9 * arch - 1.28 * t) + 0.26 * Math.abs(width));
        greens.push(v.x, v.y, v.z);
        colors.push(0.09 * t + 0.012, 0.11 + t * 0.26, 0.038 + 0.079 * t);
      }
      for (let i = 1; i <= 9; i++) {
        const t = i / 10,
          size = 0.142 * Math.sin(t * 2.87 + 0.22);
        vert(t - 0.1, -0.014);
        vert(t - 0.1, 0.014);
        vert(t + 0.053, 0);
        for (const sign of [-1, 1]) {
          vert(t - 0.06, 0);
          vert(t, 0);
          vert(t + 0.118, size * sign);
        }
      }
    }
  }
  // Small ferns take root in the seams, breaking up the silhouette.
  ledges.forEach(({ x, y, z }, i) => fern(x + 0.055, y - 0.035, z, 0.51 + 0.19 * Math.sin(i)));
  // Taper the foot of the ridge into the garden behind the bridge.
  for (let i = 0; i < 44; i++) {
    const x = lipX - 2.5 + rand() * 14;
    const z = -17.51 - rand() * 0.56;
    const k = 0.2 + rand() * 0.55;
    crag(x, 0.012, z, k, 0.58 * k, 0.77 * k);
    fern(x, 0.06, z - 0.28, 0.43 + rand() * 0.62);
  }
  // Outcrops and plants follow the sloped surface, even on the far side.
  for (let i = 0; i < 54; i++) {
    const near = i < 26;
    const x = near ? lipX - 2.1 + rand() * 2.88 : lipX + 2 + rand() * 10.4;
    const z = near ? -7.7 + rand() * 2.61 : -17.1 + rand() * 1.68;
    const y = bankHeight(x, z);
    if (y < 0.1) continue;
    const r = 0.41 + rand() * 0.76;
    // Sink the uphill side into the bank to keep the ledges grounded.
    const inset = near ? r * 0.48 : r * 0.29;
    crag(x + (near ? inset : 0), y - r * 0.7, z + (near ? 0 : inset), r * 0.82, r * 0.81, r * 0.59);
    fern(x, y + 0.03, z, r * 1.14);
  }
  for (let i = 0; i < 19; i++) {
    const x = lipX + rand() * 7;
    const z = streamZ(x) + (i % 2 ? 1 : -1) * (2.3 + rand() * 1.55);
    fern(x, bankHeight(x, z) - 0.09, z, 0.69 + rand() * 0.68);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = -11.48 + sign * (3.15 + rand() * 2.54);
      fern(plunge.x + 0.04 + rand() * 1.76, 0.12 + rand() * 0.32, z, 0.72 + rand() * 0.44);
    }
    for (const [x, z] of beds) {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        fern(sign * x + 0.68 * Math.sin(a), 0.15, z + 0.68 * Math.cos(a), 0.42 + rand() * 0.49);
      }
    }
    for (let i = 0; i < 16; i++)
      fern(sign * (4.22 + rand() * 0.45), 0.04, rand() * 20 - 3.92, 0.39 + rand() * 0.45);
    for (const z of [-18.1, -24.9, -36, -40.65, -51.45, -57.2]) {
      const x = sign * (Math.abs(z - fireZ) < 6 ? 6.8 : 3.57);
      for (let i = 0; i < 4; i++) {
        const u = x + rand() * 0.92 - 0.46,
          v = z + rand() * 0.91 - 0.46;
        crag(u, 0.036, v, 0.17 + rand() * 0.19, 0.1 + rand() * 0.16, 0.245);
        fern(u, 0.072, v, 0.3 + rand() * 0.32);
      }
      s.contact(x, z, 2.5, 2.1);
    }
  }
  const leaves = new T.BufferGeometry();
  leaves.setAttribute('position', new T.Float32BufferAttribute(greens, 3));
  leaves.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  leaves.computeVertexNormals();
  const greenery = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  greenery.onBeforeCompile = (shader) => {
    shader.uniforms.clock = s.clock;
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      transformed.x+=.16*color.r*sin(clock*2.+position.x*.84+position.z*.39);
    `,
      );
  };
  s.scene.add(new T.Mesh(leaves, greenery));
}
