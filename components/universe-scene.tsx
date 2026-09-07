'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
const membraneVertex = `varying vec3 vNormal; varying vec3 vPosition; varying vec3 vLocal; void main(){ vLocal=position; vec4 p=modelViewMatrix*vec4(position,1.0); vPosition=p.xyz; vNormal=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }`;
const membraneFragment = `uniform vec3 tint; varying vec3 vNormal; varying vec3 vPosition; varying vec3 vLocal; void main(){float rim=pow(1.0-abs(dot(normalize(vNormal),normalize(-vPosition))),2.3); float grain=sin(vLocal.x*72.0)*sin(vLocal.y*68.0)*sin(vLocal.z*78.0); float bands=pow(abs(sin(vLocal.y*19.0+sin(vLocal.x*8.0)*2.0)),12.0); gl_FragColor=vec4(tint*(0.24+rim*1.6+bands*.15+grain*.04),.07+rim*.73+bands*.03);}`;
function Membrane({ color, scale = 1 }: { color: string; scale?: number }) {
  const uniforms = useMemo(
    () => ({ tint: { value: new THREE.Color(color) } }),
    [color],
  );
  return (
    <mesh scale={scale}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        vertexShader={membraneVertex}
        fragmentShader={membraneFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
function Granules({ color, count = 35 }: { color: string; count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996;
      const y = 1 - (2 * (i + 0.5)) / count;
      const r = Math.sqrt(1 - y * y) * (0.63 + 0.13 * Math.sin(i * 8));
      dummy.position.set(Math.cos(angle) * r, y * 0.73, Math.sin(angle) * r);
      dummy.scale.setScalar(0.025 + (i % 4) * 0.009);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.35}
        roughness={0.45}
      />
    </instancedMesh>
  );
}
function Cell({
  position,
  size,
  color,
  active,
  small,
}: {
  position: [number, number, number];
  size: number;
  color: string;
  active: boolean;
  small: boolean;
}) {
  return (
    <Float
      speed={active ? 0.45 : 0}
      rotationIntensity={0.12}
      floatIntensity={0.23}
    >
      <group position={position} scale={size}>
        <Membrane color={color} />
        <Membrane color={color} scale={0.97} />
        <mesh
          position={[0.13, 0.04, 0.05]}
          rotation={[0.4, 0.3, 0.2]}
          scale={[0.34, 0.29, 0.32]}
        >
          <icosahedronGeometry args={[1, 3]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.4}
            roughness={0.4}
            metalness={0.25}
          />
        </mesh>
        <mesh position={[0.18, 0.09, 0.22]} scale={0.085}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial
            color="#f2e7ff"
            emissive={color}
            emissiveIntensity={0.65}
          />
        </mesh>
        <Granules color={color} count={small ? 18 : 36} />
      </group>
    </Float>
  );
}
function Spiral({
  position,
  color,
  active,
}: {
  position: [number, number, number];
  color: string;
  active: boolean;
}) {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        Array.from({ length: 65 }, (_, i) => {
          const t = i / 64;
          return new THREE.Vector3(
            Math.cos(t * Math.PI * 7) * 0.21,
            t * 2 - 1,
            Math.sin(t * Math.PI * 7) * 0.21,
          );
        }),
      ),
    [],
  );
  return (
    <Float
      speed={active ? 0.4 : 0}
      floatIntensity={0.25}
      rotationIntensity={0.18}
    >
      <mesh position={position} rotation={[0.3, 0.4, -0.65]}>
        <tubeGeometry args={[curve, 80, 0.065, 8, false]} />
        <meshStandardMaterial
          color={color}
          roughness={0.25}
          metalness={0.35}
          emissive={color}
          emissiveIntensity={0.25}
        />
      </mesh>
    </Float>
  );
}
function Bacillus({
  position,
  rotation,
  color,
  active,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  active: boolean;
}) {
  const flagellum = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        Array.from(
          { length: 24 },
          (_, i) =>
            new THREE.Vector3(
              Math.sin(i * 0.42) * 0.13,
              -0.75 - i * 0.052,
              Math.cos(i * 0.45) * 0.13,
            ),
        ),
      ),
    [],
  );
  return (
    <Float
      speed={active ? 0.6 : 0}
      floatIntensity={0.3}
      rotationIntensity={0.2}
    >
      <group position={position} rotation={rotation}>
        <mesh>
          <capsuleGeometry args={[0.22, 0.8, 8, 16]} />
          <meshStandardMaterial
            color={color}
            roughness={0.32}
            metalness={0.35}
            emissive={color}
            emissiveIntensity={0.16}
          />
        </mesh>
        <mesh>
          <tubeGeometry args={[flagellum, 32, 0.014, 5, false]} />
          <meshBasicMaterial color={color} transparent opacity={0.6} />
        </mesh>
        {[-0.3, 0, 0.3].map((y) => (
          <mesh position={[0.16, y, 0.14]} key={y} scale={0.04}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#efdaff" />
          </mesh>
        ))}
      </group>
    </Float>
  );
}
function Particles({ small, active }: { small: boolean; active: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const count = small ? 120 : 400;
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      out[i * 3] = Math.sin(i * 127.1) * 17;
      out[i * 3 + 1] = Math.sin(i * 311.7) * 9;
      out[i * 3 + 2] = Math.cos(i * 73.3) * 9 - 4;
    }
    return out;
  }, [small]);
  useFrame((_, delta) => {
    if (active && ref.current)
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.007;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#91bfc8"
        size={0.018}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </points>
  );
}
function World({ active, small }: { active: boolean; small: boolean }) {
  const pointer = useRef({ x: 0, y: 0, scroll: 0 });
  const group = useRef<THREE.Group>(null);
  const { invalidate } = useThree();
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / innerHeight - 0.5) * 2;
    };
    const scroll = () => {
      pointer.current.scroll = Math.min(window.scrollY / innerHeight, 1);
    };
    if (active && !small) {
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('scroll', scroll, { passive: true });
    }
    invalidate();
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
    };
  }, [active, small, invalidate]);
  useFrame((_, delta) => {
    if (!group.current || !active) return;
    const t = 1 - Math.exp(-Math.min(delta, 0.05) * 2);
    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      pointer.current.x * 0.09,
      t,
    );
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      pointer.current.y * 0.035,
      t,
    );
    group.current.position.y = THREE.MathUtils.lerp(
      group.current.position.y,
      pointer.current.scroll * 0.5,
      t,
    );
  });
  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 5, 6]} intensity={2.4} color="#e2cfff" />
      <pointLight position={[-3, -2, 4]} intensity={28} color="#6171e8" />
      <group ref={group}>
        <Particles small={small} active={active} />
        <group position={small ? [-1.3, -0.8, -1] : [0, 0, 0]}>
          <Cell
            position={[3.1, 0.5, 0]}
            size={1.75}
            color="#ad85ef"
            active={active}
            small={small}
          />
          <Cell
            position={[5, -1.65, -1.5]}
            size={0.7}
            color="#ed9bc9"
            active={active}
            small={small}
          />
          <Cell
            position={[0.9, 2.2, -2]}
            size={0.57}
            color="#84bde9"
            active={active}
            small={small}
          />
          <Cell
            position={[-5.4, -2.15, -1]}
            size={0.68}
            color="#8065a4"
            active={active}
            small={small}
          />
          <Bacillus
            position={[5, 2.4, -1.2]}
            rotation={[0.25, 0.3, -0.65]}
            color="#d0a1f1"
            active={active}
          />
          <Bacillus
            position={[0.6, -2.2, 0.1]}
            rotation={[0.3, 0.8, 1.05]}
            color="#689be1"
            active={active}
          />
          <Spiral position={[5.8, 0.15, -2]} color="#d597db" active={active} />
          {!small && (
            <>
              <Bacillus
                position={[-4.1, 2.65, -3]}
                rotation={[0.4, 0.8, 0.5]}
                color="#8a68a3"
                active={active}
              />
              <Cell
                position={[2.3, -2.8, -4]}
                size={0.4}
                color="#cd9acd"
                active={active}
                small={small}
              />
            </>
          )}
        </group>
      </group>
    </>
  );
}
export default function UniverseScene({
  active,
  small,
  onReady,
  onLost,
}: {
  active: boolean;
  small: boolean;
  onReady: () => void;
  onLost: () => void;
}) {
  return (
    <Canvas
      className="universe-canvas"
      camera={{ position: [0, 0, 10], fov: 44 }}
      dpr={[1, small ? 1.2 : 1.5]}
      frameloop={active ? 'always' : 'demand'}
      gl={{ alpha: true, antialias: !small, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl.setClearColor('#050910', 0);
        gl.domElement.addEventListener('webglcontextlost', onLost, {
          once: true,
        });
        onReady();
      }}
    >
      <World active={active} small={small} />
    </Canvas>
  );
}
