import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Maximize2, Minimize2, Layers, RotateCcw, Building2, Wrench, ChevronUp, ChevronDown, X } from 'lucide-react';
import { Complaint } from '../types';

interface Campus3DSceneProps {
  complaints: Complaint[];
  onSelectComplaint?: (complaint: Complaint) => void;
  onFileIssueForBuilding?: (buildingName: string) => void;
}

interface CampusBlockSpec {
  id: string;
  shortCode: string;
  name: string;
  department: string;
  position: [number, number, number];
  footprint: [number, number];
  height: number;
  floors: number;
  accentColor: string;
  style: 'science' | 'engineering' | 'library' | 'hostel' | 'pavilion';
  cameraOffset: [number, number, number];
}

const CAMPUS_BLOCKS: CampusBlockSpec[] = [
  {
    id: 'science_block',
    shortCode: 'SCI-B',
    name: 'Science Block (Block B)',
    department: 'Electrical & Physics Wing',
    position: [-11.5, 0, -7.5],
    footprint: [8.4, 5.6],
    height: 5.2,
    floors: 3,
    accentColor: '#2563eb',
    style: 'science',
    cameraOffset: [12, 10, 13],
  },
  {
    id: 'block_a',
    shortCode: 'ENG-A',
    name: 'Block A (Engineering & Tech)',
    department: 'Engineering & Network Core',
    position: [11.5, 0, -8.5],
    footprint: [9.2, 5.8],
    height: 6.4,
    floors: 4,
    accentColor: '#0284c7',
    style: 'engineering',
    cameraOffset: [-13, 11, 13],
  },
  {
    id: 'central_library',
    shortCode: 'LIB',
    name: 'Central Library Complex',
    department: 'Academic Central Atrium',
    position: [0, 0, 1],
    footprint: [7.6, 7.6],
    height: 4.6,
    floors: 2,
    accentColor: '#4f46e5',
    style: 'library',
    cameraOffset: [11, 9.5, 13],
  },
  {
    id: 'hostel_b',
    shortCode: 'HST-B',
    name: 'Hostel Block B (Boys)',
    department: 'Residential Wing West',
    position: [-13, 0, 11],
    footprint: [8.2, 5.2],
    height: 5.8,
    floors: 4,
    accentColor: '#0d9488',
    style: 'hostel',
    cameraOffset: [12, 10, 12],
  },
  {
    id: 'hostel_g',
    shortCode: 'HST-G',
    name: 'Hostel Block G (Girls)',
    department: 'Residential Wing East',
    position: [13, 0, 11],
    footprint: [8.2, 5.2],
    height: 5.8,
    floors: 4,
    accentColor: '#059669',
    style: 'hostel',
    cameraOffset: [-12, 10, 12],
  },
  {
    id: 'student_center',
    shortCode: 'STU-CTR',
    name: 'Student Center & Cafeteria',
    department: 'Amenities & Sanitation Hub',
    position: [0, 0, 14.5],
    footprint: [9.4, 5.0],
    height: 3.6,
    floors: 2,
    accentColor: '#d97706',
    style: 'pavilion',
    cameraOffset: [10, 8.5, 13],
  },
];

type CameraPreset = 'overview' | 'academic' | 'hostels' | 'utility';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  overview: { pos: [28, 22, 30], target: [0, 1.5, 2], label: 'Campus Overview' },
  academic: { pos: [0, 16, 16], target: [0, 2.2, -5.5], label: 'Academic Quad' },
  hostels: { pos: [0, 18, 32], target: [0, 2, 11.5], label: 'Hostel & Amenities' },
  utility: { pos: [-34, 13, 15], target: [-20, 1.5, 1.5], label: '11kV Utility Plant' },
};

function getBuildingComplaints(block: CampusBlockSpec, complaints: Complaint[]): Complaint[] {
  return complaints.filter((c) => {
    const b = c.building.toLowerCase();
    return (
      b.includes(block.shortCode.toLowerCase()) ||
      b.includes(block.name.toLowerCase()) ||
      block.name.toLowerCase().includes(b)
    );
  });
}

function getSeverityState(list: Complaint[]): { level: 'critical' | 'high' | 'moderate' | 'normal'; color: number; hex: string; label: string } {
  const hasCritical = list.some((c) => c.status !== 'Resolved' && (c.urgency === 'critical' || c.isDelayed || c.isEscalated));
  const hasHigh = list.some((c) => c.status !== 'Resolved' && c.urgency === 'high');
  const activeCount = list.filter((c) => c.status !== 'Resolved').length;

  if (hasCritical || activeCount >= 3) {
    return { level: 'critical', color: 0xef4444, hex: '#ef4444', label: 'Critical / SLA Alert' };
  }
  if (hasHigh || activeCount >= 2) {
    return { level: 'high', color: 0xf59e0b, hex: '#f59e0b', label: 'High Priority' };
  }
  if (activeCount === 1) {
    return { level: 'moderate', color: 0x3b82f6, hex: '#3b82f6', label: 'Active Ticket' };
  }
  return { level: 'normal', color: 0x10b981, hex: '#10b981', label: 'Nominal' };
}

function createCampusGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Soft landscaped grass lawn base
  ctx.fillStyle = '#c5d6bf';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle turf grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92,118,86,0.10)' : 'rgba(220,234,212,0.12)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Central paved quad plaza
  ctx.fillStyle = '#d8dde6';
  ctx.fillRect(280, 260, 464, 480);

  // Inner courtyard paving lines
  ctx.strokeStyle = 'rgba(100,116,139,0.20)';
  ctx.lineWidth = 2;
  for (let x = 280; x <= 744; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 260);
    ctx.lineTo(x, 740);
    ctx.stroke();
  }
  for (let y = 260; y <= 740; y += 32) {
    ctx.beginPath();
    ctx.moveTo(280, y);
    ctx.lineTo(744, y);
    ctx.stroke();
  }

  // Central campus circular medallion
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(512, 512, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Campus asphalt spine roads & walkways
  ctx.fillStyle = '#64748b';
  // Horizontal boulevard
  ctx.fillRect(40, 470, 944, 52);
  // North/South boulevard
  ctx.fillRect(486, 60, 52, 904);
  // Outer ring walkway
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 24;
  ctx.strokeRect(120, 120, 784, 784);

  // Subtle dashed road centerline
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(60, 496);
  ctx.lineTo(964, 496);
  ctx.moveTo(512, 70);
  ctx.lineTo(512, 954);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFacadeTexture(accentHex: string, floors: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Architectural precast concrete base
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);

  // Vertical concrete pilasters
  ctx.fillStyle = '#e2e8f0';
  for (let x = 0; x < 256; x += 64) {
    ctx.fillRect(x, 0, 10, 256);
  }

  // Floor window bands
  const floorHeight = Math.floor(220 / Math.max(floors, 2));
  for (let f = 0; f < floors; f++) {
    const y = 20 + f * floorHeight;
    // Window frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, y, 228, Math.max(18, floorHeight - 18));

    // Glass curtain tint gradient
    const grad = ctx.createLinearGradient(14, y, 14, y + floorHeight - 18);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, '#1d4ed8');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(18, y + 3, 220, Math.max(12, floorHeight - 24));

    // Mullion dividers
    ctx.fillStyle = '#334155';
    for (let mx = 64; mx < 240; mx += 64) {
      ctx.fillRect(mx - 2, y, 6, Math.max(18, floorHeight - 18));
    }
  }

  // Accent cornice band at top
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.12)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export const Campus3DScene: React.FC<Campus3DSceneProps> = ({
  complaints,
  onSelectComplaint,
  onFileIssueForBuilding,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [isCutaway, setIsCutaway] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');

  // Refs synced to Three.js loop without triggering re-creation
  const isCutawayRef = useRef(isCutaway);
  isCutawayRef.current = isCutaway;

  const complaintsRef = useRef(complaints);
  complaintsRef.current = complaints;

  const selectedBlockIdRef = useRef(selectedBlockId);
  selectedBlockIdRef.current = selectedBlockId;

  const cameraMoveRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    targetLook: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
  });

  const beaconRegistryRef = useRef<
    Map<
      string,
      {
        ringMat: THREE.MeshStandardMaterial;
        beaconMat: THREE.MeshStandardMaterial;
      }
    >
  >(new Map());

  // Trigger camera preset fly-to
  const applyCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    const p = CAMERA_PRESETS[preset];
    cameraMoveRef.current.targetPos.set(...p.pos);
    cameraMoveRef.current.targetLook.set(...p.target);
    cameraMoveRef.current.active = true;
    if (preset === 'overview') {
      setSelectedBlockId(null);
    }
  };

  const focusBuilding = (block: CampusBlockSpec) => {
    setSelectedBlockId(block.id);
    cameraMoveRef.current.targetLook.set(block.position[0], block.height * 0.45, block.position[2]);
    cameraMoveRef.current.targetPos.set(
      block.position[0] + block.cameraOffset[0],
      block.cameraOffset[1],
      block.position[2] + block.cameraOffset[2]
    );
    cameraMoveRef.current.active = true;
  };

  // Update building severity beacon colors whenever live complaints change
  useEffect(() => {
    CAMPUS_BLOCKS.forEach((block) => {
      const reg = beaconRegistryRef.current.get(block.id);
      if (!reg) return;
      const list = getBuildingComplaints(block, complaints);
      const sev = getSeverityState(list);
      reg.ringMat.color.setHex(sev.color);
      reg.ringMat.emissive.setHex(sev.color);
      reg.beaconMat.color.setHex(sev.color);
      reg.beaconMat.emissive.setHex(sev.color);
    });
  }, [complaints]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    // 1. Renderer & Software-GL Detection
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    let rendererStr = '';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      }
    } catch {
      // ignore
    }
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 2. Scene, Sky Backdrop & Horizon Fog
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbe8f8);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xdbe8f8, 0.0085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // 3. Camera & Controls
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 220);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minDistance = 13;
    controls.maxDistance = 68;
    controls.enablePan = true;

    // Cancel auto-fly if user manually drags/zooms
    const stopAutoFly = () => {
      cameraMoveRef.current.active = false;
    };
    controls.addEventListener('start', stopAutoFly);

    // 4. Key + Fill + Hemisphere Lighting
    const hemiLight = new THREE.HemisphereLight(0xc2dcff, 0x62735e, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
    sunLight.position.set(-28, 40, 22);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -36;
    sunLight.shadow.camera.right = 36;
    sunLight.shadow.camera.top = 36;
    sunLight.shadow.camera.bottom = -36;
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xa5c4ff, 0.55);
    fillLight.position.set(24, 16, -24);
    scene.add(fillLight);

    // 5. Ground Plane & Contact Shadow Material
    const groundTex = createCampusGroundTexture();
    const groundGeo = new THREE.PlaneGeometry(140, 140);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const contactShadowTex = createContactShadowTexture();

    // Shared architectural materials
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.5,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.55,
      envMapIntensity: 0.85,
    });
    const copperDomeMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.3,
      metalness: 0.7,
      envMapIntensity: 1.0,
    });
    const solarPanelMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.22,
      metalness: 0.85,
      envMapIntensity: 1.1,
    });
    const floorplateMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.65,
      metalness: 0.1,
    });
    const riserPipeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.75,
    });

    // 6. Build Multi-Part Campus Buildings (6–9 parts per building, bottom-center grounded at y=0)
    const clickableMeshes: THREE.Object3D[] = [];
    const roofLiftTargets: Array<{ roof: THREE.Group; baseY: number }> = [];
    const rotatingFans: THREE.Object3D[] = [];

    beaconRegistryRef.current.clear();

    CAMPUS_BLOCKS.forEach((spec) => {
      const buildingGroup = new THREE.Group();
      buildingGroup.name = spec.id;
      buildingGroup.position.set(spec.position[0], 0, spec.position[2]);

      const [bw, bd] = spec.footprint;
      const bh = spec.height;

      // Part 1: Soft radial contact shadow (grounding)
      const shadowGeo = new THREE.PlaneGeometry(bw * 1.45, bd * 1.45);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.02;
      buildingGroup.add(shadowPlane);

      // Part 2: Architectural foundation plinth
      const plinthGeo = new THREE.BoxGeometry(bw + 0.8, 0.35, bd + 0.8);
      const plinthMesh = new THREE.Mesh(plinthGeo, concreteMat);
      plinthMesh.position.y = 0.175;
      plinthMesh.castShadow = true;
      plinthMesh.receiveShadow = true;
      plinthMesh.userData.blockId = spec.id;
      buildingGroup.add(plinthMesh);
      clickableMeshes.push(plinthMesh);

      // Part 3: Main building facade body with procedural windows
      const facadeTex = createFacadeTexture(spec.accentColor, spec.floors);
      const bodyMat = new THREE.MeshStandardMaterial({
        map: facadeTex,
        roughness: 0.52,
        metalness: 0.18,
        envMapIntensity: 0.75,
      });

      const bodyHeight = bh - 0.35;
      let mainBody: THREE.Mesh;
      if (spec.style === 'library') {
        mainBody = new THREE.Mesh(new THREE.CylinderGeometry(bw * 0.48, bw * 0.52, bodyHeight, 24), bodyMat);
      } else {
        mainBody = new THREE.Mesh(new THREE.BoxGeometry(bw, bodyHeight, bd), bodyMat);
      }
      mainBody.position.y = 0.35 + bodyHeight / 2;
      mainBody.castShadow = true;
      mainBody.receiveShadow = true;
      mainBody.userData.blockId = spec.id;
      buildingGroup.add(mainBody);
      clickableMeshes.push(mainBody);

      // Part 4: Entrance canopy & glass lobby portal
      const canopyGeo = new THREE.BoxGeometry(bw * 0.38, 0.24, 1.4);
      const canopyMesh = new THREE.Mesh(canopyGeo, darkTrimMat);
      canopyMesh.position.set(0, 1.85, bd / 2 + 0.55);
      canopyMesh.castShadow = true;
      buildingGroup.add(canopyMesh);

      // Part 5: Interior cutaway floorplate & MEP riser pipes (revealed when roof lifts)
      const interiorGroup = new THREE.Group();
      const slabGeo = new THREE.BoxGeometry(bw * 0.86, 0.14, bd * 0.86);
      const slabMesh = new THREE.Mesh(slabGeo, floorplateMat);
      slabMesh.position.y = bh * 0.58;
      interiorGroup.add(slabMesh);

      const riserGeo = new THREE.CylinderGeometry(0.18, 0.18, bh * 0.78, 12);
      const riser1 = new THREE.Mesh(riserGeo, riserPipeMat);
      riser1.position.set(-bw * 0.24, bh * 0.45, -bd * 0.18);
      const riser2 = new THREE.Mesh(riserGeo, riserPipeMat);
      riser2.position.set(bw * 0.22, bh * 0.45, bd * 0.15);
      interiorGroup.add(riser1, riser2);
      buildingGroup.add(interiorGroup);

      // Part 6: Animated Liftable Roof Group + Rooftop Mechanical Assets
      const roofGroup = new THREE.Group();
      roofGroup.position.y = bh;

      if (spec.style === 'library') {
        const capMesh = new THREE.Mesh(new THREE.CylinderGeometry(bw * 0.51, bw * 0.51, 0.35, 24), darkTrimMat);
        capMesh.position.y = 0.175;
        capMesh.castShadow = true;
        roofGroup.add(capMesh);

        const domeMesh = new THREE.Mesh(
          new THREE.SphereGeometry(bw * 0.34, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          copperDomeMat
        );
        domeMesh.position.y = 0.34;
        domeMesh.castShadow = true;
        roofGroup.add(domeMesh);
      } else {
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.35, bd + 0.3), darkTrimMat);
        parapet.position.y = 0.175;
        parapet.castShadow = true;
        parapet.userData.blockId = spec.id;
        roofGroup.add(parapet);
        clickableMeshes.push(parapet);

        // Rooftop HVAC chiller box + spinning exhaust fan
        const hvacUnit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 1.3), concreteMat);
        hvacUnit.position.set(-bw * 0.22, 0.7, 0);
        hvacUnit.castShadow = true;
        roofGroup.add(hvacUnit);

        const fanHub = new THREE.Group();
        fanHub.position.set(-bw * 0.22, 1.12, 0);
        const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.16), darkTrimMat);
        const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.95), darkTrimMat);
        fanHub.add(blade1, blade2);
        roofGroup.add(fanHub);
        rotatingFans.push(fanHub);

        // Rooftop solar panel array or water tank
        if (spec.style === 'hostel') {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.25, 16), copperDomeMat);
          tank.position.set(bw * 0.22, 0.95, 0);
          tank.castShadow = true;
          roofGroup.add(tank);
        } else {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.4), solarPanelMat);
          panel.position.set(bw * 0.2, 0.62, 0);
          panel.rotation.x = 0.24;
          panel.castShadow = true;
          roofGroup.add(panel);
        }
      }

      buildingGroup.add(roofGroup);
      roofLiftTargets.push({ roof: roofGroup, baseY: bh });

      // Part 7: Live Severity Status Perimeter Ring & Rooftop Beacon
      const list = getBuildingComplaints(spec, complaintsRef.current);
      const sev = getSeverityState(list);

      const ringMat = new THREE.MeshStandardMaterial({
        color: sev.color,
        emissive: sev.color,
        emissiveIntensity: 0.7,
        roughness: 0.3,
        metalness: 0.3,
      });
      const ringGeo =
        spec.style === 'library'
          ? new THREE.TorusGeometry(bw * 0.56, 0.12, 8, 36)
          : new THREE.RingGeometry(Math.max(bw, bd) * 0.54, Math.max(bw, bd) * 0.59, 4);
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      if (spec.style !== 'library') {
        ringMesh.rotation.z = Math.PI / 4;
      }
      ringMesh.position.y = 0.06;
      buildingGroup.add(ringMesh);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: sev.color,
        emissive: sev.color,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      });
      const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat);
      beaconMesh.position.set(0, bh + 1.85, 0);
      beaconMesh.userData.blockId = spec.id;
      buildingGroup.add(beaconMesh);
      clickableMeshes.push(beaconMesh);

      beaconRegistryRef.current.set(spec.id, { ringMat, beaconMat });
      scene.add(buildingGroup);
    });

    // 7. Central 11kV Electrical Substation & Water Pump Plant (West Utility Quad)
    const utilityGroup = new THREE.Group();
    utilityGroup.position.set(-21.5, 0, 1.5);
    const uPlinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.3, 4.8), concreteMat);
    uPlinth.position.y = 0.15;
    uPlinth.receiveShadow = true;
    utilityGroup.add(uPlinth);

    const txMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
    for (let i = -1; i <= 1; i += 2) {
      const tx = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 1.6), txMat);
      tx.position.set(i * 1.4, 1.2, -0.7);
      tx.castShadow = true;
      utilityGroup.add(tx);
    }
    const pumpTank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 20), copperDomeMat);
    pumpTank.position.set(0, 1.4, 1.1);
    pumpTank.castShadow = true;
    utilityGroup.add(pumpTank);
    scene.add(utilityGroup);

    // 8. InstancedMesh Campus Trees & Walkway LED Lampposts
    const treeCoords: Array<[number, number]> = [
      [-18, -12], [-18, -3], [-18, 7], [-18, 16],
      [18, -12], [18, -3], [18, 7], [18, 16],
      [-6, -13], [6, -13], [-6, -2], [6, -2],
      [-7, 7], [7, 7], [-7, 17], [7, 17],
      [-23, -10], [-23, 12], [23, -10], [23, 12],
      [-2, -16], [2, -16], [-15, -16], [15, -16],
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.3, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 });
    const canopyGeo = new THREE.DodecahedronGeometry(0.95, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x4d7c4f, roughness: 0.85, envMapIntensity: 0.4 });

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
    trunkInst.castShadow = !isSoftwareGl;
    canopyInst.castShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    const treeHue = new THREE.Color();

    treeCoords.forEach(([tx, tz], i) => {
      const s = 0.85 + Math.random() * 0.3; // +-15% organic scale variance
      dummy.position.set(tx, 0.65 * s, tz);
      dummy.scale.set(s, s, s);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 1.75 * s, tz);
      dummy.scale.set(s * 1.05, s * 1.15, s * 1.05);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);

      treeHue.setHSL(0.32 + (Math.random() - 0.5) * 0.04, 0.34, 0.38 + (Math.random() - 0.5) * 0.08);
      canopyInst.setColorAt(i, treeHue);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    scene.add(trunkInst, canopyInst);

    // Walkway lampposts
    const lampCoords: Array<[number, number]> = [
      [-15, -1.8], [-5, -1.8], [5, -1.8], [15, -1.8],
      [-1.8, -11], [1.8, -11], [-1.8, 7.5], [1.8, 7.5],
      [-10, 15.8], [10, 15.8],
    ];
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8);
    const bulbGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.4,
    });
    const poleInst = new THREE.InstancedMesh(poleGeo, darkTrimMat, lampCoords.length);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);

    lampCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 1.4, lz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 2.85, lz);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    scene.add(poleInst, bulbInst);

    // 9. Raycasting for Building Hover & Selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // Dragging camera, not clicking
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const bId = hits[0].object.userData.blockId as string | undefined;
        const found = CAMPUS_BLOCKS.find((b) => b.id === bId);
        if (found) {
          focusBuilding(found);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // 10. ResizeObserver
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // 11. Animation Loop with Frame-Rate-Independent Damping
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const damp = 1 - Math.exp(-5.5 * dt);

      // Animate cutaway roof lifting
      roofLiftTargets.forEach((item) => {
        const desiredY = isCutawayRef.current ? item.baseY + 2.6 : item.baseY;
        item.roof.position.y += (desiredY - item.roof.position.y) * damp;
      });

      // Gently spin HVAC exhaust fans
      rotatingFans.forEach((fan) => {
        fan.rotation.y += dt * 3.8;
      });

      // Smooth camera preset / building focus interpolation
      if (cameraMoveRef.current.active) {
        camera.position.lerp(cameraMoveRef.current.targetPos, damp);
        controls.target.lerp(cameraMoveRef.current.targetLook, damp);
        if (camera.position.distanceTo(cameraMoveRef.current.targetPos) < 0.08) {
          cameraMoveRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        try {
          gl.finish();
        } catch {
          // ignore
        }
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', stopAutoFly);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => {
              const std = m as THREE.MeshStandardMaterial;
              std.map?.dispose();
              m.dispose();
            });
          } else if (mesh.material) {
            const std = mesh.material as THREE.MeshStandardMaterial;
            std.map?.dispose();
            mesh.material.dispose();
          }
        }
      });

      groundTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectedBlock = CAMPUS_BLOCKS.find((b) => b.id === selectedBlockId) || null;
  const selectedComplaints = selectedBlock ? getBuildingComplaints(selectedBlock, complaints) : [];
  const selectedSeverity = selectedBlock ? getSeverityState(selectedComplaints) : null;

  return (
    <div
      className={
        isExpanded
          ? 'fixed inset-0 z-50 bg-[#dbe8f8] flex flex-col'
          : 'relative w-full h-[520px] sm:h-[580px] rounded-2xl overflow-hidden border border-[#dbe1ff] shadow-md bg-[#dbe8f8]'
      }
    >
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Compact Legend Pill (Static, No Backdrop-Blur over WebGL, No Pulse Dots) */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#061343]/95 text-white border border-white/15 shadow-lg pointer-events-auto">
        <Building2 className="w-4 h-4 text-[#6ffbbe]" />
        <span className="font-jakarta text-xs font-extrabold tracking-tight">3D Campus Digital Twin</span>
        <span className="hidden sm:inline font-mono text-[10px] text-[#b9c4fc] border-l border-white/20 pl-2">
          Click building to inspect
        </span>
      </div>

      {/* Top-Right Fullscreen & Reset Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsCutaway((v) => !v)}
          className={`h-8 px-2.5 rounded-xl font-inter text-[11px] font-bold flex items-center gap-1.5 border shadow-md transition-colors cursor-pointer ${
            isCutaway
              ? 'bg-[#0051d5] text-white border-white/30'
              : 'bg-[#061343]/95 text-[#dbeafe] border-white/15 hover:bg-[#0c247b]'
          }`}
          title="Lift building roofs to inspect MEP risers"
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isCutaway ? 'Close Roofs' : 'Cutaway MEP'}</span>
        </button>

        <button
          type="button"
          onClick={() => applyCameraPreset('overview')}
          className="h-8 w-8 rounded-xl bg-[#061343]/95 text-white border border-white/15 hover:bg-[#0c247b] flex items-center justify-center shadow-md cursor-pointer"
          title="Reset Camera View"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="h-8 w-8 rounded-xl bg-[#061343]/95 text-white border border-white/15 hover:bg-[#0c247b] flex items-center justify-center shadow-md cursor-pointer"
          title={isExpanded ? 'Exit Fullscreen' : 'Expand 3D View'}
        >
          {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Selected Building Inspector Drawer (Right side, compact) */}
      {selectedBlock && selectedSeverity && (
        <div className="absolute top-14 right-3 z-10 w-72 max-h-[68%] flex flex-col bg-[#061343]/95 text-white rounded-2xl border border-white/15 shadow-2xl overflow-hidden pointer-events-auto">
          <div className="p-3 border-b border-white/10 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold">
                  {selectedBlock.shortCode}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: selectedSeverity.hex }}
                >
                  {selectedSeverity.label}
                </span>
              </div>
              <h4 className="font-jakarta text-sm font-extrabold mt-1 leading-tight">{selectedBlock.name}</h4>
              <p className="font-inter text-[11px] text-[#b9c4fc]">{selectedBlock.department}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedBlockId(null)}
              className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3 overflow-y-auto space-y-2 flex-1">
            <div className="flex items-center justify-between text-[11px] font-inter text-[#b9c4fc]">
              <span>Active Tickets: {selectedComplaints.filter((c) => c.status !== 'Resolved').length}</span>
              <span>Total: {selectedComplaints.length}</span>
            </div>

            {selectedComplaints.length === 0 ? (
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-[#cbd5e1] text-center">
                No active maintenance issues in this block.
              </div>
            ) : (
              selectedComplaints.slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectComplaint?.(c)}
                  className="w-full text-left p-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-[#6ffbbe]">{c.id}</span>
                    <span className="font-inter text-[10px] text-[#b9c4fc]">{c.status}</span>
                  </div>
                  <div className="font-inter text-xs font-semibold text-white line-clamp-1 mt-0.5">{c.title}</div>
                  <div className="font-inter text-[10px] text-[#cbd5e1]">{c.room} • {c.category}</div>
                </button>
              ))
            )}
          </div>

          {onFileIssueForBuilding && (
            <div className="p-2.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => onFileIssueForBuilding(selectedBlock.name)}
                className="w-full py-2 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Report Issue in {selectedBlock.shortCode}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Minimal Bottom Camera & Zone Dock (<= 15% height, solid surface, zero backdrop-blur) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 max-w-[95%] pointer-events-auto">
        {isDockCollapsed ? (
          <button
            type="button"
            onClick={() => setIsDockCollapsed(false)}
            className="px-3 py-1.5 rounded-xl bg-[#061343]/95 text-white border border-white/15 shadow-lg font-inter text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5 text-[#6ffbbe]" />
            <span>Campus Zones & Camera</span>
          </button>
        ) : (
          <div className="bg-[#061343]/95 text-white border border-white/15 rounded-2xl shadow-xl px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => applyCameraPreset(key)}
                className={`px-2.5 py-1 rounded-xl font-inter text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activePreset === key && !selectedBlockId
                    ? 'bg-[#0051d5] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-[#dbeafe]'
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}

            <span className="h-4 w-px bg-white/20 mx-0.5 shrink-0" />

            {CAMPUS_BLOCKS.map((b) => {
              const sev = getSeverityState(getBuildingComplaints(b, complaints));
              const isSelected = selectedBlockId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => focusBuilding(b)}
                  className={`px-2 py-1 rounded-xl font-mono text-[10px] font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-white text-[#061343]' : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: sev.hex }} />
                  <span>{b.shortCode}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setIsDockCollapsed(true)}
              className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 ml-0.5 cursor-pointer"
              title="Minimize dock"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
