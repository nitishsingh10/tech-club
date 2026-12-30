import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { createAshlarStonePBR, fbm2D } from './proceduralTextures';

interface GarudaEagleProps {
  isFocused: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

function createBasaltCragGeometry() {
  const geo = new THREE.IcosahedronGeometry(1.4, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm2D(v.x * 1.9 + 2.1, v.z * 1.9 + v.y * 1.3, 4);
    const strata = Math.sin(v.y * 6.0 + n * 2.0) * 0.09;
    v.multiplyScalar(0.76 + n * 0.44 + strata);
    if (v.y < -0.5) v.y = -0.5;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Loads the realistic 15,352-vertex PBR textured Eagle GLTF model from /models/eagle.glb.
 */
function RealisticEagleModel({ highlight }: { highlight: boolean }) {
  const { scene } = useGLTF('/models/eagle.glb');
  const eagleRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.envMapIntensity = highlight ? 1.7 : 1.35;
      }
    });
  }, [clonedScene, highlight]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (eagleRef.current) {
      eagleRef.current.rotation.y = Math.sin(t * 0.55) * 0.08;
    }
  });

  return (
    <group ref={eagleRef} position={[0, 4.1, 0.1]}>
      <primitive object={clonedScene} scale={6.8} />
    </group>
  );
}

useGLTF.preload('/models/eagle.glb');

export function GarudaEagle({ isFocused, onSelect, onHoverChange }: GarudaEagleProps) {
  const [hovered, setHovered] = useState(false);
  const stonePBR = useMemo(() => createAshlarStonePBR([3, 2]), []);
  const cragGeo = useMemo(() => createBasaltCragGeometry(), []);

  const highlight = hovered || isFocused;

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
      <pointLight
        position={[0.5, 6.8, 3.4]}
        intensity={highlight ? 16 : 11}
        distance={16}
        color="#FDE68A"
      />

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

      {/* Organic Basalt Cliff Perch */}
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

      {/* Realistic 3D PBR Eagle Model */}
      <Suspense fallback={null}>
        <RealisticEagleModel highlight={highlight} />
      </Suspense>

      {/* Ground Waypoint Sign (appears only on hover) */}
      {hovered && !isFocused && (
        <group position={[0, 0.85, 5.0]}>
          <RoundedBox args={[3.2, 0.58, 0.1]} radius={0.04} castShadow>
            <meshStandardMaterial color="#111520" roughness={0.4} metalness={0.55} />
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
