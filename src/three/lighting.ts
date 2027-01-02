import { plunge } from './waterfall';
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
        // Sparse pinpricks in the clear patches. Use fixed sky directions,
        // so the stars stay put as the cloud layer drifts over them.
        vec2 dome=d.xz/(1.+max(0.,d.y))*155.;
        vec2 cell=floor(dome);
        vec3 rnd=fract(cell.xyx*vec3(.1031,.1030,.0973));
        rnd+=dot(rnd,rnd.yzx+33.33);
        rnd=fract((rnd.xxy+rnd.yzz)*rnd.zyx);
        float spread=clamp(fwidth(dome.x)*.9,.055,.29);
        float star=1.-smoothstep(.0,spread,length(fract(dome)-.5-(rnd.xy-.5)*.47));
        sky+=vec3(.82,.91,1.)*star*pow(rnd.z,46.)*(1.-cloud)*smoothstep(.16,.68,d.y);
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
    [56, 60, -46],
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
        uniform sampler2D tDiffuse,tiles,normals,rock,spill,cascadeNoise;
        uniform float time;
        varying vec4 mirror;
        varying vec3 pos;
        ${paving}
        ${windField}
        uniform vec2 plunge;
        // Koi in the sheltered reach. Sample through a moving water surface.
        // The tangent to each circuit gives the heading. The travelling bend
        // increases through the tail, leaving the head nearly stationary.
        vec3 koi(vec3 water, vec2 p, float i){
          float a=time*(.16+.021*i)+i*2.36;
          vec2 orbit=vec2(1.45+i*.34,2.47-.23*i);
          vec2 centre=vec2(-6.-i*.55,-10.+1.35*sin(i*5.))+orbit*vec2(cos(a),sin(a));
          vec2 d=p-centre;
          if(dot(d,d)>.35)return water;
          vec2 forward=normalize(orbit*vec2(-sin(a),cos(a)));
          float x=-dot(d,forward), y=dot(d,vec2(-forward.y,forward.x));
          float wave=sin(x*12.-time*5.7+i);
          float bend=y+wave*(.01+.1*smoothstep(-.15,.49,x));
          float w=sqrt(max(0.,1.-pow(abs(x-.005)*2.95,2.)))*(.089-.14*x);
          float body=1.-smoothstep(-.012,.012,max(abs(bend)-w,abs(x)-.334));
          float tail=smoothstep(.22,.32,x)*(1.-smoothstep(.39,.47,x))*
            (1.-smoothstep(.0,.02,abs(bend)-(.027+.077*smoothstep(.3,.47,x))));
          float fin=1.-smoothstep(.62,1.,length(vec2((x+.1-abs(bend)*.42)*12.,(abs(bend)-.112)*17.)));
          float spots=texture2D(cascadeNoise,vec2(x+i,bend)*.024).r;
          vec3 scales=mix(vec3(.67,.18,.023),vec3(.84,.75,.61),smoothstep(.39,.54,spots+.14*cos(2.3*i)));
          scales*=.48+.52*exp(-abs(bend)*16.);
          float gleam=.28+.13*sin(a*2.4);
          return mix(water,scales,gleam*(.84*body+.31*tail+.37*fin));
        }
        uniform vec3 impacts[${ringCount}];
        void main(){
          vec2 p=pos.xz;
          vec2 uv=mirror.xy/mirror.w;
          float dist=length(cameraPosition-pos);
          bool water=(p.y < -4. && p.y > -16.) || (p.y > -4. && abs(p.x)>8.) || (p.y < -16. && abs(p.x)>28. && !(p.x < 0. && p.x > -65. && p.y > -48.));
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
            // No mirror contribution in the turbulent plunge pool. The
            // quiet river returns gradually beyond the foam and eddies.
            vec2 fromFall=p-plunge;
            float r=length(vec2(fromFall.x,max(0.,abs(fromFall.y)-2.86)));
            r+=.24*sin(2.3*p.y+time*.83)+.25*sin(4.7*p.y-1.25*time);
            float calm=smoothstep(2.43,6.3,r);
            vec3 reflection=textureLod(tDiffuse,clamp(uv+wave*vec2(.051,.126),.002,.998),.96).rgb;
            float fresnel=pow(1.-clamp(cameraPosition.y/dist,0.,1.),3.);
            col=vec3(.004,.028,.05)+reflection*(.46+.43*fresnel)*calm+vec3(.046,.135,.19)*glint;
            col+=vec3(.24,.42,.57)*smoothstep(.115,.23,wave.y+.32*wave.x)*calm;
            if(r<6.3){
              // Fast current in the middle, with foam curling back into the side pools.
              vec2 drift=fromFall+vec2(time*.79,0.)+.28*wave;
              vec2 swirl=texture2D(cascadeNoise,drift*.005).rg-.5;
              drift+=.64*swirl+vec2(.32*sin(p.y*4.+time),.18*sin(p.x*5.+time*2.));
              float churn=texture2D(cascadeNoise,drift*vec2(.011,.021)).b;
              float lace=texture2D(cascadeNoise,drift*.084-vec2(.0,time*.016)).g;
              float wake=r+.57*swirl.x+.42*churn;
              float wash=1.-smoothstep(.1,4.8,wake);
              float crest=.5+.5*sin(wake*10.-time*3.6);
              float foam=smoothstep(.41,.73,.42*churn+.25*lace+.17*crest+.27*wash);
              col+=vec3(.008,.054,.071)*(1.-calm)*(.53+churn+.53*swirl.y);
              col=mix(col,vec3(.4,.61,.7),foam*wash*(.44+.5*lace));
            }
            if(p.x< -3. && p.x> -12. && p.y< -4. && p.y> -16.){
              vec2 refracted=p+.16*wave;
              for(int fish=0;fish<4;fish++)col=koi(col,refracted,float(fish));
            }
          } else {
            vec2 tc=p/3.4;
            vec3 alb=texture2D(tiles,tc).rgb;
            vec3 n=texture2D(normals,tc,.65).rgb*2.-1.;
            // Damp patches follow the low points of the paving. Break up the
            // repeating tile finish with larger mineral stains and fine grit.
            float stain=texture2D(rock,p*.043).b;
            float grit=texture2D(rock,p*.68).g;
            alb*=.79+.62*stain+.36*grit;
            float wet=smoothstep(.044,.17,texture2D(rock,p*.14).r+.21*stain);
            n.xy*=mix(1.14,.31,wet);
            vec3 reflection=textureLod(tDiffuse,uv+n.xy*vec2(.029,.073),mix(2.36,.46,wet)).rgb;
            vec3 incident=vec3(.064,.124,.19)*(1.+dot(n,vec3(-.55,.8,0.)));
            incident+=texture2D(spill,(p+vec2(50.,75.))/100.).rgb*1.85;
            if(p.y<-16.){
              float branch=pathDistance(p)-1.84;
              float central=min(avenue(p),crosswalk(p));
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
            col=alb*incident+reflection*grout*(.085+.55*f*f)*(.39+wet*.99);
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
    plunge: { value: plunge },
    cascadeNoise: { value: s.textures.get('cascade') },
    impacts: { value: s.ripples },
    tiles: { value: s.map('large_floor_tiles_02') },
    normals: { value: s.map('large_floor_tiles_02-normal') },
    rock: { value: s.map('dark_rock_02') },
    time: s.clock,
  });
  s.scene.add(plane);
  return plane;
}
