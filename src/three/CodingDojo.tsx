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
  onHoverChange: (hovered: boolean) => void;
}

export function CodingDojo({ isEntered, onEnter, onHoverChange }: CodingDojoProps) {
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
    () => createCodeScreenTexture('#FDE68A', 'PWIOI // DOJO_KATA.cpp'),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const openAmount = isEntered ? 2.1 : hovered ? 0.6 : 0.0;
    const smooth = 1 - Math.exp(-5.5 * delta);

    if (leftDoorRef.current && rightDoorRef.current) {
      leftDoorRef.current.position.x = THREE.MathUtils.lerp(
        leftDoorRef.current.position.x,
        -0.95 - openAmount,
        smooth
      );
      rightDoorRef.current.position.x = THREE.MathUtils.lerp(
        rightDoorRef.current.position.x,
        0.95 + openAmount,
        smooth
      );
    }

    if (lanternLeftRef.current && lanternRightRef.current) {
      lanternLeftRef.current.rotation.z = Math.sin(t * 1.4) * 0.04;
      lanternRightRef.current.rotation.z = Math.cos(t * 1.3) * 0.04;
    }
  });

  const highlight = hovered || isEntered;

  return (
    <group
      position={[-12.5, 0, -44]}
      rotation={[0, 0.24, 0]}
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
        onEnter();
      }}
    >
      {/* Stone Foundation & Timber Engawa Veranda */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.0, 0.5, 9.4]} />
        <meshStandardMaterial color="#13161f" roughness={0.78} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.58, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[10.2, 0.18, 8.6]} />
        <meshStandardMaterial map={timberTex} color="#3a2318" roughness={0.55} />
      </mesh>

      {/* Stone Steps */}
      {[0, 1, 2].map((step) => (
        <mesh
          key={step}
          position={[0, 0.1 + step * 0.18, 5.35 - step * 0.42]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[4.2 - step * 0.2, 0.18, 0.48]} />
          <meshStandardMaterial color="#1c202c" roughness={0.8} />
        </mesh>
      ))}

      {/* Entrance Torii Gate */}
      <group position={[0, 0, 7.1]}>
        {[-2.05, 2.05].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.28, 0.34, 0.6, 12]} />
              <meshStandardMaterial color="#141821" roughness={0.75} />
            </mesh>
            <mesh position={[0, 2.5, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.24, 4.0, 16]} />
              <meshStandardMaterial color="#9F1239" roughness={0.38} metalness={0.18} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 3.6, 0]} castShadow>
          <boxGeometry args={[5.2, 0.24, 0.26]} />
          <meshStandardMaterial color="#881337" roughness={0.38} />
        </mesh>
        <mesh position={[0, 4.5, 0]} castShadow>
          <boxGeometry args={[6.2, 0.32, 0.46]} />
          <meshStandardMaterial color="#0D1018" roughness={0.48} metalness={0.45} />
        </mesh>
        <mesh position={[0, 4.28, 0]} castShadow>
          <boxGeometry args={[5.7, 0.18, 0.34]} />
          <meshStandardMaterial color="#E11D48" roughness={0.35} />
        </mesh>
        <RoundedBox position={[0, 4.02, 0.15]} args={[2.15, 0.52, 0.1]} radius={0.03} castShadow>
          <meshStandardMaterial color="#0D1018" roughness={0.4} metalness={0.5} />
        </RoundedBox>
        <Text
          position={[0, 4.03, 0.22]}
          fontSize={0.21}
          color="#FDE68A"
          anchorX="center"
          anchorY="middle"
          fontWeight={700}
        >
          道場 • CODING DOJO
        </Text>
      </group>

      {/* Main Dojo Structure & Interior */}
      <group position={[0, 0.67, -0.4]}>
        {/* Tatami Mat Floor */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[8.6, 0.04, 7.0]} />
          <meshStandardMaterial map={tatamiTex} roughness={0.88} />
        </mesh>

        {/* Back & Side Walls */}
        <mesh position={[0, 2.0, -3.45]} castShadow receiveShadow>
          <boxGeometry args={[8.8, 4.0, 0.22]} />
          <meshStandardMaterial map={timberTex} color="#281810" roughness={0.65} />
        </mesh>
        {[-4.35, 4.35].map((x) => (
          <mesh key={x} position={[x, 2.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 4.0, 7.1]} />
            <meshStandardMaterial
              map={shojiTex}
              emissive="#F5B971"
              emissiveIntensity={0.22}
              roughness={0.72}
            />
          </mesh>
        ))}

        {/* Timber Columns */}
        {[
          [-4.3, -3.4],
          [4.3, -3.4],
          [-4.3, 3.4],
          [4.3, 3.4],
          [-2.05, 3.4],
          [2.05, 3.4],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 2.0, z]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 4.0, 0.28]} />
            <meshStandardMaterial map={timberTex} color="#20130d" roughness={0.6} />
          </mesh>
        ))}

        {/* Front Flanking Shoji Walls */}
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 2.0, 3.4]} castShadow receiveShadow>
            <boxGeometry args={[2.05, 3.8, 0.14]} />
            <meshStandardMaterial
              map={shojiTex}
              emissive="#F5B971"
              emissiveIntensity={0.32}
              roughness={0.68}
            />
          </mesh>
        ))}

        {/* Animated Sliding Shoji Doors */}
        <mesh ref={leftDoorRef} position={[-0.95, 1.85, 3.36]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 3.65, 0.12]} />
          <meshStandardMaterial
            map={shojiTex}
            emissive="#FDE68A"
            emissiveIntensity={highlight ? 0.5 : 0.34}
            roughness={0.65}
          />
        </mesh>
        <mesh ref={rightDoorRef} position={[0.95, 1.85, 3.36]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 3.65, 0.12]} />
          <meshStandardMaterial
            map={shojiTex}
            emissive="#FDE68A"
            emissiveIntensity={highlight ? 0.5 : 0.34}
            roughness={0.65}
          />
        </mesh>

        {/* Warm Interior Sanctuary Light (fast non-shadow pointLight) */}
        <pointLight position={[0, 3.0, 0]} intensity={12} distance={13} color="#FDE68A" />

        {/* Rear Tokonoma Scroll & Katana Altar */}
        <mesh position={[0, 2.2, -3.28]}>
          <planeGeometry args={[1.6, 2.4]} />
          <meshStandardMaterial map={bannerTex} roughness={0.7} />
        </mesh>

        <group position={[0, 0.44, -2.55]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.72, 0.68]} />
            <meshStandardMaterial color="#1a110c" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.5, 0.08]} rotation={[0, 0, 0.04]} castShadow>
            <boxGeometry args={[1.8, 0.05, 0.03]} />
            <meshStandardMaterial color="#F4F4F0" metalness={0.92} roughness={0.14} />
          </mesh>
        </group>

        {/* Low Chabudai Coding Desks */}
        {[-2.1, 2.1].map((deskX, idx) => (
          <group key={deskX} position={[deskX, 0, -0.3]} rotation={[0, idx === 0 ? 0.2 : -0.2, 0]}>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.65, 0.08, 0.92]} />
              <meshStandardMaterial color="#362014" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.82, -0.15]} rotation={[-0.12, 0, 0]} castShadow>
              <boxGeometry args={[1.14, 0.68, 0.05]} />
              <meshStandardMaterial color="#0D1018" roughness={0.3} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.82, -0.12]} rotation={[-0.12, 0, 0]}>
              <planeGeometry args={[1.04, 0.58]} />
              <meshStandardMaterial
                map={codeTex}
                emissive="#F5B971"
                emissiveMap={codeTex}
                emissiveIntensity={0.85}
              />
            </mesh>
            <mesh position={[0, 0.06, 0.75]} receiveShadow>
              <boxGeometry args={[0.76, 0.1, 0.76]} />
              <meshStandardMaterial color="#881337" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Layered Dark Slate Pagoda Roof */}
        <group position={[0, 4.02, 0]}>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.4, 0.26, 9.4]} />
            <meshStandardMaterial color="#0D1018" roughness={0.55} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.84, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[7.2, 1.8, 4]} />
            <meshStandardMaterial color="#12151f" roughness={0.52} metalness={0.38} />
          </mesh>
          <mesh position={[0, 1.8, 0]} castShadow>
            <boxGeometry args={[5.4, 0.24, 0.34]} />
            <meshStandardMaterial color="#1e2230" roughness={0.45} metalness={0.45} />
          </mesh>
          {[-2.75, 2.75].map((rx) => (
            <mesh key={rx} position={[rx, 1.92, 0]} castShadow>
              <boxGeometry args={[0.25, 0.36, 0.4]} />
              <meshStandardMaterial color="#F5B971" roughness={0.28} metalness={0.85} />
            </mesh>
          ))}
        </group>

        {/* Swaying Chochin Lanterns */}
        {[
          { ref: lanternLeftRef, pos: [-3.3, 3.3, 4.05] as [number, number, number] },
          { ref: lanternRightRef, pos: [3.3, 3.3, 4.05] as [number, number, number] },
        ].map((item, idx) => (
          <group key={idx} ref={item.ref} position={item.pos}>
            <mesh position={[0, 0.32, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.45, 8]} />
              <meshStandardMaterial color="#0D1018" />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.26, 14, 14]} />
              <meshStandardMaterial
                color="#FDE68A"
                emissive="#F5B971"
                emissiveIntensity={1.65}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Ground Waypoint Sign (appears only on hover) */}
      {hovered && !isEntered && (
        <group position={[0, 0.85, 8.4]}>
          <RoundedBox args={[3.1, 0.58, 0.1]} radius={0.04} castShadow>
            <meshStandardMaterial color="#090B10" roughness={0.4} metalness={0.55} />
          </RoundedBox>
          <Text position={[0, 0.07, 0.07]} fontSize={0.19} color="#F4F4F0" fontWeight={700}>
            ENTER CODING DOJO
          </Text>
          <Text position={[0, -0.14, 0.07]} fontSize={0.095} color="#E11D48">
            CLICK TO STEP INSIDE
          </Text>
        </group>
      )}
    </group>
  );
}
