import { MutableRefObject, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { DOMAINS, DomainId, DomainInfo } from '../data/clubData';
import type { HoverTarget } from '../App';
import {
  createAshlarStonePBR,
  createKawaraRoofPBR,
  createTimberTexture,
} from './proceduralTextures';

interface GatewayAndNexusProps {
  selectedDomain: DomainId | null;
  isGateOpenRef: MutableRefObject<boolean>;
  onSelectDomain: (id: DomainId) => void;
  onHoverTarget: (target: HoverTarget | null) => void;
  onEnterFromGateway: () => void;
}

function createGateRoofGeometry(width: number, depth: number, height: number) {
  const geo = new THREE.PlaneGeometry(width, depth, 24, 16);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const halfW = width / 2;
  const halfD = depth / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = Math.abs(x) / halfW;
    const nz = Math.abs(z) / halfD;
    const radial = Math.max(nx * 0.45, nz);
    const slope = Math.pow(1 - radial, 1.35) * height;
    const eaveTurn = Math.pow(nx * nz, 2.0) * 0.45;
    pos.setY(i, slope + eaveTurn);
  }
  geo.computeVertexNormals();
  return geo;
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
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.44, 2.5]} />
        <meshStandardMaterial color="#161b26" roughness={0.6} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.5, 1.85]} />
        <meshStandardMaterial color="#1f2636" roughness={0.48} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.94, 0]}>
        <boxGeometry args={[1.88, 0.04, 1.88]} />
        <meshStandardMaterial
          color={domain.accentHex}
          emissive={domain.accentHex}
          emissiveIntensity={active ? 1.6 : 0.65}
        />
      </mesh>

      <group ref={sculptureRef} position={[0, 1.95, 0]}>
        {domain.id === 'web-dev' && (
          <group>
            <RoundedBox args={[1.25, 0.82, 0.08]} radius={0.04} castShadow>
              <meshStandardMaterial color="#1b2230" roughness={0.25} metalness={0.75} />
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
              <meshStandardMaterial color="#2a1920" roughness={0.22} metalness={0.85} />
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
              <meshStandardMaterial color="#2a211b" roughness={0.26} metalness={0.8} />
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
              <meshStandardMaterial color="#26331b" roughness={0.32} metalness={0.68} />
            </mesh>
            <mesh>
              <dodecahedronGeometry args={[0.82, 0]} />
              <meshStandardMaterial color="#F4F4F0" wireframe />
            </mesh>
          </group>
        )}
      </group>

      <group
        position={[0, 0.72, 1.02]}
        rotation={[-0.18, domain.position[0] < 0 ? 0.22 : -0.22, 0]}
      >
        <RoundedBox args={[2.1, 0.48, 0.08]} radius={0.03} castShadow>
          <meshStandardMaterial color="#111520" roughness={0.45} metalness={0.5} />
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
        <meshStandardMaterial color="#272c38" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.85, 6]} />
        <meshStandardMaterial color="#313746" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <boxGeometry args={[0.32, 0.36, 0.32]} />
        <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={1.55} />
      </mesh>
      <mesh position={[0, 1.98, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.42, 0.3, 4]} />
        <meshStandardMaterial color="#222733" roughness={0.78} />
      </mesh>
    </group>
  );
}

/**
 * Ornate Sanctuary Door Leaf with recessed coffered timber panels, iron bands, brass studs & knocker.
 */
function GateDoorLeaf({
  side,
  timber,
}: {
  side: 'left' | 'right';
  timber: { map: THREE.DataTexture; normalMap: THREE.DataTexture };
}) {
  const isLeft = side === 'left';
  const sign = isLeft ? 1 : -1;

  return (
    <group position={[sign * 2.1, 2.75, 0]}>
      {/* Main Thick Cedar Door Slab */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[4.2, 5.5, 0.24]} />
        <meshStandardMaterial
          map={timber.map}
          normalMap={timber.normalMap}
          color="#2c1b13"
          roughness={0.56}
        />
      </mesh>

      {/* Recessed Architectural Coffered Panels (Upper & Lower) */}
      {[-1.25, 1.3].map((py, idx) => (
        <group key={idx} position={[0, py, 0.14]}>
          <mesh castShadow>
            <boxGeometry args={[3.4, 2.0, 0.06]} />
            <meshStandardMaterial color="#1f130d" roughness={0.62} />
          </mesh>
          {/* Vermilion inner trim frame */}
          <mesh>
            <boxGeometry args={[3.55, 2.15, 0.03]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.42} />
          </mesh>
        </group>
      ))}

      {/* Heavy Wrought-Iron Horizontal Reinforcement Straps with Brass Dome Rivets */}
      {[-2.45, 0.02, 2.48].map((by, rowIdx) => (
        <group key={rowIdx} position={[0, by, 0.15]}>
          <mesh castShadow>
            <boxGeometry args={[4.18, 0.24, 0.06]} />
            <meshStandardMaterial color="#171b24" roughness={0.38} metalness={0.82} />
          </mesh>
          {[-1.65, -0.82, 0, 0.82, 1.65].map((sx) => (
            <mesh key={sx} position={[sx, 0, 0.04]} castShadow>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color="#F5B971" metalness={0.92} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Sculpted Brass Ring Knocker & Medallion near center meeting stile */}
      <group position={[sign * 1.62, -0.05, 0.18]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.05, 16]} />
          <meshStandardMaterial color="#251a10" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.14, 0.06]} castShadow>
          <torusGeometry args={[0.18, 0.035, 12, 24]} />
          <meshStandardMaterial color="#F5B971" metalness={0.92} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

export function GatewayAndNexus({
  selectedDomain,
  isGateOpenRef,
  onSelectDomain,
  onHoverTarget,
  onEnterFromGateway,
}: GatewayAndNexusProps) {
  const stonePBR = useMemo(() => createAshlarStonePBR([6, 2]), []);
  const wallStonePBR = useMemo(() => createAshlarStonePBR([12, 3]), []);
  const kawaraPBR = useMemo(() => createKawaraRoofPBR([5, 2]), []);
  const timber = useMemo(() => createTimberTexture(), []);

  const lowerRoofGeo = useMemo(() => createGateRoofGeometry(13.6, 5.2, 1.45), []);
  const upperRoofGeo = useMemo(() => createGateRoofGeometry(15.2, 5.8, 1.75), []);

  const leftGateRef = useRef<THREE.Group>(null);
  const rightGateRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const targetAngle = isGateOpenRef.current ? 1.44 : 0.0;
    const k = 1 - Math.exp(-4.2 * Math.min(delta, 0.05));
    if (leftGateRef.current && rightGateRef.current) {
      leftGateRef.current.rotation.y = THREE.MathUtils.lerp(
        leftGateRef.current.rotation.y,
        targetAngle,
        k
      );
      rightGateRef.current.rotation.y = THREE.MathUtils.lerp(
        rightGateRef.current.rotation.y,
        -targetAngle,
        k
      );
    }
  });

  return (
    <group>
      {/* ==================== ACT 0: MONUMENTAL SANMON SANCTUARY GATEHOUSE (z = 15.5) ==================== */}
      {/* Tall fortress walls + 2-tier Sanmon roof block EVERYTHING behind until doors open */}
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
        {/* Solid Perimeter Bastion Walls sealing the entire left & right horizon behind gate */}
        {[-15.2, 15.2].map((wx) => (
          <group key={wx} position={[wx, 0, 0]}>
            {/* Tall Granite Bastion Wall (6.4m tall, 22m wide per wing) */}
            <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[22.0, 6.4, 1.25]} />
              <meshStandardMaterial
                map={wallStonePBR.map}
                normalMap={wallStonePBR.normalMap}
                normalScale={new THREE.Vector2(1.1, 1.1)}
                roughness={0.86}
              />
            </mesh>
            {/* Dark Tiled Wall Coping Roof Cap */}
            <mesh position={[0, 6.58, 0]} castShadow>
              <boxGeometry args={[22.4, 0.36, 1.85]} />
              <meshStandardMaterial color="#1b202d" roughness={0.55} metalness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Massive Sanmon Gatehouse Pillars (Left & Right of 8.4m opening) */}
        {[-4.55, 4.55].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.35, 1.1, 1.55]} />
              <meshStandardMaterial
                map={stonePBR.map}
                normalMap={stonePBR.normalMap}
                roughness={0.8}
              />
            </mesh>
            <mesh position={[0, 4.3, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.44, 6.6, 16]} />
              <meshStandardMaterial color="#7f1d1d" roughness={0.42} metalness={0.18} />
            </mesh>
          </group>
        ))}

        {/* Upper Gatehouse Transom & Gallery Structure (sealing gap above 5.5m doors up to 7.8m roof) */}
        <mesh position={[0, 6.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 1.9, 1.5]} />
          <meshStandardMaterial
            map={timber.map}
            normalMap={timber.normalMap}
            color="#22140d"
            roughness={0.62}
          />
        </mesh>
        <mesh position={[0, 5.58, 0]} castShadow>
          <boxGeometry args={[10.4, 0.32, 1.7]} />
          <meshStandardMaterial color="#881337" roughness={0.4} metalness={0.2} />
        </mesh>

        {/* Refined Architectural Engraved Plaque ("PWIOI TECH CLUB") */}
        <group position={[0, 6.45, 0.8]}>
          <RoundedBox args={[5.8, 1.1, 0.14]} radius={0.04} castShadow>
            <meshStandardMaterial color="#11141d" roughness={0.35} metalness={0.75} />
          </RoundedBox>
          {/* Gilded Bronze Inner Border */}
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[5.55, 0.92, 0.04]} />
            <meshStandardMaterial color="#926326" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.075]}>
            <boxGeometry args={[5.42, 0.8, 0.02]} />
            <meshStandardMaterial color="#0e1118" roughness={0.4} metalness={0.5} />
          </mesh>
          <Text
            position={[0, 0.08, 0.1]}
            fontSize={0.34}
            letterSpacing={0.22}
            color="#FDE68A"
            anchorX="center"
            anchorY="middle"
            fontWeight={700}
          >
            PWIOI · TECH CLUB
          </Text>
          <Text
            position={[0, -0.22, 0.1]}
            fontSize={0.11}
            letterSpacing={0.32}
            color="#cbd5e1"
            anchorX="center"
            anchorY="middle"
          >
            PW INSTITUTE OF INNOVATION
          </Text>
        </group>

        {/* Two-Tier Grand Sanmon Curved Kawara Roof */}
        <mesh geometry={lowerRoofGeo} position={[0, 7.25, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={kawaraPBR.map}
            normalMap={kawaraPBR.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            color="#1e2432"
            roughness={0.52}
            metalness={0.24}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 8.2, 0]} castShadow>
          <boxGeometry args={[10.2, 1.1, 2.2]} />
          <meshStandardMaterial
            map={timber.map}
            normalMap={timber.normalMap}
            color="#22140d"
            roughness={0.62}
          />
        </mesh>
        <mesh geometry={upperRoofGeo} position={[0, 8.65, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={kawaraPBR.map}
            normalMap={kawaraPBR.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            color="#1b202d"
            roughness={0.5}
            metalness={0.24}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 10.42, 0]} castShadow>
          <boxGeometry args={[9.4, 0.28, 0.36]} />
          <meshStandardMaterial color="#181c26" roughness={0.45} metalness={0.5} />
        </mesh>

        {/* Hanging Warm Chochin Gate Lanterns */}
        {[-3.6, 3.6].map((lx) => (
          <group key={lx} position={[lx, 6.8, 1.55]}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
              <meshStandardMaterial color="#0D1018" />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.28, 14, 14]} />
              <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={1.6} />
            </mesh>
          </group>
        ))}

        {/* ==================== HINGED DOUBLE DOORS (8.4m WIDE, 5.5m TALL) ==================== */}
        <group ref={leftGateRef} position={[-4.2, 0, 0]}>
          <GateDoorLeaf side="left" timber={timber} />
        </group>
        <group ref={rightGateRef} position={[4.2, 0, 0]}>
          <GateDoorLeaf side="right" timber={timber} />
        </group>

        <StoneLantern position={[-6.4, 0, 2.6]} />
        <StoneLantern position={[6.4, 0, 2.6]} />
        <pointLight position={[0, 4.2, 3.8]} intensity={10} distance={16} color="#FDE68A" />
      </group>

      {/* ==================== ACT 1: COURTYARD PAVILION & 4 DOMAINS ==================== */}
      {[10.5, 3.0, -4.5, -12.5, -30.5].map((z) => (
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
