import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { DOMAINS, DomainId, DomainInfo } from '../data/clubData';
import type { HoverTarget } from '../App';
import { createAshlarStonePBR } from './proceduralTextures';

interface GatewayAndNexusProps {
  selectedDomain: DomainId | null;
  onSelectDomain: (id: DomainId) => void;
  onHoverTarget: (target: HoverTarget | null) => void;
  onEnterFromGateway: () => void;
}

function DomainPlinth({
  domain,
  isSelected,
  onSelect,
  onHover,
}: {
  domain: DomainInfo;
  isSelected: boolean;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const sculptureRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (sculptureRef.current) {
      const speed = hovered || isSelected ? 0.9 : 0.28;
      sculptureRef.current.rotation.y += delta * speed;
      const baseY = hovered || isSelected ? 2.15 : 1.95;
      sculptureRef.current.position.y = THREE.MathUtils.lerp(
        sculptureRef.current.position.y,
        baseY + Math.sin(t * 1.4 + domain.position[0]) * 0.06,
        0.1
      );
    }
  });

  const active = hovered || isSelected;

  return (
    <group
      position={domain.position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        onHover(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Grounded Dark Slate Architectural Plinth */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.44, 2.5]} />
        <meshStandardMaterial color="#0D1018" roughness={0.62} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.5, 1.85]} />
        <meshStandardMaterial color="#141824" roughness={0.48} metalness={0.35} />
      </mesh>
      {/* Subtle Crimson / Warm Lantern Accent Strip */}
      <mesh position={[0, 0.94, 0]}>
        <boxGeometry args={[1.88, 0.04, 1.88]} />
        <meshStandardMaterial
          color={domain.accentHex}
          emissive={domain.accentHex}
          emissiveIntensity={active ? 1.6 : 0.65}
        />
      </mesh>

      {/* Architectural Sculpture per Domain */}
      <group ref={sculptureRef} position={[0, 1.95, 0]}>
        {domain.id === 'web-dev' && (
          <group>
            <RoundedBox args={[1.25, 0.82, 0.08]} radius={0.04} castShadow>
              <meshStandardMaterial color="#161b26" roughness={0.25} metalness={0.75} />
            </RoundedBox>
            <mesh position={[0, 0, 0.16]} castShadow>
              <boxGeometry args={[0.92, 0.54, 0.04]} />
              <meshStandardMaterial
                color="#FDE68A"
                emissive="#FDE68A"
                emissiveIntensity={active ? 0.9 : 0.45}
                roughness={0.3}
              />
            </mesh>
          </group>
        )}

        {domain.id === 'cp' && (
          <group>
            <mesh castShadow>
              <octahedronGeometry args={[0.68, 0]} />
              <meshStandardMaterial color="#1f1419" roughness={0.22} metalness={0.85} />
            </mesh>
            <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
              <torusGeometry args={[0.88, 0.03, 12, 32]} />
              <meshStandardMaterial color="#E11D48" emissive="#E11D48" emissiveIntensity={1.1} />
            </mesh>
          </group>
        )}

        {domain.id === 'aiml' && (
          <group>
            <mesh castShadow>
              <icosahedronGeometry args={[0.56, 1]} />
              <meshStandardMaterial color="#1f1914" roughness={0.26} metalness={0.8} />
            </mesh>
            <mesh rotation={[0.8, 0.4, 0]}>
              <torusGeometry args={[0.86, 0.025, 12, 32]} />
              <meshStandardMaterial color="#F5B971" emissive="#F5B971" emissiveIntensity={0.95} />
            </mesh>
            <mesh rotation={[-0.8, 0.9, 0]}>
              <torusGeometry args={[0.86, 0.025, 12, 32]} />
              <meshStandardMaterial color="#E11D48" emissive="#E11D48" emissiveIntensity={0.75} />
            </mesh>
          </group>
        )}

        {domain.id === 'open-source' && (
          <group>
            <mesh castShadow>
              <dodecahedronGeometry args={[0.64, 0]} />
              <meshStandardMaterial color="#1a2212" roughness={0.32} metalness={0.68} />
            </mesh>
            <mesh>
              <dodecahedronGeometry args={[0.82, 0]} />
              <meshStandardMaterial color="#F4F4F0" wireframe />
            </mesh>
          </group>
        )}
      </group>

      {/* Clean Engraved Stone Plaque (prompts appear only when hovered) */}
      <group
        position={[0, 0.72, 1.02]}
        rotation={[-0.18, domain.position[0] < 0 ? 0.22 : -0.22, 0]}
      >
        <RoundedBox args={[2.1, 0.48, 0.08]} radius={0.03} castShadow>
          <meshStandardMaterial color="#090B10" roughness={0.45} metalness={0.5} />
        </RoundedBox>
        <Text position={[0, active ? 0.06 : 0, 0.05]} fontSize={0.18} color="#F4F4F0" fontWeight={700}>
          {domain.shortName}
        </Text>
        {active && (
          <Text position={[0, -0.14, 0.05]} fontSize={0.085} color={domain.accentHex}>
            CLICK TO INSPECT
          </Text>
        )}
      </group>
    </group>
  );
}

function StoneLantern({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.32, 0.7, 6]} />
        <meshStandardMaterial color="#1f232c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.85, 6]} />
        <meshStandardMaterial color="#272b36" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <boxGeometry args={[0.32, 0.36, 0.32]} />
        <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={1.65} />
      </mesh>
      <mesh position={[0, 1.98, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.42, 0.3, 4]} />
        <meshStandardMaterial color="#191d26" roughness={0.78} />
      </mesh>
    </group>
  );
}

export function GatewayAndNexus({
  selectedDomain,
  onSelectDomain,
  onHoverTarget,
  onEnterFromGateway,
}: GatewayAndNexusProps) {
  const stonePBR = useMemo(() => createAshlarStonePBR([3, 1]), []);

  return (
    <group>
      {/* ==================== ACT 0: REAL-LIFE SANCTUARY GATEWAY (z = 15.5) ==================== */}
      <group
        position={[0, 0, 15.5]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverTarget('gateway');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHoverTarget(null);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onEnterFromGateway();
        }}
      >
        <mesh position={[0, 0.5, -1.8]} castShadow receiveShadow>
          <boxGeometry args={[17, 1.0, 2.2]} />
          <meshStandardMaterial
            map={stonePBR.map}
            normalMap={stonePBR.normalMap}
            normalScale={new THREE.Vector2(1.2, 1.2)}
            roughness={0.88}
          />
        </mesh>

        {/* Architectural Crimson & Cedar Threshold Torii Gate */}
        {[-4.2, 4.2].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.34, 0.42, 0.8, 12]} />
              <meshStandardMaterial color="#181b24" roughness={0.75} />
            </mesh>
            <mesh position={[0, 3.1, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 5.2, 16]} />
              <meshStandardMaterial color="#9F1239" roughness={0.42} metalness={0.18} />
            </mesh>
          </group>
        ))}

        <mesh position={[0, 4.65, 0]} castShadow>
          <boxGeometry args={[10.2, 0.28, 0.32]} />
          <meshStandardMaterial color="#881337" roughness={0.42} metalness={0.2} />
        </mesh>
        <mesh position={[0, 5.75, 0]} castShadow>
          <boxGeometry args={[11.6, 0.38, 0.56]} />
          <meshStandardMaterial color="#0D1018" roughness={0.48} metalness={0.45} />
        </mesh>
        <mesh position={[0, 5.48, 0]} castShadow>
          <boxGeometry args={[10.8, 0.22, 0.42]} />
          <meshStandardMaterial color="#E11D48" roughness={0.38} metalness={0.22} />
        </mesh>

        {/* Giant Architectural PWIOI Monolith Letters */}
        <Text
          position={[0, 2.85, -0.6]}
          fontSize={1.85}
          letterSpacing={0.16}
          color="#F4F4F0"
          anchorX="center"
          anchorY="middle"
          fontWeight={700}
        >
          PWIOI
        </Text>
        <Text
          position={[0, 1.55, -0.55]}
          fontSize={0.22}
          letterSpacing={0.28}
          color="#FDE68A"
          anchorX="center"
          anchorY="middle"
        >
          TECH CLUB · SANCTUARY
        </Text>

        <StoneLantern position={[-6.2, 0, 2.2]} />
        <StoneLantern position={[6.2, 0, 2.2]} />
        <pointLight position={[0, 3.5, 2.5]} intensity={6} distance={14} color="#FDE68A" />
      </group>

      {/* ==================== ACT 1: COURTYARD PAVILION & 4 DOMAINS ==================== */}
      {[10.5, 3.0, -4.5, -12.5, -29.5].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <StoneLantern position={[-8.4, 0, 0]} />
          <StoneLantern position={[8.4, 0, 0]} />
        </group>
      ))}
      <pointLight position={[0, 4.5, -8.5]} intensity={7} distance={22} color="#FDE68A" />
      <pointLight position={[0, 4.2, -32.0]} intensity={8} distance={24} color="#FDE68A" />

      {DOMAINS.map((domain) => (
        <DomainPlinth
          key={domain.id}
          domain={domain}
          isSelected={selectedDomain === domain.id}
          onSelect={() => onSelectDomain(domain.id)}
          onHover={(hovered) => onHoverTarget(hovered ? domain.id : null)}
        />
      ))}
    </group>
  );
}
