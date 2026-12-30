import { windField, ringCount } from './wind';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { paving } from './paths';
import { Site, paint } from './build';

export function lighting(s: Site) {
  s.scene.fog = new T.Fog(0x24475c, 10, 103);
  const environment = s.map('sky');
  environment.mapping = T.EquirectangularReflectionMapping;
  s.scene.environment = environment;
  s.scene.environmentIntensity = 0.18;
  s.scene.add(new T.HemisphereLight(0x97caff, 0x3a2844, 0.95));
  const moon = new T.DirectionalLight(0x98cfff, 2.45);
  moon.position.set(-24, 50, -70);
  moon.target.position.set(0, 0, -27);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -49, right: 49, top: 46, bottom: -46, near: 0.5, far: 150 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = 0.056;
  moon.shadow.bias = -0.0003;
  moon.shadow.radius = 2.2;
  s.scene.add(moon.target);
  const fill = new T.DirectionalLight(0xffc1a3, 0.72);
  fill.position.set(6, 5, 9);
  s.scene.add(moon, fill);
  const bulbs = Array.from({ length: 8 }, () => {
    const lamp = new T.PointLight(0xff913b, 11, 7, 2);
    s.scene.add(lamp);
    return lamp;
  });
  const amber = new T.Color(0xff913b);
  s.updates.push((t) => {
    const eye = s.scene.userData.eye as T.Vector3;
    s.lamps.sort((a, b) => a.distanceToSquared(eye) - b.distanceToSquared(eye));
    bulbs.forEach((l, i) => {
      if (!s.lamps[i]) {
        l.intensity = 0;
        return;
      }
      l.color.copy(s.accents.get(s.lamps[i]) ?? amber);
      const fade = s.lamps[bulbs.length]?.distanceTo(eye) ?? Infinity;
      l.position.copy(s.lamps[i]);
      l.intensity =
        (l.position.y > 3 ? 21 : 14) *
        T.MathUtils.smoothstep(fade - l.position.distanceTo(eye), 0, 2) *
        (1 + 0.045 * Math.sin(t * 4 + l.position.z) + 0.018 * Math.sin(11 * t + l.position.x * 2));
    });
  });

  // Equirectangular cloud photography with an animated cloud layer and lunar halo.
  const sky = new T.Mesh(
    new T.SphereGeometry(160, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: s.clock, clouds: { value: s.map('sky') }, detail: { value: s.map('moon') } },
      vertexShader: `
      varying vec3 v;
      void main(){
        v=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
      fragmentShader: `
      uniform sampler2D clouds,detail;
      uniform float time;
      varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        vec2 uv=vec2(atan(d.x,-d.z)*.159155+.45+time*.00055,asin(d.y)*.31831+.5);
        vec3 photo=texture2D(clouds,uv).rgb;
        float cloud=smoothstep(.2,.96,photo.r*.88+photo.g*.12);
        vec3 sky=mix(vec3(.001,.01,.04),vec3(.044,.098,.18),cloud);
        sky=mix(vec3(.05,.131,.21),sky,smoothstep(-.02,.47,d.y));
        vec3 lunar=normalize(vec3(-.461,.492,-1.));
        float r=length(d-lunar);
        vec3 right=normalize(cross(lunar,vec3(0.,1.,0.)));
        vec2 disc=vec2(dot(d,right),dot(d,cross(right,lunar)));
        vec3 relief=texture2D(detail,.5+disc*(.431/.024)).rgb;
        sky+=vec3(.25,.52,.85)*(.39*exp(-r*6.)+.62*exp(-r*29.))*(.72+.28*cloud);
        sky=mix(sky,vec3(.63,.78,.92)*(.48+3.1*relief),1.-smoothstep(.0236,.0243,r));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -5;
  s.scene.add(sky);
}

// One planar capture serves both the river and the wet paving. A filtered
// reflection mip and low-frequency normals keep the highlights stable in motion.
export function surface(s: Site, hdr: boolean) {
  // Project the cached directional shadows onto the two banks without
  // darkening moving water or the underside of the bridge.
  const receiver = new T.ShadowMaterial({ opacity: 0.36, depthWrite: false });
  for (const [width, depth, z] of [
    [16, 26, 9],
    [56, 56, -44],
  ]) {
    const bank = new T.Mesh(new T.PlaneGeometry(width, depth), receiver);
    bank.receiveShadow = true;
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(0, 0.005, z);
    s.scene.add(bank);
  }
  // Accumulate diffuse spill from the full set of fixed lanterns once, in world space.
  const spill = paint(1024, (ctx, n) => {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, n, n);
    ctx.globalCompositeOperation = 'lighter';
    const unit = n / 100;
    for (const point of s.lamps) {
      const x = (point.x + 50) * unit,
        y = (point.z + 75) * unit,
        r = (3.3 + point.y * 0.58) * unit;
      const color = s.accents.get(point)?.getHexString() ?? 'ff913b';
      const g = ctx.createRadialGradient(x, y, 0.12 * unit, x, y, r);
      g.addColorStop(0, '#' + color);
      g.addColorStop(0.43, '#' + color + '83');
      g.addColorStop(1, '#' + color + '00');
      ctx.globalAlpha = Math.min(1, 2.7 / point.y);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  spill.flipY = false;
  s.textures.set('lantern-spill', spill);
  const plane = new Reflector(new T.PlaneGeometry(196, 196), {
    textureWidth: 1024,
    textureHeight: 640,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 mirror;
        varying vec3 pos;
        void main() {
          pos=(modelMatrix*vec4(position,1.)).xyz;
          mirror=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse,tiles,normals,rock,spill;
        uniform float time;
        varying vec4 mirror;
        varying vec3 pos;
        ${paving}
        ${windField}
        uniform vec3 impacts[${ringCount}];
        void main(){
          vec2 p=pos.xz;
          vec2 uv=mirror.xy/mirror.w;
          float dist=length(cameraPosition-pos);
          bool water=(p.y < -4. && p.y > -16.) || (p.y > -4. && abs(p.x)>8.) || (p.y < -16. && abs(p.x)>28.);
          vec3 col;
          if(water) {
            vec2 wave=texture2D(normals,p*vec2(.072,.19)+time*vec2(.009,.026),1.6).xy-.5;
            wave+=texture2D(normals,p.yx*vec2(.23,.067)-time*vec2(.014,.009),1.2).yx-.5;
            float gust=breeze(p,time);
            wave*=.52+.35*abs(gust);
            wave+=vec2(.038*sin(dot(p,vec2(2.4,4.1))-time*2.2),.044*sin(dot(p,vec2(1.3,7.2))-time*2.7+gust));
            float glint=0.;
            for(int i=0;i<${ringCount};i++){
              float age=time-impacts[i].z;
              vec2 delta=p-impacts[i].xy;
              float radius=length(delta);
              float phase=radius-age*1.04;
              float envelope=(1.-smoothstep(.015,.47,abs(phase)))*(1.-smoothstep(.2,1.58,age));
              float ripple=sin(phase*34.)*envelope;
              wave+=.20*ripple*delta/max(radius,.001);
              glint+=max(ripple,0.);
            }
            vec3 reflection=textureLod(tDiffuse,clamp(uv+wave*vec2(.051,.126),.002,.998),.96).rgb;
            float fresnel=pow(1.-clamp(cameraPosition.y/dist,0.,1.),3.);
            col=vec3(.004,.028,.05)+reflection*(.46+.43*fresnel)+vec3(.046,.135,.19)*glint;
            col+=vec3(.24,.42,.57)*smoothstep(.115,.23,wave.y+.32*wave.x);
          } else {
            vec2 tc=p/3.4;
            vec3 alb=texture2D(tiles,tc).rgb;
            vec3 n=texture2D(normals,tc,.65).rgb*2.-1.;
            float wet=smoothstep(.018,.135,texture2D(rock,p*.14).r);
            vec3 reflection=textureLod(tDiffuse,uv+n.xy*vec2(.029,.073),mix(2.36,.46,wet)).rgb;
            vec3 incident=vec3(.064,.124,.19)*(1.+dot(n,vec3(-.55,.8,0.)));
            incident+=texture2D(spill,(p+vec2(50.,75.))/100.).rgb*1.85;
            if(p.y<-16.){
              float branch=pathDistance(p)-1.84;
              float central=avenue(p);
              float border=min(branch,central);
              float offPath=smoothstep(-.04,.06,border);
              float gravel=texture2D(rock,p*.32).g;
              float garden=smoothstep(1.,5.5,border)*smoothstep(15.,20.,abs(p.x)+max(0.,-p.y-38.));
              alb=mix(alb*1.45,mix(alb*.51,vec3(.54,.69,.51)*gravel,garden),offPath);
              wet*=1.-.89*offPath;
              reflection*=1.-.78*offPath;
              float rim=1.-smoothstep(.08,.55,abs(branch));
              if(central>0. && p.y>-42.) incident+=rim*(p.x<0.?vec3(.03,.28,.64):vec3(.65,.27,.045));
            }
            float grout=smoothstep(.008,.12,alb.r);
            float f=1.-clamp(cameraPosition.y/dist,0.,1.);
            col=alb*incident+reflection*grout*(.088+.51*f*f)*(.6+wet*.87);
            col=mix(col,vec3(.027,.069,.104),smoothstep(19.,75.,dist));
          }
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    },
  });
  plane.rotation.x = -Math.PI / 2;
  const texture = plane.getRenderTarget().texture;
  if (!hdr) texture.type = T.UnsignedByteType;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;

  const material = plane.material as T.ShaderMaterial;
  Object.assign(material.uniforms, {
    spill: { value: spill },
    impacts: { value: s.ripples },
    tiles: { value: s.map('large_floor_tiles_02') },
    normals: { value: s.map('large_floor_tiles_02-normal') },
    rock: { value: s.map('dark_rock_02') },
    time: s.clock,
  });
  s.scene.add(plane);
  return plane;
}
