import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

interface GarudaEagleProps {
  isFocused: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

function createFeatherGeometry(length: number, width: number, curve = 0.14) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.58, length * 0.35, width * 0.34, length * 0.82);
  shape.quadraticCurveTo(0.02, length * 1.02, 0, length);
  shape.quadraticCurveTo(-0.02, length * 1.02, -width * 0.34, length * 0.82);
  shape.quadraticCurveTo(-width * 0.58, length * 0.35, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 8,
  });

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ratio = y / length;
    pos.setZ(i, pos.getZ(i) - ratio * ratio * curve);
  }
  geo.computeVertexNormals();
  return geo;
}

export function GarudaEagle({ isFocused, onSelect, onHoverChange }: GarudaEagleProps) {
  const [hovered, setHovered] = useState(false);
  const eagleBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);

  const { torsoGeo, primaryFeatherGeo, secondaryFeatherGeo, tailFeatherGeo } = useMemo(() => {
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
    const torso = new THREE.LatheGeometry(pts, 24);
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

    if (eagleBodyRef.current) {
      eagleBodyRef.current.position.y = 4.18 + Math.sin(t * 1.5) * 0.018;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.6) * 0.15;
    }
    if (leftWingRef.current && rightWingRef.current) {
      const spread = active ? 0.34 : 0.16;
      const flap = Math.sin(t * 1.5) * 0.025;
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
  });

  const highlight = hovered || isFocused;

  const darkPlumageMat = (
    <meshStandardMaterial color="#1b1410" roughness={0.44} metalness={0.42} />
  );
  const bronzePlumageMat = (
    <meshStandardMaterial color="#462b16" roughness={0.36} metalness={0.58} />
  );
  const goldAccentMat = (
    <meshStandardMaterial color="#F5B971" roughness={0.24} metalness={0.88} />
  );

  return (
    <group
      position={[12.5, 0, -44]}
      rotation={[0, -0.28, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHoverChange(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        onHoverChange(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Warm lantern rim light on the perched eagle (zero extra shadow pass) */}
      <pointLight
        position={[0.5, 6.2, 3.2]}
        intensity={highlight ? 16 : 11}
        distance={14}
        color="#FDE68A"
      />

      {/* Tiered Mossy Stone & Dark Basalt Monument */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.2, 4.7, 0.5, 8]} />
        <meshStandardMaterial color="#121611" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.2, 3.65, 0.45, 8]} />
        <meshStandardMaterial color="#161923" roughness={0.62} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.22, 0.04, 12, 36]} />
        <meshStandardMaterial
          color="#F5B971"
          emissive="#F5B971"
          emissiveIntensity={highlight ? 1.4 : 0.65}
        />
      </mesh>

      {/* Main Carved Stone Plinth Column */}
      <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.4, 1.95, 2.45, 8]} />
        <meshStandardMaterial color="#11141c" roughness={0.58} metalness={0.38} />
      </mesh>

      {/* Sculpted Crag Perch */}
      <group position={[0, 3.55, 0]}>
        <mesh castShadow receiveShadow>
          <dodecahedronGeometry args={[1.2, 1]} />
          <meshStandardMaterial color="#1f232b" roughness={0.85} />
        </mesh>
        <mesh position={[0.42, 0.2, 0.24]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.7, 1]} />
          <meshStandardMaterial color="#272a32" roughness={0.82} />
        </mesh>
      </group>

      {/* Flanking Stone Sanctuary Lantern Pillars */}
      {[-3.2, 3.2].map((x) => (
        <group key={x} position={[x, 0, -1.5]}>
          <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 4.0, 0.5]} />
            <meshStandardMaterial color="#141821" roughness={0.68} />
          </mesh>
          <mesh position={[0, 3.6, 0.27]}>
            <boxGeometry args={[0.16, 0.42, 0.06]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={1.5} />
          </mesh>
        </group>
      ))}

      {/* Sculpted 3D Eagle (Garuda) */}
      <group ref={eagleBodyRef} position={[0, 4.18, 0.15]}>
        <group rotation={[0.38, 0, 0]}>
          <mesh geometry={torsoGeo} castShadow receiveShadow>
            {bronzePlumageMat}
          </mesh>
          <mesh position={[0, 0.95, 0.42]} scale={[0.72, 0.85, 0.5]} castShadow>
            <sphereGeometry args={[0.44, 18, 18]} />
            <meshStandardMaterial color="#623c1f" roughness={0.34} metalness={0.62} />
          </mesh>
          <mesh position={[0, 1.5, 0.04]} rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow>
            <torusGeometry args={[0.25, 0.08, 10, 20]} />
            {goldAccentMat}
          </mesh>

          {/* Eagle Head & Hooked Beak */}
          <group ref={headRef} position={[0, 1.72, 0.1]}>
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.27, 18, 18]} />
              <meshStandardMaterial color="#F4F4F0" roughness={0.44} metalness={0.18} />
            </mesh>
            <mesh position={[0, 0.16, -0.05]} rotation={[-0.3, 0, 0]} castShadow>
              <boxGeometry args={[0.28, 0.14, 0.34]} />
              <meshStandardMaterial color="#e5e0d4" roughness={0.45} />
            </mesh>
            {[-0.13, 0.13].map((bx, i) => (
              <mesh
                key={i}
                position={[bx, 0.09, 0.14]}
                rotation={[0.2, i === 0 ? 0.35 : -0.35, i === 0 ? -0.22 : 0.22]}
                castShadow
              >
                <boxGeometry args={[0.14, 0.055, 0.18]} />
                <meshStandardMaterial color="#d6cbb4" roughness={0.48} />
              </mesh>
            ))}
            {[-0.14, 0.14].map((ex, i) => (
              <mesh key={i} position={[ex, 0.04, 0.18]}>
                <sphereGeometry args={[0.045, 10, 10]} />
                <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={2.0} />
              </mesh>
            ))}
            <group position={[0, -0.01, 0.24]}>
              <mesh rotation={[Math.PI / 2 + 0.18, 0, 0]} castShadow>
                <coneGeometry args={[0.11, 0.34, 10]} />
                {goldAccentMat}
              </mesh>
              <mesh position={[0, -0.09, 0.13]} rotation={[Math.PI - 0.3, 0, 0]} castShadow>
                <coneGeometry args={[0.048, 0.18, 8]} />
                {goldAccentMat}
              </mesh>
            </group>
          </group>

          {/* Left Wing */}
          <group ref={leftWingRef} position={[-0.44, 1.32, -0.08]} rotation={[0.1, 0.25, 0.18]}>
            <mesh position={[-0.25, 0.05, 0]} rotation={[0, 0, 0.4]} castShadow>
              <sphereGeometry args={[0.32, 14, 14]} />
              {bronzePlumageMat}
            </mesh>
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
                >
                  {isTip ? goldAccentMat : darkPlumageMat}
                </mesh>
              );
            })}
          </group>

          {/* Right Wing */}
          <group ref={rightWingRef} position={[0.44, 1.32, -0.08]} rotation={[0.1, -0.25, -0.18]}>
            <mesh position={[0.25, 0.05, 0]} rotation={[0, 0, -0.4]} castShadow>
              <sphereGeometry args={[0.32, 14, 14]} />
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
                >
                  {isTip ? goldAccentMat : darkPlumageMat}
                </mesh>
              );
            })}
          </group>

          {/* Fanned Tail */}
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

        {/* Legs & Talons */}
        {[-0.24, 0.24].map((lx, idx) => (
          <group key={idx} position={[lx, 0.18, 0.22]}>
            <mesh position={[0, 0.12, 0]} rotation={[0.2, 0, 0]} castShadow>
              <coneGeometry args={[0.18, 0.42, 10]} />
              {bronzePlumageMat}
            </mesh>
            <mesh position={[0, -0.18, 0.08]} rotation={[-0.25, 0, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.045, 0.36, 8]} />
              {goldAccentMat}
            </mesh>
            {[-0.07, 0, 0.07].map((tx, ti) => (
              <mesh
                key={ti}
                position={[tx, -0.35, 0.18]}
                rotation={[Math.PI / 2 + 0.55, 0, tx * 1.4]}
                castShadow
              >
                <coneGeometry args={[0.025, 0.18, 6]} />
                <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Ground Waypoint Sign (appears only on hover) */}
      {hovered && !isFocused && (
        <group position={[0, 0.85, 5.0]}>
          <RoundedBox args={[3.2, 0.58, 0.1]} radius={0.04} castShadow>
            <meshStandardMaterial color="#090B10" roughness={0.4} metalness={0.55} />
          </RoundedBox>
          <Text position={[0, 0.07, 0.07]} fontSize={0.19} color="#F4F4F0" fontWeight={700}>
            GARUDA FLAGSHIP
          </Text>
          <Text position={[0, -0.14, 0.07]} fontSize={0.095} color="#FDE68A">
            CLICK TO APPROACH EAGLE
          </Text>
        </group>
      )}
    </group>
  );
}
