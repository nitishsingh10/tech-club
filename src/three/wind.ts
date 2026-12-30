import * as T from 'three';
import type { Site } from './build';

// The travelling front runs along the river. Higher frequencies respond
// at the tips, while the thicker trunk flexes slowly with the same gust.
export const windField = `
  float breeze(vec2 p,float t){
    float phase=t*1.21-dot(p,vec2(.34,.12));
    float pulse=.5+.5*sin(.64*t-dot(p,vec2(.081,.12)));
    return .23+(.39+.62*pulse)*sin(phase)+.19*sin(phase*1.81+.44*t);
  }
`;
export function breeze(x: number, z: number, t: number) {
  const phase = t * 1.21 - x * 0.34 - z * 0.12;
  const pulse = 0.5 + 0.5 * Math.sin(0.64 * t - x * 0.081 - z * 0.12);
  return 0.23 + (0.39 + 0.62 * pulse) * Math.sin(phase) + 0.19 * Math.sin(phase * 1.81 + 0.44 * t);
}
export function bend(shader: Parameters<T.Material['onBeforeCompile']>[0], site: Site, leaves = false) {
  shader.uniforms.gust = site.clock;
  shader.vertexShader =
    'uniform float gust;\n' +
    windField +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    vec3 transformed=position;
    float h=max(0.,position.y-.12);
    float wind=breeze(position.xz,gust-.062*h);
    float sway=h*min(h,11.)*.0036;
    transformed.xz+=vec2(wind,.35*wind+.26*cos(gust*.91+position.z*.47))*sway;
    transformed.y-=sway*.082*wind*wind;
    ${
      leaves
        ? `
      float detail=dot(position,vec3(2.3,1.7,.74));
      float flutter=sin(5.6*gust+detail)+.4*cos(8.9*gust-position.y*2.);
      transformed.x+=uv.y*(.087*wind+.025*flutter);
      transformed.y+=uv.y*(.04+.026*abs(wind))*flutter;
      transformed.z+=uv.y*.043*cos(3.3*gust+detail);
    `
        : ''
    }
  `,
    );
}

// Keep the most recent water impacts in a small shader uniform array.
export const ringCount = 8;
export function impacts() {
  return Array.from({ length: ringCount }, () => new T.Vector3(0, 0, -10));
}
