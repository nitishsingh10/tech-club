import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createAshlarStonePBR,
  createMapleBranchTexture,
  createMistTexture,
  createPineBranchTexture,
  fbm2D,
} from './proceduralTextures';

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function getValleyHeight(x: number, z: number): number {
  const inPlazaZ = z < -21 && z > -58;
  const flatHalfWidth = inPlazaZ ? 20.5 : 10.5;
  const dx = Math.max(0, Math.abs(x) - flatHalfWidth);

  let dz = 0;
  if (z < -56) dz = -56 - z;
  else if (z > 32) dz = z - 32;

  const distFromFlat = Math.hypot(dx, dz);
  if (distFromFlat <= 0.1) return -0.04;

  const slope = Math.pow(Math.min(distFromFlat / 28, 1.45), 1.45) * 15.0;
  const ridge =
    Math.sin(x * 0.11 + z * 0.08) * 1.7 +
    Math.cos(x * 0.23 - z * 0.17) * 0.8 +
    Math.sin(x * 0.05 - z * 0.04) * 2.3;

  const blend = Math.min(1, distFromFlat / 6);
  return -0.04 + (slope + Math.max(0, ridge) * 0.9) * blend;
}

/**
 * Generates an organic multi-octave rock strata crag geometry (not a toy dodecahedron).
 */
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
    // Flatten base slightly so boulders sit naturally in soil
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
  const pineTex = useMemo(() => createPineBranchTexture(), []);
  const mapleTex = useMemo(() => createMapleBranchTexture(), []);
  const mistTex = useMemo(() => createMistTexture(), []);
  const rockGeo = useMemo(() => createOrganicRockGeometry(), []);

  // 1. Atmospheric Night Sky Dome
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#04060d') },
        midColor: { value: new THREE.Color('#0d1221') },
        horizonColor: { value: new THREE.Color('#27111d') },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition - vec3(0.0, -8.0, -15.0)).y;
          vec3 col = mix(horizonColor, midColor, smoothstep(-0.04, 0.22, h));
          col = mix(col, topColor, smoothstep(0.20, 0.72, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  // 2. Unreal-style GLSL Animated Fresnel Water Shader for Courtyard Pools
  const waterMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMoonDir: { value: new THREE.Vector3(0, 0.24, -0.97).normalize() },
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
          // Dual-frequency organic water ripples
          vec2 p = vWorldPos.xz;
          float w1 = sin(p.x * 3.2 + uTime * 1.1) * cos(p.y * 2.8 - uTime * 0.9);
          float w2 = sin(p.x * 7.5 - uTime * 1.6 + p.y * 4.1) * 0.5;
          vec3 N = normalize(vec3((w1 + w2) * 0.045, 1.0, (w1 - w2) * 0.045));

          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);

          vec3 deepWater = vec3(0.02, 0.035, 0.055);
          vec3 skyReflect = vec3(0.14, 0.09, 0.14);
          vec3 col = mix(deepWater, skyReflect, clamp(fresnel * 1.35, 0.0, 1.0));

          // Crimson Moon specular shimmer path across the ripples
          vec3 H = normalize(uMoonDir + V);
          float moonSpec = pow(max(dot(N, H), 0.0), 72.0);
          col += vec3(0.88, 0.14, 0.28) * moonSpec * 1.15;

          // Subtle warm lantern rim reflection near edges
          float edgeGlow = smoothstep(0.3, 0.5, abs(vUv.x - 0.5));
          col += vec3(0.95, 0.72, 0.42) * edgeGlow * 0.07;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  // 3. Sculpted Valley Terrain with Normal-like multi-scale rock/moss shading
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(170, 175, 112, 112);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -36);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const mossCol = new THREE.Color('#1c2614');
    const deepForestCol = new THREE.Color('#0c1109');
    const rockCol = new THREE.Color('#1c2029');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getValleyHeight(x, z);
      pos.setY(i, y);

      const n = fbm2D(x * 0.12 + 5, z * 0.12 + 9, 3);
      if (y < 0.25) {
        tmp.copy(deepForestCol);
      } else if (y < 5.2) {
        tmp.copy(mossCol).lerp(deepForestCol, n * 0.65);
      } else {
        const rockMix = Math.min(1, (y - 5.2) / 8.0);
        tmp.copy(mossCol).lerp(rockCol, rockMix * (0.7 + n * 0.3));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 4. Generate botanical tree, boulder, bamboo & star transforms
  const CARDS_PER_PINE = 8;
  const CARDS_PER_MAPLE = 6;

  const { pines, maples, rocks, bamboos, stars } = useMemo(() => {
    const pineList: { pos: [number, number, number]; scale: number; rot: number }[] = [];
    const mapleList: { pos: [number, number, number]; scale: number; rot: number }[] = [];
    const rockList: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    const bambooList: { pos: [number, number, number]; scaleY: number; rotZ: number }[] = [];

    for (let i = 0; i < 82; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 30 - seededRandom(i * 3.1) * 102;
      const inPlaza = z < -20 && z > -58;
      const minX = inPlaza ? 21.8 : 11.4;
      const x = side * (minX + seededRandom(i * 5.7) * 32);
      const y = getValleyHeight(x, z);
      const scale = 0.9 + seededRandom(i * 7.3) * 1.1;
      pineList.push({ pos: [x, y, z], scale, rot: seededRandom(i * 2.1) * Math.PI * 2 });
    }

    for (let i = 0; i < 22; i++) {
      const x = -46 + i * 4.3 + (seededRandom(i + 200) - 0.5) * 2.4;
      const z = -60 - seededRandom(i + 300) * 18;
      const y = getValleyHeight(x, z);
      const scale = 1.0 + seededRandom(i + 400) * 1.0;
      pineList.push({ pos: [x, y, z], scale, rot: seededRandom(i + 500) * Math.PI * 2 });
    }

    const mapleSpots: [number, number][] = [
      [-9.8, 19.5],
      [9.8, 19.5],
      [-10.6, 8.5],
      [10.6, 8.5],
      [-10.6, -18.5],
      [10.6, -18.5],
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

    for (let i = 0; i < 38; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 25 - seededRandom(i * 4.3 + 11) * 84;
      const inPlaza = z < -21 && z > -56;
      const baseOffset = inPlaza ? 19.2 : 10.0;
      const x = side * (baseOffset + seededRandom(i * 6.1 + 19) * 11);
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

    const starPositions = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) {
      const theta = seededRandom(i * 1.7) * Math.PI * 2;
      const phi = seededRandom(i * 2.9) * (Math.PI * 0.42);
      const r = 108;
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

        // Place 8 crossed botanical branch cards per pine tree (tiered from wide base to crown)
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
    waterMaterial.uniforms.uTime.value = t;
    if (mistGroupRef.current) {
      mistGroupRef.current.children.forEach((child, idx) => {
        child.position.x += Math.sin(t * 0.15 + idx) * 0.004;
      });
    }
  });

  return (
    <group>
      {/* Atmospheric Night Sky Dome */}
      <mesh position={[0, 0, -20]} material={skyMaterial}>
        <sphereGeometry args={[128, 32, 24]} />
      </mesh>

      {/* Night Stars */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#F4F4F0"
          size={0.36}
          sizeAttenuation
          transparent
          opacity={0.72}
          fog={false}
        />
      </points>

      {/* Sculpted Mountain Valley Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
      </mesh>

      {/* ==================== ASHLAR STONE RETAINING WALLS (NORMAL-MAPPED) ==================== */}
      {[-9.6, 9.6].map((x) => (
        <group key={x} position={[x, 0, 5]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 1.1, 54]} />
            <meshStandardMaterial
              map={ashlarPBR.map}
              normalMap={ashlarPBR.normalMap}
              normalScale={new THREE.Vector2(1.2, 1.2)}
              roughnessMap={ashlarPBR.roughnessMap}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, 1.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.14, 54.2]} />
            <meshStandardMaterial color="#252a36" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {[-20.4, 20.4].map((x) => (
        <group key={x} position={[x, 0, -39.2]}>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 1.3, 35]} />
            <meshStandardMaterial
              map={ashlarPlazaPBR.map}
              normalMap={ashlarPlazaPBR.normalMap}
              normalScale={new THREE.Vector2(1.2, 1.2)}
              roughnessMap={ashlarPlazaPBR.roughnessMap}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, 1.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.06, 0.16, 35.2]} />
            <meshStandardMaterial color="#252a36" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* ==================== ANIMATED GLSL REFLECTIVE WATER POOLS ==================== */}
      {[-5.4, 5.4].map((x) => (
        <group key={x} position={[x, 0.02, -23.5]}>
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <boxGeometry args={[6.4, 0.1, 10.6]} />
            <meshStandardMaterial
              map={ashlarPlazaPBR.map}
              normalMap={ashlarPlazaPBR.normalMap}
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]} material={waterMaterial}>
            <planeGeometry args={[5.8, 10.0]} />
          </mesh>
        </group>
      ))}

      {/* ==================== BOTANICAL INSTANCED TREES (ZERO TOY CONES!) ==================== */}
      {/* Pine Trunks */}
      <instancedMesh ref={pineTrunkRef} args={[undefined, undefined, pines.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.24, 4.6, 8]} />
        <meshStandardMaterial color="#271a13" roughness={0.94} />
      </instancedMesh>
      {/* Alpha-cutout Pine Needle Branch Clusters */}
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
          roughness={0.86}
        />
      </instancedMesh>

      {/* Maple Trunks */}
      <instancedMesh ref={mapleTrunkRef} args={[undefined, undefined, maples.length]} castShadow>
        <cylinderGeometry args={[0.08, 0.19, 3.0, 8]} />
        <meshStandardMaterial color="#2b1b15" roughness={0.92} />
      </instancedMesh>
      {/* Alpha-cutout Crimson Maple Leaf Clusters */}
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
          roughness={0.78}
        />
      </instancedMesh>

      {/* FBM-Displaced Organic Granite Crags & Boulders */}
      <instancedMesh ref={rockRef} args={[rockGeo, undefined, rocks.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={ashlarPlazaPBR.map}
          normalMap={ashlarPlazaPBR.normalMap}
          normalScale={new THREE.Vector2(1.4, 1.4)}
          roughness={0.9}
        />
      </instancedMesh>

      {/* Bamboo Stalks */}
      <instancedMesh ref={bambooRef} args={[undefined, undefined, bamboos.length]} castShadow>
        <cylinderGeometry args={[0.05, 0.072, 4.4, 6]} />
        <meshStandardMaterial color="#2d4020" roughness={0.6} />
      </instancedMesh>

      {/* ==================== DRIFTING VALLEY MIST LAYERS ==================== */}
      <group ref={mistGroupRef}>
        {[
          [-6.5, 0.45, -23.5, 16, 12],
          [6.5, 0.45, -23.5, 16, 12],
          [-14.5, 0.7, -42.0, 22, 16],
          [14.5, 0.7, -42.0, 22, 16],
          [0, 1.2, -55.0, 38, 20],
        ].map(([x, y, z, w, h], idx) => (
          <mesh key={idx} position={[x, y, z]} rotation={[-Math.PI / 2, 0, idx * 0.7]}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial
              map={mistTex}
              transparent
              opacity={0.18}
              depthWrite={false}
              color="#cbd5e1"
            />
          </mesh>
        ))}
      </group>

      {/* ==================== DISTANT VALLEY PAVILION SILHOUETTES ==================== */}
      {[
        { pos: [-32, getValleyHeight(-32, -62), -62] as [number, number, number], rot: 0.35 },
        { pos: [34, getValleyHeight(34, -64), -64] as [number, number, number], rot: -0.4 },
      ].map((pav, i) => (
        <group key={i} position={pav.pos} rotation={[0, pav.rot, 0]}>
          <mesh position={[0, 1.4, 0]}>
            <boxGeometry args={[5.2, 2.8, 4.2]} />
            <meshStandardMaterial color="#11131a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.5, 2.15]}>
            <planeGeometry args={[2.2, 1.6]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={0.85} />
          </mesh>
          <mesh position={[0, 3.5, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[4.6, 1.8, 4]} />
            <meshStandardMaterial color="#0b0d14" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
