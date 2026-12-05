import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { createEarthTextures } from '../utils/earthTextures';
import ErrorBoundary from './ErrorBoundary';

export function latLngToVec3(lat, lng, radius = 1.35) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function createArcPoints(startVec, endVec, height = 0.22, segments = 40) {
  const mid = startVec.clone().add(endVec).multiplyScalar(0.5);
  mid.normalize().multiplyScalar(startVec.length() + height);
  const curve = new THREE.QuadraticBezierCurve3(startVec, mid, endVec);
  return {
    curve,
    points: curve.getPoints(segments).map((p) => [p.x, p.y, p.z]),
  };
}

/**
 * Fine, muted geographical latitude parallels & longitude meridians.
 */
function createGraticuleGeometry(radius, latStep = 20, lngStep = 20, segments = 72) {
  const positions = [];

  for (let lat = -80 + latStep; lat <= 80 - latStep; lat += latStep) {
    const phi = (90 - lat) * (Math.PI / 180);
    const r = radius * Math.sin(phi);
    const y = radius * Math.cos(phi);
    for (let i = 0; i < segments; i += 1) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      positions.push(
        r * Math.cos(a0), y, r * Math.sin(a0),
        r * Math.cos(a1), y, r * Math.sin(a1)
      );
    }
  }

  for (let lng = 0; lng < 360; lng += lngStep) {
    const theta = lng * (Math.PI / 180);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (let i = 0; i < segments; i += 1) {
      const p0 = (i / segments) * Math.PI;
      const p1 = ((i + 1) / segments) * Math.PI;
      positions.push(
        radius * Math.sin(p0) * cosT, radius * Math.cos(p0), radius * Math.sin(p0) * sinT,
        radius * Math.sin(p1) * cosT, radius * Math.cos(p1), radius * Math.sin(p1) * sinT
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform vec3 uRimColor;
  uniform float uHovered;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float ndotv = max(dot(vNormal, vViewDir), 0.0);
    float fresnel = pow(1.0 - ndotv, 4.2);
    float crispEdge = pow(1.0 - ndotv, 7.5);
    float alpha = fresnel * (0.42 + uHovered * 0.14) + crispEdge * 0.28;
    gl_FragColor = vec4(uRimColor, clamp(alpha, 0.0, 0.65));
  }
`;

function OrbitalRingNode({ ringRadius, speed = 0.22, phase = 0 }) {
  const nodeRef = useRef();

  useFrame((state) => {
    if (!nodeRef.current) return;
    const t = state.clock.elapsedTime * speed + phase;
    nodeRef.current.position.set(
      Math.cos(t) * ringRadius,
      Math.sin(t) * ringRadius,
      0
    );
  });

  return (
    <mesh ref={nodeRef}>
      <sphereGeometry args={[0.022, 14, 14]} />
      <meshStandardMaterial
        color="#F8E4B2"
        emissive="#D9B66C"
        emissiveIntensity={1.25}
      />
    </mesh>
  );
}

/**
 * Interactive 3D Floating Earth Globe used inside HeroTravelScene3D (and standalone fallback).
 */
export function HeroGlobeEntity({
  destinations = [],
  activeIndex = 0,
  onSelectDestination,
  position = [0, 0, 0],
  scale = 1,
  dragDeltaRef,
  isDraggingRef,
  lowDetail = false,
  showLabel = true,
}) {
  const globeGroupRef = useRef();
  const outerRingRef = useRef();
  const [hovered, setHovered] = useState(false);
  const [hoveredPinIdx, setHoveredPinIdx] = useState(null);
  const autoSpinRef = useRef(0.07);
  const targetRotYRef = useRef(null);
  const hasInitializedRotRef = useRef(false);
  const radius = 1.38;

  const sphereSegments = lowDetail ? 44 : 72;
  const atmoSegments = lowDetail ? 40 : 64;
  const ringSegments = lowDetail ? 96 : 160;
  const textures = useMemo(() => createEarthTextures(), []);
  const graticuleGeo = useMemo(
    () => createGraticuleGeometry(radius + 0.004, 20, 20, lowDetail ? 48 : 72),
    [radius, lowDetail]
  );

  useEffect(() => {
    return () => {
      textures.albedoMap?.dispose();
      textures.roughnessMap?.dispose();
      textures.emissiveMap?.dispose();
      graticuleGeo.dispose();
    };
  }, [textures, graticuleGeo]);

  const atmosphereUniforms = useMemo(
    () => ({
      uRimColor: { value: new THREE.Color('#6EB5DE') },
      uHovered: { value: 0 },
    }),
    []
  );

  const pinPositions = useMemo(
    () =>
      destinations.map((dest) => {
        const vec = latLngToVec3(dest.coordinates.lat, dest.coordinates.lng, radius + 0.022);
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          vec.clone().normalize()
        );
        return { dest, vec, quat };
      }),
    [destinations, radius]
  );

  const flightArcs = useMemo(() => {
    const arcs = [];
    for (let i = 0; i < pinPositions.length - 1; i += 1) {
      arcs.push(createArcPoints(pinPositions[i].vec, pinPositions[i + 1].vec, 0.2));
    }
    if (pinPositions.length > 2) {
      arcs.push(createArcPoints(pinPositions[0].vec, pinPositions[pinPositions.length - 1].vec, 0.28));
    }
    return arcs;
  }, [pinPositions]);

  // Orient cleanly on mount & rotate smoothly toward selected destination
  useEffect(() => {
    const active = destinations[activeIndex];
    if (!active?.coordinates) return;
    const lngRad = (active.coordinates.lng + 90) * (Math.PI / 180);
    if (!hasInitializedRotRef.current && globeGroupRef.current) {
      globeGroupRef.current.rotation.y = -lngRad;
      globeGroupRef.current.rotation.x = 0.22;
      hasInitializedRotRef.current = true;
      targetRotYRef.current = null;
      return;
    }
    targetRotYRef.current = -lngRad;
  }, [activeIndex, destinations]);

  useEffect(() => {
    if (hoveredPinIdx !== null || hovered) {
      document.body.style.cursor = hoveredPinIdx !== null ? 'pointer' : 'grab';
    } else {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, hoveredPinIdx]);

  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.05);

    if (globeGroupRef.current) {
      if (dragDeltaRef?.current) {
        const { x, y } = dragDeltaRef.current;
        if (Math.abs(x) > 0.0002 || Math.abs(y) > 0.0002) {
          globeGroupRef.current.rotation.y += x;
          globeGroupRef.current.rotation.x = THREE.MathUtils.clamp(
            globeGroupRef.current.rotation.x + y,
            -0.55,
            0.55
          );
          targetRotYRef.current = null;
          dragDeltaRef.current.x *= 0.88;
          dragDeltaRef.current.y *= 0.88;
        }
      }

      const isUserDragging = Boolean(isDraggingRef?.current);
      if (!isUserDragging) {
        if (targetRotYRef.current !== null) {
          const current = globeGroupRef.current.rotation.y;
          let diff = ((targetRotYRef.current - current + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          globeGroupRef.current.rotation.y += diff * Math.min(1, clampedDelta * 2.0);
          if (Math.abs(diff) < 0.02) targetRotYRef.current = null;
        } else {
          const spinSpeed = hovered ? 0.028 : 0.068;
          autoSpinRef.current = THREE.MathUtils.lerp(autoSpinRef.current, spinSpeed, 0.05);
          globeGroupRef.current.rotation.y += clampedDelta * autoSpinRef.current;
        }

        const targetTilt = 0.22 + state.pointer.y * 0.05;
        globeGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          globeGroupRef.current.rotation.x,
          targetTilt,
          0.04
        );
      }
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.y += clampedDelta * 0.015;
    }

    atmosphereUniforms.uHovered.value = THREE.MathUtils.lerp(
      atmosphereUniforms.uHovered.value,
      hovered ? 1 : 0,
      0.08
    );
  });

  return (
    <group position={position} scale={scale}>
      <Float speed={1.05} rotationIntensity={0.03} floatIntensity={0.1}>
        <group
          ref={globeGroupRef}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          {/* Deep Navy Surface & Subtly Outlined Continents */}
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[radius, sphereSegments, sphereSegments]} />
            <meshStandardMaterial
              map={textures.albedoMap}
              roughnessMap={textures.roughnessMap}
              emissiveMap={textures.emissiveMap}
              emissive="#D9B770"
              emissiveIntensity={0.62}
              metalness={0.22}
              roughness={0.58}
            />
          </mesh>

          {/* Fine, Muted Geographical Grid Lines */}
          <lineSegments geometry={graticuleGeo}>
            <lineBasicMaterial color="#6B94B8" transparent opacity={0.18} />
          </lineSegments>

          {/* Subtle Blue Atmospheric Outer Rim */}
          <mesh>
            <sphereGeometry args={[radius + 0.05, atmoSegments, atmoSegments]} />
            <shaderMaterial
              vertexShader={ATMOSPHERE_VERTEX}
              fragmentShader={ATMOSPHERE_FRAGMENT}
              uniforms={atmosphereUniforms}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Subtle Champagne-Gold Route Arcs */}
          {flightArcs.map((arc, idx) => (
            <Line
              key={`arc-${idx}`}
              points={arc.points}
              color="#C9A86A"
              lineWidth={0.95}
              transparent
              opacity={0.28}
            />
          ))}

          {/* Interactive Softly Illuminated Golden Location Markers */}
          {pinPositions.map(({ dest, vec, quat }, idx) => {
            const isActive = idx === activeIndex;
            const isPinHovered = idx === hoveredPinIdx;
            const highlighted = isActive || isPinHovered;

            return (
              <group key={dest.id} position={[vec.x, vec.y, vec.z]}>
                <mesh
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDestination?.(idx);
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredPinIdx(idx);
                    onSelectDestination?.(idx);
                  }}
                  onPointerOut={() => setHoveredPinIdx(null)}
                >
                  <sphereGeometry args={[0.13, 12, 12]} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>

                {/* Softly Illuminated Marker Core */}
                <mesh scale={highlighted ? 1.28 : 1}>
                  <sphereGeometry args={[isActive ? 0.036 : 0.025, 16, 16]} />
                  <meshStandardMaterial
                    color={highlighted ? '#FBE9BE' : '#D4B475'}
                    emissive={highlighted ? '#E5BE70' : '#B8924C'}
                    emissiveIntensity={highlighted ? 1.35 : 0.75}
                  />
                </mesh>

                {/* Subtle Outer Halo */}
                {highlighted && (
                  <mesh quaternion={quat}>
                    <ringGeometry args={[0.052, 0.072, 28]} />
                    <meshBasicMaterial
                      color="#DEC080"
                      side={THREE.DoubleSide}
                      transparent
                      opacity={0.52}
                    />
                  </mesh>
                )}

                {showLabel && isActive && (
                  <Html
                    distanceFactor={5.2}
                    position={[0, 0.16, 0]}
                    center
                    zIndexRange={[15, 0]}
                    className="pointer-events-none select-none"
                  >
                    <div className="relative flex flex-col items-center">
                      <div className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C9A86A]/60 bg-[#071522]/90 px-3.5 py-1.5 text-[12px] font-medium tracking-wide text-ivory-50 shadow-glass backdrop-blur-md">
                        <span className="h-2 w-2 rounded-full bg-gold-400" aria-hidden="true" />
                        <span>{dest.name}, {dest.country}</span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="-mt-[1px] h-0 w-0 border-x-[5px] border-t-[5px] border-x-transparent border-t-[#C9A86A]/80"
                      />
                    </div>
                  </Html>
                )}
              </group>
            );
          })}
        </group>

        {/* One Elegant Champagne-Gold Orbital Ring */}
        <group ref={outerRingRef}>
          <group rotation={[Math.PI / 2.38, -0.34, 0.14]}>
            <mesh>
              <torusGeometry args={[radius + 0.24, 0.004, 14, ringSegments]} />
              <meshStandardMaterial
                color="#D9BA7A"
                emissive="#B8934E"
                emissiveIntensity={hovered ? 0.65 : 0.42}
                metalness={0.65}
                roughness={0.3}
                transparent
                opacity={hovered ? 0.78 : 0.62}
              />
            </mesh>
            <OrbitalRingNode ringRadius={radius + 0.24} speed={0.2} phase={0.3} />
            <OrbitalRingNode ringRadius={radius + 0.24} speed={0.2} phase={3.44} />
          </group>
        </group>
      </Float>
    </group>
  );
}

function GlobeFallback({ activeDestination }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-gold-400/35 bg-gradient-to-br from-[#12314B]/80 via-[#081726]/92 to-[#06121F] shadow-glass sm:h-80 sm:w-80">
        <div className="absolute inset-4 rounded-full border border-dashed border-gold-300/30" />
        <div className="absolute -inset-5 rounded-full border border-gold-400/20" />
        <div className="px-6 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold-300">Featured Coordinate</p>
          <p className="mt-1 font-editorial text-3xl text-ivory-50">{activeDestination?.name}</p>
          <p className="text-xs text-ivory-200/70">{activeDestination?.country}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Standalone HeroGlobe3D preserved for modularity / direct usage.
 */
export default function HeroGlobe3D({ destinations, activeIndex, onSelectDestination }) {
  const reducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      if (!canvas.getContext('webgl') && !canvas.getContext('experimental-webgl')) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
  }, []);

  const activeDestination = destinations[activeIndex] || destinations[0];
  if (reducedMotion || !webglReady) return <GlobeFallback activeDestination={activeDestination} />;

  return (
    <ErrorBoundary fallback={<GlobeFallback activeDestination={activeDestination} />}>
      <div className="relative h-[340px] w-full cursor-grab active:cursor-grabbing sm:h-[420px] lg:h-[480px]" aria-label="Interactive 3D travel globe">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.25, 4.4], fov: 42 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
          <Suspense fallback={null}>
            <ambientLight intensity={1.15} color="#A6C8E2" />
            <directionalLight position={[-2.5, 2.5, 7]} intensity={1.1} color="#CDE2F5" />
            <directionalLight position={[5, 4, 5]} intensity={1.35} color="#F5D4A0" />
            <directionalLight position={[2.5, -1.5, 6]} intensity={0.75} color="#34688C" />
            <directionalLight position={[-5, 2, -4]} intensity={0.95} color="#5CA9D6" />
            <pointLight position={[-4, -3, -2]} intensity={0.65} color="#1B5670" />
            <HeroGlobeEntity destinations={destinations} activeIndex={activeIndex} onSelectDestination={onSelectDestination} />
            <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.55} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 1.5} />
          </Suspense>
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
