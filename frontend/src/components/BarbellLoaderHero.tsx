import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';

interface PlateSpec {
  weight: number;
  color: string;
  radius: number;
  thickness: number;
  label: string;
}

const PLATE_SPECS: PlateSpec[] = [
  { weight: 25, color: '#ea0029', radius: 1.08, thickness: 0.145, label: '25' },
  { weight: 20, color: '#1d4ed8', radius: 1.04, thickness: 0.13, label: '20' },
  { weight: 15, color: '#eab308', radius: 0.94, thickness: 0.115, label: '15' },
  { weight: 10, color: '#16a34a', radius: 0.84, thickness: 0.105, label: '10' },
  { weight: 5, color: '#475569', radius: 0.68, thickness: 0.09, label: '5' },
];

const BAR_WEIGHT_KG = 20;
const MAX_PLATES_PER_SIDE = 5;

function specFor(weight: number): PlateSpec {
  return PLATE_SPECS.find((p) => p.weight === weight) || PLATE_SPECS[0];
}

/**
 * Interactive 3D Olympic Barbell Loader Hero powered by Three.js.
 * Inspired by https://21st.dev/@emiralbayrak038/components/barbell-loader
 * Users can drag to orbit and load/unload competition bumper plates on both sleeves.
 */
export default function BarbellLoaderHero() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [platesPerSide, setPlatesPerSide] = useState<number[]>([25, 20]);
  const [webglError, setWebglError] = useState(false);

  const platesRef = useRef<number[]>(platesPerSide);
  platesRef.current = platesPerSide;

  const perSideWeight = useMemo(
    () => platesPerSide.reduce((sum, w) => sum + w, 0),
    [platesPerSide]
  );
  const totalWeight = BAR_WEIGHT_KG + perSideWeight * 2;

  const dragRef = useRef<{ active: boolean; x: number; y: number; rotY: number; rotX: number }>({
    active: false,
    x: 0,
    y: 0,
    rotY: -0.42,
    rotX: 0.16,
  });

  // Reference to rebuild 3D plates smoothly when platesPerSide changes
  const rebuildPlatesRef = useRef<((weights: number[]) => void) | null>(null);

  useEffect(() => {
    rebuildPlatesRef.current?.(platesPerSide);
  }, [platesPerSide]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 300;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.45, 7.6);

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimRed = new THREE.DirectionalLight(0xea0029, 1.45);
    rimRed.position.set(-5, 2.5, -4);
    scene.add(rimRed);

    const fillCool = new THREE.DirectionalLight(0x93c5fd, 0.9);
    fillCool.position.set(4, -3, 3);
    scene.add(fillCool);

    // Root Barbell Group
    const barbell = new THREE.Group();
    barbell.rotation.y = dragRef.current.rotY;
    barbell.rotation.x = dragRef.current.rotX;
    scene.add(barbell);

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd4d8de,
      metalness: 0.92,
      roughness: 0.2,
    });
    const knurlMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      metalness: 0.78,
      roughness: 0.52,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.7,
      roughness: 0.35,
    });

    // Main shaft
    const shaftGeo = new THREE.CylinderGeometry(0.085, 0.085, 3.7, 24);
    shaftGeo.rotateZ(Math.PI / 2);
    barbell.add(new THREE.Mesh(shaftGeo, knurlMat));

    // Inner flanges & sleeves (left and right)
    const sleeveGeo = new THREE.CylinderGeometry(0.145, 0.145, 1.55, 28);
    sleeveGeo.rotateZ(Math.PI / 2);
    const flangeGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 28);
    flangeGeo.rotateZ(Math.PI / 2);

    [-1, 1].forEach((side) => {
      const flange = new THREE.Mesh(flangeGeo, chromeMat);
      flange.position.x = side * 1.9;
      barbell.add(flange);

      const sleeve = new THREE.Mesh(sleeveGeo, chromeMat);
      sleeve.position.x = side * 2.72;
      barbell.add(sleeve);
    });

    // Plates Group (dynamic)
    const platesGroup = new THREE.Group();
    barbell.add(platesGroup);

    type AnimatedPlate = { mesh: THREE.Group; targetX: number };
    let animatedPlates: AnimatedPlate[] = [];

    const buildPlates = (weights: number[]) => {
      while (platesGroup.children.length > 0) {
        const child = platesGroup.children[0];
        platesGroup.remove(child);
      }
      animatedPlates = [];

      [-1, 1].forEach((side) => {
        let cursor = 1.98;
        weights.forEach((w) => {
          const spec = specFor(w);
          const group = new THREE.Group();

          const mat = new THREE.MeshStandardMaterial({
            color: spec.color,
            metalness: 0.22,
            roughness: 0.48,
          });
          const ringMat = new THREE.MeshStandardMaterial({
            color: 0xf4f4f5,
            metalness: 0.65,
            roughness: 0.3,
          });

          // Outer rubber bumper disk
          const diskGeo = new THREE.CylinderGeometry(spec.radius, spec.radius, spec.thickness, 40);
          diskGeo.rotateZ(Math.PI / 2);
          const disk = new THREE.Mesh(diskGeo, mat);
          group.add(disk);

          // Center steel hub ring
          const hubGeo = new THREE.CylinderGeometry(0.28, 0.28, spec.thickness + 0.015, 28);
          hubGeo.rotateZ(Math.PI / 2);
          group.add(new THREE.Mesh(hubGeo, ringMat));

          // Inner bore hole accent
          const boreGeo = new THREE.CylinderGeometry(0.16, 0.16, spec.thickness + 0.024, 24);
          boreGeo.rotateZ(Math.PI / 2);
          group.add(new THREE.Mesh(boreGeo, collarMat));

          // Raised bevel lip
          const rimGeo = new THREE.TorusGeometry(spec.radius - 0.04, 0.022, 10, 40);
          rimGeo.rotateY(Math.PI / 2);
          [-1, 1].forEach((face) => {
            const rim = new THREE.Mesh(rimGeo, mat);
            rim.position.x = face * (spec.thickness / 2);
            group.add(rim);
          });

          const targetX = side * (cursor + spec.thickness / 2);
          // Slide in from outside the sleeve
          group.position.x = side * (cursor + spec.thickness + 1.15);
          platesGroup.add(group);
          animatedPlates.push({ mesh: group, targetX });

          cursor += spec.thickness + 0.028;
        });

        // Snap lock collar after plates
        if (weights.length > 0) {
          const collarGroup = new THREE.Group();
          const lockGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.16, 24);
          lockGeo.rotateZ(Math.PI / 2);
          collarGroup.add(new THREE.Mesh(lockGeo, collarMat));
          const leverGeo = new THREE.BoxGeometry(0.08, 0.22, 0.08);
          const lever = new THREE.Mesh(
            leverGeo,
            new THREE.MeshStandardMaterial({ color: 0xea0029, roughness: 0.4 })
          );
          lever.position.y = 0.24;
          collarGroup.add(lever);
          const targetX = side * (cursor + 0.09);
          collarGroup.position.x = side * (cursor + 0.7);
          platesGroup.add(collarGroup);
          animatedPlates.push({ mesh: collarGroup, targetX });
        }
      });
    };

    rebuildPlatesRef.current = buildPlates;
    buildPlates(platesRef.current);

    // Subtle ground glow shadow disc
    const shadowGeo = new THREE.CircleGeometry(3.4, 48);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0xea0029,
      transparent: true,
      opacity: 0.09,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.position.y = -1.42;
    scene.add(shadowDisc);

    // Resize handling
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.position.z = w < 480 ? 9.6 : w < 768 ? 8.4 : 7.2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    onResize();
    window.addEventListener('resize', onResize);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!dragRef.current.active) {
        dragRef.current.rotY += 0.0022;
      }

      barbell.rotation.y += (dragRef.current.rotY - barbell.rotation.y) * 0.1;
      barbell.rotation.x += (dragRef.current.rotX - barbell.rotation.x) * 0.1;
      barbell.position.y = Math.sin(t * 1.45) * 0.08;

      for (const p of animatedPlates) {
        p.mesh.position.x += (p.targetX - p.mesh.position.x) * 0.16;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      rebuildPlatesRef.current = null;
      renderer.dispose();
    };
  }, []);

  const addPlate = (weight: number) => {
    setPlatesPerSide((prev) => (prev.length >= MAX_PLATES_PER_SIDE ? prev : [...prev, weight]));
  };

  const removeLastPlate = () => {
    setPlatesPerSide((prev) => prev.slice(0, -1));
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        background:
          'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(234, 0, 41, 0.22) 0%, rgba(16, 17, 22, 0.96) 65%, #0c0d11 100%)',
        boxShadow: 'var(--shadow-elevated)',
      }}
    >
      {/* Top Overlay Header */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          right: 16,
          zIndex: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        <div>
          <span
            className="mono"
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#ff6b85',
            }}
          >
            Interactive 3D Barbell Loader
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
            <span
              className="mono tabular"
              style={{ fontSize: 'clamp(1.5rem, 3.2vw, 2.2rem)', fontWeight: 800, color: '#f5f2eb', lineHeight: 1 }}
            >
              {totalWeight} kg
            </span>
            <span className="mono" style={{ fontSize: '0.74rem', color: 'rgba(245, 242, 235, 0.68)' }}>
              ({perSideWeight} kg/side + 20 kg bar)
            </span>
          </div>
        </div>

        <span
          className="mono"
          style={{
            fontSize: '0.66rem',
            letterSpacing: '0.06em',
            color: 'rgba(245, 242, 235, 0.68)',
            backgroundColor: 'rgba(12, 13, 17, 0.58)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            padding: '4px 10px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
          }}
        >
          Drag to orbit
        </span>
      </div>

      {/* 3D WebGL Canvas */}
      <div
        ref={mountRef}
        onPointerDown={(e) => {
          dragRef.current.active = true;
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
          dragRef.current.rotY += dx * 0.008;
          dragRef.current.rotX = Math.max(-0.5, Math.min(0.65, dragRef.current.rotX + dy * 0.006));
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        style={{
          width: '100%',
          height: 'clamp(240px, 34vw, 330px)',
          cursor: 'grab',
          touchAction: 'none',
          display: webglError ? 'grid' : 'block',
          placeItems: webglError ? 'center' : undefined,
        }}
      >
        {webglError && (
          <div style={{ color: 'rgba(245,242,235,0.75)', fontSize: '0.88rem', padding: 16 }}>
            3D preview unavailable on this device — {totalWeight} kg loaded.
          </div>
        )}
      </div>

      {/* Bottom Interactive Plate Controls */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '10px 14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          backgroundColor: 'rgba(10, 11, 15, 0.65)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          {PLATE_SPECS.map((spec) => (
            <button
              key={spec.weight}
              type="button"
              disabled={platesPerSide.length >= MAX_PLATES_PER_SIDE}
              onClick={() => addPlate(spec.weight)}
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 30,
                padding: '0 10px',
                borderRadius: 999,
                border: '1px solid rgba(255, 255, 255, 0.16)',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                color: '#f5f2eb',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: platesPerSide.length >= MAX_PLATES_PER_SIDE ? 'not-allowed' : 'pointer',
                opacity: platesPerSide.length >= MAX_PLATES_PER_SIDE ? 0.45 : 1,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: spec.color,
                  display: 'inline-block',
                }}
              />
              +{spec.label} kg
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {platesPerSide.length > 0 && (
            <button
              type="button"
              onClick={removeLastPlate}
              className="mono"
              style={{
                height: 30,
                padding: '0 10px',
                borderRadius: 999,
                border: '1px solid rgba(255, 255, 255, 0.18)',
                backgroundColor: 'transparent',
                color: 'rgba(245, 242, 235, 0.85)',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              − Remove
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlatesPerSide([])}
            aria-label="Clear barbell"
            title="Clear barbell"
            className="mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              height: 30,
              padding: '0 10px',
              borderRadius: 999,
              border: '1px solid rgba(234, 0, 41, 0.45)',
              backgroundColor: 'rgba(234, 0, 41, 0.14)',
              color: '#ff6b85',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={12} />
            Empty
          </button>
        </div>
      </div>
    </div>
  );
}
