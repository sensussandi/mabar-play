import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { SumoState, SumoPlayerState } from '../../../../shared/types';

useGLTF.preload('/models/sumo-stadium.glb');
useGLTF.preload('/models/sumo-wrestler.glb');

const WORLD_RING_RADIUS = 4.5;

// ---------------------------------------------------------------- Error boundary
class WebGLErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div style={fallbackStyles.webglError}>
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <h3>WebGL Tidak Tersedia</h3>
          <p>Perangkat Anda tidak mendukung 3D graphics. Coba perbarui browser atau periksa pengaturan hardware acceleration.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const fallbackStyles = {
  webglError: {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    background: '#120F0D',
    color: '#FAF3E8',
    textAlign: 'center' as const,
    padding: '2rem',
  },
};

// ---------------------------------------------------------------- Procedural fallback while GLB loads
function ProceduralFallbackArena() {
  return (
    <group>
      {/* Clay dohyo */}
      <mesh receiveShadow position={[0, -0.05, 0]}>
        <cylinderGeometry args={[5.2, 5.6, 0.3, 48]} />
        <meshStandardMaterial color="#8a7460" roughness={0.9} />
      </mesh>
      {/* Tawara ring */}
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.5, 0.28, 10, 64]} />
        <meshStandardMaterial color="#d8c98a" roughness={0.8} />
      </mesh>
      {/* Chalk line */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.1, 4.35, 64]} />
        <meshStandardMaterial color="#f5f0dc" />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- Stadium model
function StadiumModel() {
  const { scene } = useGLTF('/models/sumo-stadium.glb');
  const prepared = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = false;
        child.receiveShadow = true;
      }
    });
    return cloned;
  }, [scene]);
  return <primitive object={prepared} />;
}

// ---------------------------------------------------------------- Wrestler instance
function WrestlerMesh({
  player,
  scale,
  previewMode,
}: {
  player: SumoPlayerState;
  scale: number;
  previewMode: boolean;
}) {
  const posRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const dashRingRef = useRef<THREE.Mesh>(null);

  const { scene } = useGLTF('/models/sumo-wrestler.glb');
  const wrestler = useMemo(() => {
    const cloned = scene.clone(true);
    const tintMat = (m: THREE.Material) => {
      const c = m.clone();
      if (c.name === 'MawashiMat' || c.name.startsWith('MawashiMat')) {
        (c as THREE.MeshStandardMaterial).color.set(player.color);
      } else if (c.name === 'SkinMat' || c.name.startsWith('SkinMat')) {
        (c as THREE.MeshStandardMaterial).color.set('#DCA07A');
      }
      return c;
    };
    // Clone every material so tinting never bleeds across players
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(tintMat);
        } else if (mesh.material) {
          mesh.material = tintMat(mesh.material);
        }
      }
    });
    return cloned;
  }, [scene, player.color]);

  const initialPos = useMemo<[number, number, number]>(() => [player.x * scale, 0, player.y * scale], []);
  const targetX = player.x * scale;
  const targetZ = player.y * scale;
  // Model faces +Z. facingAngle=atan2(dy,dx). RotY = atan2(cos(f), sin(f))
  // so dx=1,dy=0 -> f=0 -> RotY=+PI/2 -> +Z points toward +X.
  const targetRotY = Math.atan2(
    Math.cos(player.facingAngle),
    Math.sin(player.facingAngle)
  );

  useFrame((stateFrame, delta) => {
    const body = bodyRef.current;
    if (!body) return;
    const t = stateFrame.clock.elapsedTime;

    if (!player.alive) {
      // Tumble off the dohyo edge
      const lerp = Math.min(1, delta * 1.6);
      const pos = posRef.current;
      if (pos) {
        pos.position.x += (targetX - pos.position.x) * lerp;
        pos.position.z += (targetZ - pos.position.z) * lerp;
        pos.position.y += (-2.8 - pos.position.y) * lerp;
      }
      body.rotation.y += shortestAngleDelta(body.rotation.y, targetRotY) * lerp;
      body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, 0.5, lerp);
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, 0.35, lerp);
      if (dashRingRef.current) dashRingRef.current.visible = false;
      return;
    }

    const lerp = Math.min(1, delta * 8);
    const pos = posRef.current;
    if (pos) {
      pos.position.x += (targetX - pos.position.x) * lerp;
      pos.position.z += (targetZ - pos.position.z) * lerp;

      // Smooth y: back to floor when alive
      pos.position.y += (0 - pos.position.y) * Math.min(1, delta * 6);

      const speed = Math.hypot(player.vx, player.vy);
      const bob = Math.sin(t * 14) * 0.04 * Math.min(1, speed / 200);
      pos.position.y += bob;
    }

    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, 0, lerp);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, player.dashActiveLeft > 0 ? 0.22 : 0, lerp);
    body.rotation.y += shortestAngleDelta(body.rotation.y, targetRotY) * Math.min(1, delta * 10);

    // Dash shockwave
    const ring = dashRingRef.current;
    if (ring) {
      if (player.dashActiveLeft > 0) {
        ring.visible = true;
        const expand = 1 + (0.6 - Math.min(player.dashActiveLeft, 0.6)) * 1.8;
        ring.scale.setScalar(expand);
        const mat = (ring.material as THREE.MeshBasicMaterial);
        mat.opacity = 0.55 * Math.max(0, player.dashActiveLeft / 0.6);
      } else {
        ring.visible = false;
      }
    }
  });

  return (
    <group ref={posRef} position={initialPos}>
      <group ref={bodyRef} scale={1.0}>
        <primitive object={wrestler} />
        <mesh ref={dashRingRef} position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <torusGeometry args={[0.9, 0.06, 8, 48]} />
          <meshBasicMaterial color="#F59E0B" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      {!previewMode && player.alive && (
        <Html position={[0, 2.2, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <div className="sumo-nameplate" style={{ transform: 'translate(-50%, -50%)' }}>
            <span className="sumo-nameplate-dot" style={{ background: player.color }} />
            {player.name}
          </div>
        </Html>
      )}
    </group>
  );
}

// shortest-angle delta, handles wrapping at ±PI
function shortestAngleDelta(current: number, target: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ---------------------------------------------------------------- Shrinking red dashed danger ring
// 48 thin flat arc segments arranged on a ring — reliable across all WebGL
// drivers including ANGLE/Windows. The ring scales down as arenaRadius shrinks.
function DangerRingSimple({ state: sumo, scale }: { state: SumoState; scale: number }) {
  const groupRef = useRef<THREE.Group>(null);

  const arcs = useMemo(() => {
    const COUNT = 48;
    const arr: { x: number; z: number; rot: number }[] = [];
    for (let i = 0; i < COUNT; i++) {
      const a = (i / COUNT) * Math.PI * 2;
      arr.push({ x: Math.cos(a), z: Math.sin(a), rot: a });
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const target = sumo.arenaRadius * scale;
    const g = groupRef.current;
    g.scale.x = THREE.MathUtils.lerp(g.scale.x, target, Math.min(1, delta * 8));
    g.scale.z = THREE.MathUtils.lerp(g.scale.z, target, Math.min(1, delta * 8));
  });

  return (
    <group ref={groupRef} position={[0, 0.22, 0]} scale={[sumo.arenaRadius * scale, 1, sumo.arenaRadius * scale]}>
      {arcs.map((arc, i) => (
        <group key={i} rotation={[0, -arc.rot, 0]}>
          <mesh position={[1, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.028, 0.09]} />
            <meshBasicMaterial color="#EF4444" transparent opacity={0.92} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- Camera rig
function CameraRig({ previewMode }: { previewMode: boolean }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);

  useFrame((stateFrame, delta) => {
    const t = stateFrame.clock.elapsedTime;
    if (previewMode) {
      const angle = t * 0.25;
      const radius = 12.4;
      camera.position.x = Math.sin(angle * 0.5) * radius * 0.9;
      camera.position.z = Math.cos(angle * 0.5) * radius;
      camera.position.y = 7.2 + Math.sin(t * 0.25) * 2.2 * 0.15;
      camera.lookAt(target);
    } else {
      // Glide back to the centered isometric 3/4 gameplay view
      const lerp = Math.min(1, delta * 5);
      camera.position.x += (0 - camera.position.x) * lerp;
      camera.position.z += (9.4 - camera.position.z) * lerp;
      camera.position.y += (7.2 - camera.position.y) * lerp;
      camera.lookAt(target);
    }
  });

  return null;
}

// ---------------------------------------------------------------- Scene root
export interface SumoArena3DSceneProps {
  state: SumoState;
  previewMode?: boolean;
}

export function SumoArena3DScene({ state, previewMode = false }: SumoArena3DSceneProps) {
  const scale = WORLD_RING_RADIUS / Math.max(state.initialRadius, 0.001);

  return (
    <WebGLErrorBoundary>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 7.2, 9.4], fov: 38 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.35, 0)}
      >
        <color attach="background" args={['#120F0D']} />
        <fog attach="fog" args={['#120F0D', 18, 42]} />

        <ambientLight intensity={0.65} color="#FFF3E0" />
        <directionalLight position={[4, 14, 7]} intensity={2.1} color="#FFE8C2" castShadow shadow-mapSize={[2048, 2048]} />
        <pointLight position={[-6, 8, -6]} intensity={45} color="#F59E0B" />

        <Suspense fallback={<ProceduralFallbackArena />}>
          <StadiumModel />
        </Suspense>

        <DangerRingSimple state={state} scale={scale} />

        {state.players.map((p) => (
          <Suspense key={p.id} fallback={null}>
            <WrestlerMesh player={p} scale={scale} previewMode={previewMode} />
          </Suspense>
        ))}

        <CameraRig previewMode={previewMode} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
