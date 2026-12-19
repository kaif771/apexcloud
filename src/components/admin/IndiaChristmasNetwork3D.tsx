import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import indiaStatesGeo from '@/data/indiaStates.geo.json';
import type { IndiaNetworkCityNode } from '@/services/indiaNetworkService';

export interface IndiaNetwork3DHandle {
  focusCity: (cityName: string) => void;
  resetView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export interface IndiaChristmasNetwork3DProps {
  cities: IndiaNetworkCityNode[];
  selectedCityName: string | null;
  animateScene: boolean;
  onSelectCity: (cityName: string) => void;
  onWebGLUnavailable?: () => void;
}

interface ProjectedLabel {
  city: string;
  x: number;
  y: number;
  visible: boolean;
  hasActivity: boolean;
  participantCount: number;
  isSelected: boolean;
}

const INDIA_CENTER_LNG = 82.8;
const INDIA_CENTER_LAT = 21.8;
const MAP_SCALE = 1.32;
const LAT_COS = Math.cos((INDIA_CENTER_LAT * Math.PI) / 180);

export function projectLatLngToXZ(lat: number, lng: number): [number, number] {
  const x = (lng - INDIA_CENTER_LNG) * MAP_SCALE * LAT_COS;
  const z = -(lat - INDIA_CENTER_LAT) * MAP_SCALE;
  return [x, z];
}

function getStateElevation(stateName: string): number {
  const lower = stateName.toLowerCase();
  if (
    lower.includes('jammu') ||
    lower.includes('himachal') ||
    lower.includes('uttarakhand') ||
    lower.includes('sikkim') ||
    lower.includes('arunachal')
  ) {
    return 0.92;
  }
  if (
    lower.includes('maharashtra') ||
    lower.includes('karnataka') ||
    lower.includes('madhya') ||
    lower.includes('telangana') ||
    lower.includes('chhattisgarh')
  ) {
    return 0.68;
  }
  return 0.52;
}

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

const OVERVIEW_POS = new THREE.Vector3(0, 32, 34);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.5, 0);

export const IndiaChristmasNetwork3D = forwardRef<
  IndiaNetwork3DHandle,
  IndiaChristmasNetwork3DProps
>(({ cities, selectedCityName, animateScene, onSelectCity, onWebGLUnavailable }, ref) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectCity);
  onSelectRef.current = onSelectCity;

  const animateRef = useRef(animateScene);
  animateRef.current = animateScene;

  const selectedRef = useRef(selectedCityName);
  selectedRef.current = selectedCityName;

  const citiesRef = useRef(cities);
  citiesRef.current = cities;

  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: OVERVIEW_POS.clone(),
    target: OVERVIEW_TARGET.clone(),
    active: false,
  });

  const activeCities = useMemo(() => cities.filter((c) => c.hasActivity), [cities]);

  const focusCityInternal = (cityName: string) => {
    const found = citiesRef.current.find(
      (c) => c.city.toLowerCase() === cityName.toLowerCase(),
    );
    if (!found) return;
    const [cx, cz] = projectLatLngToXZ(found.lat, found.lng);
    cameraGoalRef.current = {
      pos: new THREE.Vector3(cx + 2.5, 13.5, cz + 14.5),
      target: new THREE.Vector3(cx, 0.9, cz),
      active: true,
    };
  };

  useImperativeHandle(ref, () => ({
    focusCity: focusCityInternal,
    resetView: () => {
      cameraGoalRef.current = {
        pos: OVERVIEW_POS.clone(),
        target: OVERVIEW_TARGET.clone(),
        active: true,
      };
    },
    zoomIn: () => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      cameraGoalRef.current.active = false;
      const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
      dir.multiplyScalar(0.8);
      if (dir.length() > 9) cam.position.copy(ctrl.target).add(dir);
    },
    zoomOut: () => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      cameraGoalRef.current.active = false;
      const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
      dir.multiplyScalar(1.22);
      if (dir.length() < 75) cam.position.copy(ctrl.target).add(dir);
    },
  }));

  // Rebuild dynamic city markers and decorative connections when cities change
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const dynamicDisposablesRef = useRef<Array<{ dispose: () => void }>>([]);
  const parcelAnimatorsRef = useRef<
    Array<{ mesh: THREE.Object3D; curve: THREE.CatmullRomCurve3; offset: number }>
  >([]);
  const haloRingsRef = useRef<THREE.Mesh[]>([]);
  const hitTargetsRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!checkWebGLAvailable()) {
      onWebGLUnavailable?.();
      return;
    }

    const staticDisposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      staticDisposables.push(d);
      return d;
    };

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 620;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080F1C');
    scene.fog = new THREE.FogExp2('#080F1C', 0.0085);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
    camera.position.copy(OVERVIEW_POS);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = true;
    controls.minDistance = 10;
    controls.maxDistance = 72;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minPolarAngle = 0.18;
    controls.target.copy(OVERVIEW_TARGET);
    controlsRef.current = controls;

    const cancelGoal = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelGoal);

    // Winter Wonderland Lighting
    const hemi = new THREE.HemisphereLight('#A9C9DB', '#080F1C', 0.9);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight('#F4E9D7', 1.35);
    dirLight.position.set(18, 38, 26);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 110;
    dirLight.shadow.camera.left = -30;
    dirLight.shadow.camera.right = 30;
    dirLight.shadow.camera.top = 30;
    dirLight.shadow.camera.bottom = -30;
    scene.add(dirLight);

    const crimsonAccent = new THREE.PointLight('#BD454B', 14, 48, 1.5);
    crimsonAccent.position.set(-14, 10, 6);
    scene.add(crimsonAccent);

    const goldAccent = new THREE.PointLight('#D9B66E', 16, 52, 1.5);
    goldAccent.position.set(12, 12, -8);
    scene.add(goldAccent);

    // Ocean / Base Plane
    const oceanGeo = track(new THREE.PlaneGeometry(140, 140));
    const oceanMat = track(
      new THREE.MeshStandardMaterial({
        color: '#080F1C',
        roughness: 0.72,
        metalness: 0.25,
      }),
    );
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.02;
    ocean.receiveShadow = true;
    scene.add(ocean);

    // Subtle coordinate grid
    const grid = new THREE.GridHelper(90, 36, '#172638', '#101D30');
    grid.position.y = 0.01;
    scene.add(grid);

    // Extrude India States from GeoJSON
    const stateMatBase = track(
      new THREE.MeshStandardMaterial({
        color: '#101D30',
        roughness: 0.76,
        metalness: 0.18,
      }),
    );
    const stateMatElevated = track(
      new THREE.MeshStandardMaterial({
        color: '#172638',
        roughness: 0.72,
        metalness: 0.22,
      }),
    );
    const borderMat = track(
      new THREE.LineBasicMaterial({
        color: '#A9C9DB',
        transparent: true,
        opacity: 0.42,
      }),
    );

    const indiaGroup = new THREE.Group();
    scene.add(indiaGroup);

    type GeoFeature = {
      properties?: { name?: string };
      geometry: { type: string; coordinates: number[][][][] };
    };
    const features = (indiaStatesGeo as { features: GeoFeature[] }).features || [];

    features.forEach((feature) => {
      const stateName = feature.properties?.name || '';
      const depth = getStateElevation(stateName);
      const polys = feature.geometry.coordinates || [];

      polys.forEach((poly) => {
        const outerRing = poly[0];
        if (!outerRing || outerRing.length < 3) return;

        const shape = new THREE.Shape();
        const borderPts: THREE.Vector3[] = [];

        outerRing.forEach(([lng, lat], idx) => {
          const [px, pz] = projectLatLngToXZ(lat, lng);
          // ExtrudeGeometry uses XY plane, then we rotate X by -PI/2 so Y becomes -Z
          if (idx === 0) shape.moveTo(px, -pz);
          else shape.lineTo(px, -pz);
          borderPts.push(new THREE.Vector3(px, depth + 0.03, pz));
        });

        const extrudeGeo = track(
          new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: false,
            curveSegments: 1,
          }),
        );
        extrudeGeo.rotateX(-Math.PI / 2);

        const mesh = new THREE.Mesh(
          extrudeGeo,
          depth > 0.65 ? stateMatElevated : stateMatBase,
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        indiaGroup.add(mesh);

        const lineGeo = track(new THREE.BufferGeometry().setFromPoints(borderPts));
        const borderLine = new THREE.Line(lineGeo, borderMat);
        indiaGroup.add(borderLine);
      });
    });

    // Dynamic overlay group for city markers + decorative connections
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    // Subtle Winter Snowfall
    const snowCount = 240;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 65;
      snowPos[i * 3 + 1] = 1 + Math.random() * 24;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    const snowGeo = track(new THREE.BufferGeometry());
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = track(
      new THREE.PointsMaterial({
        color: '#F4E9D7',
        size: 0.2,
        transparent: true,
        opacity: 0.55,
      }),
    );
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    // Pointer click raycasting on city hit targets
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargetsRef.current, false);
      if (hits.length > 0) {
        const cityName = hits[0].object.userData.city as string | undefined;
        if (cityName) {
          onSelectRef.current(cityName);
          focusCityInternal(cityName);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    const proj = new THREE.Vector3();

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (animateRef.current) {
        elapsed += dt;

        // Pulse active city halo rings
        haloRingsRef.current.forEach((ring, idx) => {
          const s = 1 + 0.28 * Math.sin(elapsed * 2.4 + idx);
          ring.scale.set(s, s, 1);
        });

        // Move gift particles along decorative event-network connections
        parcelAnimatorsRef.current.forEach((item) => {
          const t = (elapsed * 0.18 + item.offset) % 1;
          item.mesh.position.copy(item.curve.getPointAt(t));
          item.mesh.rotation.y += dt * 1.6;
        });

        // Gentle snowfall
        const attr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < snowCount; i++) {
          let y = attr.getY(i) - dt * 1.25;
          if (y < 0.5) y = 24;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.08);
        controls.target.lerp(cameraGoalRef.current.target, 0.08);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.15 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.15
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Smart label projection: active cities + selected city always visible;
      // subdued reference city labels appear when zoomed in to prevent clutter.
      const cw = container.clientWidth || width;
      const ch = container.clientHeight || height;
      const camDist = camera.position.distanceTo(controls.target);
      const isZoomedIn = camDist < 34;

      const nextLabels: ProjectedLabel[] = [];
      for (const c of citiesRef.current) {
        const isSelected = selectedRef.current?.toLowerCase() === c.city.toLowerCase();
        if (!c.hasActivity && !isSelected && !(isZoomedIn && c.tier !== 'regional')) {
          continue;
        }
        const [cx, cz] = projectLatLngToXZ(c.lat, c.lng);
        proj.set(cx, c.hasActivity ? 1.85 : 1.05, cz).project(camera);
        if (proj.z >= 1 || proj.z <= -1) continue;

        nextLabels.push({
          city: c.city,
          x: (proj.x * 0.5 + 0.5) * cw,
          y: (-proj.y * 0.5 + 0.5) * ch,
          visible: true,
          hasActivity: c.hasActivity,
          participantCount: c.participantCount,
          isSelected,
        });
      }
      setLabels(nextLabels);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelGoal);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      dynamicDisposablesRef.current.forEach((d) => d.dispose());
      staticDisposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebGLUnavailable]);

  // Populate city markers & decorative event-network connections whenever `cities` updates
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    dynamicDisposablesRef.current.forEach((d) => d.dispose());
    dynamicDisposablesRef.current = [];
    parcelAnimatorsRef.current = [];
    haloRingsRef.current = [];
    hitTargetsRef.current = [];

    const trackDyn = <T extends { dispose: () => void }>(d: T): T => {
      dynamicDisposablesRef.current.push(d);
      return d;
    };

    const refDotGeo = trackDyn(new THREE.SphereGeometry(0.18, 10, 10));
    const refDotMat = trackDyn(
      new THREE.MeshBasicMaterial({ color: '#A9C9DB', transparent: true, opacity: 0.55 }),
    );
    const activeGoldMat = trackDyn(
      new THREE.MeshStandardMaterial({
        color: '#D9B66E',
        emissive: '#D9B66E',
        emissiveIntensity: 0.75,
        roughness: 0.25,
      }),
    );
    const activeRedMat = trackDyn(
      new THREE.MeshStandardMaterial({
        color: '#BD454B',
        emissive: '#BD454B',
        emissiveIntensity: 0.65,
        roughness: 0.3,
      }),
    );
    const ringGeo = trackDyn(new THREE.RingGeometry(0.42, 0.64, 24));
    const ringMat = trackDyn(
      new THREE.MeshBasicMaterial({
        color: '#D9B66E',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const hitGeo = trackDyn(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 10));
    const hitMat = trackDyn(new THREE.MeshBasicMaterial({ visible: false }));

    cities.forEach((city) => {
      const [cx, cz] = projectLatLngToXZ(city.lat, city.lng);
      const baseY = 0.72;

      if (city.hasActivity) {
        const height = Math.min(2.4, 0.85 + city.participantCount * 0.22);
        const spireGeo = trackDyn(new THREE.CylinderGeometry(0.14, 0.26, height, 12));
        const spire = new THREE.Mesh(
          spireGeo,
          city.city === 'Mumbai' || city.city === 'Pune' ? activeGoldMat : activeRedMat,
        );
        spire.position.set(cx, baseY + height / 2, cz);
        group.add(spire);

        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(cx, baseY + 0.08, cz);
        group.add(ring);
        haloRingsRef.current.push(ring);
      } else {
        const dot = new THREE.Mesh(refDotGeo, refDotMat);
        dot.position.set(cx, baseY + 0.05, cz);
        group.add(dot);
      }

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.set(cx, baseY + 0.8, cz);
      hit.userData.city = city.city;
      group.add(hit);
      hitTargetsRef.current.push(hit);
    });

    // Decorative event-network connections ONLY between cities with actual registered participants
    if (activeCities.length >= 2) {
      const anchor = activeCities[0];
      const [ax, az] = projectLatLngToXZ(anchor.lat, anchor.lng);
      const tubeMat = trackDyn(
        new THREE.MeshBasicMaterial({
          color: '#D9B66E',
          transparent: true,
          opacity: 0.55,
        }),
      );
      const giftBoxGeo = trackDyn(new THREE.BoxGeometry(0.28, 0.26, 0.28));

      activeCities.slice(1, 8).forEach((target, idx) => {
        const [tx, tz] = projectLatLngToXZ(target.lat, target.lng);
        const midX = (ax + tx) / 2;
        const midZ = (az + tz) / 2;
        const dist = Math.hypot(tx - ax, tz - az);
        const arcHeight = Math.min(6.2, 2.0 + dist * 0.22);

        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ax, 1.0, az),
          new THREE.Vector3(midX, arcHeight, midZ),
          new THREE.Vector3(tx, 1.0, tz),
        ]);

        const tube = new THREE.Mesh(trackDyn(new THREE.TubeGeometry(curve, 36, 0.05, 6, false)), tubeMat);
        group.add(tube);

        const parcel = new THREE.Mesh(giftBoxGeo, idx % 2 === 0 ? activeRedMat : activeGoldMat);
        group.add(parcel);
        parcelAnimatorsRef.current.push({ mesh: parcel, curve, offset: idx * 0.23 });
      });
    }
  }, [cities, activeCities]);

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {labels.map((lbl) => (
        <button
          key={lbl.city}
          type="button"
          onClick={() => {
            onSelectCity(lbl.city);
            focusCityInternal(lbl.city);
          }}
          style={{
            left: `${lbl.x}px`,
            top: `${lbl.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className={`absolute z-10 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
            lbl.isSelected
              ? 'border-[#D9B66E] bg-[#BD454B]/90 text-[#F4E9D7] shadow-lg'
              : lbl.hasActivity
                ? 'border-[#D9B66E]/65 bg-[#101D30]/90 text-[#F4E9D7] hover:border-[#D9B66E]'
                : 'border-[#A9C9DB]/25 bg-[#080F1C]/80 text-[#AAB5C3] hover:border-[#A9C9DB]/55 hover:text-[#F3F5F7]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              lbl.hasActivity ? 'bg-[#D9B66E]' : 'bg-[#A9C9DB]/70'
            }`}
          />
          <span>{lbl.city}</span>
          {lbl.hasActivity && (
            <span className="rounded-full bg-[#080F1C]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#D9B66E]">
              {lbl.participantCount}
            </span>
          )}
        </button>
      ))}
    </div>
  );
});

IndiaChristmasNetwork3D.displayName = 'IndiaChristmasNetwork3D';
