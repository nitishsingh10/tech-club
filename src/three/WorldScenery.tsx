import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createAshlarStonePBR,
  createFullMoonTextures,
  createMapleBranchTexture,
  createMistTexture,
  createPineBranchTexture,
  createTimberTexture,
  fbm2D,
} from './proceduralTextures';

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Shared terrain heightmap so camera collision / walking matches the sculpted valley.
 */
export function getValleyHeight(x: number, z: number): number {
  // River canyon cut beneath the bridge (z: -17.5 to -28.5) outside the bridge width
  if (z < -17.3 && z > -28.7 && Math.abs(x) > 2.3) {
    return -0.55;
  }

  const inPlazaZ = z < -28.5 && z > -58;
  const flatHalfWidth = inPlazaZ ? 20.5 : 10.5;
  const dx = Math.max(0, Math.abs(x) - flatHalfWidth);

  let dz = 0;
  if (z < -56) dz = -56 - z;
  else if (z > 32) dz = z - 32;

  const distFromFlat = Math.hypot(dx, dz);
  if (distFromFlat <= 0.1) return -0.04;

  // Far horizon lake depression beyond z = -62 in the center
  if (z < -62 && Math.abs(x) < 38) {
    const shoreBlend = Math.min(1, (Math.abs(x) - 18) / 20);
    if (shoreBlend < 0) return -0.65;
  }

  const slope = Math.pow(Math.min(distFromFlat / 28, 1.55), 1.4) * 16.5;
  const ridge =
    Math.sin(x * 0.1 + z * 0.08) * 1.8 +
    Math.cos(x * 0.21 - z * 0.16) * 0.85 +
    Math.sin(x * 0.05 - z * 0.04) * 2.4;

  const blend = Math.min(1, distFromFlat / 6);
  return -0.04 + (slope + Math.max(0, ridge) * 0.95) * blend;
}

/**
 * Shared arched bridge deck elevation for player walking over the river.
 */
export function getBridgeDeckHeight(z: number): number {
  const t = (z - -23.0) / 5.7; // -1 at -28.7, +1 at -17.3
  if (Math.abs(t) >= 1) return 0;
  return 0.95 * (1 - t * t) + 0.12;
}

function createOrganicRockGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = fbm2D(v.x * 1.8 + 4.2, v.z * 1.8 + v.y * 1.4, 3);
    const strata = Math.sin(v.y * 5.2 + n1 * 2.5) * 0.08;
    const disp = 0.72 + n1 * 0.52 + strata;
    v.multiplyScalar(disp);
    if (v.y < -0.35) v.y = -0.35 + (v.y + 0.35) * 0.35;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function WorldScenery() {
  const pineTrunkRef = useRef<THREE.InstancedMesh>(null);
  const pineCardsRef = useRef<THREE.InstancedMesh>(null);
  const mapleTrunkRef = useRef<THREE.InstancedMesh>(null);
  const mapleCardsRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const bambooRef = useRef<THREE.InstancedMesh>(null);
  const mistGroupRef = useRef<THREE.Group>(null);

  const ashlarPBR = useMemo(() => createAshlarStonePBR([14, 1]), []);
  const ashlarPlazaPBR = useMemo(() => createAshlarStonePBR([10, 1]), []);
  const timber = useMemo(() => createTimberTexture(), []);
  const moonTex = useMemo(() => createFullMoonTextures(), []);
  const pineTex = useMemo(() => createPineBranchTexture(), []);
  const mapleTex = useMemo(() => createMapleBranchTexture(), []);
  const mistTex = useMemo(() => createMistTexture(), []);
  const rockGeo = useMemo(() => createOrganicRockGeometry(), []);

  // 1. Makoto-Shinkai-inspired Twilight Indigo Sky Dome with Clouds, Milky Way & Split Comet
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);

          // Rich twilight gradient matching reference image
          vec3 horizonCol = vec3(0.45, 0.37, 0.54); // luminous lavender-rose dusk
          vec3 midCol = vec3(0.14, 0.21, 0.40);     // deep slate indigo
          vec3 topCol = vec3(0.04, 0.08, 0.19);     // midnight blue zenith

          vec3 col = mix(horizonCol, midCol, smoothstep(0.0, 0.26, h));
          col = mix(col, topCol, smoothstep(0.24, 0.72, h));

          // Milky Way diagonal stardust band
          float bandCoord = d.x * 0.75 + d.y * 0.55 - 0.18;
          float band = exp(-bandCoord * bandCoord * 12.0) * smoothstep(0.06, 0.45, h);
          float dust = fbm(d.xy * 6.5 + vec2(1.2, 3.4));
          col += vec3(0.22, 0.34, 0.58) * band * dust * 0.85;
          col += vec3(0.48, 0.24, 0.48) * band * pow(dust, 2.0) * 0.45;

          // Split Glowing Comet Arc in the northern sky (d.z < 0)
          if (d.z < -0.2 && d.y > 0.08) {
            vec2 sp = vec2(d.x / max(0.35, -d.z), d.y / max(0.35, -d.z));
            // Primary cyan-white curved arc
            float arcY = 0.24 + 0.58 * pow(max(0.0, sp.x + 0.18), 1.45);
            float dist1 = abs(sp.y - arcY);
            float maskX = smoothstep(-0.22, -0.14, sp.x) * (1.0 - smoothstep(0.38, 0.85, sp.x));
            float core1 = exp(-dist1 * 88.0) * maskX;
            float glow1 = exp(-dist1 * 18.0) * maskX;

            // Split magenta-rose secondary streak
            float arcY2 = 0.20 + 0.65 * pow(max(0.0, sp.x + 0.04), 1.55);
            float dist2 = abs(sp.y - arcY2);
            float maskX2 = smoothstep(-0.08, 0.0, sp.x) * (1.0 - smoothstep(0.32, 0.75, sp.x));
            float core2 = exp(-dist2 * 110.0) * maskX2;
            float glow2 = exp(-dist2 * 22.0) * maskX2;

            // Bright comet head flare
            float headD = length(sp - vec2(-0.16, 0.24));
            float headFlare = exp(-headD * 28.0) * 1.6 + exp(-headD * 9.0) * 0.45;

            col += vec3(0.65, 0.92, 1.0) * (core1 * 1.4 + headFlare);
            col += vec3(0.35, 0.68, 0.98) * glow1 * 0.55;
            col += vec3(0.95, 0.45, 0.72) * (core2 * 1.1 + glow2 * 0.45);
          }

          // Volumetric moonlit clouds (drifting slowly)
          if (d.y > 0.02) {
            vec2 cloudUv = d.xz / (d.y + 0.22) * 1.15 + vec2(uTime * 0.008, uTime * 0.004);
            float c1 = fbm(cloudUv * 1.6);
            float c2 = fbm(cloudUv * 3.1 + 4.2);
            float cloudMask = smoothstep(0.46, 0.78, c1 * 0.75 + c2 * 0.35) * smoothstep(0.02, 0.22, d.y) * (1.0 - smoothstep(0.45, 0.85, d.y));
            vec3 cloudDark = vec3(0.10, 0.14, 0.25);
            vec3 cloudRim = vec3(0.56, 0.54, 0.74);
            vec3 cloudCol = mix(cloudDark, cloudRim, smoothstep(0.3, 0.8, c2));
            col = mix(col, cloudCol, cloudMask * 0.62);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  // 2. Flowing River & Mountain Lake GLSL Fresnel Shader
  const waterMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMoonDir: { value: new THREE.Vector3(-0.24, 0.29, -0.92).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uMoonDir;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        void main() {
          // Flowing river advection along +X and gentle lakeside swell
          vec2 p = vWorldPos.xz;
          float flow = uTime * 1.45;
          float w1 = sin((p.x - flow) * 2.4 + p.y * 1.8) * cos((p.x - flow * 0.7) * 1.4 - p.y * 2.6);
          float w2 = sin((p.x - flow * 1.3) * 5.2 + p.y * 4.5) * 0.5;
          float w3 = cos((p.x - flow * 0.8) * 9.0 - p.y * 7.2) * 0.25;
          vec3 N = normalize(vec3((w1 + w2 + w3) * 0.055, 1.0, (w1 - w2) * 0.055));

          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

          vec3 deepLake = vec3(0.06, 0.09, 0.17);
          vec3 twilightReflect = vec3(0.36, 0.31, 0.50);
          vec3 col = mix(deepLake, twilightReflect, clamp(fresnel * 1.25 + 0.18, 0.0, 1.0));

          // Bright Full Moon silver-ivory reflection path across flowing ripples
          vec3 H = normalize(uMoonDir + V);
          float moonSpec = pow(max(dot(N, H), 0.0), 64.0);
          float moonBroad = pow(max(dot(N, H), 0.0), 12.0);
          col += vec3(0.95, 0.96, 1.0) * moonSpec * 1.35;
          col += vec3(0.55, 0.62, 0.82) * moonBroad * 0.28;

          // Subtle comet cyan-violet reflection & warm bridge lantern shimmer
          float bridgeProximity = exp(-abs(p.x) * 0.22) * exp(-abs(p.y + 23.0) * 0.18);
          col += vec3(0.98, 0.78, 0.45) * bridgeProximity * (0.18 + max(0.0, w2) * 0.25);

          // Foam streaks gently moving under the bridge
          float foam = smoothstep(0.82, 1.35, w1 + w2) * exp(-abs(p.y + 23.0) * 0.16);
          col += vec3(0.65, 0.74, 0.88) * foam * 0.14;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  // 3. Sculpted Valley Terrain
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(180, 185, 118, 118);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -40);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const mossCol = new THREE.Color('#27381f');
    const forestCol = new THREE.Color('#162115');
    const slateMountainCol = new THREE.Color('#253147');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getValleyHeight(x, z);
      pos.setY(i, y);

      const n = fbm2D(x * 0.12 + 5, z * 0.12 + 9, 3);
      if (y < 0.25) {
        tmp.copy(forestCol);
      } else if (y < 5.5) {
        tmp.copy(mossCol).lerp(forestCol, n * 0.55);
      } else {
        const rockMix = Math.min(1, (y - 5.5) / 8.5);
        tmp.copy(mossCol).lerp(slateMountainCol, rockMix * (0.72 + n * 0.28));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 4. Curved Arched Taikobashi Bridge Deck Geometry
  const bridgeArchGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const len = 11.4; // spans z = -17.3 to -28.7
    const half = len / 2;
    const archH = 0.95;
    const thickness = 0.28;

    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = -1 + (2 * i) / steps;
      const z = t * half;
      const y = archH * (1 - t * t) + 0.12;
      if (i === 0) shape.moveTo(z, y);
      else shape.lineTo(z, y);
    }
    for (let i = steps; i >= 0; i--) {
      const t = -1 + (2 * i) / steps;
      const z = t * half;
      const y = archH * (1 - t * t) + 0.12 - thickness;
      shape.lineTo(z, y);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 4.4,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    // Rotate so length runs along Z and width spans X
    geo.translate(0, 0, -2.2);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 5. Generate trees, boulders, bamboo, stars & distant village lights
  const CARDS_PER_PINE = 8;
  const CARDS_PER_MAPLE = 6;

  const { pines, maples, rocks, bamboos, stars, villageLights } = useMemo(() => {
    const pineList: { pos: [number, number, number]; scale: number; rot: number }[] = [];
    const mapleList: { pos: [number, number, number]; scale: number; rot: number }[] = [];
    const rockList: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    const bambooList: { pos: [number, number, number]; scaleY: number; rotZ: number }[] = [];
    const vLights: [number, number, number][] = [];

    for (let i = 0; i < 84; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 30 - seededRandom(i * 3.1) * 105;
      if (z < -16 && z > -30 && seededRandom(i + 9) < 0.4) continue; // Keep riverbanks clear near bridge
      const inPlaza = z < -28.5 && z > -58;
      const minX = inPlaza ? 21.8 : 11.4;
      const x = side * (minX + seededRandom(i * 5.7) * 34);
      const y = getValleyHeight(x, z);
      const scale = 0.95 + seededRandom(i * 7.3) * 1.1;
      pineList.push({ pos: [x, y, z], scale, rot: seededRandom(i * 2.1) * Math.PI * 2 });
    }

    const mapleSpots: [number, number][] = [
      [-9.8, 19.5],
      [9.8, 19.5],
      [-10.6, 8.5],
      [10.6, 8.5],
      [-10.8, -15.5],
      [10.8, -15.5],
      [-21.5, -36.5],
      [-22.0, -49.0],
      [21.5, -36.5],
      [22.0, -49.0],
      [-6.5, -55.8],
      [6.5, -55.8],
      [-15.5, -56.2],
      [15.5, -56.2],
    ];
    mapleSpots.forEach(([x, z], idx) => {
      const y = getValleyHeight(x, z);
      mapleList.push({
        pos: [x, y, z],
        scale: 0.95 + seededRandom(idx + 90) * 0.45,
        rot: seededRandom(idx + 120) * Math.PI * 2,
      });
    });

    for (let i = 0; i < 40; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 25 - seededRandom(i * 4.3 + 11) * 84;
      const inPlaza = z < -28.5 && z > -56;
      const baseOffset = inPlaza ? 19.2 : 10.0;
      const x = side * (baseOffset + seededRandom(i * 6.1 + 19) * 12);
      const y = getValleyHeight(x, z);
      const s = 0.8 + seededRandom(i * 8.9) * 1.5;
      rockList.push({
        pos: [x, y + s * 0.22, z],
        scale: [s * 1.3, s * 0.78, s],
        rot: seededRandom(i * 3.3) * Math.PI,
      });
    }

    const bambooCenters: [number, number][] = [
      [-9.2, 13.0],
      [9.2, 13.0],
      [-9.2, -8.5],
      [9.2, -8.5],
      [-19.8, -40.5],
      [19.8, -40.5],
    ];
    bambooCenters.forEach(([cx, cz], gIdx) => {
      for (let b = 0; b < 6; b++) {
        const bx = cx + (seededRandom(gIdx * 10 + b) - 0.5) * 1.8;
        const bz = cz + (seededRandom(gIdx * 10 + b + 50) - 0.5) * 1.8;
        const by = getValleyHeight(bx, bz);
        bambooList.push({
          pos: [bx, by, bz],
          scaleY: 0.85 + seededRandom(gIdx * 10 + b + 99) * 0.55,
          rotZ: (seededRandom(b + gIdx) - 0.5) * 0.08,
        });
      }
    });

    // Distant warm village lights along far mountain shoreline (like reference image)
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const vx = side * (16 + seededRandom(i * 2.7 + 7) * 32);
      const vz = -64 - seededRandom(i * 4.1 + 3) * 20;
      const vy = Math.max(0.4, getValleyHeight(vx, vz) + 0.35);
      vLights.push([vx, vy, vz]);
    }

    const starPositions = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const theta = seededRandom(i * 1.7) * Math.PI * 2;
      const phi = seededRandom(i * 2.9) * (Math.PI * 0.44);
      const r = 112;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 4;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 25;
    }

    return {
      pines: pineList,
      maples: mapleList,
      rocks: rockList,
      bamboos: bambooList,
      stars: starPositions,
      villageLights: vLights,
    };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    if (pineTrunkRef.current && pineCardsRef.current) {
      pines.forEach((p, i) => {
        dummy.position.set(p.pos[0], p.pos[1] + 2.2 * p.scale, p.pos[2]);
        dummy.rotation.set(0, p.rot, (seededRandom(i) - 0.5) * 0.07);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        pineTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        for (let c = 0; c < CARDS_PER_PINE; c++) {
          const tier = c / (CARDS_PER_PINE - 1);
          const cardScale = p.scale * (1.85 - tier * 0.9);
          const yOff = (1.95 + tier * 3.15) * p.scale;
          const angle = p.rot + c * 1.15;
          dummy.position.set(
            p.pos[0] + Math.cos(angle) * 0.25 * p.scale,
            p.pos[1] + yOff,
            p.pos[2] + Math.sin(angle) * 0.25 * p.scale
          );
          dummy.rotation.set((seededRandom(i + c) - 0.5) * 0.28, angle, (seededRandom(c) - 0.5) * 0.22);
          dummy.scale.set(cardScale, cardScale, cardScale);
          dummy.updateMatrix();
          pineCardsRef.current!.setMatrixAt(i * CARDS_PER_PINE + c, dummy.matrix);
        }
      });
      pineTrunkRef.current.instanceMatrix.needsUpdate = true;
      pineCardsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mapleTrunkRef.current && mapleCardsRef.current) {
      maples.forEach((m, i) => {
        dummy.position.set(m.pos[0], m.pos[1] + 1.45 * m.scale, m.pos[2]);
        dummy.rotation.set(0, m.rot, (seededRandom(i + 20) - 0.5) * 0.1);
        dummy.scale.set(m.scale, m.scale, m.scale);
        dummy.updateMatrix();
        mapleTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        for (let c = 0; c < CARDS_PER_MAPLE; c++) {
          const angle = m.rot + (c * Math.PI) / 3;
          const cardScale = m.scale * (1.55 + seededRandom(c + i) * 0.45);
          dummy.position.set(
            m.pos[0] + Math.cos(angle) * 0.45 * m.scale,
            m.pos[1] + (2.5 + (c % 3) * 0.45) * m.scale,
            m.pos[2] + Math.sin(angle) * 0.45 * m.scale
          );
          dummy.rotation.set(0.25, angle, (seededRandom(c) - 0.5) * 0.35);
          dummy.scale.set(cardScale, cardScale, cardScale);
          dummy.updateMatrix();
          mapleCardsRef.current!.setMatrixAt(i * CARDS_PER_MAPLE + c, dummy.matrix);
        }
      });
      mapleTrunkRef.current.instanceMatrix.needsUpdate = true;
      mapleCardsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockRef.current) {
      rocks.forEach((r, i) => {
        dummy.position.set(r.pos[0], r.pos[1], r.pos[2]);
        dummy.rotation.set(r.rot * 0.3, r.rot, 0);
        dummy.scale.set(r.scale[0], r.scale[1], r.scale[2]);
        dummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bambooRef.current) {
      bamboos.forEach((b, i) => {
        dummy.position.set(b.pos[0], b.pos[1] + 2.1 * b.scaleY, b.pos[2]);
        dummy.rotation.set(0, 0, b.rotZ);
        dummy.scale.set(1, b.scaleY, 1);
        dummy.updateMatrix();
        bambooRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bambooRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [pines, maples, rocks, bamboos]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    skyMaterial.uniforms.uTime.value = t;
    waterMaterial.uniforms.uTime.value = t;
    if (mistGroupRef.current) {
      mistGroupRef.current.children.forEach((child, idx) => {
        child.position.x += Math.sin(t * 0.18 + idx) * 0.005;
      });
    }
  });

  return (
    <group>
      {/* Twilight Indigo Sky Dome with Clouds, Milky Way & Split Comet */}
      <mesh position={[0, 0, -20]} material={skyMaterial}>
        <sphereGeometry args={[132, 32, 24]} />
      </mesh>

      {/* Crisp Night Stars */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#f8fafc"
          size={0.4}
          sizeAttenuation
          transparent
          opacity={0.85}
          fog={false}
        />
      </points>

      {/* ==================== REALISTIC 3D TEXTURED FULL MOON ==================== */}
      <group position={[-24, 28, -94]}>
        <mesh>
          <sphereGeometry args={[6.8, 48, 48]} />
          <meshStandardMaterial
            map={moonTex.map}
            normalMap={moonTex.normalMap}
            normalScale={new THREE.Vector2(0.8, 0.8)}
            emissive="#f8fafc"
            emissiveMap={moonTex.map}
            emissiveIntensity={0.85}
            roughness={0.9}
            fog={false}
          />
        </mesh>
        {/* Soft Lunar Atmospheric Corona */}
        <mesh position={[0, 0, -0.5]}>
          <circleGeometry args={[12.5, 48]} />
          <meshBasicMaterial
            color="#cbd5e1"
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
        <mesh position={[0, 0, -0.8]}>
          <circleGeometry args={[20.0, 48]} />
          <meshBasicMaterial
            color="#93c5fd"
            transparent
            opacity={0.06}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
      </group>

      {/* Sculpted Valley Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.04} />
      </mesh>

      {/* ==================== CONTINUOUS FLOWING RIVER & FAR MOUNTAIN LAKE ==================== */}
      {/* Flowing River passing directly underneath the arched bridge (z: -17.3 to -28.7) */}
      <mesh position={[0, -0.22, -23.0]} rotation={[-Math.PI / 2, 0, 0]} material={waterMaterial}>
        <planeGeometry args={[72, 11.8]} />
      </mesh>
      {/* Stone Riverbanks edging the corridor and plaza shores */}
      {[-17.35, -28.65].map((rz) => (
        <mesh key={rz} position={[0, -0.08, rz]} castShadow receiveShadow>
          <boxGeometry args={[42, 0.45, 0.55]} />
          <meshStandardMaterial
            map={ashlarPlazaPBR.map}
            normalMap={ashlarPlazaPBR.normalMap}
            roughness={0.85}
          />
        </mesh>
      ))}
      {/* Vast Mountain Lake beyond the Sanctuary Rear Terrace (visible in valley horizon) */}
      <mesh position={[0, -0.35, -72]} rotation={[-Math.PI / 2, 0, 0]} material={waterMaterial}>
        <planeGeometry args={[95, 34]} />
      </mesh>

      {/* ==================== ARCHED TAIKOBASHI BRIDGE OVER FLOWING RIVER ==================== */}
      <group position={[0, 0, -23.0]}>
        <mesh geometry={bridgeArchGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={timber.map}
            normalMap={timber.normalMap}
            color="#4a2b1c"
            roughness={0.58}
          />
        </mesh>

        {/* Curved Crimson Handrails, Balusters, Brass Giboshi Finials & Bridge Lanterns */}
        {[-2.08, 2.08].map((rx) => (
          <group key={rx} position={[rx, 0, 0]}>
            {[-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4].map((pz, idx) => {
              const t = pz / 5.7;
              const deckY = 0.95 * (1 - t * t) + 0.12;
              const isLanternPost = idx === 1 || idx === 3 || idx === 5;
              return (
                <group key={pz} position={[0, deckY, pz]}>
                  <mesh position={[0, 0.46, 0]} castShadow>
                    <boxGeometry args={[0.14, 0.96, 0.14]} />
                    <meshStandardMaterial color="#361f14" roughness={0.55} />
                  </mesh>
                  {/* Brass Giboshi Finial Cap */}
                  <mesh position={[0, 0.98, 0]} castShadow>
                    <sphereGeometry args={[0.085, 10, 10]} />
                    <meshStandardMaterial color="#F5B971" metalness={0.88} roughness={0.22} />
                  </mesh>
                  {isLanternPost && (
                    <mesh position={[0, 1.15, 0]}>
                      <boxGeometry args={[0.18, 0.22, 0.18]} />
                      <meshStandardMaterial
                        color="#FDE68A"
                        emissive="#F5B971"
                        emissiveIntensity={1.65}
                      />
                    </mesh>
                  )}
                </group>
              );
            })}
            {/* Segmented Curved Crimson Top Rail matching bridge arch */}
            {[-4.5, -2.7, -0.9, 0.9, 2.7, 4.5].map((midZ, segIdx) => {
              const zA = midZ - 0.9;
              const zB = midZ + 0.9;
              const yA = 0.95 * (1 - (zA / 5.7) ** 2) + 0.88;
              const yB = 0.95 * (1 - (zB / 5.7) ** 2) + 0.88;
              const dy = yB - yA;
              const len = Math.hypot(1.8, dy);
              const pitch = Math.atan2(dy, 1.8);
              return (
                <mesh
                  key={segIdx}
                  position={[0, (yA + yB) / 2, midZ]}
                  rotation={[-pitch, 0, 0]}
                  castShadow
                >
                  <boxGeometry args={[0.12, 0.1, len + 0.04]} />
                  <meshStandardMaterial color="#9F1239" roughness={0.38} metalness={0.18} />
                </mesh>
              );
            })}
          </group>
        ))}
        <pointLight position={[0, 2.6, 0]} intensity={10} distance={16} color="#FDE68A" />
      </group>

      {/* ==================== ASHLAR STONE RETAINING WALLS ==================== */}
      {[-9.6, 9.6].map((x) => (
        <group key={x} position={[x, 0, 8]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 1.1, 50]} />
            <meshStandardMaterial
              map={ashlarPBR.map}
              normalMap={ashlarPBR.normalMap}
              normalScale={new THREE.Vector2(1.2, 1.2)}
              roughnessMap={ashlarPBR.roughnessMap}
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, 1.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.14, 50.2]} />
            <meshStandardMaterial color="#2a3142" roughness={0.72} />
          </mesh>
        </group>
      ))}

      {[-20.4, 20.4].map((x) => (
        <group key={x} position={[x, 0, -42.5]}>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 1.3, 28]} />
            <meshStandardMaterial
              map={ashlarPlazaPBR.map}
              normalMap={ashlarPlazaPBR.normalMap}
              normalScale={new THREE.Vector2(1.2, 1.2)}
              roughnessMap={ashlarPlazaPBR.roughnessMap}
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, 1.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.06, 0.16, 28.2]} />
            <meshStandardMaterial color="#2a3142" roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* ==================== BOTANICAL TREES, CRAGS & BAMBOO ==================== */}
      <instancedMesh ref={pineTrunkRef} args={[undefined, undefined, pines.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.24, 4.6, 8]} />
        <meshStandardMaterial color="#2c1d15" roughness={0.92} />
      </instancedMesh>
      <instancedMesh
        ref={pineCardsRef}
        args={[undefined, undefined, pines.length * CARDS_PER_PINE]}
        castShadow
      >
        <planeGeometry args={[2.4, 2.4]} />
        <meshStandardMaterial
          map={pineTex}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.84}
        />
      </instancedMesh>

      <instancedMesh ref={mapleTrunkRef} args={[undefined, undefined, maples.length]} castShadow>
        <cylinderGeometry args={[0.08, 0.19, 3.0, 8]} />
        <meshStandardMaterial color="#2e1e17" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={mapleCardsRef}
        args={[undefined, undefined, maples.length * CARDS_PER_MAPLE]}
        castShadow
      >
        <planeGeometry args={[2.1, 2.1]} />
        <meshStandardMaterial
          map={mapleTex}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.75}
        />
      </instancedMesh>

      <instancedMesh ref={rockRef} args={[rockGeo, undefined, rocks.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={ashlarPlazaPBR.map}
          normalMap={ashlarPlazaPBR.normalMap}
          normalScale={new THREE.Vector2(1.4, 1.4)}
          roughness={0.88}
        />
      </instancedMesh>

      <instancedMesh ref={bambooRef} args={[undefined, undefined, bamboos.length]} castShadow>
        <cylinderGeometry args={[0.05, 0.072, 4.4, 6]} />
        <meshStandardMaterial color="#344a26" roughness={0.58} />
      </instancedMesh>

      {/* ==================== DISTANT LAKESIDE VILLAGE LIGHTS & PAVILIONS ==================== */}
      {villageLights.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.18, 6, 6]} />
          <meshBasicMaterial color="#FDE68A" fog={false} />
        </mesh>
      ))}

      {[
        { pos: [-32, getValleyHeight(-32, -62), -62] as [number, number, number], rot: 0.35 },
        { pos: [34, getValleyHeight(34, -64), -64] as [number, number, number], rot: -0.4 },
      ].map((pav, i) => (
        <group key={i} position={pav.pos} rotation={[0, pav.rot, 0]}>
          <mesh position={[0, 1.4, 0]}>
            <boxGeometry args={[5.2, 2.8, 4.2]} />
            <meshStandardMaterial color="#181c26" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.5, 2.15]}>
            <planeGeometry args={[2.2, 1.6]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0, 3.5, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[4.6, 1.8, 4]} />
            <meshStandardMaterial color="#121622" roughness={0.55} />
          </mesh>
        </group>
      ))}

      {/* ==================== DRIFTING SHORELINE & VALLEY MIST ==================== */}
      <group ref={mistGroupRef}>
        {[
          [-10.0, 0.4, -23.0, 18, 12],
          [10.0, 0.4, -23.0, 18, 12],
          [-14.5, 0.7, -42.0, 22, 16],
          [14.5, 0.7, -42.0, 22, 16],
          [0, 1.1, -64.0, 48, 22],
        ].map(([x, y, z, w, h], idx) => (
          <mesh key={idx} position={[x, y, z]} rotation={[-Math.PI / 2, 0, idx * 0.7]}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial
              map={mistTex}
              transparent
              opacity={0.2}
              depthWrite={false}
              color="#cbd5e1"
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
