import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CityId, CitySummary } from '@/services/cityMapAdapter';

export interface MumbaiPuneDioramaHandle {
  focusCity: (city: CityId) => void;
  resetView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export interface MumbaiPuneDioramaProps {
  mumbai: CitySummary;
  pune: CitySummary;
  selectedCity: CityId | null;
  animateScene: boolean;
  onSelectCity: (city: CityId) => void;
  onWebGLUnavailable?: () => void;
}

interface LabelCoords {
  x: number;
  y: number;
  visible: boolean;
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

const CAMERA_PRESETS: Record<'overview' | CityId, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  overview: {
    pos: new THREE.Vector3(0, 22, 34),
    target: new THREE.Vector3(0, 1.5, 0),
  },
  mumbai: {
    pos: new THREE.Vector3(-19, 13, 19),
    target: new THREE.Vector3(-12.5, 1.6, 0.5),
  },
  pune: {
    pos: new THREE.Vector3(19, 13, 19),
    target: new THREE.Vector3(12, 1.8, 0.5),
  },
};

export const MumbaiPuneDiorama3D = forwardRef<MumbaiPuneDioramaHandle, MumbaiPuneDioramaProps>(
  ({ mumbai, pune, selectedCity, animateScene, onSelectCity, onWebGLUnavailable }, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const onSelectRef = useRef(onSelectCity);
    onSelectRef.current = onSelectCity;

    const animateRef = useRef(animateScene);
    animateRef.current = animateScene;

    const [labels, setLabels] = useState<{ mumbai: LabelCoords; pune: LabelCoords }>({
      mumbai: { x: 0, y: 0, visible: false },
      pune: { x: 0, y: 0, visible: false },
    });

    const cameraGoalRef = useRef<{
      pos: THREE.Vector3;
      target: THREE.Vector3;
      active: boolean;
    }>({
      pos: CAMERA_PRESETS.overview.pos.clone(),
      target: CAMERA_PRESETS.overview.target.clone(),
      active: false,
    });

    const controlsRef = useRef<OrbitControls | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

    useImperativeHandle(ref, () => ({
      focusCity: (city: CityId) => {
        const preset = CAMERA_PRESETS[city];
        cameraGoalRef.current = {
          pos: preset.pos.clone(),
          target: preset.target.clone(),
          active: true,
        };
      },
      resetView: () => {
        const preset = CAMERA_PRESETS.overview;
        cameraGoalRef.current = {
          pos: preset.pos.clone(),
          target: preset.target.clone(),
          active: true,
        };
      },
      zoomIn: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        cameraGoalRef.current.active = false;
        const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
        dir.multiplyScalar(0.82);
        if (dir.length() > 11) {
          cam.position.copy(ctrl.target).add(dir);
        }
      },
      zoomOut: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        cameraGoalRef.current.active = false;
        const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
        dir.multiplyScalar(1.22);
        if (dir.length() < 62) {
          cam.position.copy(ctrl.target).add(dir);
        }
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      if (!checkWebGLAvailable()) {
        onWebGLUnavailable?.();
        return;
      }

      const disposables: Array<{ dispose: () => void }> = [];
      const track = <T extends { dispose: () => void }>(item: T): T => {
        disposables.push(item);
        return item;
      };

      const width = container.clientWidth || 900;
      const height = container.clientHeight || 580;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#080F1C');
      scene.fog = new THREE.FogExp2('#080F1C', 0.011);

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
      camera.position.copy(CAMERA_PRESETS.overview.pos);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      container.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.enablePan = true;
      controls.minDistance = 12;
      controls.maxDistance = 60;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minPolarAngle = 0.25;
      controls.target.copy(CAMERA_PRESETS.overview.target);
      controlsRef.current = controls;

      const cancelGoalOnUserInput = () => {
        cameraGoalRef.current.active = false;
      };
      controls.addEventListener('start', cancelGoalOnUserInput);

      // Winter Wonderland Cinematic Lighting
      const hemiLight = new THREE.HemisphereLight('#A9C9DB', '#080F1C', 0.85);
      scene.add(hemiLight);

      const moonLight = new THREE.DirectionalLight('#F4E9D7', 1.45);
      moonLight.position.set(16, 32, 22);
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.set(1024, 1024);
      moonLight.shadow.camera.near = 5;
      moonLight.shadow.camera.far = 90;
      moonLight.shadow.camera.left = -32;
      moonLight.shadow.camera.right = 32;
      moonLight.shadow.camera.top = 24;
      moonLight.shadow.camera.bottom = -24;
      moonLight.shadow.bias = -0.0008;
      scene.add(moonLight);

      const mumbaiWarmGlow = new THREE.PointLight('#D9B66E', 18, 22, 1.5);
      mumbaiWarmGlow.position.set(-13, 6, 1);
      scene.add(mumbaiWarmGlow);

      const puneFestiveGlow = new THREE.PointLight('#D9B66E', 16, 20, 1.5);
      puneFestiveGlow.position.set(12, 6, 1);
      scene.add(puneFestiveGlow);

      // Shared materials
      const matBase = track(new THREE.MeshStandardMaterial({ color: '#101D30', roughness: 0.85, metalness: 0.15 }));
      const matLand = track(new THREE.MeshStandardMaterial({ color: '#142338', roughness: 0.82 }));
      const matWater = track(
        new THREE.MeshStandardMaterial({
          color: '#0A213A',
          roughness: 0.22,
          metalness: 0.65,
        }),
      );
      const matTowerDark = track(new THREE.MeshStandardMaterial({ color: '#1A2D45', roughness: 0.65, metalness: 0.25 }));
      const matTowerMid = track(new THREE.MeshStandardMaterial({ color: '#203652', roughness: 0.6, metalness: 0.3 }));
      const matSandstone = track(new THREE.MeshStandardMaterial({ color: '#D9B66E', roughness: 0.72, metalness: 0.1 }));
      const matFortStone = track(new THREE.MeshStandardMaterial({ color: '#5D524A', roughness: 0.86 }));
      const matGreenPark = track(new THREE.MeshStandardMaterial({ color: '#1E463D', roughness: 0.88 }));
      const matTree = track(new THREE.MeshStandardMaterial({ color: '#225A4C', roughness: 0.82 }));
      const matSnowCap = track(new THREE.MeshStandardMaterial({ color: '#F4E9D7', roughness: 0.9 }));
      const matCrimson = track(
        new THREE.MeshStandardMaterial({
          color: '#BD454B',
          emissive: '#BD454B',
          emissiveIntensity: 0.45,
          roughness: 0.4,
        }),
      );
      const matGoldGlow = track(
        new THREE.MeshStandardMaterial({
          color: '#D9B66E',
          emissive: '#D9B66E',
          emissiveIntensity: 0.55,
          roughness: 0.3,
        }),
      );
      const matBridgeDeck = track(new THREE.MeshStandardMaterial({ color: '#263B54', roughness: 0.5, metalness: 0.4 }));
      const matIcePylon = track(new THREE.MeshStandardMaterial({ color: '#A9C9DB', roughness: 0.4, metalness: 0.35 }));

      // Base Diorama Plinth
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(48, 1.4, 24)), matBase);
      plinth.position.set(0, -0.7, 0);
      plinth.receiveShadow = true;
      scene.add(plinth);

      // Subtle connecting Sahyadri ridge ground between Mumbai & Pune
      const valleyGround = new THREE.Mesh(track(new THREE.BoxGeometry(10, 0.35, 16)), matLand);
      valleyGround.position.set(0, 0.15, 0);
      valleyGround.receiveShadow = true;
      scene.add(valleyGround);

      // Helper: Festive Christmas Tree
      const coneGeoLow = track(new THREE.ConeGeometry(0.42, 0.85, 7));
      const coneGeoTop = track(new THREE.ConeGeometry(0.28, 0.65, 7));
      const starGeo = track(new THREE.OctahedronGeometry(0.11, 0));
      const addChristmasTree = (x: number, y: number, z: number, scale = 1) => {
        const treeGroup = new THREE.Group();
        const c1 = new THREE.Mesh(coneGeoLow, matTree);
        c1.position.y = 0.45;
        c1.castShadow = true;
        const c2 = new THREE.Mesh(coneGeoTop, matTree);
        c2.position.y = 0.92;
        c2.castShadow = true;
        const star = new THREE.Mesh(starGeo, matGoldGlow);
        star.position.y = 1.32;
        treeGroup.add(c1, c2, star);
        treeGroup.position.set(x, y, z);
        treeGroup.scale.setScalar(scale);
        scene.add(treeGroup);
      };

      // Collect instanced illuminated windows across both cities
      const windowTransforms: THREE.Matrix4[] = [];
      const addBuildingWithWindows = (
        x: number,
        baseY: number,
        z: number,
        w: number,
        h: number,
        d: number,
        material: THREE.Material,
      ) => {
        const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), material);
        mesh.position.set(x, baseY + h / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        const rows = Math.max(2, Math.floor(h * 1.4));
        const cols = Math.max(1, Math.floor(w * 1.2));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if ((r + c) % 3 === 0) continue; // natural lit-window pattern
            const wy = baseY + 0.45 + r * ((h - 0.6) / rows);
            const wx = x - w * 0.32 + c * ((w * 0.64) / Math.max(1, cols - 1 || 1));
            const frontMat = new THREE.Matrix4().makeTranslation(wx, wy, z + d / 2 + 0.02);
            windowTransforms.push(frontMat);
          }
        }
      };

      // ========================
      // 1. MUMBAI ENVIRONMENT (West)
      // ========================
      const mumbaiGroup = new THREE.Group();
      scene.add(mumbaiGroup);

      // Arabian Sea Waterfront
      const arabianSea = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 0.25, 22)), matWater);
      arabianSea.position.set(-18.2, 0.12, 0);
      arabianSea.receiveShadow = true;
      mumbaiGroup.add(arabianSea);

      // Mumbai Mainland Peninsula
      const mumbaiLand = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 0.5, 21)), matLand);
      mumbaiLand.position.set(-10.5, 0.25, 0);
      mumbaiLand.receiveShadow = true;
      mumbaiGroup.add(mumbaiLand);

      // Gateway of India-inspired Landmark (Coastal Waterfront)
      const gatewayBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.35, 1.5)), matSandstone);
      gatewayBase.position.set(-15.1, 0.55, 3.6);
      gatewayBase.castShadow = true;
      mumbaiGroup.add(gatewayBase);

      const gatewayLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 1.85, 1.1)), matSandstone);
      gatewayLeft.position.set(-16.05, 1.55, 3.6);
      gatewayLeft.castShadow = true;
      const gatewayRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 1.85, 1.1)), matSandstone);
      gatewayRight.position.set(-14.15, 1.55, 3.6);
      gatewayRight.castShadow = true;
      const gatewayLintel = new THREE.Mesh(track(new THREE.BoxGeometry(2.7, 0.65, 1.15)), matSandstone);
      gatewayLintel.position.set(-15.1, 2.65, 3.6);
      gatewayLintel.castShadow = true;
      const gatewayDome = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
        matGoldGlow,
      );
      gatewayDome.position.set(-15.1, 2.98, 3.6);
      mumbaiGroup.add(gatewayLeft, gatewayRight, gatewayLintel, gatewayDome);

      // Bandra-Worli Sea Link-inspired Cable-Stayed Bridge
      const seaLinkDeck = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.22, 0.95)), matBridgeDeck);
      seaLinkDeck.position.set(-17.8, 1.05, -4.4);
      seaLinkDeck.castShadow = true;
      mumbaiGroup.add(seaLinkDeck);

      const pylonPositions = [-19.8, -15.8];
      const cablePoints: number[] = [];
      pylonPositions.forEach((px) => {
        const pylonL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.16, 3.6, 8)), matIcePylon);
        pylonL.position.set(px, 2.2, -4.75);
        pylonL.rotation.x = 0.08;
        const pylonR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.16, 3.6, 8)), matIcePylon);
        pylonR.position.set(px, 2.2, -4.05);
        pylonR.rotation.x = -0.08;
        mumbaiGroup.add(pylonL, pylonR);

        for (let i = -3; i <= 3; i++) {
          if (i === 0) continue;
          cablePoints.push(px, 3.85, -4.4, px + i * 0.58, 1.15, -4.4);
        }
      });
      const cableGeo = track(new THREE.BufferGeometry());
      cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(cablePoints, 3));
      const cableMat = track(new THREE.LineBasicMaterial({ color: '#D9B66E', transparent: true, opacity: 0.85 }));
      mumbaiGroup.add(new THREE.LineSegments(cableGeo, cableMat));

      // Dense Mumbai Skyline
      const mumbaiTowers: Array<[number, number, number, number, number]> = [
        [-13.2, -1.5, 1.4, 4.4, 1.4],
        [-11.2, -3.2, 1.6, 5.6, 1.5],
        [-9.2, -1.8, 1.5, 4.9, 1.6],
        [-12.6, 1.4, 1.5, 3.8, 1.4],
        [-10.4, 1.2, 1.8, 6.1, 1.7],
        [-8.2, 1.8, 1.5, 4.2, 1.5],
        [-11.6, 4.6, 1.6, 3.6, 1.5],
        [-9.4, 4.8, 1.4, 4.7, 1.4],
        [-7.6, -4.4, 1.6, 3.9, 1.6],
        [-13.5, -5.8, 1.3, 3.1, 1.3],
        [-8.8, 7.2, 1.5, 3.3, 1.5],
      ];
      mumbaiTowers.forEach(([tx, tz, tw, th, td], idx) => {
        addBuildingWithWindows(tx, 0.5, tz, tw, th, td, idx % 2 === 0 ? matTowerDark : matTowerMid);
      });

      // Mumbai Festive Christmas Trees
      addChristmasTree(-14.2, 0.5, 1.6, 1.15);
      addChristmasTree(-12.2, 0.5, 6.5, 1.0);
      addChristmasTree(-7.6, 0.5, 3.6, 0.95);

      // ========================
      // 2. PUNE ENVIRONMENT (East)
      // ========================
      const puneGroup = new THREE.Group();
      scene.add(puneGroup);

      // Elevated Deccan Plateau
      const punePlateau = new THREE.Mesh(track(new THREE.BoxGeometry(16, 0.85, 20)), matLand);
      punePlateau.position.set(12.5, 0.42, 0);
      punePlateau.receiveShadow = true;
      puneGroup.add(punePlateau);

      // Pune Green Spaces
      const punePark1 = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.14, 6.4)), matGreenPark);
      punePark1.position.set(15.8, 0.9, -4.8);
      punePark1.receiveShadow = true;
      const punePark2 = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.14, 5.2)), matGreenPark);
      punePark2.position.set(9.4, 0.9, 6.2);
      punePark2.receiveShadow = true;
      puneGroup.add(punePark1, punePark2);

      // Shaniwar Wada-inspired Fortified Landmark
      const swGroup = new THREE.Group();
      swGroup.position.set(10.8, 0.85, 0.4);
      puneGroup.add(swGroup);

      // Perimeter fortified walls
      const wallBack = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 1.25, 0.4)), matFortStone);
      wallBack.position.set(0, 0.62, -2.0);
      const wallLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 1.25, 4.4)), matFortStone);
      wallLeft.position.set(-2.0, 0.62, 0);
      const wallRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 1.25, 4.4)), matFortStone);
      wallRight.position.set(2.0, 0.62, 0);
      const wallFrontL = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.25, 0.4)), matFortStone);
      wallFrontL.position.set(-1.5, 0.62, 2.0);
      const wallFrontR = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.25, 0.4)), matFortStone);
      wallFrontR.position.set(1.5, 0.62, 2.0);

      // Dilli Darwaza Grand Gatehouse
      const gateArchTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 1.85, 0.65)), matSandstone);
      gateArchTop.position.set(0, 0.95, 2.05);
      gateArchTop.castShadow = true;
      const innerCourtyard = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.08, 2.6)), matGreenPark);
      innerCourtyard.position.set(0, 0.05, 0);
      const innerPavilion = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.95, 1.3)), matSandstone);
      innerPavilion.position.set(0, 0.5, -0.3);

      swGroup.add(wallBack, wallLeft, wallRight, wallFrontL, wallFrontR, gateArchTop, innerCourtyard, innerPavilion);

      // 4 Corner Bastions
      [
        [-2.1, -2.1],
        [2.1, -2.1],
        [-2.1, 2.1],
        [2.1, 2.1],
      ].forEach(([bx, bz]) => {
        const bastion = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.48, 1.55, 10)), matFortStone);
        bastion.position.set(bx, 0.78, bz);
        bastion.castShadow = true;
        swGroup.add(bastion);
      });

      // Modern Pune Buildings
      const puneTowers: Array<[number, number, number, number, number]> = [
        [15.4, 2.6, 1.8, 4.3, 1.6],
        [17.6, 4.2, 1.5, 3.6, 1.5],
        [15.8, 6.2, 1.7, 3.2, 1.5],
        [12.8, -4.8, 1.8, 3.9, 1.6],
        [9.2, -5.2, 1.6, 3.4, 1.5],
        [17.8, -0.6, 1.6, 4.7, 1.6],
      ];
      puneTowers.forEach(([tx, tz, tw, th, td], idx) => {
        addBuildingWithWindows(tx, 0.85, tz, tw, th, td, idx % 2 === 0 ? matTowerMid : matTowerDark);
      });

      // Pune Festive Christmas Trees in Green Spaces
      addChristmasTree(15.2, 0.96, -4.4, 1.2);
      addChristmasTree(16.8, 0.96, -5.6, 0.95);
      addChristmasTree(9.2, 0.96, 6.0, 1.15);
      addChristmasTree(13.6, 0.85, 3.4, 1.0);

      // Build single InstancedMesh for all city windows
      const windowGeo = track(new THREE.PlaneGeometry(0.18, 0.22));
      const windowMat = track(
        new THREE.MeshBasicMaterial({
          color: '#F4E9D7',
          side: THREE.DoubleSide,
        }),
      );
      const instancedWindows = new THREE.InstancedMesh(windowGeo, windowMat, windowTransforms.length);
      windowTransforms.forEach((mat, i) => instancedWindows.setMatrixAt(i, mat));
      instancedWindows.instanceMatrix.needsUpdate = true;
      scene.add(instancedWindows);

      // ========================
      // 3. GLOWING ROUTE + ANIMATED GIFT PARCELS (Mumbai <-> Pune)
      // ========================
      const routeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-10.2, 1.4, 0.8),
        new THREE.Vector3(-4.5, 5.2, -1.2),
        new THREE.Vector3(0, 6.1, 0),
        new THREE.Vector3(4.5, 5.2, 1.2),
        new THREE.Vector3(10.8, 2.0, 0.4),
      ]);

      const routeTubeGold = new THREE.Mesh(
        track(new THREE.TubeGeometry(routeCurve, 64, 0.09, 8, false)),
        matGoldGlow,
      );
      const routeTubeRed = new THREE.Mesh(
        track(new THREE.TubeGeometry(routeCurve, 64, 0.16, 8, false)),
        track(
          new THREE.MeshBasicMaterial({
            color: '#BD454B',
            transparent: true,
            opacity: 0.35,
          }),
        ),
      );
      scene.add(routeTubeGold, routeTubeRed);

      // Animated Gift Parcels along the Mumbai <-> Pune curve
      const giftBoxGeo = track(new THREE.BoxGeometry(0.52, 0.46, 0.52));
      const ribbonGeoA = track(new THREE.BoxGeometry(0.56, 0.5, 0.12));
      const ribbonGeoB = track(new THREE.BoxGeometry(0.12, 0.5, 0.56));
      const parcels: Array<{ group: THREE.Group; offset: number; dir: 1 | -1 }> = [0, 0.33, 0.66].map(
        (offset, idx) => {
          const g = new THREE.Group();
          const box = new THREE.Mesh(giftBoxGeo, matCrimson);
          const rA = new THREE.Mesh(ribbonGeoA, matGoldGlow);
          const rB = new THREE.Mesh(ribbonGeoB, matGoldGlow);
          g.add(box, rA, rB);
          scene.add(g);
          return { group: g, offset, dir: idx % 2 === 0 ? 1 : -1 };
        },
      );

      // Subtle Winter Snowfall Particles
      const snowCount = 260;
      const snowPos = new Float32Array(snowCount * 3);
      for (let i = 0; i < snowCount; i++) {
        snowPos[i * 3] = (Math.random() - 0.5) * 52;
        snowPos[i * 3 + 1] = 1 + Math.random() * 20;
        snowPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
      }
      const snowGeo = track(new THREE.BufferGeometry());
      snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
      const snowMat = track(
        new THREE.PointsMaterial({
          color: '#F4E9D7',
          size: 0.18,
          transparent: true,
          opacity: 0.62,
        }),
      );
      const snowPoints = new THREE.Points(snowGeo, snowMat);
      scene.add(snowPoints);

      // Clickable City Hit Meshes
      const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
      const mumbaiHit = new THREE.Mesh(track(new THREE.BoxGeometry(16, 7, 19)), hitMat);
      mumbaiHit.position.set(-12.5, 3, 0);
      mumbaiHit.userData.cityId = 'mumbai';

      const puneHit = new THREE.Mesh(track(new THREE.BoxGeometry(16, 7, 19)), hitMat);
      puneHit.position.set(12.5, 3, 0);
      puneHit.userData.cityId = 'pune';

      scene.add(mumbaiHit, puneHit);

      // Raycasting for clicking Mumbai or Pune
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerDownPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (Math.hypot(dx, dy) > 6) return; // drag/orbit, not click

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects([mumbaiHit, puneHit], false);
        if (hits.length > 0) {
          const cityId = hits[0].object.userData.cityId as CityId | undefined;
          if (cityId) {
            onSelectRef.current(cityId);
            const preset = CAMERA_PRESETS[cityId];
            cameraGoalRef.current = {
              pos: preset.pos.clone(),
              target: preset.target.clone(),
              active: true,
            };
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // ResizeObserver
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

      // Project 3D city anchors for crisp MUMBAI & PUNE labels
      const mumbaiAnchor = new THREE.Vector3(-12.5, 7.6, 0);
      const puneAnchor = new THREE.Vector3(12.2, 7.8, 0);
      const projVec = new THREE.Vector3();

      let frameId = 0;
      let elapsed = 0;
      let lastTime = performance.now();

      const animate = (now: number) => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (animateRef.current) {
          elapsed += dt;

          // Animate gift parcels along Mumbai <-> Pune route
          parcels.forEach((p) => {
            const rawT = (elapsed * 0.14 + p.offset) % 1;
            const t = p.dir === 1 ? rawT : 1 - rawT;
            const pos = routeCurve.getPointAt(t);
            p.group.position.copy(pos);
            p.group.rotation.y += dt * 1.4;
          });

          // Gentle snowfall drift
          const attr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < snowCount; i++) {
            let y = attr.getY(i) - dt * 1.15;
            if (y < 0.6) y = 20;
            attr.setY(i, y);
          }
          attr.needsUpdate = true;
        }

        // Smooth camera transition when focusing a city or resetting view
        if (cameraGoalRef.current.active) {
          camera.position.lerp(cameraGoalRef.current.pos, 0.08);
          controls.target.lerp(cameraGoalRef.current.target, 0.08);
          if (
            camera.position.distanceTo(cameraGoalRef.current.pos) < 0.12 &&
            controls.target.distanceTo(cameraGoalRef.current.target) < 0.12
          ) {
            cameraGoalRef.current.active = false;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        // Update 2D screen coordinates for MUMBAI and PUNE labels
        const cw = container.clientWidth || width;
        const ch = container.clientHeight || height;

        const project = (anchor: THREE.Vector3): LabelCoords => {
          projVec.copy(anchor).project(camera);
          const visible = projVec.z < 1 && projVec.z > -1;
          return {
            x: (projVec.x * 0.5 + 0.5) * cw,
            y: (-projVec.y * 0.5 + 0.5) * ch,
            visible,
          };
        };

        setLabels({
          mumbai: project(mumbaiAnchor),
          pune: project(puneAnchor),
        });
      };

      frameId = requestAnimationFrame(animate);

      // Keep snowCap material tracked to avoid unused lint warning while keeping winter rim
      const snowRim = new THREE.Mesh(track(new THREE.BoxGeometry(48.2, 0.12, 24.2)), matSnowCap);
      snowRim.position.set(0, -1.36, 0);
      scene.add(snowRim);

      return () => {
        cancelAnimationFrame(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', cancelGoalOnUserInput);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [onWebGLUnavailable]);

    return (
      <div className="relative h-full w-full select-none overflow-hidden">
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Projected MUMBAI Label */}
        {labels.mumbai.visible && (
          <button
            type="button"
            onClick={() => {
              onSelectCity('mumbai');
              const preset = CAMERA_PRESETS.mumbai;
              cameraGoalRef.current = {
                pos: preset.pos.clone(),
                target: preset.target.clone(),
                active: true,
              };
            }}
            style={{
              left: `${labels.mumbai.x}px`,
              top: `${labels.mumbai.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute z-10 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wider backdrop-blur-md transition ${
              selectedCity === 'mumbai'
                ? 'border-[#D9B66E] bg-[#BD454B]/90 text-[#F4E9D7] shadow-lg'
                : 'border-[#D9B66E]/60 bg-[#101D30]/90 text-[#F4E9D7] hover:border-[#D9B66E]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-[#D9B66E]" />
            <span>MUMBAI</span>
            <span className="rounded-full bg-[#080F1C]/80 px-2 py-0.5 font-mono text-[11px] text-[#D9B66E]">
              {mumbai.participantCount}
            </span>
          </button>
        )}

        {/* Projected PUNE Label */}
        {labels.pune.visible && (
          <button
            type="button"
            onClick={() => {
              onSelectCity('pune');
              const preset = CAMERA_PRESETS.pune;
              cameraGoalRef.current = {
                pos: preset.pos.clone(),
                target: preset.target.clone(),
                active: true,
              };
            }}
            style={{
              left: `${labels.pune.x}px`,
              top: `${labels.pune.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute z-10 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wider backdrop-blur-md transition ${
              selectedCity === 'pune'
                ? 'border-[#D9B66E] bg-[#BD454B]/90 text-[#F4E9D7] shadow-lg'
                : 'border-[#A9C9DB]/60 bg-[#101D30]/90 text-[#F4E9D7] hover:border-[#D9B66E]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-[#A9C9DB]" />
            <span>PUNE</span>
            <span className="rounded-full bg-[#080F1C]/80 px-2 py-0.5 font-mono text-[11px] text-[#A9C9DB]">
              {pune.participantCount}
            </span>
          </button>
        )}
      </div>
    );
  },
);

MumbaiPuneDiorama3D.displayName = 'MumbaiPuneDiorama3D';
