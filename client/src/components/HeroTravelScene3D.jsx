import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from '../hooks/useReducedMotion';
import ErrorBoundary from './ErrorBoundary';
import { HeroGlobeEntity } from './HeroGlobe3D';

const HERO_BACKGROUND_IMAGE = '/images/hero-santorini.jpg';

/* -------------------------------------------------------------------------- */
/* CAMERA PARALLAX & RESPONSIVE GLOBE ANCHOR PROJECTION                       */
/* -------------------------------------------------------------------------- */
function SceneContent({
  destinations,
  activeIndex,
  onSelectDestination,
  globeAnchorNdc,
  dragDeltaRef,
  isDraggingRef,
  onFirstFrame,
}) {
  const { camera, size } = useThree();
  const hasSignaledReady = useRef(false);

  // Ensure initial camera orientation matches useFrame lookAt before unprojecting
  useEffect(() => {
    camera.lookAt(0, 0.32, -2.5);
    camera.updateMatrixWorld();
  }, [camera]);

  // Project the DOM globe container's NDC center onto world plane z = 1.8
  const { globePos, globeScale, isMobile } = useMemo(() => {
    const isDesktop = size.width >= 1024;
    const isTablet = size.width >= 640 && size.width < 1024;
    const isSmallMobile = size.width < 410;
    const zPlane = 1.8;
    const responsiveScale = isDesktop ? 0.84 : isTablet ? 0.58 : isSmallMobile ? 0.35 : 0.39;

    if (globeAnchorNdc && Number.isFinite(globeAnchorNdc.x) && Number.isFinite(globeAnchorNdc.y)) {
      camera.lookAt(0, 0.32, -2.5);
      camera.updateMatrixWorld();
      const vec = new THREE.Vector3(globeAnchorNdc.x, globeAnchorNdc.y, 0.5);
      vec.unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      const distance = (zPlane - camera.position.z) / dir.z;
      const worldPoint = camera.position.clone().add(dir.multiplyScalar(distance));

      return {
        globePos: [
          isDesktop ? THREE.MathUtils.clamp(worldPoint.x, -3.2, 3.6) : THREE.MathUtils.clamp(worldPoint.x, -0.35, 0.35),
          THREE.MathUtils.clamp(worldPoint.y, -2.0, 2.2),
          zPlane,
        ],
        globeScale: responsiveScale,
        isMobile: !isDesktop,
      };
    }

    return {
      globePos: isDesktop ? [2.35, 0.25, zPlane] : [0, -0.55, zPlane],
      globeScale: responsiveScale,
      isMobile: !isDesktop,
    };
  }, [globeAnchorNdc, camera, size.width]);

  useFrame((state) => {
    if (!hasSignaledReady.current) {
      hasSignaledReady.current = true;
      onFirstFrame?.();
    }

    // Subtle cinematic camera parallax following mouse
    const targetX = state.pointer.x * 0.24;
    const targetY = 1.25 + state.pointer.y * 0.14;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, 0.035);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.035);
    state.camera.lookAt(state.pointer.x * 0.08, 0.32 + state.pointer.y * 0.05, -2.5);
  });

  return (
    <>
      <ambientLight intensity={1.15} color="#A6C8E2" />
      {/* Balanced Front-Left Fill Light so all front continents stay clearly visible */}
      <directionalLight position={[-2.5, 2.5, 7]} intensity={1.1} color="#CDE2F5" />
      {/* Balanced Warm Sunset Key Light */}
      <directionalLight position={[5.5, 4.5, 5.5]} intensity={1.35} color="#F5D4A0" />
      {/* Front-Right Navy Fill Light */}
      <directionalLight position={[2.5, -1.5, 6]} intensity={0.75} color="#34688C" />
      {/* Cool Atmospheric Rim Light */}
      <directionalLight position={[-6, 3.5, -4.5]} intensity={0.95} color="#5CA9D6" />
      {/* Deep Ocean Bounce */}
      <pointLight position={[0, -2.2, 3.5]} intensity={0.65} color="#1B5670" />

      {/* Interactive 3D Floating Earth Globe */}
      <HeroGlobeEntity
        destinations={destinations}
        activeIndex={activeIndex}
        onSelectDestination={onSelectDestination}
        position={globePos}
        scale={globeScale}
        dragDeltaRef={dragDeltaRef}
        isDraggingRef={isDraggingRef}
        lowDetail={isMobile}
        showLabel
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* LUXURY FALLBACK (WEBGL OFF OR PREFERS-REDUCED-MOTION)                      */
/* -------------------------------------------------------------------------- */
function LuxuryHeroFallback({ activeDestination, reducedMotion }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#04101C]">
      <img
        src={HERO_BACKGROUND_IMAGE}
        alt=""
        aria-hidden="true"
        className={`h-full w-full object-cover object-center ${reducedMotion ? '' : 'scale-[1.01]'}`}
      />
      {/* Deep navy, dark teal & subtle golden atmospheric readability gradients */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#04101C]/80 via-[#04101C]/35 to-transparent lg:from-[#04101C]/78 lg:via-[#061826]/30" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_42%,rgba(212,180,117,0.14),transparent_52%)]" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ocean-950/90 via-[#04101C]/40 to-transparent" />

      {/* Decorative Static Editorial Globe Emblem on Right */}
      <div className="absolute right-[7%] top-1/2 hidden -translate-y-1/2 items-center justify-center lg:flex">
        <div className="relative flex h-80 w-80 items-center justify-center rounded-full border border-gold-400/35 bg-gradient-to-br from-[#0B2B3C]/80 via-[#04101C]/92 to-[#04101C] shadow-glass">
          <div className="absolute inset-4 rounded-full border border-dashed border-gold-300/30" />
          <div className="absolute -inset-6 rounded-full border border-gold-400/20" />
          <div className="px-6 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold-300">
              Featured Coordinate
            </p>
            <p className="mt-1 font-editorial text-3xl text-ivory-50">{activeDestination?.name}</p>
            <p className="text-xs text-ivory-200/75">{activeDestination?.country}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN EXPORTED HERO ENVIRONMENT + 3D GLOBE                                  */
/* -------------------------------------------------------------------------- */
export default function HeroTravelScene3D({
  destinations = [],
  activeIndex = 0,
  onSelectDestination,
  heroContainerRef,
  globeAnchorRef,
  dragDeltaRef,
  isDraggingRef,
}) {
  const reducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [globeAnchorNdc, setGlobeAnchorNdc] = useState(null);
  const [eventEl, setEventEl] = useState(null);

  useEffect(() => {
    if (heroContainerRef?.current) {
      setEventEl(heroContainerRef.current);
    }
  }, [heroContainerRef]);

  // Check WebGL capability
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      if (!canvas.getContext('webgl') && !canvas.getContext('experimental-webgl')) {
        setWebglReady(false);
      }
    } catch {
      setWebglReady(false);
    }
  }, []);

  // Pause 60fps loop when hero scrolls out of viewport for peak page performance
  useEffect(() => {
    const el = heroContainerRef?.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.04 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [heroContainerRef]);

  // Keep 3D globe aligned inside the responsive right-column / mobile showcase box
  const updateAnchorNdc = useCallback(() => {
    const heroEl = heroContainerRef?.current;
    const anchorEl = globeAnchorRef?.current;
    if (!heroEl || !anchorEl) return;

    const heroRect = heroEl.getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();
    if (heroRect.width === 0 || heroRect.height === 0) return;

    const isDesktop = heroRect.width >= 1024;
    const centerX = anchorRect.left + anchorRect.width * (isDesktop ? 0.52 : 0.5) - heroRect.left;
    const centerY = anchorRect.top + anchorRect.height * (isDesktop ? 0.41 : 0.5) - heroRect.top;

    const ndcX = (centerX / heroRect.width) * 2 - 1;
    const ndcY = -((centerY / heroRect.height) * 2 - 1);
    setGlobeAnchorNdc({ x: ndcX, y: ndcY });
  }, [heroContainerRef, globeAnchorRef]);

  useEffect(() => {
    updateAnchorNdc();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateAnchorNdc) : null;
    if (ro && heroContainerRef?.current) ro.observe(heroContainerRef.current);
    if (ro && globeAnchorRef?.current) ro.observe(globeAnchorRef.current);
    window.addEventListener('resize', updateAnchorNdc);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateAnchorNdc);
    };
  }, [updateAnchorNdc, heroContainerRef, globeAnchorRef]);

  const activeDestination = destinations[activeIndex] || destinations[0];

  if (reducedMotion || !webglReady) {
    return <LuxuryHeroFallback activeDestination={activeDestination} reducedMotion={reducedMotion} />;
  }

  return (
    <ErrorBoundary fallback={<LuxuryHeroFallback activeDestination={activeDestination} reducedMotion={reducedMotion} />}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#04101C]">
        {/* High-Quality Cinematic Travel Landscape Background */}
        <img
          src={HERO_BACKGROUND_IMAGE}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Deep Navy, Dark Teal & Balanced Readability Scrims */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05121F]/65 via-transparent to-[#05121F]/55" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05121F]/76 via-[#061A28]/36 to-[#05121F]/22 lg:from-[#05121F]/72 lg:via-[#061A28]/30 lg:to-[#05121F]/18" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_46%,rgba(14,48,72,0.24),transparent_52%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ocean-950/90 via-[#05121F]/40 to-transparent" />

        {/* Subtle Shimmer Overlay Until First WebGL Globe Frame */}
        <div
          className={`pointer-events-none absolute inset-0 z-10 bg-[#04101C]/25 transition-opacity duration-700 ${
            sceneReady ? 'opacity-0' : 'opacity-100'
          }`}
          aria-hidden="true"
        />

        <Canvas
          frameloop={isVisible ? 'always' : 'demand'}
          dpr={typeof window !== 'undefined' && window.innerWidth < 768 ? [1, 1.25] : [1, 1.5]}
          camera={{ position: [0, 1.25, 9.2], fov: 42, near: 0.1, far: 100 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          eventSource={eventEl || undefined}
          eventPrefix="client"
          className="relative z-10"
          aria-label="Interactive 3D luxury travel globe"
        >
          <Suspense fallback={null}>
            <SceneContent
              destinations={destinations}
              activeIndex={activeIndex}
              onSelectDestination={onSelectDestination}
              globeAnchorNdc={globeAnchorNdc}
              dragDeltaRef={dragDeltaRef}
              isDraggingRef={isDraggingRef}
              onFirstFrame={() => setSceneReady(true)}
            />
          </Suspense>
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
