import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import Globe, { GlobeInstance } from 'globe.gl';
import * as THREE from 'three';
import {
  CityCluster,
  createProceduralEarthTexture,
  GlobeArc,
} from '@/utils/earthTexture';

const EARTH_NIGHT_URL = 'https://unpkg.com/three-globe/example/img/earth-night.jpg';
const EARTH_TOPOLOGY_URL = 'https://unpkg.com/three-globe/example/img/earth-topology.png';

export interface ChristmasGlobeHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  flyTo: (lat: number, lng: number, altitude?: number) => void;
}

interface ChristmasGlobeProps {
  clusters: CityCluster[];
  arcs: GlobeArc[];
  selectedCluster: CityCluster | null;
  autoRotate: boolean;
  showArcs: boolean;
  onSelectCluster: (cluster: CityCluster) => void;
  onHoverCluster?: (cluster: CityCluster | null) => void;
  onWebGLUnavailable?: () => void;
}

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export const ChristmasGlobe = forwardRef<ChristmasGlobeHandle, ChristmasGlobeProps>(
  (
    {
      clusters,
      arcs,
      selectedCluster,
      autoRotate,
      showArcs,
      onSelectCluster,
      onHoverCluster,
      onWebGLUnavailable,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const globeRef = useRef<GlobeInstance | null>(null);
    const onSelectRef = useRef(onSelectCluster);
    const onHoverRef = useRef(onHoverCluster);
    const [webglSupported] = useState<boolean>(() => checkWebGLSupport());

    onSelectRef.current = onSelectCluster;
    onHoverRef.current = onHoverCluster;

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const g = globeRef.current;
        if (!g) return;
        const pov = g.pointOfView();
        g.pointOfView(
          { lat: pov.lat, lng: pov.lng, altitude: Math.max(0.95, pov.altitude * 0.78) },
          450,
        );
      },
      zoomOut: () => {
        const g = globeRef.current;
        if (!g) return;
        const pov = g.pointOfView();
        g.pointOfView(
          { lat: pov.lat, lng: pov.lng, altitude: Math.min(3.6, pov.altitude * 1.25) },
          450,
        );
      },
      resetView: () => {
        globeRef.current?.pointOfView({ lat: 26, lng: 14, altitude: 2.2 }, 900);
      },
      flyTo: (lat: number, lng: number, altitude = 1.55) => {
        globeRef.current?.pointOfView({ lat, lng, altitude }, 950);
      },
    }));

    // Initialize Globe.gl + Three.js scene once
    useEffect(() => {
      if (!webglSupported) {
        onWebGLUnavailable?.();
        return;
      }
      const el = containerRef.current;
      if (!el) return;

      const fallbackTexture = createProceduralEarthTexture();

      const globe = new Globe(el, {
        animateIn: true,
        rendererConfig: { antialias: true, alpha: true },
      });
      globeRef.current = globe;

      globe
        .width(el.clientWidth || 800)
        .height(el.clientHeight || 580)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl(fallbackTexture)
        .showAtmosphere(true)
        .atmosphereColor('#A9C9DB')
        .atmosphereAltitude(0.19)
        .pointLat((d) => (d as CityCluster).lat)
        .pointLng((d) => (d as CityCluster).lng)
        .pointAltitude((d) => 0.02 + (d as CityCluster).participants.length * 0.012)
        .pointRadius((d) => 0.45 + (d as CityCluster).participants.length * 0.14)
        .pointColor((d) =>
          (d as CityCluster).primaryStatus === 'verified'
            ? '#D9B66E'
            : (d as CityCluster).primaryStatus === 'wishlist_pending'
              ? '#A9C9DB'
              : '#BD454B',
        )
        .pointLabel((d) => {
          const c = d as CityCluster;
          return `
            <div style="background:rgba(16,29,48,0.95);border:1px solid rgba(217,182,110,0.45);border-radius:12px;padding:9px 12px;color:#F3F5F7;font-family:Plus Jakarta Sans,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,0.55);">
              <div style="font-weight:700;font-size:12px;color:#F4E9D7;">${c.city}, ${c.country}</div>
              <div style="font-size:11px;color:#AAB5C3;margin-top:2px;">${c.participants.length} participant(s) · ${c.avgWishlist}% wishlist</div>
              <div style="font-size:10px;color:#D9B66E;margin-top:2px;">${c.eventNames[0]}</div>
            </div>
          `;
        })
        .onPointClick((point) => {
          const cluster = point as CityCluster;
          onSelectRef.current(cluster);
          globe.pointOfView({ lat: cluster.lat, lng: cluster.lng, altitude: 1.55 }, 950);
        })
        .onPointHover((point) => {
          onHoverRef.current?.((point as CityCluster) ?? null);
        })
        .arcStartLat((d) => (d as GlobeArc).startLat)
        .arcStartLng((d) => (d as GlobeArc).startLng)
        .arcEndLat((d) => (d as GlobeArc).endLat)
        .arcEndLng((d) => (d as GlobeArc).endLng)
        .arcColor((d: object) => (d as GlobeArc).color)
        .arcDashLength(0.42)
        .arcDashGap(0.24)
        .arcDashAnimateTime(2600)
        .arcStroke(0.55)
        .arcAltitudeAutoScale(0.38)
        .ringLat((d) => (d as CityCluster).lat)
        .ringLng((d) => (d as CityCluster).lng)
        .ringColor(() => (t: number) => `rgba(217, 182, 110, ${Math.max(0, 1 - t)})`)
        .ringMaxRadius(4.2)
        .ringPropagationSpeed(1.6)
        .ringRepeatPeriod(1700)
        .htmlLat((d) => (d as CityCluster).lat)
        .htmlLng((d) => (d as CityCluster).lng)
        .htmlAltitude(0.03)
        .htmlElement((d: object) => {
          const c = d as CityCluster;
          const wrapper = document.createElement('button');
          wrapper.type = 'button';
          wrapper.style.cssText =
            'display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:9999px;background:rgba(16,29,48,0.90);border:1px solid rgba(217,182,110,0.48);color:#F4E9D7;font-size:11px;font-weight:600;cursor:pointer;backdrop-filter:blur(6px);box-shadow:0 0 14px rgba(217,182,110,0.24);transform:translate(-50%,-130%);pointer-events:auto;white-space:nowrap;';
          const dotColor = c.primaryStatus === 'invited' ? '#BD454B' : '#D9B66E';
          wrapper.innerHTML = `<span style="width:7px;height:7px;border-radius:9999px;background:${dotColor};box-shadow:0 0 8px ${dotColor};"></span><span>${c.city}</span><span style="color:#D9B66E;font-family:JetBrains Mono,monospace;">${c.participants.length}</span>`;
          wrapper.onclick = (evt) => {
            evt.stopPropagation();
            onSelectRef.current(c);
            globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: 1.55 }, 950);
          };
          wrapper.onmouseenter = () => onHoverRef.current?.(c);
          wrapper.onmouseleave = () => onHoverRef.current?.(null);
          return wrapper;
        });

      // Upgrade seamlessly to high-resolution NASA night-lights Earth texture when reachable
      const nightImg = new Image();
      nightImg.crossOrigin = 'anonymous';
      nightImg.onload = () => {
        globeRef.current?.globeImageUrl(EARTH_NIGHT_URL).bumpImageUrl(EARTH_TOPOLOGY_URL);
      };
      nightImg.src = EARTH_NIGHT_URL;

      // Configure smooth OrbitControls
      const controls = globe.controls();
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 165;
      controls.maxDistance = 460;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.45;

      globe.pointOfView({ lat: 26, lng: 14, altitude: 2.2 }, 0);

      // Subtle lightweight Three.js background starfield & winter-night lighting
      const scene = globe.scene();
      const hemiLight = new THREE.HemisphereLight('#A9C9DB', '#080F1C', 0.9);
      const dirLight = new THREE.DirectionalLight('#F4E9D7', 1.15);
      dirLight.position.set(180, 120, 220);
      scene.add(hemiLight);
      scene.add(dirLight);

      const starCount = 650;
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const radius = 380 + Math.random() * 140;
        starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        starPositions[i * 3 + 2] = radius * Math.cos(phi);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({
        color: '#F4E9D7',
        size: 1.55,
        transparent: true,
        opacity: 0.65,
      });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      const resizeObserver = new ResizeObserver(() => {
        if (!containerRef.current || !globeRef.current) return;
        globeRef.current
          .width(containerRef.current.clientWidth)
          .height(containerRef.current.clientHeight);
      });
      resizeObserver.observe(el);

      return () => {
        resizeObserver.disconnect();
        scene.remove(hemiLight);
        scene.remove(dirLight);
        scene.remove(stars);
        starGeo.dispose();
        starMat.dispose();
        globe._destructor();
        globeRef.current = null;
      };
    }, [webglSupported]);

    // Sync clusters, arcs, rings, and autoRotate without recreating Three.js scene
    useEffect(() => {
      const globe = globeRef.current;
      if (!globe) return;
      globe.pointsData(clusters);
      globe.htmlElementsData(clusters);
      globe.ringsData(selectedCluster ? [selectedCluster] : clusters.slice(0, 3));
    }, [clusters, selectedCluster]);

    useEffect(() => {
      const globe = globeRef.current;
      if (!globe) return;
      globe.arcsData(showArcs ? arcs : []);
    }, [arcs, showArcs]);

    useEffect(() => {
      const globe = globeRef.current;
      if (!globe) return;
      globe.controls().autoRotate = autoRotate;
    }, [autoRotate]);

    if (!webglSupported) {
      return null;
    }

    return (
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Secret Santa World Globe"
      />
    );
  },
);

ChristmasGlobe.displayName = 'ChristmasGlobe';
