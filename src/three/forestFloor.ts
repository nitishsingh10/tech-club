import * as T from 'three';
import { randomStream, type Site } from './build';
import { windField } from './wind';

// A tuft shares one root but the blades curl outwards at different angles.
// Root, mid-blade and tip colours approximate occlusion under the canopy.
function tuft() {
  const rand = randomStream(523);
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < 18; i++) {
    const a = 2.4 * i + rand() * 0.6;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const spread = Math.sqrt(rand()),
      reach = 0.07 + 0.22 * spread;
    const height = (0.21 + rand() * 0.26) * (1.13 - 0.49 * spread);
    const width = 0.006 + rand() * 0.009;
    const color = new T.Color().setHSL(0.19 + rand() * 0.07, 0.42, 0.18 + rand() * 0.19);
    const start = positions.length / 3;
    for (const [f, w] of [
      [0, -1],
      [0, 1],
      [0.58, -0.62],
      [0.58, 0.62],
      [1, 0],
    ]) {
      const r = 0.17 * spread + reach * f * f;
      positions.push(dx * r - dz * width * w, height * f * (1.28 - 0.28 * f), dz * r + dx * width * w);
      const shade = 0.065 + 0.93 * f * f;
      colors.push(color.r * shade * (0.62 + 0.58 * f), color.g * shade, color.b * shade * 0.68);
    }
    for (const j of [0, 1, 2, 2, 1, 3, 2, 3, 4]) indices.push(start + j);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function grass(s: Site) {
  const rand = randomStream(9514);
  const shape = tuft();
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.gust = s.clock;
    shader.vertexShader =
      'uniform float gust;\n' +
      windField +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     vec3 transformed=position;
     vec3 root=instanceMatrix[3].xyz;
     float flex=position.y*position.y;
     float wind=breeze(root.xz,gust)+.16*sin(gust*4.+dot(root.xz+position.xz,vec2(4.,7.)));
     // Bend along the shared world-space gust even though each tuft is rotated.
     vec3 drift=vec3(wind,0.,wind*.36)*flex*.76;
     transformed+=transpose(mat3(instanceMatrix))*drift;
     transformed*=1.-smoothstep(18.,28.,distance(cameraPosition,root));
   `,
      );
    // Thin leaves transmit light even when seen from the underside.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
     #include <normal_fragment_begin>
     normal=normalize(normal*.48+mat3(viewMatrix)*vec3(0.,.8,0.));
   `,
    );
  };
  const transform = new T.Object3D();
  const tint = new T.Color();
  // Small tiles let Three cull the grass behind the camera or across the court.
  for (let u = 0; u < 4; u++)
    for (let v = 0; v < 3; v++) {
      const group = new T.InstancedMesh(shape, material, 580);
      let count = 0;
      for (let i = 0; i < 580; i++) {
        const x = -56 + (u + rand()) * 9.35,
          z = -41 + (v + rand()) * 8;
        if (x > -23 && (z < -28 || z > -23)) continue;
        const patch =
          0.5 +
          0.24 * Math.sin(x * 0.87 + Math.sin(z)) +
          0.19 * Math.cos(z * 1.31 - x * 0.63) +
          0.07 * Math.sin(2.9 * x + z);
        if (rand() > 0.58 + patch * 0.6) continue;
        const size = (0.55 + rand() * 0.6) * (0.46 + patch * 0.94) * Math.min(1, (-x - 18) * 0.45);
        transform.position.set(x, x < -21.6 ? 0.017 : -0.008, z);
        transform.rotation.y = rand() * Math.PI * 2;
        transform.scale.set(0.76 + rand() * 0.54, size, 0.76 + rand() * 0.54);
        transform.updateMatrix();
        group.setMatrixAt(count, transform.matrix);
        const straw = rand() < 0.06 + 0.12 * (1 - patch);
        tint.setRGB(straw ? 1.58 : 0.72 + rand() * 0.43, straw ? 0.79 : 1, 0.8 + rand() * 0.3);
        group.setColorAt(count++, tint);
      }
      group.count = count;
      group.receiveShadow = true;
      group.computeBoundingSphere();
      const tile = group.boundingSphere!;
      s.updates.push(() => {
        group.visible = tile.distanceToPoint(s.scene.userData.eye) < 28;
      });
      s.scene.add(group);
    }
}

export function forestFloor(s: Site) {
  const rand = randomStream(471);
  const moss = s.rock.clone();
  moss.color.setHex(0x646c50);
  const bed = new T.PlaneGeometry(37, 29, 64, 52).rotateX(-Math.PI / 2);
  const { position, uv } = bed.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const rim = Math.max(Math.abs(z) - 11, -x - 15.8, 0);
    position.setY(i, 0.019 + rand() * 0.017 + rim * (0.47 + rand() * 0.52));
    uv.setXY(i, x * 0.24 + 0.09 * Math.sin(z), z * 0.24 + 0.08 * Math.sin(x));
  }
  bed.computeVertexNormals();
  s.add(bed, moss, -40.1, 0, -29);
  // Broken banks enclose the forest, leaving a grassy opening to the west of the court.
  function stone(x: number, z: number, r: number) {
    const g = new T.IcosahedronGeometry(r, 2).scale(1, 0.5 + rand() * 0.47, 1.18);
    g.rotateY(rand() * 0.7);
    s.add(g, s.rock, x, 0.02, z);
    s.block(x, z, 1.84 * r, 2.15 * r);
  }
  for (let i = 0; i < 30; i++) {
    const z = -40 + i * 0.8;
    if (z < -29 || z > -22) stone(-25.1 - rand() * 0.9, z, 0.6 + rand() * 1.12);
    stone(-56.45 - rand(), z, 1.1 + rand() * 1.24);
  }
  for (let i = 0; i < 36; i++) {
    const x = -56 + i * 0.89;
    stone(x, -16.5 + rand(), 0.96 + rand() * 1.24);
    stone(x, -41.6 - rand(), 0.9 + rand() * 1.34);
  }
  grass(s);
  s.finish();
}
