import * as T from 'three';
import type { Site } from './build';
import { breeze, windField } from './wind';

// Tileable, hardware-interpolated noise. Use a local seed so planting and
// falling leaves don't depend on the detail level of the fire.
function turbulence(s: Site) {
  const size = 32;
  let seed = 15973;
  const values = new Uint8Array(size ** 3);
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed >>> 24;
  }
  const tex = new T.Data3DTexture(values, size, size, size);
  tex.format = T.RedFormat;
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  s.textures.set('fire-turbulence', tex);
  return tex;
}

export function flame(s: Site, base: number, z: number) {
  // Ray march through a small volume above the coals. Deriving the ray from
  // the active camera also gives the wet paving its own reflected view.
  const fire = new T.Mesh(
    new T.BoxGeometry(4, 4.6, 4),
    new T.ShaderMaterial({
      uniforms: {
        center: { value: new T.Vector3(0, base + 2.3, z) },
        time: s.clock,
        noiseField: { value: turbulence(s) },
      },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      vertexShader: `
      varying vec3 local;
      void main(){
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform highp sampler3D noiseField;
      uniform float time;
      uniform vec3 center;
      varying vec3 local;
      ${windField}
      float noise3(vec3 p){return texture(noiseField,p/32.).r-.5;}
      void main(){
        vec3 eye=cameraPosition-center;
        vec3 dir=normalize(local-eye);
        vec3 extent=vec3(2.,2.3,2.);
        vec3 farSide=(extent-sign(dir)*local)/max(abs(dir),vec3(.000001));
        float distanceInFire=min(farSide.x,min(farSide.y,farSide.z));
        float steps=mix(32.,16.,smoothstep(10.,26.,length(eye)));
        float stepSize=distanceInFire/steps;
        vec3 p=local+vec3(0.,2.3,0.)+dir*(stepSize*.5);
        float gust=breeze(center.xz,time);
        float pulse=.05*sin(4.9*time)+.09*sin(time*2.13+.2);
        vec4 sum=vec4(0.);
        for(int i=0;i<32;i++){
          if(float(i)>=steps)break;
          float y=p.y;
          float h=y/4.6;
          vec2 axis=p.xz-vec2(gust*.52+.13*sin(2.*time-y*1.9),.13*sin(2.6*y-2.*time))*h;
          float radius=length(axis);
          if(radius<1.65 && y>0.){
            vec3 q=vec3(axis.x,y*.52-time*1.68,axis.y);
            vec3 curl=vec3(noise3(q*1.43),noise3(q*1.53+5.),noise3(q*1.25+12.));
            q+=curl*(.33+.47*h);
            float eddy=noise3(q*2.6)+.52*noise3(q*5.6-time*.55)+.21*noise3(q*12.8);
            float shape=length(axis+curl.xz*(.47+.95*h))*.73+.322*y;
            float fuel=1.015+pulse-.064*y+eddy*(1.04+h*.39)-shape;
            float flame=smoothstep(.052,.224,fuel)*(1.-smoothstep(1.19,1.65,radius))*(1.-smoothstep(.71,1.,h));
            float heat=clamp(fuel*1.42+.071-.195*h,0.,1.);
            vec3 light=mix(vec3(1.93,.043,.001),vec3(4.26,.66,.017),smoothstep(.12,.66,heat));
            light=mix(light,vec3(5.63,2.63,.37),smoothstep(.62,1.,heat));
            float soot=.25*smoothstep(.28,.77,h)*(1.-smoothstep(.76,1.,h))*smoothstep(-.27,.33,eddy-.52*radius);
            float a=1.-exp(-stepSize*(flame*4.3+soot)*min(1.,steps-float(i)));
            vec3 color=mix(vec3(.085,.058,.055),light,smoothstep(0.,.075,flame));
            sum+=(1.-sum.a)*vec4(color*a,a);
            if(sum.a>.994)break;
          }
          p+=dir*stepSize;
        }
        gl_FragColor=sum;
      }`,
    }),
  );
  fire.position.set(0, base + 2.3, z);
  s.scene.add(fire);
  s.glow(0, base + 0.62, z, 6.8, '#ff5518', 0.21);
  const sparks = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(142 * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(positions.count * 3), 3);
  sparks.setAttribute('position', positions);
  sparks.setAttribute('color', colors);
  const ash = new T.Points(
    sparks,
    new T.PointsMaterial({
      map: s.soft,
      size: 0.079,
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  ash.frustumCulled = false;
  s.scene.add(ash);
  s.updates.push((t) => {
    for (let i = 0; i < positions.count; i++) {
      const age = (i * 0.618 + t * (0.3 + 0.128 * Math.cos(i * 33))) % 1;
      const angle = i * 2.4 + 0.87 * t + Math.sin(age * 6 + i) * 0.46;
      const r = 0.78 + 0.4 * Math.sin(i * 7 + age * 4);
      const wind = breeze(0, z, t - age * 0.8);
      const heat = (1 - age * age) * (0.55 + 0.45 * Math.sin(i * 172 + t * 9) ** 2);
      positions.setXYZ(
        i,
        r * Math.sin(angle) + wind * age * 1.38,
        base + age * (2.34 + 3.65 * (0.5 + 0.5 * Math.sin(i * 51))),
        z + r * Math.cos(angle),
      );
      colors.setXYZ(i, heat * 6, heat ** 2 * 1.71, heat ** 3 * 0.24);
    }
    positions.needsUpdate = colors.needsUpdate = true;
  });
}
