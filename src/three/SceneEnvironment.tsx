import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { createBasaltTextures } from './proceduralTextures';
import { WorldScenery } from './WorldScenery';

export function SceneEnvironment() {
  const basalt = useMemo(() => createBasaltTextures(), []);

  return (
    <>
      {/* Luminous twilight indigo-violet valley atmosphere */}
      <color attach="background" args={['#141c33']} />
      <fog attach="fog" args={['#2b2c4a', 54, 145]} />

      {/* Bright moonlit twilight Environment reflections */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#bfdbfe"
            scale={[28, 14, 1]}
            position={[0, 14, -10]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={3.0}
            color="#e2e8f0"
            scale={[14, 14, 1]}
            position={[-14, 12, -32]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#a78bfa"
            scale={[22, 8, 1]}
            position={[0, 4, -45]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#FDE68A"
            scale={[16, 8, 1]}
            position={[-16, 5, -36]}
            rotation={[0, Math.PI / 2.4, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#F5B971"
            scale={[16, 8, 1]}
            position={[16, 6, -36]}
            rotation={[0, -Math.PI / 2.4, 0]}
          />
        </group>
      </Environment>

      {/* Brighter natural moonlight + twilight sky fill */}
      <hemisphereLight args={['#a5b4fc', '#24331d', 1.1]} />

      {/* Crisp bright Full Moon key directional light */}
      <directionalLight
        position={[-16, 28, -22]}
        intensity={2.35}
        color="#f1f5f9"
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

      {/* Warm frontal fill so architecture & Eagle plumage stay crisp and well-lit */}
      <directionalLight position={[14, 18, 28]} intensity={1.05} color="#cbd5e1" />

      {/* Full Valley Terrain, Twilight Sky, Comet, Full Moon, Flowing River & Arched Bridge */}
      <WorldScenery />

      {/* ==================== RAIN-SLICKED COURTYARD PAVING (WITH RIVER GAP!) ==================== */}
      {/* North/Entry Shore Courtyard Floor (z: +34 to -17.3) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 8.35]} receiveShadow>
        <planeGeometry args={[21, 51.3]} />
        <meshStandardMaterial
          map={basalt.map}
          normalMap={basalt.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={basalt.roughnessMap}
          roughness={0.9}
          metalness={0.22}
          envMapIntensity={1.65}
        />
      </mesh>

      {/* South/Sanctuary Shore Events Plaza Floor (z: -28.7 to -58) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -43.35]} receiveShadow>
        <planeGeometry args={[42, 29.3]} />
        <meshStandardMaterial
          map={basalt.map}
          normalMap={basalt.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={basalt.roughnessMap}
          roughness={0.9}
          metalness={0.22}
          envMapIntensity={1.65}
        />
      </mesh>

      {/* Central Stone Flagstone Avenue (stops cleanly at the riverbanks) */}
      {[
        { z: 8.35, len: 51.3 },
        { z: -42.5, len: 27.6 },
      ].map((seg, i) => (
        <group key={i} position={[0, 0.015, seg.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[3.6, seg.len]} />
            <meshStandardMaterial color="#1f2536" roughness={0.58} metalness={0.18} />
          </mesh>
          {[-1.88, 1.88].map((x) => (
            <mesh key={x} position={[x, 0.035, 0]} receiveShadow>
              <boxGeometry args={[0.16, 0.07, seg.len]} />
              <meshStandardMaterial color="#30384e" roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Rear Sanctuary Balustrade looking out over the Mountain Lake */}
      <group position={[0, 0, -56.5]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[42, 0.9, 0.6]} />
          <meshStandardMaterial color="#1d2230" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[42.4, 0.14, 0.78]} />
          <meshStandardMaterial color="#2c3347" roughness={0.72} />
        </mesh>
      </group>
    </>
  );
}
