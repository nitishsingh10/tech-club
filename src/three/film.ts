import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Keep light values above white through the reflection pass. The lower mips
// scatter just the brightest areas before the display transform.
export function film(renderer: T.WebGLRenderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples: Math.min(2, renderer.capabilities.maxSamples),
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const size = new T.Vector2();
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { sceneColor: { value: target.texture }, size: { value: size } },
    vertexShader: `
      varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      varying vec2 tex;
      uniform sampler2D sceneColor;
      uniform vec2 size;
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
        c+=glow(2.7)*.073+glow(4.4)*.119+glow(5.9)*.133;
        c*=1.07-.58*dot(tex-.5,tex-.5);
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
    render(scene: T.Scene, camera: T.Camera) {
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
