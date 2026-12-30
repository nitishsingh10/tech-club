import { useMemo } from 'react';
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { createBasaltTextures } from './proceduralTextures';

export function SceneEnvironment() {
  const basalt = useMemo(() => createBasaltTextures(), []);

  return (
    <>
      <color attach="background" args={['#040711']} />
      <fog attach="fog" args={['#040711', 26, 98]} />

      {/* Studio + Architectural HDRI Environment for realistic metallic & glass reflections */}
      <Environment resolution={512} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          {/* Cool overhead architectural skylight */}
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#93c5fd"
            scale={[24, 12, 1]}
            position={[0, 14, -10]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          {/* Crisp cyan gateway rim */}
          <Lightformer
            form="ring"
            intensity={2.8}
            color="#38bdf8"
            scale={[10, 10, 1]}
            position={[0, 6, 18]}
          />
          {/* Warm amber bounce from Coding Dojo (left) */}
          <Lightformer
            form="rect"
            intensity={2.5}
            color="#fb923c"
            scale={[16, 8, 1]}
            position={[-18, 5, -38]}
            rotation={[0, Math.PI / 2.4, 0]}
          />
          {/* Golden Garuda rim highlight (right) */}
          <Lightformer
            form="rect"
            intensity={3.0}
            color="#fbbf24"
            scale={[16, 10, 1]}
            position={[18, 8, -38]}
            rotation={[0, -Math.PI / 2.4, 0]}
          />
          {/* Soft cool horizon fill */}
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#1e293b"
            scale={[40, 6, 1]}
            position={[0, 2, -55]}
          />
        </group>
      </Environment>

      {/* Balanced ambient + hemisphere fill */}
      <hemisphereLight args={['#3b82f6', '#0b0f1c', 0.45]} />

      {/* Main high-resolution shadow-casting key light */}
      <directionalLight
        position={[18, 28, 14]}
        intensity={1.75}
        color="#e0f2fe"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={2}
        shadow-camera-far={95}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
      />

      {/* Cool rim backlight from behind the plaza */}
      <directionalLight position={[-14, 18, -62]} intensity={0.85} color="#6366f1" />

      {/* Subtle atmospheric digital dust motes */}
      <Sparkles
        count={140}
        scale={[44, 14, 78]}
        position={[0, 5, -14]}
        size={1.7}
        speed={0.28}
        opacity={0.45}
        color="#7dd3fc"
      />

      {/* Reflective architectural dark basalt courtyard floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -14]} receiveShadow>
        <planeGeometry args={[140, 150]} />
        <MeshReflectorMaterial
          blur={[320, 110]}
          resolution={1024}
          mixBlur={0.85}
          mixStrength={48}
          roughness={0.34}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0a0f1c"
          metalness={0.68}
          mirror={0.72}
          roughnessMap={basalt.roughnessMap}
          map={basalt.map}
        />
      </mesh>

      {/* Luminous central axial runway guiding the user's eye from Gateway -> Domains -> Plaza */}
      <group position={[0, 0.012, -10]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[4.4, 76]} />
          <meshStandardMaterial
            color="#0b1120"
            roughness={0.25}
            metalness={0.85}
          />
        </mesh>
        {/* Left & Right glowing guide rails */}
        {[-2.25, 2.25].map((x) => (
          <mesh key={x} position={[x, 0.02, 0]}>
            <boxGeometry args={[0.06, 0.03, 76]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* MSAA-preserving Postprocessing (multisampling=4 keeps crisp anti-aliasing!) */}
      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.08}
          luminanceSmoothing={0.25}
          intensity={0.42}
        />
        <Vignette eskil={false} offset={0.26} darkness={0.46} />
      </EffectComposer>
    </>
  );
}
