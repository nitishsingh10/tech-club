import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/**
 * Deterministic pseudo-random helper so foliage placement is consistent & reproducible.
 */
function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Computes natural valley height at world (x, z):
 * - Flat along the central avenue (|x| < 10.5, z > -24) and Events Plaza (|x| < 21, -56 < z < -22)
 * - Rises smoothly into rolling mossy hills and mountain ridges all around the perimeter!
 */
function getValleyHeight(x: number, z: number): number {
  // Distance outside the playable courtyard/plaza corridor
  const inPlazaZ = z < -21 && z > -58;
  const flatHalfWidth = inPlazaZ ? 20.5 : 10.5;
  const dx = Math.max(0, Math.abs(x) - flatHalfWidth);

  let dz = 0;
  if (z < -56) dz = -56 - z;
  else if (z > 32) dz = z - 32;

  const distFromFlat = Math.hypot(dx, dz);
  if (distFromFlat <= 0.1) return -0.04;

  // Smooth rolling hill curve + organic ridge noise
  const slope = Math.pow(Math.min(distFromFlat / 28, 1.4), 1.45) * 14.5;
  const ridge =
    Math.sin(x * 0.11 + z * 0.08) * 1.6 +
    Math.cos(x * 0.23 - z * 0.17) * 0.75 +
    Math.sin(x * 0.05 - z * 0.04) * 2.2;

  const blend = Math.min(1, distFromFlat / 6);
  return -0.04 + (slope + Math.max(0, ridge) * 0.9) * blend;
}

export function WorldScenery() {
  const pineTrunkRef = useRef<THREE.InstancedMesh>(null);
  const pineCanopyLowerRef = useRef<THREE.InstancedMesh>(null);
  const pineCanopyUpperRef = useRef<THREE.InstancedMesh>(null);
  const mapleTrunkRef = useRef<THREE.InstancedMesh>(null);
  const mapleCrownRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const bambooRef = useRef<THREE.InstancedMesh>(null);

  // 1. Custom Gradient Sky Dome shader (replaces empty black void with deep atmospheric night sky)
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#04060d') },
        midColor: { value: new THREE.Color('#0c111f') },
        horizonColor: { value: new THREE.Color('#23111c') },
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

  // 2. Sculpted Valley Terrain Geometry with vertex colors (mossy grass, slate rock, forest soil)
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(170, 175, 96, 96);
    geo.rotateX(-Math.PI / 2);
    // Shift terrain to surround the entire path from z = +45 to z = -130
    geo.translate(0, 0, -36);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const mossCol = new THREE.Color('#1c2614');
    const deepForestCol = new THREE.Color('#0e140b');
    const rockCol = new THREE.Color('#1a1e28');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getValleyHeight(x, z);
      pos.setY(i, y);

      if (y < 0.25) {
        tmp.copy(deepForestCol);
      } else if (y < 5.5) {
        const n = seededRandom(i * 0.37);
        tmp.copy(mossCol).lerp(deepForestCol, n * 0.55);
      } else {
        const rockMix = Math.min(1, (y - 5.5) / 8.5);
        tmp.copy(mossCol).lerp(rockCol, rockMix);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 3. Generate tree, maple, rock & bamboo transforms outside the playable avenue
  const { pines, maples, rocks, bamboos, stars } = useMemo(() => {
    const pineList: { pos: [number, number, number]; scale: number; rot: number }[] = [];
    const mapleList: { pos: [number, number, number]; scale: number; rot: number }[] = [];
    const rockList: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    const bambooList: { pos: [number, number, number]; scaleY: number; rotZ: number }[] = [];

    // Populate surrounding hills & courtyard edges with Pine/Cedar trees
    for (let i = 0; i < 95; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 32 - seededRandom(i * 3.1) * 106;
      const inPlaza = z < -20 && z > -58;
      const minX = inPlaza ? 21.5 : 11.2;
      const x = side * (minX + seededRandom(i * 5.7) * 34);
      const y = getValleyHeight(x, z);
      const scale = 0.85 + seededRandom(i * 7.3) * 1.15;
      pineList.push({ pos: [x, y, z], scale, rot: seededRandom(i * 2.1) * Math.PI * 2 });
    }

    // Back valley treeline closing off the horizon behind the plaza
    for (let i = 0; i < 24; i++) {
      const x = -48 + i * 4.2 + (seededRandom(i + 200) - 0.5) * 2.5;
      const z = -60 - seededRandom(i + 300) * 18;
      const y = getValleyHeight(x, z);
      const scale = 1.0 + seededRandom(i + 400) * 1.1;
      pineList.push({ pos: [x, y, z], scale, rot: seededRandom(i + 500) * Math.PI * 2 });
    }

    // Japanese Crimson Maple (Momiji) accent trees near Gateway, Dojo & Garuda
    const mapleSpots: [number, number][] = [
      [-9.8, 19.5],
      [9.8, 19.5],
      [-10.5, 9.5],
      [10.5, 9.5],
      [-10.5, -18.5],
      [10.5, -18.5],
      [-21.5, -36.5],
      [-22.0, -49.0],
      [21.5, -36.5],
      [22.0, -49.0],
      [-6.2, -55.5],
      [6.2, -55.5],
      [-15.5, -56.5],
      [15.5, -56.5],
    ];
    mapleSpots.forEach(([x, z], idx) => {
      const y = getValleyHeight(x, z);
      mapleList.push({
        pos: [x, y, z],
        scale: 0.9 + seededRandom(idx + 90) * 0.45,
        rot: seededRandom(idx + 120) * Math.PI * 2,
      });
    });

    // Mossy Boulders tucked along walls, hillsides & Garuda cliff
    for (let i = 0; i < 42; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 26 - seededRandom(i * 4.3 + 11) * 86;
      const inPlaza = z < -21 && z > -56;
      const baseOffset = inPlaza ? 19.0 : 9.8;
      const x = side * (baseOffset + seededRandom(i * 6.1 + 19) * 12);
      const y = getValleyHeight(x, z);
      const s = 0.7 + seededRandom(i * 8.9) * 1.4;
      rockList.push({
        pos: [x, y + s * 0.25, z],
        scale: [s * 1.25, s * 0.75, s],
        rot: seededRandom(i * 3.3) * Math.PI,
      });
    }

    // Bamboo clusters flanking the Gateway & Dojo path
    const bambooCenters: [number, number][] = [
      [-9.2, 13.0],
      [9.2, 13.0],
      [-9.4, -8.5],
      [9.4, -8.5],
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
          scaleY: 0.8 + seededRandom(gIdx * 10 + b + 99) * 0.6,
          rotZ: (seededRandom(b + gIdx) - 0.5) * 0.08,
        });
      }
    });

    // Crisp starfield points high in the sky dome
    const starPositions = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) {
      const theta = seededRandom(i * 1.7) * Math.PI * 2;
      const phi = seededRandom(i * 2.9) * (Math.PI * 0.42); // Upper hemisphere only
      const r = 105;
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

  // Populate InstancedMeshes once on mount (zero per-frame JS work!)
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    if (pineTrunkRef.current && pineCanopyLowerRef.current && pineCanopyUpperRef.current) {
      pines.forEach((p, i) => {
        // Trunk
        dummy.position.set(p.pos[0], p.pos[1] + 1.3 * p.scale, p.pos[2]);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        pineTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        // Lower canopy tier
        dummy.position.set(p.pos[0], p.pos[1] + 3.2 * p.scale, p.pos[2]);
        dummy.updateMatrix();
        pineCanopyLowerRef.current!.setMatrixAt(i, dummy.matrix);

        // Upper canopy tier
        dummy.position.set(p.pos[0], p.pos[1] + 4.9 * p.scale, p.pos[2]);
        dummy.updateMatrix();
        pineCanopyUpperRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pineTrunkRef.current.instanceMatrix.needsUpdate = true;
      pineCanopyLowerRef.current.instanceMatrix.needsUpdate = true;
      pineCanopyUpperRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mapleTrunkRef.current && mapleCrownRef.current) {
      maples.forEach((m, i) => {
        dummy.position.set(m.pos[0], m.pos[1] + 1.15 * m.scale, m.pos[2]);
        dummy.rotation.set(0, m.rot, 0);
        dummy.scale.set(m.scale, m.scale, m.scale);
        dummy.updateMatrix();
        mapleTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(m.pos[0], m.pos[1] + 2.85 * m.scale, m.pos[2]);
        dummy.scale.set(m.scale * 1.2, m.scale * 0.85, m.scale * 1.2);
        dummy.updateMatrix();
        mapleCrownRef.current!.setMatrixAt(i, dummy.matrix);
      });
      mapleTrunkRef.current.instanceMatrix.needsUpdate = true;
      mapleCrownRef.current.instanceMatrix.needsUpdate = true;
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

  return (
    <group>
      {/* Atmospheric Night Sky Dome */}
      <mesh position={[0, 0, -20]} material={skyMaterial}>
        <sphereGeometry args={[128, 32, 24]} />
      </mesh>

      {/* Subtle Crisp Night Stars */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[stars, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#F4F4F0"
          size={0.38}
          sizeAttenuation
          transparent
          opacity={0.7}
          fog={false}
        />
      </points>

      {/* Sculpted Mountain Valley Terrain (replaces empty surrounding void) */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
      </mesh>

      {/* ==================== COURTYARD STONE RETAINING WALLS & PONDS ==================== */}
      {/* Low mossy stone garden walls lining the approach corridor (z: +32 to -22) */}
      {[-9.6, 9.6].map((x) => (
        <group key={x} position={[x, 0, 5]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.75, 1.1, 54]} />
            <meshStandardMaterial color="#1b1f29" roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.14, 54.2]} />
            <meshStandardMaterial color="#262b38" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Low stone retaining walls framing the wide Events Plaza (x: ±20.4, z: -22 to -56.5) */}
      {[-20.4, 20.4].map((x) => (
        <group key={x} position={[x, 0, -39.2]}>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.85, 1.3, 35]} />
            <meshStandardMaterial color="#171b24" roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.02, 0.16, 35.2]} />
            <meshStandardMaterial color="#242937" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Tranquil Dark Reflecting Courtyard Pools flanking the bridge into Events Plaza */}
      {[-5.4, 5.4].map((x) => (
        <group key={x} position={[x, 0.02, -23.5]}>
          {/* Stone basin border */}
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <boxGeometry args={[6.4, 0.1, 10.6]} />
            <meshStandardMaterial color="#181c24" roughness={0.82} />
          </mesh>
          {/* Glossy dark water reflecting the sky, moon & lanterns */}
          <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[5.8, 10.0]} />
            <meshStandardMaterial
              color="#070b14"
              roughness={0.07}
              metalness={0.85}
              envMapIntensity={1.9}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== INSTANCED REAL-WORLD TREES & NATURE ==================== */}
      {/* Cedar / Pine Trees */}
      <instancedMesh ref={pineTrunkRef} args={[undefined, undefined, pines.length]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 2.8, 7]} />
        <meshStandardMaterial color="#231812" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={pineCanopyLowerRef} args={[undefined, undefined, pines.length]} castShadow>
        <coneGeometry args={[1.55, 3.2, 7]} />
        <meshStandardMaterial color="#132114" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={pineCanopyUpperRef} args={[undefined, undefined, pines.length]} castShadow>
        <coneGeometry args={[1.15, 2.8, 7]} />
        <meshStandardMaterial color="#1a2c19" roughness={0.86} />
      </instancedMesh>

      {/* Crimson Maple Accent Trees */}
      <instancedMesh ref={mapleTrunkRef} args={[undefined, undefined, maples.length]} castShadow>
        <cylinderGeometry args={[0.12, 0.19, 2.4, 7]} />
        <meshStandardMaterial color="#2a1b14" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={mapleCrownRef} args={[undefined, undefined, maples.length]} castShadow>
        <dodecahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial color="#5c1322" roughness={0.82} />
      </instancedMesh>

      {/* Mossy Garden Boulders */}
      <instancedMesh ref={rockRef} args={[undefined, undefined, rocks.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#20252e" roughness={0.92} />
      </instancedMesh>

      {/* Bamboo Stalks */}
      <instancedMesh ref={bambooRef} args={[undefined, undefined, bamboos.length]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 4.4, 6]} />
        <meshStandardMaterial color="#2b3d20" roughness={0.65} />
      </instancedMesh>

      {/* ==================== DISTANT VALLEY PAVILION SILHOUETTES ==================== */}
      {/* Adds real-world depth & scale on the surrounding mountain ridges */}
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
            <meshStandardMaterial
              color="#FDE68A"
              emissive="#F5B971"
              emissiveIntensity={0.85}
            />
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
