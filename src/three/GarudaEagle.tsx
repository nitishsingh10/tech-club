import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  createAshlarStonePBR,
  createFeatherNormalMap,
  fbm2D,
} from './proceduralTextures';

interface GarudaEagleProps {
  isFocused: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

function createFeatherGeometry(length: number, width: number, curve = 0.16) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.58, length * 0.35, width * 0.34, length * 0.82);
  shape.quadraticCurveTo(0.02, length * 1.02, 0, length);
  shape.quadraticCurveTo(-0.02, length * 1.02, -width * 0.34, length * 0.82);
  shape.quadraticCurveTo(-width * 0.58, length * 0.35, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 10,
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

function createBasaltCragGeometry() {
  const geo = new THREE.IcosahedronGeometry(1.35, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm2D(v.x * 1.9 + 2.1, v.z * 1.9 + v.y * 1.3, 4);
    const strata = Math.sin(v.y * 6.0 + n * 2.0) * 0.09;
    v.multiplyScalar(0.75 + n * 0.45 + strata);
    if (v.y < -0.5) v.y = -0.5;
    pos.setXYZ(i, v.x, v.y, v.z);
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

  const stonePBR = useMemo(() => createAshlarStonePBR([3, 2]), []);
  const featherNormal = useMemo(() => createFeatherNormalMap(), []);

  const {
    torsoGeo,
    neckGeo,
    beakGeo,
    cragGeo,
    primaryFeatherGeo,
    secondaryFeatherGeo,
    tailFeatherGeo,
  } = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.22, 0.16),
      new THREE.Vector2(0.42, 0.48),
      new THREE.Vector2(0.5, 0.92),
      new THREE.Vector2(0.44, 1.32),
      new THREE.Vector2(0.28, 1.56),
      new THREE.Vector2(0.0, 1.66),
    ];
    const torso = new THREE.LatheGeometry(pts, 28);
    torso.scale(0.92, 1.0, 1.15);
    torso.computeVertexNormals();

    // Organic S-curve raptor neck
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.35, 0.02),
      new THREE.Vector3(0, 1.58, 0.14),
      new THREE.Vector3(0, 1.82, 0.12),
    ]);
    const neck = new THREE.TubeGeometry(neckCurve, 12, 0.21, 14, false);

    // Curved hooked raptor beak
    const beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.2),
      new THREE.Vector3(0, 0.0, 0.36),
      new THREE.Vector3(0, -0.06, 0.49),
      new THREE.Vector3(0, -0.17, 0.52),
    ]);
    const beak = new THREE.TubeGeometry(beakCurve, 14, 0.075, 10, false);
    // Taper beak along curve Z
    const bPos = beak.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const z = bPos.getZ(i);
      const t = Math.max(0, Math.min(1, (z - 0.2) / 0.32));
      const taper = 1 - t * 0.88;
      bPos.setX(i, bPos.getX(i) * taper);
      bPos.setY(i, (bPos.getY(i) + 0.04 * t) * (0.4 + 0.6 * taper) - 0.04 * t);
    }
    beak.computeVertexNormals();

    return {
      torsoGeo: torso,
      neckGeo: neck,
      beakGeo: beak,
      cragGeo: createBasaltCragGeometry(),
      primaryFeatherGeo: createFeatherGeometry(1.62, 0.23, 0.24),
      secondaryFeatherGeo: createFeatherGeometry(1.15, 0.21, 0.16),
      tailFeatherGeo: createFeatherGeometry(1.38, 0.22, 0.14),
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const active = hovered || isFocused;

    if (eagleBodyRef.current) {
      eagleBodyRef.current.position.y = 4.18 + Math.sin(t * 1.5) * 0.018;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.6) * 0.16;
    }
    if (leftWingRef.current && rightWingRef.current) {
      const spread = active ? 0.36 : 0.18;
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
    <meshStandardMaterial
      color="#211711"
      normalMap={featherNormal}
      normalScale={new THREE.Vector2(1.1, 1.1)}
      roughness={0.38}
      metalness={0.55}
    />
  );
  const bronzePlumageMat = (
    <meshStandardMaterial
      color="#4d3019"
      normalMap={featherNormal}
      normalScale={new THREE.Vector2(0.9, 0.9)}
      roughness={0.34}
      metalness={0.65}
    />
  );
  const goldAccentMat = (
    <meshStandardMaterial
      color="#F5B971"
      normalMap={featherNormal}
      roughness={0.22}
      metalness={0.9}
    />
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
      {/* Warm rim spotlight feel via pointLight + subtle overhead volumetric shaft */}
      <pointLight
        position={[0.5, 6.5, 3.2]}
        intensity={highlight ? 18 : 12}
        distance={15}
        color="#FDE68A"
      />
      <mesh position={[0, 7.6, 0]}>
        <coneGeometry args={[3.8, 7.8, 24, 1, true]} />
        <meshBasicMaterial
          color="#FDE68A"
          transparent
          opacity={highlight ? 0.065 : 0.03}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Ashlar Stone Monument Tiered Plinth */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.2, 4.7, 0.5, 8]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          normalScale={new THREE.Vector2(1.2, 1.2)}
          roughnessMap={stonePBR.roughnessMap}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.2, 3.65, 0.45, 8]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          roughness={0.78}
        />
      </mesh>
      <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.22, 0.04, 12, 36]} />
        <meshStandardMaterial
          color="#F5B971"
          emissive="#F5B971"
          emissiveIntensity={highlight ? 1.4 : 0.65}
        />
      </mesh>

      <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.4, 1.95, 2.45, 8]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          normalScale={new THREE.Vector2(1.2, 1.2)}
          roughness={0.75}
        />
      </mesh>

      {/* Organic FBM-Displaced Basalt Cliff Crag Perch */}
      <group position={[0, 3.55, 0]}>
        <mesh geometry={cragGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={stonePBR.map}
            normalMap={stonePBR.normalMap}
            normalScale={new THREE.Vector2(1.5, 1.5)}
            roughness={0.9}
          />
        </mesh>
        <mesh geometry={cragGeo} position={[0.45, 0.15, 0.25]} scale={0.55} castShadow receiveShadow>
          <meshStandardMaterial
            map={stonePBR.map}
            normalMap={stonePBR.normalMap}
            roughness={0.9}
          />
        </mesh>
      </group>

      {/* Flanking Stone Sanctuary Lantern Pillars */}
      {[-3.2, 3.2].map((x) => (
        <group key={x} position={[x, 0, -1.5]}>
          <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 4.0, 0.52]} />
            <meshStandardMaterial
              map={stonePBR.map}
              normalMap={stonePBR.normalMap}
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, 3.6, 0.28]}>
            <boxGeometry args={[0.16, 0.42, 0.06]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={1.5} />
          </mesh>
        </group>
      ))}

      {/* Sculpted Bronze & Gold 3D Eagle (Garuda) */}
      <group ref={eagleBodyRef} position={[0, 4.18, 0.15]}>
        <group rotation={[0.38, 0, 0]}>
          <mesh geometry={torsoGeo} castShadow receiveShadow>
            {bronzePlumageMat}
          </mesh>
          <mesh geometry={neckGeo} castShadow receiveShadow>
            {goldAccentMat}
          </mesh>
          <mesh position={[0, 0.95, 0.4]} scale={[0.74, 0.86, 0.52]} castShadow>
            <sphereGeometry args={[0.44, 20, 20]} />
            {bronzePlumageMat}
          </mesh>

          {/* Eagle Head & Curved Hooked Beak */}
          <group ref={headRef} position={[0, 1.84, 0.12]}>
            <mesh scale={[0.92, 0.96, 1.12]} castShadow receiveShadow>
              <sphereGeometry args={[0.25, 20, 20]} />
              <meshStandardMaterial color="#F4F4F0" roughness={0.38} metalness={0.28} />
            </mesh>
            {/* Fierce Supraorbital Brow Ridges */}
            {[-0.12, 0.12].map((bx, i) => (
              <mesh
                key={i}
                position={[bx, 0.09, 0.13]}
                rotation={[0.22, i === 0 ? 0.35 : -0.35, i === 0 ? -0.22 : 0.22]}
                castShadow
              >
                <boxGeometry args={[0.13, 0.05, 0.18]} />
                <meshStandardMaterial color="#e7e1d3" roughness={0.42} />
              </mesh>
            ))}
            {/* Amber Eyes */}
            {[-0.13, 0.13].map((ex, i) => (
              <mesh key={i} position={[ex, 0.04, 0.17]}>
                <sphereGeometry args={[0.042, 12, 12]} />
                <meshStandardMaterial color="#FDE68A" emissive="#F5B971" emissiveIntensity={2.0} />
              </mesh>
            ))}
            {/* Curved Hooked Beak */}
            <mesh geometry={beakGeo} castShadow>
              {goldAccentMat}
            </mesh>
          </group>

          {/* Left Wing (11 overlapping normal-mapped feathers) */}
          <group ref={leftWingRef} position={[-0.44, 1.32, -0.08]} rotation={[0.1, 0.25, 0.18]}>
            <mesh position={[-0.25, 0.05, 0]} rotation={[0, 0, 0.4]} castShadow>
              <sphereGeometry args={[0.32, 16, 16]} />
              {bronzePlumageMat}
            </mesh>
            {Array.from({ length: 11 }).map((_, idx) => {
              const angle = -0.3 + idx * 0.14;
              const isTip = idx >= 8;
              return (
                <mesh
                  key={idx}
                  geometry={idx < 5 ? secondaryFeatherGeo : primaryFeatherGeo}
                  position={[-0.2 - idx * 0.1, -0.14 - idx * 0.035, -0.045 * idx]}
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
              <sphereGeometry args={[0.32, 16, 16]} />
              {bronzePlumageMat}
            </mesh>
            {Array.from({ length: 11 }).map((_, idx) => {
              const angle = -0.3 + idx * 0.14;
              const isTip = idx >= 8;
              return (
                <mesh
                  key={idx}
                  geometry={idx < 5 ? secondaryFeatherGeo : primaryFeatherGeo}
                  position={[0.2 + idx * 0.1, -0.14 - idx * 0.035, -0.045 * idx]}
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

        {/* Legs & Gripping Talons */}
        {[-0.24, 0.24].map((lx, idx) => (
          <group key={idx} position={[lx, 0.18, 0.22]}>
            <mesh position={[0, 0.12, 0]} rotation={[0.2, 0, 0]} castShadow>
              <coneGeometry args={[0.18, 0.42, 12]} />
              {bronzePlumageMat}
            </mesh>
            <mesh position={[0, -0.18, 0.08]} rotation={[-0.25, 0, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.045, 0.36, 10]} />
              {goldAccentMat}
            </mesh>
            {[-0.07, 0, 0.07].map((tx, ti) => (
              <mesh
                key={ti}
                position={[tx, -0.35, 0.18]}
                rotation={[Math.PI / 2 + 0.55, 0, tx * 1.4]}
                castShadow
              >
                <coneGeometry args={[0.025, 0.18, 8]} />
                <meshStandardMaterial color="#09090b" roughness={0.28} metalness={0.75} />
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
