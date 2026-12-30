import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

interface GarudaEagleProps {
  isFocused: boolean;
  onSelect: () => void;
}

/**
 * Generates an extruded tapered airfoil feather geometry for realistic layered plumage.
 */
function createFeatherGeometry(length: number, width: number, curve = 0.12) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.58, length * 0.35, width * 0.34, length * 0.82);
  shape.quadraticCurveTo(0.02, length * 1.02, 0, length);
  shape.quadraticCurveTo(-0.02, length * 1.02, -width * 0.34, length * 0.82);
  shape.quadraticCurveTo(-width * 0.58, length * 0.35, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 10,
  });

  // Gentle camber bend along the feather length
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ratio = y / length;
    pos.setZ(i, pos.getZ(i) - ratio * ratio * curve);
  }
  geo.computeVertexNormals();
  return geo;
}

export function GarudaEagle({ isFocused, onSelect }: GarudaEagleProps) {
  const [hovered, setHovered] = useState(false);
  const eagleBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const { torsoGeo, primaryFeatherGeo, secondaryFeatherGeo, tailFeatherGeo } = useMemo(() => {
    // Sculpted anatomical raptor chest & torso via LatheGeometry
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.16),
      new THREE.Vector2(0.42, 0.48),
      new THREE.Vector2(0.48, 0.88),
      new THREE.Vector2(0.44, 1.24),
      new THREE.Vector2(0.32, 1.52),
      new THREE.Vector2(0.18, 1.68),
      new THREE.Vector2(0.0, 1.74),
    ];
    const torso = new THREE.LatheGeometry(pts, 28);
    torso.scale(0.95, 1.0, 1.15);
    torso.computeVertexNormals();

    return {
      torsoGeo: torso,
      primaryFeatherGeo: createFeatherGeometry(1.55, 0.24, 0.22),
      secondaryFeatherGeo: createFeatherGeometry(1.12, 0.22, 0.15),
      tailFeatherGeo: createFeatherGeometry(1.32, 0.23, 0.12),
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const active = hovered || isFocused;

    // Subtle living eagle breathing + regal wing mantling
    if (eagleBodyRef.current) {
      eagleBodyRef.current.position.y = 4.22 + Math.sin(t * 1.6) * 0.02;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.65) * 0.16;
      headRef.current.rotation.z = Math.cos(t * 0.45) * 0.05;
    }
    if (leftWingRef.current && rightWingRef.current) {
      const spread = active ? 0.34 : 0.16;
      const flap = Math.sin(t * 1.6) * 0.03;
      leftWingRef.current.rotation.z = THREE.MathUtils.lerp(
        leftWingRef.current.rotation.z,
        spread + flap,
        0.08
      );
      rightWingRef.current.rotation.z = THREE.MathUtils.lerp(
        rightWingRef.current.rotation.z,
        -spread - flap,
        0.08
      );
    }
    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.22;
    }
  });

  const highlight = hovered || isFocused;

  const darkPlumageMat = (
    <meshStandardMaterial color="#1f1712" roughness={0.42} metalness={0.48} />
  );
  const bronzePlumageMat = (
    <meshStandardMaterial color="#4a2e16" roughness={0.35} metalness={0.62} />
  );
  const goldAccentMat = (
    <meshStandardMaterial color="#eab308" roughness={0.22} metalness={0.9} />
  );

  return (
    <group
      position={[13, 0, -45]}
      rotation={[0, -0.28, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Dramatic Golden Rim Spotlight casting sharp eagle wing shadows */}
      <spotLight
        position={[5, 14, 10]}
        angle={0.55}
        penumbra={0.6}
        intensity={highlight ? 72 : 48}
        color="#fef3c7"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <pointLight position={[0, 5.2, 2.2]} intensity={8} distance={10} color="#f59e0b" />

      {/* ==================== TIERED OBSIDIAN & GOLD SHRINE PEDESTAL ==================== */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.4, 4.9, 0.5, 8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.4, 3.85, 0.45, 8]} />
        <meshStandardMaterial color="#172033" roughness={0.32} metalness={0.82} />
      </mesh>
      {/* Golden Trim Ring */}
      <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.42, 0.05, 16, 48]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={highlight ? 1.8 : 1.0}
          toneMapped={false}
        />
      </mesh>

      {/* Main Monumental Plinth Column */}
      <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.45, 2.05, 2.45, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.38} metalness={0.75} />
      </mesh>

      {/* Sculpted Crag / Bronze Perch Rock atop Plinth */}
      <group position={[0, 3.55, 0]}>
        <mesh castShadow receiveShadow>
          <dodecahedronGeometry args={[1.25, 1]} />
          <meshStandardMaterial color="#1f2937" roughness={0.75} metalness={0.35} />
        </mesh>
        <mesh position={[0.45, 0.22, 0.25]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial color="#27272a" roughness={0.7} metalness={0.4} />
        </mesh>
      </group>

      {/* Flanking Sanctuary Obelisks */}
      {[-3.4, 3.4].map((x) => (
        <group key={x} position={[x, 0, -1.6]}>
          <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.55, 4.4, 0.55]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.85} />
          </mesh>
          <mesh position={[0, 2.5, 0.29]}>
            <boxGeometry args={[0.08, 3.2, 0.04]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Luminous Golden Celestial Halo behind Garuda */}
      <mesh ref={haloRef} position={[0, 5.2, -1.55]}>
        <torusGeometry args={[2.55, 0.055, 16, 72]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={highlight ? 2.2 : 1.35}
          toneMapped={false}
        />
      </mesh>

      {/* ==================== SCULPTED 3D EAGLE (GARUDA) ==================== */}
      <group ref={eagleBodyRef} position={[0, 4.22, 0.15]}>
        {/* Torso tilted heroically forward-upward */}
        <group rotation={[0.38, 0, 0]}>
          <mesh geometry={torsoGeo} castShadow receiveShadow>
            {bronzePlumageMat}
          </mesh>

          {/* Sculpted Breast Armor / Plumage Crest */}
          <mesh position={[0, 0.95, 0.42]} scale={[0.72, 0.85, 0.5]} castShadow>
            <sphereGeometry args={[0.44, 20, 20]} />
            <meshStandardMaterial color="#6b4423" roughness={0.32} metalness={0.68} />
          </mesh>

          {/* Golden Neck Collar Feathers */}
          <mesh position={[0, 1.5, 0.04]} rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow>
            <torusGeometry args={[0.25, 0.085, 12, 24]} />
            {goldAccentMat}
          </mesh>

          {/* ==================== EAGLE HEAD & HOOKED BEAK ==================== */}
          <group ref={headRef} position={[0, 1.72, 0.1]}>
            {/* Cranium */}
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.27, 22, 22]} />
              <meshStandardMaterial color="#f5e6c8" roughness={0.38} metalness={0.22} />
            </mesh>
            {/* Fierce Crown Ridge */}
            <mesh position={[0, 0.16, -0.05]} rotation={[-0.3, 0, 0]} castShadow>
              <boxGeometry args={[0.28, 0.14, 0.34]} />
              <meshStandardMaterial color="#e7d4b1" roughness={0.4} metalness={0.2} />
            </mesh>
            {/* Supraorbital Brow Ridges (gives the unmistakable eagle glare) */}
            {[-0.13, 0.13].map((bx, i) => (
              <mesh
                key={i}
                position={[bx, 0.09, 0.14]}
                rotation={[0.2, i === 0 ? 0.35 : -0.35, i === 0 ? -0.22 : 0.22]}
                castShadow
              >
                <boxGeometry args={[0.14, 0.055, 0.18]} />
                <meshStandardMaterial color="#d6c096" roughness={0.45} />
              </mesh>
            ))}
            {/* Sharp Glowing Amber Eyes */}
            {[-0.14, 0.14].map((ex, i) => (
              <mesh key={i} position={[ex, 0.04, 0.18]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshStandardMaterial
                  color="#fbbf24"
                  emissive="#f59e0b"
                  emissiveIntensity={2.6}
                  toneMapped={false}
                />
              </mesh>
            ))}
            {/* Hooked Golden Beak */}
            <group position={[0, -0.01, 0.24]}>
              <mesh rotation={[Math.PI / 2 + 0.18, 0, 0]} castShadow>
                <coneGeometry args={[0.11, 0.34, 12]} />
                {goldAccentMat}
              </mesh>
              <mesh position={[0, -0.09, 0.13]} rotation={[Math.PI - 0.3, 0, 0]} castShadow>
                <coneGeometry args={[0.048, 0.18, 10]} />
                {goldAccentMat}
              </mesh>
            </group>
          </group>

          {/* ==================== ARTICULATED LAYERED WINGS ==================== */}
          {/* Left Wing */}
          <group ref={leftWingRef} position={[-0.44, 1.32, -0.08]} rotation={[0.1, 0.25, 0.18]}>
            {/* Shoulder Covert */}
            <mesh position={[-0.25, 0.05, 0]} rotation={[0, 0, 0.4]} castShadow>
              <sphereGeometry args={[0.32, 16, 16]} />
              {bronzePlumageMat}
            </mesh>
            {/* Fanned Primary & Secondary Flight Feathers */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
              const angle = -0.25 + idx * 0.16;
              const isTip = idx >= 6;
              return (
                <mesh
                  key={idx}
                  geometry={idx < 4 ? secondaryFeatherGeo : primaryFeatherGeo}
                  position={[-0.22 - idx * 0.12, -0.15 - idx * 0.04, -0.05 * idx]}
                  rotation={[Math.PI - 0.18, -0.25, -0.45 - angle]}
                  castShadow
                  receiveShadow
                >
                  {isTip ? goldAccentMat : darkPlumageMat}
                </mesh>
              );
            })}
          </group>

          {/* Right Wing (Mirrored) */}
          <group ref={rightWingRef} position={[0.44, 1.32, -0.08]} rotation={[0.1, -0.25, -0.18]}>
            <mesh position={[0.25, 0.05, 0]} rotation={[0, 0, -0.4]} castShadow>
              <sphereGeometry args={[0.32, 16, 16]} />
              {bronzePlumageMat}
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
              const angle = -0.25 + idx * 0.16;
              const isTip = idx >= 6;
              return (
                <mesh
                  key={idx}
                  geometry={idx < 4 ? secondaryFeatherGeo : primaryFeatherGeo}
                  position={[0.22 + idx * 0.12, -0.15 - idx * 0.04, -0.05 * idx]}
                  rotation={[Math.PI - 0.18, 0.25, 0.45 + angle]}
                  castShadow
                  receiveShadow
                >
                  {isTip ? goldAccentMat : darkPlumageMat}
                </mesh>
              );
            })}
          </group>

          {/* ==================== FANNED TAIL FEATHERS ==================== */}
          <group position={[0, 0.12, -0.22]} rotation={[-0.65, 0, 0]}>
            {[-3, -2, -1, 0, 1, 2, 3].map((k) => (
              <mesh
                key={k}
                geometry={tailFeatherGeo}
                position={[k * 0.08, 0, 0]}
                rotation={[Math.PI, 0, k * 0.12]}
                castShadow
              >
                {Math.abs(k) === 3 ? goldAccentMat : darkPlumageMat}
              </mesh>
            ))}
          </group>
        </group>

        {/* ==================== LEGS & TALONS GRIPPING THE CRAG ==================== */}
        {[-0.24, 0.24].map((lx, idx) => (
          <group key={idx} position={[lx, 0.18, 0.22]}>
            {/* Feathered thigh */}
            <mesh position={[0, 0.12, 0]} rotation={[0.2, 0, 0]} castShadow>
              <coneGeometry args={[0.18, 0.42, 12]} />
              {bronzePlumageMat}
            </mesh>
            {/* Golden tarsus leg */}
            <mesh position={[0, -0.18, 0.08]} rotation={[-0.25, 0, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.045, 0.36, 10]} />
              {goldAccentMat}
            </mesh>
            {/* Curved obsidian talons */}
            {[-0.07, 0, 0.07].map((tx, ti) => (
              <mesh
                key={ti}
                position={[tx, -0.35, 0.18]}
                rotation={[Math.PI / 2 + 0.55, 0, tx * 1.4]}
                castShadow
              >
                <coneGeometry args={[0.025, 0.18, 8]} />
                <meshStandardMaterial color="#09090b" roughness={0.2} metalness={0.85} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Interactive Ground Beacon Badge */}
      {!isFocused && (
        <group position={[0, 0.9, 5.2]}>
          <RoundedBox args={[3.35, 0.62, 0.12]} radius={0.05} castShadow>
            <meshStandardMaterial color="#0b1120" roughness={0.25} metalness={0.85} />
          </RoundedBox>
          <Text position={[0, 0.07, 0.08]} fontSize={0.2} color="#f8fafc" fontWeight={700}>
            GARUDA FLAGSHIP
          </Text>
          <Text position={[0, -0.15, 0.08]} fontSize={0.1} color="#fbbf24">
            CLICK TO APPROACH EAGLE
          </Text>
        </group>
      )}
    </group>
  );
}
