import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { createBasaltTextures } from './proceduralTextures';

export function SceneEnvironment() {
  const basalt = useMemo(() => createBasaltTextures(), []);

  return (
    <>
      {/* Obsidian Night sky matching #06070B */}
      <color attach="background" args={['#06070B']} />
      <fog attach="fog" args={['#06070B', 24, 92]} />

      {/* Pre-baked static studio HDRI environment (frames=1 -> zero per-frame GPU cost!) */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          {/* Cool moonlit zenith */}
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#cbd5e1"
            scale={[24, 12, 1]}
            position={[0, 14, -10]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          {/* Crimson moon rim */}
          <Lightformer
            form="circle"
            intensity={2.2}
            color="#E11D48"
            scale={[10, 10, 1]}
            position={[0, 8, -30]}
          />
          {/* Warm lantern bounce (Dojo side) */}
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#FDE68A"
            scale={[14, 7, 1]}
            position={[-16, 4, -36]}
            rotation={[0, Math.PI / 2.4, 0]}
          />
          {/* Warm gold rim (Garuda side) */}
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#F5B971"
            scale={[14, 8, 1]}
            position={[16, 6, -36]}
            rotation={[0, -Math.PI / 2.4, 0]}
          />
        </group>
      </Environment>

      {/* Natural nocturnal sky + mossy ground bounce */}
      <hemisphereLight args={['#94a3b8', '#1A2212', 0.42]} />

      {/* Single crisp 1024x1024 directional key light for clean shadows at 60fps */}
      <directionalLight
        position={[16, 26, 12]}
        intensity={1.45}
        color="#f1f5f9"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={90}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
      />

      {/* Subtle crimson moon rim backlight */}
      <directionalLight position={[0, 14, -65]} intensity={0.95} color="#E11D48" />

      {/* ==================== CRIMSON MOON HORIZON ==================== */}
      <group position={[0, 13.5, -78]}>
        <mesh>
          <circleGeometry args={[7.2, 48]} />
          <meshBasicMaterial color="#E11D48" fog={false} />
        </mesh>
        <mesh position={[0, 0, -0.2]}>
          <circleGeometry args={[12.5, 48]} />
          <meshBasicMaterial color="#E11D48" transparent opacity={0.14} fog={false} />
        </mesh>
      </group>

      {/* ==================== WET DARK STONE COURTYARD FLOOR ==================== */}
      {/* Uses fast PBR specular + Environment reflections (0 extra render passes!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -16]} receiveShadow>
        <planeGeometry args={[130, 140]} />
        <meshStandardMaterial
          map={basalt.map}
          roughnessMap={basalt.roughnessMap}
          color="#0B0D14"
          roughness={0.28}
          metalness={0.42}
          envMapIntensity={1.25}
        />
      </mesh>

      {/* Real-life stone flagstone walkway leading from Gateway to Sanctuary Plaza */}
      <group position={[0, 0.01, -10]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3.8, 74]} />
          <meshStandardMaterial color="#12151f" roughness={0.58} metalness={0.18} />
        </mesh>
        {/* Subtle stone curb edging */}
        {[-1.95, 1.95].map((x) => (
          <mesh key={x} position={[x, 0.03, 0]} receiveShadow>
            <boxGeometry args={[0.14, 0.06, 74]} />
            <meshStandardMaterial color="#1f2433" roughness={0.72} metalness={0.15} />
          </mesh>
        ))}
      </group>

      {/* Distant dark mossy hills framing the sanctuary horizon (echoing hero_sanctuary) */}
      <group position={[0, 0, -64]}>
        <mesh position={[-28, 1.8, 4]} rotation={[0, 0.15, 0]} receiveShadow>
          <coneGeometry args={[22, 7.5, 7]} />
          <meshStandardMaterial color="#12180e" roughness={0.95} />
        </mesh>
        <mesh position={[30, 2.2, 6]} rotation={[0, -0.2, 0]} receiveShadow>
          <coneGeometry args={[24, 8.2, 7]} />
          <meshStandardMaterial color="#10150d" roughness={0.95} />
        </mesh>
      </group>
    </>
  );
}
