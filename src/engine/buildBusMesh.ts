import * as THREE from 'three';
import { BusModel } from '../types/busTypes';
import { createBusSideTexture, createRouteLedTexture } from './liveryCanvas';

export interface BuiltBus3D {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  doorPanel: THREE.Mesh;
  hazardLights: THREE.Mesh[];
}

export function buildMetallicGreyBusMesh(
  bus: BusModel,
  loadedLogo?: HTMLImageElement | null
): BuiltBus3D {
  const root = new THREE.Group();
  const isCoach = bus.preset === 'intercity';

  const totalHeight = isCoach ? 3.45 : 3.0;
  const lowerHeight = isCoach ? 1.85 : 1.48;
  const busWidth = 2.55;
  const busLength = 11.8;

  const sideTexture = createBusSideTexture(bus.livery, loadedLogo);
  const ledTexture = createRouteLedTexture(bus.routeLabel);

  const metallicMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bus.livery.baseColorHex),
    metalness: 0.48,
    roughness: 0.26
  });

  const sideLiveryMat = new THREE.MeshStandardMaterial({
    map: sideTexture,
    metalness: 0.42,
    roughness: 0.28
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.2,
    roughness: 0.4
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.85,
    roughness: 0.08,
    transparent: true,
    opacity: 0.88
  });

  // 1. الجزء السفلي الرصاصي المعدني الحامل للشعار والأقواس
  // ترتيب أوجه BoxGeometry في Three.js: [+X يمين, -X يسار, +Y أعلى, -Y أسفل, +Z خلف, -Z أمام]
  const lowerGeo = new THREE.BoxGeometry(busWidth, lowerHeight, busLength);
  const lowerMaterials = [
    sideLiveryMat,
    sideLiveryMat,
    metallicMat,
    darkTrimMat,
    metallicMat,
    metallicMat
  ];
  const lowerMesh = new THREE.Mesh(lowerGeo, lowerMaterials);
  lowerMesh.position.set(0, 0.42 + lowerHeight / 2, 0);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  root.add(lowerMesh);

  // 2. شريط النوافذ الزجاجي الأسود
  const windowHeight = totalHeight - lowerHeight - 0.28;
  const glassGeo = new THREE.BoxGeometry(busWidth - 0.04, windowHeight, busLength - 0.14);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.set(0, 0.42 + lowerHeight + windowHeight / 2, 0);
  root.add(glassMesh);

  // 3. السقف الرصاصي المعدني + وحدة التكييف العلوية البيضاء/الرصاصية
  const roofGeo = new THREE.BoxGeometry(busWidth - 0.02, 0.28, busLength - 0.08);
  const roofMesh = new THREE.Mesh(roofGeo, metallicMat);
  roofMesh.position.set(0, 0.42 + totalHeight - 0.14, 0);
  roofMesh.castShadow = true;
  root.add(roofMesh);

  const acGeo = new THREE.BoxGeometry(1.58, 0.26, 3.6);
  const acMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.3, roughness: 0.35 });
  const acMesh = new THREE.Mesh(acGeo, acMat);
  acMesh.position.set(0, 0.42 + totalHeight + 0.12, -0.5);
  root.add(acMesh);

  // 4. باب الركاب الجانبي المتحرك
  const doorGeo = new THREE.BoxGeometry(0.08, lowerHeight + windowHeight * 0.72, 1.35);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.2 });
  const doorPanel = new THREE.Mesh(doorGeo, doorMat);
  doorPanel.position.set(busWidth / 2 + 0.01, 0.42 + (lowerHeight + windowHeight * 0.72) / 2, -1.15);
  root.add(doorPanel);

  // 5. شاشات رقم الخط البرتقالية (أمامية وخلفية)
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTexture });
  const rearLed = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.3), ledMat);
  rearLed.position.set(0, 0.42 + totalHeight - 0.46, busLength / 2 + 0.01);
  root.add(rearLed);

  const frontLed = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.3), ledMat);
  frontLed.rotation.y = Math.PI;
  frontLed.position.set(0, 0.42 + totalHeight - 0.42, -busLength / 2 - 0.01);
  root.add(frontLed);

  // 6. المصابيح الأمامية والخلفية والغمازات ولوحة الأرقام الصفراء
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const plateMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const hazardLights: THREE.Mesh[] = [];

  [-0.95, 0.95].forEach((xPos) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.05), headLightMat);
    hl.position.set(xPos, 0.78, -busLength / 2 - 0.01);
    root.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.05), tailLightMat);
    tl.position.set(xPos * 1.12, 0.95, busLength / 2 + 0.01);
    root.add(tl);

    const hzRear = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.06), hazardMat.clone());
    hzRear.position.set(xPos * 1.12, 1.28, busLength / 2 + 0.015);
    hzRear.visible = false;
    root.add(hzRear);
    hazardLights.push(hzRear);
  });

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
  rearPlate.position.set(0, 0.68, busLength / 2 + 0.015);
  root.add(rearPlate);

  // المرايا الجانبية
  [-1, 1].forEach((dir) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.22), darkTrimMat);
    mirror.position.set(dir * (busWidth / 2 + 0.14), 2.15, -busLength / 2 + 0.35);
    root.add(mirror);
  });

  // 7. العجلات الأربع مع الجنوط المعدنية
  const wheels: THREE.Object3D[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.2 });

  const wheelPositions: [number, number][] = [
    [-busWidth / 2 + 0.08, -3.55],
    [busWidth / 2 - 0.08, -3.55],
    [-busWidth / 2 + 0.08, 3.25],
    [busWidth / 2 - 0.08, 3.25]
  ];

  wheelPositions.forEach(([wx, wz]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.add(new THREE.Mesh(tireGeo, tireMat));
    wheelGroup.add(new THREE.Mesh(rimGeo, rimMat));
    wheelGroup.position.set(wx, 0.52, wz);
    root.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  return { root, wheels, doorPanel, hazardLights };
}
