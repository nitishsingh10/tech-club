import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { createBasaltTextures } from './proceduralTextures';
import { WorldScenery } from './WorldScenery';

export function SceneEnvironment() {
  const basalt = useMemo(() => createBasaltTextures(), []);

  return (
    <>
      {/* Bright Golden-Blue Dawn Atmosphere */}
      <color attach="background" args={['#3b4b75']} />
      <fog attach="fog" args={['#7d6e84', 60, 162]} />

      {/* Bright Dawn Environment reflections */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={3.0}
            color="#e0f2fe"
            scale={[30, 16, 1]}
            position={[0, 16, -10]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={3.2}
            color="#fed7aa"
            scale={[28, 10, 1]}
            position={[12, 6, -45]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FDE68A"
            scale={[18, 8, 1]}
            position={[-16, 5, -36]}
            rotation={[0, Math.PI / 2.4, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#F5B971"
            scale={[18, 8, 1]}
            position={[16, 6, -36]}
            rotation={[0, -Math.PI / 2.4, 0]}
          />
        </group>
      </Environment>

      {/* Clear morning sky bounce + lush ground fill */}
      <hemisphereLight args={['#bae6fd', '#3a4f2c', 1.38]} />

      {/* Warm Golden Dawn Sunlight casting crisp shadows across the valley */}
      <directionalLight
        position={[24, 24, -42]}
        intensity={2.75}
        color="#ffdfb8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={95}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
      />

      {/* Cool morning sky frontal fill so architecture & Eagle textures read crisply */}
      <directionalLight position={[-16, 22, 26]} intensity={1.35} color="#dbeafe" />

      <WorldScenery />

      {/* ==================== COURTYARD PAVING (WITH RIVER GAP!) ==================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 8.35]} receiveShadow>
        <planeGeometry args={[21, 51.3]} />
        <meshStandardMaterial
          map={basalt.map}
          normalMap={basalt.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={basalt.roughnessMap}
          roughness={0.88}
          metalness={0.2}
          envMapIntensity={1.55}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -43.35]} receiveShadow>
        <planeGeometry args={[42, 29.3]} />
        <meshStandardMaterial
          map={basalt.map}
          normalMap={basalt.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={basalt.roughnessMap}
          roughness={0.88}
          metalness={0.2}
          envMapIntensity={1.55}
        />
      </mesh>

      {/* Central Stone Flagstone Avenue */}
      {[
        { z: 8.35, len: 51.3 },
        { z: -42.5, len: 27.6 },
      ].map((seg, i) => (
        <group key={i} position={[0, 0.015, seg.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[3.6, seg.len]} />
            <meshStandardMaterial color="#272e42" roughness={0.58} metalness={0.16} />
          </mesh>
          {[-1.88, 1.88].map((x) => (
            <mesh key={x} position={[x, 0.035, 0]} receiveShadow>
              <boxGeometry args={[0.16, 0.07, seg.len]} />
              <meshStandardMaterial color="#3c455f" roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Rear Sanctuary Balustrade looking out over the Lake */}
      <group position={[0, 0, -56.5]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[42, 0.9, 0.6]} />
          <meshStandardMaterial color="#252c3d" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[42.4, 0.14, 0.78]} />
          <meshStandardMaterial color="#384158" roughness={0.7} />
        </mesh>
      </group>
    </>
  );
}
