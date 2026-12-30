import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { DOMAINS, DomainId, DomainInfo } from '../data/clubData';

interface GatewayAndNexusProps {
  selectedDomain: DomainId | null;
  onSelectDomain: (id: DomainId) => void;
}

function DomainSculpture({
  domain,
  isSelected,
  onSelect,
}: {
  domain: DomainInfo;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speed = hovered || isSelected ? 1.35 : 0.45;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * speed;
      const targetY = hovered || isSelected ? 2.65 : 2.35;
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY + Math.sin(t * 1.8 + domain.position[0]) * 0.1,
        0.08
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * (hovered ? 0.9 : 0.35);
    }
  });

  const accent = domain.accentHex;

  return (
    <group
      position={domain.position}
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
      {/* Architectural Octagonal Obsidian Pedestal */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.65, 1.85, 0.4, 8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.5, 0.35, 8]} />
        <meshStandardMaterial color="#162033" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Glowing Rim Ring on Pedestal */}
      <mesh ref={ringRef} position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.25, 0.032, 16, 48]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={hovered || isSelected ? 2.6 : 1.3}
          toneMapped={false}
        />
      </mesh>

      {/* Focused Spotlight illuminating the domain sculpture & casting crisp plinth shadows */}
      <pointLight
        position={[0, 3.6, 0.8]}
        intensity={hovered || isSelected ? 7.5 : 4.2}
        distance={9}
        color={accent}
      />

      {/* Unique 3D Sculpture per Domain */}
      <group ref={groupRef} position={[0, 2.35, 0]}>
        {domain.id === 'web-dev' && (
          <group>
            {/* Floating Spatial Browser Slabs + Wireframe Web Globe */}
            <RoundedBox args={[1.45, 0.95, 0.08]} radius={0.05} castShadow>
              <meshPhysicalMaterial
                color="#0c1c30"
                roughness={0.12}
                metalness={0.3}
                transmission={0.55}
                thickness={0.4}
                ior={1.45}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.22]} castShadow>
              <boxGeometry args={[1.05, 0.62, 0.05]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={1.1}
                wireframe
              />
            </mesh>
            <mesh position={[0, 0, -0.25]}>
              <icosahedronGeometry args={[0.52, 1]} />
              <meshStandardMaterial
                color="#7dd3fc"
                emissive={accent}
                emissiveIntensity={0.8}
                wireframe
              />
            </mesh>
          </group>
        )}

        {domain.id === 'cp' && (
          <group>
            {/* Algorithmic Crystal Polyhedron + Interlocking Rings */}
            <mesh castShadow>
              <octahedronGeometry args={[0.78, 0]} />
              <meshPhysicalMaterial
                color="#064e3b"
                roughness={0.1}
                metalness={0.85}
                clearcoat={1}
              />
            </mesh>
            <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
              <torusGeometry args={[0.98, 0.035, 16, 40]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 4, Math.PI / 3, 0]}>
              <torusGeometry args={[0.98, 0.035, 16, 40]} />
              <meshStandardMaterial
                color="#a7f3d0"
                emissive={accent}
                emissiveIntensity={1.2}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}

        {domain.id === 'aiml' && (
          <group>
            {/* Neural Tensor Core + Synaptic Orbit Nodes */}
            <mesh castShadow>
              <icosahedronGeometry args={[0.58, 2]} />
              <meshPhysicalMaterial
                color="#581c87"
                emissive={accent}
                emissiveIntensity={0.9}
                roughness={0.18}
                metalness={0.65}
                clearcoat={1}
              />
            </mesh>
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[i * 1.05, i * 0.7, 0]}>
                <mesh>
                  <torusGeometry args={[0.95, 0.025, 12, 48]} />
                  <meshStandardMaterial
                    color={accent}
                    emissive={accent}
                    emissiveIntensity={1.5}
                    toneMapped={false}
                  />
                </mesh>
                <mesh position={[0.95, 0, 0]} castShadow>
                  <sphereGeometry args={[0.1, 16, 16]} />
                  <meshStandardMaterial
                    color="#f5d0fe"
                    emissive={accent}
                    emissiveIntensity={2.2}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {domain.id === 'open-source' && (
          <group>
            {/* Geodesic Open-World Lattice + Orbiting Commit Crystals */}
            <mesh castShadow>
              <dodecahedronGeometry args={[0.72, 0]} />
              <meshStandardMaterial
                color="#78350f"
                metalness={0.9}
                roughness={0.2}
              />
            </mesh>
            <mesh>
              <dodecahedronGeometry args={[0.92, 0]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={1.25}
                wireframe
              />
            </mesh>
            {[0, 1, 2, 3].map((k) => {
              const ang = (k * Math.PI) / 2;
              return (
                <mesh
                  key={k}
                  position={[Math.cos(ang) * 1.05, Math.sin(ang * 2) * 0.35, Math.sin(ang) * 1.05]}
                  castShadow
                >
                  <octahedronGeometry args={[0.14, 0]} />
                  <meshStandardMaterial
                    color={accent}
                    emissive={accent}
                    emissiveIntensity={2.0}
                    toneMapped={false}
                  />
                </mesh>
              );
            })}
          </group>
        )}
      </group>

      {/* Architectural Floating Label facing inward/forward */}
      <group position={[0, 1.08, 1.15]} rotation={[-0.22, domain.position[0] < 0 ? 0.25 : -0.25, 0]}>
        <RoundedBox args={[2.35, 0.56, 0.08]} radius={0.04} castShadow>
          <meshStandardMaterial color="#090f1d" roughness={0.25} metalness={0.85} />
        </RoundedBox>
        <Text
          position={[0, 0.05, 0.05]}
          fontSize={0.21}
          color="#f8fafc"
          anchorX="center"
          anchorY="middle"
          fontWeight={700}
        >
          {domain.shortName}
        </Text>
        <Text
          position={[0, -0.15, 0.05]}
          fontSize={0.095}
          color={accent}
          anchorX="center"
          anchorY="middle"
        >
          CLICK TO INSPECT
        </Text>
      </group>
    </group>
  );
}

export function GatewayAndNexus({ selectedDomain, onSelectDomain }: GatewayAndNexusProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const midRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.14;
      outerRingRef.current.rotation.y = Math.sin(t * 0.3) * 0.12;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.z -= delta * 0.22;
      midRingRef.current.rotation.x = Math.cos(t * 0.4) * 0.18;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z += delta * 0.35;
      innerRingRef.current.rotation.y = Math.cos(t * 0.5) * 0.25;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.5;
      coreRef.current.rotation.x += delta * 0.25;
    }
  });

  return (
    <group>
      {/* ==================== ACT 0: MONUMENTAL 3D GATEWAY (z = 16) ==================== */}
      <group position={[0, 4.1, 15.5]}>
        {/* Outer Gyroscopic Titanium Ring */}
        <mesh ref={outerRingRef} castShadow>
          <torusGeometry args={[5.4, 0.18, 24, 96]} />
          <meshStandardMaterial color="#1e293b" metalness={0.92} roughness={0.2} />
        </mesh>

        {/* Middle Luminous Cyan Ring */}
        <mesh ref={midRingRef} castShadow>
          <torusGeometry args={[4.45, 0.09, 20, 84]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={1.65}
            toneMapped={false}
          />
        </mesh>

        {/* Inner Indigo/Amber Ring */}
        <mesh ref={innerRingRef} castShadow>
          <torusGeometry args={[3.55, 0.06, 16, 72]} />
          <meshStandardMaterial
            color="#818cf8"
            emissive="#6366f1"
            emissiveIntensity={1.45}
            toneMapped={false}
          />
        </mesh>

        {/* Floating Central Energy Crystal suspended inside the Gateway */}
        <Float speed={2} rotationIntensity={0.4} floatIntensity={0.45}>
          <mesh ref={coreRef} position={[0, 1.5, 0]} castShadow>
            <octahedronGeometry args={[0.72, 0]} />
            <meshPhysicalMaterial
              color="#0ea5e9"
              emissive="#38bdf8"
              emissiveIntensity={1.2}
              roughness={0.08}
              metalness={0.35}
              clearcoat={1}
              toneMapped={false}
            />
          </mesh>
        </Float>

        {/* Sculptural 3D Typography above Portal */}
        <Text
          position={[0, 3.1, 0.2]}
          fontSize={0.62}
          letterSpacing={0.14}
          color="#f8fafc"
          anchorX="center"
          anchorY="middle"
          fontWeight={700}
        >
          PWIOI TECH CLUB
        </Text>
        <Text
          position={[0, 2.45, 0.2]}
          fontSize={0.21}
          letterSpacing={0.22}
          color="#7dd3fc"
          anchorX="center"
          anchorY="middle"
        >
          CODE • SYSTEMS • INTELLIGENCE
        </Text>

        {/* Flanking Architectural Pylons */}
        {[-6.8, 6.8].map((x, idx) => (
          <group key={x} position={[x, -4.1, 0]}>
            <mesh position={[0, 3.4, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.15, 6.8, 1.4]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.85} />
            </mesh>
            {/* Glowing vertical slit */}
            <mesh position={[idx === 0 ? 0.59 : -0.59, 3.4, 0.35]}>
              <boxGeometry args={[0.05, 5.6, 0.12]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={2.0}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        <pointLight position={[0, 0.5, 2]} intensity={9} distance={18} color="#38bdf8" />
      </group>

      {/* ==================== ACT 1: NEXUS COLONNADE & 4 DOMAINS ==================== */}
      {/* Overhead architectural ribs framing the Domains Nexus */}
      {[-1.5, -9.5, -17.5].map((z) => (
        <group key={z} position={[0, 0, z]}>
          {[-10.2, 10.2].map((x) => (
            <mesh key={x} position={[x, 3.8, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.65, 7.6, 0.85]} />
              <meshStandardMaterial color="#0d1424" roughness={0.35} metalness={0.82} />
            </mesh>
          ))}
          {/* Overhead sleek dark cross-arch */}
          <mesh position={[0, 7.5, 0]} castShadow>
            <boxGeometry args={[21.2, 0.42, 0.7]} />
            <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.88} />
          </mesh>
          <mesh position={[0, 7.26, 0]}>
            <boxGeometry args={[14, 0.04, 0.1]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* The 4 Interactive 3D Domain Monoliths */}
      {DOMAINS.map((domain) => (
        <DomainSculpture
          key={domain.id}
          domain={domain}
          isSelected={selectedDomain === domain.id}
          onSelect={() => onSelectDomain(domain.id)}
        />
      ))}
    </group>
  );
}
