import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Keep light values above white through the reflection pass. The lower mips
// scatter just the brightest areas before the display transform.
export function film(renderer: T.WebGLRenderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples: Math.min(2, renderer.capabilities.maxSamples),
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const size = new T.Vector2();
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      sceneColor: { value: target.texture },
      size: { value: size },
      sceneDepth: { value: target.depthTexture },
      clip: { value: new T.Vector2() },
      focal: { value: 1 },
    },
    vertexShader: `
      varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      varying vec2 tex;
      uniform sampler2D sceneColor;
      uniform vec2 size,clip;
      uniform sampler2D sceneDepth;
      uniform float focal;
      float depth(vec2 uv){
        float z=texture2D(sceneDepth,uv).x;
        return clip.x*clip.y/mix(clip.y,clip.x,z);
      }
      // Opposite samples cancel on flat sloping surfaces. Fade out distant
      // silhouettes so a foreground post cannot shadow the sky behind it.
      float cavity(vec2 offset,float d,float r){
        vec2 delta=d-vec2(depth(tex+offset),depth(tex-offset));
        vec2 horizon=delta*inversesqrt(delta*delta+vec2(r*r));
        horizon*=1.-smoothstep(vec2(.16),vec2(.85),abs(delta));
        return max(0.,horizon.x+horizon.y-.085);
      }
      float contacts(){
        float d=depth(tex);
        if(d>45.)return 1.;
        float radius=clamp(.22*focal/d,2.,24.);
        float r=radius*d/focal;
        vec2 stepSize=radius/size;
        float ao=cavity(stepSize*vec2(.26,.04),d,.26*r)
                +cavity(stepSize*vec2(-.08,.36),d,.37*r)
                +cavity(stepSize*vec2(.38,.41),d,.56*r)
                +cavity(stepSize*vec2(-.46,.51),d,.69*r)
                +cavity(stepSize*vec2(.88,-.13),d,.89*r)
                +cavity(stepSize*vec2(.1,.99),d,r);
        return 1.-min(.47,ao*.096)*(1.-smoothstep(19.,45.,d));
      }
      vec3 glow(float level){
        vec2 d=.57*exp2(level)/size;
        vec3 blurred=textureLod(sceneColor,tex+d,level).rgb+
                     textureLod(sceneColor,tex-d,level).rgb+
                     textureLod(sceneColor,tex+vec2(d.x,-d.y),level).rgb+
                     textureLod(sceneColor,tex+vec2(-d.x,d.y),level).rgb;
        return max(blurred*.25-.095,0.);
      }
      void main(){
        vec3 c=textureLod(sceneColor,tex,0.).rgb;
        c*=contacts();
        c+=glow(2.7)*.064+glow(4.4)*.095+glow(5.9)*.107;
        c*=1.11-.54*dot(tex-.5,tex-.5);
        // Gentle shoulder for paper lanterns, with a cool shadow tint.
        c=c*(1.07*c+.14)/(c*(c+.39)+.177);
        c=mix(c,vec3(dot(c,vec3(.21,.72,.07))),.075);
        gl_FragColor=vec4(c+vec3(.0009,.002,.0033),1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const screen = new FullScreenQuad(material);
  return {
    hdr,
    resize() {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
    },
    render(scene: T.Scene, camera: T.PerspectiveCamera) {
      material.uniforms.clip.value.set(camera.near, camera.far);
      material.uniforms.focal.value = size.y * camera.projectionMatrix.elements[5] * 0.5;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      screen.render(renderer);
    },
    dispose() {
      target.dispose();
      material.dispose();
      screen.dispose();
    },
  };
}
