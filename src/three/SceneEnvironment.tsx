import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { createBasaltTextures } from './proceduralTextures';
import { WorldScenery } from './WorldScenery';

export function SceneEnvironment() {
  const basalt = useMemo(() => createBasaltTextures(), []);

  return (
    <>
      {/* Gentle nocturnal valley haze so mountains & trees stay visible, never a black void */}
      <color attach="background" args={['#0d0f18']} />
      <fog attach="fog" args={['#12101a', 46, 132]} />

      {/* Pre-baked static HDRI environment for crisp reflections on stone, water, metal */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#cbd5e1"
            scale={[26, 14, 1]}
            position={[0, 14, -10]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={2.4}
            color="#E11D48"
            scale={[12, 12, 1]}
            position={[0, 9, -32]}
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FDE68A"
            scale={[16, 8, 1]}
            position={[-16, 5, -36]}
            rotation={[0, Math.PI / 2.4, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#F5B971"
            scale={[16, 8, 1]}
            position={[16, 6, -36]}
            rotation={[0, -Math.PI / 2.4, 0]}
          />
        </group>
      </Environment>

      {/* Atmospheric skylight + mossy valley bounce */}
      <hemisphereLight args={['#94a3b8', '#1b2614', 0.58]} />

      {/* Crisp moonlit key directional light casting grounded shadows */}
      <directionalLight
        position={[18, 28, 14]}
        intensity={1.65}
        color="#f8fafc"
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

      {/* Crimson moon horizon rim light */}
      <directionalLight position={[0, 14, -70]} intensity={1.15} color="#E11D48" />

      {/* Full Surrounding Real-World Mountain Valley, Sky Dome, Trees, Ponds & Boulders */}
      <WorldScenery />

      {/* ==================== CRIMSON MOON ON VALLEY HORIZON ==================== */}
      <group position={[0, 15.5, -94]}>
        <mesh>
          <circleGeometry args={[8.5, 48]} />
          <meshBasicMaterial color="#E11D48" fog={false} />
        </mesh>
        <mesh position={[0, 0, -0.25]}>
          <circleGeometry args={[15.5, 48]} />
          <meshBasicMaterial color="#E11D48" transparent opacity={0.18} fog={false} />
        </mesh>
      </group>

      {/* ==================== STONE COURTYARD PAVING (INSIDE VALLEY) ==================== */}
      {/* Corridor Courtyard Floor (z: +34 to -22) with Rain Puddles & Normal Map */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 6]} receiveShadow>
        <planeGeometry args={[21, 56]} />
        <meshStandardMaterial
          map={basalt.map}
          normalMap={basalt.normalMap}
          normalScale={new THREE.Vector2(1.15, 1.15)}
          roughnessMap={basalt.roughnessMap}
          roughness={0.95}
          metalness={0.22}
          envMapIntensity={1.6}
        />
      </mesh>

      {/* Wide Events Sanctuary Plaza Floor (z: -22 to -58) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -40]} receiveShadow>
        <planeGeometry args={[42, 36]} />
        <meshStandardMaterial
          map={basalt.map}
          normalMap={basalt.normalMap}
          normalScale={new THREE.Vector2(1.15, 1.15)}
          roughnessMap={basalt.roughnessMap}
          roughness={0.95}
          metalness={0.22}
          envMapIntensity={1.6}
        />
      </mesh>

      {/* Central Stone Flagstone Avenue + Stepping Slabs */}
      <group position={[0, 0.015, -12]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3.6, 82]} />
          <meshStandardMaterial color="#181c28" roughness={0.62} metalness={0.15} />
        </mesh>
        {[-1.88, 1.88].map((x) => (
          <mesh key={x} position={[x, 0.035, 0]} receiveShadow>
            <boxGeometry args={[0.16, 0.07, 82]} />
            <meshStandardMaterial color="#272c3d" roughness={0.78} />
          </mesh>
        ))}
      </group>

      {/* Arched Timber & Crimson Rail Bridge crossing between the Reflecting Pools (z = -23.5) */}
      <group position={[0, 0.14, -23.5]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4.2, 0.22, 10.2]} />
          <meshStandardMaterial color="#2c1b12" roughness={0.65} />
        </mesh>
        {[-2.05, 2.05].map((rx) => (
          <group key={rx} position={[rx, 0.48, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.12, 0.1, 10.2]} />
              <meshStandardMaterial color="#9F1239" roughness={0.4} />
            </mesh>
            {[-4.6, -2.3, 0, 2.3, 4.6].map((pz) => (
              <mesh key={pz} position={[0, -0.18, pz]} castShadow>
                <boxGeometry args={[0.14, 0.65, 0.14]} />
                <meshStandardMaterial color="#1a120d" roughness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Rear Sanctuary Terrace Wall closing off the Plaza in front of the forest */}
      <group position={[0, 0, -56.5]}>
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[42, 1.4, 1.2]} />
          <meshStandardMaterial color="#161a24" roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[42.4, 0.18, 1.4]} />
          <meshStandardMaterial color="#232836" roughness={0.75} />
        </mesh>
      </group>
    </>
  );
}
