import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  createCodeScreenTexture,
  createDojoBannerTexture,
  createShojiTexture,
  createTatamiTexture,
  createTimberTexture,
} from './proceduralTextures';

interface CodingDojoProps {
  isEntered: boolean;
  onEnter: () => void;
}

export function CodingDojo({ isEntered, onEnter }: CodingDojoProps) {
  const [hovered, setHovered] = useState(false);
  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const lanternLeftRef = useRef<THREE.Group>(null);
  const lanternRightRef = useRef<THREE.Group>(null);

  const timberTex = useMemo(() => createTimberTexture(), []);
  const shojiTex = useMemo(() => createShojiTexture(), []);
  const tatamiTex = useMemo(() => createTatamiTexture(), []);
  const bannerTex = useMemo(() => createDojoBannerTexture(), []);
  const codeTex = useMemo(
    () => createCodeScreenTexture('#fb923c', 'PWIOI // DOJO_KATA.cpp'),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const openAmount = isEntered ? 2.1 : hovered ? 0.65 : 0.0;

    if (leftDoorRef.current && rightDoorRef.current) {
      leftDoorRef.current.position.x = THREE.MathUtils.lerp(
        leftDoorRef.current.position.x,
        -0.95 - openAmount,
        1 - Math.exp(-5.5 * delta)
      );
      rightDoorRef.current.position.x = THREE.MathUtils.lerp(
        rightDoorRef.current.position.x,
        0.95 + openAmount,
        1 - Math.exp(-5.5 * delta)
      );
    }

    if (lanternLeftRef.current && lanternRightRef.current) {
      lanternLeftRef.current.rotation.z = Math.sin(t * 1.4) * 0.045;
      lanternRightRef.current.rotation.z = Math.cos(t * 1.3) * 0.045;
    }
  });

  const highlight = hovered || isEntered;

  return (
    <group
      position={[-13, 0, -45]}
      rotation={[0, 0.24, 0]}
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
        onEnter();
      }}
    >
      {/* Dedicated warm shadow-casting spotlight over the Dojo */}
      <spotLight
        position={[3, 13, 11]}
        angle={0.58}
        penumbra={0.65}
        intensity={highlight ? 55 : 38}
        color="#ffedd5"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />

      {/* ==================== STONE FOUNDATION & STEPS ==================== */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.2, 0.5, 9.6]} />
        <meshStandardMaterial color="#151923" roughness={0.65} metalness={0.25} />
      </mesh>
      {/* Engawa Timber Deck */}
      <mesh position={[0, 0.58, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[10.4, 0.18, 8.8]} />
        <meshStandardMaterial map={timberTex} color="#42281c" roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Stone Entrance Stairs */}
      {[0, 1, 2].map((step) => (
        <mesh
          key={step}
          position={[0, 0.1 + step * 0.18, 5.45 - step * 0.42]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[4.4 - step * 0.2, 0.18, 0.48]} />
          <meshStandardMaterial color="#1c2230" roughness={0.7} metalness={0.2} />
        </mesh>
      ))}

      {/* ==================== ENTRANCE TORII GATE ==================== */}
      <group position={[0, 0, 7.3]}>
        {[-2.1, 2.1].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            {/* Stone pillar base */}
            <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.28, 0.34, 0.6, 16]} />
              <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.3} />
            </mesh>
            {/* Vermilion lacquered pillar */}
            <mesh position={[0, 2.55, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.24, 4.1, 20]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.28} metalness={0.22} />
            </mesh>
          </group>
        ))}
        {/* Lower Nuki tie-beam */}
        <mesh position={[0, 3.65, 0]} castShadow>
          <boxGeometry args={[5.4, 0.24, 0.26]} />
          <meshStandardMaterial color="#991b1b" roughness={0.3} metalness={0.2} />
        </mesh>
        {/* Upper Kasagi curved-look lintel */}
        <mesh position={[0, 4.55, 0]} castShadow>
          <boxGeometry args={[6.4, 0.32, 0.48]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 4.34, 0]} castShadow>
          <boxGeometry args={[5.9, 0.18, 0.36]} />
          <meshStandardMaterial color="#dc2626" roughness={0.3} metalness={0.25} />
        </mesh>
        {/* Glowing Dojo Plaque */}
        <RoundedBox position={[0, 4.08, 0.15]} args={[2.1, 0.55, 0.1]} radius={0.03} castShadow>
          <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.8} />
        </RoundedBox>
        <Text
          position={[0, 4.09, 0.22]}
          fontSize={0.22}
          color="#fb923c"
          anchorX="center"
          anchorY="middle"
          fontWeight={700}
        >
          道場 • CODING DOJO
        </Text>
      </group>

      {/* ==================== MAIN DOJO STRUCTURE & INTERIOR ==================== */}
      <group position={[0, 0.67, -0.4]}>
        {/* Woven Tatami Floor */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[8.8, 0.04, 7.2]} />
          <meshStandardMaterial map={tatamiTex} roughness={0.85} metalness={0.02} />
        </mesh>

        {/* Back Wall & Side Walls (Dark Timber + Warm Shoji Panels) */}
        <mesh position={[0, 2.0, -3.55]} castShadow receiveShadow>
          <boxGeometry args={[9.0, 4.0, 0.22]} />
          <meshStandardMaterial map={timberTex} color="#2c1b13" roughness={0.6} />
        </mesh>
        {[-4.45, 4.45].map((x) => (
          <mesh key={x} position={[x, 2.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.22, 4.0, 7.3]} />
            <meshStandardMaterial map={shojiTex} emissive="#fed7aa" emissiveIntensity={0.22} roughness={0.7} />
          </mesh>
        ))}

        {/* Corner & Front Structural Timber Columns */}
        {[
          [-4.4, -3.5],
          [4.4, -3.5],
          [-4.4, 3.5],
          [4.4, 3.5],
          [-2.1, 3.5],
          [2.1, 3.5],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 2.0, z]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 4.0, 0.3]} />
            <meshStandardMaterial map={timberTex} color="#24150e" roughness={0.55} />
          </mesh>
        ))}

        {/* Front Flanking Shoji Walls */}
        {[-3.25, 3.25].map((x) => (
          <mesh key={x} position={[x, 2.0, 3.5]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 3.85, 0.14]} />
            <meshStandardMaterial
              map={shojiTex}
              emissive="#fb923c"
              emissiveIntensity={0.35}
              roughness={0.65}
            />
          </mesh>
        ))}

        {/* Animated Sliding Shoji Entrance Doors */}
        <mesh ref={leftDoorRef} position={[-0.95, 1.85, 3.46]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 3.65, 0.12]} />
          <meshStandardMaterial
            map={shojiTex}
            emissive="#fdba74"
            emissiveIntensity={highlight ? 0.55 : 0.38}
            roughness={0.6}
          />
        </mesh>
        <mesh ref={rightDoorRef} position={[0.95, 1.85, 3.46]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 3.65, 0.12]} />
          <meshStandardMaterial
            map={shojiTex}
            emissive="#fdba74"
            emissiveIntensity={highlight ? 0.55 : 0.38}
            roughness={0.6}
          />
        </mesh>

        {/* ==================== DOJO INTERIOR FURNISHINGS ==================== */}
        {/* Warm interior sanctuary light */}
        <pointLight position={[0, 3.1, 0]} intensity={14} distance={12} color="#ffedd5" />
        <pointLight position={[0, 1.8, -2.5]} intensity={6} distance={7} color="#fb923c" />

        {/* Rear Tokonoma Sacred Scroll & Illuminated Katana Rack */}
        <mesh position={[0, 2.2, -3.38]}>
          <planeGeometry args={[1.65, 2.45]} />
          <meshStandardMaterial map={bannerTex} roughness={0.65} />
        </mesh>

        {/* Katana Altar Pedestal */}
        <group position={[0, 0.45, -2.65]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.3, 0.75, 0.7]} />
            <meshStandardMaterial color="#1c120d" roughness={0.4} metalness={0.25} />
          </mesh>
          {/* Glowing cyber-katana blade resting horizontally */}
          <mesh position={[0, 0.52, 0.08]} rotation={[0, 0, 0.04]} castShadow>
            <boxGeometry args={[1.85, 0.055, 0.035]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.95}
              roughness={0.1}
              emissive="#fb923c"
              emissiveIntensity={0.45}
            />
          </mesh>
          <mesh position={[-0.65, 0.52, 0.08]}>
            <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
            <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Low Chabudai Coding Desks with Dual Holographic Terminals */}
        {[-2.2, 2.2].map((deskX, idx) => (
          <group key={deskX} position={[deskX, 0, -0.35]} rotation={[0, idx === 0 ? 0.2 : -0.2, 0]}>
            {/* Low wooden desk */}
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.7, 0.08, 0.95]} />
              <meshStandardMaterial color="#3b2316" roughness={0.45} />
            </mesh>
            {[-0.72, 0.72].map((lx) => (
              <mesh key={lx} position={[lx, 0.21, 0]} castShadow>
                <boxGeometry args={[0.08, 0.42, 0.78]} />
                <meshStandardMaterial color="#26160e" roughness={0.5} />
              </mesh>
            ))}
            {/* Glowing Monitor */}
            <mesh position={[0, 0.84, -0.15]} rotation={[-0.12, 0, 0]} castShadow>
              <boxGeometry args={[1.18, 0.7, 0.05]} />
              <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.84, -0.12]} rotation={[-0.12, 0, 0]}>
              <planeGeometry args={[1.08, 0.6]} />
              <meshStandardMaterial
                map={codeTex}
                emissive="#fb923c"
                emissiveMap={codeTex}
                emissiveIntensity={0.95}
              />
            </mesh>
            {/* Zabuton floor cushion */}
            <mesh position={[0, 0.06, 0.78]} castShadow receiveShadow>
              <boxGeometry args={[0.78, 0.1, 0.78]} />
              <meshStandardMaterial color="#7c2d12" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* ==================== LAYERED IRIMOYA PAGODA ROOF ==================== */}
        <group position={[0, 4.05, 0]}>
          {/* Lower Eaves Overhang */}
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.6, 0.26, 9.6]} />
            <meshStandardMaterial color="#111827" roughness={0.45} metalness={0.55} />
          </mesh>
          {/* Upturned Corner Accent Trim */}
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[11.8, 0.07, 9.8]} />
            <meshStandardMaterial color="#9a3412" roughness={0.35} metalness={0.45} />
          </mesh>

          {/* Upper Stepped Roof Tier */}
          <mesh position={[0, 0.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[7.4, 1.85, 4]} />
            <meshStandardMaterial color="#0b1120" roughness={0.42} metalness={0.62} />
          </mesh>

          {/* Roof Ridge Beam & Golden End Finials */}
          <mesh position={[0, 1.82, 0]} castShadow>
            <boxGeometry args={[5.6, 0.24, 0.34]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.7} />
          </mesh>
          {[-2.85, 2.85].map((rx) => (
            <mesh key={rx} position={[rx, 1.94, 0]} castShadow>
              <boxGeometry args={[0.26, 0.38, 0.42]} />
              <meshStandardMaterial color="#d97706" roughness={0.25} metalness={0.9} />
            </mesh>
          ))}
        </group>

        {/* Hanging Swaying Chochin Lanterns */}
        {[
          { ref: lanternLeftRef, pos: [-3.4, 3.35, 4.15] as [number, number, number] },
          { ref: lanternRightRef, pos: [3.4, 3.35, 4.15] as [number, number, number] },
        ].map((item, idx) => (
          <group key={idx} ref={item.ref} position={item.pos}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.28, 16, 16]} />
              <meshStandardMaterial
                color="#fff7ed"
                emissive="#f97316"
                emissiveIntensity={2.1}
                toneMapped={false}
              />
            </mesh>
            <pointLight position={[0, -0.1, 0]} intensity={3.5} distance={6.5} color="#fb923c" />
          </group>
        ))}
      </group>

      {/* Interactive Ground Beacon Badge */}
      {!isEntered && (
        <group position={[0, 0.9, 8.6]}>
          <RoundedBox args={[3.2, 0.62, 0.12]} radius={0.05} castShadow>
            <meshStandardMaterial color="#0b1120" roughness={0.25} metalness={0.85} />
          </RoundedBox>
          <Text position={[0, 0.07, 0.08]} fontSize={0.2} color="#f8fafc" fontWeight={700}>
            ENTER CODING DOJO
          </Text>
          <Text position={[0, -0.15, 0.08]} fontSize={0.1} color="#fb923c">
            CLICK TO STEP INSIDE
          </Text>
        </group>
      )}
    </group>
  );
}
