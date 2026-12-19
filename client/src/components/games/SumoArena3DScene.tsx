import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { SumoEffectEvent, SumoPlayerState, SumoPowerUp, SumoState } from '../../../../shared/types';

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
  const chargeRingRef = useRef<THREE.Mesh>(null);
  const guardRef = useRef<THREE.Group>(null);
  const guardMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const stunGroupRef = useRef<THREE.Group>(null);
  const exhaustedRingRef = useRef<THREE.Mesh>(null);
  const giantAuraRef = useRef<THREE.Mesh>(null);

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
          // CRITICAL: keep single material (no [mat] wrapping) for sumo-wrestler.glb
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
      body.scale.setScalar(THREE.MathUtils.lerp(body.scale.x, 1, lerp));
      if (dashRingRef.current) dashRingRef.current.visible = false;
      if (chargeRingRef.current) chargeRingRef.current.visible = false;
      if (guardRef.current) guardRef.current.visible = false;
      if (stunGroupRef.current) stunGroupRef.current.visible = false;
      if (exhaustedRingRef.current) exhaustedRingRef.current.visible = false;
      if (giantAuraRef.current) giantAuraRef.current.visible = false;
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

    const charging = player.charging;
    const stunned = player.stunLeft > 0;
    const exhausted = player.exhaustedLeft > 0;
    const giant = player.giantLeft > 0;
    const targetLeanX = player.dashActiveLeft > 0 ? 0.24 : charging ? 0.16 : exhausted ? 0.08 : 0;
    const targetLeanZ = stunned ? Math.sin(t * 7) * 0.12 : 0;
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, targetLeanZ, lerp);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, targetLeanX, lerp);
    body.rotation.y += shortestAngleDelta(body.rotation.y, targetRotY) * Math.min(1, delta * 10);

    // Giant scale lerp + subtle crouch during charge
    const targetScale = giant ? 1.35 : 1.0;
    const sx = THREE.MathUtils.lerp(body.scale.x, targetScale, Math.min(1, delta * 6));
    const sz = THREE.MathUtils.lerp(body.scale.z, targetScale, Math.min(1, delta * 6));
    const crouch = charging ? 0.92 - player.chargeLevel * 0.04 : 1;
    const sy = THREE.MathUtils.lerp(body.scale.y, targetScale * crouch, Math.min(1, delta * 8));
    body.scale.set(sx, sy, sz);

    // Dash shockwave
    const ring = dashRingRef.current;
    if (ring) {
      if (player.dashActiveLeft > 0) {
        ring.visible = true;
        const expand = 1 + (0.6 - Math.min(player.dashActiveLeft, 0.6)) * 1.8;
        ring.scale.setScalar(expand);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.55 * Math.max(0, player.dashActiveLeft / 0.6);
      } else {
        ring.visible = false;
      }
    }

    // Charge telegraph ring (expands & brightens with chargeLevel)
    const chargeRing = chargeRingRef.current;
    if (chargeRing) {
      if (charging && player.chargeLevel > 0.01) {
        chargeRing.visible = true;
        const s = 0.75 + player.chargeLevel * 0.95;
        chargeRing.scale.set(s, s, s);
        const mat = chargeRing.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.22 + player.chargeLevel * 0.55;
        mat.color.set(player.chargeLevel > 0.85 ? '#F97316' : '#F59E0B');
      } else {
        chargeRing.visible = false;
      }
    }

    // Guard / perfect counter shield
    const guard = guardRef.current;
    if (guard) {
      const counterFlash = player.perfectCounterLeft > 0;
      guard.visible = player.guarding || counterFlash;
      if (guard.visible) {
        const pulse = 1 + Math.sin(t * (counterFlash ? 18 : 8)) * (counterFlash ? 0.08 : 0.04);
        guard.scale.setScalar(pulse);
        guard.rotation.y = t * 1.2;
        if (guardMatRef.current) {
          guardMatRef.current.color.set(counterFlash ? '#FEF08A' : '#F59E0B');
          guardMatRef.current.opacity = counterFlash ? 0.55 + Math.sin(t * 20) * 0.18 : 0.28;
        }
      }
    }

    // Stun stars orbit
    const stunGroup = stunGroupRef.current;
    if (stunGroup) {
      stunGroup.visible = stunned;
      if (stunned) {
        stunGroup.rotation.y = t * 4.2;
        stunGroup.position.y = 2.05 + Math.sin(t * 6) * 0.05;
      }
    }

    // Exhausted ring
    const exRing = exhaustedRingRef.current;
    if (exRing) {
      exRing.visible = exhausted;
      if (exhausted) {
        const mat = exRing.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.35 + Math.sin(t * 5) * 0.12;
      }
    }

    // Giant aura
    const giantAura = giantAuraRef.current;
    if (giantAura) {
      giantAura.visible = giant;
      if (giant) {
        const pulse = 1 + Math.sin(t * 3) * 0.06;
        giantAura.scale.setScalar(pulse);
        const mat = giantAura.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.28 + Math.sin(t * 4) * 0.08;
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
        {/* Charge telegraph ring */}
        <mesh ref={chargeRingRef} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.62, 0.82, 48]} />
          <meshBasicMaterial color="#F59E0B" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {/* Guard / Perfect Counter shield */}
        <group ref={guardRef} visible={false}>
          <mesh position={[0, 0.85, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.78, 0.07, 12, 40, Math.PI]} />
            <meshBasicMaterial ref={guardMatRef} color="#F59E0B" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.85, 0.52]}>
            <sphereGeometry args={[0.78, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial color="#FDE68A" transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
        {/* Exhausted feet ring */}
        <mesh ref={exhaustedRingRef} position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.55, 0.72, 32]} />
          <meshBasicMaterial color="#9CA3AF" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {/* Giant aura ring */}
        <mesh ref={giantAuraRef} position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.85, 1.08, 48]} />
          <meshBasicMaterial color="#F59E0B" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      {/* Stun stars */}
      <group ref={stunGroupRef} position={[0, 2.05, 0]} visible={false}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.42, Math.sin(i * 1.7) * 0.08, Math.sin(a) * 0.42]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshBasicMaterial color="#FDE047" />
            </mesh>
          );
        })}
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

// ---------------------------------------------------------------- Floating power-up orb
function PowerUpOrb({ powerUp, scale }: { powerUp: SumoPowerUp; scale: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const baseY = 0.75;
  const x = powerUp.x * scale;
  const z = powerUp.y * scale;
  const isGiant = powerUp.type === 'giant';
  const color = isGiant ? '#F59E0B' : '#EF4444';
  const glow = isGiant ? '#FDE68A' : '#FB7185';
  const label = isGiant ? 'RAKSASA' : 'SHIKO';

  useFrame((stateFrame) => {
    const t = stateFrame.clock.elapsedTime;
    const g = groupRef.current;
    if (g) {
      g.position.y = baseY + Math.sin(t * 2.6 + x * 1.7) * 0.14;
      g.rotation.y = t * 1.6;
    }
    if (coreRef.current) {
      const pulse = 1 + Math.sin(t * 4.2 + z) * 0.08;
      coreRef.current.scale.setScalar(pulse);
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = Math.PI / 2;
      ringRef.current.rotation.z = t * 2.2;
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.45 + Math.sin(t * 3.5) * 0.15;
    }
  });

  return (
    <group ref={groupRef} position={[x, baseY, z]}>
      <pointLight color={color} intensity={8} distance={3.5} decay={2} />
      <mesh ref={coreRef} castShadow>
        {isGiant ? <octahedronGeometry args={[0.32, 0]} /> : <sphereGeometry args={[0.3, 18, 18]} />}
        <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={1.35} roughness={0.25} metalness={0.35} />
      </mesh>
      <mesh ref={ringRef}>
        <torusGeometry args={[0.5, 0.04, 10, 36]} />
        <meshBasicMaterial color={glow} transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.44, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Html position={[0, 0.72, 0]} center distanceFactor={10} zIndexRange={[12, 0]}>
        <div className={`sumo-powerup-label ${isGiant ? 'is-giant' : 'is-shiko'}`}>{label}</div>
      </Html>
    </group>
  );
}

// ---------------------------------------------------------------- Effect shockwave + callout
function EffectVfx({ effect, scale, bornAtMs }: { effect: SumoEffectEvent; scale: number; bornAtMs: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const startRef = useRef(bornAtMs);
  const x = effect.x * scale;
  const z = effect.y * scale;
  const isClash = effect.type === 'clash';
  const isCounter = effect.type === 'counter';
  const isShiko = effect.type === 'shiko';
  const color = isClash ? '#FEF3C7' : isCounter ? '#93C5FD' : isShiko ? '#F87171' : '#FCD34D';
  const ringColor = isClash ? '#FDE68A' : isCounter ? '#7DD3FC' : isShiko ? '#EF4444' : '#F59E0B';
  const baseRadius = isShiko ? 0.75 : effect.type === 'ko' ? 0.55 : 0.42;
  const maxExpand = isShiko ? 2.8 : effect.type === 'ko' ? 2.2 : 1.8;
  const duration = isShiko ? 900 : 700;
  const label = effect.text ?? (isClash ? 'CLASH!' : isCounter ? 'COUNTER!' : isShiko ? 'SHIKO!' : 'KO!');

  useFrame(() => {
    const age = performance.now() - startRef.current;
    const p = Math.min(1, age / duration);
    const ring = ringRef.current;
    if (!ring) return;
    const s = baseRadius + p * maxExpand;
    ring.scale.set(s, s, s);
    const mat = ring.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - p) * (isShiko ? 0.65 : 0.85);
  });

  return (
    <group position={[x, 0.28, z]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 1, 48]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[isShiko ? 0.7 : 0.42, 32]} />
        <meshBasicMaterial color={color} transparent opacity={isShiko ? 0.18 : 0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Html position={[0, 1.15, 0]} center distanceFactor={10} zIndexRange={[20, 0]}>
        <div className={`sumo-vfx-callout ${isClash ? 'is-clash' : isCounter ? 'is-counter' : isShiko ? 'is-shiko' : 'is-ko'}`}>
          {label}
        </div>
      </Html>
    </group>
  );
}

// ---------------------------------------------------------------- Camera rig
function CameraRig({ previewMode, shake }: { previewMode: boolean; shake: number }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);
  const shakeRef = useRef(0);

  useFrame((stateFrame, delta) => {
    const t = stateFrame.clock.elapsedTime;
    if (shake > shakeRef.current) shakeRef.current = shake;

    if (previewMode) {
      const angle = t * 0.25;
      const radius = 12.4;
      camera.position.x = Math.sin(angle * 0.5) * radius * 0.9;
      camera.position.z = Math.cos(angle * 0.5) * radius;
      camera.position.y = 7.2 + Math.sin(t * 0.25) * 2.2 * 0.15;
      camera.lookAt(target);
      shakeRef.current = 0;
      return;
    }

    const lerp = Math.min(1, delta * 5);
    const baseX = THREE.MathUtils.lerp(camera.position.x, 0, lerp);
    const baseZ = THREE.MathUtils.lerp(camera.position.z, 9.4, lerp);
    const baseY = THREE.MathUtils.lerp(camera.position.y, 7.2, lerp);

    shakeRef.current = Math.max(0, shakeRef.current - delta * 3.8);
    const s = shakeRef.current;
    const ox = s > 0.001 ? (Math.sin(t * 42) * 0.7 + Math.cos(t * 31) * 0.3) * 0.32 * s : 0;
    const oy = s > 0.001 ? (Math.cos(t * 38) * 0.6 + Math.sin(t * 27) * 0.4) * 0.22 * s : 0;

    camera.position.x = baseX + ox;
    camera.position.y = baseY + oy;
    camera.position.z = baseZ;
    camera.lookAt(target);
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
  const effectBirthsRef = useRef<Map<string, number>>(new Map());

  // Track birth times for effect animations (stable across renders)
  const now = performance.now();
  const seen = new Set<string>();
  for (const ef of state.effects) {
    seen.add(ef.id);
    if (!effectBirthsRef.current.has(ef.id)) {
      effectBirthsRef.current.set(ef.id, now);
    }
  }
  for (const id of Array.from(effectBirthsRef.current.keys())) {
    if (!seen.has(id)) effectBirthsRef.current.delete(id);
  }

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

        {state.powerUps.map((pu) => (
          <PowerUpOrb key={pu.id} powerUp={pu} scale={scale} />
        ))}

        {state.effects.map((ef) => (
          <EffectVfx
            key={ef.id}
            effect={ef}
            scale={scale}
            bornAtMs={effectBirthsRef.current.get(ef.id) ?? now}
          />
        ))}

        {state.players.map((p) => (
          <Suspense key={p.id} fallback={null}>
            <WrestlerMesh player={p} scale={scale} previewMode={previewMode} />
          </Suspense>
        ))}

        <CameraRig previewMode={previewMode} shake={state.screenShake} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
